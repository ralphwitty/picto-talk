// Fotos, grabaciones y búsqueda de pictogramas en ARASAAC (modo cuidador).

/** Reduce una foto a un tamaño razonable (máx. 480 px) y la devuelve como JPEG. */
export async function prepareImage(file, max = 480) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

// ---------- Grabación de voz ----------

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

function pickMime() {
  for (const t of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm']) {
    if (MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return '';
}

/**
 * Empieza a grabar. Devuelve { stop(): Promise<Blob> }.
 * Se detiene sola a los maxMs milisegundos.
 */
export async function startRecording({ maxMs = 10000, onAutoStop } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
    };
  });
  rec.start();
  const timer = setTimeout(() => { if (rec.state === 'recording') { rec.stop(); onAutoStop?.(); } }, maxMs);
  return {
    stop() { clearTimeout(timer); if (rec.state === 'recording') rec.stop(); return done; },
    done,
  };
}

// ---------- ARASAAC ----------

const API = 'https://api.arasaac.org/v1/pictograms/es';
export const arasaacImage = (id) => `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;

/** Busca pictogramas (requiere conexión). Devuelve una lista de ids. */
export async function searchArasaac(query) {
  const q = encodeURIComponent(query.trim().toLowerCase());
  for (const mode of ['bestsearch', 'search']) {
    const res = await fetch(`${API}/${mode}/${q}`);
    if (res.ok) {
      const list = await res.json();
      if (list.length) return list.slice(0, 24).map((p) => p._id);
    } else if (res.status !== 404) {
      throw new Error(`ARASAAC: HTTP ${res.status}`);
    }
  }
  return [];
}

export async function downloadArasaac(id) {
  const res = await fetch(arasaacImage(id));
  if (!res.ok) throw new Error(`ARASAAC: HTTP ${res.status}`);
  return res.blob();
}
