/* Raposa de Fogo: recortes reais da folha que Cauã mandou (raposa
   laranja de caudas de fogo, sela escura com gema vermelha), com o
   fundo branco e as etiquetas removidos — mesmo processo do Casaco
   Prateado, do Coelho Sombrio e dos NPCs. Nada aqui redesenha a
   montaria por código: cada quadro é drawImage de um recorte do
   atlas transparente (assets/atlas-montaria.png, 1024x708, 46
   quadros), pixelado, sem suavizar.

   A folha já vem com tudo: norte/sul/leste/oeste (andar nas quatro
   direções), caminhada, corrida, parado, pulando, voando,
   habilidade com chamas, montar/desmontar e morte. No mapa o herói
   atual vai sentado sobre a sela, desenhado atrás da montaria:
   cabeça e tronco aparecem acima da sela. O traje escolhido
   continua sendo o dele montado; os quadros
   montar/desmontar da folha têm outro cavaleiro e ficam guardados
   no atlas. */

import atlasMontariaUrl from "./assets/atlas-montaria.png";
import atlasLeaoUrl from "./assets/atlas-leao.png";
import { walkCycleIndex, type Dir } from "./game";

/** Montarias do jogo: a Raposa de Fogo da folha de Cauã e o
    Leão de Sela Azul da folha que Leo gerou (16 frames individuais
    transparentes, 4 por direção, base das patas alinhada). */
export type MountKind = "raposa" | "leao";
export const MOUNT_NAMES: Record<MountKind, string> = {
  raposa: "Raposa de Fogo",
  leao: "Leão de Sela Azul",
};

type Ctx = CanvasRenderingContext2D;

/** [x, y, w, h] de cada recorte no atlas, na ordem da folha */
const FRAMES: Record<string, [number, number, number, number]> = {
  norte_0: [0, 0, 74, 103], norte_1: [76, 0, 71, 109], norte_2: [149, 0, 71, 108],
  norte_3: [222, 0, 67, 102], norte_4: [291, 0, 66, 95],
  sul_0: [359, 0, 80, 80], sul_1: [441, 0, 76, 81], sul_2: [519, 0, 79, 89],
  sul_3: [600, 0, 82, 82], sul_4: [684, 0, 84, 86],
  leste_0: [770, 0, 97, 82], leste_1: [869, 0, 94, 82], leste_2: [0, 111, 95, 84],
  leste_3: [97, 111, 98, 86], leste_4: [197, 111, 103, 81],
  oeste_0: [302, 111, 86, 65], oeste_1: [390, 111, 88, 72], oeste_2: [480, 111, 88, 72],
  oeste_3: [570, 111, 91, 71], oeste_4: [663, 111, 90, 70],
  caminhada_0: [755, 111, 122, 88], caminhada_1: [879, 111, 110, 87],
  caminhada_2: [0, 201, 116, 95], caminhada_3: [118, 201, 116, 97],
  corrida_0: [236, 201, 138, 88], corrida_1: [376, 201, 108, 83],
  corrida_2: [486, 201, 108, 82], corrida_3: [596, 201, 117, 84],
  corrida_4: [715, 201, 163, 86],
  parado_0: [880, 201, 100, 116], parado_1: [0, 319, 95, 119],
  pulando_0: [97, 319, 137, 113], pulando_1: [236, 319, 131, 107],
  pulando_2: [369, 319, 71, 72],
  voando_0: [442, 319, 124, 103], voando_1: [568, 319, 133, 110],
  voando_2: [703, 319, 120, 97],
  habilidade_0: [0, 440, 201, 180],
  montar_0: [203, 440, 140, 113], montar_1: [345, 440, 133, 117],
  montar_2: [480, 440, 123, 123], montar_3: [605, 440, 126, 117],
  desmontar_0: [733, 440, 143, 108], desmontar_1: [878, 440, 97, 114],
  desmontar_2: [0, 622, 122, 86],
  morte_0: [124, 622, 158, 84],
};

