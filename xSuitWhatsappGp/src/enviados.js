// enviados.js — Mover a la subcarpeta "enviados" lo que ya se publicó correctamente
import fs from 'node:fs';
import path from 'node:path';

export function moverAEnviados(rutaArchivo, carpetaMedia) {
  const dirEnviados = path.join(carpetaMedia, 'enviados');
  fs.mkdirSync(dirEnviados, { recursive: true });

  let destino = path.join(dirEnviados, path.basename(rutaArchivo));
  if (fs.existsSync(destino)) {
    const sello = new Date().toISOString().replace(/[:]/g, '-').replace(/\..+$/, '');
    const ext = path.extname(rutaArchivo);
    const base = path.basename(rutaArchivo, ext);
    destino = path.join(dirEnviados, `${base}_${sello}${ext}`);
  }
  fs.renameSync(rutaArchivo, destino);
  return destino;
}
