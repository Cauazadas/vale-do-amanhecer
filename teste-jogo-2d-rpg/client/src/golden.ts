/* Guerreiro Dourado: recortes reais da folha de sprites que Cauã
   mandou (cabelo dourado comprido, roupa laranja/azul), com o fundo
   preto removido — mesmo processo dos objetos da caverna. Nada aqui
   redesenha o personagem por código: cada quadro é drawImage de um
   recorte do atlas transparente (assets/atlas-personagem.png,
   1024x412, 68 quadros), pixelado, sem suavizar.

   A folha é de lado (lutando para a direita): direita usa o recorte
   normal, esquerda espelha e subir/descer mantém a última direção
   horizontal — sem inventar frente/costas redesenhadas. */

import atlasPersonagemUrl from "./assets/atlas-personagem.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas (frame_00..frame_67) */
const FRAMES: [number, number, number, number][] = [
  [0, 0, 99, 81], [101, 0, 21, 40], [124, 0, 29, 40], [155, 0, 28, 42], [185, 0, 39, 48], [226, 0, 35, 42],
  [263, 0, 29, 45], [294, 0, 28, 44], [324, 0, 33, 40], [359, 0, 33, 40], [394, 0, 43, 26], [439, 0, 34, 41],
  [475, 0, 32, 38], [509, 0, 35, 31], [546, 0, 42, 20], [590, 0, 33, 36], [625, 0, 30, 40], [657, 0, 31, 42],
  [690, 0, 31, 41], [723, 0, 34, 36], [759, 0, 29, 32], [790, 0, 31, 42], [823, 0, 32, 40], [857, 0, 37, 38],
  [896, 0, 32, 41], [930, 0, 36, 39], [968, 0, 29, 38], [0, 83, 35, 35], [37, 83, 28, 32], [67, 83, 32, 43],
  [101, 83, 41, 34], [144, 83, 40, 34], [186, 83, 44, 35], [232, 83, 48, 37], [282, 83, 37, 39], [321, 83, 30, 41],
  [353, 83, 44, 38], [399, 83, 43, 36], [444, 83, 32, 40], [478, 83, 50, 37], [530, 83, 48, 36], [580, 83, 31, 40],
  [613, 83, 32, 41], [647, 83, 65, 77], [714, 83, 72, 78], [788, 83, 64, 77], [854, 83, 32, 39], [888, 83, 29, 39],
  [919, 83, 38, 33], [959, 83, 40, 27], [0, 163, 32, 40], [34, 163, 30, 41], [66, 163, 33, 39], [101, 163, 33, 40],
  [136, 163, 39, 22], [177, 163, 36, 19], [215, 163, 39, 22], [256, 163, 86, 66], [344, 163, 280, 206], [626, 163, 31, 43],
  [659, 163, 39, 44], [700, 163, 40, 46], [742, 163, 98, 88], [842, 163, 77, 77], [921, 163, 32, 39], [955, 163, 41, 26],
  [0, 371, 37, 38], [39, 371, 19, 41],
];

export const GOLDEN_GROUPS = {
  transformacao: [1, 2, 3, 0, 4, 5, 6],
  parado: [7, 8, 9],
  andar: [11, 12, 13, 15, 17, 19],
  dash: [10, 14, 65],
  soco: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
  chute: [32, 33, 34, 35, 36, 37, 38, 39, 40],
  aura: [43, 44, 45],
  /* 51-53: carregando nas mãos; 54-56: rajadas soltas (efeito) */
  tiro: [51, 52, 53, 53],
  tiroFx: [54, 55, 56],
  /* 59/60/61: poses de carregar/soltar; 57: esfera carregada com ele;
     58: o raio gigante (efeito em tela) */
  raio: [59, 60, 61, 61],
  raioFx: [57, 58],
  /* 64/66: erguendo a bola; 62/63: a bola de energia (efeito) */
  bola: [64, 66, 64, 66],
  bolaFx: [62, 63],
  queda: [46, 47, 48, 49, 50],
} as const;

export type GoldenAnim = keyof typeof GOLDEN_GROUPS;

/** duração (s) de cada animação de batalha/menu, para o progresso */
export const GOLDEN_ANIM_SECONDS: Partial<Record<GoldenAnim, number>> = {
  transformacao: 1.5,
  soco: 0.62,
  chute: 0.62,
  tiro: 0.9,
  raio: 0.9,
  bola: 0.9,
  queda: 0.55,
  aura: 1.2,
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasPersonagemUrl;
  }
  return atlas;
}

/* última direção horizontal do herói dourado: subir/descer puro
   mantém esse lado, já que a folha só tem o personagem de lado */
let lastFlip = 1;
export function goldenFlipFor(dir: Dir): number {
  if (dir === "left") lastFlip = -1;
  else if (dir === "right") lastFlip = 1;
  return lastFlip;
}

/** Desenha um recorte com os pés em (cx, feetY), na escala dada.
    `lift` levanta o recorte (dash voando, queda). */
export function drawGoldenFrame(
  ctx: Ctx, frameIndex: number, cx: number, feetY: number,
  scale: number, flip = 1, lift = 0,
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
  if (flip < 0) {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, x, y, w, h, -dw / 2, feetY - lift - dh, dw, dh);
  } else {
    ctx.drawImage(img, x, y, w, h, cx - dw / 2, feetY - lift - dh, dw, dh);
  }
  ctx.restore();
}

