/* Jogador Principal novo (ZIP LPC que Cauã mandou em
   2026-12-16, só versão de teste): personagem masculino de
   cabelo branco "idol", roupa preta de manga comprida,
   bermuda preta, botas pretas e espada prateada na mão,
   gerado no Universal LPC Spritesheet Character Generator
   (character.json do ZIP).

   Ele é o JOGADOR PRINCIPAL/padrão agora, no lugar do
   Cavaleiro: personagem novo nasce com ele e save antigo
   com qualquer outro traje retirado da lista migra para
   ele sem perder progresso (quem está de Cabeça de Abóbora,
   Musculoso ou Traje do Criador desbloqueado continua como
   está). Na lista Herói > Status só ficam ele, o Cabeça de
   Abóbora e o Musculoso (e, escondido, o Traje do Criador
   de quem desbloqueou).

   As folhas vieram como estão no ZIP, sem redesenhar
   nenhum pixel:
   - assets/atlas-principal-lpc-idle.png (832x256, células
     64x64; linha 0 = cima, 1 = esquerda, 2 = baixo,
     3 = direita; 2 quadros de parado por direção, espada
     na mão)
   - assets/atlas-principal-lpc-walk.png (832x256, mesmas
     linhas; coluna 0 é a pose parada da folha e as
     colunas 1-8 são o ciclo de caminhada, espada na mão)
   - assets/atlas-principal-lpc-slash.png (768x512, células
     128x128, mesmas linhas; 6 quadros do corte de espada
     por direção — é a animação de ataque/habilidade na
     luta, na direção que ele olha, inclusive do jogador
     remoto no online)
   - assets/atlas-principal-lpc-hurt.png (832x64, uma linha
     de frente; 6 quadros dele levando o golpe e caindo —
     dano usa os primeiros, morte toca a queda inteira)
   - assets/atlas-principal-lpc-sit.png (832x256, mesmas
     linhas; quadro 1 de cada direção é ele sentado)
   As outras folhas do ZIP (combat e os cortes custom
   halfslash/backslash) não entraram. Créditos/licenças
   das peças LPC em assets/atlas-principal-lpc-credits.txt.

   Andando, os 8 quadros do ciclo giram no ritmo do bloco
   de 64 (walkCycleIndex: o ciclo inteiro fecha a cada
   bloco, pé sem patinar), sem correr. Arma/armadura
   equipadas não mudam a imagem dele (só os números) — a
   espada da folha fica sempre na mão. A folha LPC não
   traz sombra, então a sombra oval é a mesma dos outros
   trajes, colada na sola. */

import atlasWalkUrl from "./assets/atlas-principal-lpc-walk.png";
import atlasIdleUrl from "./assets/atlas-principal-lpc-idle.png";
import atlasSlashUrl from "./assets/atlas-principal-lpc-slash.png";
import atlasHurtUrl from "./assets/atlas-principal-lpc-hurt.png";
import atlasSitUrl from "./assets/atlas-principal-lpc-sit.png";
import { walkCycleIndex, type Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 64;
const ANCHOR_X = 32;
/* sola da bota na célula (topo do cabelo y=12, sola
   y=62) */
const GROUND_Y = 62;
/* altura visível do corpo na célula (topo do cabelo à sola) */
const BODY_H = 50;
const WALK_FRAMES = 8;
const IDLE_FRAMES = 2;
/* célula do corte de espada: o corpo é o mesmo ~50px das
   folhas 64, centrado na célula 128 (cabelo y=44, sola
   y=95) */
const SLASH_CELL = 128;
const SLASH_ANCHOR_X = 64;
const SLASH_GROUND_Y = 95;
const SLASH_FRAMES = 6;
const HURT_FRAMES = 6;

/* ordem das linhas na folha LPC: cima, esquerda, baixo, direita */
const DIR_ROW: Record<Dir, number> = {
  up: 0, left: 1, down: 2, right: 3,
};
const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};

const images = new Map<string, HTMLImageElement>();
function atlasImage(url: string): HTMLImageElement {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    images.set(url, img);
  }
  return img;
}

interface PoseOpts {
  /** deslocamento em unidades de grade (u) */
  dx?: number;
  dy?: number;
  /** inclinação em radianos, girando nos pés */
  tilt?: number;
  alpha?: number;
  /** clarão do dano */
  flash?: boolean;
}

type Sheet = "walk" | "idle" | "slash" | "hurt" | "sit";
const SHEET_URL: Record<Sheet, string> = {
  walk: atlasWalkUrl,
  idle: atlasIdleUrl,
  slash: atlasSlashUrl,
  hurt: atlasHurtUrl,
  sit: atlasSitUrl,
};

function drawFrame(
  ctx: Ctx, sheet: Sheet, dir: Dir, frameIdx: number,
  cx: number, feetY: number, u: number, scale: number,
  opts: PoseOpts = {},
) {
  const img = atlasImage(SHEET_URL[sheet]);
  if (!img.complete || img.naturalWidth === 0) return;
  const cell = sheet === "slash" ? SLASH_CELL : CELL;
  const anchorX = sheet === "slash" ? SLASH_ANCHOR_X : ANCHOR_X;
  const groundY = sheet === "slash" ? SLASH_GROUND_Y : GROUND_Y;
  /* a folha hurt só tem a linha de frente */
  const row = sheet === "hurt" ? 0 : DIR_ROW[dir];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.drawImage(
    img,
    frameIdx * cell, row * cell, cell, cell,
    -anchorX * scale, -groundY * scale,
    cell * scale, cell * scale,
  );
  ctx.restore();
}

