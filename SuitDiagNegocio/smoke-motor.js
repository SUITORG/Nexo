const assert = require('assert');
const { diagnosticar } = require('./motor');

function ok(cond, msg) {
  assert.ok(cond, msg);
  console.log(`ok - ${msg}`);
}

function base(rol, over = {}) {
  return {
    rol,
    areas: {
      marketing: { flujo: 'Anuncio en redes y llamada', herramientas: 'Excel y WhatsApp', frecuencia_mes: 45, tiempo_min: 15, dolor: 'Se pierden leads sin seguimiento' },
      ventas: { flujo: 'Visita y presupuesto', herramientas: 'Excel', frecuencia_mes: 30, tiempo_min: 120, dolor: 'Presupuestos tardan días' },
      delivery: { flujo: 'Ejecución por obra', herramientas: 'WhatsApp', frecuencia_mes: 40, tiempo_min: 20, dolor: 'Materiales sin registrar' },
      administracion: { flujo: 'Facturas al contable', herramientas: 'Excel y correo', frecuencia_mes: 140, tiempo_min: 10, dolor: 'Picado manual de facturas' },
      ...over.areas,
    },
    ciberseguridad: {
      passwords: 'gestor_corporativo',
      mfa_2fa: 'si_todos',
      backups: 'automaticas_nube',
      protocolo_bajas: 'protocolo_inmediato',
      ...over.ciberseguridad,
    },
  };
}

const casoA = diagnosticar({
  empresa: 'Taller Norte',
  sector: 'servicios',
  empleados: '6-15',
  respuestas: [base('dirección'), base('ventas', { areas: { ventas: { flujo: 'Visita y presupuesto', herramientas: 'Excel', frecuencia_mes: 30, tiempo_min: 180, dolor: 'Presupuestos tardan días' } } })],
});

const textoA = JSON.stringify(casoA);
for (const prohibido of ['Reformas', 'Aranda', 'albarán', 'Albarán', 'Obra']) {
  ok(!textoA.includes(prohibido), `sin contenido heredado: ${prohibido}`);
}

const ventas = casoA.fase1.procesos.find((p) => p.areaKey === 'ventas');
ok(ventas.tiempo_min.estado === 'por_confirmar', 'tiempo divergente queda por confirmar');
ok(ventas.tiempo_min.detalles.length === 2, 'guarda el detalle por rol de la divergencia');

const oppVentas = casoA.fase2.oportunidades.find((o) => o.areaKey === 'ventas');
ok(oppVentas.ahorro_calculado.startsWith('Por confirmar:'), 'oportunidad divergente no inventa horas');
ok(oppVentas.estado_dato === 'por_confirmar', 'oportunidad divergente marcada por_confirmar');

const oppMkt = casoA.fase2.oportunidades.find((o) => o.areaKey === 'marketing');
ok(oppMkt.estado_dato === 'confirmado', 'oportunidad con datos claros queda confirmada');
ok(Math.abs(oppMkt.horas_mes - 11.25) < 0.01, 'ahorro calculado 45×15 min = 11.25 h/mes');

ok(casoA.fase3.evaluacion_oportunidades.every((e) => e.veredicto === 'Apta'), 'sin brechas de seguridad todas son aptas');

const ids = casoA.fase2.oportunidades.map((o) => o.id);
const roadmapTexto = JSON.stringify(casoA.fase4);
for (const id of ids) {
  const veces = (roadmapTexto.match(new RegExp(id, 'g')) || []).length;
  ok(veces === 1, `${id} aparece exactamente una vez en el roadmap`);
}
ok(casoA.fase4.meses.length === 3, 'roadmap de 3 meses');

const casoB = diagnosticar({
  empresa: 'Contadores Sur',
  sector: 'servicios',
  respuestas: [base('dirección', { ciberseguridad: { passwords: 'compartidas_sin_control', backups: 'no_hay', protocolo_bajas: 'no_existe' } })],
});

const oppAdmin = casoB.fase2.oportunidades.find((o) => o.areaKey === 'administracion');
const evalAdmin = casoB.fase3.evaluacion_oportunidades.find((e) => e.opp_id === oppAdmin.id);
ok(evalAdmin.veredicto === 'No se propone' && evalAdmin.color === 'red', 'integración sin respaldos no se propone');
ok(casoB.resumen.brechas_seguridad.length === 3, 'detecta 3 brechas de seguridad');
ok(JSON.stringify(casoB.fase4.meses[0]).includes('copia automática'), 'mes 1 arranca con la brecha de respaldos');
ok(JSON.stringify(casoB.fase4.meses[2]).includes('Reevaluar'), 'mes 3 reevalúa lo bloqueado');

const casoB2 = diagnosticar({
  empresa: 'Dudas Respaldo',
  respuestas: [base('dirección'), base('administracion', { ciberseguridad: { backups: 'manual_disco' } })],
});
const evalB2 = casoB2.fase3.evaluacion_oportunidades.find((e) => e.opp_id === 'OPP-04');
ok(evalB2.color === 'red', 'integración con respaldos sin confirmar tampoco se propone');

const casoC = diagnosticar({ empresa: 'Vacía', respuestas: [] });ok(casoC.fase2.oportunidades.length === 4, 'genera una oportunidad por área sin respuestas');
ok(casoC.resumen.horas_mes_confirmadas === 0, 'no inventa horas sin datos');
ok(casoC.resumen.datos_por_confirmar === 4, 'marca todo por confirmar sin datos');

console.log('smoke-motor: ok');
