import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [solicitudes, setSolicitudes] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'solicitudes'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const docs = [];
      querySnapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      setSolicitudes(docs);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 mt-4">
      {/* Botón para crear nueva solicitud */}
      <button
        className="mb-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
        onClick={() => navigate('/nueva')}
      >
        Nueva Solicitud
      </button>

      {/* Listado de solicitudes */}
      {solicitudes.length === 0 ? (
        <p>No hay solicitudes.</p>
      ) : (
        <ul className="space-y-4">
          {solicitudes.map((sol) => (
            <li
              key={sol.id}
              onClick={() => navigate(`/solicitud/${sol.id}`)}
              className="cursor-pointer p-4 border rounded hover:bg-gray-100"
            >
              <h2 className="text-xl font-semibold">{sol.nombre}</h2>
              <p className="text-gray-700 whitespace-pre-wrap break-words">{sol.descripcion}</p>
              <p className="text-sm text-gray-500">
                Creada por: {sol.creadaPor || 'Desconocido'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
