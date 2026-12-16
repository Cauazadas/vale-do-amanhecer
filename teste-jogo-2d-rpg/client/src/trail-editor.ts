/* Editor completo da trilha (teste, só neste aparelho): Região
   Oeste, Aldeia do Rio e Campos Dourados editáveis por inteiro
   pelo celular — selecionar qualquer objeto que já existe
   (árvores, pedras, casas, placas, baú, poço e os outros props,
   flores, matinhos, NPCs, monstros e galinhas), tocar num bloco
   para a prévia, confirmar mover, apagar, adicionar coisa nova
   pelo catálogo, pintar o caminho/terreno (terra ou grama),
   desfazer e restaurar o original.

   As edições moram aqui como estado do módulo (igual aos objetos
   compostos em compound.ts): o App carrega/salva no aparelho
   (localStorage, fora do save do personagem — quest, inventário
   e progresso nunca são tocados) e sincroniza com
   setTrailEdits; desenho (Layers/Y-Sort), colisão, interação e
   minimapa leem daqui através dos ajudantes de game.ts/App.tsx,
   então mover/apagar/adicionar vale na hora em tudo.

   Formato:
   - overrides: objeto que já existia, pelo id estável dele
     (ex.: "oeste-arvore-3", "aldeia-casa-1", "npc-ravi",
     "mob-42") -> nova base X/Y e/ou removido. Sem override,
     vale a posição original do código.
   - added: objeto novo do catálogo, com id próprio, área, tipo
     e base X/Y. Apagar um adicionado tira ele da lista.
   - terrain: caminho/terreno pintado bloco a bloco na grade
     de movimento (64x64, centros em 48+64k, igual ao bloco de
     andar — pedido de Cauã em 2026-12-15, o quadradinho de 40
     era pequeno demais): "terra" desenha caminho no bloco
     inteiro onde era grama, "grama" apaga o caminho no bloco
     inteiro onde era terra. Chave "area:64:coluna:linha".
     Pintura antiga da grade 40 ("area:coluna:linha") migra na
     leitura para o bloco 64 que contém o centro dela, por
     maioria quando várias caem no mesmo bloco. Sem pintura,
     vale o caminho original de cada região.
   - cleared: áreas limpas a pedido de Cauã (2026-12-15) — nas
     três regiões do centro-oeste fica só o chão (grama e
     caminho de terra, com a pintura de terreno dele): todo
     objeto original (árvores, matinhos, flores, props, casas,
     pedras, placas, baú, compostos, NPCs, monstros e galinhas)
     some do desenho, da colisão, da interação e do minimapa,
     e as travessias pelas bordas continuam iguais. É o estado
     inicial agora; "Restaurar original" no editor volta tudo
     (cleared=false, sem edições) e "Limpar (só chão)" limpa de
     novo. Objeto original colocado de volta um a um pela lista
     do editor ganha override próprio e aparece mesmo limpo;
     objeto novo do catálogo também aparece (é ele montando o
     mapa do jeito dele a partir do chão). */

export type TrailAreaId = "oeste" | "aldeia" | "campos";

export const TRAIL_AREA_IDS: TrailAreaId[] = ["oeste", "aldeia", "campos"];

export const isTrailArea = (areaId: string): areaId is TrailAreaId =>
  areaId === "oeste" || areaId === "aldeia" || areaId === "campos";

/** Tipos do catálogo de adicionar (arte que já existe no jogo,
    recortada das folhas/ZIPs de Cauã — nada redesenhado; o
    fantasma é o mob original em layers de fantasma-oeste.ts e
    o vampiro vem das folhas do ZIP de Cauã, vampiro-oeste.ts). */
export type TrailCatalogKind =
  | "arvore" | "arvore-verde" | "arvore-outono" | "arbusto"
  | "pedra" | "pedra-musgo" | "flor-azul" | "flor-amarela"
  | "matinho" | "girassois" | "trigo" | "placa" | "cerca"
  | "casa" | "poco" | "barraca" | "fogueira" | "banco" | "barril"
  | "galinha" | "slime" | "lobo" | "goblin" | "esqueleto" | "fantasma" | "vampiro";

export interface TrailOverride {
  x: number;
  y: number;
  removed: boolean;
}

export interface TrailAddedObject {
  id: string;
  area: TrailAreaId;
  kind: TrailCatalogKind;
  x: number;
  y: number;
}

export type TrailTerrainPaint = "terra" | "grama";

