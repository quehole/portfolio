const crypto = require("crypto");

const rateWindows = new Map();
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT = 12;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function validName(value) {
  if (typeof value !== "string") return "";
  const name = value.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return name && [...name].length <= 18 && /^[\p{L}\p{N} _.-]+$/u.test(name) ? name : "";
}

function allowRequest(req) {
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
    const error = new Error("Player profile storage request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function hashToken(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function tokenMatches(candidate, stored) {
  const left = Buffer.from(hashToken(candidate), "hex");
  const right = Buffer.from(String(stored || "").trim(), "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function encodeId(value) {
  return encodeURIComponent(value);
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
      error: "Public Arcade profiles are not configured. Personal records remain local."
    });
  }

  try {
    if (req.method === "GET") {
      const playerId = typeof req.query?.id === "string" ? req.query.id : "";
      if (!UUID_PATTERN.test(playerId)) return send(res, 400, { error: "A valid player ID is required." });

      const profiles = await supabaseRequest(
        config,
        "arcade_players?player_id=eq." + encodeId(playerId) + "&is_public=eq.true&select=player_id,player_name,created_at,updated_at"
      );
      const profile = Array.isArray(profiles) ? profiles[0] : null;
      if (!profile) return send(res, 404, { error: "This player profile is private or does not exist." });

      const scores = await supabaseRequest(
        config,
        "arcade_scores?player_id=eq." + encodeId(playerId) + "&select=game,score,created_at&order=score.desc,created_at.desc&limit=50"
      );
      const bestByGame = {};
      for (const item of Array.isArray(scores) ? scores : []) {
        if (!bestByGame[item.game] || Number(item.score) > bestByGame[item.game].score) {
          bestByGame[item.game] = { game: item.game, score: Number(item.score), created_at: item.created_at };
        }
      }
      return send(res, 200, {
        configured: true,
        profile,
        scores: Array.isArray(scores) ? scores : [],
        bests: Object.values(bestByGame)
      });
    }

    if (!allowRequest(req)) return send(res, 429, { error: "Too many profile changes. Try again later." });
    const body = parseBody(req);
    const playerId = String(body?.playerId || "");
    const ownerToken = String(body?.ownerToken || "");
    const playerName = validName(body?.playerName);
    const isPublic = body?.isPublic === true;

    if (!UUID_PATTERN.test(playerId)) return send(res, 400, { error: "A valid player ID is required." });
    if (!/^[A-Za-z0-9_-]{32,100}$/.test(ownerToken)) return send(res, 400, { error: "The private profile owner token is invalid." });
    if (!playerName) return send(res, 400, { error: "Choose a display name using up to 18 letters, numbers, spaces, dots, underscores or hyphens." });

    const existing = await supabaseRequest(
      config,
      "arcade_players?player_id=eq." + encodeId(playerId) + "&select=player_id,owner_token_hash"
    );
    const current = Array.isArray(existing) ? existing[0] : null;
    if (!current && !isPublic) {
      return send(res, 404, { error: "No public profile exists for this player ID." });
    }

    if (current && !tokenMatches(ownerToken, current.owner_token_hash)) {
      return send(res, 403, { error: "This device does not have permission to manage that player profile." });
    }

    if (current) {
      await supabaseRequest(config, "arcade_players?player_id=eq." + encodeId(playerId), {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          player_name: playerName,
          is_public: isPublic,
          updated_at: new Date().toISOString()
        })
      });
    } else {
      await supabaseRequest(config, "arcade_players", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify([{
          player_id: playerId,
          player_name: playerName,
          owner_token_hash: hashToken(ownerToken),
          is_public: true
        }])
      });
    }

    return send(res, 200, {
      configured: true,
      published: isPublic,
      playerId,
      profileUrl: isPublic ? "/arcade?player=" + encodeURIComponent(playerId) : null
    });
  } catch (error) {
    if (error?.status === 400 || error?.status === 404) {
      return send(res, 428, {
        configured: true,
        error: "Run database/arcade-3.sql in Supabase before using public player profiles."
      });
    }
    return send(res, 502, { error: "Player profile storage is temporarily unavailable." });
  }
};
