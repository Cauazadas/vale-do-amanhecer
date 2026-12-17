import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, lt, or } from "drizzle-orm";
import * as schema from "./schema";
import {
cleanPool, emptyPool, type SharedPool,
} from "./marriage-pool";
/* nome é só letra (pedido de Cauã): sem vulgar, sem número
   e sem caractere especial — conta nova fora da regra é
   recusada e nome antigo fora da regra aparece como "Herói"
   para os outros no online */
import { mensagemNome, nomeSeguro, problemaNome } from "./nomes";

const changeRequestShape = z.object({
  id: z.number(),
  text: z.string(),
  status: z.enum(["pendente", "concluido"]),
  areaId: z.string(),
  areaName: z.string(),
  posX: z.number(),
  posY: z.number(),
  questStage: z.number(),
  objective: z.string(),
  heroName: z.string(),
  heroLevel: z.number(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});

type ChangeRequestRow = typeof schema.changeRequests.$inferSelect;

function toChangeRequest(row: ChangeRequestRow): z.infer<typeof changeRequestShape> {
  return {
    id: row.id,
    text: row.text,
    status: row.status,
    areaId: row.areaId,
    areaName: row.areaName,
    posX: row.posX,
    posY: row.posY,
    questStage: row.questStage,
    objective: row.objective,
    heroName: row.heroName,
    heroLevel: row.heroLevel,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

/* ---------- conta do jogador (login e senha, fase teste) ----------
   Senha nunca em texto puro: PBKDF2-HMAC-SHA256 com salt aleatório
   por conta. Sessão é token aleatório de 32 bytes; no banco fica
   só o SHA-256 dele, com validade de 30 dias. Erro de login é
   genérico (não revela se o usuário existe) e tentativas erradas
   seguidas travam a conta por alguns minutos. */
const PBKDF2_ITERATIONS = 600_000;
const SESSION_DAYS = 30;

const accountShape = z.object({
  ok: z.boolean(),
  token: z.string().nullable(),
  username: z.string().nullable(),
  data: z.string().nullable(),
  savedAt: z.number().nullable(),
  conflict: z.boolean(),
  error: z.string().nullable(),
});
type AccountResult = z.infer<typeof accountShape>;
const accountFail = (error: string): AccountResult => ({
  ok: false, token: null, username: null, data: null, savedAt: null,
  conflict: false, error,
});

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function randomHex(byteCount: number): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(byteCount)));
}
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}
async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS },
    key, 256,
  );
  return bytesToHex(new Uint8Array(bits));
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function createSession(ctx: Ctx, accountId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = randomHex(32);
  await db.insert(schema.accountSessions).values({
    accountId,
    tokenHash: await sha256Hex(token),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  });
  return token;
}

async function accountFromToken(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  if (!token || token.length > 200) return null;
  const tokenHash = await sha256Hex(token);
  const rows = await db
    .select()
    .from(schema.accountSessions)
    .where(eq(schema.accountSessions.tokenHash, tokenHash))
    .limit(1);
  const session = rows[0];
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.delete(schema.accountSessions).where(eq(schema.accountSessions.id, session.id));
    return null;
  }
  const accounts = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.id, session.accountId))
    .limit(1);
  return accounts[0] ?? null;
}

async function accountSaveResult(
  ctx: Ctx, account: typeof schema.accounts.$inferSelect, token: string | null,
): Promise<AccountResult> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.accountSaves)
    .where(eq(schema.accountSaves.accountId, account.id))
    .limit(1);
  const save = rows[0];
  return {
    ok: true, token, username: account.username,
    data: save?.data ?? null, savedAt: save?.savedAt ?? null,
    conflict: false, error: null,
  };
}


/* ---------- online da versão teste: presença e chat ----------
   O online (ver os outros andando, lista Online e chat entre
   jogadores reais) só existia no link público; a versão teste
   nunca teve presença nenhuma, por isso "não pegava" aqui.
   Agora o heartbeat mora nestas ações: cada aparelho tem um
   token secreto próprio e o servidor guarda só o hash dele com
   o slot como player_id, igual ao site. Quem para de mandar
   heartbeat some da lista em segundos. */
const PRESENCE_TTL_MS = 12_000;
const CHAT_KEEP_MS = 1000 * 60 * 60 * 6;

const onlinePlayerShape = z.object({
  id: z.string(),
  name: z.string(),
  level: z.number(),
  area: z.string(),
  x: z.number(),
  y: z.number(),
  dir: z.string(),
  moving: z.boolean(),
  run: z.number(),
  gender: z.string(),
  hair: z.string(),
  outfit: z.string(),
  vocation: z.string(),
  style: z.string(),
  equipped: z.record(z.string(), z.string().nullable()),
  mounted: z.boolean(),
  mountKind: z.string(),
  attacking: z.boolean(),
  hp: z.number(),
  maxHp: z.number(),
  bagSlots: z.number(),
  spouseName: z.string(),
  companionKind: z.string(),
  petX: z.number(),
  petY: z.number(),
  petDir: z.string(),
  petMoving: z.boolean(),
  petAttacking: z.boolean(),
  at: z.number(),
});

const onlineMessageShape = z.object({
  id: z.string(),
  playerId: z.string(),
  name: z.string(),
  level: z.number(),
  area: z.string(),
  text: z.string(),
  at: z.number(),
});

async function onlinePlayerId(token: string, slot: number): Promise<string> {
  return (await sha256Hex(`${token}:${slot}`)).slice(0, 20);
}

