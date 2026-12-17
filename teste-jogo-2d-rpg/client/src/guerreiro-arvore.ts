/* Árvore de Habilidades do Guerreiro (versão teste, especificação
   aprovada por Cauã em 2026-12-17).

   Regras fechadas:
   - 12 habilidades em 3 ramos (Ataque/Defesa/Vitalidade), 4 em cada.
   - 1 ponto de habilidade por nível acima do 1, retroativo:
     personagem que já existia recebe os pontos dos níveis já
     alcançados. Custo de 1 ponto por nível de habilidade, máximo 5.
   - Pré-requisito em cadeia dentro do ramo: a 2ª habilidade pede a
     1ª no nível 2, a 3ª pede a 2ª no nível 2 e a 4ª pede a 3ª no
     nível 3. A 1ª de cada ramo não pede nada.
   - Reset gratuito e seguro: devolve todos os pontos, recalcula os
     atributos na hora e preserva pelo menos 1 HP (quem cuida do HP
     atual é o App, aqui só os níveis voltam a zero).
   - SEM duplicação: o save guarda SÓ os níveis comprados
     (warriorSkills). Nenhum bônus é somado em maxHp/ataque/defesa
     salvos; todo bônus é recalculado a partir dos níveis ao
     carregar e a cada uso. Carregar/salvar mil vezes dá o mesmo.
   - Redução de dano da árvore (Bloqueio + Resistência + Defesa
     Implacável) empilha multiplicativamente e tem teto de 75%:
     nunca invulnerável. O Guardião do Calabouço ignora as três
     (regra aplicada no App, onde o dano acontece).
   - Só o Guerreiro tem a árvore; as outras vocações não mudam. */

export type WarriorBranch = "ataque" | "defesa" | "vitalidade";
export type WarriorSkillId =
  | "golpe-poderoso" | "corte-giratorio" | "furia" | "ataque-mortal"
  | "escudo-reforcado" | "bloqueio" | "resistencia" | "defesa-implacavel"
  | "vitalidade" | "regeneracao" | "forca-fisica" | "ultimo-suspiro";

export type WarriorSkillLevels = Record<WarriorSkillId, number>;

export interface WarriorSkillDef {
  id: WarriorSkillId;
  branch: WarriorBranch;
  name: string;
  /** ativa = botão na barra; buff = ativa temporária; passiva = sempre ligada */
  kind: "ativa" | "buff" | "passiva";
  desc: string;
  /** custo de mana (0 nas passivas) */
  mana: number;
  /** recarga em segundos (0 nas passivas; Último Suspiro: 90) */
  cooldownSec: number;
  /** duração do buff em segundos, quando houver */
  durationSec?: number;
  prereq?: { id: WarriorSkillId; level: number };
  /** valor principal nos níveis 1..5 (índice 0 = nível 1) */
  values: [number, number, number, number, number];
  /** texto do efeito naquele nível (1..5), para a interface mostrar
      o efeito real antes de desbloquear */
  effectText: (level: number) => string;
}

const pct = (v: number) => `${v}%`;

