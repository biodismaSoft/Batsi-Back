-- ============================================================
--  Batsi — Tokens de notificaciones push (Expo Push Service)
--  Correr en el SQL Editor de Supabase.
-- ============================================================

create table if not exists public."PushTokens" (
  "Id"          bigint generated always as identity primary key,
  "Usuario_Id"  bigint not null references public."Usuarios"("Id"),
  "Token"       text not null unique,
  "Plataforma"  text,
  "Creado"      timestamptz not null default now()
);

create index if not exists idx_pushtokens_usuario on public."PushTokens" ("Usuario_Id");

grant all privileges on table public."PushTokens" to service_role, authenticated, anon;