export interface GoldenOpts {
  /** segundos, para os ciclos parado/aura */
  time?: number;
  /** 0..1 intensidade da corrida: acima de ~0,55 vira dash */
  run?: number;
  /** animação forçada (batalha/menu); sem ela, usa parado/andar/dash */
  anim?: GoldenAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o Guerreiro Dourado com a mesma unidade `u` dos outros
    personagens (40% da versão grande): recorte de ~44px de altura
    vira ~42 unidades no mapa, pés em (cx, feetY), sombra nos pés. */
export function drawGolden(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: GoldenOpts = {},
) {
  const scale = u * 1.5;
  const flip = goldenFlipFor(dir);
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const dashing = !opts.anim && moving && run > 0.55;

  /* sombra oval nos pés (menor e mais clara no dash voando) */
  if (!opts.hideShadow) {
    ctx.fillStyle = dashing ? "rgba(20,12,6,0.2)" : "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, (dashing ? 11 : 13.5) * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* poeira atrás na corrida, igual ao traje ninja */
  if (dashing) {
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(216,196,160,${(0.34 * (1 - tDust)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        cx - flip * (10 + tDust * 15) * u,
        feetY + (0.2 - tDust * 2.4) * u,
        (2.6 + tDust * 3.4) * u, (1.5 + tDust * 1.7) * u,
        0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    /* aura dourada de vez em quando atrás do dash (recorte da folha) */
    const auraPhase = time % 1.9;
    if (run > 0.8 && auraPhase < 0.5) {
      const aura = GOLDEN_GROUPS.aura;
      const idx = aura[Math.floor(time * 9) % aura.length] ?? 43;
      ctx.save();
      ctx.globalAlpha = 0.55 * Math.sin((auraPhase / 0.5) * Math.PI);
      drawGoldenFrame(ctx, idx, cx - flip * 4 * u, feetY + 2 * u, scale * 0.82, flip);
      ctx.restore();
    }
  }

  let frameIndex: number;
  let lift = 0;
  if (opts.anim) {
    const group = GOLDEN_GROUPS[opts.anim];
    const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
    if (opts.anim === "aura" || opts.anim === "parado") {
      frameIndex = group[Math.floor(time * (opts.anim === "aura" ? 7 : 2.4)) % group.length] ?? group[0] ?? 7;
    } else {
      frameIndex = group[Math.min(group.length - 1, Math.floor(progress * group.length))] ?? group[0] ?? 7;
    }
    if (opts.anim === "transformacao" && frameIndex === 0) lift = -6 * u;
  } else if (dashing) {
    const group = GOLDEN_GROUPS.dash;
    frameIndex = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame * 1.5) % group.length] ?? 10;
    lift = 13 * u + Math.sin(time * 10) * 1.6 * u;
  } else if (moving) {
    const group = GOLDEN_GROUPS.andar;
    frameIndex = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame) % group.length] ?? 11;
  } else {
    const group = GOLDEN_GROUPS.parado;
    frameIndex = group[Math.floor(time * 2.4) % group.length] ?? 7;
  }
  drawGoldenFrame(ctx, frameIndex, cx, feetY, scale, flip, lift);
}

/** Efeito grande de energia na batalha (rajada, raio ou bola),
    desenhado com os recortes de efeito da folha, do herói (x0,y0)
    em direção ao monstro (x1,y1), com progresso 0..1. */
export function drawGoldenFx(
  ctx: Ctx, kind: "tiro" | "raio" | "bola",
  x0: number, y0: number, x1: number, y1: number, progress: number,
) {
  const p = Math.max(0, Math.min(1, progress));
  if (kind === "tiro") {
    /* três rajadas azuis voando em sequência */
    for (let i = 0; i < 3; i++) {
      const t = p * 1.35 - i * 0.16;
      if (t < 0 || t > 1) continue;
      const fx = GOLDEN_GROUPS.tiroFx[i] ?? 54;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t + (i - 1) * 16;
      drawGoldenFrame(ctx, fx, x, y + 14, 1.7, 1);
    }
  } else if (kind === "raio") {
    if (p < 0.38) {
      /* esfera de energia carregando nas mãos dele */
      const s = 0.7 + (p / 0.38) * 0.9;
      drawGoldenFrame(ctx, 57, x0 + 26, y0 + 30 * s, s, 1);
    } else {
      /* o raio gigante atravessando a tela até o monstro */
      const t = Math.min(1, (p - 0.38) / 0.22);
      const fade = p > 0.85 ? Math.max(0, 1 - (p - 0.85) / 0.15) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      const beamW = 280 * 1.55 * t;
      const img = atlasImage();
      const f = FRAMES[58];
      if (f && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        /* recorte do raio já vem inclinado para baixo-direita na
           folha (eixo a ~+0,62 rad); gira para o eixo apontar
           da esfera até o monstro */
        ctx.translate(x0 + 30, y0 - 6);
        ctx.rotate(Math.atan2(y1 - y0, x1 - x0) - 0.62);
        ctx.drawImage(img, f[0], f[1], f[2], f[3], 0, -beamW * 0.36, beamW, beamW * (206 / 280));
      }
      ctx.restore();
    }
  } else {
    /* bola de energia crescendo sobre as mãos e voando no monstro */
    if (p < 0.45) {
      const s = 0.55 + (p / 0.45) * 1.15;
      const idx = p < 0.22 ? 62 : 63;
      drawGoldenFrame(ctx, idx, x0 + 10, y0 - 34, s, 1);
    } else {
      const t = Math.min(1, (p - 0.45) / 0.4);
      const x = x0 + 10 + (x1 - x0 - 10) * t;
      const y = y0 - 34 + (y1 - y0 + 10) * t;
      const fade = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      drawGoldenFrame(ctx, 63, x, y + 60, 1.7, 1);
      ctx.restore();
    }
  }
}
