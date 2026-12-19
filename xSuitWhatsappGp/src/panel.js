// panel.js — Panel de control local (http://localhost:3000)
import express from 'express';
import path from 'node:path';
import { RAIZ, aplicarCambiosConfig, guardarConfig } from './config.js';
import { estado } from './estado.js';
import { info, error, leerHistorial } from './logs.js';
import { detalleProxima } from './calendario.js';
import { listarGrupos } from './grupos.js';
import { obtenerSocket } from './conexion.js';
import { listarPendientes, resolverCarpeta } from './media.js';
import { publicarFlujo } from './publicar.js';
import { resumen as resumenContactos, sincronizarContactos, listarContactos } from './contactos.js';

export function iniciarPanel({ puerto, obtenerConfig, alGuardarConfig }) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(path.join(RAIZ, 'panel')));

  app.get('/api/estado', (req, res) => {
    const config = obtenerConfig();
    let pendientes = 0;
    try {
      pendientes = listarPendientes(resolverCarpeta(config.carpetaMedia, RAIZ)).length;
    } catch { /* carpeta sin acceso */ }
    res.json({
      ok: true,
      conectado: estado.conectado,
      usuario: estado.usuario,
      qr: estado.qrDataUrl,
      ultimoErrorConexion: estado.ultimoErrorConexion,
      eventos: estado.eventos.slice(0, 30),
      config,
      pendientes,
      proxima: detalleProxima(config.calendario),
      contactos: resumenContactos(),
      historial: leerHistorial().slice(0, 25)
    });
  });

  app.get('/api/grupos', async (req, res) => {
    const sock = obtenerSocket();
    if (!sock || !estado.conectado) {
      return res.json({ ok: false, error: 'Aún no estás conectado a WhatsApp. Escanea el QR y espera a que el estado diga "Conectado".' });
    }
    try {
      res.json({ ok: true, grupos: await listarGrupos(sock) });
    } catch (e) {
      error('No se pudieron listar los grupos de WhatsApp.', e);
      res.json({ ok: false, error: e.message });
    }
  });

  app.post('/api/contactos/sync', async (req, res) => {
    const sock = obtenerSocket();
    if (!sock || !estado.conectado) {
      return res.json({ ok: false, error: 'Aún no estás conectado a WhatsApp. Escanea el QR y espera a "Conectado".' });
    }
    try {
      const r = await sincronizarContactos(sock);
      res.json({ ok: true, ...r });
    } catch (e) {
      error('No se pudieron sincronizar los contactos.', e);
      res.json({ ok: false, error: e.message });
    }
  });

  app.get('/api/contactos', (req, res) => {
    res.json({ ok: true, ...resumenContactos(), contactos: listarContactos() });
  });

  app.get('/contactos', (req, res) => {
    res.sendFile(path.join(RAIZ, 'panel', 'contactos.html'));
  });

  app.post('/api/config', (req, res) => {
    try {
      const nuevos = aplicarCambiosConfig(obtenerConfig(), req.body || {});
      guardarConfig(nuevos);
      if (typeof alGuardarConfig === 'function') alGuardarConfig(nuevos);
      res.json({ ok: true, config: nuevos });
    } catch (e) {
      res.status(400).json({ ok: false, error: e.message });
    }
  });

  app.post('/api/publicar-ya', async (req, res) => {
    if (!estado.conectado) {
      return res.json({ ok: false, mensaje: '❌ No estás conectado a WhatsApp. Escanea el QR y espera a que el estado diga "Conectado".' });
    }
    const resultado = await publicarFlujo({
      config: obtenerConfig(),
      opciones: {},
      origen: 'panel',
      esperarConexionSiHaceFalta: false
    });
    res.json(resultado);
  });

  const servidor = app.listen(puerto, () => {
    info(`Panel web listo: http://localhost:${puerto}`);
  });
  servidor.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      error(`El puerto ${puerto} está ocupado: probablemente ya tienes SuitWhatsappGp abierto en otra ventana. Cierra la otra ventana o abre con otro puerto: node index.js --puerto 3100`);
    } else {
      error('Error al iniciar el panel web.', e);
    }
    setTimeout(() => process.exit(1), 300);
  });
  return servidor;
}
