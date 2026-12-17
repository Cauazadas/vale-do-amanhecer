/* Árvore de Habilidades do Mago (versão teste, pedido de Cauã
   em 2026-12-17): MESMO sistema e MESMA interface da árvore do
   Guerreiro, com habilidades próprias do Mago.

   Regras idênticas às do Guerreiro:
   - 12 habilidades em 3 ramos (Ataque/Defesa/Arcano), 4 em cada.
     O ramo Arcano usa o id interno "vitalidade" para reusar a
     mesma interface/CSS; na tela ele aparece como "Arcano".
   - 1 ponto por nível acima do 1, retroativo; custo 1 por nível
     de habilidade, máximo 5; pré-requisito em cadeia (2ª pede a
     1ª no nível 2, 3ª pede a 2ª no nível 2, 4ª pede a 3ª no 3).
   - Ataque e Defesa são BUFFS por tempo (duração cresce com o
     nível, recarga só depois que o buff acaba); Arcano é todo
     passivo, inclusive o Renascimento Arcano (dispara sozinho
     abaixo de 20% de HP, recarga de 90s).
   - SEM duplicação: o save guarda SÓ os níveis comprados
     (mageSkills); todo bônus é recalculado deles a cada uso.
   - Redução de dano (Véu de Gelo + Manto Arcano + Égide
     Celestial) empilha com o mesmo teto de 75% do Guerreiro e
     não funciona contra o Guardião do Calabouço (regra no App).
   - Só o Mago tem esta árvore; o Guerreiro não muda. */

export type MageBranch = "ataque" | "defesa" | "vitalidade";
export type MageSkillId =
  | "chama-arcana" | "gelo-eterno" | "foco-arcano" | "tempestade-arcana"
  | "barreira-arcana" | "veu-de-gelo" | "manto-arcano" | "egide-celestial"
  | "vigor-arcano" | "fluxo-de-mana" | "mente-afiada" | "renascimento-arcano";

export type MageSkillLevels = Record<MageSkillId, number>;

export interface MageSkillDef {
  id: MageSkillId;
  branch: MageBranch;
  name: string;
  kind: "buff" | "passiva";
  desc: string;
  mana: number;
  cooldownSec: number;
  durationsSec?: [number, number, number, number, number];
  prereq?: { id: MageSkillId; level: number };
  values: [number, number, number, number, number];
  effectText: (level: number) => string;
}

const pct = (v: number) => `${v}%`;
const DUR_PADRAO: [number, number, number, number, number] = [15, 18, 21, 24, 30];
const DUR_DEFESA: [number, number, number, number, number] = [20, 23, 26, 29, 35];

