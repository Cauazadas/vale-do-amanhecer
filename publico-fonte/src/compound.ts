/* ============================================================
   Objetos compostos — PRIMEIRO TESTE (pedido de Cauã,
   2026-12-14; só na versão teste, sem publicar).

   Um objeto composto é formado por várias peças independentes:
   - a peça-base define a posição do objeto no mapa (baseX/baseY),
     a colisão e a linha do Y-Sort;
   - as peças filhas são sprites posicionados com coordenadas
     relativas dx/dy a partir da base, cada uma na sua Layer
     (ver layers.ts);
   - a sombra é única, desenhada uma vez na base, na Layer Ground.

   Y-Sort: TODAS as peças entram na fila com depthY = baseY (a
   linha onde o objeto pisa no chão), nunca com o y da própria
   peça. É isso que faz o personagem passar ATRÁS da copa quando
   está acima da base (y menor: desenha antes da copa) e NA
   FRENTE quando está abaixo da base (y maior: desenha depois),
   mesmo que a copa se estenda vários blocos para cima e para os
   lados. Dentro do objeto, peças com o mesmo depthY desenham na
   ordem em que foram declaradas (de trás para a frente).

   Colisão: só o pé do tronco (a peça-base). A copa não
   bloqueia nada: dá para passar por baixo dela, atrás e na
   frente, e só o tronco em si é sólido. As peças filhas não
   têm colisão própria. Movimentação, combate e save não
   conhecem este módulo: ele só desenha e responde essa
   colisão, igualzinho ao objeto antigo que ele testa.

   Primeiro teste: UMA árvore composta na Região Oeste, no mesmo
   lugar de uma árvore antiga existente (1420, 360). A árvore
   antiga continua em OESTE_TREES (game.ts) e volta na hora
   desligando "Árvore composta (teste)" no OPTION. Nenhuma outra
   árvore/região foi tocada.

   Correção visual (2026-12-14): a primeira versão desenhava a
   peça-base como outra copa top-down, então o tronco nunca
   aparecia — a base era só posição/colisão/Y-Sort com uma copa
   por cima. Agora a peça-base É o tronco marrom recortado da
   imagem que Cauã mandou (desenhado de verdade, na Layer
   Environment), a copa verde recortada da mesma imagem é a
   peça filha acima dele (Foreground, dx/dy), a sombra continua
   única na base (Ground). Y-Sort continua pela base: quem
   contorna por trás fica atrás de tronco e copa; pela frente,
   na frente dos dois — e dá para passar por baixo da copa,
   só o pé do tronco bloqueia.
   ============================================================ */
import type { LayerQueue, RenderLayer } from "./layers";
import { isTrailCleared, trailObjectBroughtBack } from "./trail-editor";
import arvoreCompostaCopaUrl from "./assets/arvore-composta-copa.png";
import arvoreCompostaTroncoUrl from "./assets/arvore-composta-tronco.png";
import pedraCompostaBaseUrl from "./assets/pedra-composta-base.png";
import pedraCompostaPedrinhaEsquerdaUrl from "./assets/pedra-composta-pedrinha-esquerda.png";
import pedraCompostaPedrinhaDireitaUrl from "./assets/pedra-composta-pedrinha-direita.png";

type Ctx = CanvasRenderingContext2D;

/** Uma peça de um objeto composto: sprite independente,
    posicionado por dx/dy relativos à base, na sua Layer. */
export interface CompoundPiece {
  id: string;
  /** Deslocamento horizontal a partir da base (unidades do mapa). */
  dx: number;
  /** Deslocamento vertical a partir da base (negativo = para cima). */
  dy: number;
  /** Layer existente onde a peça desenha (layers.ts). */
  layer: RenderLayer;
  /** Peça acompanha o balanço de vento do objeto (copa sim,
      sombra não). O balanço é calculado uma vez pela base, para
      as peças nunca descolarem umas das outras. */
  sway?: boolean;
  /** Desenha a peça com a base dela em (x, y) = base + dx/dy. */
  draw: (ctx: Ctx, x: number, y: number) => void;
}

/** Elipse de colisão relativa à base: só o pé da peça-base
    (o tronco); a copa não bloqueia (ver o objeto). */
export interface CompoundCollision {
  dx: number;
  dy: number;
  rx: number;
  ry: number;
}

