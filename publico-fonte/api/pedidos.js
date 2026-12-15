/* Vale do Amanhecer — pedidos de alteração feitos de dentro do jogo.
   POST público (botão Pedidos no mapa ou "pedido: ..." no chat): o
   aparelho manda o mesmo token secreto do multiplayer; o servidor
   guarda o pedido com o contexto do personagem e nunca devolve
   token de ninguém.
   Armazenamento econômico: UM arquivo agregado no Blob privado
   (vale-pedidos.json) — 1 put por pedido enviado e leitura do
   vigia só com get, sem list (o plano gratuito do Blob inclui só
   2.000 operações avançadas/mês; list a cada leitura queimava a
   cota). Se o Blob estiver bloqueado por cota, os pedidos ficam
   na memória do servidor e são gravados no agregado assim que o
   Blob voltar, sem perder o que chegou nesse meio-tempo.
   GET (leitura do vigia) e DELETE exigem a chave no header
   x-vale-pedidos-key; aqui fica só o SHA-256 dela, comparado em
   tempo constante. Sem a chave certa: 401 e nenhuma lista. */
import { put, get, list, del } from '@vercel/blob';
import crypto from 'node:crypto';

const AREAS = {
  vila: 'Vila do Amanhecer',
  vilarejo: 'Vilarejo da Paz',
  calabouco: 'Calabouço',
  'floresta-paz': 'Floresta',
  floresta: 'Floresta Verde',
  caverna: 'Caverna do Cristal',
  taverna: 'Taverna do Tom',
  mamaco: 'Regiões do Mamaco',
  masmorra: 'Masmorra do Mamaco — Seção 1',
  masmorra2: 'Masmorra do Mamaco — Seção 2',
  masmorra3: 'Masmorra do Mamaco — Seção 3',
  oeste: 'Região Oeste',
  aldeia: 'Aldeia do Rio',
  campos: 'Campos Dourados',
};
const VOCATIONS = ['guerreiro', 'mago', 'arqueiro', 'sacerdote'];
const KEY_SHA256 = 'cc37aa97b16d7d0320a772be63973858dad67a924915b6e277eafc5e4cfcf495';
const MIN_INTERVAL_MS = 60 * 1000; /* no máximo 1 pedido por minuto por aparelho */
const DAILY_LIMIT = 20; /* teto de pedidos por aparelho em 24h */
const DAY_MS = 24 * 60 * 60 * 1000;

const clean = (v, max) =>
  String(v ?? '').replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const cleanText = (v) =>
  String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
const deviceHashOf = (token) =>
  crypto.createHash('sha256').update(token).digest('hex').slice(0, 24);

function authorized(req) {
  const given = req.headers?.['x-vale-pedidos-key'];
  if (typeof given !== 'string' || !given) return false;
  const givenHash = crypto.createHash('sha256').update(given).digest();
  const expected = Buffer.from(KEY_SHA256, 'hex');
  return givenHash.length === expected.length &&
    crypto.timingSafeEqual(givenHash, expected);
}

/* Armazenamento agregado + memória (ver cabeçalho). */
const hasBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const AGGREGATE = 'vale-pedidos.json';
const mem = (globalThis.__valePedidos ??= { list: [] });

async function loadAll() {
  let fromBlob = [];
  if (hasBlob) {
    try {
      const result = await get(AGGREGATE, { access: 'private', useCache: false });
      if (result && result.statusCode === 200) {
        const data = JSON.parse(await new Response(result.stream).text());
        if (Array.isArray(data?.pedidos)) fromBlob = data.pedidos;
      }
    } catch { /* Blob bloqueado/indisponível: segue com a memória */ }
  }
  const byId = new Map();
  for (const p of [...fromBlob, ...mem.list]) {
    if (p && p.id) byId.set(p.id, p);
  }
  mem.list = [...byId.values()].sort((a, b) => a.ts - b.ts).slice(-500);
  return mem.list;
}

