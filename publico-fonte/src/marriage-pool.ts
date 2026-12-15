/* Casamento do Vale do Amanhecer (versão teste): o inventário
   compartilhado do casal. Depois de casar, o ouro e as duas bags
   (bag de mão de 9 slots e mochila de 16) dos dois viram um pool
   só — somando tudo, sem duplicar e sem perder nada. Os
   equipamentos VESTIDOS continuam pessoais de cada um e nunca
   entram no pool: só entra o que está guardado nas bags, mais o
   ouro e as pilhas (poções de vida/mana, ervas, cristais e peles
   de lobo). No divórcio o pool é dividido meio a meio de forma
   justa: ouro e pilhas partidos com diferença de no máximo 1 e
   equipamentos repartidos equilibrando o valor dos dois lados.
   Este módulo é puro (sem banco, sem React) para o cliente e o
   servidor usarem exatamente a mesma conta. */

export type MarriageBagId = "mao" | "mochila";

export interface SharedPool {
  gold: number;
  potions: number;
  manaPotions: number;
  herbs: number;
  crystals: number;
  paiPelts: number;
  /** equipamentos guardados em cada bag (ids; pode repetir o
      mesmo id quando os dois tinham o mesmo equipamento) */
  handEquip: string[];
  backpackEquip: string[];
  /** em qual bag mora cada pilha inteira */
  potionBag: MarriageBagId;
  manaPotionBag: MarriageBagId;
  herbBag: MarriageBagId;
  crystalBag: MarriageBagId;
  peltBag: MarriageBagId;
}

export const MARRIAGE_HAND_CAPACITY = 9;
export const MARRIAGE_BACKPACK_CAPACITY = 16;
/** slots distintos que as duas bags juntas aguentam */
export const MARRIAGE_TOTAL_CAPACITY =
  MARRIAGE_HAND_CAPACITY + MARRIAGE_BACKPACK_CAPACITY;

const count = (n: unknown): number =>
  Math.max(0, Math.floor(typeof n === "number" && Number.isFinite(n) ? n : 0));
const bag = (v: unknown): MarriageBagId => (v === "mochila" ? "mochila" : "mao");
const equipList = (v: unknown, validEquip?: (id: string) => boolean): string[] =>
  Array.isArray(v)
    ? v.filter((id): id is string =>
        typeof id === "string" && id.length > 0 && id.length <= 60 &&
        (!validEquip || validEquip(id)))
    : [];

export function emptyPool(): SharedPool {
  return {
    gold: 0, potions: 0, manaPotions: 0, herbs: 0, crystals: 0, paiPelts: 0,
    handEquip: [], backpackEquip: [],
    potionBag: "mao", manaPotionBag: "mao", herbBag: "mao",
    crystalBag: "mao", peltBag: "mao",
  };
}

/** Limpa um pool vindo do cliente ou do banco: contagens nunca
    negativas, bags válidas, equipamentos só ids conhecidos
    (quando validEquip é passado). Nada é inventado nem somado. */
export function cleanPool(
  raw: unknown, validEquip?: (id: string) => boolean,
): SharedPool {
  if (!raw || typeof raw !== "object") return emptyPool();
  const p = raw as Partial<SharedPool>;
  return {
    gold: count(p.gold),
    potions: count(p.potions),
    manaPotions: count(p.manaPotions),
    herbs: count(p.herbs),
    crystals: count(p.crystals),
    paiPelts: count(p.paiPelts),
    handEquip: equipList(p.handEquip, validEquip).slice(0, 60),
    backpackEquip: equipList(p.backpackEquip, validEquip).slice(0, 60),
    potionBag: bag(p.potionBag),
    manaPotionBag: bag(p.manaPotionBag),
    herbBag: bag(p.herbBag),
    crystalBag: bag(p.crystalBag),
    peltBag: bag(p.peltBag),
  };
}

type StackKey = "potions" | "manaPotions" | "herbs" | "crystals" | "paiPelts";
const STACKS: { count: StackKey; bag: keyof SharedPool }[] = [
  { count: "potions", bag: "potionBag" },
  { count: "manaPotions", bag: "manaPotionBag" },
  { count: "herbs", bag: "herbBag" },
  { count: "crystals", bag: "crystalBag" },
  { count: "paiPelts", bag: "peltBag" },
];

/** Slots distintos ocupados numa bag: cada pilha com quantidade
    ocupa 1 slot na bag onde ela mora; cada equipamento guardado
    ocupa o seu. */
