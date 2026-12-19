const assert = require('assert');
const app = require('./server');

async function main() {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const health = await fetch(`${base}/api/health`);
    assert.strictEqual(health.status, 200, 'health 200');
    const body = await health.json();
    assert.strictEqual(body.ok, true, 'health.ok');
    assert.strictEqual(body.supabase, true, 'credenciales supabase presentes');
    assert.strictEqual(body.service_role, true, 'service_role presente');

    const index = await fetch(`${base}/`);
    assert.strictEqual(index.status, 200, 'index 200');
    assert.match(await index.text(), /SuitDiagNegocio/, 'index contiene el título');

    const config = await fetch(`${base}/config.js`);
    assert.strictEqual(config.status, 200, 'config.js 200');
    const configText = await config.text();
    assert.match(configText, /window\.SUIT_CONFIG=/, 'config expone SUIT_CONFIG');
    assert.match(configText, /supabaseUrl":\s*"https:\/\//, 'config trae la url');

    const vendor = await fetch(`${base}/vendor/supabase/supabase.js`);
    assert.strictEqual(vendor.status, 200, 'vendor supabase 200');

    const registerBad = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'no-es-correo', password: 'corta' }),
    });
    assert.strictEqual(registerBad.status, 400, 'registro inválido rechazado');
    const badBody = await registerBad.json();
    assert.strictEqual(badBody.error, 'Correo inválido', 'mensaje de correo inválido');

    const registerWeak = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'prueba@example.com', password: 'sololetras' }),
    });
    assert.strictEqual(registerWeak.status, 400, 'contraseña débil rechazada');

    console.log('smoke: ok (health, index, config, vendor, validación de registro)');
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error('smoke: FALLO —', err.message);
  process.exit(1);
});
