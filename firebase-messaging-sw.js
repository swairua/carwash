importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
importScripts("/firebase-public-config.js");

firebase.initializeApp(self.FIREBASE_PUBLIC_CONFIG);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || "CarWash Notification";
  const options = {
    body: payload?.notification?.body || "",
    icon: "/icon-192.png",
  };
  self.registration.showNotification(title, options);
});