export interface TrailEdits {
  overrides: Record<string, TrailOverride>;
  added: TrailAddedObject[];
  terrain: Record<string, TrailTerrainPaint>;
  /** true = centro-oeste limpo, só o chão (ver cabeçalho) */
  cleared: boolean;
}

/** Mapa original das três regiões, sem edição nenhuma. */
export const emptyTrailEdits = (): TrailEdits => ({
  overrides: {},
  added: [],
  terrain: {},
  cleared: false,
});

/** Centro-oeste limpo: só grama e caminho, nada em cima. */
export const clearedTrailEdits = (): TrailEdits => ({
  overrides: {},
  added: [],
  terrain: {},
  cleared: true,
});

export const cloneTrailEdits = (edits: TrailEdits): TrailEdits => ({
  overrides: Object.fromEntries(
    Object.entries(edits.overrides).map(([id, o]) => [id, { ...o }]),
  ),
  added: edits.added.map((a) => ({ ...a })),
  terrain: { ...edits.terrain },
  cleared: edits.cleared,
});

/* estado inicial do módulo já limpo, igual ao que o App carrega
   do aparelho (sem nada salvo, as áreas abrem só com o chão) */
let trailEdits: TrailEdits = clearedTrailEdits();

export function setTrailEdits(next: TrailEdits): void {
  trailEdits = cloneTrailEdits(next);
}

export function getTrailEdits(): TrailEdits {
  return cloneTrailEdits(trailEdits);
}

/** As três regiões estão limpas (só o chão)? */
export const isTrailCleared = (): boolean => trailEdits.cleared;

/** Objeto original colocado de volta um a um pelo editor com as
    áreas limpas (override próprio, não removido). */
export const trailObjectBroughtBack = (id: string): boolean => {
  const o = trailEdits.overrides[id];
  return !!o && !o.removed;
};

/* NPCs que moram nas regiões da trilha: só eles somem com a
   limpeza — NPC de outra área (Ancião, Lume, Pai...) nunca é
   tocado, mesmo o desenho/minimapa perguntando por todos. */
const TRAIL_NPC_IDS = new Set([
  "npc-ravi", "npc-mira", "npc-tobe", "npc-nia", "npc-lino",
]);

/** Posição editada de um objeto que já existia nas regiões da
    trilha: override se houver (movido/removido/colocado de
    volta), senão a original — removido se as áreas estão
    limpas (só o chão). */
export function editedTrailPos(
  id: string, x: number, y: number,
): { x: number; y: number; removed: boolean } {
  const o = trailEdits.overrides[id];
  return o
    ? { x: o.x, y: o.y, removed: o.removed }
    : { x, y, removed: trailEdits.cleared };
}

/** O objeto original está fora do mapa? Override manda; sem
    override, áreas limpas tiram tudo da trilha (NPC de fora
    da trilha, nunca). */
export function trailObjectRemoved(id: string): boolean {
  const o = trailEdits.overrides[id];
  if (o) return o.removed;
  if (!trailEdits.cleared) return false;
  return id.startsWith("npc-") ? TRAIL_NPC_IDS.has(id) : true;
}

/** O objeto foi apagado de propósito pelo editor (override
    próprio), e não só escondido pela limpeza das áreas? O
    Fantasma da Trilha e os Vampiros do Oeste (mobs de teste)
    aparecem mesmo com as áreas limpas, para Cauã ver o teste
    sem restaurar o mapa inteiro — mas apagar/mover eles pelo
    editor continua valendo. */
export const trailObjectExplicitlyRemoved = (id: string): boolean =>
  trailEdits.overrides[id]?.removed === true;

/** Objetos adicionados pelo catálogo numa região. */
export const addedTrailObjects = (area: TrailAreaId): TrailAddedObject[] =>
  trailEdits.added.filter((a) => a.area === area);

/** Bloco de terreno: 64x64, o mesmo bloco do movimento
    (centros em 48+64k, bordas em 16+64k — TILE_SIZE/TILE_OFFSET
    do App.tsx). A prévia do editor e a pintura ocupam o bloco
    inteiro, alinhadas com onde o personagem anda. */
export const TRAIL_TERRAIN_BLOCK = 64;
const TRAIL_TERRAIN_CENTER = 48;

const trailTerrainCol = (v: number): number =>
  Math.floor((v - (TRAIL_TERRAIN_CENTER - TRAIL_TERRAIN_BLOCK / 2)) / TRAIL_TERRAIN_BLOCK);