export const WARRIOR_SKILLS: WarriorSkillDef[] = [
  /* ---------- 🔴 ATAQUE ---------- */
  {
    id: "golpe-poderoso", branch: "ataque", name: "Golpe Poderoso", kind: "ativa",
    desc: "Um golpe pesado de espada no alvo.",
    mana: 6, cooldownSec: 6,
    values: [140, 155, 170, 185, 200],
    effectText: (l) => `Dano de ${pct([140, 155, 170, 185, 200][l - 1] ?? 0)} do ataque`,
  },
  {
    id: "corte-giratorio", branch: "ataque", name: "Corte Giratório", kind: "ativa",
    desc: "Gira a espada atingindo os inimigos nos quatro lados (uma célula ao redor, máximo de 4 alvos, um por lado).",
    mana: 8, cooldownSec: 4,
    prereq: { id: "golpe-poderoso", level: 2 },
    values: [150, 165, 180, 195, 210],
    effectText: (l) => {
      const v = [150, 165, 180, 195, 210][l - 1] ?? 0;
      return `${pct(v)} no alvo principal e ${pct(Math.round(v / 2))} nos outros lados`;
    },
  },
  {
    id: "furia", branch: "ataque", name: "Fúria", kind: "buff",
    desc: "Entra em fúria por 8 segundos, batendo mais forte em tudo.",
    mana: 10, cooldownSec: 30, durationSec: 8,
    prereq: { id: "corte-giratorio", level: 2 },
    values: [10, 14, 18, 22, 26],
    effectText: (l) => `+${pct([10, 14, 18, 22, 26][l - 1] ?? 0)} de dano por 8s`,
  },
  {
    id: "ataque-mortal", branch: "ataque", name: "Ataque Mortal", kind: "ativa",
    desc: "Golpe final devastador. Contra alvo com menos de 30% de HP, causa +50% de dano.",
    mana: 14, cooldownSec: 20,
    prereq: { id: "furia", level: 3 },
    values: [220, 250, 280, 310, 340],
    effectText: (l) => `Dano de ${pct([220, 250, 280, 310, 340][l - 1] ?? 0)} do ataque (+50% em alvo abaixo de 30% de HP)`,
  },
  /* ---------- 🔵 DEFESA ---------- */
  {
    id: "escudo-reforcado", branch: "defesa", name: "Escudo Reforçado", kind: "passiva",
    desc: "Defesa maior o tempo todo. Com escudo equipado, o bônus dobra.",
    mana: 0, cooldownSec: 0,
    values: [2, 4, 6, 8, 10],
    effectText: (l) => {
      const v = [2, 4, 6, 8, 10][l - 1] ?? 0;
      return `+${v} de defesa (+${v * 2} com escudo equipado)`;
    },
  },
  {
    id: "bloqueio", branch: "defesa", name: "Bloqueio", kind: "passiva",
    desc: "Chance de bloquear o golpe e receber só metade do dano.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "escudo-reforcado", level: 2 },
    values: [5, 10, 15, 20, 25],
    effectText: (l) => `${pct([5, 10, 15, 20, 25][l - 1] ?? 0)} de chance de bloquear (metade do dano)`,
  },
  {
    id: "resistencia", branch: "defesa", name: "Resistência", kind: "passiva",
    desc: "Corpo calejado: todo dano recebido diminui.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "bloqueio", level: 2 },
    values: [3, 6, 9, 12, 15],
    effectText: (l) => `-${pct([3, 6, 9, 12, 15][l - 1] ?? 0)} de dano recebido`,
  },
  {
    id: "defesa-implacavel", branch: "defesa", name: "Defesa Implacável", kind: "buff",
    desc: "Postura defensiva por 5 segundos, reduzindo muito o dano recebido. Não funciona contra o Guardião do Calabouço.",
    mana: 12, cooldownSec: 35, durationSec: 5,
    prereq: { id: "resistencia", level: 3 },
    values: [30, 40, 50, 60, 70],
    effectText: (l) => `-${pct([30, 40, 50, 60, 70][l - 1] ?? 0)} de dano recebido por 5s (teto total de redução: 75%)`,
  },
  /* ---------- 🟢 VITALIDADE ---------- */
  {
    id: "vitalidade", branch: "vitalidade", name: "Vitalidade", kind: "passiva",
    desc: "Mais vida máxima o tempo todo.",
    mana: 0, cooldownSec: 0,
    values: [15, 30, 45, 60, 75],
    effectText: (l) => `+${[15, 30, 45, 60, 75][l - 1] ?? 0} de HP máximo`,
  },
  {
    id: "regeneracao", branch: "vitalidade", name: "Regeneração", kind: "passiva",
    desc: "Recupera vida aos poucos, sozinho, a cada 5 segundos.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "vitalidade", level: 2 },
    values: [1, 2, 3, 4, 5],
    effectText: (l) => `+${[1, 2, 3, 4, 5][l - 1] ?? 0} de HP a cada 5s`,
  },
  {
    id: "forca-fisica", branch: "vitalidade", name: "Força Física", kind: "passiva",
    desc: "Músculo de verdade: mais ataque e mais vida máxima.",
    mana: 0, cooldownSec: 0,
    prereq: { id: "regeneracao", level: 2 },
    values: [2, 4, 6, 8, 10],
    effectText: (l) => {
      const atk = [2, 4, 6, 8, 10][l - 1] ?? 0;
      return `+${atk} de ataque e +${atk * 5} de HP máximo`;
    },
  },
  {
    id: "ultimo-suspiro", branch: "vitalidade", name: "Último Suspiro", kind: "passiva",
    desc: "Ao cair abaixo de 20% de HP, cura uma parte do HP máximo. Recarga de 90 segundos.",
    mana: 0, cooldownSec: 90,
    prereq: { id: "forca-fisica", level: 3 },
    values: [20, 25, 30, 35, 40],
    effectText: (l) => `Cura ${pct([20, 25, 30, 35, 40][l - 1] ?? 0)} do HP máximo ao cair abaixo de 20% (recarga 90s)`,
  },
];

