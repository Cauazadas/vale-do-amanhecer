/* Cavaleiro (teste da internet, 2026-12-15): sprite grátis
   "Free Knight — Top-Down Pixel Art Character" (VibeForge),
   baixado por Cauã jr a pedido de Cauã para testar se uma foto
   da internet entra no jogo sem bugar. Licença do pacote:
   uso pessoal e comercial permitido, pode modificar e usar em
   jogos; não pode revender/redistribuir como asset solto.
   Nada redesenhado: é a folha inteira do pacote
   (assets/atlas-cavaleiro.png, 1920x1792), células de 192x128
   com a mesma âncora em todos os quadros (centro x=96, sola
   dos pés na linha 119), pixel nítido sem suavizar.

   Linhas da folha: parado sul/norte/leste/oeste (8 quadros
   cada), andando sul/norte/leste/oeste (8 cada), ataque
   leste/oeste (10 cada), morte leste/oeste (10 cada) e dano
   leste/oeste (4 cada). Andar e parado têm as 4 direções
   retas, sem diagonal; ataque/dano/morte só de lado no
   pacote, então olhando para cima/baixo o golpe sai de lado
   (recomendação do próprio pacote). */

import atlasCavaleiroUrl from "./assets/atlas-cavaleiro.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL_W = 192;
const CELL_H = 128;
const ANCHOR_X = 96;
/* linha logo abaixo da sola dos pés (bbox bottom exclusiva) */
const FEET_BOTTOM = 120;
/* altura em pé do cavaleiro na célula (com o penacho) */
const BODY_H = 82;

const IDLE_ROW: Record<Dir, number> = { down: 0, up: 1, right: 2, left: 3 };
const WALK_ROW: Record<Dir, number> = { down: 4, up: 5, right: 6, left: 7 };
/* ataque/morte/dano só existem de lado: direita e baixo usam o
   leste, esquerda e cima usam o oeste */
const sideRow = (dir: Dir, east: number, west: number) =>
  dir === "left" || dir === "up" ? west : east;

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCavaleiroUrl;
  }
  return atlas;
}

function drawCell(
  ctx: Ctx, row: number, col: number,
  cx: number, feetY: number, scale: number,
) {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img,
    col * CELL_W, row * CELL_H, CELL_W, CELL_H,
    cx - ANCHOR_X * scale, feetY - FEET_BOTTOM * scale,
    CELL_W * scale, CELL_H * scale,
  );
  ctx.restore();
}

export interface CavaleiroOpts {
  /** segundos, para o parado respirando (quadros do pacote) */
  time?: number;
  /** animação forçada (ataque/dano/morte), mesmo canal do Principal */
  anim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** 0..1 progresso do golpe genérico (jogador remoto) */
  attack?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância deslizada no bloco de
      64 (principalWalkPhase): 4 poses por bloco no Principal;
      aqui os 8 quadros do pacote cabem num bloco só, então a
      pose anda o dobro da fase e o ciclo fecha exato no bloco */
  walkPhase?: number;
}

/** Desenha o Cavaleiro na mesma unidade `u` do elenco: o corpo
    de 82px da célula vira as mesmas ~66 unidades de grade do
    Personagem Principal e dos outros trajes, pés em (cx, feetY)
    com a sombra oval de sempre. Escala uniforme, sem esticar.
    Andando usa os 8 quadros da direção amarrados no bloco;
    parado usa os 8 quadros de parado da direção no ritmo do
    pacote (110ms por quadro). */
export function drawCavaleiro(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CavaleiroOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));

  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    const col = Math.min(9, Math.floor(animProgress * 10));
    drawCell(ctx, sideRow(dir, 8, 9), col, cx, feetY, scale);
    return;
  }
  if (anim === "dano") {
    const col = Math.min(3, Math.floor(animProgress * 4));
    drawCell(ctx, sideRow(dir, 12, 13), col, cx, feetY, scale);
    return;
  }
  if (anim === "morrendo") {
    const col = Math.min(9, Math.floor(animProgress * 10));
    drawCell(ctx, sideRow(dir, 10, 11), col, cx, feetY, scale);
    return;
  }
  if (anim === "vitoria" || anim === "sentado") {
    /* sem quadro próprio no pacote: parado de frente */
    drawCell(ctx, IDLE_ROW.down, 0, cx, feetY, scale);
    return;
  }

  if (moving) {
    /* com walkPhase: 8 quadros por bloco de 64, sincronizado
       com o deslize; sem ela (prévia), ritmo pelo relógio */
    const step = opts.walkPhase !== undefined
      ? ((Math.floor(opts.walkPhase * 2) % 8) + 8) % 8
      : Math.floor(frame * 1.45) % 8;
    drawCell(ctx, WALK_ROW[dir], step, cx, feetY, scale);
  } else {
    const step = Math.floor(time / 0.11) % 8;
    drawCell(ctx, IDLE_ROW[dir], step, cx, feetY, scale);
  }
}
