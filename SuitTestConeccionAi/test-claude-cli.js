const { runClaudeCli } = require('./claude-cli');

async function testClaudeCli() {
    const start = Date.now();
    try {
        const result = await runClaudeCli('Responde solo con este JSON exacto: {"ok":true,"proveedor":"claude-cli"}', {
            jsonSchema: { type: 'object', properties: { ok: { type: 'boolean' }, proveedor: { type: 'string' } }, required: ['ok', 'proveedor'] }
        });
        const ms = Date.now() - start;
        console.log(`✅ Claude CLI (suscripción, modelo ${Object.keys(result.modelUsage || {})[0] || '?'}) OK en ${ms}ms — respuesta: ${JSON.stringify(result.structured_output)}`);
        return { ok: true, ms };
    } catch (e) {
        console.log(`❌ Claude CLI falló: ${e.message}`);
        return { ok: false, error: e.message };
    }
}

if (require.main === module) testClaudeCli();
module.exports = { testClaudeCli };
