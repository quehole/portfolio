const GAME_LIMITS = Object.freeze({
  snake: 100000,
  "2048": 100000,
  minesweeper: 1200,
  flappy: 10000,
  tictactoe: 100,
  invaders: 10000
});

const rateWindows = new Map();
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT = 20;

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function getConfig() {
  const rawUrl = String(process.env.SUPABASE_URL || "").trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!rawUrl || !key) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { url: url.origin, key };
  } catch {
    return null;
  }
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

function validPlayerName(value) {
  if (typeof value !== "string") return "";
  const name = value.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!name || [...name].length > 18 || !/^[\p{L}\p{N} _.-]+$/u.test(name)) return "";
  return name;
}

function allowSubmission(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "unknown");
  const address = forwarded.split(",")[0].trim().slice(0, 96) || "unknown";
  const now = Date.now();
  const previous = rateWindows.get(address);
  if (!previous || now - previous.startedAt >= RATE_WINDOW_MS) {
    rateWindows.set(address, { startedAt: now, count: 1 });
    return true;
  }
  previous.count += 1;
  return previous.count <= RATE_LIMIT;
}

async function supabaseRequest(config, path, options = {}) {
  const response = await fetch(config.url + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: config.key,
      Authorization: "Bearer " + config.key,
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { throw new Error("Database returned an invalid response."); }
  }
  if (!response.ok) {
    const error = new Error("Leaderboard storage request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: "Method not allowed." });
  }

  const config = getConfig();
  if (!config) {
    return send(res, 503, {
      configured: false,
      error: "The community leaderboard has not been configured. Personal records still work locally."
    });
  }

  try {
    if (req.method === "GET") {
      const rawGame = typeof req.query?.game === "string" ? req.query.game : "";
      const period = typeof req.query?.period === "string" ? req.query.period : "all";
      if (rawGame && !Object.prototype.hasOwnProperty.call(GAME_LIMITS, rawGame)) {
        return send(res, 400, { error: "Unknown game." });
      }
      if (!["all", "week", "month"].includes(period)) {
        return send(res, 400, { error: "Unknown leaderboard period." });
      }
      const query = new URLSearchParams({
        select: "game,player_name,score,created_at",
        order: "score.desc,created_at.asc",
        limit: "20"
      });
      if (rawGame) query.set("game", "eq." + rawGame);
      if (period !== "all") {
        const days = period === "week" ? 7 : 30;
        query.set("created_at", "gte." + new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());
      }
      const items = await supabaseRequest(config, "arcade_scores?" + query.toString());
      return send(res, 200, { configured: true, period, items: Array.isArray(items) ? items : [] });
    }

    if (!allowSubmission(req)) {
      return send(res, 429, { error: "Too many score submissions. Try again later." });
    }
    const body = parseBody(req);
    const game = String(body?.game || "");
    const playerName = validPlayerName(body?.playerName);
    const score = Number(body?.score);
    if (!Object.prototype.hasOwnProperty.call(GAME_LIMITS, game)) {
      return send(res, 400, { error: "Unknown game." });
    }
    if (!playerName) {
      return send(res, 400, { error: "Choose a display name using up to 18 letters, numbers, spaces, dots, underscores or hyphens." });
    }
    if (!Number.isSafeInteger(score) || score < 1 || score > GAME_LIMITS[game]) {
      return send(res, 400, { error: "The score is outside the allowed range for this game." });
    }

    const rows = await supabaseRequest(config, "arcade_scores", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ game, player_name: playerName, score }])
    });
    return send(res, 201, { configured: true, item: Array.isArray(rows) ? rows[0] : null });
  } catch {
    return send(res, 502, { error: "The community leaderboard is temporarily unavailable." });
  }
};