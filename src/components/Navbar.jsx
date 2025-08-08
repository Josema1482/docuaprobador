import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth, db, messaging } from '../firebase';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Bell } from 'lucide-react';
import { deleteToken } from 'firebase/messaging';
import { doc, deleteDoc } from 'firebase/firestore';

export default function Navbar({ notifications = [] }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user] = useAuthState(auth);
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = async () => {
    try {
      // 1) Borrar token FCM del navegador
      try {
        const ok = await deleteToken(messaging);
        console.log('🔑 deleteToken:', ok);
      } catch (e) {
        console.warn('No se pudo borrar el token FCM:', e);
      }

      // 2) (Opcional) borrar doc de tokens/{uid}
      if (auth.currentUser) {
        await deleteDoc(doc(db, 'tokens', auth.currentUser.uid)).catch(() => {});
      }

      // 3) Cerrar sesión
      await signOut(auth);
      navigate('/login');
    } catch (e) {
      console.error('Error al cerrar sesión:', e);
      navigate('/login');
    }
  };

  return (
    <div className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center shadow relative z-50">
      <span
        className="text-xl font-bold cursor-pointer"
        onClick={() => navigate('/')}
      >
        DocuAprobador
      </span>

      <div className="flex items-center gap-4 relative">
        {/* Campanita */}
        <div className="relative">
          <button onClick={() => setShowDropdown((s) => !s)} className="relative">
            <Bell className="w-6 h-6" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center text-[10px] font-bold w-5 h-5 bg-red-500 rounded-full">
                {notifications.length}
              </span>
            )}
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-96 bg-white text-black rounded shadow-lg max-h-96 overflow-y-auto z-50">
              {notifications.length === 0 ? (
                <p className="p-4 text-gray-600">Sin notificaciones</p>
              ) : (
                <ul>
                  {notifications.map((n, i) => (
                    <li
                      key={i}
                      className="border-b border-gray-200 p-3 hover:bg-gray-50 cursor-pointer"
                      onClick={() => {
                        setShowDropdown(false);
                        if (n.solicitudId) {
                          navigate(`/solicitud/${n.solicitudId}`);
                        } else if (location.pathname !== '/') {
                          navigate('/');
                        }
                      }}
                    >
                      <p className="font-semibold">{n.title}</p>
                      <p className="text-sm">{n.body}</p>
                      <p className="text-xs text-gray-500">{n.timestamp}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {user && <span className="text-sm hidden sm:inline">{user.email}</span>}
        <button
          onClick={handleLogout}
          className="bg-white text-blue-600 px-3 py-1 rounded hover:bg-gray-100 transition"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
