/* Online da versão teste: presença e chat entre jogadores reais.
   O online só existia no link público (api/online.js); aqui na
   versão teste nunca teve presença nenhuma — por isso não pegava.
   Agora o heartbeat vai pelas ações do servidor deste jogo
   (onlinePresence/onlineChat/onlineLeave), com o mesmo desenho:
   cada aparelho tem um token secreto próprio, o servidor devolve
   só dados públicos (nome, nível, traje, área e posição) e quem
   fecha o jogo some da lista em poucos segundos. */
import { api, type ApiResponse } from "./api";
import type { Appearance, AreaId, Dir } from "./game";
import type { SharedPool } from "../../server/src/marriage-pool";
import type { MountKind } from "./montaria";
import type { AcompanhanteKind } from "./mascote";

export type { SharedPool };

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
    /* sem storage (iframe fechado): token só desta sessão, para
       não colidir com outro aparelho no mesmo player_id */
    if (!sessionToken) sessionToken = randomToken();
    return sessionToken;
  }
}

export async function sendPresence(payload: PresencePayload): Promise<{
  selfId: string;
  players: RemotePlayer[];
  messages: RemoteChatMessage[];
} | null> {
  try {
    const data = await api.onlinePresence({
      token: deviceToken(),
      slot: payload.slot,
      name: payload.name,
      level: payload.level,
      area: payload.area,
      x: payload.x,
      y: payload.y,
      dir: payload.dir,
      moving: payload.moving,
      run: payload.run,
      gender: payload.gender,
      hair: payload.hair,
      outfit: payload.outfit,
      vocation: payload.vocation,
      style: payload.style,
      equipped: payload.equipped,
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
      write: payload.write,
      chatSince: payload.chatSince,
    });
    if (!data.ok) return null;
    /* só Mago e Guerreiro: jogador de versão antiga ainda
       online como vocação removida aparece convertido aqui
       (Arqueiro -> Guerreiro, Sacerdote -> Mago), sem o item
       removido que ele tinha equipado */
    const removedEquip = new Set(["arco-floresta", "arco-longo", "cajado-sagrado"]);
    const players = (data.players as RemotePlayer[]).map((p) => ({
      ...p,
      vocation: p.vocation === "mago" || (p.vocation as string) === "sacerdote"
        ? "mago" as const : "guerreiro" as const,
      equipped: Object.fromEntries(
        Object.entries(p.equipped ?? {}).map(([slot, id]) => [
          slot,
          id && removedEquip.has(id.split("@")[0] ?? "") ? null : id,
        ]),
      ),
    }));
    return {
      selfId: data.selfId,
      players,
      messages: data.messages as RemoteChatMessage[],
    };
  } catch {
    return null;
  }
}

export async function sendRemoteChat(args: {
  slot: number; name: string; level: number; area: AreaId;
  text: string; msgId: string;
}): Promise<boolean> {
  try {
    const data = await api.onlineChat({ token: deviceToken(), ...args });
    return data.ok;
  } catch {
    return false;
  }
}

export function leavePresence(slot: number): void {
  void api.onlineLeave({ token: deviceToken(), slot }).catch(() => { /* já saiu */ });
}

/* ---------- casamento entre jogadores online (teste) ----------
   Mesmo token do aparelho + slot da presença, mais o heroId do
   personagem: o servidor guarda pedido, aceite, o inventário
   compartilhado somado dos dois e o acerto do divórcio. */
export type MarriageState = ApiResponse<typeof api, "marriageState">;
export type MarriageInfo = NonNullable<MarriageState["marriage"]>;
export type MarriageProposal = NonNullable<MarriageState["incomingProposal"]>;

interface MarriageIdentity { slot: number; heroId: string }
const identity = (id: MarriageIdentity) => ({
  token: deviceToken(), slot: id.slot, heroId: id.heroId,
});