function cleanOnlineText(v: string, max: number): string {
  return v.replace(/[<>\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}

/* nome que os outros veem no online: limpo e, se estiver
   fora da regra (vulgar, número ou caractere especial de
   personagem antigo), vira "Herói" sem apagar o save */
function cleanOnlineName(v: string): string {
  return nomeSeguro(cleanOnlineText(v, 24));
}

/* Só Mago e Guerreiro no Vale: presença de versão antiga com
   vocação removida entra convertida (Arqueiro -> Guerreiro,
   Sacerdote -> Mago), na escrita e na leitura, e item removido
   equipado não aparece para os outros jogadores. */
const cleanVocation = (v: string): string =>
  v === "mago" || v === "sacerdote" ? "mago" : "guerreiro";
const REMOVED_EQUIP_BASE_IDS = new Set(["arco-floresta", "arco-longo", "cajado-sagrado"]);
const cleanEquipped = (
  equipped: Record<string, string | null>,
): Record<string, string | null> =>
  Object.fromEntries(
    Object.entries(equipped).map(([slot, id]) => [
      slot,
      id && REMOVED_EQUIP_BASE_IDS.has(id.split("@")[0] ?? "") ? null : id,
    ]),
  );

/* ---------- casamento entre jogadores online (teste) ----------
   Pedido e aceite pelo Chat Global; casando, SÓ o gold dos
   dois vira um saldo único sincronizado no servidor (soma o
   dos dois ao casar). Inventário (bags, itens, equipamentos)
   continua separado, de cada um, por enquanto. Enquanto
   casados, cada ganho/gasto de gold sincroniza o saldo com
   versão e o outro adota; mudança dos dois ao mesmo tempo
   junta pela diferença, sem duplicar nem perder — reenvio da
   mesma sincronização não soma de novo. Divórcio divide só
   o gold meio a meio e guarda a parte de quem estiver
   offline até ela abrir o jogo. */
const PROPOSAL_TTL_MS = 2 * 60 * 1000;
const MERGE_TTL_MS = 3 * 60 * 1000;

/* preço de loja de cada equipamento, só para o divórcio
   repartir os itens equilibrando o valor dos dois lados
   (mesma tabela do cliente; item sem preço vale 0) */
const EQUIP_PRICES: Record<string, number> = {
  "espada-amanhecer": 0, "cajado-cristal": 0, "espada-ferro": 80,
  "cajado-arcano": 160, "espada-gelo": 220, "clava": 60,
  "elmo-couro": 0, "elmo-ferro": 70, "elmo-cristal": 180,
  "armadura-leve": 0, "armadura-malha": 110, "armadura-cristal": 260,
  "escudo-carvalho": 0, "escudo-ferro": 90, "escudo-gelo": 200,
  "botas-viagem": 0, "botas-reforcadas": 60, "botas-vento": 140,
  "amuleto-madeira": 0, "anel-forca": 130, "anel-gelo": 240,
  "anel-roxo": 50, "escudo-explorador": 150, "colar-explorador": 170,
  "elmo-explorador": 190, "armadura-explorador": 260,
  /* as 18 espadas novas de Leo (drop difícil; Lendárias e
     Divinas só do Guardião do Calabouço) */
  "espada-nova-ferro": 90, "espada-nova-curva": 110, "espada-nova-fendida": 130,
  "espada-nova-vigia": 220, "espada-nova-serrilhada": 260, "espada-nova-florestal": 300,
  "espada-nova-mar": 520, "espada-nova-azurita": 600, "espada-nova-guardiao": 720,
  "espada-nova-sombria": 1200, "espada-nova-eterea": 1400, "espada-nova-caos": 1700,
  "espada-nova-solar": 3200, "espada-nova-imperial": 3800, "espada-nova-leao": 4500,
  "espada-nova-celestial": 7000, "espada-nova-primordial": 8500,
  "espada-nova-deus-guerra": 10000,
};
/* Versões de raridade dropadas de monstros chegam como
   "base@raridade" (ex.: "cajado-arcano@mitica"), só para as
   bases de arma/armadura do pool genérico e com o mesmo
   multiplicador de valor do cliente. Item exclusivo
   (Espada de Gelo, clava, anel roxo, Explorador) não tem
   variante: id com "@" dele é desconhecido e sai do pool. */
const RARITY_PRICE_MULTIPLIERS: Record<string, number> = {
  incomum: 1.8, rara: 3.2, epica: 6, lendaria: 11, divina: 15, mitica: 20,
};
const RARITY_DROP_BASE_IDS = new Set([
  "espada-ferro", "cajado-arcano",
  "elmo-ferro", "elmo-cristal", "armadura-malha", "armadura-cristal",
  "escudo-ferro", "escudo-gelo", "botas-reforcadas", "botas-vento",
  "amuleto-madeira", "anel-forca", "anel-gelo",
]);
const parseEquipId = (id: string): { baseId: string; multiplier: number } | null => {
  const [baseId, rarityId, extra] = id.split("@");
  if (!baseId || extra !== undefined || !(baseId in EQUIP_PRICES)) return null;
  if (rarityId === undefined) return { baseId, multiplier: 1 };
  const multiplier = RARITY_PRICE_MULTIPLIERS[rarityId];
  if (!multiplier || !RARITY_DROP_BASE_IDS.has(baseId)) return null;
  return { baseId, multiplier };
};
const isKnownEquip = (id: string): boolean => parseEquipId(id) !== null;

const poolShape = z.object({
  gold: z.number(), potions: z.number(), manaPotions: z.number(),
  herbs: z.number(), crystals: z.number(), paiPelts: z.number(),
  handEquip: z.array(z.string()), backpackEquip: z.array(z.string()),
  potionBag: z.enum(["mao", "mochila"]), manaPotionBag: z.enum(["mao", "mochila"]),
  herbBag: z.enum(["mao", "mochila"]), crystalBag: z.enum(["mao", "mochila"]),
  peltBag: z.enum(["mao", "mochila"]),
});
const poolRequestShape = z.object({
  gold: z.number().int().min(0).max(10_000_000),
  potions: z.number().int().min(0).max(100_000),
  manaPotions: z.number().int().min(0).max(100_000),
  herbs: z.number().int().min(0).max(100_000),
  crystals: z.number().int().min(0).max(100_000),
  paiPelts: z.number().int().min(0).max(100_000),
  handEquip: z.array(z.string().max(60)).max(60),
  backpackEquip: z.array(z.string().max(60)).max(60),
  potionBag: z.enum(["mao", "mochila"]), manaPotionBag: z.enum(["mao", "mochila"]),
  herbBag: z.enum(["mao", "mochila"]), crystalBag: z.enum(["mao", "mochila"]),
  peltBag: z.enum(["mao", "mochila"]),
});

const marriageShape = z.object({
  id: z.string(),
  status: z.enum(["pending_merge", "active", "divorced", "cancelled"]),
  partnerName: z.string(),
  partnerId: z.string(),
  since: z.number(),
  version: z.number(),
  /* id da última sincronização de gold aplicada deste lado:
     o cliente usa para saber se o ganho dele já entrou no
     saldo e não somar de novo */
  lastSyncId: z.string(),
  pool: poolShape.nullable(),
  settlement: poolShape.nullable(),
  reason: z.string(),
});
const proposalShape = z.object({
  id: z.string(), fromName: z.string(), fromId: z.string(),
  toId: z.string(), expiresAt: z.number(),
});
const marriageStateShape = z.object({
  ok: z.boolean(),
  error: z.string().nullable(),
  marriage: marriageShape.nullable(),
  incomingProposal: proposalShape.nullable(),
  outgoingProposal: proposalShape.nullable(),
});
type MarriageState = z.infer<typeof marriageStateShape>;
const marriageFail = (error: string): MarriageState => ({
  ok: false, error, marriage: null, incomingProposal: null, outgoingProposal: null,
});

type MarriageRow = typeof schema.marriages.$inferSelect;

function parsePool(text: string | null): SharedPool | null {
  if (!text) return null;
  try {
    return cleanPool(JSON.parse(text) as unknown, isKnownEquip);
  } catch {
    return null;
  }
}

async function expireMarriageRows(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  const now = Date.now();
  await db
    .update(schema.marriageProposals)
    .set({ status: "expired" })
    .where(and(
      eq(schema.marriageProposals.status, "pending"),
      lt(schema.marriageProposals.expiresAt, now),
    ));
  /* casamento que ficou esperando o inventário do outro por
     tempo demais cancela sem mexer no inventário de ninguém:
     o pool ainda não tinha sido somado */
  await db
    .update(schema.marriages)
    .set({ status: "cancelled", reason: "tempo", updatedAt: now })
    .where(and(
      eq(schema.marriages.status, "pending_merge"),
      lt(schema.marriages.createdAt, now - MERGE_TTL_MS),
    ));
}

/** Casamento vigente (esperando juntar ou ativo) de um jogador,
    qualquer personagem do slot — quem já é casado não casa de novo. */
async function currentMarriageOf(
  ctx: Ctx, playerId: string,
): Promise<MarriageRow | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.marriages)
    .where(or(
      eq(schema.marriages.playerA, playerId),
      eq(schema.marriages.playerB, playerId),
    ))
    .orderBy(desc(schema.marriages.createdAt))
    .limit(10);
  return rows.find(
    (r) => r.status === "pending_merge" || r.status === "active",
  ) ?? null;
}

