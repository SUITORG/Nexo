// imagenes.js — Reducción automática de fotos que exceden el límite (para poder enviarlas)
import sharp from 'sharp';

export async function reducirImagen(buffer, limiteBytes) {
  if (buffer.length <= limiteBytes) return { buffer, reducida: false, calidad: null, ancho: null };

  const intentos = [
    { ancho: null, calidad: 88 },
    { ancho: null, calidad: 78 },
    { ancho: 4000, calidad: 78 },
    { ancho: 3200, calidad: 75 },
    { ancho: 2560, calidad: 72 },
    { ancho: 1920, calidad: 70 }
  ];

  let ultimo = null;
  for (const intento of intentos) {
    let img = sharp(buffer, { failOn: 'none' }).rotate();
    if (intento.ancho) {
      img = img.resize({ width: intento.ancho, height: intento.ancho, fit: 'inside', withoutEnlargement: true });
    }
    ultimo = await img.jpeg({ quality: intento.calidad, mozjpeg: true }).toBuffer();
    if (ultimo.length <= limiteBytes) {
      return { buffer: ultimo, reducida: true, calidad: intento.calidad, ancho: intento.ancho };
    }
  }
  return { buffer: ultimo, reducida: true, calidad: 70, ancho: 1920 };
}
