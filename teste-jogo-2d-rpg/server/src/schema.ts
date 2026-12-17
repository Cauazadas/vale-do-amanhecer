import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const gameSaves = sqliteTable("game_saves", {
  id: integer("id").primaryKey(),
  data: text("data").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/* Pedidos de alteração que Cauã manda de dentro do jogo pelo Chat Global
   (ex.: "pedido: remova tal coisa"). Ficam pendentes até o agente ler a
   fila no Muse, editar o jogo de verdade e marcar como concluído. */
/* Conta do jogador (fase teste): usuário único e senha só como
   hash forte com salt (PBKDF2), nunca em texto puro. A sessão é
   um token aleatório guardado só como hash, com validade. O save
   da conta é a mesma coleção de slots do aparelho (personagens,
   progresso, bags, atributos, trajes, minimapa e posição), para
   entrar em outro aparelho e continuar igual. */
export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull(),
  usernameKey: text("username_key").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accountSessions = sqliteTable("account_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accountSaves = sqliteTable("account_saves", {
  accountId: integer("account_id").primaryKey(),
  data: text("data").notNull(),
  savedAt: integer("saved_at").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const changeRequests = sqliteTable("change_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  status: text("status", { enum: ["pendente", "concluido"] }).notNull().default("pendente"),
  areaId: text("area_id").notNull(),
  areaName: text("area_name").notNull(),
  posX: integer("pos_x").notNull(),
  posY: integer("pos_y").notNull(),
  questStage: integer("quest_stage").notNull(),
  objective: text("objective").notNull(),
  heroName: text("hero_name").notNull(),
  heroLevel: integer("hero_level").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/* Online da versão teste (presença + chat entre jogadores reais):
   cada aparelho manda heartbeat com onde o herói está; quem para de
   mandar some da lista em poucos segundos (updated_at velho é
   ignorado e apagado). O chat guarda as mensagens recentes para
   quem está no mapa receber as novas pelo mesmo polling. O
   player_id é hash do token secreto do aparelho + slot, nunca o
   token em si. */
export const onlinePresence = sqliteTable("online_presence", {
  playerId: text("player_id").primaryKey(),
  name: text("name").notNull(),
  level: integer("level").notNull(),
  area: text("area").notNull(),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  dir: text("dir").notNull(),
  moving: integer("moving").notNull().default(0),
  run: real("run").notNull().default(0),
  gender: text("gender").notNull(),
  hair: text("hair").notNull(),
  outfit: text("outfit").notNull(),
  vocation: text("vocation").notNull(),
  style: text("style").notNull(),
  equipped: text("equipped").notNull().default("{}"),
  mounted: integer("mounted").notNull().default(0),
  /* qual montaria o jogador escolheu: "raposa" ou "leao" */
  mountKind: text("mount_kind").notNull().default("raposa"),
  attacking: integer("attacking").notNull().default(0),
  hp: integer("hp").notNull().default(1),
  maxHp: integer("max_hp").notNull().default(1),
  /* casamento (teste): quantos slots das bags estão ocupados
     (para o pedido de casamento saber se o inventário dos dois
     cabe junto) e o nome do cônjuge, se tiver — só para a lista
     Online mostrar quem já é casado */
  bagSlots: integer("bag_slots").notNull().default(0),
  spouseName: text("spouse_name").notNull().default(""),
  /* acompanhante escolhido (troca em Herói > Mascote): "caua"
     (Cauã jr, o de sempre), "goblin" (Goblin Feiticeiro) ou
     "nenhum" — os outros jogadores veem o mascote seguindo o
     dono no mapa. pet_x/pet_y = -1 em versão antiga, sem
     posição do acompanhante (aí ele não é desenhado). */
  companionKind: text("companion_kind").notNull().default("caua"),
  petX: integer("pet_x").notNull().default(-1),
  petY: integer("pet_y").notNull().default(-1),
  petDir: text("pet_dir").notNull().default("down"),
  petMoving: integer("pet_moving").notNull().default(0),
  petAttacking: integer("pet_attacking").notNull().default(0),
  updatedAt: integer("updated_at").notNull(),
});

/* Casamento entre jogadores online (versão teste): pedido com
   aceite, depois os dois mandam o inventário atual e o servidor
   soma tudo num pool compartilhado só (ouro + bag de mão +
   mochila; equipamentos vestidos continuam pessoais e não
   entram). Cada mudança de ouro/item de um dos dois sincroniza
   o pool com versão; o outro adota na próxima consulta. No
   divórcio o servidor divide o pool meio a meio e guarda a
   parte de cada um como acerto (settlement) até o aparelho
   daquela pessoa abrir o jogo e receber — mesmo se ela estiver
   offline na hora do divórcio. player_id é o mesmo hash do
   token do aparelho + slot da presença; hero_id separa os
   personagens do mesmo slot. */
export const marriageProposals = sqliteTable("marriage_proposals", {
  id: text("id").primaryKey(),
  fromPlayer: text("from_player").notNull(),
  toPlayer: text("to_player").notNull(),
  fromHero: text("from_hero").notNull(),
  fromName: text("from_name").notNull(),
  status: text("status", { enum: ["pending", "accepted", "declined", "expired", "cancelled"] })
    .notNull().default("pending"),
  marriageId: text("marriage_id"),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const marriages = sqliteTable("marriages", {
  id: text("id").primaryKey(),
  playerA: text("player_a").notNull(),
  playerB: text("player_b").notNull(),
  heroA: text("hero_a").notNull(),
  heroB: text("hero_b").notNull(),
  nameA: text("name_a").notNull(),
  nameB: text("name_b").notNull(),
  status: text("status", { enum: ["pending_merge", "active", "divorced", "cancelled"] })
    .notNull().default("pending_merge"),
  /* inventário compartilhado (JSON do SharedPool) e a versão
     dele: cada sincronização aceita sobe a versão */
  pool: text("pool").notNull().default("{}"),
  version: integer("version").notNull().default(0),
  /* última sincronização aplicada de cada lado (id + versão
     base): reenvio da mesma sincronização não aplica a
     diferença de novo — sem isso, matar mob casado somava o
     ouro duas vezes quando a resposta se perdia ou a consulta
     do cônjuge chegava no meio */
  lastSyncA: text("last_sync_a").notNull().default(""),
  lastSyncB: text("last_sync_b").notNull().default(""),
  lastSyncBaseA: integer("last_sync_base_a").notNull().default(-1),
  lastSyncBaseB: integer("last_sync_base_b").notNull().default(-1),
  /* pool de cada um esperando o outro para somar no casamento */
  mergeA: text("merge_a"),
  mergeB: text("merge_b"),
  /* parte de cada um no divórcio (JSON), até o aparelho receber */
  settlementA: text("settlement_a"),
  settlementB: text("settlement_b"),
  claimedA: integer("claimed_a").notNull().default(0),
  claimedB: integer("claimed_b").notNull().default(0),
  /* motivo do cancelamento (ex.: bags não cabem juntas) */
  reason: text("reason").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

/* Amizade entre jogadores online (versão teste): tocar num
   jogador abre o menu (Adicionar amigo / Ver perfil / Casar).
   O pedido precisa de aceite da outra pessoa; aceitando, vira
   amizade dos dois personagens (hero_a/hero_b) e aparece na
   lista de amigos dos dois, com online/nível/área vindos da
   presença. player_id é o mesmo hash do token do aparelho +
   slot da presença/casamento. Amigo NPC é local, no save do
   personagem (hero.npcFriends), e não passa por aqui. */
export const friendRequests = sqliteTable("friend_requests", {
  id: text("id").primaryKey(),
  fromPlayer: text("from_player").notNull(),
  toPlayer: text("to_player").notNull(),
  fromHero: text("from_hero").notNull(),
  fromName: text("from_name").notNull(),
  toName: text("to_name").notNull().default(""),
  status: text("status", { enum: ["pending", "accepted", "declined", "expired", "cancelled"] })
    .notNull().default("pending"),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const friendships = sqliteTable("friendships", {
  id: text("id").primaryKey(),
  playerA: text("player_a").notNull(),
  playerB: text("player_b").notNull(),
  heroA: text("hero_a").notNull(),
  heroB: text("hero_b").notNull(),
  nameA: text("name_a").notNull(),
  nameB: text("name_b").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const onlineChat = sqliteTable("online_chat", {
  id: text("id").primaryKey(),
  playerId: text("player_id").notNull(),
  name: text("name").notNull(),
  level: integer("level").notNull(),
  area: text("area").notNull(),
  text: text("text").notNull(),
  at: integer("at").notNull(),
});
