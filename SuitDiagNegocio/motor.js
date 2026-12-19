const AREAS = [
  { key: 'marketing', nombre: 'Marketing y Captación' },
  { key: 'ventas', nombre: 'Ventas y Presupuestos' },
  { key: 'delivery', nombre: 'Delivery / Ejecución' },
  { key: 'administracion', nombre: 'Administración y Facturación' },
];

const SEGURIDAD = [
  {
    key: 'passwords',
    label: 'Gestión de contraseñas',
    niveles: { gestor_corporativo: 'ok', navegador_o_excel: 'riesgo', compartidas_sin_control: 'critico' },
    acciones: {
      navegador_o_excel: 'Migrar las claves críticas a un gestor de contraseñas corporativo',
      compartidas_sin_control: 'Eliminar las claves compartidas y dar una cuenta por persona',
    },
  },
  {
    key: 'mfa_2fa',
    label: 'Doble factor (2FA)',
    niveles: { si_todos: 'ok', parcial: 'riesgo', no: 'critico' },
    acciones: {
      parcial: 'Extender el 2FA más allá de la banca a correo y carpetas compartidas',
      no: 'Activar 2FA en correo, banca y accesos a carpetas compartidas',
    },
  },
  {
    key: 'backups',
    label: 'Copias de seguridad',
    niveles: { automaticas_nube: 'ok', manual_disco: 'riesgo', no_hay: 'critico' },
    acciones: {
      manual_disco: 'Pasar las copias manuales a automáticas en la nube con historial',
      no_hay: 'Implantar copia automática diaria con prueba de restauración',
    },
  },
  {
    key: 'protocolo_bajas',
    label: 'Protocolo de bajas',
    niveles: { protocolo_inmediato: 'ok', informal: 'riesgo', no_existe: 'critico' },
    acciones: {
      informal: 'Documentar el protocolo de revocación de accesos al salir un empleado',
      no_existe: 'Crear el protocolo de altas y bajas con revocación inmediata',
    },
  },
];

const HERRAMIENTA_MANUAL = /excel|papel|word|whatsapp|cuaderno|hoja de c[aá]lculo|correo/i;

