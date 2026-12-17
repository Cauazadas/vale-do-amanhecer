/* Online do site público (reativado a pedido de Cauã em
   2026-12-15, para jogar com os primos): presença, Chat Global,
   convites/party/batalha conjunta, casamento e amizade — tudo
   pelo endpoint único /api/online, com o estado no Neon KV
   (vale_online_kv, o mesmo banco das contas; nada de Blob no
   tempo real). Cada aparelho tem um token secreto próprio no
   localStorage; o servidor deriva o id público por hash e nunca
   devolve token de ninguém. */
import type { Appearance, AreaId, Dir } from "./game";
import type { SharedPool } from "./marriage-pool";
import type { MountKind } from "./montaria";
import type { AcompanhanteKind } from "./mascote";

export type { SharedPool };

export const ONLINE_ENABLED = true;

export interface RemotePlayer extends Appearance {
  id: string;
  name: string;
  level: number;
  area: AreaId;
  x: number;
  y: number;
  dir: Dir;
  moving: boolean;
  run: number;
  equipped: Record<string, string | null>;
  mounted?: boolean;
  /** qual montaria (raposa/leao); ausente em versão antiga = raposa */
  mountKind?: MountKind;
  attacking?: boolean;
  hp?: number | null;
  maxHp?: number | null;
  /** slots das bags ocupados e cônjuge (casamento): a lista
      Online mostra quem já é casado e se o inventário dos
      dois cabe junto nas bags */
  bagSlots?: number;
  spouseName?: string;
  /** acompanhante escolhido pelo jogador (Herói > Mascote):
      caua/goblin/nenhum, com a posição dele no mapa para os
      outros verem o mascote seguindo o dono. petX/petY = -1
      (versão antiga) = não desenha acompanhante nenhum. */
  companionKind?: AcompanhanteKind;
  petX?: number;
  petY?: number;
  petDir?: Dir;
  petMoving?: boolean;
  petAttacking?: boolean;
  at: number;
}

export interface RemoteChatMessage {
  id: string;
  playerId: string;
  name: string;
  level: number;
  area: AreaId;
  text: string;
  at: number;
}

export interface PresencePayload {
  slot: number;
  name: string;
  level: number;
  area: AreaId;
  x: number;
  y: number;
  dir: Dir;
  moving: boolean;
  run: number;
  gender: string;
  hair: string;
  outfit: string;
  vocation: string;
  style: string;
  equipped: Record<string, string | null>;
  mounted?: boolean;
  /** qual montaria (raposa/leao); ausente em versão antiga = raposa */
  mountKind?: MountKind;
  attacking?: boolean;
  hp: number;
  maxHp: number;
  bagSlots?: number;
  spouseName?: string;
  companionKind?: AcompanhanteKind;
  petX?: number;
  petY?: number;
  petDir?: Dir;
  petMoving?: boolean;
  petAttacking?: boolean;
  write: boolean;
  chatSince: number;
}

const DEVICE_KEY = "vale-do-amanhecer:device:v1";
let sessionToken = "";

function randomToken(): string {
  const bytes = new Uint8Array(24);
  try { crypto.getRandomValues(bytes); } catch { /* segue com Math.random */ }
  if (bytes.every((b) => b === 0)) {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function deviceToken(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing && existing.length >= 16) return existing;
    const token = randomToken();
    localStorage.setItem(DEVICE_KEY, token);
    return token;
  } catch {
    /* sem storage: token só desta sessão, para não colidir
       com outro aparelho no mesmo player_id */
    if (!sessionToken) sessionToken = randomToken();
    return sessionToken;
  }
}

async function post(
  channel: string,
  body: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch("/api/online", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, token: deviceToken(), ...body }),
      keepalive: true,
    });
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    return data;
  } catch {
    return null;
  }
}

