import React, { useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { doc, setDoc } from 'firebase/firestore';
import { requestPermissionAndSubscribe, onMessageListener } from './notifications';
import { useAuthState } from 'react-firebase-hooks/auth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import NuevaSolicitud from './pages/NuevaSolicitud';
import DetalleSolicitud from './pages/DetalleSolicitud';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user) return;

    const isAdmin = user.email === 'compras@mecanica14.com';

    requestPermissionAndSubscribe().then(async (token) => {
      if (token) {
        console.log('💬 Token FCM actual:', token);
        await setDoc(doc(db, 'tokens', user.uid), {
          token,
          role: isAdmin ? 'admin' : 'user',
        });
      }
    });

    // Foreground push → filtro por rol
    onMessageListener((payload) => {
      const targetRole = payload?.data?.targetRole; // 'admin' | 'user' | undefined
      const myRole = isAdmin ? 'admin' : 'user';
      if (targetRole && targetRole !== myRole) {
        // Push dirigido a otro rol → no lo muestro en la campana
        return;
      }

      const now = new Date();
      const formatted = now.toLocaleString('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
      });

      const solicitudId = payload?.data?.solicitudId || null;

      setNotifications((prev) => [
        {
          title: payload.notification.title,
          body: payload.notification.body,
          timestamp: formatted,
          solicitudId,
        },
        ...prev,
      ]);
    });
  }, [user]);

  if (loading) return <div className="text-center mt-10">Cargando...</div>;

  return (
    <BrowserRouter>
      {user && <Navbar notifications={notifications} />}
      <Routes>
        <Route
          path="/login"
          element={!user ? <Login /> : <Navigate to="/" replace />}
        />
        {user ? (
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/nueva" element={<NuevaSolicitud />} />
            <Route path="/solicitud/:id" element={<DetalleSolicitud />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <Route path="*" element={<Navigate to="/login" replace />} />
        )}
      </Routes>
    </BrowserRouter>
  );
}
