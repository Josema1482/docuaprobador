import React from 'react';
import { Link } from 'react-router-dom';

export default function SolicitudCard({ solicitud }) {
  return (
    <Link to={`/solicitud/${solicitud.id}`} className="block p-4 border rounded mb-2 shadow hover:bg-gray-50">
      <h2 className="text-xl font-bold">{solicitud.nombre}</h2>
      <p>{solicitud.descripcion}</p>
      <p className="mt-1 text-sm text-gray-500">Estado: {solicitud.estado || 'pendiente'}</p>
    </Link>
  );
}

