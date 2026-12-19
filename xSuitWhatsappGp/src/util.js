// util.js — Utilidades pequeñas

export function conTiempoLimite(promesa, ms, mensaje) {
  return new Promise((resolve, reject) => {
    const temporizador = setTimeout(() => reject(new Error(mensaje)), ms);
    promesa.then(
      (v) => { clearTimeout(temporizador); resolve(v); },
      (e) => { clearTimeout(temporizador); reject(e); }
    );
  });
}