const GROUPS = {
  norte: ["norte_0", "norte_1", "norte_2", "norte_3", "norte_4"],
  sul: ["sul_0", "sul_1", "sul_2", "sul_3", "sul_4"],
  leste: ["leste_0", "leste_1", "leste_2", "leste_3", "leste_4"],
  oeste: ["oeste_0", "oeste_1", "oeste_2", "oeste_3", "oeste_4"],
  /* corrida_4 da folha traz duas raposas sobrepostas; o ciclo usa
     os quatro quadros limpos */
  corrida: ["corrida_0", "corrida_1", "corrida_2", "corrida_3"],
  parado: ["parado_0", "parado_1"],
} as const;

const DIR_GROUP: Record<Dir, readonly string[]> = {
  up: GROUPS.norte,
  down: GROUPS.sul,
  right: GROUPS.leste,
  left: GROUPS.oeste,
};

/* altura desenhada de cada pose, em unidades `u` dos personagens
   (herói tem ~66): a raposa fica proporcional, maior que o herói
   sem engolir a tela, igual em todas as áreas */
const POSE_HEIGHT: Record<Dir, number> = {
  up: 88,
  down: 80,
  right: 76,
  left: 76,
};
const IDLE_HEIGHT = 84;
const RUN_HEIGHT = 76;

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasMontariaUrl;
  }
  return atlas;
}

/** Desenha um recorte com as patas em (cx, feetY), na altura dada.
    `flip` espelha os quadros de lado (corrida/parado olham para a
    direita na folha). */
export function drawMountFrame(
  ctx: Ctx, name: string, cx: number, feetY: number,
  targetHeight: number, flip = false, lift = 0,
) {
  const f = FRAMES[name];
  if (!f) return;
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const [x, y, w, h] = f;
  const scale = targetHeight / h;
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

/** onde o herói senta em cada direção: centro e altura dos pés em
    relação às patas da raposa (em unidades `u`). O herói é
    desenhado atrás da raposa: cabeça e tronco acima da sela. */
function riderSpot(dir: Dir, idle: boolean): { dx: number; feetUp: number } {
  if (dir === "right") return { dx: -3, feetUp: idle ? 32 : 30 };
  if (dir === "left") return { dx: 3, feetUp: idle ? 32 : 30 };
  if (dir === "up") return { dx: 0, feetUp: 38 };
  return { dx: 0, feetUp: 40 };
}

/* ---------- Leão de Sela Azul (folha de Leo) ----------
   Atlas 1024x1024, grade 4x4 de frames 256x256: linhas frente
   (baixo), esquerda, direita e costas (cima); colunas = 4 poses
   do andar. Em cada frame a base das patas está em y=238 e o
   centro do corpo em x=128, então desenhar o frame inteiro com
   a base em (cx, feetY) deixa as patas exatamente no bloco do
   herói, sem pular entre poses. */
const LION_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
/* altura do frame inteiro em unidades `u` (herói ~66): o corpo de
   lado fica ~104 de largura e ~66 de altura, de frente/costas a
   juba sobe ~95 — leão grande, maior que o herói, com as patas
   no bloco certo */
const LION_FRAME_HEIGHT = 112;
const LION_BASE_Y = 238;

let lionAtlas: HTMLImageElement | null = null;
function lionImage(): HTMLImageElement {
  if (!lionAtlas) {
    lionAtlas = new Image();
    lionAtlas.src = atlasLeaoUrl;
  }
  return lionAtlas;
}

/** Desenha um frame do leão com as patas em (cx, feetY). */
export function drawLionFrame(
  ctx: Ctx, dir: Dir, index: number, cx: number, feetY: number,
  frameHeight: number, lift = 0,
) {
  const img = lionImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const col = ((index % 4) + 4) % 4;
  const scale = frameHeight / 256;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img, col * 256, LION_ROW[dir] * 256, 256, 256,
    cx - 128 * scale, feetY - lift - LION_BASE_Y * scale,
    256 * scale, 256 * scale,
  );
  ctx.restore();
}

/** onde o herói senta na sela azul em cada direção (medido nos
    frames: centro e topo da sela), em unidades `u` a partir das
    patas do leão. O herói é desenhado atrás do leão: cabeça e
    tronco acima da sela/juba. */
