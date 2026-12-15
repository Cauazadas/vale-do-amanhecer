/* Cavaleiro da Capa Vermelha (troca em 2026-12-15): a folha
   que Cauã mandou não ficou bacana no jogo, então ele pediu
   um parecido da internet e mandou o pacote "Top-Down
   Heroes" v2.1 (Pixelwright Studio) — o Knight dele é o
   cavaleiro de capa vermelha nas costas, escudo redondo
   vermelho e espada. Licença do pacote (LICENSE.txt):
   uso em projetos pessoais e comerciais permitido, pode
   editar/recortar e embarcar no jogo; não pode redistribuir
   os arquivos soltos nem reivindicar como obra própria.
   Crédito apreciado, não exigido: "Characters: Top-Down
   Heroes by Pixelwright Studio".

   Nada redesenhado: atlas-capa-vermelha.png é a folha do
   Knight (células de 64x56, pivô dos pés em x=32, y=52)
   só sem as linhas de correr — a pedido de Cauã o
   personagem só anda, na velocidade única de andar do jogo,
   sem animação de corrida, poeira ou inclinação — e sem a
   sombrinha assada embaixo dos pés (o jogo desenha a sombra
   oval de sempre, igual aos outros trajes). Linhas do
   atlas, cada uma nas 4 direções retas (baixo/esquerda/
   direita/cima): parado 0-3 (4 quadros), andar 4-7 (8),
   ataque 8-11 (9, espada com arco do golpe), dano 12-15
   (3, primeiro quadro é o flash branco do pacote) e morte
   16-19 (9, cai e fica deitado). Arma/armadura equipadas
   não mudam a imagem dele (só os números), igual ao
   Principal e ao Cavaleiro. */

import atlasCapaVermelhaUrl from "./assets/atlas-capa-vermelha.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL_W = 64;
const CELL_H = 56;
const ANCHOR_X = 32;
/* pivô dos pés do pacote (sheet.json), sola logo acima */
const GROUND_Y = 52;
/* altura em pé do corpo na célula (topo da cabeça à sola) */
const BODY_H = 28;

const IDLE_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const WALK_ROW: Record<Dir, number> = { down: 4, left: 5, right: 6, up: 7 };
const ATTACK_ROW: Record<Dir, number> = { down: 8, left: 9, right: 10, up: 11 };
const HURT_ROW: Record<Dir, number> = { down: 12, left: 13, right: 14, up: 15 };
const DEATH_ROW: Record<Dir, number> = { down: 16, left: 17, right: 18, up: 19 };

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCapaVermelhaUrl;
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
    cx - ANCHOR_X * scale, feetY - GROUND_Y * scale,
    CELL_W * scale, CELL_H * scale,
  );
  ctx.restore();
}

export interface CapaVermelhaOpts {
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
  /** fase do andar amarrada na distância deslizada no bloco
      de 64 (principalWalkPhase: 4 unidades = um bloco): os
      8 quadros do pacote cabem num bloco só, então a pose
      anda o dobro da fase e o ciclo fecha exato no bloco */
  walkPhase?: number;
}

/** Desenha o Cavaleiro da Capa Vermelha na mesma unidade `u`
    do elenco: corpo de 28px da célula vira as mesmas ~66
    unidades de grade do Personagem Principal, pés em
    (cx, feetY) com a sombra oval de sempre, escala uniforme
    sem esticar. Só anda — não há quadro nem velocidade de
    corrida para ele. Parado guarda a última direção, com a
    respiração do pacote nas 4 direções. */
export function drawCapaVermelha(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CapaVermelhaOpts = {},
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
  const col = (frames: number) =>
    Math.min(frames - 1, Math.floor(animProgress * frames));

  if (anim === "ataque" || anim === "habilidade") {
    drawCell(ctx, ATTACK_ROW[dir], col(9), cx, feetY, scale);
    return;
  }
  if (anim === "dano") {
    drawCell(ctx, HURT_ROW[dir], col(3), cx, feetY, scale);
    return;
  }
  if (anim === "morrendo") {
    drawCell(ctx, DEATH_ROW[dir], col(9), cx, feetY, scale);
    return;
  }
  if (anim === "vitoria") {
    /* pulinho de frente com o quadro do parado */
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7 * u;
    drawCell(ctx, IDLE_ROW.down, 0, cx, feetY - lift, scale);
    return;
  }
  if (anim === "sentado") {
    /* sem quadro sentado no pacote: parado de frente */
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
    /* parado respira no ritmo do pacote (4 fps), guardando a
       última direção, sem virar para a frente */
    const step = Math.floor(time / 0.25) % 4;
    drawCell(ctx, IDLE_ROW[dir], step, cx, feetY, scale);
  }
}
