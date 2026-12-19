// estado.js — Estado en vivo del programa (lo lee el panel web)
import { EventEmitter } from 'node:events';

export const bus = new EventEmitter();
bus.setMaxListeners(50);

export const estado = {
  conectado: false,
  qrDataUrl: null,
  usuario: null,
  ultimoErrorConexion: null,
  eventos: []
};

export function agregarEvento(texto, tipo = 'info') {
  estado.eventos.unshift({ fecha: new Date().toISOString(), texto, tipo });
  if (estado.eventos.length > 50) estado.eventos.length = 50;
  bus.emit('evento', texto);
}