export const WARRIOR_BRANCHES: { id: WarriorBranch; label: string; color: string; dark: string }[] = [
  { id: "ataque", label: "Ataque", color: "#e8452c", dark: "#5a1610" },
  { id: "defesa", label: "Defesa", color: "#3d8bff", dark: "#12294d" },
  { id: "vitalidade", label: "Vitalidade", color: "#2ea86a", dark: "#0f3520" },
];

/** Ativas/buffs que vão para a barra de habilidades, na ordem dela. */
export const WARRIOR_ACTIVE_IDS: WarriorSkillId[] = [
  "golpe-poderoso", "corte-giratorio", "furia", "ataque-mortal", "defesa-implacavel",
];

export const warriorSkillDef = (id: WarriorSkillId): WarriorSkillDef =>
  WARRIOR_SKILLS.find((s) => s.id === id) ?? WARRIOR_SKILLS[0]!;

export const emptyWarriorSkills = (): WarriorSkillLevels => ({
  "golpe-poderoso": 0, "corte-giratorio": 0, "furia": 0, "ataque-mortal": 0,
  "escudo-reforcado": 0, "bloqueio": 0, "resistencia": 0, "defesa-implacavel": 0,
  "vitalidade": 0, "regeneracao": 0, "forca-fisica": 0, "ultimo-suspiro": 0,
});

const clampLevel = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.max(0, Math.min(5, Math.floor(v))) : 0;

/** Pontos de habilidade que o nível do personagem já rendeu:
    1 por nível acima do 1, retroativo para quem já existia. */
export const warriorPointsTotal = (heroLevel: number): number =>
  Math.max(0, Math.floor(heroLevel) - 1);

export const warriorPointsSpent = (levels: WarriorSkillLevels): number =>
  WARRIOR_SKILLS.reduce((sum, s) => sum + clampLevel(levels[s.id]), 0);

export const warriorPointsRemaining = (
  levels: WarriorSkillLevels, heroLevel: number,
): number => Math.max(0, warriorPointsTotal(heroLevel) - warriorPointsSpent(levels));

/** Limpa os níveis vindos do save: só Guerreiro, 0..5 por
    habilidade, pré-requisito em cadeia respeitado (sem o anterior
    no nível exigido, a habilidade e as seguintes do ramo zeram) e
    total gasto nunca acima dos pontos que o nível rendeu (o
    excedente sai das últimas habilidades da árvore). Save antigo
    sem o campo entra zerado, com os pontos retroativos esperando. */
