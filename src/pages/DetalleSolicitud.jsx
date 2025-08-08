import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, auth } from '../firebase';
import useAdminCheck from '../hooks/useAdminCheck';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export default function DetalleSolicitud() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAdminCheck();
  const [solicitud, setSolicitud] = useState(null);
  const [comentario, setComentario] = useState('');
  const [cotizaciones, setCotizaciones] = useState(['', '', '']);

  useEffect(() => {
    const fetchSolicitud = async () => {
      const docRef = doc(db, 'solicitudes', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSolicitud({ id: docSnap.id, ...data });

        setCotizaciones([
          data.cotizacion1 || '',
          data.cotizacion2 || '',
          data.cotizacion3 || '',
        ]);
      }
    };
    fetchSolicitud();
  }, [id]);

  const guardarCotizacion = async (index) => {
    const docRef = doc(db, 'solicitudes', id);
    await updateDoc(docRef, {
      [`cotizacion${index + 1}`]: cotizaciones[index],
    });
    const docSnap = await getDoc(docRef);
    setSolicitud({ id: docSnap.id, ...docSnap.data() });
  };

  const aprobarCotizacion = async (index) => {
    const docRef = doc(db, 'solicitudes', id);
    await updateDoc(docRef, {
      cotizacionAprobadaIndex: index,
    });
    const docSnap = await getDoc(docRef);
    setSolicitud({ id: docSnap.id, ...docSnap.data() });
  };

  const agregarComentario = async () => {
    if (!comentario.trim()) return;
    const docRef = doc(db, 'solicitudes', id);
    await updateDoc(docRef, {
      comentarios: arrayUnion({
        texto: comentario,
        autor: auth.currentUser?.email || 'Desconocido',
        fecha: new Date().toISOString(),
      }),
    });
    setComentario('');
    const docSnap = await getDoc(docRef);
    setSolicitud({ id: docSnap.id, ...docSnap.data() });
  };

  if (!solicitud) return <p className="p-4">Cargando...</p>;

  // ---- visibilidad del botón Aprobar ----
  const currentEmail = auth.currentUser?.email?.trim().toLowerCase() || '';
  const creadorEmail = (solicitud.creadaPor || '').trim().toLowerCase();
  const isCreator = currentEmail && creadorEmail && currentEmail === creadorEmail;

  // hay aprobada si el índice no es null/undefined
  const isApproved =
    solicitud.cotizacionAprobadaIndex !== undefined &&
    solicitud.cotizacionAprobadaIndex !== null;

  // Mostrar Aprobar si NO está aprobada y es el creador O el admin
  const canApprove = !isApproved && isCreator;
  // Si querés que solo el creador apruebe, cambiá la línea de arriba por:
  // const canApprove = !isApproved && isCreator;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded shadow mt-4">
      <button
        onClick={() => navigate('/')}
        className="mb-6 bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 transition"
      >
        ← Volver al listado
      </button>

      <h1 className="text-2xl font-bold mb-4">{solicitud.nombre}</h1>

      <p className="mb-4 whitespace-pre-wrap break-words">
        <strong>Descripción:</strong>
        <br />
        {solicitud.descripcion}
      </p>

      {solicitud.archivoUrl && (
        <p className="mb-4">
          <a
            href={solicitud.archivoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline"
          >
            Ver archivo adjunto
          </a>
        </p>
      )}

      {/* Cotizaciones */}
      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-2">Cotizaciones</h2>
        {[0, 1, 2].map((index) => (
          <div key={index} className="mb-4 p-4 bg-gray-100 rounded">
            <label className="block font-semibold mb-1">
              Cotización {index + 1}
            </label>
            <textarea
              value={cotizaciones[index]}
              onChange={(e) => {
                const nuevas = [...cotizaciones];
                nuevas[index] = e.target.value;
                setCotizaciones(nuevas);
              }}
              className="w-full p-2 border rounded mb-2"
              readOnly={!isAdmin}
              style={{
                color:
                  solicitud.cotizacionAprobadaIndex === index ? '#1e40af' : 'inherit',
                fontWeight:
                  solicitud.cotizacionAprobadaIndex === index ? 'bold' : 'normal',
              }}
            />
            <div className="flex gap-2 items-center">
              {isAdmin && (
                <button
                  onClick={() => guardarCotizacion(index)}
                  className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                >
                  Guardar
                </button>
              )}

              {canApprove && (
                <button
                  onClick={() => aprobarCotizacion(index)}
                  className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                >
                  Aprobar
                </button>
              )}

              {solicitud.cotizacionAprobadaIndex === index && (
                <span className="text-green-700 font-semibold ml-2">
                  ✅ Aprobada
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Orden de Compra */}
      {isAdmin && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold mb-2">Orden de Compra</h2>
          <input
            type="file"
            onChange={async (e) => {
              const file = e.target.files[0];
              if (!file) return;

              const storageRef = ref(
                storage,
                `ordenes_compra/${file.name}_${Date.now()}`
              );
              await uploadBytes(storageRef, file);
              const url = await getDownloadURL(storageRef);

              await updateDoc(doc(db, 'solicitudes', id), {
                ordenDeCompraUrl: url,
              });

              const docSnap = await getDoc(doc(db, 'solicitudes', id));
              setSolicitud({ id: docSnap.id, ...docSnap.data() });
            }}
            className="mb-4"
          />
        </div>
      )}

      {solicitud.ordenDeCompraUrl && (
        <p className="mt-4">
          <strong>Orden de compra cargada:</strong>{' '}
          <a
            href={solicitud.ordenDeCompraUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline"
          >
            Ver orden
          </a>
        </p>
      )}

      {/* Comentarios */}
      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-2">Comentarios</h2>
        {solicitud.comentarios?.map((c, i) => (
          <div
            key={i}
            className="mb-2 p-2 bg-gray-100 rounded whitespace-pre-wrap break-words"
          >
            <p className="text-sm text-gray-600">
              {c.autor} - {new Date(c.fecha).toLocaleString()}
            </p>
            <p>{c.texto}</p>
          </div>
        ))}

        {isAdmin && (
          <div className="mt-4">
            <textarea
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              className="w-full p-2 border rounded mb-2"
              placeholder="Agregar comentario"
            />
            <button
              onClick={agregarComentario}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
            >
              Guardar Comentario
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
