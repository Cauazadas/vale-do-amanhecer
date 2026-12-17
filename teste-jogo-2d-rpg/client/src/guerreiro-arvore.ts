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
   - Só o Guerreiro tem a árvore; as outras vocações não mudam.

   Mudança de 2026-12-17 (pedido de Cauã, só teste): TODAS as
   habilidades de Ataque e Defesa são BUFFS por tempo — nada de
   golpe instantâneo nem passiva nesses dois ramos. Ativar liga o
   efeito por uma duração (nível 1 entre 10s e 20s, conforme a
   habilidade; evoluir aumenta efeito E duração) e a recarga só
   começa DEPOIS que o buff acaba. Vitalidade continua toda
   passiva, inclusive o Último Suspiro (dispara sozinho abaixo
   de 20% de HP, recarga própria de 90s). Os pontos e níveis já
   comprados nos saves antigos valem igual: só o comportamento
   das habilidades mudou, nenhum ponto se perde. */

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
  /** buff = botão na barra, efeito por tempo; passiva = sempre ligada
      (só Vitalidade). Ataque e Defesa são todos buff. */
  kind: "buff" | "passiva";
  desc: string;
  /** custo de mana (0 nas passivas) */
  mana: number;
  /** recarga em segundos DEPOIS que o buff acaba (0 nas passivas;
      Último Suspiro: 90, contados do disparo automático) */
  cooldownSec: number;
  /** duração do buff em segundos nos níveis 1..5 (só buffs):
      evoluir aumenta o efeito e o tempo ativo */
  durationsSec?: [number, number, number, number, number];
  prereq?: { id: WarriorSkillId; level: number };
  /** valor principal nos níveis 1..5 (índice 0 = nível 1) */
  values: [number, number, number, number, number];
  /** texto do efeito naquele nível (1..5), para a interface mostrar
      o efeito real antes de desbloquear */
  effectText: (level: number) => string;
}

const pct = (v: number) => `${v}%`;

/* Durações padrão dos buffs por nível (1..5): nível 1 já dura
   15s e o nível 5 chega a 30s. Escudo/Resistência duram um pouco
   mais (são os buffs de sustentação da defesa) e a Defesa
   Implacável dura menos (redução enorme, teto de 75%). */
const DUR_PADRAO: [number, number, number, number, number] = [15, 18, 21, 24, 30];
const DUR_DEFESA: [number, number, number, number, number] = [20, 23, 26, 29, 35];

