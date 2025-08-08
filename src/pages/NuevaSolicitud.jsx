import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';

export default function NuevaSolicitud() {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivo, setArchivo] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      let archivoUrl = '';
      if (archivo) {
        const archivoRef = ref(storage, `archivos/${archivo.name}_${Date.now()}`);
        await uploadBytes(archivoRef, archivo);
        archivoUrl = await getDownloadURL(archivoRef);
      }

      await addDoc(collection(db, 'solicitudes'), {
        nombre,
        descripcion,
        archivoUrl,
        creadoPor: auth.currentUser.email,
        creadoPorUid: auth.currentUser.uid,
        timestamp: serverTimestamp(),
      });

      navigate('/');
    } catch (error) {
      console.error('Error al guardar la solicitud:', error);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded shadow mt-4">
      <h1 className="text-2xl font-bold mb-4">Nueva Solicitud</h1>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block font-semibold mb-1">Nombre</label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />
        </div>

        <div className="mb-4">
          <label className="block font-semibold mb-1">Descripción</label>
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="w-full p-2 border rounded"
            rows="4"
            required
          ></textarea>
        </div>

        <div className="mb-4">
          <label className="block font-semibold mb-1">Archivo (opcional)</label>
          <input
            type="file"
            onChange={(e) => setArchivo(e.target.files[0])}
            className="w-full"
          />
        </div>

        <div className="flex justify-between mt-4">
          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          >
            Guardar Solicitud
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 transition"
          >
            ← Volver al listado
          </button>
        </div>
      </form>
    </div>
  );
}
