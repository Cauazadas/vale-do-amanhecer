/* Traje do Criador: recortes reais da folha que Cauã mandou
   (cabelo loiro espetado, bandana, manto branco comprido com
   chamas vermelhas na barra), com o fundo branco e as etiquetas
   removidos — mesmo processo do Casaco Prateado e do Coelho
   Sombrio. Nada aqui redesenha o personagem por código: cada
   quadro é drawImage de um recorte do atlas transparente
   (assets/atlas-criador.png, 1024x532, 47 quadros), pixelado,
   sem suavizar. O manto branco da folha ficou opaco de novo
   (a remoção do fundo branco tinha deixado ele translúcido),
   sem mudar o desenho.

   É o traje exclusivo do criador do jogo: ele só aparece na
   troca de trajes de quem desbloqueou com o código do criador
   (ver App.tsx). A folha traz parado/caminhada nas direções,
   corrida, pulo, ataque, habilidade com esfera azul e vórtice,
   ferido e morte. */

import atlasCriadorUrl from "./assets/atlas-criador.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas, na ordem da folha:
    parado_0..3, caminhada_0..3, corrida_0..4, pulo_0..3,
    ataque_0..3, habilidade_0..3, montar_0..4, desmontar_0..2,
    montado_0..1, morte_0..3, ferido_0..3, direcoes_0..3 */
const FRAMES: [number, number, number, number][] = [
  [0, 0, 59, 120], [61, 0, 57, 119], [120, 0, 55, 122], [177, 0, 58, 120], [237, 0, 61, 120], [300, 0, 58, 117],
  [360, 0, 59, 124], [421, 0, 58, 120], [481, 0, 63, 113], [546, 0, 64, 116], [612, 0, 69, 114], [683, 0, 58, 117],
  [743, 0, 61, 114], [806, 0, 68, 116], [876, 0, 63, 123], [941, 0, 68, 113], [0, 126, 65, 126], [67, 126, 69, 112],
  [138, 126, 81, 115], [221, 126, 89, 120], [312, 126, 71, 116], [385, 126, 78, 105], [465, 126, 69, 115], [536, 126, 81, 115],
  [619, 126, 134, 118], [755, 126, 67, 110], [824, 126, 99, 130], [925, 126, 68, 112], [0, 258, 114, 149], [116, 258, 132, 152],
  [250, 258, 132, 143], [384, 258, 101, 141], [487, 258, 62, 114], [551, 258, 163, 135], [716, 258, 145, 134], [863, 258, 65, 118],
  [0, 412, 120, 90], [122, 412, 99, 45], [223, 412, 119, 50], [344, 412, 63, 114], [409, 412, 68, 120], [479, 412, 72, 110],
  [553, 412, 61, 109], [616, 412, 59, 116], [677, 412, 54, 118], [733, 412, 58, 118], [793, 412, 56, 115],
];

export const CRIADOR_GROUPS = {
  /* parado de frente, de lado (direita), de costas e de lado */
  parado: [0, 1, 2, 3],
  /* passo de frente, de lado (direita), de costas e de frente */
  caminhada: [4, 5, 6, 7],
  /* corrida de lado (direita); o quadro de costas da fileira fica
     fora do ciclo para não virar de costas correndo de lado */
  corrida: [8, 9, 10, 12],
  pulo: [13, 14, 15, 16],
  ataque: [17, 18, 19, 20],
  /* meditando, postura, esfera azul na mão e vórtice azul */
  habilidade: [21, 22, 23, 24],
  morte: [35, 36, 37, 38],
  ferido: [39, 40, 41, 42],
  direcoes: [43, 44, 45, 46],
} as const;

/* Andar nas quatro direções com os recortes da folha: frente
   alterna os dois passos de frente com o parado, costas alterna
   o passo de costas com o parado de costas, e o lado alterna o
   passo de lado com o pulo de lado (espelhado para a esquerda). */
const WALK_GROUP: Record<Dir, readonly number[]> = {
  down: [4, 0, 7, 0],
  up: [6, 2, 6, 2],
  right: [5, 1, 16, 1],
  left: [5, 1, 16, 1],
};

const IDLE_FRAME: Record<Dir, number> = {
  down: 0,
  up: 2,
  right: 1,
  left: 1,
};

/** animações forçadas fora do andar do mapa (batalha/menu) */
export type CriadorAnim = "ataque" | "habilidade" | "dano" | "morrendo" | "vitoria" | "sentado";

