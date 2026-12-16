/* Orelha de Gato (folha de sprites que Cauã mandou em
   2026-12-15, só versão de teste): personagem de pele
   clara e orelhas de gato laranja, folha completa estilo
   LPC (1152x4480, fundo branco) com todas as animações.

   Entram o básico de movimentação nas 4 direções retas —
   parado (idle) e caminhando (walk) — e a katana da luta,
   recortados da folha como estão, sem redesenhar nenhum
   pixel — só o fundo branco do JPEG foi removido para
   virar transparência:
   - assets/atlas-gato-walk.png (576x256, células 64x64;
     linhas 8-11 da folha original; linha 0 = cima,
     1 = esquerda, 2 = baixo, 3 = direita; coluna 0 é a
     pose parada da folha e as colunas 1-8 são o ciclo de
     caminhada)
   - assets/atlas-gato-idle.png (128x256, linhas 22-25 da
     folha original, mesmas direções; 2 quadros de parado
     por direção)
   - assets/atlas-gato-katana.png (768x512, células
     128x128; as 4 últimas linhas da folha original,
     y=3968-4479, mesmas direções; 6 quadros do corte de
     katana por direção — é a animação de ataque/habilidade
     na luta, na direção que ele olha, inclusive do jogador
     remoto no online)
   As outras animações da folha (magia, estocada, arco,
   dano, escalar, pulo, sentar, emote, correr, combate e
   andar com a katana na mão) não entraram: fora da luta
   ele continua sem katana, igual à folha idle/walk.

   É traje OPCIONAL da lista Herói > Status: o Cavaleiro
   continua o personagem principal/padrão e ninguém nasce
   nem migra para ele; só veste quem escolher na troca de
   traje, e a escolha fica salva. Andando, os 8 quadros do
   ciclo giram no ritmo do bloco de 64 (walkCycleIndex: o
   ciclo inteiro fecha a cada bloco, pé sem patinar), sem
   correr. Na luta, ataque/habilidade tocam os 6 quadros
   do corte de katana da folha na direção do golpe (a
   habilidade soma o arco azulado); dano recua com clarão,
   morte tomba de lado e vitória é o pulinho, igual ao
   recurso do Leon/Hero Pack/Cabeça de Abóbora/Musculoso.
   Arma/armadura equipadas não mudam a imagem dele (só os
   números). A folha não traz sombra, então a sombra oval
   é a mesma dos outros trajes, colada na sola. */

import atlasWalkUrl from "./assets/atlas-gato-walk.png";
import atlasIdleUrl from "./assets/atlas-gato-idle.png";
import atlasKatanaUrl from "./assets/atlas-gato-katana.png";
import { walkCycleIndex, type Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 64;
const ANCHOR_X = 32;
/* sola do pé na célula (topo das orelhas y=12, sola
   y=61; âncora logo abaixo da sola) */
const GROUND_Y = 62;
/* altura visível do corpo na célula (topo das orelhas à sola) */
const BODY_H = 50;
const WALK_FRAMES = 8;
const IDLE_FRAMES = 2;
/* célula do corte de katana: o corpo é o mesmo ~50px da
   célula 64 (orelhas y=44, sola y=93, centro x=64), só a
   célula é maior para caber a lâmina inteira */
const KATANA_CELL = 128;
const KATANA_ANCHOR_X = 64;
const KATANA_GROUND_Y = 94;
const KATANA_FRAMES = 6;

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
  /** achatamento vertical (sentado) */
  squashY?: number;
  alpha?: number;
  /** clarão do dano */
  flash?: boolean;
}

function drawFrame(
  ctx: Ctx, sheet: "walk" | "idle" | "katana", dir: Dir, frameIdx: number,
  cx: number, feetY: number, u: number, scale: number,
  opts: PoseOpts = {},
) {
  const img = atlasImage(
    sheet === "walk" ? atlasWalkUrl
      : sheet === "katana" ? atlasKatanaUrl : atlasIdleUrl,
  );
  if (!img.complete || img.naturalWidth === 0) return;
  const cell = sheet === "katana" ? KATANA_CELL : CELL;
  const anchorX = sheet === "katana" ? KATANA_ANCHOR_X : ANCHOR_X;
  const groundY = sheet === "katana" ? KATANA_GROUND_Y : GROUND_Y;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.squashY) ctx.scale(1, opts.squashY);
  ctx.drawImage(
    img,
    frameIdx * cell, DIR_ROW[dir] * cell, cell, cell,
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

export interface GatoOpts {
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

/** Desenha o Gato na mesma unidade `u` do elenco:
    corpo de ~50px da célula vira as mesmas ~66 unidades
    de grade dos outros trajes, pés em (cx, feetY), escala
    uniforme sem esticar e pixel nítido. Andando são os 8
    quadros do ciclo da folha na direção; parado são os
    2 quadros do idle guardando a
    última direção. */
export function drawGato(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: GatoOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  const hideShadow = opts.hideShadow;

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* katana da folha: os 6 quadros do corte na direção que
       ele olha, com um avanço curto na direção do golpe;
       habilidade avança mais e soma o arco azulado */
    const skill = anim === "habilidade";
    const swing = Math.sin(animProgress * Math.PI);
    const [vx, vy] = DIR_VEC[dir];
    const lunge = swing * (skill ? 8 : 5);
    const katanaIdx = Math.min(
      KATANA_FRAMES - 1,
      Math.floor(animProgress * KATANA_FRAMES),
    );
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14 + swing * 1.5, 0.3 + swing * 0.05, vx * lunge * 0.55);
    drawFrame(ctx, "katana", dir, katanaIdx, cx, feetY, u, scale, {
      dx: vx * lunge,
      dy: vy * lunge * 0.7 - swing * 1.2,
    });
    if (skill && animProgress > 0.18 && animProgress < 0.85) {
      const arcP = (animProgress - 0.18) / 0.67;
      const r = (skill ? 34 : 27) * u;
      const centerA = Math.atan2(vy, vx);
      const sweep = (skill ? 2.1 : 1.7) * arcP;
      ctx.save();
      ctx.strokeStyle = skill ? "rgba(87,200,255,0.9)" : "rgba(230,242,255,0.92)";
      ctx.lineWidth = (skill ? 5 : 3.6) * u;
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
    const recoil = Math.sin(Math.min(1, animProgress) * Math.PI) * 5;
    const [vx, vy] = DIR_VEC[dir];
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3, -vx * recoil * 0.7);
    drawFrame(ctx, "idle", dir, 0, cx, feetY, u, scale, {
      dx: -vx * recoil,
      dy: -vy * recoil * 0.6,
      tilt: (vx !== 0 ? -vx : dir === "down" ? -1 : 1) * Math.sin(animProgress * Math.PI) * 0.05,
      flash: animProgress < 0.45,
    });
    return;
  }
  if (anim === "morrendo") {
    const fall = Math.min(1, animProgress * 1.15);
    const eased = fall * fall * (3 - 2 * fall);
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14 * (1 - eased * 0.45), 0.3);
    drawFrame(ctx, "idle", dir, 0, cx, feetY, u, scale, {
      tilt: (dir === "left" ? -1 : 1) * eased * Math.PI * 0.46,
      alpha: 1 - Math.max(0, animProgress - 0.75) * 1.6,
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
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 15, 0.32);
    drawFrame(ctx, "idle", "down", 0, cx, feetY, u, scale, { squashY: 0.88 });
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
