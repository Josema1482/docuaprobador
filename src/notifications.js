// notifications.js
import { messaging } from './firebase';
import { getToken, onMessage } from 'firebase/messaging';

const VAPID_KEY = 'BCW_YpHhoaIYUy8kXWaQCp5FFY9Nb8AQh2jEZco8gxqEzJyUY9DHYGm9tDBecLxY_Ch1QVibU5POCuwyqzk8WAA';

export async function requestPermissionAndSubscribe() {
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });
      return currentToken;
    } else {
      console.log('🔕 Permiso de notificaciones denegado');
      return null;
    }
  } catch (error) {
    console.error('❌ Error obteniendo token FCM:', error);
    return null;
  }
}

// ✅ Versión con callback
export function onMessageListener(callback) {
  onMessage(messaging, (payload) => {
    console.log('📥 Notificación en foreground recibida:', payload); // 👈 debug clave
    callback(payload);
  });
}

