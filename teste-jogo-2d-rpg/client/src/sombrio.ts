/* Manto Sombrio: recortes reais da folha que Cauã mandou
   (cabelo branco espetado, roupa e manto pretos, olhos vendados
   e efeitos roxos), com o fundo branco e as etiquetas removidos
   — mesmo processo do Casaco Prateado, do Coelho Sombrio e do
   Traje do Criador. Nada aqui redesenha o personagem por código:
   cada quadro é drawImage de um recorte do atlas transparente
   (assets/atlas-manto-sombrio.png, 1024x660, 132 quadros),
   pixelado, sem suavizar. O cabelo branco da folha ficou opaco
   (só o fundo branco ligado às bordas saiu).

   A folha já vem com tudo: andar nas quatro direções (frente,
   costas, esquerda, direita), ataque roxo em cada direção,
   levando dano, morte e as chamas roxas soltas. */

import atlasSombrioUrl from "./assets/atlas-manto-sombrio.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas, na ordem da folha:
    frente_0..12, costas_0..12, esquerda_0..12, direita_0..12,
    ataque_frente_0..12, ataque_costas_0..13 (o último é a chama
    roxa solta), ataque_esquerda_0..13, ataque_direita_0..13 (o
    último é a chama roxa solta), dano_0..10 (o último é a estrela
    roxa), morte_0..8, chamas_0..4 */
const FRAMES: [number, number, number, number][] = [
  [0, 0, 45, 77], [47, 0, 46, 78], [95, 0, 46, 77], [143, 0, 46, 77], [191, 0, 45, 78], [238, 0, 43, 80],
  [283, 0, 48, 79], [333, 0, 47, 78], [382, 0, 47, 79], [431, 0, 47, 79], [480, 0, 54, 78], [536, 0, 57, 75],
  [595, 0, 55, 75], [652, 0, 51, 75], [705, 0, 52, 77], [759, 0, 54, 78], [815, 0, 53, 78], [870, 0, 53, 76],
  [925, 0, 54, 76], [0, 82, 55, 74], [57, 82, 54, 75], [113, 82, 54, 76], [169, 82, 54, 80], [225, 82, 52, 78],
  [279, 82, 53, 75], [334, 82, 58, 75], [394, 82, 45, 78], [441, 82, 50, 75], [493, 82, 53, 74], [548, 82, 59, 74],
  [609, 82, 55, 76], [666, 82, 49, 76], [717, 82, 55, 75], [774, 82, 53, 79], [829, 82, 52, 76], [883, 82, 53, 73],
  [938, 82, 53, 75], [0, 164, 53, 76], [55, 164, 57, 78], [114, 164, 45, 72], [161, 164, 46, 73], [209, 164, 49, 73],
  [260, 164, 49, 73], [311, 164, 55, 74], [368, 164, 49, 72], [419, 164, 47, 73], [468, 164, 51, 71], [521, 164, 56, 75],
  [579, 164, 45, 77], [626, 164, 53, 75], [681, 164, 56, 71], [739, 164, 59, 70], [800, 164, 50, 65], [852, 164, 48, 67],
  [902, 164, 65, 66], [969, 164, 55, 64], [0, 244, 52, 64], [54, 244, 62, 63], [118, 244, 52, 66], [172, 244, 83, 66],
  [257, 244, 60, 65], [319, 244, 69, 61], [390, 244, 65, 57], [457, 244, 107, 71], [566, 244, 85, 74], [653, 244, 50, 67],
  [705, 244, 47, 68], [754, 244, 58, 68], [814, 244, 39, 67], [855, 244, 46, 65], [903, 244, 66, 69], [0, 320, 59, 70],
  [61, 320, 55, 67], [118, 320, 92, 65], [212, 320, 83, 67], [297, 320, 54, 67], [353, 320, 98, 70], [453, 320, 50, 66],
  [505, 320, 96, 58], [603, 320, 55, 67], [660, 320, 60, 65], [722, 320, 54, 64], [778, 320, 54, 63], [834, 320, 59, 62],
  [895, 320, 56, 73], [953, 320, 61, 63], [0, 395, 66, 64], [68, 395, 75, 68], [145, 395, 60, 69], [207, 395, 63, 70],
  [272, 395, 98, 63], [372, 395, 87, 67], [461, 395, 71, 65], [534, 395, 48, 64], [584, 395, 55, 67], [641, 395, 46, 65],
  [689, 395, 66, 65], [757, 395, 55, 67], [814, 395, 52, 63], [868, 395, 46, 66], [916, 395, 54, 65], [0, 467, 65, 67],
  [67, 467, 43, 65], [112, 467, 58, 63], [172, 467, 72, 65], [246, 467, 68, 62], [316, 467, 90, 60], [408, 467, 48, 62],
  [458, 467, 53, 59], [513, 467, 50, 63], [565, 467, 59, 63], [626, 467, 52, 59], [680, 467, 49, 61], [731, 467, 43, 56],
  [776, 467, 49, 59], [827, 467, 52, 54], [881, 467, 74, 51], [957, 467, 53, 55], [0, 536, 50, 71], [52, 536, 57, 60],
  [111, 536, 51, 59], [164, 536, 84, 52], [250, 536, 69, 41], [321, 536, 82, 32], [405, 536, 56, 36], [463, 536, 56, 48],
  [521, 536, 63, 51], [586, 536, 50, 58], [638, 536, 84, 124], [724, 536, 89, 98], [815, 536, 61, 81], [878, 536, 56, 73],
];

