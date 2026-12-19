create sequence if not exists dn_company_seq start 1;
create sequence if not exists dn_member_seq start 1;
create sequence if not exists dn_answer_seq start 1;
create sequence if not exists dn_report_seq start 1;
create sequence if not exists dn_delivery_seq start 1;
create sequence if not exists dn_lead_seq start 1;

create table if not exists dn_companies (
  id text primary key default 'EMP-' || lpad(nextval('dn_company_seq')::text, 3, '0'),
  nombre text not null,
  sector text,
  empleados text,
  owner_id uuid not null references auth.users(id) on delete cascade,
  codigo_invitacion text unique default upper(substr(md5(random()::text), 1, 6)),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists dn_members (
  id text primary key default 'MIE-' || lpad(nextval('dn_member_seq')::text, 3, '0'),
  company_id text not null references dn_companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  nombre text,
  rol text not null check (rol in ('direccion', 'operaciones', 'marketing', 'ventas', 'administracion', 'admin')),
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);

create table if not exists dn_answers (
  id text primary key default 'RES-' || lpad(nextval('dn_answer_seq')::text, 3, '0'),
  company_id text not null references dn_companies(id) on delete cascade,
  member_id text not null references dn_members(id) on delete cascade,
  respuestas jsonb not null default '{}'::jsonb,
  completo boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (member_id)
);

create table if not exists dn_reports (
  id text primary key default 'INF-' || lpad(nextval('dn_report_seq')::text, 3, '0'),
  company_id text not null references dn_companies(id) on delete cascade,
  version integer not null default 1,
  payload jsonb not null default '{}'::jsonb,
  estado text not null default 'borrador' check (estado in ('borrador', 'aprobado', 'enviado')),
  created_at timestamptz not null default now()
);

create table if not exists dn_deliveries (
  id text primary key default 'ENT-' || lpad(nextval('dn_delivery_seq')::text, 3, '0'),
  report_id text not null references dn_reports(id) on delete cascade,
  to_email text not null,
  estado text not null default 'pendiente',
  error text,
  created_at timestamptz not null default now()
);

create table if not exists dn_leads (
  id text primary key default 'LD-' || lpad(nextval('dn_lead_seq')::text, 3, '0'),
  nombre text not null,
  empresa text not null,
  email text not null,
  telefono text,
  sector text,
  empleados text,
  mensaje text,
  estado text not null default 'nuevo' check (estado in ('nuevo', 'contactado', 'en_proceso', 'informe_enviado', 'cerrado', 'descartado')),
  notas text,
  company_id text references dn_companies(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dn_leads_estado_idx on dn_leads (estado, created_at desc);
create index if not exists dn_leads_email_idx on dn_leads (lower(email));

create index if not exists dn_members_user_idx on dn_members (user_id);create index if not exists dn_members_company_idx on dn_members (company_id);
create index if not exists dn_answers_company_idx on dn_answers (company_id);
create index if not exists dn_reports_company_idx on dn_reports (company_id);

alter table dn_companies enable row level security;
alter table dn_members enable row level security;
alter table dn_answers enable row level security;
alter table dn_reports enable row level security;
alter table dn_deliveries enable row level security;
alter table dn_leads enable row level security;

drop policy if exists dn_companies_select on dn_companies;
create policy dn_companies_select on dn_companies for select to authenticated
  using (
    owner_id = auth.uid()
    or id in (select company_id from dn_members where user_id = auth.uid())
  );

drop policy if exists dn_companies_insert on dn_companies;
drop policy if exists dn_companies_update on dn_companies;
create policy dn_companies_update on dn_companies for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists dn_members_select on dn_members;
create policy dn_members_select on dn_members for select to authenticated
  using (user_id = auth.uid());

drop policy if exists dn_members_insert on dn_members;

drop policy if exists dn_answers_select on dn_answers;
create policy dn_answers_select on dn_answers for select to authenticated
  using (
    member_id in (select id from dn_members where user_id = auth.uid())
    or company_id in (select id from dn_companies where owner_id = auth.uid())
  );

drop policy if exists dn_answers_write on dn_answers;
create policy dn_answers_write on dn_answers for all to authenticated
  using (member_id in (select id from dn_members where user_id = auth.uid()))
  with check (member_id in (select id from dn_members where user_id = auth.uid()));

drop policy if exists dn_reports_select on dn_reports;
create policy dn_reports_select on dn_reports for select to authenticated
  using (company_id in (select id from dn_companies where owner_id = auth.uid()));

drop policy if exists dn_deliveries_select on dn_deliveries;
create policy dn_deliveries_select on dn_deliveries for select to authenticated
  using (report_id in (
    select r.id from dn_reports r
    join dn_companies c on c.id = r.company_id
    where c.owner_id = auth.uid()
  ));
