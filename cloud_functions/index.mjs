import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';

initializeApp();
const db = getFirestore();
const messaging = getMessaging();

// Opciones globales
setGlobalOptions({ region: 'us-central1' });

/**
 * Utilidad para mandar a múltiples tokens
 */
async function sendToMany({ title, body, data = {}, tokens = [] }) {
  if (!tokens || tokens.length === 0) return;
  const payload = {
    notification: { title, body },
    data,
    tokens,
  };
  await messaging.sendEachForMulticast(payload);
}

/**
 * 1) Nueva solicitud -> ADMIN
 */
export const onSolicitudCreada = onDocumentCreated('solicitudes/{solicitudId}', async (event) => {
  const solicitud = event.data.data();
  const solicitudId = event.params.solicitudId;

  const adminSnap = await db.collection('tokens').where('role', '==', 'admin').get();
  const tokens = adminSnap.docs.map((d) => d.data().token).filter(Boolean);
  await sendToMany({
    title: 'Nueva solicitud',
    body: `Se ha creado una nueva solicitud: ${solicitud?.nombre || ''}`,
    data: { solicitudId, targetRole: 'admin' },
    tokens,
  });
});

/**
 * 2) Cotización cargada/actualizada -> USER (solicitante)
 */
export const onCotizacionSubida = onDocumentUpdated('solicitudes/{solicitudId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const solicitudId = event.params.solicitudId;

  const b = [before.cotizacion1, before.cotizacion2, before.cotizacion3];
  const a = [after.cotizacion1, after.cotizacion2, after.cotizacion3];
  const hayCambio = a.some((val, i) => val && val !== b[i]);
  if (!hayCambio) return;

  if (!after.creadoPorUid) return; // requiere UID del solicitante guardado en la solicitud
  const tokenDoc = await db.collection('tokens').doc(after.creadoPorUid).get();
  const token = tokenDoc.exists ? tokenDoc.data().token : null;
  if (!token) return;

  await sendToMany({
    title: 'Cotización cargada',
    body: 'El administrador cargó una cotización para tu solicitud.',
    data: { solicitudId, targetRole: 'user' },
    tokens: [token],
  });
});

/**
 * 3) Cotización aprobada -> ADMIN
 */
export const onCotizacionAprobada = onDocumentUpdated('solicitudes/{solicitudId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const solicitudId = event.params.solicitudId;

  if (before.cotizacionAprobadaIndex === after.cotizacionAprobadaIndex) return;
  if (after.cotizacionAprobadaIndex === undefined) return;

  const adminSnap = await db.collection('tokens').where('role', '==', 'admin').get();
  const tokens = adminSnap.docs.map((d) => d.data().token).filter(Boolean);

  await sendToMany({
    title: 'Cotización aprobada',
    body: `La cotización ${Number(after.cotizacionAprobadaIndex) + 1} fue aprobada.`,
    data: { solicitudId, targetRole: 'admin' },
    tokens,
  });
});

/**
 * 4) Orden de compra subida -> USER
 */
export const onOrdenCompraSubida = onDocumentUpdated('solicitudes/{solicitudId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const solicitudId = event.params.solicitudId;

  if (before.ordenDeCompraUrl === after.ordenDeCompraUrl || !after.ordenDeCompraUrl) return;
  if (!after.creadoPorUid) return;

  const tokenDoc = await db.collection('tokens').doc(after.creadoPorUid).get();
  const token = tokenDoc.exists ? tokenDoc.data().token : null;
  if (!token) return;

  await sendToMany({
    title: 'Orden de compra disponible',
    body: 'Se cargó una orden de compra para tu solicitud.',
    data: { solicitudId, targetRole: 'user' },
    tokens: [token],
  });
});

/**
 * 5) Comentario agregado -> USER
 */
export const onComentarioAgregado = onDocumentUpdated('solicitudes/{solicitudId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const solicitudId = event.params.solicitudId;

  const bc = before.comentarios || [];
  const ac = after.comentarios || [];
  if (ac.length <= bc.length) return;
  if (!after.creadoPorUid) return;

  const tokenDoc = await db.collection('tokens').doc(after.creadoPorUid).get();
  const token = tokenDoc.exists ? tokenDoc.data().token : null;
  if (!token) return;

  await sendToMany({
    title: 'Nuevo comentario',
    body: 'Se agregó un comentario a tu solicitud.',
    data: { solicitudId, targetRole: 'user' },
    tokens: [token],
  });
});

/**
 * 6) Solicitud finalizada -> USER
 */
export const onSolicitudFinalizada = onDocumentUpdated('solicitudes/{solicitudId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const solicitudId = event.params.solicitudId;

  if (before.finalizada === after.finalizada || !after.finalizada) return;
  if (!after.creadoPorUid) return;

  const tokenDoc = await db.collection('tokens').doc(after.creadoPorUid).get();
  const token = tokenDoc.exists ? tokenDoc.data().token : null;
  if (!token) return;

  await sendToMany({
    title: 'Solicitud finalizada',
    body: 'Tu solicitud ha sido marcada como finalizada.',
    data: { solicitudId, targetRole: 'user' },
    tokens: [token],
  });
});
