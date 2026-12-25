import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
const rewrites = new Map((config.rewrites || []).map(rule => [rule.source, rule.destination]));
const mime = {
  ".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",
  ".mjs":"text/javascript; charset=utf-8",
  ".mp3":"audio/mpeg",".json":"application/json; charset=utf-8",".webmanifest":"application/manifest+json",
  ".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",
  ".ico":"image/x-icon",".txt":"text/plain; charset=utf-8",".woff2":"font/woff2"
};
const port = Number(process.env.PORT || 4173);

async function resolveFile(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes("\\") || decoded.includes("\0")) return null;
  const rewritten = rewrites.get(decoded) || decoded;
  let relative = rewritten.replace(/^\/+/, "");
  if (!relative) relative = "index.html";
  const candidates = [relative];
  if (relative.endsWith("/")) candidates.unshift(relative + "index.html");
  else if (!path.extname(relative)) candidates.push(relative + ".html", path.join(relative, "index.html"));
  for (const candidate of candidates) {
    const absolute = path.resolve(root, candidate);
    if (absolute !== root && !absolute.startsWith(root + path.sep)) continue;
    try {
      if ((await stat(absolute)).isFile()) return absolute;
    } catch {}
  }
  return null;
}

createServer(async (req,res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  if (url.pathname === "/api/arcade/leaderboard") {
    res.writeHead(503, { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" });
    res.end(JSON.stringify({ configured:false, error:"The community leaderboard is not configured in the local browser test server. Personal records still work locally." }));
    return;
  }
  const file = await resolveFile(url.pathname);
  if (!file) {
    res.writeHead(404, { "Content-Type":"text/plain; charset=utf-8", "Cache-Control":"no-store" });
    res.end("Not found");
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff"
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(500, { "Content-Type":"text/plain; charset=utf-8" });
    res.end("Unable to read requested file");
  }
}).listen(port, "127.0.0.1", () => {
  process.stdout.write("Quefolio browser QA server listening on http://127.0.0.1:" + port + "\n");
});