export function sanitizeWarriorSkills(
  raw: unknown, heroLevel: number, isWarrior: boolean,
): WarriorSkillLevels {
  const levels = emptyWarriorSkills();
  if (!isWarrior || !raw || typeof raw !== "object") return levels;
  const rec = raw as Record<string, unknown>;
  for (const def of WARRIOR_SKILLS) levels[def.id] = clampLevel(rec[def.id]);
  for (const def of WARRIOR_SKILLS) {
    if (def.prereq && levels[def.id] > 0 && levels[def.prereq.id] < def.prereq.level) {
      levels[def.id] = 0;
    }
  }
  let excess = warriorPointsSpent(levels) - warriorPointsTotal(heroLevel);
  for (let i = WARRIOR_SKILLS.length - 1; i >= 0 && excess > 0; i--) {
    const def = WARRIOR_SKILLS[i]!;
    const cut = Math.min(levels[def.id], excess);
    levels[def.id] -= cut;
    excess -= cut;
  }
  /* cortar o excedente pode ter quebrado um pré-requisito de novo
     (ex.: baixou a 1ª e a 2ª ficou): uma passada final na ordem
     da cadeia garante a árvore sempre válida */
  for (const def of WARRIOR_SKILLS) {
    if (def.prereq && levels[def.id] > 0 && levels[def.prereq.id] < def.prereq.level) {
      levels[def.id] = 0;
    }
  }
  return levels;
}

/** Dá para comprar o próximo nível desta habilidade agora? */
export function canBuyWarriorSkill(
  levels: WarriorSkillLevels, id: WarriorSkillId, heroLevel: number,
): { ok: boolean; reason: string } {
  const def = warriorSkillDef(id);
  const current = clampLevel(levels[id]);
  if (current >= 5) return { ok: false, reason: `${def.name} já está no nível máximo (5).` };
  if (def.prereq && clampLevel(levels[def.prereq.id]) < def.prereq.level) {
    const pre = warriorSkillDef(def.prereq.id);
    return {
      ok: false,
      reason: `Precisa de ${pre.name} nível ${def.prereq.level} antes (está no ${clampLevel(levels[def.prereq.id])}).`,
    };
  }
  if (warriorPointsRemaining(levels, heroLevel) < 1) {
    return { ok: false, reason: "Sem pontos de habilidade. Suba de nível para ganhar +1 ponto." };
  }
  return { ok: true, reason: "" };
}

/** Valor principal da habilidade no nível comprado (0 = não comprada). */
export const warriorSkillValue = (
  levels: WarriorSkillLevels, id: WarriorSkillId,
): number => {
  const lvl = clampLevel(levels[id]);
  return lvl > 0 ? warriorSkillDef(id).values[lvl - 1] ?? 0 : 0;
};

export interface WarriorBonuses {
  /** +ataque (Força Física) */
  atk: number;
  /** +defesa (Escudo Reforçado, dobrado com escudo equipado) */
  def: number;
  /** +HP máximo (Vitalidade + Força Física) — derivado, nunca salvo */
  maxHp: number;
  /** HP recuperado a cada 5s (Regeneração) */
  regenPer5s: number;
  /** chance % de bloquear metade do dano (Bloqueio) */
  blockChancePct: number;
  /** -% de dano recebido (Resistência) */
  resistPct: number;
  /** cura % do HP máximo ao cair abaixo de 20% (Último Suspiro) */
  ultimoPct: number;
}

/** Todos os bônus passivos recalculados dos níveis comprados.
    É a única fonte: nada aqui é gravado no save. */
export function warriorBonuses(
  levels: WarriorSkillLevels, hasShieldEquipped: boolean,
): WarriorBonuses {
  const escudo = warriorSkillValue(levels, "escudo-reforcado");
  const forcaAtk = warriorSkillValue(levels, "forca-fisica");
  return {
    atk: forcaAtk,
    def: escudo * (hasShieldEquipped ? 2 : 1),
    maxHp: warriorSkillValue(levels, "vitalidade") + forcaAtk * 5,
    regenPer5s: warriorSkillValue(levels, "regeneracao"),
    blockChancePct: warriorSkillValue(levels, "bloqueio"),
    resistPct: warriorSkillValue(levels, "resistencia"),
    ultimoPct: warriorSkillValue(levels, "ultimo-suspiro"),
  };
}