async function marriageStateFor(
  ctx: Ctx, playerId: string, heroId: string,
): Promise<MarriageState> {
  const db = ctx.db<typeof schema>();
  await expireMarriageRows(ctx);
  const rows = await db
    .select()
    .from(schema.marriages)
    .where(or(
      eq(schema.marriages.playerA, playerId),
      eq(schema.marriages.playerB, playerId),
    ))
    .orderBy(desc(schema.marriages.createdAt))
    .limit(10);
  let marriage: z.infer<typeof marriageShape> | null = null;
  for (const row of rows) {
    const sideA = row.playerA === playerId;
    const myHero = sideA ? row.heroA : row.heroB;
    if (myHero !== heroId) continue;
    const claimed = sideA ? row.claimedA : row.claimedB;
    const settlement = parsePool(sideA ? row.settlementA : row.settlementB);
    const relevant = row.status === "pending_merge" || row.status === "active" ||
      ((row.status === "divorced" || row.status === "cancelled") && claimed === 0);
    if (!relevant) continue;
    marriage = {
      id: row.id,
      status: row.status,
      partnerName: nomeSeguro(sideA ? row.nameB : row.nameA),
      partnerId: sideA ? row.playerB : row.playerA,
      since: row.createdAt,
      version: row.version,
      lastSyncId: sideA ? row.lastSyncA : row.lastSyncB,
      pool: row.status === "active" ? parsePool(row.pool) : null,
      settlement: row.status === "divorced" ? settlement : null,
      reason: row.reason,
    };
    break;
  }
  const proposals = await db
    .select()
    .from(schema.marriageProposals)
    .where(and(
      eq(schema.marriageProposals.status, "pending"),
      or(
        eq(schema.marriageProposals.fromPlayer, playerId),
        eq(schema.marriageProposals.toPlayer, playerId),
      ),
    ))
    .orderBy(desc(schema.marriageProposals.createdAt))
    .limit(10);
  const incoming = proposals.find((p) => p.toPlayer === playerId);
  const outgoing = proposals.find(
    (p) => p.fromPlayer === playerId && p.fromHero === heroId,
  );
  return {
    ok: true,
    error: null,
    marriage,
    incomingProposal: incoming
      ? {
          id: incoming.id, fromName: nomeSeguro(incoming.fromName),
          fromId: incoming.fromPlayer, toId: incoming.toPlayer,
          expiresAt: incoming.expiresAt,
        }
      : null,
    outgoingProposal: outgoing
      ? {
          id: outgoing.id, fromName: nomeSeguro(outgoing.fromName),
          fromId: outgoing.fromPlayer, toId: outgoing.toPlayer,
          expiresAt: outgoing.expiresAt,
        }
      : null,
  };
}

const marriageIdentity = {
  token: z.string().min(16).max(128),
  slot: z.number().int().min(0).max(9),
  heroId: z.string().min(4).max(80),
};

/* ---------- amizade entre jogadores online (teste) ----------
   Tocar num jogador no mapa abre o menu (Adicionar amigo /
   Ver perfil / Casar). O pedido de amizade precisa de aceite
   da outra pessoa; aceitando, os dois personagens viram
   amigos e um aparece na lista de amigos do outro (Chat
   Global > Amigos), com online/nível/área da presença.
   Mesma identidade do casamento: hash do token do aparelho +
   slot, mais o heroId do personagem. */
const FRIEND_REQUEST_TTL_MS = 5 * 60 * 1000;

const friendShape = z.object({
  id: z.string(),
  playerId: z.string(),
  name: z.string(),
  online: z.boolean(),
  level: z.number().nullable(),
  area: z.string().nullable(),
  vocation: z.string().nullable(),
  spouseName: z.string(),
});
const friendRequestShape = z.object({
  id: z.string(), fromName: z.string(), fromId: z.string(),
  toName: z.string(), toId: z.string(), expiresAt: z.number(),
});
const friendStateShape = z.object({
  ok: z.boolean(),
  error: z.string().nullable(),
  friends: z.array(friendShape),
  incoming: z.array(friendRequestShape),
  outgoing: z.array(friendRequestShape),
});
type FriendState = z.infer<typeof friendStateShape>;
const friendFail = (error: string): FriendState => ({
  ok: false, error, friends: [], incoming: [], outgoing: [],
});

type FriendshipRow = typeof schema.friendships.$inferSelect;

async function expireFriendRequests(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db
    .update(schema.friendRequests)
    .set({ status: "expired" })
    .where(and(
      eq(schema.friendRequests.status, "pending"),
      lt(schema.friendRequests.expiresAt, Date.now()),
    ));
}

/** Amizades deste personagem (o lado dele precisa ser o
    heroId atual; o outro lado é quem aceitou/pediu). */
async function friendshipsOf(
  ctx: Ctx, playerId: string, heroId: string,
): Promise<FriendshipRow[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.friendships)
    .where(or(
      eq(schema.friendships.playerA, playerId),
      eq(schema.friendships.playerB, playerId),
    ))
    .orderBy(asc(schema.friendships.createdAt))
    .limit(100);
  return rows.filter((r) =>
    (r.playerA === playerId && r.heroA === heroId) ||
    (r.playerB === playerId && r.heroB === heroId));
}