function texto(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

function declarado(v) {
  return texto(v) !== '';
}

function recortar(v, max = 120) {
  const t = texto(v).replace(/\s+/g, ' ');
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function consolidar(respuestas, leer, campo) {
  const valores = respuestas
    .map((r) => ({ rol: r.rol, val: leer(r, campo) }))
    .filter((item) => declarado(item.val));

  if (valores.length === 0) {
    return { estado: 'por_confirmar', valor: 'Por confirmar (dato no declarado)', detalles: [] };
  }
  const unicos = [...new Set(valores.map((v) => texto(v.val).toLowerCase()))];
  if (unicos.length > 1) {
    return { estado: 'por_confirmar', valor: 'Por confirmar (respuestas divergentes)', detalles: valores };
  }
  return { estado: 'confirmado', valor: valores[0].val, detalles: valores };
}

const leerArea = (r, area, campo) => r.areas?.[area]?.[campo];
const leerSeguridad = (r, campo) => r.ciberseguridad?.[campo];

function mapaProcesos({ empresa, sector, respuestas }) {
  return {
    empresa,
    sector,
    procesos: AREAS.map((area) => {
      const flujos = respuestas
        .filter((r) => declarado(leerArea(r, area.key, 'flujo')))
        .map((r) => ({ rol: r.rol, texto: texto(leerArea(r, area.key, 'flujo')) }));
      const dolores = respuestas
        .filter((r) => declarado(leerArea(r, area.key, 'dolor')))
        .map((r) => `${r.rol}: ${texto(leerArea(r, area.key, 'dolor'))}`);
      const roles = [...new Set(respuestas.filter((r) => r.areas?.[area.key]).map((r) => r.rol))];

      return {
        id: `proc_${area.key}`,
        area: area.nombre,
        areaKey: area.key,
        roles_participantes: roles,
        flujos_declarados: flujos.length ? flujos : [{ rol: 'General', texto: 'Por confirmar' }],
        herramientas: consolidar(respuestas, (r, c) => leerArea(r, area.key, c), 'herramientas'),
        frecuencia_mes: consolidar(respuestas, (r, c) => leerArea(r, area.key, c), 'frecuencia_mes'),
        tiempo_min: consolidar(respuestas, (r, c) => leerArea(r, area.key, c), 'tiempo_min'),
        puntos_dolor: dolores,
      };
    }),
  };
}

function calcularAhorro(proceso) {
  const frecuencia = proceso.frecuencia_mes;
  const tiempo = proceso.tiempo_min;

  const porRol = {};
  const sumar = (detalles, campo) => {
    for (const d of detalles || []) {
      const n = Number(d.val);
      if (!Number.isFinite(n)) continue;
      porRol[d.rol] = porRol[d.rol] || {};
      porRol[d.rol][campo] = n;
    }
  };
  sumar(frecuencia.detalles, 'frecuencia');
  sumar(tiempo.detalles, 'tiempo');

  const filas = Object.entries(porRol)
    .filter(([, v]) => Number.isFinite(v.frecuencia) && Number.isFinite(v.tiempo))
    .map(([rol, v]) => ({
      rol,
      frecuencia: v.frecuencia,
      tiempo: v.tiempo,
      horas: (v.frecuencia * v.tiempo) / 60,
    }));

  if (frecuencia.estado === 'confirmado' && tiempo.estado === 'confirmado') {
    const fila = filas[0];
    const horas = fila ? fila.horas : null;
    return {
      estado: 'confirmado',
      horas,
      texto:
        horas === null
          ? 'Por confirmar'
          : `${fila.frecuencia} al mes × ${fila.tiempo} min = ${Math.round(horas * 60)} min/mes (${horas.toFixed(1)} h/mes declaradas).`,
    };
  }

  if (filas.length) {
    const detalle = filas
      .map((f) => `${f.rol}: ${f.frecuencia}/mes × ${f.tiempo} min = ${f.horas.toFixed(1)} h/mes`)
      .join('; ');
    return {
      estado: 'por_confirmar',
      horas: null,
      texto: `Por confirmar: ${detalle}.`,
    };
  }

  return { estado: 'por_confirmar', horas: null, texto: 'Por confirmar (no se declararon volumen y tiempo).' };
}

function tipoOportunidad(proceso) {
  const herramientas = texto(proceso.herramientas.valor);
  if (proceso.areaKey === 'administracion') return 'Integración con sistemas existentes';
  if (HERRAMIENTA_MANUAL.test(herramientas)) return 'Automatización de captura';
  return 'Estandarización';
}

const DIFICULTAD = {
  Estandarización: { nivel: 'Baja', num: 30 },
  'Automatización de captura': { nivel: 'Media', num: 50 },
  'Integración con sistemas existentes': { nivel: 'Alta', num: 70 },
};

function impacto(horas) {
  if (horas === null) return { nivel: 'Por confirmar', num: 50 };
  if (horas >= 20) return { nivel: 'Alto', num: 90 };
  if (horas >= 8) return { nivel: 'Medio', num: 70 };
  return { nivel: 'Bajo', num: 50 };
}

function oportunidadesDe(procesos) {
  return procesos.map((proceso, i) => {
    const ahorro = calcularAhorro(proceso);
    const tipo = tipoOportunidad(proceso);
    const dif = DIFICULTAD[tipo];
    const imp = impacto(ahorro.horas);
    const dolor = proceso.puntos_dolor[0] ? recortar(proceso.puntos_dolor[0], 90) : null;
    const herramientas = declarado(proceso.herramientas.valor) ? recortar(proceso.herramientas.valor, 80) : null;
    const flujo = proceso.flujos_declarados[0]?.texto;

    const accion = {
      Estandarización: `Estandarizar el proceso de ${proceso.area.toLowerCase()} con pasos, responsables y plantillas comunes`,
      'Automatización de captura': `Sustituir la captura manual (${herramientas || 'hojas y mensajes'}) por un formulario único con estados y responsable`,
      'Integración con sistemas existentes': `Preparar la información para integrarla con el sistema actual (${herramientas || 'el programa contable'}) sin doble picado`,
    }[tipo];

    return {
      id: `OPP-${String(i + 1).padStart(2, '0')}`,
      area: proceso.area,
      areaKey: proceso.areaKey,
      titulo: dolor ? `Cerrar el cuello de botella en ${proceso.area}: ${dolor}` : `Ordenar y estandarizar ${proceso.area}`,
      proceso_afectado: declarado(flujo) ? recortar(flujo, 130) : 'Por confirmar (flujo no declarado)',
      tipo,
      descripcion: `${accion}.${dolor ? ` Dolor declarado: ${dolor}.` : ''}`,
      impacto: imp.nivel,
      dificultad: dif.nivel,
      impacto_num: imp.num,
      dificultad_num: dif.num,
      ahorro_calculado: ahorro.texto,
      horas_mes: ahorro.horas,
      estado_dato: ahorro.estado === 'confirmado' ? 'confirmado' : 'por_confirmar',
    };
  });
}

function estadoSeguridad(respuestas) {
  const salida = {};
  for (const campo of SEGURIDAD) {
    const c = consolidar(respuestas, leerSeguridad, campo.key);
    const nivel = c.estado === 'confirmado' ? campo.niveles[texto(c.valor)] || 'por_confirmar' : 'por_confirmar';
    salida[campo.key] = { ...c, label: campo.label, nivel };
  }
  return salida;
}

function evaluar(opp, seg) {
  const criticos = SEGURIDAD.filter((s) => seg[s.key].nivel === 'critico');
  const riesgos = SEGURIDAD.filter((s) => seg[s.key].nivel === 'riesgo');

  const nombres = (lista) => lista.map((s) => `${s.label} (${texto(seg[s.key].valor)})`).join(', ');

  if (
    opp.tipo === 'Integración con sistemas existentes' &&
    seg.backups.nivel !== 'ok'
  ) {
    return {
      opp_id: opp.id,
      titulo: opp.titulo,
      veredicto: 'No se propone',
      color: 'red',
      motivo:
        seg.backups.nivel === 'critico'
          ? `Inviable ahora por riesgo y trazabilidad: ${nombres(criticos)}. Primero hay que asegurar los datos en origen.`
          : 'Inviable hasta confirmar copias de seguridad verificadas: integrar documentos financieros sin respaldo probado expone la operación.',
    };
  }

  if (criticos.length || riesgos.length) {
    return {
      opp_id: opp.id,
      titulo: opp.titulo,
      veredicto: 'Apta con condiciones',
      color: 'amber',
      motivo: `Antes de tocar este proceso hay que cerrar: ${nombres([...criticos, ...riesgos])}.`,
    };
  }

  if (seg.backups?.nivel === 'por_confirmar' || seg.passwords?.nivel === 'por_confirmar') {
    return {
      opp_id: opp.id,
      titulo: opp.titulo,
      veredicto: 'Apta con condiciones',
      color: 'amber',
      motivo: 'Falta confirmar el estado de accesos y copias de seguridad antes de centralizar datos.',
    };
  }

  return {
    opp_id: opp.id,
    titulo: opp.titulo,
    veredicto: 'Apta',
    color: 'green',
    motivo: 'Mejora interna de proceso; no abre nuevas superficies de exposición según lo declarado.',
  };
}

function roadmap({ empresa, oportunidades, evaluaciones, seg }) {
  const porId = new Map(oportunidades.map((o) => [o.id, o]));
  const color = new Map(evaluaciones.map((e) => [e.opp_id, e]));

  const segAcciones = SEGURIDAD.filter((s) => seg[s.key].nivel !== 'ok').map((s) => {
    const valor = texto(seg[s.key].valor);
    const accion = s.acciones[valor] || `Definir y documentar ${s.label.toLowerCase()}`;
    return `${accion} (hoy: ${valor || 'por confirmar'}).`;
  });

  const orden = [...oportunidades].sort(
    (a, b) => b.impacto_num - b.dificultad_num - (a.impacto_num - a.dificultad_num)
  );

  const aptas = orden.filter((o) => color.get(o.id)?.color !== 'red');
  const bloqueadas = orden.filter((o) => color.get(o.id)?.color === 'red');

  const mes1Opp = aptas[0] || null;
  const mes2Opp = aptas.slice(1, 3);
  const mes3Opp = [...aptas.slice(3), ...bloqueadas];

  const pendientesDeDato = oportunidades
    .filter((o) => o.estado_dato === 'por_confirmar')
    .map((o) => `Confirmar volumen y tiempo real de ${o.area.toLowerCase()}`);

  return {
    empresa,
    meses: [
      {
        mes: 'Mes 1',
        titulo: segAcciones.length ? 'Seguridad y orden mínimo' : 'Orden operativo y estándares',
        porque_orden:
          'Cerrar accesos y respaldos antes de centralizar datos evita escalar el desorden a más sistemas.',
        implementacion: mes1Opp
          ? [
              ...(segAcciones.length
                ? segAcciones
                : [`Documentar el flujo actual de ${mes1Opp.area.toLowerCase()} y fijar responsables.`]),
              `Iniciar: ${mes1Opp.titulo} (${mes1Opp.id}).`,
            ]
          : segAcciones,
        resultado: segAcciones.length
          ? 'Accesos y respaldos bajo control; base documental del primer proceso.'
          : 'Procesos documentados y responsabilidades claras.',
        requerimientos_cliente: [
          'Listado de cuentas y personas con acceso a sistemas críticos.',
          ...pendientesDeDato.slice(0, 2),
        ],
      },
      {
        mes: 'Mes 2',
        titulo: 'Primeras mejoras de proceso',
        porque_orden:
          'Con los accesos asegurados, se pueden ordenar las capturas que más tiempo consumen sin sumar riesgo.',
        implementacion: mes2Opp.length
          ? mes2Opp.map((o) => `${o.titulo} (${o.id}).`)
          : ['Definir prioridades con dirección antes de automatizar.'],
        resultado: mes2Opp.length
          ? `Menos tiempo manual en: ${mes2Opp.map((o) => o.area).join(', ')}.`
          : 'Prioridades acordadas con dirección.',
        requerimientos_cliente: [
          'Una hora con el responsable de cada área para validar el nuevo flujo.',
          ...mes2Opp.filter((o) => o.estado_dato === 'por_confirmar').map((o) => `Medir tiempos reales de ${o.area.toLowerCase()}.`),
        ],
      },
      {
        mes: 'Mes 3',
        titulo: 'Consolidación y reevaluación',
        porque_orden:
          'Antes de integrar sistemas hay que comprobar que la captura nueva se sostiene durante un mes completo.',
        implementacion: mes3Opp.length
          ? mes3Opp.map((o) =>
              color.get(o.id)?.color === 'red'
                ? `Reevaluar ${o.titulo} tras cerrar seguridad (${o.id}).`
                : `${o.titulo} (${o.id}).`
            )
          : ['Auditar el cumplimiento del flujo implantado en el Mes 2.'],
        resultado: 'Procesos sostenidos, métricas básicas y decisión informada sobre integraciones.',
        requerimientos_cliente: [
          'Revisión conjunta de indicadores del Mes 2.',
          'Confirmar el formato de importación que acepta el sistema actual.',
        ],
      },
    ],
  };
}

function resumen(oportunidades, evaluaciones, seg) {
  const veredictos = evaluaciones.reduce(
    (acc, e) => {
      if (e.color === 'red') acc.no_propuestas += 1;
      else if (e.color === 'amber') acc.condicionadas += 1;
      else acc.aptas += 1;
      return acc;
    },
    { aptas: 0, condicionadas: 0, no_propuestas: 0 }
  );

  const horas = oportunidades
    .map((o) => o.horas_mes)
    .filter((h) => typeof h === 'number')
    .reduce((a, b) => a + b, 0);

  return {
    oportunidades_total: oportunidades.length,
    ...veredictos,
    horas_mes_confirmadas: Number(horas.toFixed(1)),
    datos_por_confirmar: oportunidades.filter((o) => o.estado_dato === 'por_confirmar').length,
    brechas_seguridad: SEGURIDAD.filter((s) => seg[s.key].nivel !== 'ok').map((s) => s.label),
  };
}

function diagnosticar({ empresa, sector, empleados, respuestas }) {
  const normalizadas = (respuestas || []).map((r) => ({
    rol: r.rol || r.meta?.rol_encuestado || 'general',
    areas: r.areas || {},
    ciberseguridad: r.ciberseguridad || {},
  }));

  const fase1 = mapaProcesos({ empresa, sector, respuestas: normalizadas });
  const oportunidades = oportunidadesDe(fase1.procesos);
  const seg = estadoSeguridad(normalizadas);
  const evaluaciones = oportunidades.map((o) => evaluar(o, seg));
  const fase2 = { empresa, oportunidades };
  const fase3 = { empresa, estado_seguridad: seg, evaluacion_oportunidades: evaluaciones };
  const fase4 = roadmap({ empresa, oportunidades, evaluaciones, seg });

  return {
    empresa,
    sector: sector || null,
    empleados: empleados || null,
    resumen: resumen(oportunidades, evaluaciones, seg),
    fase1,
    fase2,
    fase3,
    fase4,
  };
}

exports.diagnosticar = diagnosticar;
exports.AREAS = AREAS;
exports.SEGURIDAD = SEGURIDAD;