function lionRiderSpot(dir: Dir): { dx: number; feetUp: number } {
  if (dir === "right") return { dx: -9, feetUp: 35 };
  if (dir === "left") return { dx: 7, feetUp: 35 };
  if (dir === "up") return { dx: 0, feetUp: 50 };
  return { dx: 0, feetUp: 58 };
}

export interface MountOpts {
  /** qual montaria desenhar (padrão: Raposa de Fogo) */
  mountKind?: MountKind;
  /** segundos, para a respiração parado e a poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: empurrando até o fim, a raposa
      corre com os quadros de corrida da folha */
  run?: number;
  /** desenha o herói sentado: recebe centro, pés, unidade e direção.
      Vai atrás da montaria, então só tronco e cabeça aparecem. */
  drawRider?: (cx: number, feetY: number, u: number, dir: Dir) => void;
  /** fase das patas amarrada na distância realmente percorrida
      (passada da raposa, maior que a do herói: quem chama
      converte os pixels andados); sem ela, relógio da prévia */
  walkPhase?: number;
}

/** Desenha a Raposa de Fogo com o herói na sela, patas em
    (cx, feetY) — colisão e profundidade continuam nos pés, como
    todo mundo. Andando usa norte/sul/leste/oeste da folha; parado
    de lado usa os quadros parado (espelhados para a esquerda) e
    parado para cima/baixo mantém a direção; correndo de lado usa
    os quadros de corrida e para cima/baixo acelera o ciclo. */
export function drawMount(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: MountOpts = {},
) {
  if (opts.mountKind === "leao") {
    drawLionMount(ctx, cx, feetY, u, dir, frame, moving, opts);
    return;
  }
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const running = moving && run > 0.55;
  const idle = !moving;

  /* sombra oval larga sob a raposa */
  ctx.fillStyle = "rgba(20,12,6,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 1.1 * u, 34 * u, 5.2 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  /* poeira atrás na corrida */
  if (running) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 4; i++) {
      const tDust = ((time * 3 + i / 4) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(190,150,105,${(0.34 * (1 - tDust)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        cx + back * (26 + tDust * 22) * u,
        feetY + backY * (3 + tDust * 8) * u + (0.2 - tDust * 3) * u,
        (3.4 + tDust * 4.6) * u, (1.9 + tDust * 2.2) * u,
        0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  }

  /* herói sentado atrás da raposa: cabeça e tronco acima da sela */
  const bob = moving
    ? Math.abs(Math.sin((opts.walkPhase ?? frame) * (Math.PI / 2))) * 2.2 * u
    : Math.sin(time * 2.4) * 0.5 * u;
  if (opts.drawRider) {
    const spot = riderSpot(dir, idle);
    opts.drawRider(cx + spot.dx * u, feetY - spot.feetUp * u - bob, u * 0.96, dir);
  }

  if (idle) {
    if (dir === "left" || dir === "right") {
      const group = GROUPS.parado;
      const name = group[Math.floor(time * 1.5) % group.length] ?? "parado_0";
      const breath = Math.sin(time * 2.4) * 0.5 * u;
      drawMountFrame(ctx, name, cx, feetY, IDLE_HEIGHT * u, dir === "left", breath);
    } else {
      const group = DIR_GROUP[dir];
      const breath = Math.sin(time * 2.4) * 0.5 * u;
      drawMountFrame(ctx, group[0] ?? "sul_0", cx, feetY, POSE_HEIGHT[dir] * u, false, breath);
    }
  } else if (running && (dir === "left" || dir === "right")) {
    const group = GROUPS.corrida;
    const name = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame) % group.length] ?? "corrida_0";
    drawMountFrame(ctx, name, cx, feetY, RUN_HEIGHT * u, dir === "left");
  } else {
    const group = DIR_GROUP[dir];
    const name = group[opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, group.length)
      : Math.floor(frame) % group.length] ?? group[0] ?? "sul_0";
    drawMountFrame(ctx, name, cx, feetY, POSE_HEIGHT[dir] * u);
  }

}