export const MAGE_SKILLS: MageSkillDef[] = [
  /* ---------- 🔴 ATAQUE (todos buff por tempo) ---------- */
  {
    id: "chama-arcana", branch: "ataque", name: "Chama Arcana", kind: "buff",
    desc: "Buff: sua magia queima mais forte enquanto dura. Vale para todo golpe no tempo ativo, básico e habilidades.",
    mana: 6, cooldownSec: 15, durationsSec: DUR_PADRAO,
    values: [15, 20, 25, 30, 35],
    effectText: (l) => `+${pct([15, 20, 25, 30, 35][l - 1] ?? 0)} de dano por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "gelo-eterno", branch: "ataque", name: "Gelo Eterno", kind: "buff",
    desc: "Buff: enquanto dura, cada golpe seu congela o alvo — ele anda bem mais devagar e o próximo golpe dele atrasa.",
    mana: 8, cooldownSec: 18, durationsSec: DUR_PADRAO,
    prereq: { id: "chama-arcana", level: 2 },
    values: [2, 3, 3, 4, 5],
    effectText: (l) => `Cada golpe deixa o alvo lento por ${[2, 3, 3, 4, 5][l - 1] ?? 0}s, durante ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "foco-arcano", branch: "ataque", name: "Foco Arcano", kind: "buff",
    desc: "Buff: concentração total — sua chance de acerto crítico sobe muito enquanto dura (a base é 12%).",
    mana: 10, cooldownSec: 25, durationsSec: DUR_PADRAO,
    prereq: { id: "gelo-eterno", level: 2 },
    values: [6, 9, 12, 15, 18],
    effectText: (l) => `+${pct([6, 9, 12, 15, 18][l - 1] ?? 0)} de chance de crítico por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "tempestade-arcana", branch: "ataque", name: "Tempestade Arcana", kind: "buff",
    desc: "Buff: enquanto dura, cada golpe também atinge os inimigos ao redor do alvo (uma célula em volta dele, máximo de 4 alvos).",
    mana: 14, cooldownSec: 30, durationsSec: [15, 17, 19, 21, 25],
    prereq: { id: "foco-arcano", level: 3 },
    values: [40, 50, 60, 70, 80],
    effectText: (l) => `Inimigos ao redor do alvo levam ${pct([40, 50, 60, 70, 80][l - 1] ?? 0)} do golpe por ${[15, 17, 19, 21, 25][l - 1] ?? 0}s`,
  },
  /* ---------- 🔵 DEFESA (todos buff por tempo) ---------- */
  {
    id: "barreira-arcana", branch: "defesa", name: "Barreira Arcana", kind: "buff",
    desc: "Buff: uma cúpula de magia ao redor do corpo aumenta sua defesa enquanto dura.",
    mana: 6, cooldownSec: 12, durationsSec: DUR_DEFESA,
    values: [4, 7, 10, 13, 16],
    effectText: (l) => `+${[4, 7, 10, 13, 16][l - 1] ?? 0} de defesa por ${DUR_DEFESA[l - 1] ?? 0}s`,
  },
  {
    id: "veu-de-gelo", branch: "defesa", name: "Véu de Gelo", kind: "buff",
    desc: "Buff: enquanto dura, chance de o véu de gelo segurar o golpe e você receber só metade do dano.",
    mana: 8, cooldownSec: 18, durationsSec: DUR_PADRAO,
    prereq: { id: "barreira-arcana", level: 2 },
    values: [5, 10, 15, 20, 25],
    effectText: (l) => `${pct([5, 10, 15, 20, 25][l - 1] ?? 0)} de chance de bloquear (metade do dano) por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "manto-arcano", branch: "defesa", name: "Manto Arcano", kind: "buff",
    desc: "Buff: o manto de magia amortece os golpes — todo dano recebido diminui enquanto dura.",
    mana: 8, cooldownSec: 15, durationsSec: DUR_DEFESA,
    prereq: { id: "veu-de-gelo", level: 2 },
    values: [3, 6, 9, 12, 15],
    effectText: (l) => `-${pct([3, 6, 9, 12, 15][l - 1] ?? 0)} de dano recebido por ${DUR_DEFESA[l - 1] ?? 0}s`,
  },
  {
    id: "egide-celestial", branch: "defesa", name: "Égide Celestial", kind: "buff",
    desc: "Buff: escudo de luz celestial reduzindo muito o dano recebido enquanto dura. Não funciona contra o Guardião do Calabouço.",
    mana: 12, cooldownSec: 40, durationsSec: [10, 12, 14, 17, 20],
    prereq: { id: "manto-arcano", level: 3 },
    values: [30, 40, 50, 60, 70],
    effectText: (l) => `-${pct([30, 40, 50, 60, 70][l - 1] ?? 0)} de dano recebido por ${[10, 12, 14, 17, 20][l - 1] ?? 0}s (teto total de redução: 75%)`,
  },
  /* ---------- 🟣 ARCANO (passivas) ---------- */
  {
    id: "vigor-arcano", branch: "vitalidade", name: "Vigor Arcano", kind: "passiva",
    desc: "A magia fortalece o corpo: mais vida máxima o tempo todo.",
    mana: 0, cooldownSec: 0,
    values: [12, 24, 36, 48, 60],
    effectText: (l) => `+${[12, 24, 36, 48, 60][l - 1] ?? 0} de HP máximo`,
  },
  {
    id: "fluxo-de-mana", branch: "vitalidade", name: "Fluxo de Mana", kind: "passiva",
    desc: "Mana volta sozinha, aos poucos, a cada 5 segundos.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "vigor-arcano", level: 2 },
    values: [1, 2, 3, 4, 5],
    effectText: (l) => `+${[1, 2, 3, 4, 5][l - 1] ?? 0} de MP a cada 5s`,
  },
  {
    id: "mente-afiada", branch: "vitalidade", name: "Mente Afiada", kind: "passiva",
    desc: "Estudo e prática: mais ataque mágico e mais vida máxima.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "fluxo-de-mana", level: 2 },
    values: [2, 4, 6, 8, 10],
    effectText: (l) => {
      const atk = [2, 4, 6, 8, 10][l - 1] ?? 0;
      return `+${atk} de ataque e +${atk * 5} de HP máximo`;
    },
  },
  {
    id: "renascimento-arcano", branch: "vitalidade", name: "Renascimento Arcano", kind: "passiva",
    desc: "Ao cair abaixo de 20% de HP, a fênix arcana cura parte do HP e da mana máximos. Recarga de 90 segundos.",
    mana: 0, cooldownSec: 90,
    prereq: { id: "mente-afiada", level: 3 },
    values: [20, 25, 30, 35, 40],
    effectText: (l) => `Cura ${pct([20, 25, 30, 35, 40][l - 1] ?? 0)} do HP e da mana máximos ao cair abaixo de 20% (recarga 90s)`,
  },
];