export function poolBagCount(pool: SharedPool, which: MarriageBagId): number {
  const stacks = STACKS.filter(
    (s) => pool[s.count] > 0 && pool[s.bag] === which,
  ).length;
  return stacks + (which === "mao" ? pool.handEquip.length : pool.backpackEquip.length);
}

export const poolSlotCount = (pool: SharedPool): number =>
  poolBagCount(pool, "mao") + poolBagCount(pool, "mochila");

/** Reorganiza só a DISTRIBUIÇÃO entre as bags, sem criar nem
    apagar item: excedente da bag de mão desce para a mochila e
    excedente da mochila sobe para a mão se couber. Se o total
    passar da capacidade das duas, o excedente fica na mochila
    mesmo assim — item nenhum some. */
export function rebalancePool(input: SharedPool): SharedPool {
  const pool: SharedPool = {
    ...input,
    handEquip: [...input.handEquip],
    backpackEquip: [...input.backpackEquip],
  };
  while (poolBagCount(pool, "mao") > MARRIAGE_HAND_CAPACITY && pool.handEquip.length > 0) {
    const moved = pool.handEquip.pop();
    if (moved) pool.backpackEquip.push(moved);
  }
  while (
    poolBagCount(pool, "mochila") > MARRIAGE_BACKPACK_CAPACITY &&
    poolBagCount(pool, "mao") < MARRIAGE_HAND_CAPACITY &&
    pool.backpackEquip.length > 0
  ) {
    const moved = pool.backpackEquip.pop();
    if (moved) pool.handEquip.push(moved);
  }
  return pool;
}

/** Casa = junta tudo: ouro e pilhas somam, equipamentos das
    bags dos dois entram todos no pool (inclusive cópias do
    mesmo equipamento, uma de cada um). A pilha somada mora na
    bag onde um dos dois já guardava ela. */
export function sumPools(a: SharedPool, b: SharedPool): SharedPool {
  const stackBag = (key: StackKey, bagKey: keyof SharedPool): MarriageBagId => {
    if (a[key] > 0) return a[bagKey] as MarriageBagId;
    if (b[key] > 0) return b[bagKey] as MarriageBagId;
    return "mao";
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
    potionBag: stackBag("potions", "potionBag"),
    manaPotionBag: stackBag("manaPotions", "manaPotionBag"),
    herbBag: stackBag("herbs", "herbBag"),
    crystalBag: stackBag("crystals", "crystalBag"),
    peltBag: stackBag("paiPelts", "peltBag"),
  });
}

/** Divórcio justo: devolve [parte de quem pediu, parte do
    cônjuge]. Ouro e pilhas partem meio a meio (se sobrar 1,
    fica com o cônjuge, que não pediu o divórcio). Equipamentos
    são repartidos do mais valioso para o menos, sempre para o
    lado que está com menos valor acumulado, então os dois lados
    ficam o mais perto possível em valor e quantidade. Nada é
    duplicado: cada item vai para um lado só. */
export function splitPool(
  pool: SharedPool, priceOf: (id: string) => number,
): [SharedPool, SharedPool] {
  const mine = emptyPool();
  const theirs = emptyPool();
  const half = (total: number): [number, number] => {
    const other = Math.ceil(total / 2);
    return [total - other, other];
  };
  [mine.gold, theirs.gold] = half(pool.gold);
  for (const s of STACKS) {
    [mine[s.count], theirs[s.count]] = half(pool[s.count]);
    (mine[s.bag] as MarriageBagId) = pool[s.bag] as MarriageBagId;
    (theirs[s.bag] as MarriageBagId) = pool[s.bag] as MarriageBagId;
  }
  const items = [
    ...pool.handEquip.map((id) => ({ id, bag: "mao" as MarriageBagId })),
    ...pool.backpackEquip.map((id) => ({ id, bag: "mochila" as MarriageBagId })),
  ].sort((x, y) => priceOf(y.id) - priceOf(x.id) || x.id.localeCompare(y.id));
  let myValue = 0;
  let theirValue = 0;
  for (const item of items) {
    const price = Math.max(0, priceOf(item.id));
    const myCount = mine.handEquip.length + mine.backpackEquip.length;
    const theirCount = theirs.handEquip.length + theirs.backpackEquip.length;
    const toMe = myValue < theirValue ||
      (myValue === theirValue && myCount <= theirCount);
    const target = toMe ? mine : theirs;
    if (item.bag === "mao") target.handEquip.push(item.id);
    else target.backpackEquip.push(item.id);
    if (toMe) myValue += price; else theirValue += price;
  }
  return [rebalancePool(mine), rebalancePool(theirs)];
}

