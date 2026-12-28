import { getToken, onMessage } from "firebase/messaging";
import { doc, setDoc } from "firebase/firestore";
import { messaging, db } from "../firebase";

export async function registerFcmToken(user) {
  try {
    if (!user?.uid || !messaging) return null;
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;
    const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY || "BMKvZpa318kQF4cszGFceV0QmR4gbDxr66V-lN6rpmpNTDat61M_szNFoZM7GzWwgW12eE55aFZmm-0x5f3wdKY";
    const token = await getToken(messaging, vapidKey ? { vapidKey } : undefined);
    if (!token) return null;
    await setDoc(doc(db, 'users', user.uid, 'fcmTokens', token), {
      token,
      uid: user.uid,
      platform: 'web',
      updatedAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
    }, { merge: true });
    return token;
  } catch (e) {
    console.warn('FCM token registration failed', e);
    return null;
  }
}

export function listenForegroundMessages() {
  try {
    if (!messaging) return () => {};
    return onMessage(messaging, (payload) => {
      const title = payload?.notification?.title || 'CarWash';
      const body = payload?.notification?.body || '';
      if (title && 'Notification' in window && Notification.permission === 'granted') {
        // show simple browser notification
        try { new Notification(title, { body }); } catch {}
      }
    });
  } catch {
    return () => {};
  }
}
