const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

const app = require('./server');

const URL_BASE = process.env.SUPABASE_URL;
const ANON = process.env.SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

const authHeaders = (token) => ({
  apikey: ANON,
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

const adminHeaders = {
  apikey: SERVICE,
  Authorization: `Bearer ${SERVICE}`,
  'Content-Type': 'application/json',
};

async function createUser(suffix) {
  const email = `qa.diag.${Date.now()}.${suffix}@example.com`;
  const password = 'PruebaDiag2026x';
  const res = await fetch(`${URL_BASE}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { nombre: `QA ${suffix}` } }),
  });
  const body = await res.json();
  assert.strictEqual(res.status, 200, `alta de usuario ${suffix}: ${JSON.stringify(body)}`);
  return { id: body.id, email, password };
}

async function signIn(user) {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: user.password }),
  });
  const body = await res.json();
  assert.strictEqual(res.status, 200, `login: ${JSON.stringify(body)}`);
  return body.access_token;
}

async function main() {
  assert.ok(URL_BASE && ANON && SERVICE, 'faltan credenciales Supabase');

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const users = [];

  try {
    const a = await createUser('a');
    users.push(a);
    const tokenA = await signIn(a);

    const crearRes = await fetch(`${base}/api/company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ nombre: 'QA Empresa A', sector: 'servicios', empleados: '6-15' }),
    });
    const creada = await crearRes.json();
    assert.strictEqual(crearRes.status, 201, `crear empresa: ${JSON.stringify(creada)}`);
    const { company, member } = creada;
    assert.match(company.id, /^EMP-\d{3,}$/, 'id secuencial EMP-');
    assert.match(company.codigo_invitacion, /^[A-Z0-9]{6}$/, 'código de invitación 6 chars');
    assert.match(member.id, /^MIE-\d{3,}$/, 'id secuencial MIE-');
    assert.strictEqual(member.rol, 'admin', 'quien crea queda como admin');

    const repetida = await fetch(`${base}/api/company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ nombre: 'Otra', empleados: '1-5' }),
    });
    assert.strictEqual(repetida.status, 409, 'no se puede crear dos empresas con la misma cuenta');

    const b = await createUser('b');
    users.push(b);
    const tokenB = await signIn(b);

    const leakRes = await fetch(`${URL_BASE}/rest/v1/dn_companies?select=id,nombre`, {
      headers: authHeaders(tokenB),
    });
    assert.deepStrictEqual(await leakRes.json(), [], 'RLS: un extraño no ve empresas ajenas');

    const autoJoin = await fetch(`${URL_BASE}/rest/v1/dn_members`, {
      method: 'POST',
      headers: { ...authHeaders(tokenB), Prefer: 'return=representation' },
      body: JSON.stringify({ company_id: company.id, user_id: b.id, rol: 'direccion' }),
    });
    assert.strictEqual(autoJoin.status, 403, 'RLS: ya no se puede auto-añadir a una empresa ajena');

    const malCodigo = await fetch(`${base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ codigo: 'ZZZZZZ', rol: 'ventas' }),
    });
    assert.strictEqual(malCodigo.status, 404, 'código inválido rechazado');

    const joinRes = await fetch(`${base}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ codigo: company.codigo_invitacion, rol: 'ventas' }),
    });
    const unido = await joinRes.json();
    assert.strictEqual(joinRes.status, 201, `join: ${JSON.stringify(unido)}`);
    assert.strictEqual(unido.member.company_id, company.id, 'queda en la empresa del código');
    assert.strictEqual(unido.member.rol, 'ventas', 'respeta el rol elegido');

    const equipo = await (
      await fetch(`${base}/api/company/members`, { headers: { Authorization: `Bearer ${tokenA}` } })
    ).json();
    assert.strictEqual(equipo.members.length, 2, 'el admin ve los dos miembros');
    assert.strictEqual(equipo.members.find((m) => m.rol === 'ventas').contestadas, 0, 'progreso arranca en 0');

    const sinPermiso = await fetch(`${base}/api/company/members`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.strictEqual(sinPermiso.status, 403, 'ventas no ve el panel de equipo');

    const anonimo = await fetch(`${base}/api/company/members`);
    assert.strictEqual(anonimo.status, 401, 'sin sesión no hay acceso');

    const guardado = await fetch(`${URL_BASE}/rest/v1/dn_answers?on_conflict=member_id`, {
      method: 'POST',
      headers: { ...authHeaders(tokenB), Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        company_id: company.id,
        member_id: unido.member.id,
        respuestas: { areas: { ventas: { flujo: 'WhatsApp', dolor: 'Tarifas a mano' } }, ciberseguridad: {} },
        completo: false,
      }),
    });
    assert.strictEqual(guardado.status, 201, 'el miembro guarda sus respuestas');

    const resumen = await (
      await fetch(`${base}/api/company/members`, { headers: { Authorization: `Bearer ${tokenA}` } })
    ).json();
    assert.strictEqual(
      resumen.members.find((m) => m.rol === 'ventas').contestadas,
      2,
      'el admin ve el avance del equipo'
    );

    const informeSinPermiso = await fetch(`${base}/api/company/report`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.strictEqual(informeSinPermiso.status, 403, 'ventas no genera el informe');

    const informeRes = await fetch(`${base}/api/company/report`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const informe = await informeRes.json();
    assert.strictEqual(informeRes.status, 201, `informe: ${JSON.stringify(informe)}`);
    assert.match(informe.report.id, /^INF-\d{3,}$/, 'id secuencial INF-');
    assert.strictEqual(informe.report.version, 1, 'primera versión del informe');
    assert.strictEqual(informe.report.estado, 'borrador', 'nace como borrador');
    assert.strictEqual(informe.resumen.oportunidades_total, 4, 'una oportunidad por área');

    const segundaRes = await fetch(`${base}/api/company/report`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const segunda = await segundaRes.json();
    assert.strictEqual(segunda.report.version, 2, 'regenerar crea versión nueva, no sobreescribe');

    const informesAdmin = await (
      await fetch(`${URL_BASE}/rest/v1/dn_reports?select=id,version,payload&company_id=eq.${company.id}`, {
        headers: authHeaders(tokenA),
      })
    ).json();
    assert.strictEqual(informesAdmin.length, 2, 'el dueño lee sus informes');
    assert.strictEqual(informesAdmin[0].payload.fase1.procesos.length, 4, 'payload guardado completo');

    const informesVentas = await (
      await fetch(`${URL_BASE}/rest/v1/dn_reports?select=id`, { headers: authHeaders(tokenB) })
    ).json();
    assert.deepStrictEqual(informesVentas, [], 'RLS: el informe no lo ve cualquier miembro');

    const envioSinPermiso = await fetch(`${base}/api/company/report/${informe.report.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ email: 'destino@example.com' }),
    });
    assert.strictEqual(envioSinPermiso.status, 403, 'ventas no envía el informe');

    const envioMalCorreo = await fetch(`${base}/api/company/report/${informe.report.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ email: 'no-es-correo' }),
    });
    assert.strictEqual(envioMalCorreo.status, 400, 'rechaza correo de destino inválido');

    const envioInformeAjeno = await fetch(`${base}/api/company/report/INF-999/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ email: 'destino@example.com' }),
    });
    assert.strictEqual(envioInformeAjeno.status, 404, 'no envía un informe de otra empresa');

    if (!process.env.SMTP_HOST) {
      const sinSmtp = await fetch(`${base}/api/company/report/${informe.report.id}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ email: 'destino@example.com' }),
      });
      const cuerpo = await sinSmtp.json();
      assert.strictEqual(sinSmtp.status, 503, 'sin SMTP responde 503 explicando qué falta');
      assert.match(cuerpo.error, /SMTP_HOST/, 'el error dice qué variable falta');
    }

    console.log('smoke-auth: ok (empresa API, join por código, equipo, RLS, respuestas, informe, envío validado)');
    console.log(`smoke-auth: empresa ${company.id} / código ${company.codigo_invitacion}`);
  } finally {
    server.close();
    for (const u of users) {
      await fetch(`${URL_BASE}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: adminHeaders }).catch(
        () => {}
      );
    }
  }
}

main().catch((err) => {
  console.error('smoke-auth: FALLO —', err.message);
  process.exit(1);
});
