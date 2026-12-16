/* Casaco Prateado: recortes reais da folha que Cauã mandou
   (cabelo prateado espetado, casaco branco longo com debruns,
   calça cinza e botas marrons), com o fundo preto e as etiquetas
   removidos — mesmo processo do Coelho Sombrio, do Guerreiro
   Dourado, da caverna e da praça. Nada aqui redesenha o personagem
   por código: cada quadro é drawImage de um recorte do atlas
   transparente (assets/atlas-casaco-prateado.png, 1024x621,
   65 quadros), pixelado, sem suavizar.

   A folha já vem com tudo: andar nas quatro direções (frente,
   direita, costas, esquerda), parado, correndo, ataque de espada,
   habilidade com aura azul, tomando dano, morrendo, vitória,
   sentado e outros. */

import atlasPrateadoUrl from "./assets/atlas-casaco-prateado.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas, na ordem da folha:
    frente_0..4, direita_0..4, costas_0..4, esquerda_0..4,
    parado_0..3, correndo_0..4, ataque_0..6, habilidade_0..4,
    dano_0..4, morrendo_0..5, vitoria_0..4, sentado_0..3,
    outros_0..3 */
const FRAMES: [number, number, number, number][] = [
  [0, 0, 64, 133], [66, 0, 56, 128], [124, 0, 57, 129], [183, 0, 56, 129], [241, 0, 58, 129], [301, 0, 59, 134],
  [362, 0, 57, 134], [421, 0, 63, 127], [486, 0, 67, 127], [555, 0, 56, 123], [613, 0, 65, 134], [680, 0, 64, 134],
  [746, 0, 56, 126], [804, 0, 57, 127], [863, 0, 57, 126], [922, 0, 65, 125], [0, 136, 66, 125], [68, 136, 57, 125],
  [127, 136, 56, 124], [185, 136, 56, 125], [243, 136, 72, 125], [317, 136, 55, 117], [374, 136, 57, 116], [433, 136, 57, 116],
  [492, 136, 66, 127], [560, 136, 68, 124], [630, 136, 63, 109], [695, 136, 62, 116], [759, 136, 68, 115], [829, 136, 68, 115],
  [899, 136, 72, 113], [0, 265, 94, 116], [96, 265, 94, 114], [192, 265, 84, 111], [278, 265, 85, 111], [365, 265, 92, 113],
  [459, 265, 104, 129], [565, 265, 104, 129], [671, 265, 104, 129], [777, 265, 104, 127], [883, 265, 104, 127], [0, 396, 56, 98],
  [58, 396, 64, 96], [124, 396, 63, 102], [189, 396, 75, 94], [266, 396, 65, 104], [333, 396, 110, 105], [445, 396, 132, 104],
  [579, 396, 111, 63], [692, 396, 119, 53], [813, 396, 116, 50], [0, 503, 118, 35], [120, 503, 57, 116], [179, 503, 57, 117],
  [238, 503, 65, 118], [305, 503, 65, 117], [372, 503, 57, 116], [431, 503, 64, 95], [497, 503, 64, 97], [563, 503, 64, 95],
  [629, 503, 65, 95], [696, 503, 57, 115], [755, 503, 56, 113], [813, 503, 57, 114], [872, 503, 56, 113],
];

export const PRATEADO_GROUPS = {
  frente: [0, 1, 2, 3, 4],
  direita: [5, 6, 7, 8, 9],
  costas: [10, 11, 12, 13, 14],
  esquerda: [15, 16, 17, 18, 19],
  parado: [20, 21, 22, 23],
  correndo: [24, 25, 26, 27, 28],
  ataque: [29, 30, 31, 32, 33, 34, 35],
  habilidade: [36, 37, 38, 39, 40],
  dano: [41, 42, 43, 44, 45],
  morrendo: [46, 47, 48, 49, 50, 51],
  vitoria: [52, 53, 54, 55, 56],
  sentado: [57, 58, 59, 60],
  outros: [61, 62, 63, 64],
} as const;

