/* Mascote / acompanhante do herói (pedido de Leo): dá para TROCAR
   quem acompanha — Cauã jr (o de sempre, continua no jogo),
   Goblin Feiticeiro (novo, ataca de longe) ou Nenhum. Só um
   acompanha por vez e a escolha fica salva no personagem;
   save antigo continua com o Cauã jr, sem mudança forçada.

   O Goblin Feiticeiro é desenhado parte por parte no código
   (pernas, manto, braços, orelhas, chapéu pontudo e cajado com
   cristal), nas cores do goblin que já existe no jogo
   (revisado-monstro_04_goblin.png: pele verde, olhos vermelhos),
   com chapéu/manto roxos de feiticeiro por cima. Andando, a
   passada sai da distância realmente percorrida (walkPhase do
   App: 1 pose a cada 16px, ciclo de 4 por bloco), igual ao
   herói e ao Cauã jr — perna alternando de verdade nas quatro
   direções, sem deslizar; parado, pernas juntas. */
import type { Dir } from "./game";

/* Mascotes com progressão própria (pedido de Leo): cada um sobe
   de nível ganhando 70% do XP do monstro morto enquanto está
   acompanhando, com dano/defesa/HP crescendo por nível, e cada
   um dá um bônus único em % para o dono enquanto acompanha.
   Cauã jr continua sendo o parceiro de party de sempre (nível
   igual ao do herói, sem bônus) e Nenhum é andar sozinho. */
export type PetKind =
  | "goblin" | "slime" | "raposinha" | "lobinho" | "gatinho" | "dragaozinho";
export type AcompanhanteKind = "caua" | PetKind | "nenhum";

export const PET_KINDS: PetKind[] = [
  "goblin", "slime", "raposinha", "lobinho", "gatinho", "dragaozinho",
];
export const isPetKind = (kind: unknown): kind is PetKind =>
  typeof kind === "string" && (PET_KINDS as string[]).includes(kind);
export const isAcompanhanteKind = (kind: unknown): kind is AcompanhanteKind =>
  kind === "caua" || kind === "nenhum" || isPetKind(kind);

export const ACOMPANHANTE_NAMES: Record<AcompanhanteKind, string> = {
  caua: "Cauã jr",
  goblin: "Goblin Feiticeiro",
  slime: "Slime de Estimação",
  raposinha: "Raposinha",
  lobinho: "Lobinho",
  gatinho: "Gatinho",
  dragaozinho: "Dragãozinho",
  nenhum: "Nenhum",
};

/** Bônus único de cada mascote para o dono, em %. */
export type PetBonusKind = "dano" | "drop" | "ouro" | "defesa" | "xp" | "vida";
export interface PetDef {
  bonus: PetBonusKind;
  /** % no nível 1, +bonusPerLevel por nível, até bonusCap */
  bonusBase: number; bonusPerLevel: number; bonusCap: number;
  /** ataca de longe (2 a 4 blocos) ou corpo a corpo (1 bloco) */
  ranged: boolean; rangeBlocks: number; attackMs: number;
  baseHp: number; hpPerLevel: number;
  baseDef: number; defPerLevel: number;
  baseDmg: number; dmgPerLevel: number;
  color: string;
  /** o que ele faz, em uma frase para o menu */
  desc: string;
  speech: string[];
}
export const PET_DEFS: Record<PetKind, PetDef> = {
  goblin: {
    bonus: "dano", bonusBase: 10, bonusPerLevel: 1, bonusCap: 20,
    ranged: true, rangeBlocks: 4, attackMs: 1700,
    baseHp: 55, hpPerLevel: 12, baseDef: 2, defPerLevel: 1.5,
    baseDmg: 7, dmgPerLevel: 2, color: "#d8b4fe",
    desc: "Atira magia roxa de longe, de 2 a 4 blocos, no monstro que você está atacando.",
    speech: [
      "Grr! Magia pronta, chefe!", "Eu atiro de longe, chefe!",
      "Cristal brilhando... bora!", "Ninguém encosta em você!",
      "Feitiço carregado, chefe!",
    ],
  },
  slime: {
    bonus: "drop", bonusBase: 15, bonusPerLevel: 1, bonusCap: 25,
    ranged: false, rangeBlocks: 1, attackMs: 1500,
    baseHp: 70, hpPerLevel: 14, baseDef: 4, defPerLevel: 2,
    baseDmg: 5, dmgPerLevel: 2, color: "#7dff8a",
    desc: "Pula no monstro encostado e fareja item escondido: a chance de drop dos monstros aumenta.",
    speech: ["Bloop! Bloop!", "Pula, pula, pula!", "Achei um cheirinho de item!", "Bloop bloop!"],
  },
  raposinha: {
    bonus: "ouro", bonusBase: 15, bonusPerLevel: 1, bonusCap: 25,
    ranged: false, rangeBlocks: 1, attackMs: 1100,
    baseHp: 50, hpPerLevel: 10, baseDef: 2, defPerLevel: 1.5,
    baseDmg: 6, dmgPerLevel: 2, color: "#ffb02e",
    desc: "Morde rápido encostada e junta as moedinhas: o ouro dos monstros aumenta.",
    speech: ["Au! Bora, chefe!", "Cheirinho de ouro!", "Rápida que nem o vento!", "Au au!"],
  },
  lobinho: {
    bonus: "defesa", bonusBase: 12, bonusPerLevel: 1, bonusCap: 22,
    ranged: false, rangeBlocks: 1, attackMs: 1300,
    baseHp: 65, hpPerLevel: 13, baseDef: 3, defPerLevel: 2,
    baseDmg: 7, dmgPerLevel: 2, color: "#bfe8ff",
    desc: "Morde encostado e protege você: o dano que você recebe diminui.",
    speech: ["Auuu! Tô de guarda!", "Ninguém morde meu chefe!", "Grr... pronto!", "Auuu!"],
  },
  gatinho: {
    bonus: "xp", bonusBase: 12, bonusPerLevel: 1, bonusCap: 22,
    ranged: false, rangeBlocks: 1, attackMs: 1000,
    baseHp: 45, hpPerLevel: 9, baseDef: 2, defPerLevel: 1,
    baseDmg: 5, dmgPerLevel: 2, color: "#ffd9a0",
    desc: "Arranha rapidinho encostado e aprende junto: o XP que você ganha de monstro aumenta.",
    speech: ["Miau!", "Ronron... bora!", "Aprendi um truque novo!", "Miau miau!"],
  },
  dragaozinho: {
    bonus: "vida", bonusBase: 12, bonusPerLevel: 1, bonusCap: 22,
    ranged: true, rangeBlocks: 4, attackMs: 1800,
    baseHp: 60, hpPerLevel: 12, baseDef: 3, defPerLevel: 1.5,
    baseDmg: 8, dmgPerLevel: 2, color: "#ff8a70",
    desc: "Cospe fogo de longe, de 2 a 4 blocos, e o calor dele aumenta a sua vida máxima.",
    speech: ["Rawr! Fogo pronto!", "Puff... quentinho!", "Ninguém chega perto!", "Rawr rawr!"],
  },
};

