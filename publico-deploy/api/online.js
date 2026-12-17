/* Vale do Amanhecer — multiplayer do site público (reativado a
   pedido de Cauã em 2026-12-15, para jogar com os primos).
   Presença, Chat Global, party/batalha conjunta, casamento e
   amizade vivem numa tabela
   chave/valor do Neon (o mesmo banco das contas): a memória de
   cada instância serverless NÃO é compartilhada, então jogadores
   em instâncias diferentes não se viam (online falhando de forma
   intermitente). Estado efêmero continua aceitável: presença
   expira em segundos e o progresso fica no aparelho/conta.
   Se o banco falhar, cai para a memória local (degradado). */
import crypto from 'node:crypto';
import { nomeSeguro } from './_nomes.js';

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}`;
const mem = (globalThis.__valeOnline ??= new Map());

/* ---------- Neon SQL-over-HTTP (mesmo caminho de api/conta.js) ---------- */
function neonEndpoints() {
  const override = process.env.VALE_NEON_HTTP_ENDPOINT;
  if (override) return [override];
  const url = new URL(process.env.DATABASE_URL);
  const labels = url.hostname.split('.');
  const apiHost = ['api', ...labels.slice(1)].join('.');
  return [`https://${apiHost}/sql`, `https://${url.hostname}/sql`];
}
async function sql(query, params = []) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL ausente');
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
    } catch (err) { lastError = err; continue; }
    const body = await res.json().catch(() => null);
    if (res.ok && body && Array.isArray(body.rows)) return body.rows;
    const err = new Error(body?.message || `Neon HTTP ${res.status}`);
    err.code = body?.code; err.status = res.status;
    if (res.status === 404 || res.status === 405) { lastError = err; continue; }
    throw err;
  }
  throw lastError ?? new Error('Neon indisponível');
}
let schemaReady = null;
function ensureSchema() {
  schemaReady ??= (async () => {
    await sql(`create table if not exists vale_online_kv (
      k text primary key,
      data jsonb not null,
      updated_at bigint not null default 0
    )`);
    await sql('create index if not exists vale_online_kv_k_idx on vale_online_kv (k text_pattern_ops)');
  })().catch((err) => { schemaReady = null; throw err; });
  return schemaReady;
}
const stampOf = (data) => Number(data?.at ?? data?.updatedAt ?? Date.now()) || Date.now();

async function writeJson(pathname, data) {
  mem.set(pathname, data);
  try {
    await ensureSchema();
    await sql(
      `insert into vale_online_kv (k, data, updated_at) values ($1, $2::jsonb, $3::bigint)
       on conflict (k) do update set data = excluded.data, updated_at = excluded.updated_at`,
      [pathname, JSON.stringify(data), stampOf(data)],
    );
  } catch { /* memória local segura a jogada */ }
}
async function writeMany(entries) {
  for (const [k, v] of entries) mem.set(k, v);
  if (!entries.length) return;
  try {
    await ensureSchema();
    const values = entries.map((_, i) => `($${i * 3 + 1}, $${i * 3 + 2}::jsonb, $${i * 3 + 3}::bigint)`).join(', ');
    const params = entries.flatMap(([k, v]) => [k, JSON.stringify(v), stampOf(v)]);
    await sql(
      `insert into vale_online_kv (k, data, updated_at) values ${values}
       on conflict (k) do update set data = excluded.data, updated_at = excluded.updated_at`,
      params,
    );
  } catch { /* idem */ }
}
async function readJson(pathname) {
  try {
    await ensureSchema();
    const rows = await sql('select data from vale_online_kv where k = $1 limit 1', [pathname]);
    if (rows[0]) { mem.set(pathname, rows[0].data); return rows[0].data; }
    return null;
  } catch { return mem.get(pathname) ?? null; }
}
async function readMany(pathnames) {
  const out = new Map();
  if (!pathnames.length) return out;
  try {
    await ensureSchema();
    const ph = pathnames.map((_, i) => `$${i + 1}`).join(', ');
    const rows = await sql(`select k, data from vale_online_kv where k in (${ph})`, pathnames);
    for (const r of rows) { out.set(r.k, r.data); mem.set(r.k, r.data); }
    return out;
  } catch {
    for (const k of pathnames) if (mem.has(k)) out.set(k, mem.get(k));
    return out;
  }
}
async function listRecords(prefix, limit = 200) {
  try {
    await ensureSchema();
    const rows = await sql(
      'select k, data from vale_online_kv where k like $1 order by k limit $2::int',
      [`${prefix}%`, limit],
    );
    for (const r of rows) mem.set(r.k, r.data);
    return rows.map((r) => ({ key: r.k, data: r.data }));
  } catch {
    return [...mem.entries()]
      .filter(([k]) => k.startsWith(prefix))
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .slice(0, limit)
      .map(([key, data]) => ({ key, data }));
  }
}
async function listPathnames(prefix) {
  return (await listRecords(prefix)).map((r) => r.key);
}
async function removeMany(pathnames) {
  for (const k of pathnames) mem.delete(k);
  if (!pathnames.length) return;
  try {
    await ensureSchema();
    const ph = pathnames.map((_, i) => `$${i + 1}`).join(', ');
    await sql(`delete from vale_online_kv where k in (${ph})`, pathnames);
  } catch { /* idem */ }
}
async function remove(pathname) { await removeMany([pathname]); }
/* faxina rara no banco: presença/chat velhos não acumulam */
function sweep(now) {
  if (Math.random() > 0.01) return;
  void (async () => {
    try {
      await ensureSchema();
      await sql(
        `delete from vale_online_kv
          where (k like 'vale-presence/%' and updated_at < $1::bigint)
             or (k like 'vale-chat/%' and updated_at < $2::bigint)
             or (k like 'vale-invite/%' and updated_at < $2::bigint)
             or (k like 'vale-battle/%' and updated_at < $2::bigint)
             or (k like 'vale-marriage-proposal/%' and updated_at < $2::bigint)
             or (k like 'vale-friend-request/%' and updated_at < $2::bigint)`,
        [now - 60_000, now - 1000 * 60 * 60 * 6],
      );
    } catch { /* faxina é opcional */ }
  })();
}

const AREAS = ['vila', 'vilarejo', 'calabouco', 'floresta-paz', 'floresta', 'caverna', 'taverna', 'mamaco', 'masmorra', 'masmorra2', 'masmorra3', 'oeste', 'aldeia', 'campos'];
const DIRS = ['up', 'down', 'left', 'right'];
const VOCATIONS = ['guerreiro', 'mago', 'arqueiro', 'sacerdote'];
/* só Mago e Guerreiro: presença de versão antiga com vocação
   removida entra convertida (Arqueiro -> Guerreiro,
   Sacerdote -> Mago), e item removido equipado não aparece */
const cleanVocation = (v) => (v === 'mago' || v === 'sacerdote' ? 'mago' : 'guerreiro');
const REMOVED_EQUIP_BASE_IDS = new Set(['arco-floresta', 'arco-longo', 'cajado-sagrado']);
const COMPANION_KINDS = ['caua', 'goblin', 'slime', 'raposinha', 'lobinho', 'gatinho', 'dragaozinho', 'nenhum'];
/* trajes conforme a fase teste: base (começo), sombrio (Manto
   Sombrio) e os demais; 'manto' de cliente antigo vira 'sombrio' */
const STYLES = ['padrao', 'principal', 'base', 'ninja', 'casaco', 'dourado', 'coelho', 'prateado', 'criador', 'sombrio', 'cavaleiro', 'capa-vermelha', 'preto', 'capa-azul', 'principal-lpc', 'abobora', 'musculoso', 'cachecol-vermelho'];
const EQUIP_IDS = new Set([
  'espada-amanhecer', 'cajado-cristal', 'arco-floresta', 'cajado-sagrado',
  'espada-ferro', 'arco-longo', 'cajado-arcano', 'espada-gelo',
  'elmo-couro', 'elmo-ferro', 'elmo-cristal', 'armadura-leve',
  'armadura-malha', 'armadura-cristal', 'escudo-carvalho', 'escudo-ferro',
  'escudo-gelo', 'botas-viagem', 'botas-reforcadas', 'botas-vento',
  'amuleto-madeira', 'anel-forca', 'anel-gelo', 'clava', 'anel-roxo',
  'escudo-explorador', 'colar-explorador', 'elmo-explorador', 'armadura-explorador',
  /* 18 espadas + 18 cajados novos (drop difícil) */
  'espada-nova-ferro', 'espada-nova-curva', 'espada-nova-fendida',
  'espada-nova-vigia', 'espada-nova-serrilhada', 'espada-nova-florestal',
  'espada-nova-mar', 'espada-nova-azurita', 'espada-nova-guardiao',
  'espada-nova-sombria', 'espada-nova-eterea', 'espada-nova-caos',
  'espada-nova-solar', 'espada-nova-imperial', 'espada-nova-leao',
  'espada-nova-celestial', 'espada-nova-primordial', 'espada-nova-deus-guerra',
  'cajado-novo-cristal-azul', 'cajado-novo-orbe-lunar', 'cajado-novo-orbe-madeira',
  'cajado-novo-cristal-folha', 'cajado-novo-orbe-natureza', 'cajado-novo-orbe-vinha',
  'cajado-novo-cajado-marinho', 'cajado-novo-cajado-safira', 'cajado-novo-orbe-arcano',
  'cajado-novo-cajado-abissal', 'cajado-novo-cajado-portal', 'cajado-novo-orbe-cranio',
  'cajado-novo-cajado-angelical', 'cajado-novo-cajado-leao', 'cajado-novo-orbe-solar',
  'cajado-novo-cajado-celestial', 'cajado-novo-cajado-fenix', 'cajado-novo-orbe-cosmico',
]);
/* drops de armas/armaduras por raridade (mesmas tabelas do
   cliente/teste): id salvo e base@raridade, mesmo ícone */
const RARITY_IDS = ['incomum', 'rara', 'epica', 'lendaria', 'divina', 'mitica'];
const RARITY_DROP_BASES = new Set([
  'espada-ferro', 'cajado-arcano', 'elmo-ferro',
  'elmo-cristal', 'armadura-malha', 'armadura-cristal', 'escudo-ferro',
  'escudo-gelo', 'botas-reforcadas', 'botas-vento', 'amuleto-madeira',
  'anel-forca', 'anel-gelo',
]);
const PRESENCE_TTL_MS = 7000;
const CHAT_KEEP_MS = 1000 * 60 * 60 * 6;
const MAX_PLAYERS = 24;

