import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { diagnosticar } = require('./motor.js');

const inputDir = process.argv[2] || './';
const outDir = process.argv[3] || './workspace/practica-diagnostico';

const files = fs.readdirSync(inputDir).filter((f) => f.startsWith('respuestas-') && f.endsWith('.json'));
const entradas = files.map((f) => JSON.parse(fs.readFileSync(path.join(inputDir, f), 'utf-8')));

if (entradas.length === 0) {
  console.error('No hay archivos de entrada.');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const payload = diagnosticar({
  empresa: entradas[0].meta?.empresa || 'Empresa',
  sector: entradas[0].meta?.sector || null,
  empleados: entradas[0].meta?.empleados || null,
  respuestas: entradas.map((r) => ({
    rol: r.meta?.rol_encuestado || 'general',
    areas: r.areas || {},
    ciberseguridad: r.ciberseguridad || {},
  })),
});

for (const fase of ['fase1', 'fase2', 'fase3', 'fase4']) {
  fs.writeFileSync(path.join(outDir, `${fase}.json`), JSON.stringify(payload[fase], null, 2));
}
fs.writeFileSync(path.join(outDir, 'resumen.json'), JSON.stringify(payload.resumen, null, 2));

console.log(`✅ Diagnóstico generado en ${outDir}`);
console.log(
  `   ${payload.resumen.oportunidades_total} oportunidades · ${payload.resumen.aptas} aptas · ` +
    `${payload.resumen.condicionadas} con condiciones · ${payload.resumen.no_propuestas} no propuestas · ` +
    `${payload.resumen.horas_mes_confirmadas} h/mes confirmadas`
);
