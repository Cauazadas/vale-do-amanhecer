/* Mago de Leo (2026-12-17): folha 12x4 que ele gerou no ChatGPT
   a partir do prompt do Vale — andando, BATENDO e LEVANDO DANO
   nas quatro direções, chapéu azul pontudo e cajado de cristal.
   Os 48 frames individuais do ZIP (181x181 transparentes) foram
   montados sem redesenho em assets/atlas-mago.png (grade 12x4,
   células 192x192; linhas baixo/esquerda/direita/cima, colunas
   andar 0-3, bater 4-7, levar dano 8-11), com uma exceção no
   andar para a direita: a folha original não tinha passada
   nessa direção (botas juntas nos 4 frames, o boneco deslizava
   no celular), então as colunas de andar da direita são o
   espelho horizontal das da esquerda — mesmo chapéu e cajado
   no lugar do perfil direito, com a passada de verdade. Com os fragmentos do
   frame vizinho removidos, centro dos pés alinhado por direção
   e linha dos pés fixa em y=186 da célula — escala única, sem
   pular nem piscar ao andar. Cores originais, sem forçar
   saturação/nitidez. Script: ~/workspace/vale-do-amanhecer/
   build-mago-atlas.py.

   É o boneco de todo personagem Mago no visual padrão (herói,
   Cauã jr, jogadores magos online e o cartão do Mago na
   criação); traje opcional do Status (Abóbora/Musculoso/
   Criador) continua vestindo por cima, igual ao Guerreiro.
   Arma/armadura equipadas não mudam a imagem (só os números),
   igual ao Personagem Principal. */

import atlasMagoUrl from "./assets/atlas-mago.png";
import { walkCycleIndex, type Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 192;
const ANCHOR_X = 96;
/* linha dos pés dentro da célula (alinhada no atlas) */
const FEET_Y = 186;
/* altura visível do corpo (ponta do chapéu à sola, frame de
   frente): 171px da arte viram ~67 unidades de grade, o mesmo
   porte do Guerreiro (~66) ocupando um bloco */
const BODY_H = 171;
const BODY_U = 67;

const DIR_ROW: Record<Dir, number> = {
  down: 0, left: 1, right: 2, up: 3,
};
const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};
/* poses do ciclo por direção (contato/passagem/contato/
   passagem): ver o comentário do andar em drawMago */
const WALK_SEQ: Record<Dir, number[]> = {
  down: [0, 1, 2, 3],
  left: [2, 1, 2, 3],
  right: [2, 1, 2, 3],
  up: [2, 1, 2, 3],
};

let atlasImg: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlasImg) {
    atlasImg = new Image();
    atlasImg.src = atlasMagoUrl;
  }
  return atlasImg;
}

interface PoseOpts {
  dx?: number;
  dy?: number;
  alpha?: number;
  flash?: boolean;
  /** inclinação em radianos ao redor dos pés (balanço do andar) */
  tilt?: number;
}

function drawFrame(
  ctx: Ctx, dir: Dir, col: number,
  cx: number, feetY: number, u: number,
  opts: PoseOpts = {},
) {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const scale = u * (BODY_U / BODY_H);
  ctx.save();
  /* arte grande (171px) exibida em ~65px no mapa: suavizar a
     redução evita o cintilar/piscar do nearest neighbor; a
     arte é chibi pintada, não pixel de grade, então não borra */
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.7) saturate(0.45)";
  /* inclina ao redor dos pés (âncora), nunca ao redor do centro:
     o balanço do andar não arrasta a sola pelo chão */
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.drawImage(
    img,
    col * CELL, DIR_ROW[dir] * CELL, CELL, CELL,
    -ANCHOR_X * scale,
    -FEET_Y * scale,
    CELL * scale, CELL * scale,
  );
  ctx.restore();
}