export const SOMBRIO_GROUPS = {
  frente: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  costas: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
  esquerda: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38],
  direita: [39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51],
  ataque_frente: [52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64],
  ataque_costas: [65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78],
  ataque_esquerda: [79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92],
  ataque_direita: [93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106],
  dano: [107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117],
  morte: [118, 119, 120, 121, 122, 123, 124, 125, 126],
  chamas: [127, 128, 129, 130, 131],
} as const;

const DIR_GROUP: Record<Dir, readonly number[]> = {
  down: SOMBRIO_GROUPS.frente,
  up: SOMBRIO_GROUPS.costas,
  left: SOMBRIO_GROUPS.esquerda,
  right: SOMBRIO_GROUPS.direita,
};

/* parado: quadro de pés juntos de cada direção da folha */
const IDLE_FRAME: Record<Dir, number> = {
  down: 0,
  up: 13,
  left: 34,
  right: 47,
};

/** animações forçadas fora do andar do mapa (batalha/menu) */
export type SombrioAnim = "ataque" | "habilidade" | "dano" | "morrendo" | "vitoria" | "sentado";

/** duração (s) de cada animação de batalha/menu, para o progresso */
export const SOMBRIO_ANIM_SECONDS: Record<SombrioAnim, number> = {
  ataque: 0.68,
  habilidade: 0.95,
  dano: 0.55,
  morrendo: 1.1,
  vitoria: 1.0,
  sentado: 1.0,
};

/* batalha é de frente para o monstro (à direita): o ataque usa
   os quadros roxos do ATAQUE (DIREITA) da folha, sem a chama
   solta do fim da linha (ela entra na habilidade) */
const ANIM_GROUP: Record<Exclude<SombrioAnim, "habilidade" | "vitoria">, readonly number[]> = {
  ataque: [93, 95, 97, 98, 100, 101, 103, 104, 105],
  dano: [107, 109, 111, 112, 114, 115],
  morrendo: [118, 119, 120, 121, 122, 123, 124],
  /* sentado (poção): ajoelhado de cabeça baixa, da linha MORTE */
  sentado: [119, 119, 119, 119],
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasSombrioUrl;
  }
  return atlas;
}

/** Desenha um recorte com os pés em (cx, feetY), na escala dada.
    `lift` levanta o recorte (respiração parado/pulinho). */
export function drawSombrioFrame(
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

export interface SombrioOpts {
  /** segundos, para respiração parado e poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: a folha não tem corrida, então
      empurrando até o fim o ciclo de andar acelera */
  run?: number;
  /** animação forçada (batalha/menu); sem ela, usa parado/andar */
  anim?: SombrioAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o Manto Sombrio com a mesma unidade `u` dos outros
    personagens: o recorte de ~76px de altura vira ~66 unidades de
    grade, pés em (cx, feetY), sombra nos pés — mesmo tamanho do
    Casaco Prateado e dos NPCs em todas as áreas. Andando usa os
    treze quadros da direção da folha; correndo acelera o mesmo
    ciclo (a folha não traz corrida); parado usa o quadro de pés
    juntos da direção com respiração leve, sem deformar. */
export function drawSombrio(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: SombrioOpts = {},
) {
  const scale = u * (66 / 76);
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

  /* poeira roxa atrás na corrida */
  if (!opts.anim && moving && run > 0.35) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(122,63,209,${(0.28 * (1 - tDust)).toFixed(3)})`;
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

  if (opts.anim === "habilidade") {
    /* habilidade: agacha com a mão roxa e a chama roxa solta do
       fim da linha ATAQUE (DIREITA) irrompe na frente dele,
       crescendo e baixando — só recortes da folha */
    drawSombrioFrame(ctx, progress < 0.35 ? 104 : 105, cx, feetY, scale);
    if (progress >= 0.22) {
      const t = Math.min(1, (progress - 0.22) / 0.78);
      const flameH = (30 + 48 * Math.sin(t * Math.PI * 0.82)) * u;
      const flame = FRAMES[106];
      if (flame) {
        drawSombrioFrame(ctx, 106, cx + 21 * u, feetY + 1.5 * u, flameH / flame[3]);
      }
    }
    return;
  }

  if (opts.anim === "vitoria") {
    /* vitória: pulinho de frente com a estrela roxa da folha
       brilhando sobre a cabeça */
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7 * u;
    const idx = progress < 0.25 ? 0 : progress < 0.75 ? 11 : 0;
    drawSombrioFrame(ctx, idx, cx, feetY, scale, lift);
    const star = FRAMES[117];
    if (star) {
      const starH = (17 + 6 * Math.sin(progress * Math.PI * 4)) * u;
      drawSombrioFrame(ctx, 117, cx, feetY - 62 * u - lift, starH / star[3]);
    }
    return;
  }

  if (opts.anim) {
    const group = ANIM_GROUP[opts.anim];
    const idx = group[Math.min(group.length - 1, Math.floor(progress * group.length))] ?? group[0] ?? 93;
    /* ataque avança um pouco para a direita, como o golpe da folha */
    const advance = opts.anim === "ataque" ? Math.sin(progress * Math.PI) * 14 * u : 0;
    drawSombrioFrame(ctx, idx, cx + advance, feetY, scale);
    return;
  }

  if (moving) {
    const group = DIR_GROUP[dir];
    /* treze quadros por direção mapeados no mesmo ciclo de
       distância dos outros trajes (fecha a cada 64px andados);
       sem fase, o ritmo de relógio de sempre */
    const idx = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame * (run > 0.55 ? 1.9 : 1.35)) % group.length] ?? group[0] ?? 0;
    drawSombrioFrame(ctx, idx, cx, feetY, scale);
  } else {
    const breath = Math.sin(time * 2.4) * 0.45 * u;
    drawSombrioFrame(ctx, IDLE_FRAME[dir], cx, feetY, scale, breath);
  }
}