export const MAGE_BRANCHES: { id: MageBranch; label: string; color: string; dark: string }[] = [
  { id: "ataque", label: "Ataque", color: "#e8452c", dark: "#5a1610" },
  { id: "defesa", label: "Defesa", color: "#3d8bff", dark: "#12294d" },
  { id: "vitalidade", label: "Arcano", color: "#8b5cf6", dark: "#2a1450" },
];

export interface MageEquipped {
  ataque?: MageSkillId;
  defesa?: MageSkillId;
}

export function sanitizeMageEquipped(raw: unknown, isMage: boolean): MageEquipped {
  if (!isMage || !raw || typeof raw !== "object") return {};
  const rec = raw as Record<string, unknown>;
  const pick = (branch: "ataque" | "defesa"): MageSkillId | undefined => {
    const def = MAGE_SKILLS.find((sk) => sk.id === rec[branch]);
    return def && def.branch === branch && def.kind === "buff" ? def.id : undefined;
  };
  return { ataque: pick("ataque"), defesa: pick("defesa") };
}

const clampLevel = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.max(0, Math.min(5, Math.floor(v))) : 0;

export function equippedMageSkillId(
  levels: MageSkillLevels, equipped: MageEquipped,
  branch: "ataque" | "defesa",
): MageSkillId | null {
  const chosen = equipped[branch];
  if (chosen && clampLevel(levels[chosen]) > 0) return chosen;
  const first = MAGE_SKILLS.find(
    (sk) => sk.branch === branch && sk.kind === "buff"
      && clampLevel(levels[sk.id]) > 0);
  return first ? first.id : null;
}

export const mageSkillDurationSec = (
  def: MageSkillDef, level: number,
): number => def.durationsSec?.[Math.max(1, Math.min(5, Math.floor(level))) - 1] ?? 0;

export const mageSkillDef = (id: MageSkillId): MageSkillDef =>
  MAGE_SKILLS.find((s) => s.id === id) ?? MAGE_SKILLS[0]!;

export const emptyMageSkills = (): MageSkillLevels => ({
  "chama-arcana": 0, "gelo-eterno": 0, "foco-arcano": 0, "tempestade-arcana": 0,
  "barreira-arcana": 0, "veu-de-gelo": 0, "manto-arcano": 0, "egide-celestial": 0,
  "vigor-arcano": 0, "fluxo-de-mana": 0, "mente-afiada": 0, "renascimento-arcano": 0,
});