export async function sendPresence(payload: PresencePayload): Promise<{
  selfId: string;
  players: RemotePlayer[];
  messages: RemoteChatMessage[];
} | null> {
  const data = await post("presence", {
    ...payload,
    mounted: !!payload.mounted,
    mountKind: payload.mountKind === "leao" ? "leao" : "raposa",
    attacking: !!payload.attacking,
    hp: Math.max(0, Math.round(payload.hp)),
    maxHp: Math.max(1, Math.round(payload.maxHp)),
    bagSlots: Math.max(0, Math.round(payload.bagSlots ?? 0)),
    spouseName: payload.spouseName ?? "",
    companionKind: payload.companionKind ?? "caua",
    petX: Math.round(payload.petX ?? -1),
    petY: Math.round(payload.petY ?? -1),
    petDir: payload.petDir ?? "down",
    petMoving: !!payload.petMoving,
    petAttacking: !!payload.petAttacking,
  });
  if (!data || data.ok !== true) return null;
  /* só Mago e Guerreiro: jogador de versão antiga ainda
     online como vocação removida aparece convertido aqui
     (Arqueiro -> Guerreiro, Sacerdote -> Mago), sem o item
     removido que ele tinha equipado */
  const removedEquip = new Set(["arco-floresta", "arco-longo", "cajado-sagrado"]);
  const players = (Array.isArray(data.players) ? (data.players as RemotePlayer[]) : [])
    .map((pl) => ({
      ...pl,
      vocation: pl.vocation === "mago" || (pl.vocation as string) === "sacerdote"
        ? "mago" as const : "guerreiro" as const,
      equipped: Object.fromEntries(
        Object.entries(pl.equipped ?? {}).map(([slot, id]) => [
          slot,
          id && removedEquip.has(id.split("@")[0] ?? "") ? null : id,
        ]),
      ),
    }));
  return {
    selfId: String(data.selfId ?? ""),
    players,
    messages: Array.isArray(data.messages) ? (data.messages as RemoteChatMessage[]) : [],
  };
}

export async function sendRemoteChat(args: {
  slot: number; name: string; level: number; area: AreaId;
  text: string; msgId: string;
}): Promise<boolean> {
  const data = await post("presence", { action: "chat", ...args });
  return !!data && data.ok === true;
}

export function leavePresence(slot: number): void {
  void post("presence", { action: "leave", slot });
}