const VOC_ATK = { guerreiro: 13, mago: 11, arqueiro: 12, sacerdote: 10 };
const MONSTERS = {
  slime: { name: 'Slime Verde', hp: 30, atk: 6, xp: 8, gold: 8 },
  lobo: { name: 'Lobo da Floresta', hp: 44, atk: 13, xp: 14, gold: 12 },
  goblin: { name: 'Goblin Saqueador', hp: 56, atk: 11, xp: 20, gold: 22 },
  morcego: { name: 'Morcego da Caverna', hp: 48, atk: 12, xp: 24, gold: 16 },
  esqueleto: { name: 'Esqueleto de Cristal', hp: 78, atk: 15, xp: 36, gold: 30 },
  golem: { name: 'Golem de Cristal', hp: 230, atk: 17, xp: 120, gold: 220, boss: true },
  /* Regiões do Mamaco: mob dá 30 de dano básico exato e 60 no
     crítico (12%); fugir dele é mais difícil (25%) */
  'mamaco-goblin': { name: 'Goblin (Guerreiro)', hp: 120, atk: 30, xp: 94, gold: 60 },
  'mamaco-esqueleto': { name: 'Esqueleto', hp: 140, atk: 30, xp: 116, gold: 65 },
  'mamaco-slime-verde': { name: 'Slime (Verde)', hp: 70, atk: 30, xp: 35, gold: 25 },
  'mamaco-slime-azul': { name: 'Slime (Azul)', hp: 75, atk: 30, xp: 44, gold: 28 },
  'mamaco-aranha': { name: 'Aranha', hp: 90, atk: 30, xp: 63, gold: 35 },
  'mamaco-morcego': { name: 'Morcego', hp: 85, atk: 30, xp: 54, gold: 32 },
  'mamaco-lobo': { name: 'Lobo', hp: 110, atk: 30, xp: 72, gold: 45 },
  'mamaco-javali': { name: 'Javali', hp: 130, atk: 30, xp: 85, gold: 55 },
  'mamaco-golem': { name: 'Golem', hp: 320, atk: 30, xp: 200, gold: 260 },
  /* tipos atuais das Regiões do Mamaco (30/60, fuga 25%) */
  'slime-verde': { name: 'Slime (Verde)', hp: 70, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 35, gold: 35 },
  'slime-azul': { name: 'Slime (Azul)', hp: 85, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 45, gold: 45 },
  'morcego-mamaco': { name: 'Morcego', hp: 90, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 55, gold: 55 },
  aranha: { name: 'Aranha', hp: 105, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 65, gold: 65 },
  'lobo-mamaco': { name: 'Lobo', hp: 115, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 75, gold: 70 },
  javali: { name: 'Javali', hp: 140, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 90, gold: 85 },
  'goblin-guerreiro': { name: 'Goblin (Guerreiro)', hp: 130, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 100, gold: 110 },
  'esqueleto-mamaco': { name: 'Esqueleto', hp: 160, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 120, gold: 130 },
  'golem-mamaco': { name: 'Golem', hp: 300, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 200, gold: 300 },
  /* Masmorra do Mamaco: dano exato por seção, fuga 25%; drop
     de arma/armadura pela tabela da masmorra (raridade %) */
  'lodo-cristalino': { name: 'Lodo Cristalino', hp: 140, atk: 30, critAtk: 50, fleeChance: 0.25, xp: 95, gold: 110 },
  'aranha-pedras': { name: 'Aranha das Pedras', hp: 170, atk: 40, critAtk: 65, fleeChance: 0.25, xp: 115, gold: 140 },
  'morcego-caverna': { name: 'Morcego da Caverna', hp: 190, atk: 45, critAtk: 70, fleeChance: 0.25, xp: 130, gold: 160 },
  'lobo-cristalino': { name: 'Lobo Cristalino', hp: 260, atk: 60, critAtk: 90, fleeChance: 0.25, xp: 170, gold: 220 },
  'golem-pedra': { name: 'Golem de Pedra', hp: 420, atk: 100, critAtk: 150, fleeChance: 0.25, xp: 260, gold: 350 },
  /* Vilarejo da Paz: slime da primeira quest da Lume (fora do
     cercado), mesmos números do cliente (game.ts). O lobo da
     Floresta (floresta-paz, quest do Pai) é o tipo 'lobo'
     acima, também com os mesmos números do cliente. */
  'slime-paz': { name: 'Slime Verde', hp: 30, atk: 6, xp: 8, gold: 8 },
  /* Guardião do Calabouço: único, dano 1000 / crítico 1500 sem
     redução; drop garantido de raridade alta + 35% de outro */
  guardiao: { name: 'Guardião do Calabouço', hp: 10000, atk: 1000, critAtk: 1500, fleeChance: 0.25, xp: 800, gold: 1000, guardian: true },
  /* Fantasma da Trilha (oeste): mob original em layers, mesmos
     numeros do cliente */
  'fantasma-oeste': { name: 'Fantasma da Trilha', hp: 64, atk: 12, xp: 28, gold: 26 },
  /* Vampiros do Oeste: mesmos números do cliente (game.ts) */
  'vampiro-verde': { name: 'Vampiro de Capa Verde', hp: 88, atk: 16, xp: 44, gold: 52 },
  'vampiro-azul': { name: 'Vampiro de Capa Azul', hp: 88, atk: 16, xp: 44, gold: 52 },
  'vampiro-vermelho': { name: 'Vampiro de Capa Vermelha', hp: 88, atk: 16, xp: 44, gold: 52 },
};
const isMamacoMonster = (type) => String(type ?? '').startsWith('mamaco-');
const monsterDef = (type) => MONSTERS[type] ?? {};
const hasExactDamage = (type) => isMamacoMonster(type) || typeof monsterDef(type).critAtk === 'number';
/* Espada de Gelo NÃO está em pool comum nem no chefão: só dropa
   dos Golems de Pedra da Masmorra seção 3, 25% por jogador,
   além do drop de chefe dele.
   Drops de armas/armaduras por raridade: mesmas tabelas do
   cliente (App.tsx DROP_TABLES) — chance de cair e pesos de
   raridade somando 100%. Em party cada jogador rola o seu. */
const DROP_TABLES = {
  comum: { chance: 0.08, weights: { comum: 62, incomum: 27, rara: 8, epica: 2.5, lendaria: 0, divina: 0, mitica: 0.5 } },
  forte: { chance: 0.14, weights: { comum: 45, incomum: 31, rara: 16, epica: 7, lendaria: 0, divina: 0, mitica: 1 } },
  elite: { chance: 0.45, weights: { comum: 20, incomum: 29, rara: 29, epica: 18, lendaria: 0, divina: 0, mitica: 4 } },
  masmorra: { chance: 0.2, weights: { comum: 32, incomum: 31, rara: 24, epica: 11, lendaria: 0, divina: 0, mitica: 2 } },
  chefe: { chance: 0.8, weights: { comum: 9, incomum: 22, rara: 33, epica: 29, lendaria: 0, divina: 0, mitica: 7 } },
  /* Guardião: só Lendária (70%) ou Divina (30%) */
  guardiao: { chance: 1, weights: { comum: 0, incomum: 0, rara: 0, epica: 0, lendaria: 70, divina: 30, mitica: 0 } },
};
/* só espada (Guerreiro) e cajado (Mago): arco saiu do jogo */
const DROP_WEAPON_BASES = {
  comum: ['espada-ferro', 'cajado-arcano'],
  forte: ['espada-ferro', 'cajado-arcano'],
  elite: ['espada-ferro', 'cajado-arcano'],
  masmorra: ['espada-ferro', 'cajado-arcano'],
  chefe: ['cajado-arcano', 'espada-ferro'],
  guardiao: ['cajado-arcano', 'espada-ferro'],
};
/* armas novas por raridade + chance difícil separada (mesma
   do cliente; Lendária/Divina só do Guardião, metade dos
   drops dele) */
const NEW_WEAPON_IDS_BY_RARITY = {
  comum: ['espada-nova-ferro', 'espada-nova-curva', 'espada-nova-fendida', 'cajado-novo-cristal-azul', 'cajado-novo-orbe-lunar', 'cajado-novo-orbe-madeira'],
  incomum: ['espada-nova-vigia', 'espada-nova-serrilhada', 'espada-nova-florestal', 'cajado-novo-cristal-folha', 'cajado-novo-orbe-natureza', 'cajado-novo-orbe-vinha'],
  rara: ['espada-nova-mar', 'espada-nova-azurita', 'espada-nova-guardiao', 'cajado-novo-cajado-marinho', 'cajado-novo-cajado-safira', 'cajado-novo-orbe-arcano'],
  epica: ['espada-nova-sombria', 'espada-nova-eterea', 'espada-nova-caos', 'cajado-novo-cajado-abissal', 'cajado-novo-cajado-portal', 'cajado-novo-orbe-cranio'],
  lendaria: ['espada-nova-solar', 'espada-nova-imperial', 'espada-nova-leao', 'cajado-novo-cajado-angelical', 'cajado-novo-cajado-leao', 'cajado-novo-orbe-solar'],
  divina: ['espada-nova-celestial', 'espada-nova-primordial', 'espada-nova-deus-guerra', 'cajado-novo-cajado-celestial', 'cajado-novo-cajado-fenix', 'cajado-novo-orbe-cosmico'],
};
const NEW_WEAPON_DROP_CHANCES = {
  comum: { comum: 0.015, incomum: 0.006 },
  forte: { comum: 0.012, incomum: 0.008, rara: 0.003 },
  masmorra: { incomum: 0.007, rara: 0.003, epica: 0.0012 },
  elite: { rara: 0.003, epica: 0.002 },
  chefe: { rara: 0.003, epica: 0.002 },
};
function rollNewWeaponDropId(type, area) {
  const tier = dropTierOf(type, area);
  if (tier === 'guardiao') return null;
  const chances = { ...NEW_WEAPON_DROP_CHANCES[tier] };
  if (String(type).startsWith('vampiro-')) chances.epica = 0.0015;
  /* espada e cajado rolam separados no cliente, mesma chance:
     aqui dois rolamentos, pode cair um de cada */
  const out = [];
  for (const half of [0, 1]) {
    let roll = Math.random();
    for (const rarity of ['comum', ...RARITY_IDS]) {
      const chance = chances[rarity] ?? 0;
      if (chance <= 0) continue;
      if (roll < chance) {
        const ids = (NEW_WEAPON_IDS_BY_RARITY[rarity] ?? [])
          .filter((id) => (half === 0) === id.startsWith('espada-'));
        if (ids.length) out.push(pickOf(ids));
        break;
      }
      roll -= chance;
    }
  }
  return out;
}
const DROP_ARMOR_BASES = {
  comum: { elmo: ['elmo-ferro'], armadura: ['armadura-malha'], escudo: ['escudo-ferro'], botas: ['botas-reforcadas'], colar: ['amuleto-madeira'], anel: ['anel-forca'] },
  forte: { elmo: ['elmo-ferro', 'elmo-cristal'], armadura: ['armadura-malha', 'armadura-cristal'], escudo: ['escudo-ferro', 'escudo-gelo'], botas: ['botas-reforcadas', 'botas-vento'], colar: ['amuleto-madeira'], anel: ['anel-forca', 'anel-gelo'] },
  elite: { elmo: ['elmo-cristal'], armadura: ['armadura-cristal'], escudo: ['escudo-gelo'], botas: ['botas-vento'], colar: ['amuleto-madeira'], anel: ['anel-gelo'] },
  masmorra: { elmo: ['elmo-ferro', 'elmo-cristal'], armadura: ['armadura-malha', 'armadura-cristal'], escudo: ['escudo-ferro', 'escudo-gelo'], botas: ['botas-reforcadas', 'botas-vento'], colar: ['amuleto-madeira'], anel: ['anel-forca', 'anel-gelo'] },
  chefe: { elmo: ['elmo-cristal'], armadura: ['armadura-cristal'], escudo: ['escudo-gelo'], botas: ['botas-vento'], colar: ['amuleto-madeira'], anel: ['anel-gelo'] },
  guardiao: { elmo: ['elmo-cristal'], armadura: ['armadura-cristal'], escudo: ['escudo-gelo'], botas: ['botas-vento'], colar: ['amuleto-madeira'], anel: ['anel-gelo'] },
};
const dropTierOf = (type, area) => {
  if (type === 'guardiao') return 'guardiao';
  if (type === 'golem' || type === 'golem-pedra') return 'chefe';
  if (type === 'golem-mamaco') return 'elite';
  if (['masmorra', 'masmorra2', 'masmorra3'].includes(area)) return 'masmorra';
  if (area === 'mamaco' || area === 'caverna' || type === 'esqueleto' || type === 'assassino' || type === 'orc' || String(type).startsWith('vampiro-')) return 'forte';
  return 'comum';
};
const pickOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
function rollEquipmentDropId(tier, force = false) {
  const table = DROP_TABLES[tier];
  if (!force && Math.random() >= table.chance) return null;
  let roll = Math.random() * 100;
  let rarity = 'comum';
  for (const id of ['comum', ...RARITY_IDS]) {
    roll -= table.weights[id];
    if (roll < 0) { rarity = id; break; }
  }
  /* Guardião: metade das vezes é arma nova da raridade */
  if (tier === 'guardiao' && Math.random() < 0.5) {
    const ids = NEW_WEAPON_IDS_BY_RARITY[rarity] ?? [];
    if (ids.length) return pickOf(ids);
  }
  let baseId;
  if (Math.random() < 0.45) {
    baseId = pickOf(DROP_WEAPON_BASES[tier]);
  } else {
    const slots = Object.keys(DROP_ARMOR_BASES[tier]);
    baseId = pickOf(DROP_ARMOR_BASES[tier][pickOf(slots)]);
  }
  return rarity === 'comum' ? baseId : `${baseId}@${rarity}`;
}
const MAX_PARTY = 3;
const INVITE_TTL_MS = 60_000;
const MEMBER_TTL_MS = 45_000; /* sem heartbeat, membro some do grupo */
const TURN_TIMEOUT_MS = 30_000; /* turno parado é pulado */
const BATTLE_KEEP_MS = 1000 * 60 * 30;