const DIR_GROUP: Record<Dir, readonly number[]> = {
  down: PRATEADO_GROUPS.frente,
  left: PRATEADO_GROUPS.esquerda,
  up: PRATEADO_GROUPS.costas,
  right: PRATEADO_GROUPS.direita,
};

/** animações forçadas fora do andar do mapa (batalha/menu) */
export type PrateadoAnim = "ataque" | "habilidade" | "dano" | "morrendo" | "vitoria" | "sentado";

/** duração (s) de cada animação de batalha/menu, para o progresso */
export const PRATEADO_ANIM_SECONDS: Record<PrateadoAnim, number> = {
  ataque: 0.68,
  habilidade: 0.95,
  dano: 0.55,
  morrendo: 1.1,
  vitoria: 1.0,
  sentado: 1.0,
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasPrateadoUrl;
  }
  return atlas;
}

/** Desenha um recorte com os pés em (cx, feetY), na escala dada.
    `lift` levanta o recorte (respiração parado); `flip` espelha
    os quadros de lado (correndo/ataque/dano olham para a direita). */
export function drawPrateadoFrame(
  ctx: Ctx, frameIndex: number, cx: number, feetY: number,
  scale: number, lift = 0, flip = false,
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
  if (flip) {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, x, y, w, h, -dw / 2, feetY - lift - dh, dw, dh);
  } else {
    ctx.drawImage(img, x, y, w, h, cx - dw / 2, feetY - lift - dh, dw, dh);
  }
  ctx.restore();
}

export interface PrateadoOpts {
  /** segundos, para respiração parado e poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: empurrando até o fim, corre com
      os quadros de correndo da folha */
  run?: number;
  /** animação forçada (batalha/menu); sem ela, usa parado/andar */
  anim?: PrateadoAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o Casaco Prateado com a mesma unidade `u` dos outros
    personagens: o recorte de ~130px de altura vira ~66 unidades de
    grade, pés em (cx, feetY), sombra nos pés — mesmo tamanho do
    Coelho Sombrio e dos NPCs em todas as áreas. Andando usa os
    cinco quadros da direção; correndo de lado usa os quadros de
    correndo (espelhados para a esquerda) e para cima/baixo acelera
    o ciclo da direção; parado usa o primeiro quadro da direção
    com respiração leve, sem deformar o recorte. */
export function drawPrateado(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: PrateadoOpts = {},
) {
  const scale = u * (66 / 130);
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));

  /* sombra oval nos pés */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* poeira atrás na corrida */
  if (!opts.anim && moving && run > 0.35) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(150,130,100,${(0.3 * (1 - tDust)).toFixed(3)})`;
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

  if (opts.anim) {
    const group = PRATEADO_GROUPS[opts.anim];
    const idx = group[Math.min(group.length - 1, Math.floor(progress * group.length))] ?? group[0] ?? 0;
    /* ataque avança um pouco para a direita, como o golpe da folha */
    const advance = opts.anim === "ataque" ? Math.sin(progress * Math.PI) * 14 * u : 0;
    drawPrateadoFrame(ctx, idx, cx + advance, feetY, scale);
    return;
  }

  if (moving) {
    /* correndo de verdade (joystick até o fim ou Shift): quadros de
       correndo da folha de lado; cima/baixo mantém a direção */
    if (run > 0.55 && (dir === "left" || dir === "right")) {
      const group = PRATEADO_GROUPS.correndo;
      const idx = group[opts.walkPhase !== undefined
        ? walkCycleIndex(opts.walkPhase, group.length)
        : Math.floor(frame * 0.85) % group.length] ?? group[0] ?? 24;
      drawPrateadoFrame(ctx, idx, cx, feetY, scale, 0, dir === "left");
      return;
    }
    const group = DIR_GROUP[dir];
    const idx = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame * 0.72) % group.length] ?? group[0] ?? 0;
    drawPrateadoFrame(ctx, idx, cx, feetY, scale);
  } else {
    const group = DIR_GROUP[dir];
    const idx = group[0] ?? 0;
    const breath = Math.sin(time * 2.4) * 0.45 * u;
    drawPrateadoFrame(ctx, idx, cx, feetY, scale, breath);
  }
}
