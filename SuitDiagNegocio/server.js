const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

const express = require('express');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const { diagnosticar } = require('./motor');

const app = express();
const PORT = Number(process.env.PORT || 3022);
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const ROLES = ['direccion', 'operaciones', 'marketing', 'ventas', 'administracion'];
const EMPLEADOS = ['1-5', '6-15', '16-50', '51+'];
const LEAD_ESTADOS = ['nuevo', 'contactado', 'en_proceso', 'informe_enviado', 'cerrado', 'descartado'];

app.use(express.json({ limit: '512kb' }));

function adminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Falta la sesión' });
  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Sesión inválida o expirada' });
  req.user = data.user;
  req.admin = admin;
  next();
}

function nombreDe(user) {
  return (user.user_metadata?.nombre || user.email?.split('@')[0] || 'Sin nombre').toString().trim();
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    modulo: 'SuitDiagNegocio',
    puerto: PORT,
    supabase: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY),
    service_role: Boolean(SUPABASE_SERVICE_ROLE_KEY),
  });
});

app.get('/config.js', (_req, res) => {
  res.type('application/javascript');
  res.set('Cache-Control', 'no-store');
  res.send(
    `window.SUIT_CONFIG=${JSON.stringify({
      supabaseUrl: SUPABASE_URL,
      supabaseAnonKey: SUPABASE_ANON_KEY,
    })};`
  );
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 8 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos, intenta más tarde' },
});

app.post('/api/auth/register', registerLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const nombre = String(req.body?.nombre || '').trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: 'Correo inválido' });
  }
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return res.status(400).json({ error: 'La contraseña debe tener 10+ caracteres, letras y números' });
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'Supabase no configurado en el servidor' });
  }

  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nombre },
  });

  if (error) {
    const dup = /already|registered|exists/i.test(error.message);
    return res.status(dup ? 409 : 400).json({ error: dup ? 'Ese correo ya tiene cuenta' : error.message });
  }

  res.status(201).json({ ok: true, id: data.user?.id });
});

app.post('/api/company', requireAuth, async (req, res) => {
  const nombre = String(req.body?.nombre || '').trim();
  const sector = String(req.body?.sector || '').trim() || null;
  const empleados = String(req.body?.empleados || '').trim();

  if (nombre.length < 2 || nombre.length > 120) {
    return res.status(400).json({ error: 'El nombre de la empresa debe tener entre 2 y 120 caracteres' });
  }
  if (!EMPLEADOS.includes(empleados)) {
    return res.status(400).json({ error: 'Rango de empleados inválido' });
  }

  const admin = req.admin;
  const { data: existente, error: errorExiste } = await admin
    .from('dn_members')
    .select('id')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (errorExiste) return res.status(500).json({ error: errorExiste.message });
  if (existente) return res.status(409).json({ error: 'Ya perteneces a una empresa' });

  const { data: company, error: errorEmpresa } = await admin
    .from('dn_companies')
    .insert({ nombre, sector, empleados, owner_id: req.user.id })
    .select()
    .single();
  if (errorEmpresa) return res.status(400).json({ error: errorEmpresa.message });

  const { data: member, error: errorMiembro } = await admin
    .from('dn_members')
    .insert({
      company_id: company.id,
      user_id: req.user.id,
      email: req.user.email || null,
      nombre: nombreDe(req.user),
      rol: 'admin',
    })
    .select()
    .single();

  if (errorMiembro) {
    await admin.from('dn_companies').delete().eq('id', company.id);
    return res.status(400).json({ error: errorMiembro.message });
  }

  res.status(201).json({ company, member });
});

app.post('/api/join', requireAuth, async (req, res) => {
  const codigo = String(req.body?.codigo || '').trim().toUpperCase();
  const rol = String(req.body?.rol || '').trim();

  if (!/^[A-Z0-9]{6}$/.test(codigo)) {
    return res.status(400).json({ error: 'El código debe tener 6 caracteres' });
  }
  if (!ROLES.includes(rol)) {
    return res.status(400).json({ error: 'Elige tu rol en la empresa' });
  }

  const admin = req.admin;
  const { data: yaEsMiembro, error: errorMiembro } = await admin
    .from('dn_members')
    .select('id, company_id, rol')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (errorMiembro) return res.status(500).json({ error: errorMiembro.message });
  if (yaEsMiembro) {
    return res.status(409).json({ error: 'Ya perteneces a una empresa', company_id: yaEsMiembro.company_id });
  }

  const { data: company, error: errorEmpresa } = await admin
    .from('dn_companies')
    .select('id, nombre, sector, empleados, codigo_invitacion')
    .eq('codigo_invitacion', codigo)
    .eq('activo', true)
    .maybeSingle();
  if (errorEmpresa) return res.status(500).json({ error: errorEmpresa.message });
  if (!company) return res.status(404).json({ error: 'Código no válido' });

  const { data: member, error: errorAlta } = await admin
    .from('dn_members')
    .insert({
      company_id: company.id,
      user_id: req.user.id,
      email: req.user.email || null,
      nombre: nombreDe(req.user),
      rol,
    })
    .select()
    .single();
  if (errorAlta) return res.status(400).json({ error: errorAlta.message });

  res.status(201).json({ company, member });
});