const clean = (v, max = 40) =>
  String(v ?? '').replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
/* nome é só letra: personagem antigo fora da regra aparece
   como "Herói" para os outros no online, sem apagar nem
   renomear o save de ninguém (ver api/_nomes.js) */
const safeName = (v) => nomeSeguro(clean(v, 24));
const safeSpouseName = (v) => nomeSeguro(clean(v, 24), '');
const pick = (v, arr, fallback) => (arr.includes(v) ? v : fallback);
const clampNum = (v, min, max, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const color = (v, fallback) =>
  /^#[0-9a-fA-F]{6}$/.test(String(v ?? '')) ? String(v) : fallback;
const playerIdOf = (token, slot) =>
  crypto.createHash('sha256').update(`${token}:${slot}`).digest('hex').slice(0, 20);

function publicPlayer(p) {
  return {
    id: p.id, name: safeName(p.name), level: p.level, area: p.area,
    x: p.x, y: p.y, dir: p.dir, moving: p.moving, run: p.run,
    gender: p.gender, hair: p.hair, outfit: p.outfit,
    vocation: cleanVocation(p.vocation), style: p.style,
    equipped: Object.fromEntries(Object.entries(p.equipped ?? {}).map(([slot, id]) => [
      slot, id && REMOVED_EQUIP_BASE_IDS.has(String(id).split('@')[0]) ? null : id,
    ])),
    mounted: p.mounted === true,
    mountKind: p.mountKind === 'leao' ? 'leao' : 'raposa',
    attacking: p.attacking === true,
    hp: p.hp ?? null, maxHp: p.maxHp ?? null,
    bagSlots: Math.round(clampNum(p.bagSlots, 0, 25, 0)),
    spouseName: safeSpouseName(p.spouseName),
    companionKind: pick(p.companionKind, COMPANION_KINDS, 'caua'),
    petX: Math.round(clampNum(p.petX, -500, 10000, -1)),
    petY: Math.round(clampNum(p.petY, -500, 10000, -1)),
    petDir: pick(p.petDir, DIRS, 'down'),
    petMoving: p.petMoving === true,
    petAttacking: p.petAttacking === true,
    at: p.at,
  };
}

async function freshPlayers(now) {
  try {
    await ensureSchema();
    const rows = await sql(
      `select k, data from vale_online_kv
        where k like 'vale-presence/%' and updated_at > $1::bigint
        order by updated_at desc limit 24`,
      [now - PRESENCE_TTL_MS],
    );
    return rows.map((r) => r.data).filter((r) => r && typeof r.at === 'number');
  } catch {
    const records = await listRecords('vale-presence/', 60);
    return records.map((r) => r.data)
      .filter((r) => r && typeof r.at === 'number' && now - r.at <= PRESENCE_TTL_MS)
      .slice(0, MAX_PLAYERS);
  }
}

async function chatSince(since) {
  try {
    await ensureSchema();
    const rows = await sql(
      `select data from vale_online_kv
        where k like 'vale-chat/%' and (data->>'at')::bigint > $1::bigint
        order by (data->>'at')::bigint desc limit 30`,
      [since],
    );
    return rows.map((r) => r.data).sort((a, b) => a.at - b.at);
  } catch {
    const records = await listRecords('vale-chat/', 200);
    return records.map((r) => r.data)
      .filter((m) => m && m.at > since)
      .sort((a, b) => a.at - b.at)
      .slice(-30);
  }
}

async function presenceHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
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
  const slot = Math.min(2, Math.max(0, Math.floor(Number(body.slot) || 0)));
  const selfId = playerIdOf(token, slot);
  const now = Date.now();
  const name = safeName(body.name);
  const level = Math.min(99, Math.max(1, Math.floor(Number(body.level) || 1)));
  const area = pick(body.area, AREAS, 'vila');

  try {
    if (body.action === 'leave') {
      await remove(`vale-presence/${selfId}.json`);
      return res.status(200).json({ ok: true, selfId, now });
    }

    if (body.action === 'chat') {
      const text = clean(body.text, 120);
      const msgId = clean(body.msgId, 60).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!text || !msgId) return res.status(400).json({ error: 'chat' });
      /* anti-spam: no máximo 1 mensagem a cada 1,2s por jogador */
      const recent = await chatSince(now - 1500);
      if (recent.some((m) => m.playerId === selfId)) {
        return res.status(429).json({ error: 'spam' });
      }
      const msg = {
        id: msgId, playerId: selfId, name, level, area, text, at: now,
      };
      await writeJson(
        `vale-chat/${String(now).padStart(14, '0')}-${msgId}.json`, msg,
      );
      /* mensagens velhas saem na faxina do sweep() */
      return res.status(200).json({ ok: true, selfId, now, message: msg });
    }

    /* presença (heartbeat + leitura dos outros numa chamada só) */
    if (body.write !== false) {
      const equippedIn = body.equipped && typeof body.equipped === 'object'
        ? body.equipped : {};
      const equipped = {};
      for (const k of ['arma', 'armadura', 'elmo', 'escudo', 'botas']) {
        const eqId = equippedIn[k];
        equipped[k] = typeof eqId === 'string'
          && (EQUIP_IDS.has(eqId)
            || (RARITY_DROP_BASES.has(eqId.split('@')[0])
              && RARITY_IDS.includes(eqId.split('@')[1])
              && eqId.split('@').length === 2))
          ? eqId : null;
      }
      await writeJson(`vale-presence/${selfId}.json`, {
        id: selfId, name, level, area,
        x: Math.round(clampNum(body.x, 0, 4000, 800)),
        y: Math.round(clampNum(body.y, 0, 4000, 700)),
        dir: pick(body.dir, DIRS, 'down'),
        moving: body.moving === true,
        run: Math.round(clampNum(body.run, 0, 1, 0) * 100) / 100,
        gender: body.gender === 'feminino' ? 'feminino' : 'masculino',
        hair: color(body.hair, '#3a2410'),
        outfit: color(body.outfit, '#2e6fd8'),
        vocation: cleanVocation(body.vocation),
        style: pick(body.style === 'manto' ? 'sombrio' : body.style, STYLES, 'base'),
        equipped,
        mounted: body.mounted === true,
        mountKind: body.mountKind === 'leao' ? 'leao' : 'raposa',
        attacking: body.attacking === true,
        hp: Math.round(clampNum(body.hp, 0, 9999, 0)) || null,
        maxHp: Math.round(clampNum(body.maxHp, 1, 9999, 0)) || null,
        bagSlots: Math.round(clampNum(body.bagSlots, 0, 25, 0)),
        spouseName: safeSpouseName(body.spouseName),
        companionKind: pick(body.companionKind, COMPANION_KINDS, 'caua'),
        petX: Math.round(clampNum(body.petX, -500, 10000, -1)),
        petY: Math.round(clampNum(body.petY, -500, 10000, -1)),
        petDir: pick(body.petDir, DIRS, 'down'),
        petMoving: body.petMoving === true,
        petAttacking: body.petAttacking === true,
        at: now,
      });
    }
    const since = Math.max(0, Math.floor(Number(body.chatSince) || 0));
    const [players, messages] = await Promise.all([
      freshPlayers(now),
      chatSince(since),
    ]);
    return res.status(200).json({
      ok: true, selfId, now,
      players: players.map(publicPlayer),
      messages: messages.map((m) => ({ ...m, name: safeName(m.name) })),
    });
  } catch (err) {
    return res.status(500).json({ error: 'server' });
  }
}

const partyPath = (id) => `vale-party/${id}.json`;
const invitePath = (targetId) => `vale-invite/${targetId}.json`;
const battlePath = (id) => `vale-battle/${id}.json`;
const presencePath = (id) => `vale-presence/${id}.json`;
const memberOfPath = (id) => `vale-party-of/${id}.json`;

