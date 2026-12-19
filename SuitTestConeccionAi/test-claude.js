async function testClaude() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
        console.log('❌ Claude: ANTHROPIC_API_KEY no configurada en el entorno del sistema');
        return { ok: false, error: 'sin API key' };
    }
    const model = process.env.CLAUDE_MODEL || 'claude-sonnet-5';
    const start = Date.now();
    try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model,
                max_tokens: 100,
                messages: [{ role: 'user', content: 'Responde solo con este JSON exacto: {"ok":true,"proveedor":"claude"}' }]
            }),
            signal: AbortSignal.timeout(20000)
        });
        const json = await res.json();
        const ms = Date.now() - start;
        if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`);
        const text = json.content?.[0]?.text;
        console.log(`✅ Claude (${model}) OK en ${ms}ms — respuesta: ${text}`);
        return { ok: true, ms };
    } catch (e) {
        console.log(`❌ Claude falló: ${e.message}`);
        return { ok: false, error: e.message };
    }
}

if (require.main === module) testClaude();
module.exports = { testClaude };