/** Leão de Sela Azul com o herói sentado, patas em (cx, feetY):
    andando usa os 4 frames da direção amarrados na distância
    percorrida (mesma passada da raposa); parado fica no frame de
    repouso da direção, respirando de leve. Correndo é o mesmo
    ciclo, só mais rápido pela velocidade — a folha do leão é só
    de andar. */
function drawLionMount(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: MountOpts,
) {
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const running = moving && run > 0.55;

  /* sombra oval larga sob o leão */
  ctx.fillStyle = "rgba(20,12,6,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 1.1 * u, 40 * u, 5.6 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  /* poeira atrás na corrida, igual à raposa */
  if (running) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 4; i++) {
      const tDust = ((time * 3 + i / 4) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(190,150,105,${(0.34 * (1 - tDust)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        cx + back * (32 + tDust * 24) * u,
        feetY + backY * (3 + tDust * 8) * u + (0.2 - tDust * 3) * u,
        (3.4 + tDust * 4.6) * u, (1.9 + tDust * 2.2) * u,
        0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  }

  /* herói sentado atrás do leão: cabeça e tronco acima da
     sela/juba */
  const bob = moving
    ? Math.abs(Math.sin((opts.walkPhase ?? frame) * (Math.PI / 2))) * 2 * u
    : Math.sin(time * 2.4) * 0.5 * u;
  if (opts.drawRider) {
    const spot = lionRiderSpot(dir);
    opts.drawRider(cx + spot.dx * u, feetY - spot.feetUp * u - bob, u * 0.96, dir);
  }

  if (!moving) {
    const breath = Math.sin(time * 2.4) * 0.5 * u;
    drawLionFrame(ctx, dir, 0, cx, feetY, LION_FRAME_HEIGHT * u, breath);
  } else {
    const index = opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, 4)
      : Math.floor(frame) % 4;
    drawLionFrame(ctx, dir, index, cx, feetY, LION_FRAME_HEIGHT * u);
  }

}

/** Transição de montar/desmontar: a raposa espera parada de lado e
    o herói pula do chão para a sela (ou da sela para o chão), com
    o traje dele — sem trocar pelo cavaleiro da folha. `progress`
    vai de 0 a 1; `kind` diz o sentido. */
export function drawMountTransition(
  ctx: Ctx, cx: number, feetY: number, u: number,
  kind: "montar" | "desmontar", progress: number, time: number,
  drawRider: (cx: number, feetY: number, u: number, dir: Dir) => void,
  mountKind: MountKind = "raposa",
) {
  const p = Math.max(0, Math.min(1, progress));
  /* 0 = no chão ao lado, 1 = sentado na sela */
  const seated = kind === "montar" ? p : 1 - p;
  const ease = seated * seated * (3 - 2 * seated);
  const lion = mountKind === "leao";
  const groundX = cx - (lion ? 58 : 46) * u;
  const saddle = lion ? lionRiderSpot("right") : riderSpot("right", true);
  const saddleX = cx + saddle.dx * u;
  const heroX = groundX + (saddleX - groundX) * ease;
  const hop = Math.sin(ease * Math.PI) * 26 * u;
  const heroFeetY = feetY - saddle.feetUp * u * ease - hop;

  /* sombra da montaria */
  ctx.fillStyle = "rgba(20,12,6,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 1.1 * u, (lion ? 40 : 34) * u, (lion ? 5.6 : 5.2) * u, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawAnimal = () => {
    if (lion) {
      drawLionFrame(ctx, "right", 0, cx, feetY, LION_FRAME_HEIGHT * u);
    } else {
      const foxFrame = GROUPS.parado[Math.floor(time * 1.5) % GROUPS.parado.length] ?? "parado_0";
      drawMountFrame(ctx, foxFrame, cx, feetY, IDLE_HEIGHT * u);
    }
  };
  if (ease > 0.72) {
    /* já sentando: herói atrás da montaria, acompanhando até
       encaixar no lugar */
    drawRider(heroX, heroFeetY, u * 0.96, "right");
    drawAnimal();
  } else {
    drawAnimal();
    drawRider(heroX, heroFeetY, u * 0.96, "right");
  }
}
