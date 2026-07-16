-- ============================================================
--  Batsi — Refuerzo de integridad para Envíos (estatus/responsable)
--  Correr en el SQL Editor de Supabase.
--  Complementa el update atómico que ya vive en el backend.
-- ============================================================

-- 1) El estatus solo puede tener uno de los tres valores válidos.
alter table public."Envios"
  drop constraint if exists envios_estatus_chk;
alter table public."Envios"
  add constraint envios_estatus_chk
  check ("Estatus" in ('SOLICITADO','ENVIADO','ENTREGADO'));

-- 2) Marca de última modificación (útil para ordenar/detectar cambios concurrentes).
alter table public."Envios"
  add column if not exists "ActualizadoEn" timestamptz not null default now();

create or replace function public.set_actualizado_en()
returns trigger language plpgsql as $$
begin
  new."ActualizadoEn" = now();
  return new;
end $$;

drop trigger if exists trg_envios_actualizado on public."Envios";
create trigger trg_envios_actualizado
  before update on public."Envios"
  for each row execute function public.set_actualizado_en();

-- 3) (Opcional) Historial de cambios: quién hizo qué y cuándo.
create table if not exists public."EnviosHistorial" (
  "Id"         bigint generated always as identity primary key,
  "Envio_Id"   bigint references public."Envios"("Id"),
  "Accion"     text not null,   -- 'ESTATUS' | 'ASIGNAR' | 'LIBERAR'
  "Valor"      text,            -- nuevo estatus, o id/nombre del responsable
  "Usuario_Id" bigint references public."Usuarios"("Id"),
  "Creado"     timestamptz not null default now()
);

-- Permisos para que el backend (service_role) pueda escribir el historial.
grant all privileges on table public."EnviosHistorial" to service_role, authenticated, anon;

create index if not exists idx_envhist_envio on public."EnviosHistorial" ("Envio_Id");