function publicMember(m) {
  return {
    id: m.id, name: safeName(m.name), level: m.level, vocation: m.vocation,
    hp: m.hp, maxHp: m.maxHp, area: m.area, online: m.online !== false,
  };
}
function publicParty(p) {
  if (!p) return null;
  return { id: p.id, leaderId: p.leaderId, members: p.members.map(publicMember) };
}
function publicBattle(b) {
  if (!b) return null;
  return {
    id: b.id, partyId: b.partyId, area: b.area, type: b.type, name: b.name, monsterId: b.monsterId ?? -1,
    boss: !!b.boss, hp: Math.max(0, b.hp), maxHp: b.maxHp,
    status: b.status, round: b.round, turnId: b.turnId,
    participants: b.participants.map((p) => ({
      id: p.id, name: safeName(p.name), level: p.level, vocation: p.vocation,
      hp: Math.max(0, p.hp), maxHp: p.maxHp, state: p.state,
    })),
    log: b.log.slice(0, 6), rewards: b.rewards ?? null,
    version: b.version, updatedAt: b.updatedAt,
  };
}

async function loadPartyOf(playerId) {
  try {
    await ensureSchema();
    const rows = await sql(
      `select p.data as party
         from vale_online_kv ref
         join vale_online_kv p
           on p.k = 'vale-party/' || (ref.data->>'partyId') || '.json'
        where ref.k = $1 limit 1`,
      [memberOfPath(playerId)],
    );
    const party = rows[0]?.party ?? null;
    if (!party || !party.members?.some((m) => m.id === playerId)) return null;
    return party;
  } catch {
    const ref = mem.get(memberOfPath(playerId));
    if (!ref?.partyId) return null;
    const party = mem.get(partyPath(ref.partyId));
    if (!party || !party.members.some((m) => m.id === playerId)) return null;
    return party;
  }
}
async function saveParty(party) {
  party.updatedAt = Date.now();
  await writeMany([
    [partyPath(party.id), party],
    ...party.members.map((m) => [memberOfPath(m.id), { partyId: party.id, at: party.updatedAt }]),
  ]);
}
async function dropParty(party) {
  await removeMany([partyPath(party.id), ...party.members.map((m) => memberOfPath(m.id))]);
}
/* tira membros sem heartbeat há muito tempo; se sobrar 1 ou menos,
   o grupo se desfaz (grupo de 1 não é grupo) */
function pruneParty(party, now) {
  party.members = party.members.filter((m) => now - (m.lastSeen ?? 0) <= MEMBER_TTL_MS);
  if (party.members.length && !party.members.some((m) => m.id === party.leaderId)) {
    party.leaderId = party.members[0].id;
  }
  return party;
}

async function loadBattleForParty(partyId) {
  const records = await listRecords('vale-battle/', 40);
  const now = Date.now();
  let best = null;
  const stale = [];
  for (const { key, data: rec } of records) {
    if (!rec) continue;
    if (now - (rec.updatedAt ?? 0) > BATTLE_KEEP_MS) { stale.push(key); continue; }
    if (rec.partyId === partyId && (!best || rec.updatedAt > best.updatedAt)) best = rec;
  }
  if (stale.length) void removeMany(stale);
  return best;
}

function activeParticipants(b) {
  return b.participants.filter((p) => p.state === 'active' && p.hp > 0);
}
/* luta automática no mapa: sem turnos. O mob revida a cada
   ~1,6s num participante que já bateu, com o dano da área */
