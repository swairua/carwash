/**
 * Spark-compatible Firebase notification delivery worker.
 * Watches Firestore `carpetNotifications` and delivers queued notifications via
 * cPanel SMTP, FCM (using registered device tokens), and WhatsApp Cloud API when
 * credentials are provided. All app data/auth remains in Firebase.
 *
 * Run: node smtpWorker.js   (from the functions/ directory)
 */
require('dotenv').config();
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(__dirname, 'serviceAccountKey.json');
if (fs.existsSync(keyPath)) {
  initializeApp({ credential: cert(require(keyPath)) });
} else {
  initializeApp();
}
const db = getFirestore();

const env = (name, fallback = '') => process.env[name] || fallback;
const smtp = nodemailer.createTransport({
  host: env('SMTP_HOST'),
  port: Number(env('SMTP_PORT', '465')),
  secure: String(env('SMTP_SECURE', 'true')) === 'true',
  auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
});

function e164(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.startsWith('0') && digits.length === 10 ? `254${digits.slice(1)}` : digits;
}

async function sendEmail(n, title, body) {
  if (!n.ownerEmail || !env('SMTP_HOST')) return { channel: 'email', status: 'skipped', response: 'No recipient or SMTP host' };
  const info = await smtp.sendMail({
    from: env('SMTP_FROM', env('SMTP_USER')),
    to: n.ownerEmail,
    subject: title,
    text: body,
  });
  return { channel: 'email', status: 'sent', response: info.messageId || 'sent' };
}

async function getWhatsAppSettings() {
  try {
    const snap = await db.collection('appSettings').doc('whatsapp').get();
    return snap.exists ? snap.data() : {};
  } catch { return {}; }
}

async function sendWhatsApp(n, body) {
  const settings = await getWhatsAppSettings();
  const token = settings.token || env('WHATSAPP_TOKEN');
  const phoneNumberId = settings.phoneNumberId || env('WHATSAPP_PHONE_NUMBER_ID');
  if (!token || !phoneNumberId) return { channel: 'whatsapp', status: 'skipped', response: 'WhatsAppCloudAPINotConfigured' };
  const to = e164(n.ownerPhone);
  if (!to) return { channel: 'whatsapp', status: 'skipped', response: 'No recipient' };
  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  });
  const data = await res.json().catch(() => ({}));
  return { channel: 'whatsapp', from: e164(settings.businessPhone || n.whatsappBusinessPhone || env('WHATSAPP_BUSINESS_PHONE', '254108316608')), to, status: res.ok ? 'sent' : 'failed', response: JSON.stringify(data).slice(0, 500) };
}

async function sendFcm(n, title, body) {
  if (!n.ownerUid) return { channel: 'fcm', status: 'skipped', response: 'No ownerUid' };
  const snap = await db.collection('users').doc(n.ownerUid).collection('fcmTokens').get();
  const tokens = snap.docs.map((d) => d.id).filter(Boolean);
  if (!tokens.length) return { channel: 'fcm', status: 'skipped', response: 'No FCM tokens' };
  const resp = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    webpush: { fcmOptions: { link: env('APP_URL', '/') } },
  });
  return { channel: 'fcm', status: 'sent', response: `success=${resp.successCount} failure=${resp.failureCount}` };
}

const processed = new Set();

async function handleDoc(snap) {
  const n = snap.data();
  if (!n || n.emailSent || processed.has(snap.id)) return;
  processed.add(snap.id);
  const title = n.event === 'picked_up' ? 'Carpet picked up' : 'Carpet ready for collection';
  const body = n.message || `Carpet status: ${n.event}`;
  const results = [];
  for (const [name, fn] of [
    ['email', () => sendEmail(n, title, body)],
    ['whatsapp', () => sendWhatsApp(n, body)],
    ['fcm', () => sendFcm(n, title, body)],
  ]) {
    try { results.push(await fn()); } catch (e) { results.push({ channel: name, status: 'failed', response: String(e.message || e).slice(0, 300) }); }
  }
  await snap.ref.update({
    deliveryResults: results,
    emailSent: results.some((r) => r.channel === 'email' && r.status === 'sent'),
    processedAt: new Date().toISOString(),
  });
  console.log(`[${new Date().toISOString()}] ${snap.id} (${n.event})`, JSON.stringify(results));
}

console.log('CarWash notification worker listening on carpetNotifications...');
const unsubscribe = db.collection('carpetNotifications').onSnapshot((snapshot) => {
  snapshot.docChanges().forEach((change) => {
    if (change.type === 'added' || change.type === 'modified') handleDoc(change.doc).catch((e) => console.error('Delivery error:', e.message));
  });
}, (err) => console.error('Firestore listener error:', err.message));

process.on('SIGINT', () => { unsubscribe(); process.exit(0); });
