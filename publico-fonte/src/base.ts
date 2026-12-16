/* Personagem base (começo do jogo): recortes reais da folha que
   Cauã mandou — masculino à esquerda, feminino à direita, os dois
   só de cueca/calcinha, carecas — com o fundo branco removido.
   Nada aqui redesenha o personagem por código: cada quadro é
   drawImage de um recorte do atlas transparente
   (assets/atlas-base.png, 864x624), pixelado, sem suavizar.

   A folha tem 4 quadros de andar por direção, nesta ordem de
   linhas: frente (baixo), esquerda, direita e costas (cima).
   No atlas cada quadro mora numa célula de 108x156 (a folha
   ampliada 3x, altura do corpo normalizada), com os pés perto
   da base da célula. */

import atlasBaseUrl from "./assets/atlas-base.png";
import { walkCycleIndex, type Dir, type Gender } from "./game";

type Ctx = CanvasRenderingContext2D;

const CELL_W = 108;
const CELL_H = 156;

const DIR_ROW: Record<Dir, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasBaseUrl;
  }
  return atlas;
}

export interface BaseOpts {
  /** segundos, para respiração parado e poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: acelera o ciclo de andar */
  run?: number;
  /** 0..1 progresso do golpe: avança o corpo na direção do ataque
      (a folha não tem quadro de ataque, então é só o avanço) */
  attack?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o personagem base com a mesma unidade `u` dos outros
    personagens: o corpo de ~144px do atlas vira ~66 unidades de
    grade, pés em (cx, feetY), sombra nos pés — mesmo tamanho dos
    trajes recortados e dos NPCs em todas as áreas. Andando usa os
    quatro quadros da direção do sexo escolhido; parado usa o
    primeiro quadro da direção com respiração leve. */
export function drawBase(
  ctx: Ctx, cx: number, feetY: number, u: number,
  gender: Gender, dir: Dir, frame: number, moving: boolean,
  opts: BaseOpts = {},
) {
  const scale = u * (66 / 144);
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;

  /* sombra oval nos pés */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* poeira atrás na corrida */
  if (moving && run > 0.35) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(150,130,100,${(0.3 * (1 - tDust) * run).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        cx + back * (9 + tDust * 14) * u,
        feetY + backY * (2 + tDust * 6) * u + (0.2 - tDust * 2.2) * u,
        (2.4 + tDust * 3.2) * u, (1.4 + tDust * 1.6) * u,
        0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  }

  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const colBase = gender === "feminino" ? 4 : 0;
  const step = !moving ? 0
    : opts.walkPhase !== undefined ? walkCycleIndex(opts.walkPhase, 4)
    : Math.floor(frame * (0.72 + run * 0.5)) % 4;
  const sx = (colBase + step) * CELL_W;
  const sy = DIR_ROW[dir] * CELL_H;
  const dw = CELL_W * scale;
  const dh = CELL_H * scale;
  const breath = moving ? 0 : Math.sin(time * 2.4) * 0.45 * u;
  /* golpe: o corpo avança um pouco na direção que está olhando */
  const atk = Math.max(0, Math.min(1, opts.attack ?? 0));
  const lunge = Math.sin(atk * Math.PI) * 9 * u;
  const lx = dir === "left" ? -lunge : dir === "right" ? lunge : 0;
  const ly = dir === "up" ? -lunge * 0.6 : dir === "down" ? lunge * 0.6 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  /* pés do recorte ficam 6px do atlas (2 da folha x3) acima da
     base da célula: desconta para os pés caírem em feetY */
  ctx.drawImage(img, sx, sy, CELL_W, CELL_H,
    cx + lx - dw / 2, feetY + ly - breath - dh + 6 * scale, dw, dh);
  ctx.restore();
}