/* Indicadores visuais de duração/recarga (2026-12-17, pedido de
   Cauã, só teste): a barra embaixo do ícone é VERDE enquanto o
   buff dura (Fúria/Defesa Implacável) e diminui até acabar; aí
   ela some e entra a barra VERMELHA da recarga, que carrega até
   a habilidade voltar. Nas ativas instantâneas (Golpe, Corte,
   Mortal) só existe a fase vermelha. Isto é SÓ leitura dos
   relógios que já existiam (buffUntil e o pronto-em da recarga):
   nenhum tempo de duração, recarga, custo ou efeito muda — a
   recarga continua contando do clique, como sempre foi, e a
   barra vermelha mostra o trecho dela depois que o buff acaba
   (de vazia a cheia nesse trecho). */
export interface WarriorSkillIndicator {
  phase: "duration" | "cooldown" | "ready";
  /** 0..1: na duração, quanto ainda resta; na recarga, quanto já carregou */
  fraction: number;
}

export function warriorSkillIndicator(
  def: WarriorSkillDef, now: number, cooldownReadyAt: number, buffUntil: number,
): WarriorSkillIndicator {
  if (def.durationSec && buffUntil > now) {
    return {
      phase: "duration",
      fraction: Math.max(0, Math.min(1, (buffUntil - now) / (def.durationSec * 1000))),
    };
  }
  if (cooldownReadyAt > now) {
    /* janela da barra vermelha: do fim do buff (ou do clique, nas
       instantâneas) até a habilidade ficar pronta */
    const windowMs = def.durationSec && buffUntil > 0
      ? Math.max(1, cooldownReadyAt - buffUntil)
      : Math.max(1, def.cooldownSec * 1000);
    return {
      phase: "cooldown",
      fraction: Math.max(0, Math.min(1, 1 - (cooldownReadyAt - now) / windowMs)),
    };
  }
  return { phase: "ready", fraction: 1 };
}

/* Círculo de efeito nos pés (2026-12-17, pedido de Cauã): só
   Fúria ativa = vermelho; só Defesa Implacável ativa = verde;
   as duas juntas = VERDE (a defesa tem prioridade); nenhuma
   ativa = sem círculo. */
export function warriorBuffCircleColor(
  now: number, furiaUntil: number, defesaUntil: number,
): "green" | "red" | null {
  if (now < defesaUntil) return "green";
  if (now < furiaUntil) return "red";
  return null;
}

/** Teto da redução de dano vinda da árvore: 75%, nunca invulnerável. */
export const WARRIOR_REDUCTION_CAP_PCT = 75;

/** Aplica as reduções percentuais da árvore sobre um dano já
    calculado (depois da defesa fixa de equipamentos/atributos):
    Resistência, Defesa Implacável ativa e Bloqueio (metade)
    empilham multiplicativamente, com o total limitado a 75%.
    Dano final mínimo 1. O Guardião NÃO passa por aqui. */
export function applyWarriorDamageReduction(
  dmg: number,
  opts: { resistPct: number; implacavelPct: number; blocked: boolean },
): { dmg: number; reductionPct: number } {
  const keep = (1 - Math.max(0, opts.resistPct) / 100)
    * (1 - Math.max(0, opts.implacavelPct) / 100)
    * (opts.blocked ? 0.5 : 1);
  const reductionPct = Math.min(WARRIOR_REDUCTION_CAP_PCT, Math.max(0, (1 - keep) * 100));
  return {
    dmg: Math.max(1, Math.round(dmg * (1 - reductionPct / 100))),
    reductionPct,
  };
}
