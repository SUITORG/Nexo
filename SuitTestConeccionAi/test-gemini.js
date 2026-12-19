const { loadParentEnv } = require('./env');
loadParentEnv();

async function testGemini() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.log('❌ Gemini: GEMINI_API_KEY no configurada (revisa .env en la raíz de SuitOrg)');
        return { ok: false, error: 'sin API key' };
    }
    const model = process.env.BRIEF_GEMINI_MODEL || 'gemini-flash-latest';
    const start = Date.now();
    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: 'Responde solo con este JSON exacto: {"ok":true,"proveedor":"gemini"}' }] }],
                generationConfig: { temperature: 0, maxOutputTokens: 100, responseMimeType: 'application/json' }
            }),
            signal: AbortSignal.timeout(20000)
        });
        const json = await res.json();
        const ms = Date.now() - start;
        if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`);
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        console.log(`✅ Gemini (${model}) OK en ${ms}ms — respuesta: ${text}`);
        return { ok: true, ms };
    } catch (e) {
        console.log(`❌ Gemini falló: ${e.message}`);
        return { ok: false, error: e.message };
    }
}

if (require.main === module) testGemini();
module.exports = { testGemini };
