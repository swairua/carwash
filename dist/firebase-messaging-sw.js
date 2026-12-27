importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDtFAm6PVxB-ld9GO9onU44UfkNSHGHlxQ",
  authDomain: "timelog-b847f.firebaseapp.com",
  projectId: "timelog-b847f",
  storageBucket: "timelog-b847f.firebasestorage.app",
  messagingSenderId: "154584450443",
  appId: "1:154584450443:web:96ab823cc50f5e95e41b8e"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || 'CarWash Notification';
  const options = {
    body: payload?.notification?.body || '',
    icon: '/icon-192.png'
  };
  self.registration.showNotification(title, options);
});