export interface CompoundObject {
  id: string;
  /** Posição da peça-base no mapa: define colisão e Y-Sort. */
  baseX: number;
  baseY: number;
  collision: CompoundCollision;
  /** Peças de trás para a frente (a sombra primeiro). */
  pieces: CompoundPiece[];
}

/** Colisão do objeto composto: a elipse do pé da peça-base
    declarada no objeto. As peças filhas não colidem por si —
    passa por baixo da copa, só o tronco bloqueia. */
export function compoundCollides(obj: CompoundObject, x: number, y: number): boolean {
  const c = obj.collision;
  const dx = (x - (obj.baseX + c.dx)) / c.rx;
  const dy = (y - (obj.baseY + c.dy)) / c.ry;
  return dx * dx + dy * dy < 1;
}

/* Interruptor do primeiro teste ("Árvore composta (teste)" no
   OPTION): ligado, vale a árvore composta (colisão só no pé
   do tronco); desligado, a árvore antiga
   volta no mesmo lugar com a colisão antiga dela. O App
   sincroniza este flag com a configuração salva no aparelho. */
let compoundTreeTestEnabled = true;
export function setCompoundTreeTestEnabled(enabled: boolean): void {
  compoundTreeTestEnabled = enabled;
}
export function isCompoundTreeTestEnabled(): boolean {
  return compoundTreeTestEnabled;
}

/**
 * Coloca o objeto composto na fila de Layers: cada peça na sua
 * Layer, todas com depthY = baseY (Y-Sort pela base). A sombra
 * (Layer Ground) desenha sobre o chão e sob todo o resto.
 */
export function enqueueCompoundObject(
  queue: LayerQueue,
  ctx: Ctx,
  obj: CompoundObject,
  t: number,
  calm: boolean,
  alpha = 1,
): void {
  /* balanço de vento único, calculado pela base (mesma fórmula e
     amplitude da árvore antiga), para a copa inteira balançar
     junto sem as peças descolarem */
  const sway = calm ? 0 : Math.sin(t * 1.15 + obj.baseX * 0.013 + obj.baseY * 0.007) * 0.7;
  for (const piece of obj.pieces) {
    const x = obj.baseX + piece.dx + (piece.sway ? sway : 0);
    const y = obj.baseY + piece.dy;
    /* alpha < 1 é a prévia fantasma do editor de objetos: mesma
       peça, mesma Layer e mesmo Y-Sort pela base, só translúcida */
    queue.add(piece.layer, obj.baseY, () => {
      if (alpha >= 1) { piece.draw(ctx, x, y); return; }
      ctx.save();
      ctx.globalAlpha = alpha;
      piece.draw(ctx, x, y);
      ctx.restore();
    });
  }
}

/* ---------- primeiro teste: árvore composta da Região Oeste ----------
   Árvore completa recortada da imagem que Cauã mandou
   (2026-12-14, árvore de copa verde e tronco marrom sobre fundo
   branco), separada em duas peças sem redesenhar:
   - sombra única (Ground), uma só para o objeto inteiro;
   - peça-base: o TRONCO marrom (arvore-composta-tronco.png,
     98x79), dx=0, dy=0, Layer Environment — desenhado de
     verdade, com a base das raízes exatamente em (baseX, baseY);
   - peça filha: a COPA verde (arvore-composta-copa.png,
     243x180), dx=+1.5, dy=-14.5, Layer Foreground, assentada acima
     do tronco e sobrepondo o topo dele em ~5 unidades, igual
     à imagem original (a copa cobre o nascimento do tronco).
   Cauã pediu a árvore bem menor (2026-12-14): cerca de
   metade do tamanho que ela tinha, proporcional ao
   personagem. O objeto inteiro encolheu pelo mesmo fator
   (TREE_SCALE=0,5) — copa, tronco, sombra, dx/dy e colisão
   juntos, sem deformar nada. No mapa ela mede ~62 de
   largura por ~61 de altura: tronco marrom visível de ~15
   de altura na parte inferior e copa de ~46 acima dele.
   Colisão só no pé do tronco (Cauã pediu para retirar a
   parede invisível que cobria embaixo da copa): elipse
   pequena nas raízes (rx=13, ry=8, centro 3 acima da base,
   acompanhando os ~25 de largura do tronco), então dá para
   passar por baixo da copa, atrás e na frente, e só o
   tronco em si é sólido. Todas as peças entram no
   Y-Sort com depthY = baseY (enqueueCompoundObject), então
   quem contorna por trás continua atrás de tronco+copa e
   quem contorna pela frente, na frente dos dois.
   A base fica no mesmo ponto da árvore antiga que ela testa
   (1420, 360 em OESTE_TREES), perto da entrada leste da Região
   Oeste e ao norte do caminho de terra. */