function monsterCounter(b, now) {
  if (!b || b.status !== 'active') return false;
  if (now - (b.lastCounterAt ?? b.createdAt ?? now) < 1600) return false;
  const targets = b.participants.filter((x) => x.state === 'active' && x.hp > 0 && (x.hits ?? 0) > 0);
  if (!targets.length) return false;
  b.lastCounterAt = now;
  const target = targets[Math.floor(Math.random() * targets.length)];
  const defReduction = Math.floor((target.defBonus ?? 0) / 2);
  const def = monsterDef(b.type);
  const crit = hasExactDamage(b.type) && Math.random() < 0.12;
  const dmg = hasExactDamage(b.type)
    ? (crit ? (def.critAtk ?? 60) : (def.atk ?? b.atk ?? 30))
    : Math.max(2, b.atk + Math.floor(Math.random() * 5) - Math.floor(target.level / 2) - defReduction);
  target.hp = Math.max(0, target.hp - dmg);
  b.log = [
    target.hp <= 0
      ? `${b.name} derrubou ${target.name}!`
      : `${b.name} atacou ${target.name} e causou ${dmg} de dano.${crit ? ' Acerto crítico!' : ''}`,
    ...b.log,
  ].slice(0, 6);
  if (!b.participants.some((x) => x.state === 'active' && x.hp > 0 && (x.hits ?? 0) > 0)) {
    b.status = 'lost';
    b.log = ['O grupo caiu... mas o Vale não abandona seus heróis.', ...b.log].slice(0, 6);
  }
  return true;
}
function finishWin(b) {
  b.hp = 0;
  b.status = 'won';
  b.turnId = null;
  const winners = b.participants.filter((p) => p.state !== 'fled' && (p.hits ?? 0) > 0);
  const n = Math.max(1, winners.length);
  const xpEach = Math.max(1, Math.floor(b.xp / n));
  const goldEach = Math.max(1, Math.floor(b.gold / n));
  b.rewards = {};
  for (const p of b.participants) {
    if (p.state === 'fled' || !(p.hits > 0)) { b.rewards[p.id] = { xp: 0, gold: 0, dropId: null, drops: [] }; continue; }
    /* drop individual, nas mesmas regras do solo: slime do
       Vilarejo da Paz só o exclusivo (clava/anel 8% no total,
       poções 10% cada); lobo da Floresta 1 Pele de Lobo mais o
       roll comum; Golem de Pedra 25% Espada de Gelo além do
       drop de chefe; Guardião drop garantido + 35% de outro;
       resto pela tabela de raridade do tier. A lista vai em
       drops; dropId fica para compatibilidade (primeiro drop
       de equipamento, quando houver). */
    let dropId = null;
    let drops = [];
    if (b.type === 'slime-paz' && ['vilarejo', 'oeste', 'aldeia', 'campos'].includes(b.area)) {
      if (Math.random() < 0.08) drops.push(pickOf(['clava', 'anel-roxo']));
      if (Math.random() < 0.1) drops.push('pocao');
      if (Math.random() < 0.1) drops.push('pocao-mana');
    } else {
      if (b.type === 'lobo' && b.area === 'floresta-paz') drops.push('pele-lobo');
      if (b.type === 'golem-pedra' && b.area === 'masmorra3'
        && Math.random() < 0.25) drops.push('espada-gelo');
      const tier = dropTierOf(b.type, b.area);
      if (tier === 'guardiao') {
        const first = rollEquipmentDropId(tier, true);
        if (first) drops.push(first);
        if (Math.random() < 0.35) {
          const second = rollEquipmentDropId(tier, true);
          if (second) drops.push(second);
        }
      } else {
        for (const id of rollNewWeaponDropId(b.type, b.area) ?? []) drops.push(id);
        const rolled = rollEquipmentDropId(tier);
        if (rolled) drops.push(rolled);
      }
    }
    dropId = drops.find((id) => id !== 'pocao' && id !== 'pocao-mana'
      && id !== 'pele-lobo') ?? null;
    b.rewards[p.id] = { xp: xpEach, gold: goldEach, dropId, drops };
  }
  b.log = [
    `Vitória do grupo! Cada um ganhou +${xpEach} de experiência e +${goldEach} de ouro.`,
    ...b.log,
  ].slice(0, 6);
}
async function partyHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'body' });
  const token = clean(body.token, 80);
  if (token.length < 16) return res.status(400).json({ error: 'token' });
  const slot = Math.min(2, Math.max(0, Math.floor(Number(body.slot) || 0)));
  const selfId = playerIdOf(token, slot);
  const now = Date.now();
  const self = {
    id: selfId,
    name: safeName(body.name),
    level: Math.min(99, Math.max(1, Math.floor(Number(body.level) || 1))),
    vocation: cleanVocation(body.vocation),
    hp: Math.round(clampNum(body.hp, 0, 9999, 1)),
    maxHp: Math.round(clampNum(body.maxHp, 1, 9999, 90)),
    area: pick(body.area, AREAS, 'vila'),
    lastSeen: now,
    online: true,
  };
  const action = clean(body.action, 30) || 'state';

  try {
    let party = await loadPartyOf(selfId);
    if (party) {
      const me = party.members.find((m) => m.id === selfId);
      if (me) Object.assign(me, self);
      pruneParty(party, now);
      /* grupo de 1 esperando o convite ser aceito não se desfaz */
      if (party.members.length <= 1 && action !== 'invite'
          && !(party.pendingUntil && party.pendingUntil > now)) {
        await dropParty(party);
        party = null;
      }
    }

    if (action === 'invite') {
      const targetId = clean(body.targetId, 40).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!targetId || targetId === selfId) return res.status(400).json({ error: 'target' });
      const targetPresence = await readJson(presencePath(targetId));
      if (!targetPresence || now - (targetPresence.at ?? 0) > 15000) {
        return res.status(409).json({ error: 'offline' });
      }
      if (!party) {
        party = { id: newId('party'), leaderId: selfId, members: [self], createdAt: now, updatedAt: now };
      }
      if (party.members.some((m) => m.id === targetId)) {
        return res.status(409).json({ error: 'already' });
      }
      if (party.members.length >= MAX_PARTY) {
        return res.status(409).json({ error: 'full' });
      }
      party.pendingUntil = now + INVITE_TTL_MS;
      await saveParty(party);
      await writeJson(invitePath(targetId), {
        partyId: party.id, fromId: selfId, fromName: self.name,
        fromLevel: self.level, at: now,
      });
      return res.status(200).json({ ok: true, selfId, party: publicParty(party) });
    }

    if (action === 'respond') {
      const invite = await readJson(invitePath(selfId));
      await remove(invitePath(selfId));
      if (!invite || now - invite.at > INVITE_TTL_MS) {
        return res.status(200).json({ ok: true, selfId, party: publicParty(party), expired: true });
      }
      if (body.accept !== true) {
        return res.status(200).json({ ok: true, selfId, party: publicParty(party) });
      }
      if (party) return res.status(409).json({ error: 'in-party' });
      const host = await readJson(partyPath(invite.partyId));
      if (!host) return res.status(409).json({ error: 'gone' });
      pruneParty(host, now);
      if (host.members.length >= MAX_PARTY) return res.status(409).json({ error: 'full' });
      if (!host.members.some((m) => m.id === selfId)) host.members.push(self);
      host.pendingUntil = 0;
      await saveParty(host);
      return res.status(200).json({ ok: true, selfId, party: publicParty(host) });
    }

    if (action === 'leave') {
      if (party) {
        party.members = party.members.filter((m) => m.id !== selfId);
        await remove(memberOfPath(selfId));
        if (party.members.length <= 1) await dropParty(party);
        else {
          if (party.leaderId === selfId) party.leaderId = party.members[0].id;
          await saveParty(party);
        }
      }
      return res.status(200).json({ ok: true, selfId, party: null });
    }

    if (action === 'kick') {
      const targetId = clean(body.targetId, 40).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!party || party.leaderId !== selfId) return res.status(403).json({ error: 'leader' });
      party.members = party.members.filter((m) => m.id !== targetId);
      await remove(memberOfPath(targetId));
      if (party.members.length <= 1) { await dropParty(party); party = null; }
      else await saveParty(party);
      return res.status(200).json({ ok: true, selfId, party: publicParty(party) });
    }

    if (action === 'battle_start') {
      if (!party || party.members.length < 2) return res.status(409).json({ error: 'no-party' });
      const type = pick(body.monsterType, Object.keys(MONSTERS), null);
      if (!type) return res.status(400).json({ error: 'monster' });
      const monsterId = Math.max(-1, Math.floor(Number(body.monsterId) || 0));
      const existing = await loadBattleForParty(party.id);
      if (existing && existing.status === 'active'
          && existing.monsterId === monsterId && existing.area === pick(body.area, AREAS, self.area)) {
        /* mesmo mob: entra na luta automática que já está rolando */
        if (!existing.participants.some((x) => x.id === selfId)) {
          existing.participants.push({
            ...self, state: 'active', hits: 0,
            defBonus: Math.round(clampNum(body.defBonus, 0, 80, 0)),
          });
          const def0 = MONSTERS[existing.type];
          const extra = Math.round(def0.hp * 0.55);
          existing.maxHp += extra; existing.hp += extra;
          existing.xp = Math.round(def0.xp * (1 + (existing.participants.length - 1) * 0.6));
          existing.gold = Math.round(def0.gold * (1 + (existing.participants.length - 1) * 0.6));
        }
        monsterCounter(existing, now);
        existing.version += 1; existing.updatedAt = now;
        await writeJson(battlePath(existing.id), existing);
        return res.status(200).json({ ok: true, selfId, party: publicParty(party), battle: publicBattle(existing) });
      }
      const def = MONSTERS[type];
      const area = pick(body.area, AREAS, self.area);
      const sx = clampNum(body.x, 0, 4000, 800);
      const sy = clampNum(body.y, 0, 4000, 700);
      /* participantes: membros do grupo online, na mesma área e perto
         de quem encostou no monstro (presença da fase 1 confere) */
      const participants = [];
      const presences = await readMany(party.members.map((m) => presencePath(m.id)));
      for (const m of party.members) {
        if (m.id === selfId) {
          participants.push({ ...m, state: 'active', hits: 0, defBonus: Math.round(clampNum(body.defBonus, 0, 80, 0)) });
          continue;
        }
        const pres = presences.get(presencePath(m.id));
        if (!pres || now - (pres.at ?? 0) > 15000) continue;
        if (pres.area !== area) continue;
        if (Math.hypot((pres.x ?? 0) - sx, (pres.y ?? 0) - sy) > 620) continue;
        participants.push({
          id: m.id, name: safeName(m.name), level: m.level, vocation: m.vocation,
          hp: m.hp, maxHp: m.maxHp, area, state: 'active', hits: 0, defBonus: 0,
        });
      }
      if (participants.length < 2) return res.status(409).json({ error: 'alone' });
      /* monstro um pouco mais forte para o grupo, recompensa maior
         para a divisão valer a pena */
      const scale = 1 + (participants.length - 1) * 0.55;
      const battle = {
        id: newId('battle'), partyId: party.id, area, type, monsterId,
        name: def.name, boss: !!def.boss || !!def.guardian,
        hp: Math.round(def.hp * scale), maxHp: Math.round(def.hp * scale),
        atk: def.atk, xp: Math.round(def.xp * (1 + (participants.length - 1) * 0.6)),
        gold: Math.round(def.gold * (1 + (participants.length - 1) * 0.6)),
        participants, round: 1, turnId: null, lastCounterAt: now,
        status: 'active', rewards: null, version: 1,
        log: [
          def.boss ? `O ${def.name} desperta entre os cristais!` : `Um ${def.name} apareceu!`,
          `Luta automática em grupo: ${participants.map((p) => p.name).join(', ')}!`,
        ],
        createdAt: now, updatedAt: now,
      };
      await writeJson(battlePath(battle.id), battle);
      await saveParty(party);
      return res.status(200).json({ ok: true, selfId, party: publicParty(party), battle: publicBattle(battle) });
    }

    if (action === 'battle_action') {
      const battleId = clean(body.battleId, 60).replace(/[^a-zA-Z0-9_-]/g, '');
      const battle = battleId ? await readJson(battlePath(battleId)) : null;
      if (!battle || battle.status !== 'active') {
        return res.status(200).json({ ok: true, selfId, battle: publicBattle(battle) });
      }
      const me = battle.participants.find((p) => p.id === selfId);
      if (!me || me.state !== 'active' || me.hp <= 0) {
        return res.status(409).json({ error: 'down', battle: publicBattle(battle) });
      }
      me.defBonus = Math.round(clampNum(body.defBonus, 0, 80, me.defBonus ?? 0));
      const kind = pick(body.kind, ['attack', 'skill', 'potion', 'flee', 'companion'], 'attack');
      /* ritmo do auto-ataque validado no servidor */
      const rateKey = kind === 'skill' ? 'lastSkillAt' : kind === 'companion' ? 'lastCompAt' : 'lastHitAt';
      const minGap = kind === 'skill' ? 3500 : kind === 'companion' ? 1000 : 650;
      if (kind !== 'potion' && kind !== 'flee' && now - (me[rateKey] ?? 0) < minGap) {
        monsterCounter(battle, now);
        battle.version += 1; battle.updatedAt = now;
        await writeJson(battlePath(battle.id), battle);
        return res.status(200).json({ ok: true, selfId, party: publicParty(party), battle: publicBattle(battle) });
      }
      me[rateKey] = now;
      if (kind === 'flee') {
        const chance = monsterDef(battle.type).fleeChance ?? (isMamacoMonster(battle.type) ? 0.25 : battle.boss ? 0.3 : 0.72);
        if (Math.random() < chance) {
          me.state = 'fled';
          battle.log = [`${me.name} fugiu da batalha!`, ...battle.log].slice(0, 6);
        } else {
          battle.log = [`${me.name} tentou fugir, mas não conseguiu!`, ...battle.log].slice(0, 6);
        }
      } else if (kind === 'potion') {
        const heal = Math.min(
          Math.round(me.maxHp * 0.45),
          Math.round(clampNum(body.heal, 0, me.maxHp, 0)),
        );
        me.hp = Math.min(me.maxHp, me.hp + heal);
        battle.log = [`${me.name} bebeu uma poção e recuperou ${heal} de vida.`, ...battle.log].slice(0, 6);
      } else {
        /* dano validado: teto por nível, vocação, equipamento e
           habilidade (com folga para crítico) */
        const base = (VOC_ATK[me.vocation] ?? 11) + (me.level - 1) * 2
          + clampNum(body.atkBonus, 0, 320, 0) + 5;
        const cap = kind === 'companion'
          ? Math.ceil((5 + me.level * 1.2 + 40) * 1.3) + 2
          : Math.ceil(base * (kind === 'skill' ? 1.85 : 1) * 1.6) + 2;
        const dmg = Math.max(1, Math.min(cap, Math.round(clampNum(body.damage, 0, 9999, 0))));
        battle.hp -= dmg;
        me.hits = (me.hits ?? 0) + 1;
        battle.log = [
          kind === 'skill'
            ? `${me.name} usou a habilidade e causou ${dmg} de dano!`
            : kind === 'companion'
              ? `Cauã jr ajudou ${me.name} com ${dmg} de dano.`
              : `${me.name} atacou e causou ${dmg} de dano.`,
          ...battle.log,
        ].slice(0, 6);
      }
      if (battle.hp <= 0) finishWin(battle);
      else monsterCounter(battle, now);
      battle.version += 1;
      battle.updatedAt = now;
      await writeJson(battlePath(battle.id), battle);
      if (party) await saveParty(party);
      return res.status(200).json({ ok: true, selfId, party: publicParty(party), battle: publicBattle(battle) });
    }

    /* state: heartbeat do grupo + convite pendente + batalha do grupo */
    let invite = await readJson(invitePath(selfId));
    if (invite && now - invite.at > INVITE_TTL_MS) {
      await remove(invitePath(selfId));
      invite = null;
    }
    let battle = null;
    if (party) {
      await saveParty(party);
      battle = await loadBattleForParty(party.id);
      if (battle && monsterCounter(battle, now)) {
        battle.version += 1; battle.updatedAt = now;
        await writeJson(battlePath(battle.id), battle);
      }
      /* batalha encerrada some da tela depois de um tempo */
      if (battle && battle.status !== 'active' && now - battle.updatedAt > 90_000) battle = null;
    }
    return res.status(200).json({
      ok: true, selfId, now,
      party: publicParty(party),
      invite: invite && !party
        ? { fromId: invite.fromId, fromName: safeName(invite.fromName), fromLevel: invite.fromLevel, at: invite.at }
        : null,
      battle: publicBattle(battle),
    });
  } catch (err) {
    return res.status(500).json({ error: 'server' });
  }
}

/* ---------- casamento e amizade (mesmas regras da versão teste) ----------
   Identidade: hash do token do aparelho + slot (igual presença e
   party) mais o heroId do personagem. Registros pequenos no Neon
   KV: vale-marriage-proposal/, vale-marriage/, vale-friend-request/
   e vale-friendship/. Casando, SÓ o gold dos dois vira um saldo
   único sincronizado, somando sem duplicar nem perder;
   inventário, bags e equipamentos continuam separados, de
   cada um. Divórcio divide só o gold meio a meio e guarda a
   parte de quem estiver offline até abrir o jogo. Erro de
   regra volta ok:false com a
   mensagem em português (HTTP 200), igual às actions do teste. */
const PROPOSAL_TTL_MS = 2 * 60 * 1000;
const MERGE_TTL_MS = 3 * 60 * 1000;
const FRIEND_REQUEST_TTL_MS = 5 * 60 * 1000;
const TARGET_ONLINE_MS = 15_000;
const MARRIAGE_TOTAL_CAPACITY = 25; /* bag de mão 9 + mochila 16 */

/* preço de loja de cada equipamento, só para o divórcio repartir
   os itens equilibrando o valor (mesma tabela do teste/cliente) */