app.get('/api/company/members', requireAuth, async (req, res) => {
  const admin = req.admin;
  const { data: propio, error: errorPropio } = await admin
    .from('dn_members')
    .select('id, company_id, rol')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (errorPropio) return res.status(500).json({ error: errorPropio.message });
  if (!propio) return res.status(404).json({ error: 'No perteneces a una empresa' });
  if (propio.rol !== 'admin' && propio.rol !== 'direccion') {
    return res.status(403).json({ error: 'Solo dirección o administración pueden ver el equipo' });
  }

  const { data: members, error } = await admin
    .from('dn_members')
    .select('id, nombre, email, rol, created_at')
    .eq('company_id', propio.company_id)
    .order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  const { data: answers, error: errorAnswers } = await admin
    .from('dn_answers')
    .select('member_id, respuestas, completo, updated_at')
    .eq('company_id', propio.company_id);
  if (errorAnswers) return res.status(500).json({ error: errorAnswers.message });

  const porMiembro = new Map((answers || []).map((a) => [a.member_id, a]));
  const listado = (members || []).map((m) => {
    const a = porMiembro.get(m.id);
    const respuestas = a?.respuestas || {};
    const contestadas = Object.values(respuestas.areas || {}).reduce(
      (acc, area) => acc + Object.values(area || {}).filter((v) => v !== null && v !== '').length,
      0
    ) + Object.values(respuestas.ciberseguridad || {}).filter((v) => v !== null && v !== '').length;
    return {
      id: m.id,
      nombre: m.nombre || m.email,
      rol: m.rol,
      completo: Boolean(a?.completo),
      contestadas,
      total: 24,
      actualizado: a?.updated_at || null,
    };
  });

  res.json({ company_id: propio.company_id, members: listado });
});

const ETIQUETA_ROL = { admin: 'dirección', direccion: 'dirección' };

function tieneContenido(respuestas) {
  const areas = Object.values(respuestas?.areas || {});
  const seg = Object.values(respuestas?.ciberseguridad || {});
  return [...areas.flatMap((a) => Object.values(a || {})), ...seg].some(
    (v) => v !== null && v !== undefined && String(v).trim() !== ''
  );
}

app.post('/api/company/report', requireAuth, async (req, res) => {
  const admin = req.admin;
  const { data: propio, error: errorPropio } = await admin
    .from('dn_members')
    .select('id, company_id, rol')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (errorPropio) return res.status(500).json({ error: errorPropio.message });
  if (!propio) return res.status(404).json({ error: 'No perteneces a una empresa' });
  if (propio.rol !== 'admin' && propio.rol !== 'direccion') {
    return res.status(403).json({ error: 'Solo dirección o administración pueden generar el informe' });
  }

  const { data: company, error: errorEmpresa } = await admin
    .from('dn_companies')
    .select('id, nombre, sector, empleados')
    .eq('id', propio.company_id)
    .single();
  if (errorEmpresa) return res.status(500).json({ error: errorEmpresa.message });

  const { data: members, error: errorMembers } = await admin
    .from('dn_members')
    .select('id, rol, nombre')
    .eq('company_id', propio.company_id);
  if (errorMembers) return res.status(500).json({ error: errorMembers.message });

  const { data: answers, error: errorAnswers } = await admin
    .from('dn_answers')
    .select('member_id, respuestas')
    .eq('company_id', propio.company_id);
  if (errorAnswers) return res.status(500).json({ error: errorAnswers.message });

  const rolPorMiembro = new Map((members || []).map((m) => [m.id, m.rol]));
  const respuestas = (answers || [])
    .filter((a) => tieneContenido(a.respuestas))
    .map((a) => {
      const rol = rolPorMiembro.get(a.member_id) || 'general';
      return {
        rol: ETIQUETA_ROL[rol] || rol,
        areas: a.respuestas?.areas || {},
        ciberseguridad: a.respuestas?.ciberseguridad || {},
      };
    });

  if (respuestas.length === 0) {
    return res.status(409).json({ error: 'Todavía no hay respuestas para diagnosticar' });
  }

  const payload = diagnosticar({
    empresa: company.nombre,
    sector: company.sector,
    empleados: company.empleados,
    respuestas,
  });

  const { data: ultimo, error: errorUltimo } = await admin
    .from('dn_reports')
    .select('version')
    .eq('company_id', company.id)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (errorUltimo) return res.status(500).json({ error: errorUltimo.message });

  const { data: report, error: errorReport } = await admin
    .from('dn_reports')
    .insert({
      company_id: company.id,
      version: (ultimo?.version || 0) + 1,
      payload,
      estado: 'borrador',
    })
    .select('id, version, estado, created_at')
    .single();
  if (errorReport) return res.status(400).json({ error: errorReport.message });

  res.status(201).json({ report, resumen: payload.resumen, fase4: payload.fase4 });
});

