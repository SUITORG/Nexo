// Subconjunto sano de los modelos instalados (`ollama list` tiene 17,
// muchos "uncensored/abliterated" sin sentido para este test) — 3 alcanza
// para probar el vector, no hace falta correr los 17.
const OLLAMA_MODELS = ['llama3.2:latest', 'qwen2.5-coder:14b', 'gemma4:12b'];

async function testOllamaModel(model) {
    const start = Date.now();
    try {
        const res = await fetch('http://localhost:11434/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model,
                prompt: 'Responde solo con este JSON exacto: {"ok":true,"proveedor":"ollama"}',
                stream: false
            }),
            signal: AbortSignal.timeout(60000)
        });
        const json = await res.json();
        const ms = Date.now() - start;
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        console.log(`✅ Ollama (${model}) OK en ${ms}ms — respuesta: ${(json.response || '').trim().slice(0, 80)}`);
        return { ok: true, ms };
    } catch (e) {
        console.log(`❌ Ollama (${model}) falló: ${e.message}`);
        return { ok: false, error: e.message };
    }
}

async function testOllama() {
    const results = {};
    for (const model of OLLAMA_MODELS) {
        results[model] = await testOllamaModel(model);
    }
    return results;
}

if (require.main === module) testOllama();
module.exports = { testOllama, testOllamaModel, OLLAMA_MODELS };