const EQUIP_PRICES = {
  'espada-amanhecer': 0, 'cajado-cristal': 0, 'arco-floresta': 0,
  'cajado-sagrado': 0, 'espada-ferro': 80, 'arco-longo': 120,
  'cajado-arcano': 160, 'espada-gelo': 220, clava: 60,
  'elmo-couro': 0, 'elmo-ferro': 70, 'elmo-cristal': 180,
  'armadura-leve': 0, 'armadura-malha': 110, 'armadura-cristal': 260,
  'escudo-carvalho': 0, 'escudo-ferro': 90, 'escudo-gelo': 200,
  'botas-viagem': 0, 'botas-reforcadas': 60, 'botas-vento': 140,
  'amuleto-madeira': 0, 'anel-forca': 130, 'anel-gelo': 240,
  'anel-roxo': 50, 'escudo-explorador': 150, 'colar-explorador': 170,
  'elmo-explorador': 190, 'armadura-explorador': 260,
  'espada-nova-ferro': 90, 'espada-nova-curva': 110, 'espada-nova-fendida': 130,
  'espada-nova-vigia': 220, 'espada-nova-serrilhada': 260, 'espada-nova-florestal': 300,
  'espada-nova-mar': 520, 'espada-nova-azurita': 600, 'espada-nova-guardiao': 720,
  'espada-nova-sombria': 1200, 'espada-nova-eterea': 1400, 'espada-nova-caos': 1700,
  'espada-nova-solar': 3200, 'espada-nova-imperial': 3800, 'espada-nova-leao': 4500,
  'espada-nova-celestial': 7000, 'espada-nova-primordial': 8500,
  'espada-nova-deus-guerra': 10000,
  'cajado-novo-cristal-azul': 90, 'cajado-novo-orbe-lunar': 110,
  'cajado-novo-orbe-madeira': 130, 'cajado-novo-cristal-folha': 220,
  'cajado-novo-orbe-natureza': 260, 'cajado-novo-orbe-vinha': 300,
  'cajado-novo-cajado-marinho': 520, 'cajado-novo-cajado-safira': 600,
  'cajado-novo-orbe-arcano': 720, 'cajado-novo-cajado-abissal': 1200,
  'cajado-novo-cajado-portal': 1400, 'cajado-novo-orbe-cranio': 1700,
  'cajado-novo-cajado-angelical': 3200, 'cajado-novo-cajado-leao': 3800,
  'cajado-novo-orbe-solar': 4500, 'cajado-novo-cajado-celestial': 7000,
  'cajado-novo-cajado-fenix': 8500, 'cajado-novo-orbe-cosmico': 10000,
};
const isKnownEquip = (id) => id in EQUIP_PRICES;
const equipPrice = (id) => EQUIP_PRICES[id] ?? 0;

/* pool compartilhado: mesma conta pura de src/marriage-pool.ts */
const POOL_STACKS = [
  { count: 'potions', bag: 'potionBag' },
  { count: 'manaPotions', bag: 'manaPotionBag' },
  { count: 'herbs', bag: 'herbBag' },
  { count: 'crystals', bag: 'crystalBag' },
  { count: 'paiPelts', bag: 'peltBag' },
];
const poolCount = (n) =>
  Math.min(10_000_000, Math.max(0, Math.floor(typeof n === 'number' && Number.isFinite(n) ? n : 0)));
const poolBag = (v) => (v === 'mochila' ? 'mochila' : 'mao');
const poolEquipList = (v) => (Array.isArray(v)
  ? v.filter((id) => typeof id === 'string' && id.length > 0 && id.length <= 60 && isKnownEquip(id)).slice(0, 60)
  : []);
function emptyPool() {
  return {
    gold: 0, potions: 0, manaPotions: 0, herbs: 0, crystals: 0, paiPelts: 0,
    handEquip: [], backpackEquip: [],
    potionBag: 'mao', manaPotionBag: 'mao', herbBag: 'mao',
    crystalBag: 'mao', peltBag: 'mao',
  };
}
function cleanPool(raw) {
  if (!raw || typeof raw !== 'object') return emptyPool();
  return {
    gold: poolCount(raw.gold),
    potions: poolCount(raw.potions),
    manaPotions: poolCount(raw.manaPotions),
    herbs: poolCount(raw.herbs),
    crystals: poolCount(raw.crystals),
    paiPelts: poolCount(raw.paiPelts),
    handEquip: poolEquipList(raw.handEquip),
    backpackEquip: poolEquipList(raw.backpackEquip),
    potionBag: poolBag(raw.potionBag),
    manaPotionBag: poolBag(raw.manaPotionBag),
    herbBag: poolBag(raw.herbBag),
    crystalBag: poolBag(raw.crystalBag),
    peltBag: poolBag(raw.peltBag),
  };
}
const parsePool = (raw) => (raw && typeof raw === 'object' ? cleanPool(raw) : null);
function poolBagCount(pool, which) {
  const stacks = POOL_STACKS.filter((s) => pool[s.count] > 0 && pool[s.bag] === which).length;
  return stacks + (which === 'mao' ? pool.handEquip.length : pool.backpackEquip.length);
}
const poolSlotCount = (pool) => poolBagCount(pool, 'mao') + poolBagCount(pool, 'mochila');
function rebalancePool(input) {
  const pool = { ...input, handEquip: [...input.handEquip], backpackEquip: [...input.backpackEquip] };
  while (poolBagCount(pool, 'mao') > 9 && pool.handEquip.length > 0) {
    const moved = pool.handEquip.pop();
    if (moved) pool.backpackEquip.push(moved);
  }
  while (poolBagCount(pool, 'mochila') > 16
    && poolBagCount(pool, 'mao') < 9 && pool.backpackEquip.length > 0) {
    const moved = pool.backpackEquip.pop();
    if (moved) pool.handEquip.push(moved);
  }
  return pool;
}
function sumPools(a, b) {
  const stackBag = (key, bagKey) => {
    if (a[key] > 0) return a[bagKey];
    if (b[key] > 0) return b[bagKey];
    return 'mao';
  };
  return rebalancePool({
    gold: a.gold + b.gold,
    potions: a.potions + b.potions,
    manaPotions: a.manaPotions + b.manaPotions,
    herbs: a.herbs + b.herbs,
    crystals: a.crystals + b.crystals,
    paiPelts: a.paiPelts + b.paiPelts,
    handEquip: [...a.handEquip, ...b.handEquip],
    backpackEquip: [...a.backpackEquip, ...b.backpackEquip],
    potionBag: stackBag('potions', 'potionBag'),
    manaPotionBag: stackBag('manaPotions', 'manaPotionBag'),
    herbBag: stackBag('herbs', 'herbBag'),
    crystalBag: stackBag('crystals', 'crystalBag'),
    peltBag: stackBag('paiPelts', 'peltBag'),
  });
}
function splitPool(pool, priceOf) {
  const mine = emptyPool();
  const theirs = emptyPool();
  const half = (total) => {
    const other = Math.ceil(total / 2);
    return [total - other, other];
  };
  [mine.gold, theirs.gold] = half(pool.gold);
  for (const s of POOL_STACKS) {
    [mine[s.count], theirs[s.count]] = half(pool[s.count]);
    mine[s.bag] = pool[s.bag];
    theirs[s.bag] = pool[s.bag];
  }
  const items = [
    ...pool.handEquip.map((id) => ({ id, bag: 'mao' })),
    ...pool.backpackEquip.map((id) => ({ id, bag: 'mochila' })),
  ].sort((x, y) => priceOf(y.id) - priceOf(x.id) || x.id.localeCompare(y.id));
  let myValue = 0;
  let theirValue = 0;
  for (const item of items) {
    const price = Math.max(0, priceOf(item.id));
    const myCount = mine.handEquip.length + mine.backpackEquip.length;
    const theirCount = theirs.handEquip.length + theirs.backpackEquip.length;
    const toMe = myValue < theirValue || (myValue === theirValue && myCount <= theirCount);
    const target = toMe ? mine : theirs;
    if (item.bag === 'mao') target.handEquip.push(item.id);
    else target.backpackEquip.push(item.id);
    if (toMe) myValue += price; else theirValue += price;
  }
  return [rebalancePool(mine), rebalancePool(theirs)];
}
function poolsEqual(a, b) {
  return a.gold === b.gold && a.potions === b.potions
    && a.manaPotions === b.manaPotions && a.herbs === b.herbs
    && a.crystals === b.crystals && a.paiPelts === b.paiPelts
    && a.potionBag === b.potionBag && a.manaPotionBag === b.manaPotionBag
    && a.herbBag === b.herbBag && a.crystalBag === b.crystalBag
    && a.peltBag === b.peltBag
    && a.handEquip.length === b.handEquip.length
    && a.backpackEquip.length === b.backpackEquip.length
    && a.handEquip.every((id, i) => id === b.handEquip[i])
    && a.backpackEquip.every((id, i) => id === b.backpackEquip[i]);
}
const multiset = (ids) => {
  const map = new Map();
  for (const id of ids) map.set(id, (map.get(id) ?? 0) + 1);
  return map;
};
function mergePoolDelta(authoritative, base, local) {
  const out = {
    ...authoritative,
    handEquip: [...authoritative.handEquip],
    backpackEquip: [...authoritative.backpackEquip],
  };
  const applyCount = (key) => {
    out[key] = Math.max(0, authoritative[key] + (local[key] - base[key]));
  };
  applyCount('gold');
  for (const s of POOL_STACKS) {
    applyCount(s.count);
    if (local[s.bag] !== base[s.bag] && authoritative[s.bag] === base[s.bag]) {
      out[s.bag] = local[s.bag];
    }
  }
  const baseTotal = multiset([...base.handEquip, ...base.backpackEquip]);
  const localTotal = multiset([...local.handEquip, ...local.backpackEquip]);
  const ids = new Set([...baseTotal.keys(), ...localTotal.keys()]);
  for (const id of ids) {
    const delta = (localTotal.get(id) ?? 0) - (baseTotal.get(id) ?? 0);
    const baseHand = base.handEquip.filter((x) => x === id).length;
    const localHand = local.handEquip.filter((x) => x === id).length;
    if (delta < 0) {
      let toRemove = -delta;
      const removeFrom = (list) => {
        for (let i = list.length - 1; i >= 0 && toRemove > 0; i--) {
          if (list[i] === id) { list.splice(i, 1); toRemove--; }
        }
      };
      if (localHand < baseHand) { removeFrom(out.handEquip); removeFrom(out.backpackEquip); }
      else { removeFrom(out.backpackEquip); removeFrom(out.handEquip); }
    } else if (delta > 0) {
      const toHand = Math.max(0, Math.min(delta, localHand - baseHand));
      for (let i = 0; i < toHand; i++) out.handEquip.push(id);
      for (let i = toHand; i < delta; i++) out.backpackEquip.push(id);
    } else if (localHand !== baseHand) {
      const authHand = authoritative.handEquip.filter((x) => x === id).length;
      if (authHand === baseHand) {
        let diff = localHand - baseHand;
        while (diff > 0) {
          const i = out.backpackEquip.indexOf(id);
          if (i < 0) break;
          out.backpackEquip.splice(i, 1);
          out.handEquip.push(id);
          diff--;
        }
        while (diff < 0) {
          const i = out.handEquip.indexOf(id);
          if (i < 0) break;
          out.handEquip.splice(i, 1);
          out.backpackEquip.push(id);
          diff++;
        }
      }
    }
  }
  return rebalancePool(out);
}