/** Progresso salvo de um mascote (por personagem, por mascote:
    trocar de mascote não apaga o nível dos outros). */
export interface PetProgress { level: number; xp: number; hp: number }
export type PetsProgress = Record<PetKind, PetProgress>;

/** XP para o mascote sair deste nível: curva própria, um pouco
    mais barata que a do herói (64, 118, 184, 262...) porque ele
    ganha só 70% do XP do monstro — sobe um pouco atrás do dono. */
export const petXpNext = (level: number) => {
  const n = Math.max(0, Math.floor(level) - 1);
  return 64 + n * 48 + n * n * 6;
};
/** XP que o mascote ganha de um monstro morto: 70% do XP dele,
    arredondado para baixo (slime de 8 XP dá 5 para o mascote). */
export const petXpGain = (monsterXp: number) =>
  Math.max(0, Math.floor(monsterXp * 0.7));
export const petMaxHp = (kind: PetKind, level: number) =>
  PET_DEFS[kind].baseHp + (Math.max(1, Math.floor(level)) - 1) * PET_DEFS[kind].hpPerLevel;
export const petDefense = (kind: PetKind, level: number) =>
  Math.floor(PET_DEFS[kind].baseDef
    + (Math.max(1, Math.floor(level)) - 1) * PET_DEFS[kind].defPerLevel);
/** faixa de dano do golpe do mascote (base até base+4) */
export const petDamageRange = (kind: PetKind, level: number): [number, number] => {
  const base = PET_DEFS[kind].baseDmg
    + (Math.max(1, Math.floor(level)) - 1) * PET_DEFS[kind].dmgPerLevel;
  return [base, base + 4];
};
/** % do bônus único neste nível (cresce 1% por nível até o teto) */
export const petBonusPct = (kind: PetKind, level: number) => {
  const def = PET_DEFS[kind];
  return Math.min(def.bonusCap,
    def.bonusBase + (Math.max(1, Math.floor(level)) - 1) * def.bonusPerLevel);
};
export const petBonusLabel = (kind: PetKind, level: number) => {
  const pct = petBonusPct(kind, level);
  switch (PET_DEFS[kind].bonus) {
    case "dano": return `+${pct}% de dano do dono`;
    case "drop": return `+${pct}% de chance de drop`;
    case "ouro": return `+${pct}% de ouro de monstro`;
    case "defesa": return `+${pct}% de defesa do dono`;
    case "xp": return `+${pct}% de XP do dono`;
    case "vida": return `+${pct}% de vida máxima do dono`;
  }
};
export const defaultPetProgress = (kind: PetKind): PetProgress =>
  ({ level: 1, xp: 0, hp: petMaxHp(kind, 1) });