export function poolsEqual(a: SharedPool, b: SharedPool): boolean {
  return a.gold === b.gold && a.potions === b.potions &&
    a.manaPotions === b.manaPotions && a.herbs === b.herbs &&
    a.crystals === b.crystals && a.paiPelts === b.paiPelts &&
    a.potionBag === b.potionBag && a.manaPotionBag === b.manaPotionBag &&
    a.herbBag === b.herbBag && a.crystalBag === b.crystalBag &&
    a.peltBag === b.peltBag &&
    a.handEquip.length === b.handEquip.length &&
    a.backpackEquip.length === b.backpackEquip.length &&
    a.handEquip.every((id, i) => id === b.handEquip[i]) &&
    a.backpackEquip.every((id, i) => id === b.backpackEquip[i]);
}

const multiset = (ids: string[]): Map<string, number> => {
  const map = new Map<string, number>();
  for (const id of ids) map.set(id, (map.get(id) ?? 0) + 1);
  return map;
};

/** Junta uma mudança local com o pool que o cônjuge já mudou no
    servidor, sem perder nem duplicar: `base` é o último pool
    sincronizado, `local` é o pool deste aparelho agora e
    `authoritative` é o pool atual do servidor. Ouro/pilhas
    aplicam só a diferença local sobre o servidor; equipamentos
    aplicam só o que entrou/saiu de verdade (mover entre bags
    não duplica, porque a conta é pelo total das duas bags). */
export function mergePoolDelta(
  authoritative: SharedPool, base: SharedPool, local: SharedPool,
): SharedPool {
  const out: SharedPool = {
    ...authoritative,
    handEquip: [...authoritative.handEquip],
    backpackEquip: [...authoritative.backpackEquip],
  };
  const applyCount = (key: "gold" | StackKey) => {
    out[key] = Math.max(0, authoritative[key] + (local[key] - base[key]));
  };
  applyCount("gold");
  for (const s of STACKS) {
    applyCount(s.count);
    /* a pilha mudou de bag neste aparelho: vale a mudança,
       a menos que o cônjuge também tenha mexido nela */
    if (local[s.bag] !== base[s.bag] && authoritative[s.bag] === base[s.bag]) {
      (out[s.bag] as MarriageBagId) = local[s.bag] as MarriageBagId;
    }
  }
  const baseTotal = multiset([...base.handEquip, ...base.backpackEquip]);
  const localTotal = multiset([...local.handEquip, ...local.backpackEquip]);
  const ids = new Set([...baseTotal.keys(), ...localTotal.keys()]);
  for (const id of ids) {
    const delta = (localTotal.get(id) ?? 0) - (baseTotal.get(id) ?? 0);
    if (delta < 0) {
      /* saíram -delta cópias neste aparelho (equipou, vendeu):
         tira do pool do servidor, da bag onde elas estavam */
      let toRemove = -delta;
      const removeFrom = (list: string[]) => {
        for (let i = list.length - 1; i >= 0 && toRemove > 0; i--) {
          if (list[i] === id) { list.splice(i, 1); toRemove--; }
        }
      };
      const baseHand = base.handEquip.filter((x) => x === id).length;
      const localHand = local.handEquip.filter((x) => x === id).length;
      if (localHand < baseHand) { removeFrom(out.handEquip); removeFrom(out.backpackEquip); }
      else { removeFrom(out.backpackEquip); removeFrom(out.handEquip); }
    } else if (delta > 0) {
      /* entraram delta cópias novas: vão para a bag onde elas
         entraram neste aparelho */
      const baseHand = base.handEquip.filter((x) => x === id).length;
      const localHand = local.handEquip.filter((x) => x === id).length;
      const toHand = Math.max(0, Math.min(delta, localHand - baseHand));
      for (let i = 0; i < toHand; i++) out.handEquip.push(id);
      for (let i = toHand; i < delta; i++) out.backpackEquip.push(id);
    } else {
      /* só mudou de bag neste aparelho: move no servidor só se
         o cônjuge não mexeu na distribuição desse item */
      const baseHand = base.handEquip.filter((x) => x === id).length;
      const localHand = local.handEquip.filter((x) => x === id).length;
      const authHand = authoritative.handEquip.filter((x) => x === id).length;
      if (localHand !== baseHand && authHand === baseHand) {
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
