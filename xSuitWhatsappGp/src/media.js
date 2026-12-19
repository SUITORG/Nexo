// media.js — Elegir y validar la foto o video de la carpeta
import fs from 'node:fs';
import path from 'node:path';

const EXT_IMAGEN = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const EXT_VIDEO = new Set(['.mp4']);
const MIMES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4'
};

export function resolverCarpeta(carpeta, raiz) {
  if (!carpeta) return path.join(raiz, 'media');
  return path.isAbsolute(carpeta) ? carpeta : path.resolve(raiz, carpeta);
}

// Lista SOLO archivos sueltos de la carpeta (ignora subcarpetas como "enviados")
export function listarPendientes(carpeta) {
  if (!fs.existsSync(carpeta)) return [];
  const items = fs
    .readdirSync(carpeta, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => ({ nombre: d.name, ruta: path.join(carpeta, d.name), ext: path.extname(d.name).toLowerCase() }))
    .filter((f) => EXT_IMAGEN.has(f.ext) || EXT_VIDEO.has(f.ext));
  items.sort((a, b) => fs.statSync(a.ruta).mtimeMs - fs.statSync(b.ruta).mtimeMs);
  return items;
}

export function validarArchivo(ruta, maxMB) {
  const rutaAbs = path.resolve(ruta);
  if (!fs.existsSync(rutaAbs)) throw new Error(`El archivo no existe: ${rutaAbs}`);
  const ext = path.extname(rutaAbs).toLowerCase();
  const esImagen = EXT_IMAGEN.has(ext);
  const esVideo = EXT_VIDEO.has(ext);
  if (!esImagen && !esVideo) {
    throw new Error(`Tipo de archivo no permitido (${ext || 'sin extensión'}). Válidos: jpg, jpeg, png, webp, mp4.`);
  }
  const stat = fs.statSync(rutaAbs);
  const limite = (Number(maxMB) > 0 ? Number(maxMB) : 16) * 1024 * 1024;
  const base = {
    ruta: rutaAbs,
    tipo: esImagen ? 'imagen' : 'video',
    mime: MIMES[ext],
    nombre: path.basename(rutaAbs),
    tamanoMB: Number((stat.size / 1048576).toFixed(2))
  };
  if (stat.size > limite) {
    // Las fotos se pueden reducir automáticamente (hasta 80 MB); los videos no.
    if (esImagen && stat.size <= 80 * 1024 * 1024) {
      return { ...base, requiereReduccion: true };
    }
    throw new Error(`El archivo pesa ${(stat.size / 1048576).toFixed(1)} MB y el límite configurado es ${maxMB} MB. ${esImagen ? 'Es demasiado grande incluso para reducción automática (máx. 80 MB).' : 'Reduce el archivo o ajusta "maxTamanoMB" en config.json.'}`);
  }
  return { ...base, requiereReduccion: false };
}

export function elegirArchivo({ carpeta, archivo, reciente, aleatorio, maxMB }) {
  if (archivo) {
    const r = path.isAbsolute(archivo) ? archivo : path.resolve(process.cwd(), archivo);
    return validarArchivo(r, maxMB);
  }
  let pendientes = listarPendientes(carpeta);
  if (!pendientes.length) {
    throw new Error(`No hay fotos ni videos pendientes en la carpeta: ${carpeta}. Coloca archivos (jpg, jpeg, png, webp, mp4) y vuelve a intentar.`);
  }
  if (aleatorio) {
    const i = Math.floor(Math.random() * pendientes.length);
    return validarArchivo(pendientes[i].ruta, maxMB);
  }
  if (reciente) pendientes = [...pendientes].reverse();
  return validarArchivo(pendientes[0].ruta, maxMB);
}