async function saveAll() {
  mem.list = mem.list.slice(-500);
  if (!hasBlob) return;
  try {
    await put(AGGREGATE, JSON.stringify({ pedidos: mem.list }), {
      access: 'private', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json', cacheControlMaxAge: 0,
    });
  } catch { /* cota do Blob bloqueada: fica na memória por enquanto */ }
}

function publicPedido(p) {
  return {
    id: p.id,
    texto: p.texto,
    personagem: p.personagem,
    nivel: p.nivel,
    vocacao: p.vocacao,
    area: p.area,
    areaNome: p.areaNome,
    horario: p.horario,
    ts: p.ts,
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const now = Date.now();
  try {
    if (req.method === 'GET') {
      if (!authorized(req)) {
        return res.status(401).json({ error: 'unauthorized' });
      }
      const sinceRaw = Number(req.query?.since ?? 0);
      const since = Number.isFinite(sinceRaw) && sinceRaw > 0 ? Math.floor(sinceRaw) : 0;
      const all = await loadAll();
      const pedidos = all
        .filter((p) => p && typeof p.ts === 'number' && p.ts > since)
        .sort((a, b) => a.ts - b.ts)
        .slice(0, 200)
        .map(publicPedido);
      return res.status(200).json({ ok: true, now, pedidos });
    }

    if (req.method === 'DELETE') {
      if (!authorized(req)) {
        return res.status(401).json({ error: 'unauthorized' });
      }
      let body = req.body;
      if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch { body = null; }
      }
      const id = clean(req.query?.id ?? body?.id, 60);
      if (!/^[a-z0-9][a-z0-9-]{5,59}$/.test(id)) {
        return res.status(400).json({ error: 'id' });
      }
      const all = await loadAll();
      const before = all.length;
      mem.list = all.filter((p) => p.id !== id);
      if (mem.list.length === before) {
        return res.status(404).json({ error: 'not-found' });
      }
      await saveAll();
      return res.status(200).json({ ok: true, deleted: before - mem.list.length, id });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'method' });
    }

    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'body' });
    }
    const token = clean(body.token, 80);
    if (token.length < 16) return res.status(400).json({ error: 'token' });

    const texto = cleanText(body.text);
    if (texto.length < 3 || texto.length > 500) {
      return res.status(400).json({ error: 'text' });
    }
    const personagem = clean(body.name, 24);
    if (!personagem) return res.status(400).json({ error: 'name' });
    const nivel = Number(body.level);
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > 99) {
      return res.status(400).json({ error: 'level' });
    }
    if (!VOCATIONS.includes(body.vocation)) {
      return res.status(400).json({ error: 'vocation' });
    }
    if (!Object.prototype.hasOwnProperty.call(AREAS, body.area)) {
      return res.status(400).json({ error: 'area' });
    }

    /* anti-spam por aparelho, olhando só os pedidos do próprio hash */
    const deviceHash = deviceHashOf(token);
    const all = await loadAll();
    const mine = all
      .filter((p) => p.deviceHash === deviceHash)
      .map((p) => p.ts)
      .sort((a, b) => b - a);
    if (mine.length > 0 && now - mine[0] < MIN_INTERVAL_MS) {
      return res.status(429).json({
        error: 'spam',
        retryAfterSec: Math.ceil((MIN_INTERVAL_MS - (now - mine[0])) / 1000),
      });
    }
    if (mine.filter((ts) => now - ts < DAY_MS).length >= DAILY_LIMIT) {
      return res.status(429).json({ error: 'daily-limit' });
    }

    const id = `${now.toString(36)}-${crypto.randomBytes(6).toString('hex')}`;
    const pedido = {
      id,
      texto,
      personagem,
      nivel,
      vocacao: body.vocation,
      area: body.area,
      areaNome: AREAS[body.area],
      horario: new Date(now).toISOString(),
      ts: now,
    };
    mem.list = [...all, { ...pedido, deviceHash }];
    await saveAll();
    return res.status(201).json({ ok: true, id, horario: pedido.horario });
  } catch (err) {
    return res.status(500).json({ error: 'server' });
  }
}
