-- Pendientes con brief: lo que hay que HACER (no solo responder).
set search_path = investor_desk, public;

create table if not exists actividades (
  id bigint generated always as identity primary key,
  titulo text not null,
  area text not null default 'inversionistas'
    check (area in ('inversionistas','legal','activos','operacion','sistema')),
  prioridad text not null default 'media' check (prioridad in ('alta','media','baja')),
  responsable text not null default 'Luis',      -- Luis | Victoria | Fernanda | Abogado | Contador | Claude
  fecha_limite date,
  estado text not null default 'pendiente' check (estado in ('pendiente','en_curso','esperando','hecho')),
  investor_id uuid references investors(id) on delete set null,
  ticket_id bigint references tickets(id) on delete set null,
  por_que text,                 -- por qué importa (1–2 líneas)
  contexto text,                -- lo que ya pasó
  pasos text[] default '{}',    -- checklist accionable
  no_hacer text,                -- lo que hay que evitar
  links jsonb default '[]',     -- [{"t":"Hilo en Gmail","u":"https://..."}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table actividades enable row level security;
create policy team_read on actividades for select using (my_role() is not null);
-- Todo el equipo puede mover el estado; solo Luis crea/borra.
create policy team_update on actividades for update using (my_role() is not null);
create policy owner_insert on actividades for insert with check (my_role() = 'owner');
create policy owner_delete on actividades for delete using (my_role() = 'owner');
grant select, update on actividades to authenticated;
grant insert, delete on actividades to authenticated;