export const defaultPetsProgress = (): PetsProgress => ({
  goblin: defaultPetProgress("goblin"),
  slime: defaultPetProgress("slime"),
  raposinha: defaultPetProgress("raposinha"),
  lobinho: defaultPetProgress("lobinho"),
  gatinho: defaultPetProgress("gatinho"),
  dragaozinho: defaultPetProgress("dragaozinho"),
});
const clampPetInt = (n: unknown, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : fallback;
/** Lê o progresso salvo de um mascote sem quebrar save antigo:
    sem campo, começa nível 1; XP acima da curva vira nível;
    HP fica entre 0 e o máximo do nível. fallbackHp é o HP do
    acompanhante compartilhado do save antigo (só para o goblin,
    que era o mascote de antes, não nascer machucado à toa). */
export function normalizePetProgress(
  raw: unknown, kind: PetKind, fallbackHp?: number,
): PetProgress {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<PetProgress>;
  let level = Math.max(1, clampPetInt(r.level, 1));
  let xp = Math.max(0, clampPetInt(r.xp, 0));
  while (xp >= petXpNext(level)) { xp -= petXpNext(level); level++; }
  const max = petMaxHp(kind, level);
  const hpRaw = clampPetInt(r.hp, fallbackHp ?? max);
  return { level, xp, hp: Math.max(0, Math.min(max, hpRaw)) };
}
export function normalizePetsProgress(
  raw: unknown, legacyKind: AcompanhanteKind, legacyHp: number,
): PetsProgress {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<PetKind, unknown>>;
  const out = defaultPetsProgress();
  for (const kind of PET_KINDS) {
    out[kind] = normalizePetProgress(
      r[kind], kind,
      r[kind] === undefined && legacyKind === kind ? legacyHp : undefined,
    );
  }
  return out;
}
/** Soma XP ao mascote: sobe de nível quantas vezes couber e
    cura inteiro ao subir. Devolve o progresso novo e quantos
    níveis subiu (0 = só juntou XP). */
export function applyPetXp(
  kind: PetKind, prog: PetProgress, gain: number,
): { progress: PetProgress; levelsGained: number } {
  let { level, xp, hp } = prog;
  xp += Math.max(0, Math.floor(gain));
  let levelsGained = 0;
  while (xp >= petXpNext(level)) {
    xp -= petXpNext(level); level++; levelsGained++;
  }
  if (levelsGained > 0) hp = petMaxHp(kind, level);
  return { progress: { level, xp, hp }, levelsGained };
}

/** Perda de XP ao cair em combate (regra de Leo: "se o pet
    morrer perde xp"): 10% do XP já juntado NESTE nível,
    arredondado, no mínimo 1 se ele tiver XP no nível, nunca
    abaixo de zero e SEM cair de nível — nível, dano, defesa
    e bônus ficam como estão. Vale uma vez por morte: quem
    chama é só o golpe que zera o HP (mascote já caído não
    apanha de novo até voltar). */
export const PET_DEATH_XP_LOSS_PCT = 10;
export function petDeathXpLoss(prog: PetProgress): number {
  const xp = Math.max(0, Math.floor(prog.xp));
  if (xp <= 0) return 0;
  return Math.min(xp, Math.max(1, Math.round(xp * PET_DEATH_XP_LOSS_PCT / 100)));
}
export function applyPetDeathXpLoss(
  prog: PetProgress,
): { progress: PetProgress; xpLost: number } {
  const xpLost = petDeathXpLoss(prog);
  return {
    progress: { ...prog, xp: Math.max(0, Math.floor(prog.xp) - xpLost) },
    xpLost,
  };
}

export const GOBLIN_IDLE_LINES = [
  "Grr... magia pronta!",
  "Eu atiro de longe, chefe!",
  "Cristal brilhando... bora!",
  "Ninguém encosta em você!",
  "Feitiço carregado, chefe!",
];

type Ctx = CanvasRenderingContext2D;

export interface GoblinDrawOpts {
  /** fase do andar pela distância percorrida (walkPhaseFromDistance) */
  walkPhase?: number;
  moving?: boolean;
  /** 0..1 progresso do golpe de magia; 0/undefined = sem golpe */
  attack?: number;
  /** 0..1 progresso de levando dano */
  hurt?: number;
  /** relógio em segundos (respiração/brilho do cristal parado) */
  time?: number;
  hideShadow?: boolean;
}

/** Desenha o Goblin Feiticeiro com os pés em (cx, feetY).
    `u` é a mesma escala dos personagens do mapa (charMapScale):
    o goblin fica um pouco menor que o herói, como mascote. */
export function drawGoblinFeiticeiro(
  ctx: Ctx, cx: number, feetY: number, u: number, dir: Dir,
  opts: GoblinDrawOpts = {},
) {
  const s = u;
  const moving = !!opts.moving;
  const phase = opts.walkPhase ?? 0;
  const time = opts.time ?? 0;
  const atk = opts.attack && opts.attack > 0 ? Math.min(1, opts.attack) : 0;
  const raise = atk > 0 ? Math.sin(atk * Math.PI) : 0;
  const hurt = opts.hurt && opts.hurt > 0 ? Math.min(1, opts.hurt) : 0;
  /* passada: contato (pernas abertas) no centro do bloco,
     passagem (pernas juntas) no meio do caminho — o mesmo
     ritmo do herói, então o pé não arrasta no chão */
  const split = moving ? Math.cos((phase - 0.5) * Math.PI / 2) : 0;
  const bob = moving
    ? -Math.abs(Math.sin((phase - 0.5) * Math.PI / 2)) * 2.2
    : Math.sin(time * 2.1) * 0.7;
  const side = dir === "left" || dir === "right";
  const sign = dir === "left" ? -1 : 1;
  const back = dir === "up";
  /* golpe: inclina para o alvo e levanta o cajado; dano: recua */
  const leanX = (side ? sign * 3.2 : 0) * raise - (side ? sign * 2.4 : 0) * Math.sin(hurt * Math.PI);
  const leanY = (dir === "down" ? 2.2 : dir === "up" ? -2.2 : 0) * raise;

  const X = (v: number) => cx + (v + leanX) * s;
  const Y = (v: number) => feetY + (v + bob + leanY) * s;
  const OUT = "#1d1420";
  const SKIN = "#6db954";
  const SKIN_D = "#4c8a38";
  const SKIN_L = "#93d977";
  const ROBE = "#5b3a8e";
  const ROBE_D = "#402668";
  const ROBE_L = "#7a52b5";
  const TRIM = "#2ee6c8";
  const GOLD = "#e8b34b";

  ctx.save();
  if (hurt > 0) ctx.filter = "brightness(1.85) saturate(0.35)";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const poly = (pts: [number, number][], fill: string, lw = 2) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(X(px), Y(py));
      else ctx.lineTo(X(px), Y(py));
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = lw * s;
    ctx.stroke();
  };
  const ellipse = (ex: number, ey: number, rx: number, ry: number, fill: string, lw = 2) => {
    ctx.beginPath();
    ctx.ellipse(X(ex), Y(ey), rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (lw > 0) {
      ctx.strokeStyle = OUT;
      ctx.lineWidth = lw * s;
      ctx.stroke();
    }
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, lw: number) => {
    ctx.beginPath();
    ctx.moveTo(X(x1), Y(y1));
    ctx.lineTo(X(x2), Y(y2));
    ctx.strokeStyle = color;
    ctx.lineWidth = lw * s;
    ctx.stroke();
  };

  /* sombra no chão (não balança com o corpo) */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 2.5 * s, 17 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ----- pernas e botas (embaixo do manto curto) ----- */
  const leg = (hipX: number, footX: number, footY: number, dark: boolean) => {
    line(hipX, -15, footX, footY - 3.4, dark ? "#3a2a4e" : "#4c3866", 6.4);
    /* bota apontando para onde anda */
    const toe = side ? sign * 4.6 : 2.6;
    poly([
      [footX - 3.4, footY - 4.6], [footX + 3.4, footY - 4.6],
      [footX + 3.4 + (side ? toe - 2.6 : 0), footY - 0.6],
      [footX - 3.4, footY - 0.6],
    ], dark ? "#2b1c10" : "#4a3220", 1.7);
    if (!side) {
      poly([[footX - 3.4, footY - 4.6], [footX + 3.4 + toe * 0.4, footY - 4.6],
        [footX + 3.4 + toe * 0.4, footY - 2.6], [footX - 3.4, footY - 2.6]],
        dark ? "#3d2817" : "#5d4028", 1.2);
    }
  };
  if (side) {
    /* perfil: uma perna na frente, outra atrás, alternando */
    const fwd = sign * split * 9;
    const liftF = Math.max(0, -split) * 3.4;
    const liftB = Math.max(0, split) * 3.4;
    leg(-sign * 2.5, -fwd, -liftB, true);
    leg(sign * 2.5, fwd, -liftF, false);
  } else {
    /* frente/costas: passo alterna levantando uma bota por vez */
    const liftL = Math.max(0, split) * 3.6;
    const liftR = Math.max(0, -split) * 3.6;
    leg(-6, -6.4 - Math.abs(split) * 1.2, -liftL, false);
    leg(6, 6.4 + Math.abs(split) * 1.2, -liftR, true);
  }

  /* ----- manto de feiticeiro ----- */
  const hemSway = side ? -sign * split * 1.6 : split * 1.1;
  const robeHalfTop = side ? 9.5 : 12.5;
  const robeHalfHem = side ? 12.5 : 16;
  poly([
    [-robeHalfTop, -42], [robeHalfTop, -42],
    [robeHalfHem + hemSway, -11], [robeHalfHem * 0.45 + hemSway, -8.6],
    [-robeHalfHem * 0.45 + hemSway, -8.6], [-robeHalfHem + hemSway, -11],
  ], ROBE);
  /* sombra lateral do manto */
  poly([
    [robeHalfTop * 0.35, -42], [robeHalfTop, -42],
    [robeHalfHem + hemSway, -11], [robeHalfHem * 0.45 + hemSway, -8.6],
    [robeHalfTop * 0.1, -10],
  ], ROBE_D, 0);
  /* barra turquesa */
  line(-robeHalfHem + hemSway + 1, -12.6, robeHalfHem + hemSway - 1, -12.6, TRIM, 2.6);
  /* cinto com fivela */
  line(-robeHalfTop - 1.6, -27, robeHalfTop + 1.6, -27, "#4a3220", 4.6);
  if (!back) {
    poly([[-3.2, -29.4], [3.2, -29.4], [3.2, -24.6], [-3.2, -24.6]], GOLD, 1.5);
    /* gola em V turquesa + gema */
    if (!side) {
      poly([[-7.5, -42.5], [0, -34.5], [7.5, -42.5], [4.6, -43.4], [0, -38], [-4.6, -43.4]], TRIM, 1.4);
      ellipse(0, -35.6, 2.7, 3.4, "#c77dff", 1.4);
      ellipse(-0.8, -36.8, 0.9, 1.2, "#f3e8ff", 0);
    } else {
      line(sign * 2, -42.5, sign * 8.6, -37, TRIM, 2.6);
      ellipse(sign * 5.6, -37.6, 2.4, 3, "#c77dff", 1.3);
    }
  } else {
    /* costas: lua dourada bordada no manto */
    ctx.beginPath();
    ctx.arc(X(0), Y(-33), 5.4 * s, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(X(2.6), Y(-33), 4.4 * s, Math.PI * 1.6, Math.PI * 0.4, true);
    ctx.closePath();
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();
  }

  /* ----- braço livre (balança ao andar) ----- */
  const armSwing = moving ? split * 4.4 : Math.sin(time * 2.1) * 0.8;
  if (side) {
    /* braço de trás, mais escuro, atrás do manto já desenhado:
       manga + mão verde balançando ao contrário da perna */
    const hx = -sign * (8 + armSwing * 0.7);
    line(-sign * 6, -39, hx, -26, ROBE_D, 7);
    ellipse(hx, -24.6, 3.4, 3.6, SKIN_D, 1.6);
  } else {
    const hx = -15.5 + armSwing * 0.5;
    line(-11, -39, hx, -27, ROBE_D, 7.4);
    ellipse(hx, -25.4, 3.6, 3.8, SKIN, 1.6);
    /* garra zinha */
    line(hx - 2, -22.6, hx - 3, -20.4, SKIN_L, 1.8);
    line(hx + 0.6, -22.2, hx + 0.4, -19.8, SKIN_L, 1.8);
  }

  /* ----- cabeça de goblin ----- */
  const headY = -53;
  if (side) {
    /* orelha comprida para trás */
    poly([
      [-sign * 6, headY - 5], [-sign * 21, headY - 10.5],
      [-sign * 19, headY - 3.4], [-sign * 7, headY + 1.5],
    ], SKIN_D);
    poly([
      [-sign * 8, headY - 4.6], [-sign * 17.5, headY - 8.6],
      [-sign * 16, headY - 4.2], [-sign * 8.4, headY - 0.6],
    ], "#d98a9e", 1.1);
    ellipse(sign * 1.5, headY, 11.5, 11, SKIN);
    /* focinho/nariz apontando para frente */
    poly([
      [sign * 9, headY - 1], [sign * 16.5, headY + 2.6],
      [sign * 10.5, headY + 5.4], [sign * 7.5, headY + 3],
    ], SKIN_L, 1.7);
    /* olho vermelho de perfil + sobrancelha */
    ellipse(sign * 5.6, headY - 2.6, 2.5, 3.1, "#fff7e8", 1.4);
    ellipse(sign * 6.4, headY - 2.4, 1.5, 2.2, "#c81e2b", 0);
    ellipse(sign * 6.7, headY - 3.2, 0.6, 0.8, "#ffffff", 0);
    line(sign * 2.4, headY - 7.4, sign * 8.6, headY - 6.2, "#2e4a22", 2.4);
    /* boca com presa */
    line(sign * 4.5, headY + 7.6, sign * 12.5, headY + 6.4, "#2e4a22", 2.2);
    poly([[sign * 10.6, headY + 6.8], [sign * 12.8, headY + 6.5], [sign * 11.8, headY + 10.4]], "#ffffff", 1.2);
    /* bochecha */
    ellipse(sign * 2.4, headY + 4.6, 3.4, 2.4, "rgba(232,120,110,0.5)", 0);
  } else {
    /* orelhas compridas dos dois lados */
    for (const eSign of [-1, 1]) {
      poly([
        [eSign * 9, headY - 6], [eSign * 24.5, headY - 11.5],
        [eSign * 22.5, headY - 3.6], [eSign * 10, headY + 1],
      ], eSign < 0 ? SKIN_D : SKIN);
      poly([
        [eSign * 11.5, headY - 5.4], [eSign * 20.5, headY - 9.4],
        [eSign * 19.4, headY - 4.6], [eSign * 11.8, headY - 1],
      ], "#d98a9e", 1.1);
    }
    ellipse(0, headY, 13, 11.6, SKIN);
    ellipse(-4.5, headY - 5, 6.5, 4.6, SKIN_L, 0);
    if (!back) {
      /* olhos vermelhos grandes */
      for (const eSign of [-1, 1]) {
        ellipse(eSign * 5.2, headY - 1.8, 3.1, 3.8, "#fff7e8", 1.5);
        ellipse(eSign * 5.2, headY - 1.4, 1.8, 2.7, "#c81e2b", 0);
        ellipse(eSign * 5.8, headY - 2.6, 0.7, 0.9, "#ffffff", 0);
        line(eSign * 2.2, headY - 7.6, eSign * 8.4, headY - 6.4, "#2e4a22", 2.5);
      }
      /* narizinho + boca com duas presas */
      poly([[-2.2, headY + 2.2], [2.2, headY + 2.2], [0, headY + 5.2]], SKIN_D, 1.3);
      ctx.beginPath();
      ctx.arc(X(0), Y(headY + 5.4), 6.4 * s, Math.PI * 0.14, Math.PI * 0.86);
      ctx.strokeStyle = "#2e4a22";
      ctx.lineWidth = 2.3 * s;
      ctx.stroke();
      poly([[-5.6, headY + 7.2], [-3.2, headY + 7.8], [-4.6, headY + 11]], "#ffffff", 1.2);
      poly([[3.2, headY + 7.8], [5.6, headY + 7.2], [4.6, headY + 11]], "#ffffff", 1.2);
      ellipse(-8.6, headY + 4.4, 3.2, 2.2, "rgba(232,120,110,0.5)", 0);
      ellipse(8.6, headY + 4.4, 3.2, 2.2, "rgba(232,120,110,0.5)", 0);
    } else {
      /* costas da cabeça: tufo de cabelo escuro sob o chapéu */
      poly([[-8, headY - 2], [8, headY - 2], [6, headY + 8.6], [2.6, headY + 5.4],
        [0, headY + 9.4], [-2.6, headY + 5.4], [-6, headY + 8.6]], "#2e4a22", 1.6);
    }
  }

  /* ----- chapéu pontudo de feiticeiro ----- */
  const hatTilt = (moving ? split * 1.1 : Math.sin(time * 2.1) * 0.5)
    + (side ? sign * raise * 2 : 0);
  const brimY = headY - 9.6;
  /* cone torto com a ponta caída */
  poly([
    [-11.5 + hatTilt * 0.3, brimY + 0.6],
    [-6.5 + hatTilt, brimY - 13],
    [1.5 + hatTilt * 1.7, brimY - 23.5],
    [10.5 + hatTilt * 2.1, brimY - 19.5],
    [7.6 + hatTilt, brimY - 11],
    [11.5 + hatTilt * 0.3, brimY + 0.6],
  ], ROBE);
  poly([
    [1.5 + hatTilt * 1.7, brimY - 23.5],
    [10.5 + hatTilt * 2.1, brimY - 19.5],
    [7.6 + hatTilt, brimY - 11],
    [3 + hatTilt, brimY - 12.5],
  ], ROBE_D, 0);
  /* faixa dourada + estrela */
  line(-10.6 + hatTilt * 0.4, brimY - 2.6, 10.6 + hatTilt * 0.4, brimY - 2.6, GOLD, 3.6);
  if (!back) {
    const starX = (side ? sign * 4.5 : 0) + hatTilt;
    const starY = brimY - 9.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rad = (i % 2 === 0 ? 3.6 : 1.6) * s;
      const px2 = X(starX) + Math.cos(ang) * rad;
      const py2 = Y(starY) + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px2, py2);
      else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffe27a";
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
  }
  /* aba do chapéu */
  ellipse(hatTilt * 0.3, brimY + 0.8, side ? 16.5 : 19, 4.4, ROBE_D);
  ellipse(hatTilt * 0.3, brimY - 0.2, side ? 16.5 : 19, 3.6, ROBE_L, 0);

  /* ----- braço do cajado + cajado com cristal ----- */
  const staffSide = side ? sign : 1;
  const handX = staffSide * (side ? 13.5 : 16.5);
  const handY = -27 - raise * 9 + (moving ? -split * 1.6 : 0);
  const staffTopX = handX + staffSide * (2.6 + raise * 3.4);
  const staffTopY = handY - 27 - raise * 5;
  const staffBotX = handX - staffSide * 3.2;
  const staffBotY = -3.5 - raise * 7;
  /* manga até a mão */
  line(staffSide * (side ? 6.5 : 11), -39, handX, handY + 2.5, ROBE, 7.6);
  /* cajado de madeira */
  line(staffBotX, staffBotY, staffTopX, staffTopY + 4, "#6b4423", 4.4);
  line(staffBotX, staffBotY, staffTopX, staffTopY + 4, "#8a5a30", 1.9);
  /* mão verde segurando */
  ellipse(handX, handY, 3.7, 3.9, SKIN, 1.6);
  /* garras de madeira segurando o cristal */
  line(staffTopX, staffTopY + 5, staffTopX - 4.6, staffTopY - 2.5, "#6b4423", 3);
  line(staffTopX, staffTopY + 5, staffTopX + 4.6, staffTopY - 2.5, "#6b4423", 3);
  /* cristal roxo brilhante (pulsa parado, explode no golpe) */
  const glow = 0.55 + 0.45 * Math.sin(time * 3.4) + raise * 1.5;
  const glowR = (7.5 + glow * 3.4) * s;
  const grad = ctx.createRadialGradient(
    X(staffTopX), Y(staffTopY - 3), 1, X(staffTopX), Y(staffTopY - 3), glowR,
  );
  grad.addColorStop(0, `rgba(230,200,255,${0.75 + raise * 0.25})`);
  grad.addColorStop(0.45, "rgba(169,93,255,0.5)");
  grad.addColorStop(1, "rgba(124,58,237,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(X(staffTopX), Y(staffTopY - 3), glowR, 0, Math.PI * 2);
  ctx.fill();
  poly([
    [staffTopX, staffTopY - 10.5], [staffTopX + 4.4, staffTopY - 3],
    [staffTopX, staffTopY + 3.6], [staffTopX - 4.4, staffTopY - 3],
  ], "#a95dff", 1.7);
  poly([
    [staffTopX, staffTopY - 10.5], [staffTopX + 4.4, staffTopY - 3],
    [staffTopX, staffTopY - 1.2],
  ], "#e6c8ff", 0);
  /* faíscas do golpe */
  if (raise > 0.25) {
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + atk * 4.5;
      const dist = 9 + raise * 7;
      ellipse(
        staffTopX + Math.cos(ang) * dist,
        staffTopY - 3 + Math.sin(ang) * dist * 0.8,
        1.5, 1.5, i % 2 ? "#2ee6c8" : "#e6c8ff", 0,
      );
    }
  }

  ctx.restore();
}

/* Gatinho e Dragãozinho desenhados parte por parte no mesmo
   estilo do Goblin Feiticeiro (não há arte deles no jogo):
   passada pela distância percorrida, ataque avançando e
   recuo ao levar dano, nas quatro direções. Slime, Raposinha
   e Lobinho reaproveitam as artes que já existem no jogo
   (drawMonster/drawMount no App). */
function petCanvas(
  ctx: Ctx, cx: number, feetY: number, u: number, dir: Dir,
  opts: GoblinDrawOpts,
) {
  const s = u;
  const moving = !!opts.moving;
  const phase = opts.walkPhase ?? 0;
  const time = opts.time ?? 0;
  const atk = opts.attack && opts.attack > 0 ? Math.min(1, opts.attack) : 0;
  const raise = atk > 0 ? Math.sin(atk * Math.PI) : 0;
  const hurt = opts.hurt && opts.hurt > 0 ? Math.min(1, opts.hurt) : 0;
  const split = moving ? Math.cos((phase - 0.5) * Math.PI / 2) : 0;
  const bob = moving
    ? -Math.abs(Math.sin((phase - 0.5) * Math.PI / 2)) * 2.4
    : Math.sin(time * 2.4) * 0.7;
  const side = dir === "left" || dir === "right";
  const sign = dir === "left" ? -1 : 1;
  const back = dir === "up";
  const leanX = ((side ? sign * 4.5 : 0) * raise)
    - ((side ? sign * 3 : 0) * Math.sin(hurt * Math.PI));
  const leanY = (dir === "down" ? 3 : dir === "up" ? -3 : 0) * raise;
  const X = (v: number) => cx + (v + leanX) * s;
  const Y = (v: number) => feetY + (v + bob + leanY) * s;
  const OUT = "#1d1420";
  ctx.save();
  if (hurt > 0) ctx.filter = "brightness(1.85) saturate(0.35)";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const poly = (pts: [number, number][], fill: string, lw = 2) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(X(px), Y(py));
      else ctx.lineTo(X(px), Y(py));
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = lw * s;
    ctx.stroke();
  };
  const ellipse = (ex: number, ey: number, rx: number, ry: number, fill: string, lw = 2) => {
    ctx.beginPath();
    ctx.ellipse(X(ex), Y(ey), rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (lw > 0) {
      ctx.strokeStyle = OUT;
      ctx.lineWidth = lw * s;
      ctx.stroke();
    }
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, lw: number) => {
    ctx.beginPath();
    ctx.moveTo(X(x1), Y(y1));
    ctx.lineTo(X(x2), Y(y2));
    ctx.strokeStyle = color;
    ctx.lineWidth = lw * s;
    ctx.stroke();
  };
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 2.5 * s, 16 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return { s, moving, phase, time, atk, raise, hurt, split, side, sign, back, X, Y, poly, ellipse, line };
}

/** Gatinho laranja de coleira azul: corpo baixinho, rabo
    levantado balançando, orelhas pontudas e patinhas
    alternando ao andar; no golpe avança com a patinha. */
export function drawGatinho(
  ctx: Ctx, cx: number, feetY: number, u: number, dir: Dir,
  opts: GoblinDrawOpts = {},
) {
  const p = petCanvas(ctx, cx, feetY, u, dir, opts);
  const { side, sign, back, split, moving, time, raise } = p;
  const FUR = "#e8913a"; const FUR_D = "#c96f24";
  const CREAM = "#fff3e0";
  /* rabo levantado com a ponta creme, balançando */
  const tailSway = Math.sin(time * 3.2 + (moving ? split * 1.4 : 0)) * 3.4;
  const tailBaseX = side ? -sign * 13 : -10;
  p.line(tailBaseX, -16, tailBaseX + (side ? -sign * 6 : -5) + tailSway * 0.4, -30, FUR_D, 6.4);
  p.line(tailBaseX + (side ? -sign * 6 : -5) + tailSway * 0.4, -30,
    tailBaseX + (side ? -sign * 4 : -2) + tailSway, -40, FUR, 5.6);
  p.ellipse(tailBaseX + (side ? -sign * 4 : -2) + tailSway, -41, 3.4, 3.8, CREAM, 1.6);
  /* patinhas: alternam com a passada; parado, juntinhas */
  const paw = (hx: number, lift: number, dark: boolean) => {
    p.line(hx, -13, hx, -3.4 - lift, dark ? FUR_D : FUR, 6);
    p.ellipse(hx + (side ? sign * 1.6 : 0), -2.4 - lift, 3.6, 2.6, CREAM, 1.5);
  };
  if (side) {
    paw(-sign * 9, Math.max(0, split) * 3.6, true);
    paw(sign * 8, Math.max(0, -split) * 3.6, false);
  } else {
    paw(-7, Math.max(0, split) * 3.4, false);
    paw(7, Math.max(0, -split) * 3.4, true);
  }
  /* corpinho */
  p.ellipse(0, -17, side ? 15 : 13.5, 10.5, FUR);
  p.ellipse(side ? sign * 3 : 0, -13.4, side ? 9.5 : 8.6, 6.4, CREAM, 0);
  /* listrinhas nas costas */
  for (const off of [-6, 0, 6]) {
    p.line(off * (side ? 0.9 : 1), -26.4, off * (side ? 0.9 : 1) + 1.6, -21.6, FUR_D, 2.6);
  }
  /* patinha do golpe levantada */
  if (raise > 0.15) {
    const px = side ? sign * 15 : 12;
    p.line(px * 0.72, -18, px, -24 - raise * 5, FUR, 6);
    p.ellipse(px, -25.4 - raise * 5, 4, 3.6, CREAM, 1.6);
    for (let i = -1; i <= 1; i++) {
      p.line(px + i * 2.4, -28.4 - raise * 5, px + i * 3, -31.6 - raise * 5, "#ffffff", 1.7);
    }
  }
  /* cabeça grande com orelhas pontudas */
  const headX = side ? sign * 12.5 : 0;
  const headY = side ? -27 : -31;
  for (const eSign of side ? [sign] : [-1, 1]) {
    const ex = headX + eSign * (side ? 2.5 : 7.6);
    p.poly([[ex - 4.6, headY - 6.4], [ex + eSign * 1.4, headY - 15.5],
      [ex + 5, headY - 6.8]], FUR, 1.8);
    p.poly([[ex - 2.2, headY - 7.4], [ex + eSign * 1, headY - 12.6],
      [ex + 2.8, headY - 7.6]], "#f2a7b8", 1.1);
  }
  p.ellipse(headX, headY, side ? 10.6 : 12.4, 10.4, FUR);
  p.ellipse(headX + (side ? sign * 3.4 : 0), headY + 4.4, side ? 6.4 : 7.6, 5.2, CREAM, 0);
  if (!back) {
    /* olhos verdes grandes */
    for (const eSign of side ? [sign] : [-1, 1]) {
      const ex = headX + eSign * (side ? 4.6 : 5);
      p.ellipse(ex, headY - 1.4, 2.7, 3.5, "#ffffff", 1.4);
      p.ellipse(ex, headY - 1.1, 1.6, 2.6, "#2e8a4c", 0);
      p.ellipse(ex + 0.6, headY - 2.2, 0.6, 0.8, "#ffffff", 0);
    }
    /* narizinho rosa + boquinha + bigodes */
    const noseX = headX + (side ? sign * 8.6 : 0);
    p.poly([[noseX - 2, headY + 2.6], [noseX + 2, headY + 2.6],
      [noseX, headY + 5.2]], "#e86a8a", 1.2);
    p.line(noseX, headY + 5.2, noseX, headY + 7, "#8a4a1e", 1.7);
    for (const wSign of side ? [sign] : [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        p.line(headX + wSign * 6.4, headY + 3.4 + i * 2.2,
          headX + wSign * 13.6, headY + 2.2 + i * 3.2, "rgba(255,255,255,0.85)", 1.3);
      }
    }
    p.ellipse(headX - (side ? 0 : 8.4), headY + 4, 3, 2.1, "rgba(232,120,110,0.5)", 0);
    if (!side) p.ellipse(headX + 8.4, headY + 4, 3, 2.1, "rgba(232,120,110,0.5)", 0);
  } else {
    /* costas da cabeça: listrinhas */
    for (const off of [-5, 0, 5]) p.line(off, headY - 8.6, off + 1.4, headY - 3.6, FUR_D, 2.6);
  }
  /* coleira azul com guizo dourado */
  p.line(headX - (side ? 6 : 8.6), headY + 9.4, headX + (side ? 8 : 8.6), headY + 9.4, "#2e6fd8", 3.6);
  if (!back) p.ellipse(headX + (side ? sign * 5.4 : 0), headY + 12.6, 2.8, 2.8, "#e8b34b", 1.4);
  ctx.restore();
}

/** Dragãozinho verde de barriga creme e asinhas: cospe fogo
    de longe (chama na boca no golpe), rabo com ponta de
    seta e chifrinhos dourados. */
export function drawDragaozinho(
  ctx: Ctx, cx: number, feetY: number, u: number, dir: Dir,
  opts: GoblinDrawOpts = {},
) {
  const p = petCanvas(ctx, cx, feetY, u, dir, opts);
  const { side, sign, back, split, moving, time, raise } = p;
  const SKIN = "#3fae6a"; const SKIN_D = "#2c7d4c"; const SKIN_L = "#6fd695";
  const BELLY = "#fdf0c8"; const WING = "#e86a5a"; const HORN = "#e8b34b";
  /* rabo comprido com ponta de seta */
  const tailSway = Math.sin(time * 2.8 + (moving ? split * 1.2 : 0)) * 3;
  const tailBaseX = side ? -sign * 10 : -8;
  p.line(tailBaseX, -13, tailBaseX + (side ? -sign * 9 : -7) + tailSway * 0.5, -7, SKIN_D, 7);
  const tipX = tailBaseX + (side ? -sign * 13 : -10) + tailSway;
  p.poly([[tipX, -13.5], [tipX + (side ? -sign * 5 : -4), -6.4],
    [tipX + (side ? sign * 2 : 3.4), -5.4]], WING, 1.7);
  /* asinhas batendo (mais rápido andando) */
  const flap = Math.sin(time * (moving ? 11 : 5.5)) * 4.4;
  for (const wSign of side ? [-sign] : [-1, 1]) {
    const wx = wSign * (side ? 4 : 9);
    p.poly([
      [wx, -34], [wx + wSign * 13, -44 - flap],
      [wx + wSign * 15.5, -35 - flap * 0.7], [wx + wSign * 9.5, -36.4],
      [wx + wSign * 11, -29.5], [wx, -27],
    ], WING, 1.8);
    p.line(wx, -34, wx + wSign * 13, -44 - flap, SKIN_D, 2.4);
  }
  /* perninhas com garrinhas */
  const leg = (hx: number, lift: number, dark: boolean) => {
    p.line(hx, -14, hx, -3.6 - lift, dark ? SKIN_D : SKIN, 7);
    p.ellipse(hx + (side ? sign * 1.8 : 0), -2.6 - lift, 4.2, 2.8, dark ? SKIN_D : SKIN, 1.6);
    for (let i = -1; i <= 1; i++) {
      p.line(hx + i * 2.6 + (side ? sign * 2.6 : 0), -2.2 - lift,
        hx + i * 3.2 + (side ? sign * 4.6 : 0), -0.6 - lift, "#ffffff", 1.6);
    }
  };
  if (side) {
    leg(-sign * 5.5, Math.max(0, split) * 3.6, true);
    leg(sign * 5, Math.max(0, -split) * 3.6, false);
  } else {
    leg(-6.4, Math.max(0, split) * 3.4, false);
    leg(6.4, Math.max(0, -split) * 3.4, true);
  }
  /* corpinho + barriga creme com risquinhos */
  p.ellipse(0, -21, side ? 12 : 13, 14.5, SKIN);
  if (!back) {
    p.ellipse(side ? sign * 3.4 : 0, -18.6, side ? 7.4 : 8.2, 11, BELLY, 1.6);
    for (let i = 0; i < 3; i++) {
      p.line((side ? sign * 3.4 : 0) - 5.4, -24 + i * 5.4,
        (side ? sign * 3.4 : 0) + 5.4, -24 + i * 5.4, "#e3cf9a", 2);
    }
  } else {
    /* espinhos nas costas */
    for (let i = 0; i < 3; i++) {
      p.poly([[-3.4, -33 + i * 8], [0, -38.5 + i * 8], [3.4, -33 + i * 8]], HORN, 1.5);
    }
  }
  /* bracinhos */
  const armSwing = moving ? split * 3.6 : Math.sin(time * 2.4) * 0.8;
  if (side) {
    p.line(sign * 6, -27, sign * (11 + raise * 3), -19 - raise * 4 + armSwing * 0.4, SKIN, 6);
    p.ellipse(sign * (11.6 + raise * 3), -18.4 - raise * 4 + armSwing * 0.4, 3.2, 3.2, SKIN_L, 1.5);
  } else {
    p.line(-11, -27, -15.4 + armSwing * 0.5, -19, SKIN_D, 6.4);
    p.ellipse(-15.8 + armSwing * 0.5, -18.2, 3.4, 3.4, SKIN, 1.5);
    p.line(11, -27, 15.4 - armSwing * 0.5, -19 - raise * 5, SKIN, 6.4);
    p.ellipse(15.8 - armSwing * 0.5, -18.2 - raise * 5, 3.4, 3.4, SKIN_L, 1.5);
  }
  /* cabeça com focinho, chifrinhos e orelhinhas */
  const headX = side ? sign * 6.5 : 0;
  const headY = -42;
  for (const eSign of side ? [-sign] : [-1, 1]) {
    const ex = headX + eSign * (side ? 3 : 8.6);
    p.poly([[ex - 3.6, headY - 7], [ex + eSign * 2.6, headY - 16],
      [ex + 4.4, headY - 6.4]], HORN, 1.7);
    p.poly([[headX + eSign * (side ? 7.5 : 11), headY - 3],
      [headX + eSign * (side ? 13.5 : 16.5), headY - 6.4],
      [headX + eSign * (side ? 11.5 : 14.5), headY + 1.6]], SKIN_D, 1.6);
  }
  p.ellipse(headX, headY, side ? 11 : 12.6, 10.6, SKIN);
  p.ellipse(headX + (side ? sign * 7.6 : 0), headY + 4.6, side ? 6.8 : 8, 5.4, SKIN_L, 1.7);
  if (!back) {
    /* narinas soltando fumacinha */
    const noseX = headX + (side ? sign * 11.6 : 0);
    p.ellipse(noseX - (side ? 0 : 2.8), headY + 3.2, 1.1, 1.4, SKIN_D, 0);
    if (!side) p.ellipse(noseX + 2.8, headY + 3.2, 1.1, 1.4, SKIN_D, 0);
    if (raise < 0.2) {
      const puff = (time * 0.9) % 1;
      ctx.fillStyle = `rgba(230,230,240,${(0.5 * (1 - puff)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.X(noseX + (side ? sign * 3 : 0)), p.Y(headY - puff * 7),
        (2 + puff * 3) * p.s, (1.6 + puff * 2.4) * p.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    /* olhos âmbar grandes */
    for (const eSign of side ? [sign] : [-1, 1]) {
      const ex = headX + eSign * (side ? 4.8 : 5.4);
      p.ellipse(ex, headY - 2.2, 3, 3.8, "#ffffff", 1.5);
      p.ellipse(ex, headY - 1.9, 1.8, 2.8, "#e8913a", 0);
      p.ellipse(ex, headY - 1.9, 0.8, 2, "#1d1420", 0);
      p.ellipse(ex + 0.7, headY - 3.1, 0.6, 0.8, "#ffffff", 0);
    }
    /* boquinha com presinha */
    const mouthX = headX + (side ? sign * 8.4 : 0);
    p.line(mouthX - (side ? sign * 3.4 : 4.6), headY + 7.6,
      mouthX + (side ? sign * 3.4 : 4.6), headY + 7.6, SKIN_D, 2);
    p.poly([[mouthX + (side ? sign * 1.6 : 2.4), headY + 7.8],
      [mouthX + (side ? sign * 4 : 4.8), headY + 7.8],
      [mouthX + (side ? sign * 2.8 : 3.6), headY + 11]], "#ffffff", 1.2);
    p.ellipse(headX - (side ? 0 : 9), headY + 3.6, 3.2, 2.2, "rgba(232,120,110,0.5)", 0);
    if (!side) p.ellipse(headX + 9, headY + 3.6, 3.2, 2.2, "rgba(232,120,110,0.5)", 0);
  }
  /* chama do golpe de fogo saindo da boca */
  if (raise > 0.2) {
    const fx = headX + (side ? sign * 15 : 0);
    const fy = headY + (side ? 5.4 : 11);
    const flameR = (6 + raise * 7) * p.s;
    const grad = ctx.createRadialGradient(p.X(fx), p.Y(fy), 1, p.X(fx), p.Y(fy), flameR);
    grad.addColorStop(0, "rgba(255,243,176,0.95)");
    grad.addColorStop(0.45, "rgba(255,176,46,0.85)");
    grad.addColorStop(1, "rgba(232,69,44,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.X(fx), p.Y(fy), flameR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
