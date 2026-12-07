-- Investor Desk · esquema inicial
-- Todo vive en el schema `investor_desk`, separado de cualquier otra app.
create schema if not exists investor_desk;
set search_path = investor_desk, public;

-- ── Usuarios del dashboard ──────────────────────────────────────────────
-- rol 'owner' = Luis (aprueba). rol 'assistant' = asistente (envía lo aprobado).
-- Se da de alta por correo: la persona solo tiene que entrar con el enlace mágico.
create table if not exists team (
  email text primary key check (email = lower(email)),
  nombre text not null,
  rol text not null check (rol in ('owner','assistant'))
);

create or replace function investor_desk.my_role() returns text
language sql stable security definer set search_path = investor_desk as
$$ select rol from team where email = lower(auth.jwt() ->> 'email') $$;

-- Equipo inicial: Luis aprueba; Fernanda y Victoria envían lo aprobado.
insert into team(email, nombre, rol) values
  ('luiscgarinian@gmail.com','Luis','owner'),
  ('mfernandahughes@gmail.com','Fernanda','assistant'),
  ('saiv1221hughes@gmail.com','Victoria','assistant')
on conflict (email) do nothing;

-- ── Inversionistas ──────────────────────────────────────────────────────
create table if not exists investors (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  emails text[] not null default '{}',
  contrato text,                 -- p. ej. 'AP-MAVM-300924'
  monto_aportado numeric,        -- opcional, lo captura Luis
  estado text not null default 'activo'
    check (estado in ('activo','por_confirmar','en_liquidacion','legal','cerrado','no_inversionista')),
  notas text,
  reprogramaciones int not null default 0,
  created_at timestamptz not null default now()
);

