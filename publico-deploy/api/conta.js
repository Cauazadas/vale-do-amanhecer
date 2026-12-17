/* Vale do Amanhecer — conta do jogador (opcional) no Neon.
   Jogar sem conta continua normal; a conta só guarda os
   personagens para continuar em outro aparelho.
   - Banco: Postgres do Neon via SQL-over-HTTP (fetch, sem
     dependência nova), usando DATABASE_URL do ambiente.
     Endpoint derivado do host da connection string
     (api.<região>/sql, como o driver serverless do Neon),
     com fallback para <host>/sql.
   - Schema de contas-schema.sql criado na primeira utilização
     (create table if not exists + colunas de controle).
   - Senha: scrypt com salt aleatório por conta, formato
     scrypt$N$r$p$salt$hash. Nunca texto puro, nunca na resposta.
   - Sessão: token aleatório de 32 bytes; no banco fica só o
     SHA-256 dele, com validade de 30 dias.
   - Login: erro genérico, tempo parecido sem usuário, trava
     após tentativas erradas seguidas + teto por IP.
   - Save: conflito entre aparelhos fica com o mais recente
     (savedAt maior vence; o outro recebe o save vencedor). */
import crypto from 'node:crypto';
import { mensagemNome, problemaNome } from './_nomes.js';

const SESSION_DAYS = 30;
const MAX_DATA_CHARS = 60000;
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64, maxmem: 64 * 1024 * 1024 };

const fail = (error) => ({
  ok: false, token: null, username: null, data: null,
  savedAt: null, conflict: false, error,
});

/* ---------- Neon SQL-over-HTTP ---------- */
function neonEndpoints() {
  const override = process.env.VALE_NEON_HTTP_ENDPOINT;
  if (override) return [override];
  const url = new URL(process.env.DATABASE_URL);
  const labels = url.hostname.split('.');
  const apiHost = ['api', ...labels.slice(1)].join('.');
  return [`https://${apiHost}/sql`, `https://${url.hostname}/sql`];
}

async function sql(query, params = []) {
  if (!process.env.DATABASE_URL) {
    const err = new Error('DATABASE_URL ausente');
    err.status = 503;
    throw err;
  }
  let lastError = null;
  for (const endpoint of neonEndpoints()) {
    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Neon-Connection-String': process.env.DATABASE_URL,
        },
        body: JSON.stringify({ query, params }),
      });
    } catch (err) {
      lastError = err;
      continue;
    }
    const body = await res.json().catch(() => null);
    if (res.ok && body && Array.isArray(body.rows)) return body.rows;
    const err = new Error(body?.message || `Neon HTTP ${res.status}`);
    err.code = body?.code;
    err.status = res.status;
    /* endpoint errado (404/405): tenta o próximo; erro de SQL
       (ex.: 23505 unique) é resposta de verdade, não tenta outro */
    if (res.status === 404 || res.status === 405) { lastError = err; continue; }
    throw err;
  }
  throw lastError ?? new Error('Neon indisponível');
}

/* ---------- schema (primeira utilização) ---------- */
let schemaReady = null;
function ensureSchema() {
  schemaReady ??= (async () => {
    try { await sql('create extension if not exists pgcrypto'); } catch { /* gen_random_uuid é nativo no PG13+ */ }
    await sql(`create table if not exists vale_accounts (
      id uuid primary key default gen_random_uuid(),
      username text not null,
      username_lower text not null unique,
      password_hash text not null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`);
    await sql(`create table if not exists vale_sessions (
      token_hash text primary key,
      account_id uuid not null references vale_accounts(id) on delete cascade,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null
    )`);
    await sql('create index if not exists vale_sessions_account_idx on vale_sessions(account_id)');
    await sql('create index if not exists vale_sessions_expires_idx on vale_sessions(expires_at)');
    await sql(`create table if not exists vale_account_saves (
      account_id uuid primary key references vale_accounts(id) on delete cascade,
      save_json jsonb not null,
      updated_at timestamptz not null default now()
    )`);
    /* colunas de controle além do schema base */
    await sql('alter table vale_accounts add column if not exists failed_attempts int not null default 0');
    await sql('alter table vale_accounts add column if not exists locked_until timestamptz');
    await sql('alter table vale_account_saves add column if not exists saved_at bigint not null default 0');
  })().catch((err) => { schemaReady = null; throw err; });
  return schemaReady;
}

