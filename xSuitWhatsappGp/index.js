#!/usr/bin/env node
// SuitWhatsappGp — punto de entrada
// Uso:
//   npm start                    → Panel + publicación automática (recomendado)
//   node index.js publicar-ya    → Publica una foto/video ahora mismo
//   node index.js desconectar    → Borra la sesión guardada (pedirá QR de nuevo)
//   node index.js ayuda          → Ayuda
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { RAIZ, DIR_AUTH, cargarConfig, asegurarCarpetas } from './src/config.js';
import { info, aviso, error, exito, banner } from './src/logs.js';
import { iniciar, fijarPuertoPanel, obtenerSocket } from './src/conexion.js';
import { iniciarPanel } from './src/panel.js';
import { iniciarProgramador, detalleProxima } from './src/calendario.js';
import { publicarFlujo } from './src/publicar.js';
import { iniciarContactos } from './src/contactos.js';

const AYUDA = `
SuitWhatsappGp — ayuda

Uso:
  npm start                      Panel + publicación automática (recomendado)
  node index.js publicar-ya      Publica UNA foto/video ahora mismo
  node index.js desconectar      Borra la sesión guardada (pedirá QR de nuevo)
  node index.js ayuda            Muestra esta ayuda

Opciones para "publicar-ya":
  --grupo "Nombre"     Grupo de destino (si no, el guardado en el panel)
  --grupo-id ID        ID exacto del grupo (si hay nombres repetidos)
  --archivo "ruta"     Archivo específico a publicar
  --carpeta "ruta"     Carpeta alternativa de fotos/videos
  --caption "texto"    Texto del pie de foto
  --sin-estado         No publicar en Historias (solo en el grupo)
  --solo-estado        Publicar solo en Historias
  --reciente           Usar el archivo más NUEVO (por defecto: el más antiguo pendiente)
  --aleatorio          Usar un archivo al azar
  --difusion           Forzar modo difusión (enviar a los destinatarios del panel)
  --dry-run            Simular la publicación sin enviar nada (prueba)

Opciones generales:
  --puerto N           Puerto del panel (por defecto 3000, o "panelPuerto" en config.json)

El panel se abre en: http://localhost:3000
`;

let valores;
let posicionales;
try {
  const analizado = parseArgs({
    options: {
      grupo: { type: 'string' },
      'grupo-id': { type: 'string' },
      archivo: { type: 'string' },
      carpeta: { type: 'string' },
      caption: { type: 'string' },
      puerto: { type: 'string' },
      'sin-estado': { type: 'boolean' },
      'solo-estado': { type: 'boolean' },
      reciente: { type: 'boolean' },
      aleatorio: { type: 'boolean' },
      difusion: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      ayuda: { type: 'boolean' },
      help: { type: 'boolean' }
    },
    allowPositionals: true
  });
  valores = analizado.values;
  posicionales = analizado.positionals;
} catch (e) {
  console.error('❌ Opción no reconocida: ' + e.message);
  console.error('   Usa "node index.js ayuda" para ver las opciones disponibles.');
  process.exit(1);
}

const comando = (posicionales[0] || '').toLowerCase();

if (valores.ayuda || valores.help || comando === 'ayuda' || comando === 'help') {
  console.log(AYUDA);
  process.exit(0);
}

asegurarCarpetas();
let config = cargarConfig();

if (comando === 'desconectar') {
  if (fs.existsSync(DIR_AUTH)) {
    fs.rmSync(DIR_AUTH, { recursive: true, force: true });
    exito('Sesión borrada (carpeta auth/). La próxima vez se pedirá escanear el QR.');
  } else {
    info('No había ninguna sesión guardada; nada que borrar.');
  }
  process.exit(0);
}

if (comando === 'publicar-ya') {
  await modoPublicarYa();
} else if (comando === '') {
  await modoServidor();
} else {
  console.error(`❌ Comando no reconocido: "${comando}". Usa "node index.js ayuda".`);
  process.exit(1);
}