/* fator único da árvore composta: tudo (peças, dx/dy, sombra e
   colisão) multiplica por ele, então encolher/crescer mantém a
   proporção exata da imagem e o tronco visível embaixo */
const TREE_SCALE = 0.5;
const TRUNK_W = 50 * TREE_SCALE;
const TRUNK_H = 40 * TREE_SCALE;
const CANOPY_W = 124 * TREE_SCALE;
const CANOPY_H = 92 * TREE_SCALE;

const pieceImages = new Map<string, HTMLImageElement>();
function pieceImage(url: string): HTMLImageElement {
  let img = pieceImages.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    pieceImages.set(url, img);
  }
  return img;
}

/** Uma peça-sprite com a base dela (centro inferior) em (x, y). */
function spritePiece(
  id: string,
  url: string,
  dx: number,
  dy: number,
  w: number,
  h: number,
  layer: RenderLayer,
  sway = false,
): CompoundPiece {
  return {
    id, dx, dy, layer, sway,
    draw: (ctx, x, y) => {
      const img = pieceImage(url);
      if (!img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x - w / 2, y - h, w, h);
      ctx.restore();
    },
  };
}

export const OESTE_COMPOUND_TREE: CompoundObject = {
  id: "oeste-arvore-composta-teste",
  baseX: 1420,
  baseY: 360,
  /* colisão só no pé do tronco (sem parede invisível embaixo
     da copa): elipse rx=13/ry=8 centrada 3 acima da base,
     acompanhando a largura das raízes (~25) */
  collision: { dx: 0, dy: -6 * TREE_SCALE, rx: 26 * TREE_SCALE, ry: 16 * TREE_SCALE },
  pieces: [
    {
      /* sombra única do objeto inteiro, na base (Layer Ground):
         uma elipse suave só — tronco e copa não têm sombra
         própria (a sombra cinza da imagem original foi removida
         no recorte justamente para não duplicar) */
      id: "sombra-unica", dx: 0, dy: 0, layer: "ground",
      draw: (ctx, x, y) => {
        ctx.save();
        ctx.fillStyle = "rgba(14,48,10,0.32)";
        ctx.beginPath();
        ctx.ellipse(x, y - 3 * TREE_SCALE, 56 * TREE_SCALE, 11 * TREE_SCALE, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(10,38,8,0.30)";
        ctx.beginPath();
        ctx.ellipse(x, y - 2 * TREE_SCALE, 36 * TREE_SCALE, 8 * TREE_SCALE, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    },
    /* peça-base DESENHADA: tronco marrom com raízes, base em
       (baseX, baseY), Layer Environment */
    spritePiece(
      "peca-base-tronco", arvoreCompostaTroncoUrl,
      0, 0, TRUNK_W, TRUNK_H, "environment",
    ),
    /* peça filha: copa verde independente acima do tronco
       (base da copa ~15 acima da base, cobrindo o topo do
       tronco e deixando ~15 de tronco marrom visível embaixo),
       Layer Foreground, balanço de vento leve */
    spritePiece(
      "copa-filha", arvoreCompostaCopaUrl,
      3 * TREE_SCALE, -29 * TREE_SCALE, CANOPY_W, CANOPY_H, "foreground", true,
    ),
  ],
};

/* ---------- segundo objeto: pedra composta da Região Oeste ----------
   Pedra cinza recortada da imagem que Cauã mandou (2026-12-14,
   pedra grande com duas pedrinhas na frente sobre fundo branco
   com sombra suave), separada em três peças sem redesenhar —
   a sombra da foto saiu no recorte para não duplicar com a
   sombra única do objeto:
   - sombra única (Ground), uma só para o objeto inteiro;
   - peça-base: a PEDRA GRANDE (pedra-composta-base.png,
     261x225), Layer Environment — é ela que define a posição,
     a colisão (elipse no pé dela) e o Y-Sort do objeto;
   - peças filhas: as duas PEDRINHAS da frente
     (pedra-composta-pedrinha-esquerda.png 90x47 e
     -direita.png 62x36), Layer Environment, posicionadas com
     dx/dy relativos à base nas mesmas posições relativas da
     imagem original, sem colisão própria.
   Correção da flutuação (2026-12-14, pedido de Cauã): os
   recortes não têm espaço transparente sobrando (bbox cheio,
   só ~2px de fade de alpha no rodapé), mas a âncora antiga
   era o pé da pedrinha da esquerda — a pedra grande desenhava
   com dy=-48*ROCK_K, ou seja, o pé dela ficava ~10 unidades
   ACIMA da linha do chão, e a sombra única ficava centrada
   embaixo dela, separada: a pedra parecia flutuar, com a
   franja de sombra da foto no rodapé do recorte somando uma
   segunda sombra deslocada. Agora a âncora é a BASE DA
   ROCHA: (baseX, baseY) é o centro da pedra grande e a linha
   do chão onde ela apoia (pé em baseY+1, dentro da sombra
   única apertada e colada nela); as pedrinhas ficam na
   frente sobrepondo o pé dela (pés em baseY+2 e baseY+3,
   como na imagem original) e a colisão acompanha o pé
   apoiado. Pixels originais preservados, sem redesenhar.
   Proporcional à árvore composta vizinha (62 de largura) e ao
   personagem (~64): a pedra grande mede 56 de largura por ~48
   de altura no mapa e o objeto inteiro ~50 de altura, pelo
   mesmo fator ROCK_K em todas as peças, dx/dy e colisão, sem
   deformar a imagem. Fica em (1312, 452), perto da árvore
   composta (1420, 360), na grama ao norte do caminho de terra
   (que começa em y=470), sem bloquear a entrada nem o caminho.
   Diferente da árvore, a pedra não substitui nenhum objeto
   antigo: é uma adição, então fica sempre no mapa (o
   interruptor do OPTION continua sendo só da árvore). */
/* fator único da pedra composta: 261px da imagem viram 56
   unidades no mapa; peças, dx/dy e colisão multiplicam por
   ele, mantendo a proporção exata da imagem */
const ROCK_K = 56 / 261;

export const OESTE_COMPOUND_ROCK: CompoundObject = {
  id: "oeste-pedra-composta",
  baseX: 1312,
  baseY: 452,
  /* colisão só no pé da pedra grande (a peça-base): elipse
     rx=24/ry=9 centrada 5 acima da base, acompanhando os 56
     de largura da pedra apoiada no chão; as pedrinhas filhas
     não bloqueiam */
  collision: { dx: 0, dy: -5, rx: 24, ry: 9 },
  pieces: [
    {
      /* sombra única do objeto inteiro, colada na base da
         pedra grande (Layer Ground): elipse apertada centrada
         1 acima da linha do chão, então o pé da pedra (1
         abaixo da base) fica DENTRO dela e a franja de sombra
         da foto no rodapé do recorte se mistura nela — sem
         sombra duplicada nem deslocada */
      id: "sombra-unica", dx: 0, dy: 0, layer: "ground",
      draw: (ctx, x, y) => {
        ctx.save();
        ctx.fillStyle = "rgba(14,48,10,0.30)";
        ctx.beginPath();
        ctx.ellipse(x, y - 1, 29, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(10,38,8,0.28)";
        ctx.beginPath();
        ctx.ellipse(x, y - 0.5, 19, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    },
    /* peça-base DESENHADA e ancorada pela BASE da rocha: o pé
       da pedra grande fica em (baseX, baseY + 1), apoiado na
       linha do chão e dentro da sombra única (antes ficava
       ~10 acima da base, flutuando), Layer Environment */
    spritePiece(
      "peca-base-pedra", pedraCompostaBaseUrl,
      0, 1, 261 * ROCK_K, 225 * ROCK_K, "environment",
    ),
    /* peça filha: pedrinha da direita na frente, encostando no
       pé da pedra grande (dx=+13,8, pé 2 abaixo da base),
       Layer Environment, sem colisão */
    spritePiece(
      "pedrinha-direita", pedraCompostaPedrinhaDireitaUrl,
      64.5 * ROCK_K, 2, 62 * ROCK_K, 36 * ROCK_K, "environment",
    ),
    /* peça filha: pedrinha da esquerda, a mais da frente
       (dx=-14,7, pé 3 abaixo da base, sobrepondo o pé da
       pedra grande igual à imagem original), Layer
       Environment, sem colisão */
    spritePiece(
      "pedrinha-esquerda", pedraCompostaPedrinhaEsquerdaUrl,
      -68.5 * ROCK_K, 3, 90 * ROCK_K, 47 * ROCK_K, "environment",
    ),
  ],
};

/* ---------- editor manual de objetos (teste, Região Oeste) ----------
   Cauã pediu um editor manual no celular para posicionar os
   objetos compostos da Região Oeste: selecionar a pedra
   (ID 2660) ou a árvore, tocar num bloco do mapa para ver a
   prévia, confirmar/cancelar, mover, remover e desfazer,
   salvando X/Y e a área. As posições editadas moram aqui como
   estado do módulo (igual ao interruptor da árvore): o App
   carrega/salva no aparelho (localStorage, com a área junto),
   sincroniza com setCompoundPlacements e o resto do jogo só
   lê — desenho (Layers/Y-Sort pela base) e colisão
   (oesteCollides em game.ts) usam o objeto já posicionado por
   placedCompoundObject, então mover/remover vale na hora para
   visual, colisão e profundidade, sem tocar em movimentação,
   combate nem save do personagem. Objeto removido não desenha
   nem colide; desfazer volta a posição anterior. */
export type CompoundObjectId = "pedra" | "arvore";

export interface CompoundPlacement {
  x: number;
  y: number;
  removed: boolean;
}

export type CompoundPlacements = Record<CompoundObjectId, CompoundPlacement>;

/** Posições originais (antes de qualquer edição): a árvore no
    lugar da árvore antiga que ela testa e a pedra perto dela. */
export const COMPOUND_DEFAULT_PLACEMENTS: CompoundPlacements = {
  arvore: { x: 1420, y: 360, removed: false },
  pedra: { x: 1312, y: 452, removed: false },
};

/** Lugar da árvore antiga em OESTE_TREES: com o teste ligado
    ela some dali mesmo se a árvore composta for movida pelo
    editor (quem volta desligando o OPTION é ela, ali). */
export const OESTE_OLD_TREE_POS = { x: 1420, y: 360 };

let compoundPlacements: CompoundPlacements = {
  arvore: { ...COMPOUND_DEFAULT_PLACEMENTS.arvore },
  pedra: { ...COMPOUND_DEFAULT_PLACEMENTS.pedra },
};

export function setCompoundPlacements(next: CompoundPlacements): void {
  compoundPlacements = {
    arvore: { ...next.arvore },
    pedra: { ...next.pedra },
  };
}

export function getCompoundPlacements(): CompoundPlacements {
  return {
    arvore: { ...compoundPlacements.arvore },
    pedra: { ...compoundPlacements.pedra },
  };
}

/** O objeto composto já na posição editada (baseX/baseY = X/Y
    salvos), ou null se foi removido pelo editor — ou se as
    áreas do centro-oeste estão limpas (só o chão) e ele não
    foi colocado de volta um a um pela lista do editor. Peças,
    dx/dy, sombra, colisão e Y-Sort são os mesmos do objeto
    original: só a base muda de lugar. */
export function placedCompoundObject(id: CompoundObjectId): CompoundObject | null {
  const placement = compoundPlacements[id];
  if (placement.removed) return null;
  if (isTrailCleared() && !trailObjectBroughtBack(`composto-${id}`)) return null;
  const base = id === "pedra" ? OESTE_COMPOUND_ROCK : OESTE_COMPOUND_TREE;
  return { ...base, baseX: placement.x, baseY: placement.y };
}

/** Prévia fantasma do editor: o objeto como ficaria com a base
    em (x, y), mesmo se ele estiver removido agora. */
export function previewCompoundObject(
  id: CompoundObjectId, x: number, y: number,
): CompoundObject {
  const base = id === "pedra" ? OESTE_COMPOUND_ROCK : OESTE_COMPOUND_TREE;
  return { ...base, baseX: x, baseY: y };
}
