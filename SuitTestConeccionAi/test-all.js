const { testGemini } = require('./test-gemini');
const { testOllama } = require('./test-ollama');
const { testClaude } = require('./test-claude');

(async () => {
    console.log('=== Test de conexión AI: Gemini / Ollama / Claude ===\n');

    console.log('--- Gemini (API directa) ---');
    await testGemini();

    console.log('\n--- Ollama (local, varios modelos) ---');
    await testOllama();

    console.log('\n--- Claude (Anthropic, API directa) ---');
    await testClaude();
})();
