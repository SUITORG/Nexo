import fs from 'fs';
import path from 'path';

const clienteDir = process.argv[2] || './';
console.log(`🔍 Ejecutando auditoría de integridad y privacidad en: ${clienteDir}`);

const files = fs.readdirSync(clienteDir).filter(f => f.startsWith('respuestas-') && f.endsWith('.json'));

if (files.length === 0) {
  console.error('❌ Error: No se encontraron archivos respuestas-*.json');
  process.exit(1);
}

const regexPII = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)|(\+?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3}[\s.-]?\d{3})|(password|contraseña|clave:\s*\S+)/i;

let errores = 0;
files.forEach(file => {
  const content = fs.readFileSync(path.join(clienteDir, file), 'utf-8');
  if (regexPII.test(content)) {
    console.error(`🚨 ALERTA DE SEGURIDAD en ${file}: Se detectaron posibles datos personales (email/teléfono) o contraseñas en texto plano. Deteniendo proceso.`);
    errores++;
  }
  try {
    JSON.parse(content);
    console.log(`✅ ${file}: Estructura JSON válida.`);
  } catch (e) {
    console.error(`❌ ${file}: JSON malformado.`);
    errores++;
  }
});

if (errores > 0) process.exit(1);
console.log('🟢 Auditoría superada con éxito. Listo para procesar las 4 fases.');