/* sombra oval no chão, igual à do Personagem Principal */
function drawShadow(
  ctx: Ctx, cx: number, feetY: number, u: number,
  half: number, alpha: number, dx = 0,
) {
  ctx.fillStyle = `rgba(20,12,6,${alpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(cx + dx * u, feetY + 0.9 * u, half * u, 2.9 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(20,12,6,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx + dx * u, feetY + 0.9 * u, half * 0.68 * u, 1.9 * u, 0, 0, Math.PI * 2);
  ctx.fill();
}

export interface MagoOpts {
  /** segundos (respiração das prévias) */
  time?: number;
  /** animação forçada (ataque/dano/morte), mesmo canal do Principal */
  anim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** 0..1 progresso do golpe genérico (Cauã jr, jogador remoto) */
  attack?: number;
  /** sem a sombra dos pés (sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância deslizada no bloco
      de 64 (1 unidade = 1 pose, ciclo de 4 por bloco) */
  walkPhase?: number;
}

/** Desenha o Mago na mesma unidade `u` do elenco, pés em
    (cx, feetY): parado no frame de pernas juntas da direção,
    andando com os 4 frames amarrados na distância do bloco,
    batendo com os frames de ataque (básico e habilidades) e
    levando dano com os frames de dano. */
export function drawMago(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: MagoOpts = {},
) {
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  const hideShadow = opts.hideShadow;
  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* batendo: levanta o cajado, cristal brilha e aponta para
       frente soltando a magia — pés plantados, sem avanço
       (ele bate de longe), só um empurrãozinho do corpo */
    const idx = Math.min(3, Math.floor(animProgress * 4));
    const [vx, vy] = DIR_VEC[dir];
    const push = Math.sin(animProgress * Math.PI) * 2;
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.3, vx * push * 0.5);
    drawFrame(ctx, dir, 4 + idx, cx, feetY, u, {
      dx: vx * push,
      dy: vy * push * 0.6,
    });
    return;
  }
  if (anim === "dano") {
    /* levando dano: recua com expressão de dor nos frames da
       folha, clarão no começo e recuo contrário ao olhar */
    const idx = Math.min(3, Math.floor(animProgress * 4));
    const [vx, vy] = DIR_VEC[dir];
    const recoil = Math.sin(animProgress * Math.PI) * 4;
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.3, -vx * recoil * 0.6);
    drawFrame(ctx, dir, 8 + idx, cx, feetY, u, {
      dx: -vx * recoil,
      dy: -vy * recoil * 0.6,
      flash: animProgress < 0.35,
    });
    return;
  }
  if (anim === "morrendo") {
    /* queda: frames de dano até o mais inclinado, sumindo no
       fim antes de acordar no checkpoint, como o Principal */
    const idx = Math.min(3, Math.floor(animProgress * 4));
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.3);
    drawFrame(ctx, dir, 8 + idx, cx, feetY, u, {
      alpha: 1 - Math.max(0, animProgress - 0.75) * 2.4,
    });
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15 - lift * 0.35, 0.3 - lift * 0.012);
    drawFrame(ctx, "down", 1, cx, feetY, u, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 16, 0.32);
    drawFrame(ctx, "down", 1, cx, feetY, u);
    return;
  }

  if (moving) {
    /* ciclo de andar amarrado na distância do bloco de 64 com
       walkPhase (relógio nas prévias): 4 poses por bloco —
       passada, passagem, passada, passagem — fechando exato a
       cada bloco, pé sem patinar. A folha só tem passada de
       verdade num frame por direção de perfil/costas (o 3º,
       índice 2; os outros são botas juntas sob o manto), então
       a sequência repete a passada nas duas poses de contato
       em vez de mostrar 3 frames de botas juntas seguidos, que
       no tamanho do jogo lia como deslizar. De frente as botas
       alternam nos frames 0 e 2, sequência natural. O balanço
       na mesma fase (corpo desce leve no contato, sobe na
       passagem, inclina alternando o lado de frente/costas e
       para a frente no perfil) zera na troca de pose, então
       nada pula nem pisca — mesmo truque da frente aprovada do
       Personagem Principal. */
    const pose = opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, 4)
      : ((Math.floor(frame) % 4) + 4) % 4;
    const idx = WALK_SEQ[dir][pose] ?? 1;
    const phase = opts.walkPhase !== undefined ? opts.walkPhase : frame;
    const frac = phase - Math.floor(phase);
    const wave = Math.sin(Math.PI * frac);
    const stride = pose % 2 === 0;
    const side = pose < 2 ? 1 : -1;
    const dy = stride ? wave * 0.8 : -wave * 2.2;
    let dx = 0;
    let tilt = 0;
    if (dir === "down" || dir === "up") {
      dx = side * wave * 0.9;
      tilt = side * wave * 0.02;
    } else if (dir === "left") {
      tilt = (stride ? -0.024 : 0.01) * wave;
    } else {
      tilt = (stride ? 0.024 : -0.01) * wave;
    }
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15.5 - wave * 2, 0.34 - wave * 0.08);
    drawFrame(ctx, dir, idx, cx, feetY, u, { dx, dy, tilt });
  } else {
    /* parado: frame de pernas juntas (o 2º do andar) guardando
       a última direção, pés plantados sem balançar */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.3);
    drawFrame(ctx, dir, 1, cx, feetY, u);
  }
}

/** Retrato do Mago para o HUD: recorte em alta resolução do
    frame de frente (chapéu, rosto e peito, cristal do cajado
    na borda), preenchendo a caixinha da moldura. O canvas de
    quem chama é bem maior que o tamanho exibido e a redução é
    suavizada em alta qualidade — nítido, sem borrar. */
export function drawMagoPortrait(ctx: Ctx, w: number, h: number): boolean {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return false;
  /* fundo da moldura, no tom do retrato original do HUD */
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#3d4453");
  grad.addColorStop(1, "#232833");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  /* célula do andar de frente, pernas juntas (coluna 1, linha 0):
     recorte do chapéu ao peito com o cristal à esquerda */
  const sx = 1 * CELL + 24;
  const sy = 8;
  const sw = 140;
  const sh = 124;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  /* cobre a caixinha inteira mantendo a proporção (cover) */
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(img, sx, sy, sw, sh, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.restore();
  return true;
}