async function modoPublicarYa() {
  fijarPuertoPanel(Number(valores.puerto) || config.panelPuerto || 3000);
  banner('SuitWhatsappGp — publicación inmediata');
  await iniciar();
  try {
    const resultado = await publicarFlujo({
      config,
      opciones: {
        grupo: valores.grupo,
        grupoId: valores['grupo-id'],
        archivo: valores.archivo,
        carpeta: valores.carpeta,
        caption: valores.caption,
        sinEstado: valores['sin-estado'],
        soloEstado: valores['solo-estado'],
        reciente: valores.reciente,
        aleatorio: valores.aleatorio,
        difusion: valores.difusion,
        dryRun: valores['dry-run']
      },
      origen: 'cli',
      esperarConexionSiHaceFalta: true,
      esperaMaxMs: 10 * 60 * 1000
    });
    if (resultado.ok) {
      console.log('\n' + resultado.mensaje);
      process.exit(0);
    } else {
      console.error('\n' + (resultado.mensaje || '❌ No se pudo publicar.'));
      process.exit(1);
    }
  } catch (e) {
    error('Error inesperado al publicar.', e);
    process.exit(1);
  }
}

function comprobarPuertoLibre(puerto) {
  return new Promise((resolve, reject) => {
    const sonda = net.createServer();
    sonda.once('error', (e) => {
      if (e.code === 'EADDRINUSE') {
        reject(new Error(`El puerto ${puerto} está ocupado: probablemente ya tienes SuitWhatsappGp abierto en otra ventana. Cierra la otra ventana o abre con otro puerto: node index.js --puerto 3100`));
      } else {
        reject(e);
      }
    });
    sonda.once('listening', () => sonda.close(() => resolve()));
    sonda.listen(puerto);
  });
}

async function modoServidor() {
  const puerto = Number(valores.puerto) || Number(config.panelPuerto) || 3000;
  fijarPuertoPanel(puerto);
  try {
    await comprobarPuertoLibre(puerto);
  } catch (e) {
    error(e.message);
    process.exit(1);
  }
  const obtenerConfig = () => config;

  iniciarPanel({
    puerto,
    obtenerConfig,
    alGuardarConfig: (nuevo) => { config = nuevo; }
  });

  iniciarProgramador({
    obtenerConfig,
    ejecutar: async () => await publicarFlujo({
      config: obtenerConfig(),
      opciones: {},
      origen: 'calendario',
      esperarConexionSiHaceFalta: true,
      esperaMaxMs: 2 * 60 * 1000
    })
  });

  banner('══════════════════════════════════════════════════');
  banner(' SuitWhatsappGp — Publicador para tu WhatsApp personal');
  banner(` Carpeta del proyecto : ${RAIZ}`);
  banner(` Panel de control     : http://localhost:${puerto}`);
  banner(` Fotos y videos       : ${path.join(RAIZ, 'media')}`);
  banner(` Enviados             : ${path.join(RAIZ, 'media', 'enviados')}`);
  banner('══════════════════════════════════════════════════');
  info('Iniciando conexión con WhatsApp...');

  await iniciar();

  iniciarContactos({ obtenerSocket });

  if (!config.modoAuto) {
    aviso('El modo automático está APAGADO. Actívalo en el panel (o usa el botón "Publicar ahora").');
  } else {
    const prox = detalleProxima(config.calendario);
    if (prox) info(`📅 Próxima publicación automática: ${prox.texto}`);
    else aviso('📅 El modo automático está activado, pero el calendario no tiene entradas válidas.');
  }
}

process.on('uncaughtException', (e) => {
  error('Error no capturado (el programa sigue funcionando; revisa el detalle).', e);
});
process.on('unhandledRejection', (e) => {
  error('Promesa rechazada sin manejar (el programa sigue funcionando).', e);
});
