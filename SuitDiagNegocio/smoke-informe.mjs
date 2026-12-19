import assert from 'assert';
import { renderInforme, correoInforme } from './informe.mjs';
import { diagnosticar } from './motor.js';

const respuestas = [
  {
    rol: 'dirección',
    areas: {
      marketing: { flujo: 'Anuncio -> llamada', herramientas: 'Excel', frecuencia_mes: 40, tiempo_min: 12, dolor: 'Leads sin seguimiento' },
      ventas: { flujo: 'Visita y presupuesto', herramientas: 'Excel', frecuencia_mes: 30, tiempo_min: 120, dolor: 'Presupuesto lento' },
      delivery: { flujo: 'Ejecución', herramientas: 'WhatsApp', frecuencia_mes: 40, tiempo_min: 20, dolor: 'Sin registro' },
      administracion: { flujo: 'Facturas al contador', herramientas: 'Excel y correo', frecuencia_mes: 140, tiempo_min: 10, dolor: 'Picado manual' },
    },
    ciberseguridad: { passwords: 'compartidas_sin_control', mfa_2fa: 'no', backups: 'no_hay', protocolo_bajas: 'no_existe' },
  },
  {
    rol: 'ventas',
    areas: { ventas: { flujo: 'Visita y presupuesto', herramientas: 'Excel', frecuencia_mes: 30, tiempo_min: 180, dolor: 'Presupuesto lento' } },
    ciberseguridad: { passwords: 'compartidas_sin_control', mfa_2fa: 'no', backups: 'manual_disco', protocolo_bajas: 'no_existe' },
  },
];

const payload = diagnosticar({ empresa: 'Clima Norte', sector: 'climatización', empleados: '6-15', respuestas });
const html = renderInforme(payload, { empresa: 'Clima Norte', generadoEn: '2026-11-18T12:00:00Z' });

const ok = (cond, msg) => {
  assert.ok(cond, msg);
  console.log(`ok - ${msg}`);
};

ok(html.includes('Clima Norte'), 'muestra la empresa');
ok(html.includes('Fase 1') && html.includes('Fase 4'), 'incluye las cuatro fases');
ok((html.match(/class="bloque"/g) || []).length >= 11, 'bloques por proceso, oportunidad, veredicto y mes');
ok(html.includes('badge red'), 'marca el veredicto rojo');
ok(html.includes('badge amber'), 'marca los condicionados');
ok(html.includes('class="tbd"'), 'marca los datos por confirmar');
ok(html.includes('Journey') === false, 'sin relleno inventado');
for (const prohibido of ['Reformas', 'Aranda', 'albarán', 'Albarán']) {
  ok(!html.includes(prohibido), `sin contenido heredado: ${prohibido}`);
}

const correo = correoInforme(payload, { empresa: 'Clima Norte' });
ok(correo.startsWith('<!doctype html>'), 'el correo es un documento completo');
ok(correo.includes('<style>') && correo.includes('border-collapse'), 'lleva estilos embebidos');
ok(correo.includes('Clima Norte'), 'el correo trae el informe');

const vacio = renderInforme(diagnosticar({ empresa: 'Vacía', respuestas: [] }), {});
ok(vacio.includes('Por confirmar'), 'sin respuestas todo queda por confirmar');
ok(!vacio.includes('undefined') && !vacio.includes('null'), 'no filtra undefined/null');

console.log('smoke-informe: ok');