-- ── Tickets ─────────────────────────────────────────────────────────────
create table if not exists tickets (
  id bigint generated always as identity primary key,
  investor_id uuid references investors(id) on delete set null,
  gmail_thread_id text unique,
  asunto text not null,
  tipo text not null default 'pregunta'
    check (tipo in ('pregunta','pago_rendimientos','retiro_capital','documento','queja','legal','agenda','informativo')),
  riesgo text not null default 'verde' check (riesgo in ('verde','amarillo','rojo')),
  urgencia int not null default 2 check (urgencia between 1 and 5),
  estado text not null default 'esperando_luis'
    check (estado in ('esperando_luis','aprobado_para_envio','esperando_inversionista','en_abogado','cerrado')),
  resumen text,
  que_pide text[] default '{}',
  limites_aprobados text,        -- lo único que el comité puede prometer (lo escribe Luis)
  ultimo_entrante_at timestamptz,
  ultimo_saliente_at timestamptz,
  entrantes_sin_respuesta int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists risk_flags (
  id bigint generated always as identity primary key,
  ticket_id bigint references tickets(id) on delete cascade,
  nivel text not null check (nivel in ('amarillo','rojo')),
  categoria text not null,
  cita_textual text,
  por_que_importa text,
  accion text,
  created_at timestamptz not null default now()
);

create table if not exists commitments (          -- lo que NOSOTROS prometimos
  id bigint generated always as identity primary key,
  investor_id uuid references investors(id) on delete cascade,
  ticket_id bigint references tickets(id) on delete set null,
  descripcion text not null,
  fecha_compromiso date,
  cita_textual text,
  cumplido boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Borradores del comité + flujo de aprobación ─────────────────────────
create table if not exists drafts (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references tickets(id) on delete cascade,
  voz text not null check (voz in ('A_conservador','B_relacional','C_resolutivo','acuse_neutro')),
  cuerpo text not null,
  semaforo_vigia text not null default 'ajustar' check (semaforo_vigia in ('ok','ajustar','bloquear')),
  hallazgos_vigia jsonb default '[]',
  recomendado boolean not null default false,
  estado text not null default 'propuesto'
    check (estado in ('propuesto','aprobado','enviado','descartado')),
  aprobado_por uuid references auth.users(id),
  aprobado_at timestamptz,
  enviado_por uuid references auth.users(id),
  enviado_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists briefs (
  ticket_id bigint primary key references tickets(id) on delete cascade,
  contenido text not null,
  recomendacion text,
  decision_requerida text,
  updated_at timestamptz not null default now()
);

create table if not exists daily_digests (
  fecha date primary key,
  contenido text not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid(),
  accion text not null,
  detalle jsonb,
  at timestamptz not null default now()
);

-- ── Candado de aprobación ───────────────────────────────────────────────
-- * Solo el owner puede pasar un borrador a 'aprobado' (y edita el texto antes de aprobar).
-- * La asistente solo puede pasar a 'enviado' un borrador ya 'aprobado', sin cambiar el texto.
-- * Un borrador bloqueado por el vigía no se puede aprobar.
create or replace function investor_desk.guard_draft() returns trigger
language plpgsql security definer set search_path = investor_desk as $$
declare r text := my_role();
begin
  if r is null then raise exception 'Sin permiso'; end if;

  if new.estado = 'aprobado' and old.estado <> 'aprobado' then
    if r <> 'owner' then raise exception 'Solo Luis puede aprobar'; end if;
    if new.semaforo_vigia = 'bloquear' then raise exception 'El vigía bloqueó este borrador'; end if;
    new.aprobado_por := auth.uid(); new.aprobado_at := now();
    update tickets set estado = 'aprobado_para_envio', updated_at = now() where id = new.ticket_id;
  end if;

  if new.estado = 'enviado' and old.estado <> 'enviado' then
    if old.estado <> 'aprobado' then raise exception 'Solo se envían borradores aprobados'; end if;
    if new.cuerpo <> old.cuerpo then raise exception 'El texto aprobado no se puede modificar'; end if;
    new.enviado_por := auth.uid(); new.enviado_at := now();
    update tickets set estado = 'esperando_inversionista', ultimo_saliente_at = now(),
                       entrantes_sin_respuesta = 0, updated_at = now() where id = new.ticket_id;
  end if;

  if r = 'assistant' and new.cuerpo <> old.cuerpo then
    raise exception 'La asistente no puede editar borradores';
  end if;

  insert into audit_log(accion, detalle) values
    ('draft_'||new.estado, jsonb_build_object('draft', new.id, 'ticket', new.ticket_id, 'de', old.estado));
  return new;
end $$;

drop trigger if exists trg_guard_draft on drafts;
create trigger trg_guard_draft before update on drafts
for each row execute function investor_desk.guard_draft();

-- ── Ranking de inversionistas problemáticos ─────────────────────────────
create or replace view investor_scores as
select
  i.id, i.nombre, i.estado, i.reprogramaciones,
  count(t.id) filter (where t.estado <> 'cerrado')                         as tickets_abiertos,
  count(t.id) filter (where t.riesgo = 'rojo' and t.estado <> 'cerrado')   as rojos,
  coalesce(sum(t.entrantes_sin_respuesta),0)                               as sin_respuesta,
  max(extract(day from now() - t.ultimo_entrante_at))
    filter (where t.estado = 'esperando_luis')                             as dias_max_espera,
  ( 30 * count(t.id) filter (where t.riesgo = 'rojo' and t.estado <> 'cerrado')
  + 12 * count(t.id) filter (where t.riesgo = 'amarillo' and t.estado <> 'cerrado')
  +  6 * coalesce(sum(t.entrantes_sin_respuesta),0)
  +  8 * i.reprogramaciones
  + least(30, coalesce(max(extract(day from now() - t.ultimo_entrante_at))
                filter (where t.estado = 'esperando_luis'),0))
  + case i.estado when 'legal' then 40 when 'en_liquidacion' then 20 else 0 end
  )::int                                                                    as score
from investors i
left join tickets t on t.investor_id = i.id
where i.estado <> 'no_inversionista'
group by i.id;

-- ── Seguridad (RLS): solo el equipo ve y opera ─────────────────────────
do $$ declare t text; begin
  foreach t in array array['investors','tickets','risk_flags','commitments','drafts','briefs','daily_digests','audit_log','team'] loop
    execute format('alter table investor_desk.%I enable row level security', t);
    execute format('drop policy if exists team_read on investor_desk.%I', t);
    execute format('create policy team_read on investor_desk.%I for select using (investor_desk.my_role() is not null)', t);
  end loop;
end $$;

create policy owner_all_investors on investors for all using (my_role() = 'owner') with check (my_role() = 'owner');
create policy owner_all_tickets   on tickets   for all using (my_role() = 'owner') with check (my_role() = 'owner');
create policy owner_all_commit    on commitments for all using (my_role() = 'owner') with check (my_role() = 'owner');
create policy team_update_drafts  on drafts    for update using (my_role() in ('owner','assistant'));
-- Los agentes escriben con la service key (que salta RLS); el dashboard nunca usa esa llave.

grant usage on schema investor_desk to authenticated;
grant select on all tables in schema investor_desk to authenticated;
grant insert, update, delete on investors, tickets, commitments to authenticated;
grant update on drafts to authenticated;
grant select on investor_scores to authenticated;
