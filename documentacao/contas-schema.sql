-- Vale do Amanhecer: contas permanentes (Neon/Postgres)
-- Senha: somente hash forte com salt (scrypt/argon2) gerado no servidor.
-- Sessão: somente hash SHA-256 do token; token puro só no cookie do jogador.
create extension if not exists pgcrypto;

create table if not exists vale_accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  username_lower text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vale_sessions (
  token_hash text primary key,
  account_id uuid not null references vale_accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists vale_sessions_account_idx on vale_sessions(account_id);
create index if not exists vale_sessions_expires_idx on vale_sessions(expires_at);

create table if not exists vale_account_saves (
  account_id uuid primary key references vale_accounts(id) on delete cascade,
  save_json jsonb not null,
  updated_at timestamptz not null default now()
);