/* registros KV de casamento/amizade */
const proposalPath = (id) => `vale-marriage-proposal/${id}.json`;
const marriagePath = (id) => `vale-marriage/${id}.json`;
const friendRequestPath = (id) => `vale-friend-request/${id}.json`;
const friendshipPath = (id) => `vale-friendship/${id}.json`;
const recordsOf = async (prefix) =>
  (await listRecords(prefix, 200)).map((r) => r.data).filter((d) => d && typeof d === 'object');
const byCreatedDesc = (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0);

async function expireMarriageRows() {
  const now = Date.now();
  const writes = [];
  for (const p of await recordsOf('vale-marriage-proposal/')) {
    if (p.status === 'pending' && p.expiresAt < now) {
      p.status = 'expired'; p.updatedAt = now;
      writes.push([proposalPath(p.id), p]);
    }
  }
  /* casamento esperando o inventário do outro por tempo demais
     cancela sem mexer no inventário de ninguém */
  for (const m of await recordsOf('vale-marriage/')) {
    if (m.status === 'pending_merge' && m.createdAt < now - MERGE_TTL_MS) {
      m.status = 'cancelled'; m.reason = 'tempo'; m.updatedAt = now;
      writes.push([marriagePath(m.id), m]);
    }
  }
  if (writes.length) await writeMany(writes);
}
async function marriagesOf(playerId) {
  return (await recordsOf('vale-marriage/'))
    .filter((m) => m.playerA === playerId || m.playerB === playerId)
    .sort(byCreatedDesc);
}
/* casamento vigente (esperando juntar ou ativo), qualquer
   personagem do slot: quem já é casado não casa de novo */
async function currentMarriageOf(playerId) {
  const rows = await marriagesOf(playerId);
  return rows.find((r) => r.status === 'pending_merge' || r.status === 'active') ?? null;
}
async function marriageStateFor(playerId, heroId) {
  await expireMarriageRows();
  let marriage = null;
  for (const row of await marriagesOf(playerId)) {
    const sideA = row.playerA === playerId;
    if ((sideA ? row.heroA : row.heroB) !== heroId) continue;
    const claimed = sideA ? row.claimedA : row.claimedB;
    const relevant = row.status === 'pending_merge' || row.status === 'active'
      || ((row.status === 'divorced' || row.status === 'cancelled') && !claimed);
    if (!relevant) continue;
    marriage = {
      id: row.id,
      status: row.status,
      partnerName: safeName(sideA ? row.nameB : row.nameA),
      partnerId: sideA ? row.playerB : row.playerA,
      since: row.createdAt,
      version: row.version ?? 0,
      pool: row.status === 'active' ? parsePool(row.pool) : null,
      settlement: row.status === 'divorced'
        ? parsePool(sideA ? row.settlementA : row.settlementB) : null,
      reason: row.reason ?? '',
      lastSyncId: (sideA ? row.lastSyncA : row.lastSyncB) ?? '',
    };
    break;
  }
  const proposals = (await recordsOf('vale-marriage-proposal/'))
    .filter((p) => p.status === 'pending'
      && (p.fromPlayer === playerId || p.toPlayer === playerId))
    .sort(byCreatedDesc);
  const shape = (p) => (p ? {
    id: p.id, fromName: safeName(p.fromName), fromId: p.fromPlayer,
    toId: p.toPlayer, expiresAt: p.expiresAt,
  } : null);
  return {
    ok: true,
    error: null,
    marriage,
    incomingProposal: shape(proposals.find((p) => p.toPlayer === playerId)),
    outgoingProposal: shape(proposals.find(
      (p) => p.fromPlayer === playerId && p.fromHero === heroId)),
  };
}
const marriageFail = (error) => ({
  ok: false, error, marriage: null, incomingProposal: null, outgoingProposal: null,
});

