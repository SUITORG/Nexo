const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

process.env.LEADS_OWNER_EMAIL = 'qa.leads.owner@example.com';

const app = require('./server');

const URL_BASE = process.env.SUPABASE_URL;
const ANON = process.env.SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

const adminHeaders = {
  apikey: SERVICE,
  Authorization: `Bearer ${SERVICE}`,
  'Content-Type': 'application/json',
};

const json = { 'Content-Type': 'application/json' };

async function createUser(suffix) {
  const email = suffix === 'owner' ? process.env.LEADS_OWNER_EMAIL : `qa.leads.${Date.now()}.${suffix}@example.com`;
  const password = 'PruebaLeads2026x';
  const res = await fetch(`${URL_BASE}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { nombre: `QA ${suffix}` } }),
  });
  const body = await res.json();
  assert.strictEqual(res.status, 200, `alta ${suffix}: ${JSON.stringify(body)}`);
  const login = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const sesion = await login.json();
  assert.strictEqual(login.status, 200, `login ${suffix}`);
  return { id: body.id, email, token: sesion.access_token };
}

async function main() {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const users = [];
  const auth = (t) => ({ ...json, Authorization: `Bearer ${t}` });

  try {
    const malo = await fetch(`${base}/api/leads`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ nombre: 'A', empresa: '', email: 'x' }),
    });
    assert.strictEqual(malo.status, 400, 'rechaza lead incompleto');

    const alta = await fetch(`${base}/api/leads`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({
        nombre: 'Ana Prospecto',
        empresa: 'Taller Sur',
        email: 'ana.taller@example.com',
        telefono: '8181234567',
        sector: 'taller mecánico',
        empleados: '6-15',
        mensaje: 'Queremos ordenar el taller',
      }),
    });
    const creado = await alta.json();
    assert.strictEqual(alta.status, 201, `alta de lead: ${JSON.stringify(creado)}`);
    assert.match(creado.id, /^LD-\d{3,}$/, 'id secuencial LD-');

    const duplicado = await fetch(`${base}/api/leads`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ nombre: 'Ana', empresa: 'Taller Sur', email: 'ana.taller@example.com' }),
    });
    assert.strictEqual(duplicado.status, 409, 'no duplica una solicitud abierta');

    const owner = await createUser('owner');
    users.push(owner);
    const otro = await createUser('otro');
    users.push(otro);

    const listaOtro = await fetch(`${base}/api/leads`, { headers: auth(otro.token) });
    assert.strictEqual(listaOtro.status, 403, 'solo el operador ve los leads');

    const lista = await (
      await fetch(`${base}/api/leads`, { headers: auth(owner.token) })
    ).json();
    assert.strictEqual(lista.leads.length >= 1, true, 'el operador ve los leads');
    assert.strictEqual(lista.leads[0].id, creado.id, 'ordenados del más reciente al más viejo');

    const patch = await fetch(`${base}/api/leads/${creado.id}`, {
      method: 'PATCH',
      headers: auth(owner.token),
      body: JSON.stringify({ estado: 'contactado', notas: 'Llamar el lunes' }),
    });
    assert.strictEqual(patch.status, 200, 'el operador cambia el estado');
    const estadoInvalido = await fetch(`${base}/api/leads/${creado.id}`, {
      method: 'PATCH',
      headers: auth(owner.token),
      body: JSON.stringify({ estado: 'inventado' }),
    });
    assert.strictEqual(estadoInvalido.status, 400, 'estado inválido rechazado');

    const conversion = await fetch(`${base}/api/leads/${creado.id}/convert`, {
      method: 'POST',
      headers: auth(owner.token),
    });
    const convertido = await conversion.json();
    assert.strictEqual(conversion.status, 201, `convertir: ${JSON.stringify(convertido)}`);
    assert.match(convertido.company.id, /^EMP-\d{3,}$/, 'crea empresa real');
    assert.match(convertido.company.codigo_invitacion, /^[A-Z0-9]{6}$/, 'con código de invitación');

    const otraVez = await fetch(`${base}/api/leads/${creado.id}/convert`, {
      method: 'POST',
      headers: auth(owner.token),
    });
    assert.strictEqual(otraVez.status, 409, 'no convierte dos veces el mismo lead');

    const companyId = convertido.company.id;
    const codigo = convertido.company.codigo_invitacion;

    const { data: miembros } = await (
      await fetch(`${URL_BASE}/rest/v1/dn_members?select=id&company_id=eq.${companyId}`, { headers: adminHeaders })
    ).json()
      .then((d) => ({ data: d }))
      .catch(() => ({ data: [] }));
    assert.strictEqual((miembros || []).length, 0, 'la empresa convertida arranca sin miembros');

    const primero = await createUser('primero');
    users.push(primero);
    const entra = await fetch(`${base}/api/join`, {
      method: 'POST',
      headers: auth(primero.token),
      body: JSON.stringify({ codigo, rol: 'direccion' }),
    });
    const unido = await entra.json();
    assert.strictEqual(entra.status, 201, `el cliente entra a la empresa convertida: ${JSON.stringify(unido)}`);
    assert.strictEqual(unido.member.company_id, companyId, 'queda en la empresa del lead');

    const otroMas = await createUser('tercero');
    users.push(otroMas);
    const adminInvalido = await fetch(`${base}/api/join`, {
      method: 'POST',
      headers: auth(otroMas.token),
      body: JSON.stringify({ codigo, rol: 'admin' }),
    });
    assert.strictEqual(adminInvalido.status, 400, 'admin no es un rol elegible al unirse');

    const notaSuelta = await fetch(`${base}/api/leads/${creado.id}`, {
      method: 'PATCH',
      headers: auth(owner.token),
      body: JSON.stringify({ notas: 'Código enviado' }),
    });
    assert.strictEqual(notaSuelta.status, 200, 'guarda notas sin cambiar estado');

    console.log('smoke-leads: ok (alta pública, duplicado, operador, estados, conversión, acceso del cliente)');
  } finally {
    server.close();
    for (const u of users) {
      await fetch(`${URL_BASE}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: adminHeaders }).catch(() => {});
    }
    await fetch(`${URL_BASE}/rest/v1/dn_leads?email=eq.ana.taller@example.com`, {
      method: 'DELETE',
      headers: adminHeaders,
    }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('smoke-leads: FALLO —', err.message);
  process.exit(1);
});