/* ---------- senha (scrypt) e sessão ---------- */
function scryptHash(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT.keylen,
      { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem },
      (err, key) => (err ? reject(err) : resolve(key)));
  });
}
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scryptHash(password, salt);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p,
    salt.toString('base64'), key.toString('base64')].join('$');
}
async function verifyPassword(password, stored) {
  const parts = String(stored ?? '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, 'base64');
  const key = await new Promise((resolve, reject) => {
    crypto.scrypt(password, Buffer.from(saltB64, 'base64'), expected.length,
      { N: Number(n), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem },
      (err, k) => (err ? reject(err) : resolve(k)));
  }).catch(() => null);
  return !!key && key.length === expected.length && crypto.timingSafeEqual(key, expected);
}
const sha256Hex = (text) => crypto.createHash('sha256').update(text).digest('hex');

async function createSession(accountId) {
  const token = crypto.randomBytes(32).toString('hex');
  await sql(
    `insert into vale_sessions (token_hash, account_id, expires_at)
     values ($1, $2, now() + ($3 || ' days')::interval)`,
    [sha256Hex(token), accountId, String(SESSION_DAYS)],
  );
  return token;
}

async function accountFromToken(token) {
  if (!token || typeof token !== 'string' || token.length > 200) return null;
  const rows = await sql(
    `select a.id, a.username, s.expires_at
       from vale_sessions s join vale_accounts a on a.id = s.account_id
      where s.token_hash = $1 limit 1`,
    [sha256Hex(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await sql('delete from vale_sessions where token_hash = $1', [sha256Hex(token)]);
    return null;
  }
  return row;
}

function saveDataOf(row) {
  if (!row) return { data: null, savedAt: null };
  const json = row.save_json;
  const data = json && typeof json === 'object' && typeof json.data === 'string'
    ? json.data
    : JSON.stringify(json);
  return { data, savedAt: Number(row.saved_at) || null };
}

async function accountSaveResult(account, token) {
  const rows = await sql(
    'select save_json, saved_at from vale_account_saves where account_id = $1 limit 1',
    [account.id],
  );
  const { data, savedAt } = saveDataOf(rows[0]);
  return {
    ok: true, token, username: account.username,
    data, savedAt, conflict: false, error: null,
  };
}

/* teto simples por IP (memória da instância) contra força bruta */
const ipHits = (globalThis.__valeContaIp ??= new Map());
function ipAllowed(req, action) {
  const ip = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || 'local';
  const now = Date.now();
  const windowMs = action === 'registerAccount' ? 60 * 60 * 1000 : 10 * 60 * 1000;
  const limit = action === 'registerAccount' ? 10 : 60;
  const key = `${action}:${ip}`;
  const hits = (ipHits.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  ipHits.set(key, hits);
  if (ipHits.size > 2000) ipHits.clear();
  return hits.length <= limit;
}

function validSaveData(data) {
  if (typeof data !== 'string' || data.length < 2 || data.length > MAX_DATA_CHARS) return false;
  try {
    const parsed = JSON.parse(data);
    return !!parsed && parsed.v === 3 && Array.isArray(parsed.slots);
  } catch { return false; }
}
const clampSavedAt = (v) => {
  const n = Math.floor(Number(v) || 0);
  return n > 0 ? Math.min(n, Date.now() + 5 * 60 * 1000) : Date.now();
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json(fail('method'));
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json(fail('body'));
  const action = String(body.action ?? '');

  try {
    await ensureSchema();

    if (action === 'registerAccount') {
      if (!ipAllowed(req, action)) {
        return res.status(429).json(fail('Muitas contas criadas daqui. Espera um pouco e tenta de novo.'));
      }
      const username = String(body.username ?? '').normalize('NFC').trim();
      const password = String(body.password ?? '');
      /* conta nova: só letras, sem vulgar, número ou símbolo.
         Conta antiga fora da regra continua entrando normal
         (loginAccount não passa por aqui). */
      const problema = problemaNome(username, { espaco: false });
      if (problema) {
        return res.status(400).json(fail(mensagemNome(problema, 'usuario')));
      }
      if (!/^\p{L}{3,20}$/u.test(username)) {
        return res.status(400).json(fail('Usuário precisa ter de 3 a 20 letras, sem espaço.'));
      }
      if (password.length < 8 || password.length > 200) {
        return res.status(400).json(fail('Senha precisa ter pelo menos 8 caracteres.'));
      }
      const hasData = body.data !== null && body.data !== undefined;
      if (hasData && !validSaveData(body.data)) {
        return res.status(400).json(fail('Save inválido. Tenta salvar a conta de novo.'));
      }
      let rows;
      try {
        rows = await sql(
          `insert into vale_accounts (username, username_lower, password_hash)
           values ($1, $2, $3) returning id, username`,
          [username, username.toLowerCase(), await hashPassword(password)],
        );
      } catch (err) {
        if (err.code === '23505') {
          return res.status(409).json(fail('Esse usuário já existe. Tenta outro nome ou entra na conta.'));
        }
        throw err;
      }
      const account = rows[0];
      if (hasData) {
        await sql(
          `insert into vale_account_saves (account_id, save_json, saved_at)
           values ($1, $2::jsonb, $3)`,
          [account.id, JSON.stringify({ data: body.data }), clampSavedAt(body.savedAt)],
        );
      }
      const token = await createSession(account.id);
      return res.status(200).json(await accountSaveResult(account, token));
    }

    if (action === 'loginAccount') {
      if (!ipAllowed(req, action)) {
        return res.status(429).json(fail('Muitas tentativas. Espera uns minutinhos e tenta de novo.'));
      }
      const usernameLower = String(body.username ?? '').trim().toLowerCase();
      const password = String(body.password ?? '').slice(0, 200);
      const rows = await sql(
        `select id, username, password_hash, failed_attempts, locked_until
           from vale_accounts where username_lower = $1 limit 1`,
        [usernameLower],
      );
      const account = rows[0];
      const generic = fail('Usuário ou senha incorretos. Confere e tenta de novo.');
      if (!account) {
        /* mesmo custo de uma senha errada, sem revelar se existe */
        await scryptHash(password, Buffer.alloc(16));
        return res.status(401).json(generic);
      }
      if (account.locked_until && new Date(account.locked_until).getTime() > Date.now()) {
        return res.status(429).json(fail('Muitas tentativas erradas. Espera uns minutinhos e tenta de novo.'));
      }
      if (!(await verifyPassword(password, account.password_hash))) {
        const attempts = (Number(account.failed_attempts) || 0) + 1;
        await sql(
          `update vale_accounts
              set failed_attempts = $2,
                  locked_until = case when $3 then now() + interval '5 minutes' else null end,
                  updated_at = now()
            where id = $1`,
          [account.id, attempts >= 8 ? 0 : attempts, attempts >= 8],
        );
        return res.status(401).json(generic);
      }
      await sql(
        `update vale_accounts set failed_attempts = 0, locked_until = null, updated_at = now()
          where id = $1`,
        [account.id],
      );
      const token = await createSession(account.id);
      return res.status(200).json(await accountSaveResult(account, token));
    }

    if (action === 'logoutAccount') {
      const token = String(body.token ?? '');
      if (token && token.length <= 200) {
        await sql('delete from vale_sessions where token_hash = $1', [sha256Hex(token)]);
      }
      return res.status(200).json({ ...fail(null), ok: true, error: null });
    }

    if (action === 'getAccountSave') {
      const account = await accountFromToken(String(body.token ?? ''));
      if (!account) return res.status(401).json(fail('Sessão expirada. Entra na conta de novo.'));
      return res.status(200).json(await accountSaveResult(account, null));
    }

    if (action === 'saveAccountGame') {
      const account = await accountFromToken(String(body.token ?? ''));
      if (!account) return res.status(401).json(fail('Sessão expirada. Entra na conta de novo.'));
      if (!validSaveData(body.data)) {
        return res.status(400).json(fail('Save inválido.'));
      }
      const savedAt = clampSavedAt(body.savedAt);
      /* upsert só se não houver save mais novo (conflito) */
      const rows = await sql(
        `insert into vale_account_saves (account_id, save_json, saved_at, updated_at)
         values ($1, $2::jsonb, $3, now())
         on conflict (account_id) do update
            set save_json = excluded.save_json,
                saved_at = excluded.saved_at,
                updated_at = now()
          where vale_account_saves.saved_at <= excluded.saved_at
         returning saved_at`,
        [account.id, JSON.stringify({ data: body.data }), savedAt],
      );
      if (rows.length === 0) {
        const existing = await sql(
          'select save_json, saved_at from vale_account_saves where account_id = $1 limit 1',
          [account.id],
        );
        const { data, savedAt: existingSavedAt } = saveDataOf(existing[0]);
        return res.status(409).json({
          ok: false, token: null, username: account.username,
          data, savedAt: existingSavedAt, conflict: true,
          error: 'Outro aparelho salvou mais novo na conta. Ficou o save mais recente.',
        });
      }
      return res.status(200).json({
        ok: true, token: null, username: account.username,
        data: null, savedAt, conflict: false, error: null,
      });
    }

    return res.status(400).json(fail('action'));
  } catch (err) {
    /* sem vazar detalhe do banco/segredo para o cliente */
    return res.status(503).json(fail('Conta indisponível agora. Tenta de novo daqui a pouquinho.'));
  }
}
