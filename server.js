const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, "dist");
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "";

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ({
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
  })[ext] || "application/octet-stream";
}

function serveFile(req, res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      serveIndex(req, res);
      return;
    }
    send(res, 200, { "Content-Type": contentType(filePath), "Cache-Control": filePath.includes(`${path.sep}static${path.sep}`) ? "public, max-age=31536000, immutable" : "no-cache" }, data);
  });
}

function serveIndex(req, res) {
  const indexPath = path.join(DIST_DIR, "index.html");
  fs.readFile(indexPath, (err, data) => {
    if (err) {
      send(res, 500, { "Content-Type": "text/plain; charset=utf-8" }, "Build not found");
      return;
    }
    send(res, 200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }, data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname === "/health") {
    send(res, 200, { "Content-Type": "text/plain; charset=utf-8" }, "OK");
    return;
  }

  const isWebhookPath =
    pathname === "/api/whatsapp_webhook" ||
    pathname === "/api/whatsapp_webhook.php" ||
    pathname === "/whatsapp_webhook" ||
    pathname === "/whatsapp_webhook.php";

  if (isWebhookPath && req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const challenge = url.searchParams.get("hub.challenge");
    const verifyToken = url.searchParams.get("hub.verify_token");
    if (mode === "subscribe" && VERIFY_TOKEN && safeEqual(verifyToken, VERIFY_TOKEN)) {
      send(res, 200, { "Content-Type": "text/plain; charset=utf-8" }, challenge || "");
      return;
    }
    send(res, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Invalid verification token");
    return;
  }

  if (isWebhookPath && req.method === "POST") {
    send(res, 200, { "Content-Type": "text/plain; charset=utf-8" }, "OK");
    return;
  }

  // Static files / SPA fallback
  const safePath = path.normalize(pathname).replace(/^([.][.][/\\])+/, "");
  const filePath = path.join(DIST_DIR, safePath === "/" ? "index.html" : safePath);
  if (!filePath.startsWith(DIST_DIR)) {
    send(res, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Forbidden");
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isFile()) {
      serveFile(req, res, filePath);
      return;
    }
    serveIndex(req, res);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