async function friendStateFor(
  ctx: Ctx, playerId: string, heroId: string,
): Promise<FriendState> {
  const db = ctx.db<typeof schema>();
  await expireFriendRequests(ctx);
  const now = Date.now();
  const presenceRows = await db
    .select()
    .from(schema.onlinePresence)
    .where(gt(schema.onlinePresence.updatedAt, now - PRESENCE_TTL_MS))
    .limit(64);
  const presenceById = new Map(presenceRows.map((r) => [r.playerId, r]));
  const mine = await friendshipsOf(ctx, playerId, heroId);
  const friends = mine.map((r) => {
    const sideA = r.playerA === playerId;
    const otherId = sideA ? r.playerB : r.playerA;
    const presence = presenceById.get(otherId);
    return {
      id: r.id,
      playerId: otherId,
      /* online: nome/nível/área de agora; offline: o nome de
         quando a amizade foi aceita */
      name: nomeSeguro(presence?.name ?? (sideA ? r.nameB : r.nameA)),
      online: !!presence,
      level: presence?.level ?? null,
      area: presence?.area ?? null,
      vocation: presence ? cleanVocation(presence.vocation) : null,
      spouseName: nomeSeguro(presence?.spouseName ?? "", ""),
    };
  }).sort((a, b) =>
    Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  const requests = await db
    .select()
    .from(schema.friendRequests)
    .where(and(
      eq(schema.friendRequests.status, "pending"),
      or(
        eq(schema.friendRequests.fromPlayer, playerId),
        eq(schema.friendRequests.toPlayer, playerId),
      ),
    ))
    .orderBy(desc(schema.friendRequests.createdAt))
    .limit(20);
  const toShape = (r: typeof requests[number]) => ({
    id: r.id, fromName: nomeSeguro(r.fromName), fromId: r.fromPlayer,
    toName: nomeSeguro(r.toName), toId: r.toPlayer, expiresAt: r.expiresAt,
  });
  return {
    ok: true,
    error: null,
    friends,
    incoming: requests.filter((r) => r.toPlayer === playerId).map(toShape),
    outgoing: requests
      .filter((r) => r.fromPlayer === playerId && r.fromHero === heroId)
      .map(toShape),
  };
}

export const Actions = {
  getSave: defineAction({
    description: "Carrega os personagens salvos do jogo Vale do Amanhecer (slots de seleção), se existirem.",
    request: z.object({}),
    response: z.object({ data: z.string().nullable() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.gameSaves)
        .where(eq(schema.gameSaves.id, 1))
        .limit(1);
      return { data: rows[0]?.data ?? null };
    },
  }),

  saveGame: defineAction({
    description: "Salva automaticamente os personagens do Vale do Amanhecer (cada slot com posição, nível, missões e itens próprios).",
    request: z.object({ data: z.string().min(2).max(60000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.gameSaves)
        .values({ id: 1, data: args.data, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.gameSaves.id,
          set: { data: args.data, updatedAt: new Date() },
        });
      return { ok: true };
    },
  }),

  resetGame: defineAction({
    description: "Apaga o progresso salvo para começar um jogo novo do zero.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.gameSaves).where(eq(schema.gameSaves.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createChangeRequest: defineAction({
    description:
      "Registra um pedido de alteração que Cauã mandou de dentro do jogo pelo Chat Global, com o contexto de onde ele estava (área, posição, missão e nível), para o agente ler depois e editar o jogo de verdade.",
    request: z.object({
      text: z.string().trim().min(1).max(120),
      areaId: z.string().min(1).max(40),
      areaName: z.string().min(1).max(80),
      posX: z.number().int().min(0).max(10000),
      posY: z.number().int().min(0).max(10000),
      questStage: z.number().int().min(0).max(99),
      objective: z.string().min(1).max(300),
      heroName: z.string().min(1).max(60),
      heroLevel: z.number().int().min(1).max(999),
    }),
    response: z.object({ request: changeRequestShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .insert(schema.changeRequests)
        .values({
          text: args.text,
          status: "pendente",
          areaId: args.areaId,
          areaName: args.areaName,
          posX: args.posX,
          posY: args.posY,
          questStage: args.questStage,
          objective: args.objective,
          heroName: args.heroName,
          heroLevel: args.heroLevel,
          createdAt: new Date(),
        })
        .returning();
      const row = rows[0];
      if (!row) throw new Error("Não consegui salvar o pedido. Tenta de novo, cara.");
      ctx.invalidateQueries();
      return { request: toChangeRequest(row) };
    },
  }),

  listPendingChangeRequests: defineAction({
    description:
      "Lista os pedidos de alteração pendentes que Cauã mandou de dentro do jogo (texto exato, data/hora, área, posição aproximada do herói, missão atual e nível), do mais antigo ao mais novo, para o agente editar o jogo a partir deles.",
    request: z.object({}),
    response: z.object({ requests: z.array(changeRequestShape) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.changeRequests)
        .where(eq(schema.changeRequests.status, "pendente"))
        .orderBy(asc(schema.changeRequests.createdAt), asc(schema.changeRequests.id));
      return { requests: rows.map(toChangeRequest) };
    },
  }),

  listChangeRequests: defineAction({
    description:
      "Lista todos os pedidos de alteração mandados de dentro do jogo, pendentes e concluídos, do mais novo ao mais antigo, para a aba Pedidos do Chat Global.",
    request: z.object({}),
    response: z.object({ requests: z.array(changeRequestShape) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.changeRequests)
        .orderBy(desc(schema.changeRequests.createdAt), desc(schema.changeRequests.id))
        .limit(100);
      return { requests: rows.map(toChangeRequest) };
    },
  }),

  completeChangeRequest: defineAction({
    description:
      "Marca um pedido de alteração do jogo como concluído, depois que o agente editou o jogo de verdade a partir dele.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean(), request: changeRequestShape.nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .update(schema.changeRequests)
        .set({ status: "concluido", completedAt: new Date() })
        .where(eq(schema.changeRequests.id, args.id))
        .returning();
      const row = rows[0];
      ctx.invalidateQueries();
      return { ok: !!row, request: row ? toChangeRequest(row) : null };
    },
  }),

  deleteChangeRequest: defineAction({
    description:
      "Apaga um pedido de alteração ainda pendente (que ainda não foi feito), a pedido de Cauã na aba Pedidos do Chat Global.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .delete(schema.changeRequests)
        .where(
          and(
            eq(schema.changeRequests.id, args.id),
            eq(schema.changeRequests.status, "pendente"),
          ),
        )
        .returning({ id: schema.changeRequests.id });
      ctx.invalidateQueries();
      return { ok: rows.length > 0 };
    },
  }),

  registerAccount: defineAction({
    description:
      "Cria a conta do jogador com usuário único e senha (hash forte com salt no servidor) e já guarda nela os personagens atuais deste aparelho, devolvendo a sessão para jogar logado.",
    request: z.object({
      username: z.string().max(40),
      password: z.string().max(128),
      data: z.string().max(60000).nullable().optional(),
      savedAt: z.number().int().min(0).optional(),
    }),
    response: accountShape,
    async handler(ctx, args): Promise<AccountResult> {
      const username = args.username.normalize("NFC").trim();
      const problema = problemaNome(username, { espaco: false });
      if (problema) {
        return accountFail(mensagemNome(problema, "usuario"));
      }
      if (!/^\p{L}{3,20}$/u.test(username)) {
        return accountFail("Usuário precisa ter de 3 a 20 letras, sem espaço.");
      }
      if (args.password.length < 8) {
        return accountFail("Senha precisa ter pelo menos 8 caracteres.");
      }
      const db = ctx.db<typeof schema>();
      const usernameKey = username.toLowerCase();
      const existing = await db
        .select({ id: schema.accounts.id })
        .from(schema.accounts)
        .where(eq(schema.accounts.usernameKey, usernameKey))
        .limit(1);
      if (existing[0]) {
        return accountFail("Esse usuário já existe. Tenta outro nome ou entra na conta.");
      }
      const salt = randomHex(16);
      const rows = await db
        .insert(schema.accounts)
        .values({
          username,
          usernameKey,
          passwordHash: await hashPassword(args.password, salt),
          passwordSalt: salt,
          createdAt: new Date(),
        })
        .returning();
      const account = rows[0];
      if (!account) return accountFail("Não consegui criar a conta. Tenta de novo.");
      if (args.data) {
        await db.insert(schema.accountSaves).values({
          accountId: account.id,
          data: args.data,
          savedAt: args.savedAt && args.savedAt > 0 ? args.savedAt : Date.now(),
          updatedAt: new Date(),
        });
      }
      const token = await createSession(ctx, account.id);
      return accountSaveResult(ctx, account, token);
    },
  }),

  loginAccount: defineAction({
    description:
      "Entra na conta do jogador com usuário e senha e baixa os personagens salvos nela (progresso, bags, atributos, trajes, minimapa e posição) para continuar em outro aparelho.",
    request: z.object({
      username: z.string().max(40),
      password: z.string().max(128),
    }),
    response: accountShape,
    async handler(ctx, args): Promise<AccountResult> {
      const db = ctx.db<typeof schema>();
      /* entrar continua aceitando usuário antigo com número
         ou símbolo: a regra de só letras é para conta nova */
      const usernameKey = args.username.normalize("NFC").trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.usernameKey, usernameKey))
        .limit(1);
      const account = rows[0];
      const generic = accountFail("Usuário ou senha incorretos. Confere e tenta de novo.");
      if (!account) {
        /* mesmo tempo de resposta de uma senha errada, sem revelar
           se o usuário existe */
        await hashPassword(args.password, "00".repeat(16));
        return generic;
      }
      if (account.lockedUntil && account.lockedUntil.getTime() > Date.now()) {
        return accountFail("Muitas tentativas erradas. Espera uns minutinhos e tenta de novo.");
      }
      const candidate = await hashPassword(args.password, account.passwordSalt);
      if (!safeEqual(candidate, account.passwordHash)) {
        const attempts = account.failedAttempts + 1;
        await db
          .update(schema.accounts)
          .set({
            failedAttempts: attempts >= 8 ? 0 : attempts,
            lockedUntil: attempts >= 8 ? new Date(Date.now() + 5 * 60 * 1000) : null,
          })
          .where(eq(schema.accounts.id, account.id));
        return generic;
      }
      await db
        .update(schema.accounts)
        .set({ failedAttempts: 0, lockedUntil: null })
        .where(eq(schema.accounts.id, account.id));
      const token = await createSession(ctx, account.id);
      return accountSaveResult(ctx, account, token);
    },
  }),

  logoutAccount: defineAction({
    description:
      "Sai da conta do jogador neste aparelho, encerrando a sessão no servidor sem apagar o save local nem o da conta.",
    request: z.object({ token: z.string().max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.accountSessions)
        .where(eq(schema.accountSessions.tokenHash, await sha256Hex(args.token)));
      return { ok: true };
    },
  }),

  getAccountSave: defineAction({
    description:
      "Confere a sessão da conta e devolve o usuário e os personagens salvos nela, para retomar logado ao abrir o jogo.",
    request: z.object({ token: z.string().max(200) }),
    response: accountShape,
    async handler(ctx, args): Promise<AccountResult> {
      const account = await accountFromToken(ctx, args.token);
      if (!account) return accountFail("Sessão expirada. Entra na conta de novo.");
      return accountSaveResult(ctx, account, null);
    },
  }),

  saveAccountGame: defineAction({
    description:
      "Salva automaticamente na conta os personagens de quem está jogando logado; se outro aparelho salvou mais novo, devolve esse save mais recente como conflito para o jogo adotar e avisar.",
    request: z.object({
      token: z.string().max(200),
      data: z.string().min(2).max(60000),
      savedAt: z.number().int().min(1),
    }),
    response: accountShape,
    async handler(ctx, args): Promise<AccountResult> {
      const account = await accountFromToken(ctx, args.token);
      if (!account) return accountFail("Sessão expirada. Entra na conta de novo.");
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.accountSaves)
        .where(eq(schema.accountSaves.accountId, account.id))
        .limit(1);
      const existing = rows[0];
      if (existing && existing.savedAt > args.savedAt) {
        return {
          ok: false, token: null, username: account.username,
          data: existing.data, savedAt: existing.savedAt,
          conflict: true,
          error: "Outro aparelho salvou mais novo na conta. Ficou o save mais recente.",
        };
      }
      await db
        .insert(schema.accountSaves)
        .values({
          accountId: account.id, data: args.data,
          savedAt: args.savedAt, updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.accountSaves.accountId,
          set: { data: args.data, savedAt: args.savedAt, updatedAt: new Date() },
        });
      return {
        ok: true, token: null, username: account.username,
        data: null, savedAt: args.savedAt, conflict: false, error: null,
      };
    },
  }),

  onlinePresence: defineAction({
    description:
      "Heartbeat do online: avisa onde o herói está (área, posição, traje) e devolve quem mais está online agora e as mensagens novas do chat global.",
    request: z.object({
      token: z.string().min(16).max(128),
      slot: z.number().int().min(0).max(9),
      name: z.string().max(40),
      level: z.number().int().min(1).max(999),
      area: z.string().min(1).max(40),
      x: z.number().min(-500).max(10000),
      y: z.number().min(-500).max(10000),
      dir: z.enum(["up", "down", "left", "right"]),
      moving: z.boolean(),
      run: z.number().min(0).max(10),
      gender: z.string().max(20),
      hair: z.string().max(40),
      outfit: z.string().max(40),
      vocation: z.string().max(20),
      style: z.string().max(20),
      equipped: z.record(z.string().max(20), z.string().max(60).nullable()),
      mounted: z.boolean(),
      mountKind: z.enum(["raposa", "leao"]).optional(),
      attacking: z.boolean(),
      hp: z.number().int().min(0).max(100000),
      maxHp: z.number().int().min(1).max(100000),
      bagSlots: z.number().int().min(0).max(60).optional(),
      spouseName: z.string().max(40).optional(),
      /* acompanhante escolhido (Herói > Mascote): versão antiga
         não manda e entra como Cauã jr sem posição (-1), que os
         outros simplesmente não desenham */
      companionKind: z.enum(["caua", "goblin", "slime", "raposinha", "lobinho", "gatinho", "dragaozinho", "nenhum"]).optional(),
      petX: z.number().min(-500).max(10000).optional(),
      petY: z.number().min(-500).max(10000).optional(),
      petDir: z.enum(["up", "down", "left", "right"]).optional(),
      petMoving: z.boolean().optional(),
      petAttacking: z.boolean().optional(),
      write: z.boolean(),
      chatSince: z.number().min(0),
    }),
    response: z.object({
      ok: z.boolean(),
      selfId: z.string(),
      now: z.number(),
      players: z.array(onlinePlayerShape),
      messages: z.array(onlineMessageShape),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const selfId = await onlinePlayerId(args.token, args.slot);
      if (args.write) {
        const row = {
          playerId: selfId,
          name: cleanOnlineName(args.name),
          level: args.level,
          area: args.area,
          x: Math.round(args.x),
          y: Math.round(args.y),
          dir: args.dir,
          moving: args.moving ? 1 : 0,
          run: args.run,
          gender: args.gender,
          hair: args.hair,
          outfit: args.outfit,
          vocation: cleanVocation(args.vocation),
          style: args.style,
          equipped: JSON.stringify(cleanEquipped(args.equipped)),
          mounted: args.mounted ? 1 : 0,
          mountKind: args.mountKind === "leao" ? "leao" : "raposa",
          attacking: args.attacking ? 1 : 0,
          hp: args.hp,
          maxHp: args.maxHp,
          bagSlots: args.bagSlots ?? 0,
          spouseName: nomeSeguro(cleanOnlineText(args.spouseName ?? "", 24), ""),
          companionKind: args.companionKind ?? "caua",
          petX: Math.round(args.petX ?? -1),
          petY: Math.round(args.petY ?? -1),
          petDir: args.petDir ?? "down",
          petMoving: args.petMoving ? 1 : 0,
          petAttacking: args.petAttacking ? 1 : 0,
          updatedAt: now,
        };
        await db
          .insert(schema.onlinePresence)
          .values(row)
          .onConflictDoUpdate({
            target: schema.onlinePresence.playerId,
            set: row,
          });
      }
      /* quem fechou o jogo some: presença velha é apagada */
      await db
        .delete(schema.onlinePresence)
        .where(lt(schema.onlinePresence.updatedAt, now - PRESENCE_TTL_MS));
      const rows = await db
        .select()
        .from(schema.onlinePresence)
        .where(gt(schema.onlinePresence.updatedAt, now - PRESENCE_TTL_MS))
        .orderBy(asc(schema.onlinePresence.name))
        .limit(24);
      const players = rows.map((r) => {
        let equipped: Record<string, string | null> = {};
        try {
          const parsed: unknown = JSON.parse(r.equipped);
          if (parsed && typeof parsed === "object") {
            equipped = parsed as Record<string, string | null>;
          }
        } catch { /* equipamento ilegível vira vazio */ }
        return {
          id: r.playerId, name: nomeSeguro(r.name), level: r.level, area: r.area,
          x: r.x, y: r.y, dir: r.dir, moving: r.moving === 1, run: r.run,
          gender: r.gender, hair: r.hair, outfit: r.outfit,
          vocation: cleanVocation(r.vocation), style: r.style,
          equipped: cleanEquipped(equipped),
          mounted: r.mounted === 1,
          mountKind: r.mountKind === "leao" ? "leao" : "raposa",
          attacking: r.attacking === 1,
          hp: r.hp, maxHp: r.maxHp, bagSlots: r.bagSlots,
          spouseName: nomeSeguro(r.spouseName, ""),
          companionKind: ["goblin", "slime", "raposinha", "lobinho", "gatinho", "dragaozinho", "nenhum"].includes(r.companionKind)
            ? r.companionKind : "caua",
          petX: r.petX, petY: r.petY,
          petDir: ["up", "down", "left", "right"].includes(r.petDir) ? r.petDir : "down",
          petMoving: r.petMoving === 1,
          petAttacking: r.petAttacking === 1,
          at: r.updatedAt,
        };
      });
      const since = args.chatSince > 0 ? args.chatSince : now - CHAT_KEEP_MS;
      const msgRows = await db
        .select()
        .from(schema.onlineChat)
        .where(gt(schema.onlineChat.at, since))
        .orderBy(asc(schema.onlineChat.at))
        .limit(50);
      return {
        ok: true, selfId, now, players,
        messages: msgRows.map((m) => ({
          id: m.id, playerId: m.playerId, name: nomeSeguro(m.name),
          level: m.level, area: m.area, text: m.text, at: m.at,
        })),
      };
    },
  }),

  onlineChat: defineAction({
    description:
      "Manda uma mensagem do chat global para os outros jogadores online verem no chat e no balãozinho acima do herói.",
    request: z.object({
      token: z.string().min(16).max(128),
      slot: z.number().int().min(0).max(9),
      name: z.string().max(40),
      level: z.number().int().min(1).max(999),
      area: z.string().min(1).max(40),
      text: z.string().trim().min(1).max(120),
      msgId: z.string().min(4).max(60),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const text = cleanOnlineText(args.text, 120);
      if (!text) return { ok: false };
      await db
        .insert(schema.onlineChat)
        .values({
          id: args.msgId,
          playerId: await onlinePlayerId(args.token, args.slot),
          name: cleanOnlineName(args.name),
          level: args.level,
          area: args.area,
          text,
          at: now,
        })
        .onConflictDoNothing();
      await db
        .delete(schema.onlineChat)
        .where(lt(schema.onlineChat.at, now - CHAT_KEEP_MS));
      return { ok: true };
    },
  }),

  onlineLeave: defineAction({
    description:
      "Sai do online na hora (fechou o jogo ou voltou pra seleção), tirando o herói da lista Online dos outros jogadores.",
    request: z.object({
      token: z.string().min(16).max(128),
      slot: z.number().int().min(0).max(9),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.onlinePresence)
        .where(eq(schema.onlinePresence.playerId, await onlinePlayerId(args.token, args.slot)));
      return { ok: true };
    },
  }),

  marriageState: defineAction({
    description:
      "Consulta o casamento do herói: pedido recebido/enviado, casamento juntando o gold, saldo de gold compartilhado atual do casal ou a parte dele num divórcio esperando ser recebida. O inventário é separado, de cada um.",
    request: z.object({ ...marriageIdentity }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const playerId = await onlinePlayerId(args.token, args.slot);
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  proposeMarriage: defineAction({
    description:
      "Pede outro jogador online em casamento; se ele aceitar, só o gold dos dois vira um saldo único sincronizado; o inventário continua separado, de cada um.",
    request: z.object({
      ...marriageIdentity,
      name: z.string().max(40),
      toPlayerId: z.string().min(4).max(40),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      if (args.toPlayerId === playerId) {
        return marriageFail("Não dá para pedir você mesmo em casamento, cara.");
      }
      await expireMarriageRows(ctx);
      if (await currentMarriageOf(ctx, playerId)) {
        return marriageFail("Você já é casado. Para casar de novo, primeiro se divorcia em Herói > Status.");
      }
      if (await currentMarriageOf(ctx, args.toPlayerId)) {
        return marriageFail("Essa pessoa já é casada.");
      }
      const presence = await db
        .select()
        .from(schema.onlinePresence)
        .where(eq(schema.onlinePresence.playerId, args.toPlayerId))
        .limit(1);
      if (!presence[0] || presence[0].updatedAt < Date.now() - PRESENCE_TTL_MS) {
        return marriageFail("Essa pessoa não está online agora. Pede quando ela estiver no jogo.");
      }
      /* casado com NPC não está na tabela de casamentos, mas a
         presença avisa o nome do cônjuge */
      if (presence[0].spouseName) {
        return marriageFail(`Essa pessoa já é casada com ${nomeSeguro(presence[0].spouseName)}.`);
      }
      const pending = await db
        .select()
        .from(schema.marriageProposals)
        .where(and(
          eq(schema.marriageProposals.status, "pending"),
          or(
            eq(schema.marriageProposals.fromPlayer, playerId),
            eq(schema.marriageProposals.toPlayer, playerId),
          ),
        ))
        .limit(1);
      if (pending[0]) {
        return marriageFail("Já tem um pedido de casamento esperando resposta.");
      }
      const now = Date.now();
      await db.insert(schema.marriageProposals).values({
        id: `p-${randomHex(8)}`,
        fromPlayer: playerId,
        toPlayer: args.toPlayerId,
        fromHero: args.heroId,
        fromName: cleanOnlineName(args.name),
        status: "pending",
        marriageId: null,
        createdAt: now,
        expiresAt: now + PROPOSAL_TTL_MS,
      });
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  respondMarriageProposal: defineAction({
    description:
      "Aceita ou recusa um pedido de casamento recebido; aceitando, só o gold dos dois é somado num saldo único assim que os dois aparelhos mandarem o que têm. O inventário continua separado.",
    request: z.object({
      ...marriageIdentity,
      name: z.string().max(40),
      proposalId: z.string().min(4).max(60),
      accept: z.boolean(),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      await expireMarriageRows(ctx);
      const rows = await db
        .select()
        .from(schema.marriageProposals)
        .where(eq(schema.marriageProposals.id, args.proposalId))
        .limit(1);
      const proposal = rows[0];
      if (!proposal || proposal.toPlayer !== playerId || proposal.status !== "pending") {
        return marriageFail("Esse pedido não está mais esperando resposta.");
      }
      if (!args.accept) {
        await db
          .update(schema.marriageProposals)
          .set({ status: "declined" })
          .where(eq(schema.marriageProposals.id, proposal.id));
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      if (await currentMarriageOf(ctx, playerId)) {
        return marriageFail("Você já é casado. Para casar de novo, primeiro se divorcia em Herói > Status.");
      }
      if (await currentMarriageOf(ctx, proposal.fromPlayer)) {
        return marriageFail("Quem te pediu já casou com outra pessoa.");
      }
      const now = Date.now();
      const marriageId = `m-${randomHex(8)}`;
      await db.insert(schema.marriages).values({
        id: marriageId,
        playerA: proposal.fromPlayer,
        playerB: playerId,
        heroA: proposal.fromHero,
        heroB: args.heroId,
        nameA: proposal.fromName,
        nameB: cleanOnlineName(args.name),
        status: "pending_merge",
        pool: "{}",
        version: 0,
        createdAt: now,
        updatedAt: now,
      });
      await db
        .update(schema.marriageProposals)
        .set({ status: "accepted", marriageId })
        .where(eq(schema.marriageProposals.id, proposal.id));
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  cancelMarriageProposal: defineAction({
    description:
      "Cancela o pedido de casamento que você enviou e ainda não teve resposta.",
    request: z.object({
      ...marriageIdentity,
      proposalId: z.string().min(4).max(60),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      await db
        .update(schema.marriageProposals)
        .set({ status: "cancelled" })
        .where(and(
          eq(schema.marriageProposals.id, args.proposalId),
          eq(schema.marriageProposals.fromPlayer, playerId),
          eq(schema.marriageProposals.status, "pending"),
        ));
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  submitMarriagePool: defineAction({
    description:
      "Manda o gold atual para o casamento somar com o do cônjuge; quando os dois mandam, vira um saldo de gold único para os dois. O inventário não entra.",
    request: z.object({
      ...marriageIdentity,
      marriageId: z.string().min(4).max(60),
      pool: poolRequestShape,
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      await expireMarriageRows(ctx);
      const rows = await db
        .select()
        .from(schema.marriages)
        .where(eq(schema.marriages.id, args.marriageId))
        .limit(1);
      const row = rows[0];
      const sideA = row?.playerA === playerId;
      if (!row || (!sideA && row.playerB !== playerId) ||
          (sideA ? row.heroA : row.heroB) !== args.heroId) {
        return marriageFail("Casamento não encontrado para este personagem.");
      }
      if (row.status === "active") {
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      if (row.status !== "pending_merge") {
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      const mine = cleanPool(args.pool, isKnownEquip);
      const other = parsePool(sideA ? row.mergeB : row.mergeA);
      const now = Date.now();
      if (!other) {
        await db
          .update(schema.marriages)
          .set({
            ...(sideA ? { mergeA: JSON.stringify(mine) } : { mergeB: JSON.stringify(mine) }),
            updatedAt: now,
          })
          .where(eq(schema.marriages.id, row.id));
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      /* casamento compartilha SÓ o gold: saldo único somando o
         dos dois; bags e itens continuam separados, de cada um */
      const summed: SharedPool = { ...emptyPool(), gold: mine.gold + other.gold };
      await db
        .update(schema.marriages)
        .set({
          status: "active",
          pool: JSON.stringify(summed),
          version: 1,
          mergeA: null,
          mergeB: null,
          updatedAt: now,
        })
        .where(eq(schema.marriages.id, row.id));
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  syncMarriagePool: defineAction({
    description:
      "Sincroniza o saldo de gold compartilhado do casal depois de ganhar ou gastar gold; se o cônjuge mudou ao mesmo tempo, junta pela diferença sem duplicar nem perder. Reenvio da mesma sincronização não soma de novo.",
    request: z.object({
      ...marriageIdentity,
      marriageId: z.string().min(4).max(60),
      baseVersion: z.number().int().min(0),
      basePool: poolRequestShape,
      pool: poolRequestShape,
      syncId: z.string().max(80).optional(),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      const rows = await db
        .select()
        .from(schema.marriages)
        .where(eq(schema.marriages.id, args.marriageId))
        .limit(1);
      const row = rows[0];
      const sideA = row?.playerA === playerId;
      if (!row || (!sideA && row.playerB !== playerId) ||
          (sideA ? row.heroA : row.heroB) !== args.heroId) {
        return marriageFail("Casamento não encontrado para este personagem.");
      }
      if (row.status !== "active") {
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      /* só o gold é compartilhado: o saldo do servidor recebe
         apenas a diferença deste aparelho. Reenvio da mesma
         sincronização (resposta perdida) ou tentativa velha já
         substituída não aplica a diferença de novo — era isso
         que fazia o gold parecer infinito ao matar mob casado */
      const syncId = args.syncId ?? "";
      const lastSyncId = sideA ? row.lastSyncA : row.lastSyncB;
      const lastSyncBase = sideA ? row.lastSyncBaseA : row.lastSyncBaseB;
      if (syncId && (syncId === lastSyncId || args.baseVersion < lastSyncBase)) {
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      const current = parsePool(row.pool) ?? cleanPool(null);
      const localGold = cleanPool(args.pool, isKnownEquip).gold;
      const baseGold = cleanPool(args.basePool, isKnownEquip).gold;
      const nextGold = args.baseVersion >= row.version
        ? localGold
        : Math.max(0, current.gold + (localGold - baseGold));
      const next: SharedPool = { ...emptyPool(), gold: nextGold };
      if (nextGold !== current.gold || syncId) {
        await db
          .update(schema.marriages)
          .set({
            pool: JSON.stringify(next),
            version: nextGold !== current.gold ? row.version + 1 : row.version,
            updatedAt: Date.now(),
            ...(syncId
              ? (sideA
                  ? { lastSyncA: syncId, lastSyncBaseA: args.baseVersion }
                  : { lastSyncB: syncId, lastSyncBaseB: args.baseVersion })
              : {}),
          })
          .where(and(
            eq(schema.marriages.id, row.id),
            eq(schema.marriages.version, row.version),
          ));
      }
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  divorceMarriage: defineAction({
    description:
      "Divorcia do cônjuge online dividindo só o gold compartilhado meio a meio; a parte de quem estiver offline fica guardada até abrir o jogo. O inventário sempre foi de cada um.",
    request: z.object({
      ...marriageIdentity,
      marriageId: z.string().min(4).max(60),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      const rows = await db
        .select()
        .from(schema.marriages)
        .where(eq(schema.marriages.id, args.marriageId))
        .limit(1);
      const row = rows[0];
      const sideA = row?.playerA === playerId;
      if (!row || (!sideA && row.playerB !== playerId) ||
          (sideA ? row.heroA : row.heroB) !== args.heroId) {
        return marriageFail("Casamento não encontrado para este personagem.");
      }
      if (row.status === "pending_merge") {
        /* ainda não juntou o gold: só cancela */
        await db
          .update(schema.marriages)
          .set({ status: "cancelled", reason: "cancelado", updatedAt: Date.now() })
          .where(eq(schema.marriages.id, row.id));
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      if (row.status !== "active") {
        return marriageStateFor(ctx, playerId, args.heroId);
      }
      /* divórcio divide só o gold compartilhado meio a meio
         (se sobrar 1, fica com o cônjuge); inventário é de
         cada um e não mexe */
      const pool = parsePool(row.pool) ?? cleanPool(null);
      const theirsGold = Math.ceil(pool.gold / 2);
      const mine: SharedPool = { ...emptyPool(), gold: pool.gold - theirsGold };
      const theirs: SharedPool = { ...emptyPool(), gold: theirsGold };
      await db
        .update(schema.marriages)
        .set({
          status: "divorced",
          version: row.version + 1,
          settlementA: JSON.stringify(sideA ? mine : theirs),
          settlementB: JSON.stringify(sideA ? theirs : mine),
          claimedA: 0,
          claimedB: 0,
          updatedAt: Date.now(),
        })
        .where(eq(schema.marriages.id, row.id));
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  claimMarriageSettlement: defineAction({
    description:
      "Confirma que este aparelho já recebeu a parte dele no divórcio (ou o aviso de casamento cancelado), para não entregar de novo.",
    request: z.object({
      ...marriageIdentity,
      marriageId: z.string().min(4).max(60),
    }),
    response: marriageStateShape,
    async handler(ctx, args): Promise<MarriageState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      const rows = await db
        .select()
        .from(schema.marriages)
        .where(eq(schema.marriages.id, args.marriageId))
        .limit(1);
      const row = rows[0];
      const sideA = row?.playerA === playerId;
      if (row && (sideA || row.playerB === playerId) &&
          (sideA ? row.heroA : row.heroB) === args.heroId) {
        await db
          .update(schema.marriages)
          .set(sideA ? { claimedA: 1 } : { claimedB: 1 })
          .where(eq(schema.marriages.id, row.id));
      }
      return marriageStateFor(ctx, playerId, args.heroId);
    },
  }),

  friendState: defineAction({
    description:
      "Consulta a amizade do herói: lista de amigos (com quem está online agora, nível e área), pedidos de amizade recebidos e pedidos enviados esperando resposta.",
    request: z.object({ ...marriageIdentity }),
    response: friendStateShape,
    async handler(ctx, args): Promise<FriendState> {
      const playerId = await onlinePlayerId(args.token, args.slot);
      return friendStateFor(ctx, playerId, args.heroId);
    },
  }),

  sendFriendRequest: defineAction({
    description:
      "Manda pedido de amizade para outro jogador online (menu ao tocar nele no mapa); ele precisa aceitar para os dois virarem amigos e aparecerem na lista de amigos um do outro.",
    request: z.object({
      ...marriageIdentity,
      name: z.string().max(40),
      toPlayerId: z.string().min(4).max(60),
    }),
    response: friendStateShape,
    async handler(ctx, args): Promise<FriendState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      if (args.toPlayerId === playerId) {
        return friendFail("Você já é seu próprio amigo, cara.");
      }
      await expireFriendRequests(ctx);
      const presence = await db
        .select()
        .from(schema.onlinePresence)
        .where(eq(schema.onlinePresence.playerId, args.toPlayerId))
        .limit(1);
      if (!presence[0] || presence[0].updatedAt < Date.now() - PRESENCE_TTL_MS) {
        return friendFail("Essa pessoa não está online agora. Pede quando ela estiver no jogo.");
      }
      const mine = await friendshipsOf(ctx, playerId, args.heroId);
      if (mine.some((r) => r.playerA === args.toPlayerId || r.playerB === args.toPlayerId)) {
        return friendFail(`Você e ${nomeSeguro(presence[0].name)} já são amigos.`);
      }
      const pending = await db
        .select()
        .from(schema.friendRequests)
        .where(and(
          eq(schema.friendRequests.status, "pending"),
          or(
            and(
              eq(schema.friendRequests.fromPlayer, playerId),
              eq(schema.friendRequests.toPlayer, args.toPlayerId),
            ),
            and(
              eq(schema.friendRequests.fromPlayer, args.toPlayerId),
              eq(schema.friendRequests.toPlayer, playerId),
            ),
          ),
        ))
        .limit(5);
      if (pending.some((r) => r.fromPlayer === playerId)) {
        return friendFail(`Pedido de amizade para ${nomeSeguro(presence[0].name)} já foi enviado, esperando resposta.`);
      }
      if (pending.length > 0) {
        return friendFail(`${nomeSeguro(presence[0].name)} já te mandou um pedido de amizade. Aceita ele!`);
      }
      const now = Date.now();
      await db.insert(schema.friendRequests).values({
        id: `f-${randomHex(8)}`,
        fromPlayer: playerId,
        toPlayer: args.toPlayerId,
        fromHero: args.heroId,
        fromName: cleanOnlineName(args.name),
        toName: nomeSeguro(presence[0].name),
        status: "pending",
        createdAt: now,
        expiresAt: now + FRIEND_REQUEST_TTL_MS,
      });
      return friendStateFor(ctx, playerId, args.heroId);
    },
  }),

  respondFriendRequest: defineAction({
    description:
      "Aceita ou recusa um pedido de amizade recebido; aceitando, os dois personagens viram amigos e aparecem na lista de amigos um do outro.",
    request: z.object({
      ...marriageIdentity,
      name: z.string().max(40),
      requestId: z.string().min(4).max(60),
      accept: z.boolean(),
    }),
    response: friendStateShape,
    async handler(ctx, args): Promise<FriendState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      await expireFriendRequests(ctx);
      const rows = await db
        .select()
        .from(schema.friendRequests)
        .where(eq(schema.friendRequests.id, args.requestId))
        .limit(1);
      const request = rows[0];
      if (!request || request.toPlayer !== playerId || request.status !== "pending") {
        return friendFail("Esse pedido de amizade não está mais esperando resposta.");
      }
      if (!args.accept) {
        await db
          .update(schema.friendRequests)
          .set({ status: "declined" })
          .where(eq(schema.friendRequests.id, request.id));
        return friendStateFor(ctx, playerId, args.heroId);
      }
      const mine = await friendshipsOf(ctx, playerId, args.heroId);
      const already = mine.some(
        (r) => r.playerA === request.fromPlayer || r.playerB === request.fromPlayer,
      );
      if (!already) {
        await db.insert(schema.friendships).values({
          id: `a-${randomHex(8)}`,
          playerA: request.fromPlayer,
          playerB: playerId,
          heroA: request.fromHero,
          heroB: args.heroId,
          nameA: request.fromName,
          nameB: cleanOnlineName(args.name),
          createdAt: Date.now(),
        });
      }
      await db
        .update(schema.friendRequests)
        .set({ status: "accepted" })
        .where(eq(schema.friendRequests.id, request.id));
      /* pedido cruzado esperando entre os dois some junto */
      await db
        .update(schema.friendRequests)
        .set({ status: "cancelled" })
        .where(and(
          eq(schema.friendRequests.status, "pending"),
          eq(schema.friendRequests.fromPlayer, playerId),
          eq(schema.friendRequests.toPlayer, request.fromPlayer),
        ));
      return friendStateFor(ctx, playerId, args.heroId);
    },
  }),

  cancelFriendRequest: defineAction({
    description:
      "Cancela o pedido de amizade que você enviou e ainda não teve resposta.",
    request: z.object({
      ...marriageIdentity,
      requestId: z.string().min(4).max(60),
    }),
    response: friendStateShape,
    async handler(ctx, args): Promise<FriendState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      await db
        .update(schema.friendRequests)
        .set({ status: "cancelled" })
        .where(and(
          eq(schema.friendRequests.id, args.requestId),
          eq(schema.friendRequests.fromPlayer, playerId),
          eq(schema.friendRequests.status, "pending"),
        ));
      return friendStateFor(ctx, playerId, args.heroId);
    },
  }),

  removeFriend: defineAction({
    description:
      "Desfaz a amizade com um jogador da lista de amigos; ele sai da sua lista e você sai da dele.",
    request: z.object({
      ...marriageIdentity,
      friendshipId: z.string().min(4).max(60),
    }),
    response: friendStateShape,
    async handler(ctx, args): Promise<FriendState> {
      const db = ctx.db<typeof schema>();
      const playerId = await onlinePlayerId(args.token, args.slot);
      const rows = await db
        .select()
        .from(schema.friendships)
        .where(eq(schema.friendships.id, args.friendshipId))
        .limit(1);
      const row = rows[0];
      const sideA = row?.playerA === playerId;
      if (row && (sideA || row.playerB === playerId) &&
          (sideA ? row.heroA : row.heroB) === args.heroId) {
        await db
          .delete(schema.friendships)
          .where(eq(schema.friendships.id, row.id));
      }
      return friendStateFor(ctx, playerId, args.heroId);
    },
  }),
} satisfies ActionsModule;