/** Chave do bloco 64x64 que contém o ponto. */
export const trailTerrainKey = (area: TrailAreaId, x: number, y: number): string =>
  `${area}:${TRAIL_TERRAIN_BLOCK}:${trailTerrainCol(x)}:${trailTerrainCol(y)}`;

/** Centro (48+64k) do bloco de uma coluna/linha da grade 64. */
export const trailTerrainBlockCenter = (col: number, row: number): { x: number; y: number } => ({
  x: TRAIL_TERRAIN_CENTER + col * TRAIL_TERRAIN_BLOCK,
  y: TRAIL_TERRAIN_CENTER + row * TRAIL_TERRAIN_BLOCK,
});

/** Blocos pintados de uma região, com o centro de cada um,
    para o desenho do chão pintar o bloco 64x64 inteiro. */
export function trailPaintedTerrainBlocks(
  area: TrailAreaId,
): { x: number; y: number; paint: TrailTerrainPaint }[] {
  const out: { x: number; y: number; paint: TrailTerrainPaint }[] = [];
  for (const [key, paint] of Object.entries(trailEdits.terrain)) {
    const parts = key.split(":");
    if (parts[0] !== area || parts[1] !== String(TRAIL_TERRAIN_BLOCK)) continue;
    const col = Number(parts[2]); const row = Number(parts[3]);
    if (!Number.isInteger(col) || !Number.isInteger(row)) continue;
    out.push({ ...trailTerrainBlockCenter(col, row), paint });
  }
  return out;
}

/** Lê a pintura de terreno salva no aparelho: chave nova
    ("area:64:coluna:linha") vale como está; chave antiga da
    grade 40 ("area:coluna:linha") migra para o bloco 64 que
    contém o centro do quadradinho antigo — se vários caem no
    mesmo bloco com pinturas diferentes, ganha a maioria, e
    chave nova sempre ganha da antiga. Dado torto é ignorado. */
export function normalizeTrailTerrain(
  raw: Record<string, unknown>,
): Record<string, TrailTerrainPaint> {
  const out: Record<string, TrailTerrainPaint> = {};
  const legacyVotes = new Map<string, { terra: number; grama: number }>();
  for (const [key, paint] of Object.entries(raw)) {
    if (paint !== "terra" && paint !== "grama") continue;
    const parts = key.split(":");
    const area = parts[0] ?? "";
    if (!isTrailArea(area)) continue;
    if (parts.length === 4 && parts[1] === String(TRAIL_TERRAIN_BLOCK)) {
      const col = Number(parts[2]); const row = Number(parts[3]);
      if (!Number.isInteger(col) || !Number.isInteger(row)) continue;
      if (col < -1 || col > 24 || row < -1 || row > 17) continue;
      out[key] = paint;
    } else if (parts.length === 3) {
      const col = Number(parts[1]); const row = Number(parts[2]);
      if (!Number.isInteger(col) || !Number.isInteger(row)) continue;
      if (col < 0 || col > 39 || row < 0 || row > 27) continue;
      /* centro do quadradinho antigo de 40 -> bloco 64 dele */
      const nextKey = trailTerrainKey(area, col * 40 + 20, row * 40 + 20);
      const votes = legacyVotes.get(nextKey) ?? { terra: 0, grama: 0 };
      votes[paint] += 1;
      legacyVotes.set(nextKey, votes);
    }
  }
  for (const [key, votes] of legacyVotes) {
    if (key in out) continue;
    out[key] = votes.terra >= votes.grama ? "terra" : "grama";
  }
  return out;
}

/** Terreno pintado naquele ponto, ou null se vale o original. */
export function trailTerrainAt(
  area: TrailAreaId, x: number, y: number,
): TrailTerrainPaint | null {
  return trailEdits.terrain[trailTerrainKey(area, x, y)] ?? null;
}

/** Caminho de terra valendo a pintura do editor: pintado manda,
    sem pintura vale o caminho original da região. */
export function trailDirtWithPaint(
  area: TrailAreaId, x: number, y: number, originalDirt: boolean,
): boolean {
  const paint = trailTerrainAt(area, x, y);
  return paint === "terra" ? true : paint === "grama" ? false : originalDirt;
}

/** Quantas edições existem (para a barra do editor e o restaurar;
    áreas limpas contam como edição, para o Restaurar valer). */
export const trailEditCount = (edits: TrailEdits): number =>
  Object.keys(edits.overrides).length + edits.added.length +
  Object.keys(edits.terrain).length + (edits.cleared ? 1 : 0);