/** duração (s) de cada animação de batalha/menu, para o progresso */
export const CRIADOR_ANIM_SECONDS: Record<CriadorAnim, number> = {
  ataque: 0.68,
  habilidade: 0.95,
  dano: 0.55,
  morrendo: 1.1,
  vitoria: 1.0,
  sentado: 1.0,
};

const ANIM_GROUP: Record<CriadorAnim, readonly number[]> = {
  ataque: CRIADOR_GROUPS.ataque,
  habilidade: CRIADOR_GROUPS.habilidade,
  dano: CRIADOR_GROUPS.ferido,
  morrendo: CRIADOR_GROUPS.morte,
  /* vitória: pulinho de frente com os recortes da folha */
  vitoria: [32, 13, 32, 13],
  /* sentado meditando (poção): o primeiro quadro da habilidade */
  sentado: [21, 21, 21, 21],
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCriadorUrl;
  }
  return atlas;
}

/** Desenha um recorte com os pés em (cx, feetY), na escala dada.
    `lift` levanta o recorte (respiração parado/pulinho); `flip`
    espelha os quadros de lado (a folha olha para a direita). */
export function drawCriadorFrame(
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

export interface CriadorOpts {
  /** segundos, para respiração parado e poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: empurrando até o fim, corre com
      os quadros de corrida da folha */
  run?: number;
  /** animação forçada (batalha/menu); sem ela, usa parado/andar */
  anim?: CriadorAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente percorrida
      no mapa (1 unidade = 1 pose, ciclo de 4 poses por bloco
      de 64px); sem ela (prévia/batalha) vale o relógio */
  walkPhase?: number;
}

/** Desenha o Traje do Criador com a mesma unidade `u` dos outros
    personagens: o recorte de ~120px de altura vira ~66 unidades de
    grade, pés em (cx, feetY), sombra nos pés — mesmo tamanho do
    Casaco Prateado e dos NPCs em todas as áreas. Andando usa os
    passos da folha na direção (lado espelhado para a esquerda);
    correndo de lado usa os quadros de corrida e para cima/baixo
    acelera o ciclo da direção; parado usa o quadro da direção
    com respiração leve, sem deformar o recorte. */
export function drawCriador(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CriadorOpts = {},
) {
  const scale = u * (66 / 120);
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
    const group = ANIM_GROUP[opts.anim];
    const idx = group[Math.min(group.length - 1, Math.floor(progress * group.length))] ?? group[0] ?? 0;
    /* ataque avança um pouco para a direita, como o golpe da folha;
       vitória é um pulinho no lugar */
    const advance = opts.anim === "ataque" ? Math.sin(progress * Math.PI) * 14 * u : 0;
    const lift = opts.anim === "vitoria" ? Math.abs(Math.sin(progress * Math.PI * 2)) * 7 * u : 0;
    drawCriadorFrame(ctx, idx, cx + advance, feetY, scale, lift);
    return;
  }

  if (moving) {
    /* correndo de verdade (joystick até o fim ou Shift): quadros de
       corrida da folha de lado; cima/baixo mantém a direção */
    if (run > 0.55 && (dir === "left" || dir === "right")) {
      const group = CRIADOR_GROUPS.corrida;
      const idx = group[opts.walkPhase !== undefined
        ? walkCycleIndex(opts.walkPhase, group.length)
        : Math.floor(frame * 0.85) % group.length] ?? group[0] ?? 8;
      drawCriadorFrame(ctx, idx, cx, feetY, scale, 0, dir === "left");
      return;
    }
    const group = WALK_GROUP[dir];
    const step = opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame * (run > 0.55 ? 1.05 : 0.72)) % group.length;
    const idx = group[step] ?? group[0] ?? 0;
    /* balancinho do passo na mesma fase dos quadros: sobe no
       meio da pose e zera na troca, sem pular */
    const bob = (opts.walkPhase !== undefined
      ? Math.sin(Math.PI * (opts.walkPhase - Math.floor(opts.walkPhase)))
      : Math.abs(Math.sin(frame * 1.45))) * 1.6 * u;
    drawCriadorFrame(ctx, idx, cx, feetY, scale, bob, dir === "left");
  } else {
    const idx = IDLE_FRAME[dir];
    const breath = Math.sin(time * 2.4) * 0.45 * u;
    drawCriadorFrame(ctx, idx, cx, feetY, scale, breath, dir === "left");
  }
}
