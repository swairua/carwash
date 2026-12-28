const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const nodemailer = require('nodemailer');

initializeApp();
const db = getFirestore();

function env(name, fallback = '') { return process.env[name] || fallback; }

function smtpTransport() {
  return nodemailer.createTransport({
    host: env('SMTP_HOST'),
    port: Number(env('SMTP_PORT', '465')),
    secure: String(env('SMTP_SECURE', 'true')) === 'true',
    auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
  });
}

async function sendEmail({ to, subject, text }) {
  if (!to) return { channel: 'email', status: 'skipped', response: 'No recipient' };
  const transporter = smtpTransport();
  const info = await transporter.sendMail({
    from: env('SMTP_FROM', env('SMTP_USER')),
    to, subject, text,
  });
  return { channel: 'email', status: 'sent', response: info.messageId || 'sent' };
}

async function sendWhatsApp({ to, text, businessPhone }) {
  // WhatsApp Business Cloud API (Meta) — Super Admin can rotate token in appSettings/whatsapp
  let settings = {};
  try { const snap = await db.collection('appSettings').doc('whatsapp').get(); settings = snap.exists ? snap.data() : {}; } catch {}
  const token = settings.token || env('WHATSAPP_TOKEN');
  const phoneNumberId = settings.phoneNumberId || env('WHATSAPP_PHONE_NUMBER_ID');
  const verifyToken = settings.verifyToken || env('WHATSAPP_VERIFY_TOKEN');
  if (!token || !phoneNumberId) return { channel: 'whatsapp', status: 'skipped', response: 'WhatsApp not configured' };
  if (!to) return { channel: 'whatsapp', status: 'skipped', response: 'No recipient' };
  const digits = String(to).replace(/\D/g, '');
  const recipient = digits.startsWith('0') && digits.length === 10 ? `254${digits.slice(1)}` : digits;
  const fromPhone = String(businessPhone || env('WHATSAPP_BUSINESS_PHONE', '254108316608')).replace(/\D/g, '');
  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: recipient, type: 'text', text: { body: text } }),
  });
  const data = await res.json().catch(() => ({}));
  return { channel: 'whatsapp', from: fromPhone, to: recipient, status: res.ok ? 'sent' : 'failed', response: JSON.stringify(data).slice(0, 500) };
}

async function sendFcmToUser({ ownerUid, title, body }) {
  if (!ownerUid) return { channel: 'fcm', status: 'skipped', response: 'No ownerUid' };
  const tokensSnap = await db.collection('users').doc(ownerUid).collection('fcmTokens').get();
  const tokens = tokensSnap.docs.map((d) => d.id).filter(Boolean);
  if (!tokens.length) return { channel: 'fcm', status: 'skipped', response: 'No FCM tokens' };
  const resp = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    webpush: { fcmOptions: { link: env('APP_URL', '/') } },
  });
  return { channel: 'fcm', status: 'sent', response: `success=${resp.successCount} failure=${resp.failureCount}` };
}

exports.onCarpetNotificationCreated = onDocumentCreated('carpetNotifications/{id}', async (event) => {
  const n = event.data?.data();
  if (!n) return;
  const title = n.event === 'picked_up' ? 'Carpet picked up' : 'Carpet ready';
  const body = n.message || `Carpet status: ${n.event}`;
  const results = [];
  try { results.push(await sendEmail({ to: n.ownerEmail, subject: title, text: body })); } catch (e) { results.push({ channel:'email', status:'failed', response:String(e).slice(0,300) }); }
  try { results.push(await sendWhatsApp({ to: n.ownerPhone, text: body, businessPhone: n.whatsappBusinessPhone })); } catch (e) { results.push({ channel:'whatsapp', status:'failed', response:String(e).slice(0,300) }); }
  try { results.push(await sendFcmToUser({ ownerUid: n.ownerUid, title, body })); } catch (e) { results.push({ channel:'fcm', status:'failed', response:String(e).slice(0,300) }); }
  await event.data.ref.update({ deliveryResults: results, processedAt: new Date().toISOString() });
});
