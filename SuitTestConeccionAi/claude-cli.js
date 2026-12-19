// Vector alterno a test-claude.js / generate-brief-claude.js: en vez de
// pegarle a api.anthropic.com (créditos de pago aparte), usa el propio CLI
// de Claude Code ya instalado y autenticado con la suscripción del usuario
// (claude.ai / plan "pro") — "lo que ya está pagando".
//
// Clave: si ANTHROPIC_API_KEY está en el entorno, el CLI la prioriza sobre
// la sesión de suscripción (confirmado en vivo: con la key puesta, el
// CLI intenta la API de pago sin crédito). Por eso cada llamada se hace en
// un subproceso con esa variable quitada SOLO ahí — nunca se toca el
// entorno real del usuario.
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

async function runClaudeCli(userContent, { systemPrompt, model = 'sonnet', jsonSchema } = {}) {
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY;

    const args = ['-p', userContent, '--model', model, '--output-format', 'json'];
    if (systemPrompt) args.push('--system-prompt', systemPrompt);
    if (jsonSchema) args.push('--json-schema', JSON.stringify(jsonSchema));

    const { stdout } = await execFileAsync('claude', args, {
        env,
        timeout: 120000,
        maxBuffer: 10 * 1024 * 1024
    });

    const parsed = JSON.parse(stdout);
    if (parsed.is_error) throw new Error(parsed.result || 'claude -p devolvió is_error=true');
    return parsed;
}

module.exports = { runClaudeCli };
