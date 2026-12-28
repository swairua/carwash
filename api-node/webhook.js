/**
 * WhatsApp Business Cloud API Webhook Handler
 *
 * GET  /api/whatsapp_webhook  - Meta webhook verification (hub.challenge)
 * POST /api/whatsapp_webhook  - Webhook event delivery acknowledgement
 */

const http = require("http");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "";

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const path = url.pathname;

  if (path === "/" || path === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("WhatsApp Webhook Service Running");
    return;
  }

  const isWebhookPath =
    path === "/api/whatsapp_webhook" ||
    path === "/api/whatsapp_webhook.php" ||
    path === "/whatsapp_webhook" ||
    path === "/whatsapp_webhook.php";

  if (isWebhookPath && req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const challenge = url.searchParams.get("hub.challenge");
    const verifyToken = url.searchParams.get("hub.verify_token");

    if (mode === "subscribe" && VERIFY_TOKEN && safeEqual(verifyToken, VERIFY_TOKEN)) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end(challenge || "");
      return;
    }

    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Invalid verification token");
    return;
  }

  if (isWebhookPath && req.method === "POST") {
    // Acknowledge webhook delivery. Signature verification can be added when app secret is configured.
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK");
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`WhatsApp webhook server running on port ${PORT}`);
});
