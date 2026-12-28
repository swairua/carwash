import { db } from "../firebase";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { previewCleaningFee, previewPickupFee } from "./carpet";

const SETTINGS_REF = doc(db, "carpetSettings", "default");
const JOBS = collection(db, "carpetJobs");
const OPTIONS = collection(db, "carpetOptions");
const NOTIFS = collection(db, "carpetNotifications");
const INAPP = collection(db, "carpetInAppNotifications");

const DEFAULT_SETTINGS = {
  washName: "CarWash Yard", washAddress: "", washLat: null, washLng: null,
  feePerKm: 50, feePerSqm: 120, baseFee: 100, minFee: 100, maxRadiusKm: 100,
  emailEnabled: true, smsEnabled: true, whatsappEnabled: true, dryRun: true,
  whatsappBusinessPhone: "254108316608",
};
const DEFAULT_OPTIONS = {
  type: ["Area Rug", "Persian Rug", "Carpet", "Runner", "Floor Mat"],
  make: ["Handmade", "Machine-made", "Wool", "Synthetic", "Cotton"],
};

const nowIso = () => new Date().toISOString();
const uid = () => getAuth().currentUser?.uid || null;
const uname = () => getAuth().currentUser?.email?.split("@")[0] || getAuth().currentUser?.displayName || "user";

export async function getCarpetSettings() {
  const snap = await getDoc(SETTINGS_REF);
  return { ...(snap.exists() ? snap.data() : DEFAULT_SETTINGS) };
}
export async function saveCarpetSettings(settings) {
  const payload = { ...DEFAULT_SETTINGS, ...settings, updatedAt: nowIso() };
  await setDoc(SETTINGS_REF, payload, { merge: true });
  return payload;
}

export async function getCarpetOptions() {
  const snap = await getDocs(query(OPTIONS, orderBy("label")));
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (items.length === 0) return { options: DEFAULT_OPTIONS, items: [] };
  const options = { type: [], make: [] };
  for (const it of items) {
    if (it.kind === "type") options.type.push(it.label);
    if (it.kind === "make") options.make.push(it.label);
  }
  if (!options.type.length) options.type = DEFAULT_OPTIONS.type;
  if (!options.make.length) options.make = DEFAULT_OPTIONS.make;
  return { options, items };
}
export async function addCarpetOption({ kind, label }) {
  await addDoc(OPTIONS, { kind, label: String(label || "").trim(), createdAt: nowIso() });
  return getCarpetOptions();
}
export async function deleteCarpetOption(id) {
  await deleteDoc(doc(db, "carpetOptions", id));
  return getCarpetOptions();
}

function computeFees(settings, data) {
  const areaSqm = Number(data.areaSqm || 0);
  const stdCleaningFee = previewCleaningFee(settings, areaSqm);
  const pickup = data.deliveryMethod === "pickup"
    ? previewPickupFee(settings, Number(data.pickupLat), Number(data.pickupLng))
    : null;
  const pickupFee = pickup?.pickupFee || 0;
  const distanceKm = pickup?.distanceKm || 0;
  const totalFee = Math.round((stdCleaningFee + pickupFee) * 100) / 100;
  return { areaSqm, stdCleaningFee, pickupFee, distanceKm, totalFee };
}

export async function createCarpetJob(input) {
  const settings = await getCarpetSettings();
  const fees = computeFees(settings, input);
  const job = {
    ...input,
    ...fees,
    ownerUid: uid(),
    ownerUsername: uname(),
    status: "requested",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  const ref = await addDoc(JOBS, job);
  return { id: ref.id, ...job };
}

export async function listCarpetJobs({ mine = false, page = 1, limitCount = 10, status = "", q = "" } = {}) {
  let qy = mine && uid()
    ? query(JOBS, where("ownerUid", "==", uid()))
    : query(JOBS);
  const snap = await getDocs(qy);
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (status) items = items.filter((j) => j.status === status);
  if (q) {
    const s = q.toLowerCase();
    items = items.filter((j) => [j.id, j.ownerName, j.ownerUsername, j.ownerPhone, j.carpetType, j.carpetMake].some((v) => String(v || "").toLowerCase().includes(s)));
  }
  items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limitCount));
  const p = Math.min(Math.max(1, page), totalPages);
  const start = (p - 1) * limitCount;
  return { items: items.slice(start, start + limitCount), total, totalPages, page: p };
}