export function newMsgId(): string {
  const bytes = new Uint8Array(8);
  try { crypto.getRandomValues(bytes); } catch { /* segue com Date.now */ }
  return `m-${Date.now().toString(36)}-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/* ---------- party e batalha conjunta ---------- */
export interface PartyMember {
  id: string; name: string; level: number; vocation: string;
  hp: number; maxHp: number; area: AreaId; online: boolean;
}
export interface PartyInfo {
  id: string; leaderId: string; members: PartyMember[];
}
export interface PartyInvite {
  fromId: string; fromName: string; fromLevel: number; at: number;
}
export interface PartyBattleParticipant {
  id: string; name: string; level: number; vocation: string;
  hp: number; maxHp: number; state: "active" | "fled";
}
export interface PartyBattle {
  id: string; partyId: string; area: AreaId; type: string; name: string;
  monsterId: number;
  boss: boolean; hp: number; maxHp: number;
  status: "active" | "won" | "lost" | "fled";
  round: number; turnId: string | null;
  participants: PartyBattleParticipant[];
  log: string[];
  rewards: Record<string, { xp: number; gold: number; dropId: string | null; drops?: string[] }> | null;
  version: number; updatedAt: number;
}
export interface PartyState {
  selfId: string;
  party: PartyInfo | null;
  invite: PartyInvite | null;
  battle: PartyBattle | null;
  error?: string;
}

export interface PartySelf {
  slot: number; name: string; level: number; vocation: string;
  hp: number; maxHp: number; area: AreaId;
}

async function partyPost(body: Record<string, unknown>): Promise<PartyState | null> {
  const data = await post("party", body);
  if (!data) return null;
  return {
    selfId: String(data.selfId ?? ""),
    party: (data.party as PartyInfo | null) ?? null,
    invite: (data.invite as PartyInvite | null) ?? null,
    battle: (data.battle as PartyBattle | null) ?? null,
    error: typeof data.error === "string" ? data.error : undefined,
  };
}

export const partyState = (self: PartySelf) => partyPost({ action: "state", ...self });
/* convite/aceite/início de batalha tentam de novo algumas vezes,
   para uma resposta vazia não desfazer o grupo na tela */
async function partyPostRetry(
  body: Record<string, unknown>,
  ok: (r: PartyState) => boolean,
): Promise<PartyState | null> {
  let last: PartyState | null = null;
  for (let i = 0; i < 4; i++) {
    last = await partyPost(body);
    if (last && ok(last)) return last;
    if (i < 3) await new Promise((r) => setTimeout(r, 700));
  }
  return last;
}

export const partyInvite = (self: PartySelf, targetId: string) =>
  partyPostRetry({ action: "invite", ...self, targetId },
    (r) => !r.error || r.error === "full" || r.error === "already");
export const partyRespond = (self: PartySelf, accept: boolean) =>
  accept
    ? partyPostRetry({ action: "respond", ...self, accept }, (r) => !!r.party)
    : partyPost({ action: "respond", ...self, accept });
export const partyLeave = (self: PartySelf) => partyPost({ action: "leave", ...self });
export const partyKick = (self: PartySelf, targetId: string) =>
  partyPost({ action: "kick", ...self, targetId });
export const partyBattleStart = (
  self: PartySelf,
  args: { monsterType: string; area: AreaId; x: number; y: number; monsterId: number; defBonus: number },
) => partyPostRetry({ action: "battle_start", ...self, ...args },
  (r) => !!r.battle && r.battle.participants.length >= 2);
export const partyBattleAction = (
  self: PartySelf,
  args: {
    battleId: string; kind: "attack" | "skill" | "potion" | "flee" | "companion";
    damage?: number; heal?: number; atkBonus?: number; defBonus?: number;
  },
) => partyPost({ action: "battle_action", ...self, ...args });

/* ---------- casamento entre jogadores online ----------
   Mesmo desenho da versão teste: token do aparelho + slot da
   presença + heroId do personagem. Casando, SÓ o gold dos dois
   vira um saldo único sincronizado; inventário continua
   separado, de cada um. O servidor guarda pedido, aceite, o
   saldo e o acerto do divórcio (Neon KV). */
export interface MarriageInfo {
  id: string;
  status: "pending_merge" | "active" | "divorced" | "cancelled";
  partnerName: string;
  partnerId: string;
  since: number;
  version: number;
  pool: SharedPool | null;
  settlement: SharedPool | null;
  reason: string;
  /* última sincronização de gold deste aparelho já aplicada
     pelo servidor (casamento só-gold, sem duplicar) */
  lastSyncId: string;
}
export interface MarriageProposal {
  id: string; fromName: string; fromId: string;
  toId: string; expiresAt: number;
}
export interface MarriageState {
  ok: boolean;
  error: string | null;
  marriage: MarriageInfo | null;
  incomingProposal: MarriageProposal | null;
  outgoingProposal: MarriageProposal | null;
}

interface MarriageIdentity { slot: number; heroId: string }

async function marriageCall(
  action: string,
  body: Record<string, unknown>,
): Promise<MarriageState | null> {
  const data = await post("marriage", { action, ...body });
  if (!data || typeof data.ok !== "boolean") return null;
  return data as unknown as MarriageState;
}

export const fetchMarriageState = (id: MarriageIdentity) =>
  marriageCall("state", { ...id });

export const proposeMarriage = (
  id: MarriageIdentity & { name: string; toPlayerId: string },
) => marriageCall("propose", { ...id });

export const respondMarriageProposal = (
  id: MarriageIdentity & { name: string; proposalId: string; accept: boolean },
) => marriageCall("respond", { ...id });

export const cancelMarriageProposal = (
  id: MarriageIdentity & { proposalId: string },
) => marriageCall("cancel", { ...id });

export const submitMarriagePool = (
  id: MarriageIdentity & { marriageId: string; pool: SharedPool },
) => marriageCall("submit_pool", { ...id });

export const syncMarriagePool = (
  id: MarriageIdentity & {
    marriageId: string; baseVersion: number;
    basePool: SharedPool; pool: SharedPool; syncId: string;
  },
) => marriageCall("sync_pool", { ...id });

export const divorceMarriage = (
  id: MarriageIdentity & { marriageId: string },
) => marriageCall("divorce", { ...id });

export const claimMarriageSettlement = (
  id: MarriageIdentity & { marriageId: string },
) => marriageCall("claim", { ...id });

/* ---------- amizade entre jogadores online ----------
   Menu ao tocar num jogador: Adicionar amigo manda pedido e
   a outra pessoa aceita/recusa; aceitando, um aparece na
   lista de amigos do outro (Chat Global > Amigos). Mesma
   identidade do casamento (token + slot + heroId). */
export interface FriendInfo {
  id: string;
  playerId: string;
  name: string;
  online: boolean;
  level: number | null;
  area: string | null;
  vocation: string | null;
  spouseName: string;
}
export interface FriendRequest {
  id: string; fromName: string; fromId: string;
  toName: string; toId: string; expiresAt: number;
}
export interface FriendState {
  ok: boolean;
  error: string | null;
  friends: FriendInfo[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

async function friendCall(
  action: string,
  body: Record<string, unknown>,
): Promise<FriendState | null> {
  const data = await post("friend", { action, ...body });
  if (!data || typeof data.ok !== "boolean") return null;
  return data as unknown as FriendState;
}

export const fetchFriendState = (id: MarriageIdentity) =>
  friendCall("state", { ...id });

export const sendFriendRequest = (
  id: MarriageIdentity & { name: string; toPlayerId: string },
) => friendCall("send", { ...id });

export const respondFriendRequest = (
  id: MarriageIdentity & { name: string; requestId: string; accept: boolean },
) => friendCall("respond", { ...id });

export const cancelFriendRequest = (
  id: MarriageIdentity & { requestId: string },
) => friendCall("cancel", { ...id });

export const removeFriend = (
  id: MarriageIdentity & { friendshipId: string },
) => friendCall("remove", { ...id });