async function expireFriendRequests() {
  const now = Date.now();
  const writes = [];
  for (const r of await recordsOf('vale-friend-request/')) {
    if (r.status === 'pending' && r.expiresAt < now) {
      r.status = 'expired'; r.updatedAt = now;
      writes.push([friendRequestPath(r.id), r]);
    }
  }
  if (writes.length) await writeMany(writes);
}
async function friendshipsOf(playerId, heroId) {
  return (await recordsOf('vale-friendship/'))
    .filter((r) => (r.playerA === playerId && r.heroA === heroId)
      || (r.playerB === playerId && r.heroB === heroId))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
async function friendStateFor(playerId, heroId) {
  await expireFriendRequests();
  const now = Date.now();
  const presenceById = new Map(
    (await freshPlayers(now)).map((p) => [p.id, p]),
  );
  const friends = (await friendshipsOf(playerId, heroId)).map((r) => {
    const sideA = r.playerA === playerId;
    const otherId = sideA ? r.playerB : r.playerA;
    const presence = presenceById.get(otherId);
    return {
      id: r.id,
      playerId: otherId,
      /* online: nome/nível/área de agora; offline: o nome de
         quando a amizade foi aceita */
      name: safeName(presence?.name ?? (sideA ? r.nameB : r.nameA)),
      online: !!presence,
      level: presence?.level ?? null,
      area: presence?.area ?? null,
      vocation: presence ? cleanVocation(presence.vocation) : null,
      spouseName: safeSpouseName(presence?.spouseName ?? ''),
    };
  }).sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  const requests = (await recordsOf('vale-friend-request/'))
    .filter((r) => r.status === 'pending'
      && (r.fromPlayer === playerId || r.toPlayer === playerId))
    .sort(byCreatedDesc);
  const shape = (r) => ({
    id: r.id, fromName: safeName(r.fromName), fromId: r.fromPlayer,
    toName: safeName(r.toName ?? ''), toId: r.toPlayer, expiresAt: r.expiresAt,
  });
  return {
    ok: true,
    error: null,
    friends,
    incoming: requests.filter((r) => r.toPlayer === playerId).map(shape),
    outgoing: requests
      .filter((r) => r.fromPlayer === playerId && r.fromHero === heroId).map(shape),
  };
}
const friendFail = (error) => ({
  ok: false, error, friends: [], incoming: [], outgoing: [],
});

function socialIdentity(body) {
  const token = clean(body.token, 80);
  const heroId = clean(body.heroId, 80);
  if (token.length < 16 || heroId.length < 4) return null;
  const slot = Math.min(2, Math.max(0, Math.floor(Number(body.slot) || 0)));
  return { playerId: playerIdOf(token, slot), heroId };
}
const cleanId = (v) => clean(v, 60).replace(/[^a-zA-Z0-9_-]/g, '');

async function marriageHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'body' });
  const idn = socialIdentity(body);
  if (!idn) return res.status(200).json(marriageFail('Identidade inválida neste aparelho.'));
  const { playerId, heroId } = idn;
  const action = clean(body.action, 30) || 'state';
  const now = Date.now();
  try {
    if (action === 'propose') {
      const toPlayerId = cleanId(body.toPlayerId);
      if (!toPlayerId) return res.status(200).json(marriageFail('Essa pessoa não está online agora. Pede quando ela estiver no jogo.'));
      if (toPlayerId === playerId) {
        return res.status(200).json(marriageFail('Não dá para pedir você mesmo em casamento, cara.'));
      }
      await expireMarriageRows();
      if (await currentMarriageOf(playerId)) {
        return res.status(200).json(marriageFail('Você já é casado. Para casar de novo, primeiro se divorcia em Herói > Status.'));
      }
      if (await currentMarriageOf(toPlayerId)) {
        return res.status(200).json(marriageFail('Essa pessoa já é casada.'));
      }
      const presence = await readJson(presencePath(toPlayerId));
      if (!presence || now - (presence.at ?? 0) > TARGET_ONLINE_MS) {
        return res.status(200).json(marriageFail('Essa pessoa não está online agora. Pede quando ela estiver no jogo.'));
      }
      /* casado com NPC não está nos casamentos, mas a presença
         avisa o nome do cônjuge */
      if (presence.spouseName) {
        return res.status(200).json(marriageFail(`Essa pessoa já é casada com ${safeName(presence.spouseName)}.`));
      }
      const pending = (await recordsOf('vale-marriage-proposal/')).some(
        (p) => p.status === 'pending'
          && (p.fromPlayer === playerId || p.toPlayer === playerId));
      if (pending) {
        return res.status(200).json(marriageFail('Já tem um pedido de casamento esperando resposta.'));
      }
      const proposal = {
        id: newId('p'), fromPlayer: playerId, toPlayer: toPlayerId,
        fromHero: heroId, fromName: safeName(body.name),
        status: 'pending', marriageId: null,
        createdAt: now, expiresAt: now + PROPOSAL_TTL_MS, updatedAt: now,
      };
      await writeJson(proposalPath(proposal.id), proposal);
      return res.status(200).json(await marriageStateFor(playerId, heroId));
    }

    if (action === 'respond') {
      await expireMarriageRows();
      const proposal = await readJson(proposalPath(cleanId(body.proposalId)));
      if (!proposal || proposal.toPlayer !== playerId || proposal.status !== 'pending') {
        return res.status(200).json(marriageFail('Esse pedido não está mais esperando resposta.'));
      }
      if (body.accept !== true) {
        proposal.status = 'declined'; proposal.updatedAt = now;
        await writeJson(proposalPath(proposal.id), proposal);
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      if (await currentMarriageOf(playerId)) {
        return res.status(200).json(marriageFail('Você já é casado. Para casar de novo, primeiro se divorcia em Herói > Status.'));
      }
      if (await currentMarriageOf(proposal.fromPlayer)) {
        return res.status(200).json(marriageFail('Quem te pediu já casou com outra pessoa.'));
      }
      const marriage = {
        id: newId('m'),
        playerA: proposal.fromPlayer, playerB: playerId,
        heroA: proposal.fromHero, heroB: heroId,
        nameA: proposal.fromName, nameB: safeName(body.name),
        status: 'pending_merge', pool: null, version: 0,
        mergeA: null, mergeB: null,
        lastSyncA: '', lastSyncB: '', lastSyncBaseA: -1, lastSyncBaseB: -1,
        settlementA: null, settlementB: null, claimedA: 0, claimedB: 0,
        reason: '', createdAt: now, updatedAt: now,
      };
      proposal.status = 'accepted';
      proposal.marriageId = marriage.id;
      proposal.updatedAt = now;
      await writeMany([
        [marriagePath(marriage.id), marriage],
        [proposalPath(proposal.id), proposal],
      ]);
      return res.status(200).json(await marriageStateFor(playerId, heroId));
    }

    if (action === 'cancel') {
      const proposal = await readJson(proposalPath(cleanId(body.proposalId)));
      if (proposal && proposal.fromPlayer === playerId && proposal.status === 'pending') {
        proposal.status = 'cancelled'; proposal.updatedAt = now;
        await writeJson(proposalPath(proposal.id), proposal);
      }
      return res.status(200).json(await marriageStateFor(playerId, heroId));
    }

    if (action === 'submit_pool' || action === 'sync_pool'
      || action === 'divorce' || action === 'claim') {
      if (action === 'submit_pool') await expireMarriageRows();
      const row = await readJson(marriagePath(cleanId(body.marriageId)));
      const sideA = row?.playerA === playerId;
      const mine = row && (sideA || row.playerB === playerId)
        && (sideA ? row.heroA : row.heroB) === heroId;
      if (action === 'claim') {
        if (mine) {
          if (sideA) row.claimedA = 1; else row.claimedB = 1;
          row.updatedAt = now;
          await writeJson(marriagePath(row.id), row);
        }
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      if (!mine) {
        return res.status(200).json(marriageFail('Casamento não encontrado para este personagem.'));
      }
      if (action === 'submit_pool') {
        if (row.status !== 'pending_merge') {
          return res.status(200).json(await marriageStateFor(playerId, heroId));
        }
        const myPool = cleanPool(body.pool);
        const other = parsePool(sideA ? row.mergeB : row.mergeA);
        if (!other) {
          if (sideA) row.mergeA = myPool; else row.mergeB = myPool;
          row.updatedAt = now;
          await writeJson(marriagePath(row.id), row);
          return res.status(200).json(await marriageStateFor(playerId, heroId));
        }
        /* casamento compartilha SÓ o gold: saldo unico somando
           o dos dois; bags e itens continuam separados */
        row.status = 'active';
        row.pool = { ...emptyPool(), gold: myPool.gold + other.gold };
        row.version = 1;
        row.mergeA = null; row.mergeB = null;
        row.updatedAt = now;
        await writeJson(marriagePath(row.id), row);
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      if (action === 'sync_pool') {
        if (row.status !== 'active') {
          return res.status(200).json(await marriageStateFor(playerId, heroId));
        }
        /* só o gold é compartilhado: o saldo do servidor recebe
           apenas a diferença deste aparelho. Reenvio da mesma
           sincronização (resposta perdida) ou tentativa velha já
           substituída não aplica a diferença de novo — era isso
           que fazia o gold parecer infinito ao matar mob casado */
        const syncId = clean(body.syncId, 80);
        const lastSyncId = (sideA ? row.lastSyncA : row.lastSyncB) ?? '';
        const lastSyncBase = (sideA ? row.lastSyncBaseA : row.lastSyncBaseB) ?? -1;
        const baseVersion = Math.max(0, Math.floor(Number(body.baseVersion) || 0));
        if (syncId && (syncId === lastSyncId || baseVersion < lastSyncBase)) {
          return res.status(200).json(await marriageStateFor(playerId, heroId));
        }
        const current = parsePool(row.pool) ?? emptyPool();
        const localGold = cleanPool(body.pool).gold;
        const baseGold = cleanPool(body.basePool).gold;
        const nextGold = baseVersion >= (row.version ?? 0)
          ? localGold
          : Math.max(0, current.gold + (localGold - baseGold));
        if (nextGold !== current.gold || syncId) {
          row.pool = { ...emptyPool(), gold: nextGold };
          if (nextGold !== current.gold) row.version = (row.version ?? 0) + 1;
          if (syncId) {
            if (sideA) { row.lastSyncA = syncId; row.lastSyncBaseA = baseVersion; }
            else { row.lastSyncB = syncId; row.lastSyncBaseB = baseVersion; }
          }
          row.updatedAt = now;
          await writeJson(marriagePath(row.id), row);
        }
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      /* divorce */
      if (row.status === 'pending_merge') {
        /* ainda não juntou o gold: só cancela */
        row.status = 'cancelled'; row.reason = 'cancelado';
        row.updatedAt = now;
        await writeJson(marriagePath(row.id), row);
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      if (row.status !== 'active') {
        return res.status(200).json(await marriageStateFor(playerId, heroId));
      }
      const pool = parsePool(row.pool) ?? emptyPool();
      const theirsGold = Math.ceil(pool.gold / 2);
      const myShare = { ...emptyPool(), gold: pool.gold - theirsGold };
      const theirShare = { ...emptyPool(), gold: theirsGold };
      row.status = 'divorced';
      row.version = (row.version ?? 0) + 1;
      row.settlementA = sideA ? myShare : theirShare;
      row.settlementB = sideA ? theirShare : myShare;
      row.claimedA = 0; row.claimedB = 0;
      row.updatedAt = now;
      await writeJson(marriagePath(row.id), row);
      return res.status(200).json(await marriageStateFor(playerId, heroId));
    }

    return res.status(200).json(await marriageStateFor(playerId, heroId));
  } catch (err) {
    return res.status(500).json({ error: 'server' });
  }
}

async function friendHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'body' });
  const idn = socialIdentity(body);
  if (!idn) return res.status(200).json(friendFail('Identidade inválida neste aparelho.'));
  const { playerId, heroId } = idn;
  const action = clean(body.action, 30) || 'state';
  const now = Date.now();
  try {
    if (action === 'send') {
      const toPlayerId = cleanId(body.toPlayerId);
      if (toPlayerId === playerId) {
        return res.status(200).json(friendFail('Você já é seu próprio amigo, cara.'));
      }
      await expireFriendRequests();
      const presence = toPlayerId ? await readJson(presencePath(toPlayerId)) : null;
      if (!presence || now - (presence.at ?? 0) > TARGET_ONLINE_MS) {
        return res.status(200).json(friendFail('Essa pessoa não está online agora. Pede quando ela estiver no jogo.'));
      }
      const mine = await friendshipsOf(playerId, heroId);
      if (mine.some((r) => r.playerA === toPlayerId || r.playerB === toPlayerId)) {
        return res.status(200).json(friendFail(`Você e ${safeName(presence.name)} já são amigos.`));
      }
      const pending = (await recordsOf('vale-friend-request/')).filter(
        (r) => r.status === 'pending'
          && ((r.fromPlayer === playerId && r.toPlayer === toPlayerId)
            || (r.fromPlayer === toPlayerId && r.toPlayer === playerId)));
      if (pending.some((r) => r.fromPlayer === playerId)) {
        return res.status(200).json(friendFail(`Pedido de amizade para ${safeName(presence.name)} já foi enviado, esperando resposta.`));
      }
      if (pending.length > 0) {
        return res.status(200).json(friendFail(`${safeName(presence.name)} já te mandou um pedido de amizade. Aceita ele!`));
      }
      const request = {
        id: newId('f'), fromPlayer: playerId, toPlayer: toPlayerId,
        fromHero: heroId, fromName: safeName(body.name),
        toName: safeName(presence.name), status: 'pending',
        createdAt: now, expiresAt: now + FRIEND_REQUEST_TTL_MS, updatedAt: now,
      };
      await writeJson(friendRequestPath(request.id), request);
      return res.status(200).json(await friendStateFor(playerId, heroId));
    }

    if (action === 'respond') {
      await expireFriendRequests();
      const request = await readJson(friendRequestPath(cleanId(body.requestId)));
      if (!request || request.toPlayer !== playerId || request.status !== 'pending') {
        return res.status(200).json(friendFail('Esse pedido de amizade não está mais esperando resposta.'));
      }
      if (body.accept !== true) {
        request.status = 'declined'; request.updatedAt = now;
        await writeJson(friendRequestPath(request.id), request);
        return res.status(200).json(await friendStateFor(playerId, heroId));
      }
      const mine = await friendshipsOf(playerId, heroId);
      const already = mine.some(
        (r) => r.playerA === request.fromPlayer || r.playerB === request.fromPlayer);
      const writes = [];
      if (!already) {
        const friendship = {
          id: newId('a'),
          playerA: request.fromPlayer, playerB: playerId,
          heroA: request.fromHero, heroB: heroId,
          nameA: request.fromName, nameB: safeName(body.name),
          createdAt: now, updatedAt: now,
        };
        writes.push([friendshipPath(friendship.id), friendship]);
      }
      request.status = 'accepted'; request.updatedAt = now;
      writes.push([friendRequestPath(request.id), request]);
      /* pedido cruzado esperando entre os dois some junto */
      for (const r of await recordsOf('vale-friend-request/')) {
        if (r.status === 'pending' && r.fromPlayer === playerId
          && r.toPlayer === request.fromPlayer) {
          r.status = 'cancelled'; r.updatedAt = now;
          writes.push([friendRequestPath(r.id), r]);
        }
      }
      await writeMany(writes);
      return res.status(200).json(await friendStateFor(playerId, heroId));
    }

    if (action === 'cancel') {
      const request = await readJson(friendRequestPath(cleanId(body.requestId)));
      if (request && request.fromPlayer === playerId && request.status === 'pending') {
        request.status = 'cancelled'; request.updatedAt = now;
        await writeJson(friendRequestPath(request.id), request);
      }
      return res.status(200).json(await friendStateFor(playerId, heroId));
    }

    if (action === 'remove') {
      const row = await readJson(friendshipPath(cleanId(body.friendshipId)));
      const sideA = row?.playerA === playerId;
      if (row && (sideA || row.playerB === playerId)
        && (sideA ? row.heroA : row.heroB) === heroId) {
        await remove(friendshipPath(row.id));
      }
      return res.status(200).json(await friendStateFor(playerId, heroId));
    }

    return res.status(200).json(await friendStateFor(playerId, heroId));
  } catch (err) {
    return res.status(500).json({ error: 'server' });
  }
}

export default async function handler(req, res) {
  sweep(Date.now());
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  body = body && typeof body === 'object' ? body : {};
  const url = String(req.url ?? '');
  /* canal manda: 'state'/'respond'/'cancel' existem em party,
     casamento e amizade. Cliente antigo sem canal: /api/party e
     ações de party vão para party, o resto é presença/chat. */
  if (body.channel === 'marriage') return marriageHandler(req, res);
  if (body.channel === 'friend') return friendHandler(req, res);
  if (body.channel === 'party' || url.includes('/api/party')) {
    return partyHandler(req, res);
  }
  return presenceHandler(req, res);
}
