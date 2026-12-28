/**
 * WhatsApp Business Cloud API Webhook Handler
 * 
 * Responds to Meta's GET verification requests at:
 *   /api/whatsapp_webhook
 * 
 * Meta sends: hub.mode=subscribe, hub.verify_token=..., hub.challenge=...
 * We verify the token and return the challenge string.
 * 
 * Env vars required:
 *   WHATSAPP_VERIFY_TOKEN  - token to verify against (must match Meta's config)
 *   PORT                   - port to listen on (Render sets this automatically)
 */

const http = require('http');

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'carwash_whatsapp_verify_2024';

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;

  // Health check
  if (path === '/' || path === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('WhatsApp Webhook Service Running');
    return;
  }

  // Webhook verification route
  if (path === '/api/whatsapp_webhook' || path === '/api/whatsapp_webhook.php' || path === '/whatsapp_webhook' || path === '/whatsapp_webhook.php') {
    const mode = url.searchParams.get('hub_mode');
    const challenge = url.searchParams.get('hub_challenge');
    const verifyToken = url.searchParams.get('hub_verify_token');

    if (mode === 'subscribe' && verifyToken === VERIFY_TOKEN) {
      // Verified — return the challenge string
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(challenge || '');
      return;
    } else {
      // Invalid verification
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Invalid verification token');
      return;
    }
  }

  // 404 for everything else
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`WhatsApp webhook server running on port ${PORT}`);
  console.log(`Verify token: ${VERIFY_TOKEN}`);
  console.log(`Webhook URLs: /api/whatsapp_webhook, /whatsapp_webhook`);
});