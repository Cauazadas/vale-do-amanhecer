/* Coelho Sombrio: recortes reais da folha top-down que Cauã mandou
   (capuz/manto escuro, máscara de coelho branca com marcas vermelhas
   e cabelo vermelho comprido), com o fundo xadrez removido — mesmo
   processo da caverna, da praça e do Guerreiro Dourado. Nada aqui
   redesenha o personagem por código: cada quadro é drawImage de um
   recorte do atlas transparente (assets/atlas-coelho.png, 1024x349,
   39 quadros), pixelado, sem suavizar.

   A folha já vem nas quatro direções do jogo: frente (baixo),
   esquerda, costas (cima) e direita, sete quadros de andar em cada
   uma, mais miniaturas, retratos da máscara e a forma com asas de
   fogo. */

import atlasCoelhoUrl from "./assets/atlas-coelho.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas (coelho_00..coelho_38) */
const FRAMES: [number, number, number, number][] = [
  [0, 0, 66, 138], [68, 0, 66, 138], [136, 0, 71, 138], [209, 0, 65, 138], [276, 0, 64, 138], [342, 0, 68, 138],
  [412, 0, 62, 138], [476, 0, 51, 132], [529, 0, 54, 132], [585, 0, 54, 132], [641, 0, 60, 134], [703, 0, 56, 135],
  [761, 0, 51, 135], [814, 0, 54, 132], [870, 0, 65, 137], [937, 0, 65, 136], [0, 140, 70, 137], [72, 140, 66, 136],
  [140, 140, 68, 138], [210, 140, 66, 136], [278, 140, 65, 138], [345, 140, 54, 132], [401, 140, 55, 130], [458, 140, 55, 130],
  [515, 140, 58, 132], [575, 140, 57, 131], [634, 140, 52, 132], [688, 140, 54, 131], [744, 140, 48, 51], [794, 140, 48, 51],
  [844, 140, 178, 126], [0, 280, 42, 69], [44, 280, 43, 68], [89, 280, 42, 68], [133, 280, 42, 68], [177, 280, 37, 69],
  [216, 280, 37, 68], [255, 280, 38, 68], [295, 280, 100, 50],
];

export const COELHO_GROUPS = {
  baixo: [0, 1, 2, 3, 4, 5, 6],
  esquerda: [7, 8, 9, 10, 11, 12, 13],
  cima: [14, 15, 16, 17, 18, 19, 20],
  direita: [21, 22, 23, 24, 25, 26, 27],
  mini: [31, 32, 33, 34, 35, 36, 37],
  /* 28/29: retratos da máscara; 38: os dois retratos de baixo juntos */
  retratos: [28, 29, 38],
  asas: [30],
} as const;

const DIR_GROUP: Record<Dir, readonly number[]> = {
  down: COELHO_GROUPS.baixo,
  left: COELHO_GROUPS.esquerda,
  up: COELHO_GROUPS.cima,
  right: COELHO_GROUPS.direita,
};

/** animações forçadas fora do andar do mapa (batalha/menu) */
export type CoelhoAnim = "ataque" | "asas" | "retrato";

/** duração (s) de cada animação de batalha/menu, para o progresso */
export const COELHO_ANIM_SECONDS: Record<CoelhoAnim, number> = {
  ataque: 0.68,
  asas: 1.15,
  retrato: 1.15,
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCoelhoUrl;
  }
  return atlas;
}

/** Desenha um recorte com os pés em (cx, feetY), na escala dada.
    `lift` levanta o recorte (respiração parado, asas). */
export function drawCoelhoFrame(
  ctx: Ctx, frameIndex: number, cx: number, feetY: number,
  scale: number, lift = 0,
) {
  const f = FRAMES[frameIndex];
  if (!f) return;
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const [x, y, w, h] = f;
  const dw = w * scale;
  const dh = h * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h, cx - dw / 2, feetY - lift - dh, dw, dh);
  ctx.restore();
}

/** Retrato recortado da máscara (quadros 28/29 da folha), centrado
    em (cx, cy) ocupando `size` de altura. Só o recorte, sem moldura
    desenhada por cima. */
export function drawCoelhoPortrait(
  ctx: Ctx, cx: number, cy: number, size: number, which = 0,
) {
  const idx = which % 2 === 0 ? 28 : 29;
  const f = FRAMES[idx];
  if (!f) return;
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const [x, y, w, h] = f;
  const scale = size / h;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h, cx - (w * scale) / 2, cy - size / 2, w * scale, size);
  ctx.restore();
}

export interface CoelhoOpts {
  /** segundos, para respiração parado e o lampejo das asas no dash */
  time?: number;
  /** 0..1 intensidade da corrida: no dash as asas de fogo aparecem */
  run?: number;
  /** animação forçada (batalha/menu); sem ela, usa parado/andar */
  anim?: CoelhoAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o Coelho Sombrio com a mesma unidade `u` dos outros
    personagens (40% da versão grande): o recorte de ~138px de altura
    vira ~66 unidades de grade, pés em (cx, feetY), sombra nos pés.
    Andando usa os sete quadros da direção; parado usa o primeiro
    quadro da direção com respiração leve, sem deformar o recorte. */
export function drawCoelho(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CoelhoOpts = {},
) {
  const scale = u * (66 / 138);
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  /* dash: empurrando o joystick até o fim (ou Shift), a forma com
     asas de fogo lampeja de vez em quando no lugar do andar */
  const wingFlash = !opts.anim && moving && run > 0.78 && (time % 1.7) < 0.42;
  const winged = opts.anim === "asas" || wingFlash;

  /* sombra oval nos pés (mais larga com as asas abertas) */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, (winged ? 24 : 13.5) * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* poeira escura atrás na corrida */
  if (!opts.anim && moving && run > 0.35) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(90,60,50,${(0.3 * (1 - tDust)).toFixed(3)})`;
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

  if (opts.anim === "retrato") {
    /* vitória/menu: retrato da máscara sobre o corpo de frente */
    drawCoelhoFrame(ctx, COELHO_GROUPS.baixo[0] ?? 0, cx, feetY, scale);
    drawCoelhoPortrait(ctx, cx, feetY - 58 * u, 34 * u, Math.floor(time * 2));
    return;
  }

  if (winged) {
    const lift = (opts.anim === "asas"
      ? Math.sin(progress * Math.PI) * 7
      : 3 + Math.sin(time * 9) * 1.2) * u;
    drawCoelhoFrame(ctx, 30, cx, feetY, scale, lift);
    return;
  }

  if (opts.anim === "ataque") {
    /* avança para a direita com os quadros de andar da folha */
    const group = COELHO_GROUPS.direita;
    const idx = group[Math.min(group.length - 1, Math.floor(progress * group.length))] ?? 21;
    const advance = Math.sin(progress * Math.PI) * 20 * u;
    drawCoelhoFrame(ctx, idx, cx + advance, feetY, scale);
    return;
  }

  const group = DIR_GROUP[dir];
  if (moving) {
    const idx = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame * 0.72) % group.length] ?? group[0] ?? 0;
    drawCoelhoFrame(ctx, idx, cx, feetY, scale);
  } else {
    const idx = group[0] ?? 0;
    const breath = Math.sin(time * 2.4) * 0.45 * u;
    drawCoelhoFrame(ctx, idx, cx, feetY, scale, breath);
  }
}