/* sombra oval no chão, apertada embaixo da sola, igual à
   dos outros trajes (a folha LPC não traz sombra) */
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

export interface PrincipalLpcOpts {
  /** segundos, para alternar os 2 quadros do parado */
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
      de 64 (1 unidade = 1 pose, ciclo de 4 por bloco) */
  walkPhase?: number;
}

/** Desenha o Jogador Principal na mesma unidade `u` do
    elenco: corpo de ~50px da célula vira as mesmas ~66
    unidades de grade dos outros trajes, pés em (cx, feetY),
    escala uniforme sem esticar e pixel nítido. Andando são
    os 8 quadros do ciclo da folha na direção; parado são
    os 2 quadros do idle guardando a última direção. */
export function drawPrincipalLpc(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: PrincipalLpcOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  const hideShadow = opts.hideShadow;

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* corte de espada da folha: os 6 quadros na direção que
       ele olha, com um avanço curto na direção do golpe;
       habilidade avança mais e soma o arco azulado */
    const skill = anim === "habilidade";
    const swing = Math.sin(animProgress * Math.PI);
    const [vx, vy] = DIR_VEC[dir];
    const lunge = swing * (skill ? 8 : 5);
    const slashIdx = Math.min(
      SLASH_FRAMES - 1,
      Math.floor(animProgress * SLASH_FRAMES),
    );
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14 + swing * 1.5, 0.3 + swing * 0.05, vx * lunge * 0.55);
    drawFrame(ctx, "slash", dir, slashIdx, cx, feetY, u, scale, {
      dx: vx * lunge,
      dy: vy * lunge * 0.7 - swing * 1.2,
    });
    if (skill && animProgress > 0.18 && animProgress < 0.85) {
      const arcP = (animProgress - 0.18) / 0.67;
      const r = 34 * u;
      const centerA = Math.atan2(vy, vx);
      const sweep = 2.1 * arcP;
      ctx.save();
      ctx.strokeStyle = "rgba(87,200,255,0.9)";
      ctx.lineWidth = 5 * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        cx + vx * lunge * u, feetY - 30 * u + vy * lunge * 0.7 * u,
        r, centerA - sweep / 2 - 0.4, centerA + sweep / 2 - 0.4,
      );
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (anim === "dano") {
    /* primeiros quadros da folha hurt (ele recuando do
       golpe), com clarão no começo e recuo na direção
       contrária à que ele olha */
    const recoil = Math.sin(Math.min(1, animProgress) * Math.PI) * 5;
    const [vx, vy] = DIR_VEC[dir];
    const hurtIdx = Math.min(2, Math.floor(animProgress * 3));
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3, -vx * recoil * 0.7);
    drawFrame(ctx, "hurt", dir, hurtIdx, cx, feetY, u, scale, {
      dx: -vx * recoil,
      dy: -vy * recoil * 0.6,
      flash: animProgress < 0.45,
    });
    return;
  }
  if (anim === "morrendo") {
    /* queda inteira da folha hurt, quadro a quadro, até
       ele deitado de costas no chão */
    const hurtIdx = Math.min(
      HURT_FRAMES - 1,
      Math.floor(animProgress * HURT_FRAMES),
    );
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3);
    drawFrame(ctx, "hurt", dir, hurtIdx, cx, feetY, u, scale, {
      alpha: 1 - Math.max(0, animProgress - 0.8) * 2,
    });
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14 - lift * 0.35, 0.3 - lift * 0.012);
    drawFrame(ctx, "idle", "down", 0, cx, feetY, u, scale, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    /* sentado da folha sit, de frente */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.32);
    drawFrame(ctx, "sit", "down", 1, cx, feetY, u, scale);
    return;
  }

  if (moving) {
    /* colunas 1-8 da folha walk na direção, amarradas na
       distância do bloco de 64 com walkPhase (relógio nas
       prévias): o ciclo inteiro fecha a cada bloco */
    const idx = opts.walkPhase !== undefined
      ? walkCycleIndex(opts.walkPhase, WALK_FRAMES)
      : Math.floor(frame * 1.44) % WALK_FRAMES;
    const phase = opts.walkPhase !== undefined ? opts.walkPhase : frame * 0.72;
    const frac = phase - Math.floor(phase);
    const wave = Math.sin(Math.PI * frac);
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14.5 - wave * 2.5, 0.34 - wave * 0.1);
    drawFrame(ctx, "walk", dir, idx + 1, cx, feetY, u, scale);
  } else {
    /* parado da folha idle guardando a direção: os 2 quadros
       alternam devagar (respiração da própria folha), sem
       levantar a sola do chão */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3);
    const idx = Math.floor(time / 0.9) % IDLE_FRAMES;
    drawFrame(ctx, "idle", dir, idx, cx, feetY, u, scale);
  }
}
