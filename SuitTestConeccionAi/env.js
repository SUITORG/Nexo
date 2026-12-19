// Carga GEMINI_API_KEY (y cualquier otra var) del .env de la raíz de SuitOrg,
// sin duplicar secretos en este proyecto. ANTHROPIC_API_KEY ya viene del
// entorno del sistema, no hace falta cargarla de ningún archivo.
const fs = require('fs');
const path = require('path');

function loadParentEnv() {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
        const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
    }
}

module.exports = { loadParentEnv };