export const WARRIOR_SKILLS: WarriorSkillDef[] = [
  /* ---------- 🔴 ATAQUE (todos buff por tempo) ---------- */
  {
    id: "golpe-poderoso", branch: "ataque", name: "Golpe Poderoso", kind: "buff",
    desc: "Buff: seus golpes batem mais forte enquanto dura. Não é um golpe único — vale para todo ataque no tempo ativo.",
    mana: 6, cooldownSec: 15, durationsSec: DUR_PADRAO,
    values: [15, 20, 25, 30, 35],
    effectText: (l) => `+${pct([15, 20, 25, 30, 35][l - 1] ?? 0)} de dano por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "corte-giratorio", branch: "ataque", name: "Corte Giratório", kind: "buff",
    desc: "Buff: enquanto dura, cada golpe também atinge os inimigos nos outros lados (uma célula ao redor, máximo de 4 alvos, um por lado).",
    mana: 8, cooldownSec: 18, durationsSec: DUR_PADRAO,
    prereq: { id: "golpe-poderoso", level: 2 },
    values: [40, 50, 60, 70, 80],
    effectText: (l) => `Inimigos nos outros lados levam ${pct([40, 50, 60, 70, 80][l - 1] ?? 0)} do golpe por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "furia", branch: "ataque", name: "Fúria", kind: "buff",
    desc: "Buff: entra em fúria e bate mais forte em tudo enquanto dura. Soma com o Golpe Poderoso.",
    mana: 10, cooldownSec: 25, durationsSec: DUR_PADRAO,
    prereq: { id: "corte-giratorio", level: 2 },
    values: [10, 14, 18, 22, 26],
    effectText: (l) => `+${pct([10, 14, 18, 22, 26][l - 1] ?? 0)} de dano por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "ataque-mortal", branch: "ataque", name: "Ataque Mortal", kind: "buff",
    desc: "Buff de finalização: enquanto dura, o dano contra alvo com menos de 30% de HP sobe muito.",
    mana: 14, cooldownSec: 30, durationsSec: [15, 17, 19, 21, 25],
    prereq: { id: "furia", level: 3 },
    values: [40, 55, 70, 85, 100],
    effectText: (l) => `+${pct([40, 55, 70, 85, 100][l - 1] ?? 0)} de dano em alvo abaixo de 30% de HP por ${[15, 17, 19, 21, 25][l - 1] ?? 0}s`,
  },
  /* ---------- 🔵 DEFESA (todos buff por tempo) ---------- */
  {
    id: "escudo-reforcado", branch: "defesa", name: "Escudo Reforçado", kind: "buff",
    desc: "Buff: defesa maior enquanto dura. Com escudo equipado, o bônus dobra.",
    mana: 6, cooldownSec: 12, durationsSec: DUR_DEFESA,
    values: [2, 4, 6, 8, 10],
    effectText: (l) => {
      const v = [2, 4, 6, 8, 10][l - 1] ?? 0;
      return `+${v} de defesa (+${v * 2} com escudo equipado) por ${DUR_DEFESA[l - 1] ?? 0}s`;
    },
  },
  {
    id: "bloqueio", branch: "defesa", name: "Bloqueio", kind: "buff",
    desc: "Buff: enquanto dura, chance de bloquear o golpe e receber só metade do dano.",
    mana: 8, cooldownSec: 18, durationsSec: DUR_PADRAO,
    prereq: { id: "escudo-reforcado", level: 2 },
    values: [5, 10, 15, 20, 25],
    effectText: (l) => `${pct([5, 10, 15, 20, 25][l - 1] ?? 0)} de chance de bloquear (metade do dano) por ${DUR_PADRAO[l - 1] ?? 0}s`,
  },
  {
    id: "resistencia", branch: "defesa", name: "Resistência", kind: "buff",
    desc: "Buff: corpo calejado enquanto dura — todo dano recebido diminui.",
    mana: 8, cooldownSec: 15, durationsSec: DUR_DEFESA,
    prereq: { id: "bloqueio", level: 2 },
    values: [3, 6, 9, 12, 15],
    effectText: (l) => `-${pct([3, 6, 9, 12, 15][l - 1] ?? 0)} de dano recebido por ${DUR_DEFESA[l - 1] ?? 0}s`,
  },
  {
    id: "defesa-implacavel", branch: "defesa", name: "Defesa Implacável", kind: "buff",
    desc: "Buff: postura defensiva reduzindo muito o dano recebido enquanto dura. Não funciona contra o Guardião do Calabouço.",
    mana: 12, cooldownSec: 40, durationsSec: [10, 12, 14, 17, 20],
    prereq: { id: "resistencia", level: 3 },
    values: [30, 40, 50, 60, 70],
    effectText: (l) => `-${pct([30, 40, 50, 60, 70][l - 1] ?? 0)} de dano recebido por ${[10, 12, 14, 17, 20][l - 1] ?? 0}s (teto total de redução: 75%)`,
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

/** Buffs que vão para a barra de habilidades, na ordem dela:
    os 4 de Ataque e depois os 4 de Defesa. Vitalidade é toda
    passiva e não entra na barra. */
export const WARRIOR_ACTIVE_IDS: WarriorSkillId[] = [
  "golpe-poderoso", "corte-giratorio", "furia", "ataque-mortal",
  "escudo-reforcado", "bloqueio", "resistencia", "defesa-implacavel",
];

/* Habilidade equipada nos botões do mapa (pedido de Cauã em
   2026-12-17): só UMA de Ataque e UMA de Defesa por vez. O
   "Escolher" na tela da habilidade define a equipada daquele
   ramo e a escolha vai para o save. Save antigo sem escolha:
   vale a primeira comprada do ramo, para o botão não sumir. */
export interface WarriorEquipped {
  ataque?: WarriorSkillId;
  defesa?: WarriorSkillId;
}

/** Limpa a escolha vinda do save: só buff daquele ramo. O nível
    comprado é conferido na hora de usar (equippedWarriorSkillId),
    para resetar/recomprar não apagar a escolha da pessoa. */
export function sanitizeWarriorEquipped(
  raw: unknown, isWarrior: boolean,
): WarriorEquipped {
  if (!isWarrior || !raw || typeof raw !== "object") return {};
  const rec = raw as Record<string, unknown>;
  const pick = (branch: "ataque" | "defesa"): WarriorSkillId | undefined => {
    const def = WARRIOR_SKILLS.find((sk) => sk.id === rec[branch]);
    return def && def.branch === branch && def.kind === "buff" ? def.id : undefined;
  };
  return { ataque: pick("ataque"), defesa: pick("defesa") };
}

/** Qual buff daquele ramo está no botão do mapa agora: a escolha
    salva, se comprada; senão a primeira comprada do ramo; senão
    nenhuma (sem botão). */
export function equippedWarriorSkillId(
  levels: WarriorSkillLevels, equipped: WarriorEquipped,
  branch: "ataque" | "defesa",
): WarriorSkillId | null {
  const chosen = equipped[branch];
  if (chosen && clampLevel(levels[chosen]) > 0) return chosen;
  const first = WARRIOR_SKILLS.find(
    (sk) => sk.branch === branch && sk.kind === "buff"
      && clampLevel(levels[sk.id]) > 0);
  return first ? first.id : null;
}

/** Duração do buff naquele nível comprado (0 nas passivas). */
export const warriorSkillDurationSec = (
  def: WarriorSkillDef, level: number,
): number => def.durationsSec?.[Math.max(1, Math.min(5, Math.floor(level))) - 1] ?? 0;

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
  /** +HP máximo (Vitalidade + Força Física) — derivado, nunca salvo */
  maxHp: number;
  /** HP recuperado a cada 5s (Regeneração) */
  regenPer5s: number;
  /** cura % do HP máximo ao cair abaixo de 20% (Último Suspiro) */
  ultimoPct: number;
}

/** Bônus PASSIVOS recalculados dos níveis comprados — hoje só os
    de Vitalidade, porque Ataque e Defesa viraram buffs por tempo
    (o efeito deles vive no relógio da sessão, no App, e só vale
    enquanto o buff está ativo). É a única fonte: nada aqui é
    gravado no save. */
export function warriorBonuses(levels: WarriorSkillLevels): WarriorBonuses {
  const forcaAtk = warriorSkillValue(levels, "forca-fisica");
  return {
    atk: forcaAtk,
    maxHp: warriorSkillValue(levels, "vitalidade") + forcaAtk * 5,
    regenPer5s: warriorSkillValue(levels, "regeneracao"),
    ultimoPct: warriorSkillValue(levels, "ultimo-suspiro"),
  };
}

/* Indicadores visuais de duração/recarga (pedidos de Cauã em
   2026-12-17): a barra embaixo do ícone é VERDE enquanto o buff
   dura e diminui até acabar; aí ela some e entra a barra
   VERMELHA da recarga, que carrega até a habilidade voltar.
   Como agora TODOS os buffs de Ataque/Defesa têm duração e a
   recarga só começa depois que o buff acaba, a janela vermelha
   é exatamente o cooldownSec da habilidade. */
export interface WarriorSkillIndicator {
  phase: "duration" | "cooldown" | "ready";
  /** 0..1: na duração, quanto ainda resta; na recarga, quanto já carregou */
  fraction: number;
}

export function warriorSkillIndicator(
  def: WarriorSkillDef, now: number, cooldownReadyAt: number,
  buffUntil: number, buffDurationMs: number,
): WarriorSkillIndicator {
  if (buffUntil > now) {
    return {
      phase: "duration",
      fraction: Math.max(0, Math.min(1,
        (buffUntil - now) / Math.max(1, buffDurationMs))),
    };
  }
  if (cooldownReadyAt > now) {
    return {
      phase: "cooldown",
      fraction: Math.max(0, Math.min(1,
        1 - (cooldownReadyAt - now) / Math.max(1, def.cooldownSec * 1000))),
    };
  }
  return { phase: "ready", fraction: 1 };
}

/* Círculo de efeito nos pés (pedido de Cauã): só buff de Ataque
   ativo = vermelho; só buff de Defesa ativo = verde; os dois
   tipos juntos = VERDE (a defesa tem prioridade); nenhum buff
   ativo = sem círculo. attackUntil/defenseUntil são o fim mais
   distante entre os buffs ativos de cada ramo. */
export function warriorBuffCircleColor(
  now: number, attackUntil: number, defenseUntil: number,
): "green" | "red" | null {
  if (now < defenseUntil) return "green";
  if (now < attackUntil) return "red";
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