const SMTP = {
  host: process.env.SMTP_HOST || '',
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
};

function transporte() {
  return nodemailer.createTransport({
    host: SMTP.host,
    port: SMTP.port,
    secure: SMTP.port === 465,
    auth: SMTP.user ? { user: SMTP.user, pass: SMTP.pass } : undefined,
  });
}

app.post('/api/company/report/:id/send', requireAuth, async (req, res) => {
  const admin = req.admin;
  const { data: propio, error: errorPropio } = await admin
    .from('dn_members')
    .select('company_id, rol')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (errorPropio) return res.status(500).json({ error: errorPropio.message });
  if (!propio) return res.status(404).json({ error: 'No perteneces a una empresa' });
  if (propio.rol !== 'admin' && propio.rol !== 'direccion') {
    return res.status(403).json({ error: 'Solo dirección o administración pueden enviar el informe' });
  }

  const email = String(req.body?.email || req.user.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: 'Correo de destino inválido' });
  }

  const { data: report, error: errorReport } = await admin
    .from('dn_reports')
    .select('id, company_id, payload, version')
    .eq('id', String(req.params.id))
    .maybeSingle();
  if (errorReport) return res.status(500).json({ error: errorReport.message });
  if (!report || report.company_id !== propio.company_id) {
    return res.status(404).json({ error: 'Informe no encontrado' });
  }

  if (!SMTP.host) {
    return res.status(503).json({ error: 'Correo no configurado: define SMTP_HOST y SMTP_USER/PASS en .env' });
  }

  const { data: company } = await admin
    .from('dn_companies')
    .select('nombre')
    .eq('id', report.company_id)
    .single();

  const { correoInforme } = await import('./informe.mjs');

  let delivery;
  try {
    await transporte().sendMail({
      from: SMTP.from,
      to: email,
      subject: `Diagnóstico operativo — ${company?.nombre || 'tu empresa'} (${report.id})`,
      html: correoInforme(report.payload, { empresa: company?.nombre, generadoEn: new Date().toISOString() }),
    });
  } catch (err) {
    await admin.from('dn_deliveries').insert({
      report_id: report.id,
      to_email: email,
      estado: 'fallido',
      error: String(err.message || err).slice(0, 500),
    });
    return res.status(502).json({ error: `No se pudo enviar: ${err.message}` });
  }

  const { data: fila } = await admin
    .from('dn_deliveries')
    .insert({ report_id: report.id, to_email: email, estado: 'enviado' })
    .select('id, to_email, estado, created_at')
    .single();

  await admin.from('dn_reports').update({ estado: 'enviado' }).eq('id', report.id);

  res.status(201).json({ delivery: fila || { to_email: email, estado: 'enviado' } });
});

const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes, intenta más tarde' },
});

function operadorEmail() {
  return String(process.env.LEADS_OWNER_EMAIL || '').trim().toLowerCase();
}

function esOperador(user) {
  const objetivo = operadorEmail();
  return Boolean(objetivo) && String(user?.email || '').toLowerCase() === objetivo;
}

function requireOperador(req, res, next) {
  if (!operadorEmail()) {
    return res.status(503).json({ error: 'Define LEADS_OWNER_EMAIL en .env para ver los leads' });
  }
  if (!esOperador(req.user)) return res.status(403).json({ error: 'Esta sección es solo para el operador' });
  next();
}

async function avisarLead(lead) {
  if (!SMTP.host || !operadorEmail()) return;
  try {
    await transporte().sendMail({
      from: SMTP.from,
      to: operadorEmail(),
      subject: `Nuevo lead: ${lead.empresa} (${lead.id})`,
      text: [
        `Empresa: ${lead.empresa}`,
        `Contacto: ${lead.nombre}`,
        `Correo: ${lead.email}`,
        `Teléfono: ${lead.telefono || '—'}`,
        `Sector: ${lead.sector || '—'}`,
        `Empleados: ${lead.empleados || '—'}`,
        '',
        lead.mensaje || 'Sin mensaje.',
      ].join('\n'),
    });
  } catch {
    // ponytail: si el SMTP falla el lead ya quedó guardado; se ve en el panel
  }
}