async function marriageCall(
  run: () => Promise<MarriageState>,
): Promise<MarriageState | null> {
  try {
    return await run();
  } catch {
    return null;
  }
}

export const fetchMarriageState = (id: MarriageIdentity) =>
  marriageCall(() => api.marriageState(identity(id)));

export const proposeMarriage = (
  id: MarriageIdentity & { name: string; toPlayerId: string },
) => marriageCall(() => api.proposeMarriage({ ...identity(id), name: id.name, toPlayerId: id.toPlayerId }));

export const respondMarriageProposal = (
  id: MarriageIdentity & { name: string; proposalId: string; accept: boolean },
) => marriageCall(() => api.respondMarriageProposal({
  ...identity(id), name: id.name, proposalId: id.proposalId, accept: id.accept,
}));

export const cancelMarriageProposal = (
  id: MarriageIdentity & { proposalId: string },
) => marriageCall(() => api.cancelMarriageProposal({
  ...identity(id), proposalId: id.proposalId,
}));

export const submitMarriagePool = (
  id: MarriageIdentity & { marriageId: string; pool: SharedPool },
) => marriageCall(() => api.submitMarriagePool({
  ...identity(id), marriageId: id.marriageId, pool: id.pool,
}));

export const syncMarriagePool = (
  id: MarriageIdentity & {
    marriageId: string; baseVersion: number;
    basePool: SharedPool; pool: SharedPool; syncId: string;
  },
) => marriageCall(() => api.syncMarriagePool({
  ...identity(id), marriageId: id.marriageId,
  baseVersion: id.baseVersion, basePool: id.basePool, pool: id.pool,
  syncId: id.syncId,
}));

export const divorceMarriage = (
  id: MarriageIdentity & { marriageId: string },
) => marriageCall(() => api.divorceMarriage({
  ...identity(id), marriageId: id.marriageId,
}));

export const claimMarriageSettlement = (
  id: MarriageIdentity & { marriageId: string },
) => marriageCall(() => api.claimMarriageSettlement({
  ...identity(id), marriageId: id.marriageId,
}));

/* ---------- amizade entre jogadores online (teste) ----------
   Menu ao tocar num jogador: Adicionar amigo manda pedido e
   a outra pessoa aceita/recusa; aceitando, um aparece na
   lista de amigos do outro (Chat Global > Amigos). Mesma
   identidade do casamento (token do aparelho + slot + heroId). */
export type FriendState = ApiResponse<typeof api, "friendState">;
export type FriendInfo = FriendState["friends"][number];
export type FriendRequest = FriendState["incoming"][number];

async function friendCall(
  run: () => Promise<FriendState>,
): Promise<FriendState | null> {
  try {
    return await run();
  } catch {
    return null;
  }
}

export const fetchFriendState = (id: MarriageIdentity) =>
  friendCall(() => api.friendState(identity(id)));

export const sendFriendRequest = (
  id: MarriageIdentity & { name: string; toPlayerId: string },
) => friendCall(() => api.sendFriendRequest({
  ...identity(id), name: id.name, toPlayerId: id.toPlayerId,
}));

export const respondFriendRequest = (
  id: MarriageIdentity & { name: string; requestId: string; accept: boolean },
) => friendCall(() => api.respondFriendRequest({
  ...identity(id), name: id.name, requestId: id.requestId, accept: id.accept,
}));

export const cancelFriendRequest = (
  id: MarriageIdentity & { requestId: string },
) => friendCall(() => api.cancelFriendRequest({
  ...identity(id), requestId: id.requestId,
}));

export const removeFriend = (
  id: MarriageIdentity & { friendshipId: string },
) => friendCall(() => api.removeFriend({
  ...identity(id), friendshipId: id.friendshipId,
}));

export function newMsgId(): string {
  const bytes = new Uint8Array(8);
  try { crypto.getRandomValues(bytes); } catch { /* segue com Date.now */ }
  return `m-${Date.now().toString(36)}-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
