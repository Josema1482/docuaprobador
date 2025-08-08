// Importa los scripts de Firebase
importScripts('https://www.gstatic.com/firebasejs/10.12.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.1/firebase-messaging-compat.js');

// Inicializa Firebase en el Service Worker
firebase.initializeApp({
  apiKey: "AIzaSyCDIhaGW1fmKak-T6vmRP34_qircBTTMYU",
  authDomain: "docuaprobador-fe311.firebaseapp.com",
  projectId: "docuaprobador-fe311",
  storageBucket: "docuaprobador-fe311.appspot.com", // ✅ corregido
  messagingSenderId: "130980072674",
  appId: "1:130980072674:web:ba538f057ff1491b91e2bb"
});

// Inicializa messaging
const messaging = firebase.messaging();

// Maneja notificaciones cuando la app está en segundo plano
messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Recibida notificación en background:', payload);

  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo192.png', // Reemplazá si querés con otro ícono
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