app.post('/api/leads', leadLimiter, async (req, res) => {
  const nombre = String(req.body?.nombre || '').trim();
  const empresa = String(req.body?.empresa || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const telefono = String(req.body?.telefono || '').trim() || null;
  const sector = String(req.body?.sector || '').trim() || null;
  const empleados = String(req.body?.empleados || '').trim() || null;
  const mensaje = String(req.body?.mensaje || '').trim() || null;

  if (nombre.length < 2 || nombre.length > 120) return res.status(400).json({ error: 'Escribe tu nombre' });
  if (empresa.length < 2 || empresa.length > 160) return res.status(400).json({ error: 'Escribe el nombre de tu empresa' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'Correo inválido' });
  if (empleados && !EMPLEADOS.includes(empleados)) return res.status(400).json({ error: 'Rango de empleados inválido' });
  if (sector && sector.length > 80) return res.status(400).json({ error: 'Sector demasiado largo' });
  if (telefono && telefono.length > 40) return res.status(400).json({ error: 'Teléfono demasiado largo' });
  if (mensaje && mensaje.length > 1000) return res.status(400).json({ error: 'Mensaje demasiado largo' });

  const admin = adminClient();
  const { data: abierto } = await admin
    .from('dn_leads')
    .select('id')
    .ilike('email', email)
    .ilike('empresa', empresa)
    .in('estado', ['nuevo', 'contactado'])
    .maybeSingle();
  if (abierto) return res.status(409).json({ error: 'Ya recibimos tu solicitud; te contactamos pronto' });

  const { data: lead, error } = await admin
    .from('dn_leads')
    .insert({ nombre, empresa, email, telefono, sector, empleados, mensaje })
    .select('id, empresa, nombre, email, telefono, sector, empleados, mensaje')
    .single();
  if (error) return res.status(400).json({ error: error.message });

  await avisarLead(lead);
  res.status(201).json({ ok: true, id: lead.id });
});

app.get('/api/leads', requireAuth, requireOperador, async (req, res) => {
  const { data, error } = await req.admin
    .from('dn_leads')
    .select('id, nombre, empresa, email, telefono, sector, empleados, mensaje, estado, notas, company_id, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ leads: data || [] });
});

app.patch('/api/leads/:id', requireAuth, requireOperador, async (req, res) => {
  const cambios = {};
  if (req.body?.estado !== undefined) {
    const estado = String(req.body.estado);
    if (!LEAD_ESTADOS.includes(estado)) return res.status(400).json({ error: 'Estado inválido' });
    cambios.estado = estado;
  }
  if (req.body?.notas !== undefined) {
    const notas = String(req.body.notas || '').trim();
    if (notas.length > 2000) return res.status(400).json({ error: 'Notas demasiado largas' });
    cambios.notas = notas || null;
  }
  if (Object.keys(cambios).length === 0) return res.status(400).json({ error: 'Nada que actualizar' });

  const { data, error } = await req.admin
    .from('dn_leads')
    .update({ ...cambios, updated_at: new Date().toISOString() })
    .eq('id', String(req.params.id))
    .select('id, estado, notas, company_id')
    .maybeSingle();
  if (error) return res.status(400).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Lead no encontrado' });
  res.json({ lead: data });
});

app.post('/api/leads/:id/convert', requireAuth, requireOperador, async (req, res) => {
  const admin = req.admin;
  const { data: lead, error: errorLead } = await admin
    .from('dn_leads')
    .select('id, empresa, sector, empleados, company_id')
    .eq('id', String(req.params.id))
    .maybeSingle();
  if (errorLead) return res.status(500).json({ error: errorLead.message });
  if (!lead) return res.status(404).json({ error: 'Lead no encontrado' });
  if (lead.company_id) return res.status(409).json({ error: 'Ese lead ya tiene empresa', company_id: lead.company_id });

  const { data: company, error: errorEmpresa } = await admin
    .from('dn_companies')
    .insert({
      nombre: lead.empresa,
      sector: lead.sector,
      empleados: lead.empleados,
      owner_id: req.user.id,
    })
    .select('id, nombre, codigo_invitacion')
    .single();
  if (errorEmpresa) return res.status(400).json({ error: errorEmpresa.message });

  await admin
    .from('dn_leads')
    .update({ company_id: company.id, estado: 'en_proceso', updated_at: new Date().toISOString() })
    .eq('id', lead.id);

  res.status(201).json({ company });
});

app.use('/SuitAcceso', express.static(path.join(__dirname, '..', 'SuitAcceso')));
app.use(
  '/vendor/supabase',
  express.static(path.join(__dirname, '..', 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd'))
);
app.use(express.static(__dirname, { extensions: ['html'] }));

app.use((_req, res) => res.status(404).json({ error: 'No encontrado' }));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`SuitDiagNegocio en http://localhost:${PORT}`);
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) console.warn('Falta SUPABASE_URL / SUPABASE_ANON_KEY');
  });
}

module.exports = app;