/** Mesma conta do Guerreiro: 1 ponto por nível acima do 1. */
export const magePointsTotal = (heroLevel: number): number =>
  Math.max(0, Math.floor(heroLevel) - 1);

export const magePointsSpent = (levels: MageSkillLevels): number =>
  MAGE_SKILLS.reduce((sum, s) => sum + clampLevel(levels[s.id]), 0);

export const magePointsRemaining = (
  levels: MageSkillLevels, heroLevel: number,
): number => Math.max(0, magePointsTotal(heroLevel) - magePointsSpent(levels));

/** Limpa os níveis vindos do save, igual ao Guerreiro: só Mago,
    0..5, pré-requisito em cadeia e total dentro dos pontos. */
export function sanitizeMageSkills(
  raw: unknown, heroLevel: number, isMage: boolean,
): MageSkillLevels {
  const levels = emptyMageSkills();
  if (!isMage || !raw || typeof raw !== "object") return levels;
  const rec = raw as Record<string, unknown>;
  for (const def of MAGE_SKILLS) levels[def.id] = clampLevel(rec[def.id]);
  const enforceChain = () => {
    for (const def of MAGE_SKILLS) {
      if (def.prereq && levels[def.id] > 0 && levels[def.prereq.id] < def.prereq.level) {
        levels[def.id] = 0;
      }
    }
  };
  enforceChain();
  let excess = magePointsSpent(levels) - magePointsTotal(heroLevel);
  for (let i = MAGE_SKILLS.length - 1; i >= 0 && excess > 0; i--) {
    const def = MAGE_SKILLS[i]!;
    const cut = Math.min(levels[def.id], excess);
    levels[def.id] -= cut;
    excess -= cut;
  }
  enforceChain();
  return levels;
}

export function canBuyMageSkill(
  levels: MageSkillLevels, id: MageSkillId, heroLevel: number,
): { ok: boolean; reason: string } {
  const def = mageSkillDef(id);
  const current = clampLevel(levels[id]);
  if (current >= 5) return { ok: false, reason: `${def.name} já está no nível máximo (5).` };
  if (def.prereq && clampLevel(levels[def.prereq.id]) < def.prereq.level) {
    const pre = mageSkillDef(def.prereq.id);
    return {
      ok: false,
      reason: `Precisa de ${pre.name} nível ${def.prereq.level} antes (está no ${clampLevel(levels[def.prereq.id])}).`,
    };
  }
  if (magePointsRemaining(levels, heroLevel) < 1) {
    return { ok: false, reason: "Sem pontos de habilidade. Suba de nível para ganhar +1 ponto." };
  }
  return { ok: true, reason: "" };
}

export const mageSkillValue = (
  levels: MageSkillLevels, id: MageSkillId,
): number => {
  const lvl = clampLevel(levels[id]);
  return lvl > 0 ? mageSkillDef(id).values[lvl - 1] ?? 0 : 0;
};

export interface MageBonuses {
  atk: number;
  maxHp: number;
  /** MP recuperado a cada 5s (Fluxo de Mana) */
  regenMpPer5s: number;
  /** cura % do HP/mana máximos abaixo de 20% (Renascimento) */
  ultimoPct: number;
}

/** Bônus PASSIVOS recalculados dos níveis (só o ramo Arcano);
    Ataque/Defesa são buffs por tempo no relógio da sessão. */
export function mageBonuses(levels: MageSkillLevels): MageBonuses {
  const menteAtk = mageSkillValue(levels, "mente-afiada");
  return {
    atk: menteAtk,
    maxHp: mageSkillValue(levels, "vigor-arcano") + menteAtk * 5,
    regenMpPer5s: mageSkillValue(levels, "fluxo-de-mana"),
    ultimoPct: mageSkillValue(levels, "renascimento-arcano"),
  };
}
