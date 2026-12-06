// Local preview server for MORPH (Node 22, standard library only).
// `node serve.ts` serves game/ at http://localhost:8080 so the game
// can be played exactly as the grader's browser would load it:
// static files only, no build step. Development convenience only.

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = resolve(fileURLToPath(new URL("./game", import.meta.url)));
const portArg = process.argv.indexOf("--port");
const port = portArg === -1 ? 8080 : Number(process.argv[portArg + 1]) || 8080;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = normalize(join(gameRoot, rel));
  if (!filePath.startsWith(gameRoot + sep) && filePath !== gameRoot) {
    res.writeHead(403).end("outside game/");
    return;
  }
  let st;
  try {
    st = statSync(filePath);
  } catch {
    res.writeHead(404).end("not found");
    return;
  }
  if (!st.isFile()) {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, {
    "content-type": TYPES[extname(filePath).toLowerCase()] || "application/octet-stream",
    "content-length": st.size,
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, () => {
  console.log(`MORPH preview: http://localhost:${port}/ (serving game/)`);
});