export async function updateCarpetJob({ id, status, ownerEdit, ...rest }) {
  const ref = doc(db, "carpetJobs", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Job not found");
  const current = { id: snap.id, ...snap.data() };
  const patch = { updatedAt: nowIso() };

  if (ownerEdit) {
    const settings = await getCarpetSettings();
    const next = { ...current, ...rest };
    Object.assign(patch, rest, computeFees(settings, next));
  } else if (status) {
    patch.status = status;
  }

  await updateDoc(ref, patch);
  const updated = { ...current, ...patch };

  // Record in-app/notification entries (no SMS/WhatsApp gateway in Firebase-only mode)
  const notifications = [];
  if (status && ["picked_up", "ready"].includes(status)) {
    const message = status === "picked_up"
      ? `Your carpet (${updated.carpetType || "carpet"}) has been picked up. Ref: ${id.slice(0,8)}`
      : `Your carpet (${updated.carpetType || "carpet"}) is ready for collection. Ref: ${id.slice(0,8)}`;
    const settings = await getCarpetSettings();
    const businessPhone = String(settings.whatsappBusinessPhone || "254108316608").replace(/\D/g, "");
    const rawPhone = String(updated.ownerPhone || "").replace(/\D/g, "");
    const recipientPhone = rawPhone.startsWith("0") && rawPhone.length === 10 ? `254${rawPhone.slice(1)}` : rawPhone;
    const n = { jobId: id, ownerUid: updated.ownerUid || null, ownerUsername: updated.ownerUsername || "", ownerEmail: updated.ownerEmail || "", ownerPhone: recipientPhone, whatsappBusinessPhone: businessPhone, event: status, channel: "in_app", status: "queued", recipient: updated.ownerEmail || recipientPhone || "", response: "Queued in Firebase for delivery", message, createdAt: nowIso() };
    const r1 = await addDoc(NOTIFS, n);
    const r2 = await addDoc(INAPP, { ...n, title: status === "picked_up" ? "Carpet picked up" : "Carpet ready", isRead: false, fallbackFor: "" });
    notifications.push({ id: r1.id, channel: "in_app", status: "sent" });
  }

  return { job: updated, notifications };
}

export async function listCarpetNotifications({ page = 1, limitCount = 20 } = {}) {
  const snap = await getDocs(NOTIFS);
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  items.sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
  const total = items.length; const totalPages = Math.max(1, Math.ceil(total/limitCount));
  const p = Math.min(Math.max(1,page), totalPages); const start=(p-1)*limitCount;
  return { items: items.slice(start,start+limitCount), total, totalPages, page: p };
}
export async function resendCarpetNotification(id) {
  const ref = doc(db, "carpetNotifications", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Notification not found");
  await updateDoc(ref, { status: "sent", response: "Re-recorded in Firebase (no external gateway configured)", resentAt: nowIso() });
  return { status: "sent", response: "Re-recorded in Firebase (no external gateway configured)" };
}

export async function listCarpetInbox({ page = 1, limitCount = 20 } = {}) {
  const uidVal = uid();
  const snap = await getDocs(INAPP);
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (uidVal) items = items.filter((n) => n.ownerUid === uidVal || n.ownerUsername === uname());
  items.sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
  const unread = items.filter((n) => !n.isRead).length;
  const total = items.length; const totalPages = Math.max(1, Math.ceil(total/limitCount));
  const p = Math.min(Math.max(1,page), totalPages); const start=(p-1)*limitCount;
  return { items: items.slice(start,start+limitCount), total, totalPages, page: p, unread };
}
export async function markCarpetInboxRead({ id, all = false } = {}) {
  const uidVal = uid();
  const snap = await getDocs(INAPP);
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const mine = docs.filter((n) => !uidVal || n.ownerUid === uidVal || n.ownerUsername === uname());
  const targets = all ? mine.filter((n) => !n.isRead) : mine.filter((n) => n.id === id);
  await Promise.all(targets.map((n) => updateDoc(doc(db, "carpetInAppNotifications", n.id), { isRead: true, readAt: nowIso() })));
  return { ok: true };
}
