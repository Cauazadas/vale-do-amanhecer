/* Cabeça de Abóbora (ZIP LPC que Cauã mandou em
   2026-12-15, só versão de teste): personagem masculino de
   cabeça de abóbora (Jack O' Lantern), cardigã azul-céu,
   calça bege e tênis branco, gerado no Universal LPC
   Spritesheet Character Generator.

   Por pedido de Cauã, por enquanto entram SÓ o básico de
   movimentação nas 4 direções retas: parado (idle) e
   caminhando (walk). As folhas vieram como estão no ZIP,
   sem redesenhar nenhum pixel:
   - assets/atlas-abobora-walk.png (832x256, células 64x64;
     linha 0 = cima, 1 = esquerda, 2 = baixo, 3 = direita;
     coluna 0 é a pose parada da folha e as colunas 1-8 são
     o ciclo de caminhada)
   - assets/atlas-abobora-idle.png (832x256, mesmas linhas;
     2 quadros de parado por direção)
   A folha de emote do ZIP (standard/emote.png, 3 quadros
   por direção: parado, parado e braços erguidos) ficou
   guardada preparada em assets/atlas-abobora-emote.png,
   mas NÃO está ligada em nada: sem opção de emote no menu
   e sem emote no personagem por enquanto, como Cauã pediu.
   As outras animações do ZIP (run, slash, spellcast, sit,
   jump etc.) não entraram. Créditos/licenças das peças LPC
   em assets/atlas-abobora-credits.txt.

   É traje OPCIONAL da lista Herói > Status: o Cavaleiro
   continua o personagem principal/padrão e ninguém nasce
   nem migra para ele; só veste quem escolher na troca de
   traje, e a escolha fica salva. Andando, os 8 quadros do
   ciclo giram no ritmo do bloco de 64 (walkCycleIndex: o
   ciclo inteiro fecha a cada bloco, pé sem patinar), sem
   correr. Como só walk/idle estão em uso, ataque avança na
   direção do golpe com o arco do corte, dano recua com
   clarão, morte tomba de lado e vitória é o pulinho, igual
   ao recurso do Leon/Hero Pack. Arma/armadura equipadas
   não mudam a imagem dele (só os números). A sombra oval
   já vem desenhada na folha LPC, embaixo dos pés. */

import atlasWalkUrl from "./assets/atlas-abobora-walk.png";
import atlasIdleUrl from "./assets/atlas-abobora-idle.png";
import { walkCycleIndex, type Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 64;
const ANCHOR_X = 32;
/* sola do tênis na célula (topo da abóbora y=15, sola
   y=61; a sombra da folha desce até y=64) */
const GROUND_Y = 61;
/* altura visível do corpo na célula (topo da abóbora à sola) */
const BODY_H = 46;
const WALK_FRAMES = 8;
const IDLE_FRAMES = 2;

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
  ctx: Ctx, sheet: "walk" | "idle", dir: Dir, frameIdx: number,
  cx: number, feetY: number, u: number, scale: number,
  opts: PoseOpts = {},
) {
  const img = atlasImage(sheet === "walk" ? atlasWalkUrl : atlasIdleUrl);
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.squashY) ctx.scale(1, opts.squashY);
  ctx.drawImage(
    img,
    frameIdx * CELL, DIR_ROW[dir] * CELL, CELL, CELL,
    -ANCHOR_X * scale, -GROUND_Y * scale,
    CELL * scale, CELL * scale,
  );
  ctx.restore();
}

export interface AboboraOpts {
  /** segundos, para alternar os 2 quadros do parado */
  time?: number;
  /** animação forçada (ataque/dano/morte), mesmo canal do Principal */
  anim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** 0..1 progresso do golpe genérico (jogador remoto) */
  attack?: number;
  /** fase do andar amarrada na distância deslizada no bloco
      de 64 (1 unidade = 1 pose, ciclo de 4 por bloco) */
  walkPhase?: number;
}

/** Desenha o Cabeça de Abóbora na mesma unidade `u` do
    elenco: corpo de ~46px da célula vira as mesmas ~66
    unidades de grade dos outros trajes, pés em (cx, feetY),
    escala uniforme sem esticar e pixel nítido. Andando são
    os 8 quadros do ciclo da folha na direção; parado são os
    2 quadros do idle guardando a última direção. */
export function drawAbobora(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: AboboraOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* só walk/idle em uso: avança na direção que olha e
       volta, com o arco do corte na frente do corpo;
       habilidade avança mais e o arco sai maior e azulado */
    const skill = anim === "habilidade";
    const swing = Math.sin(animProgress * Math.PI);
    const [vx, vy] = DIR_VEC[dir];
    const lunge = swing * (skill ? 13 : 9);
    drawFrame(ctx, "idle", dir, 0, cx, feetY, u, scale, {
      dx: vx * lunge,
      dy: vy * lunge * 0.7 - swing * 1.6,
      tilt: (vx !== 0 ? vx : dir === "down" ? 1 : -1) * swing * 0.07,
    });
    if (animProgress > 0.18 && animProgress < 0.85) {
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
    drawFrame(ctx, "idle", dir, 0, cx, feetY, u, scale, {
      tilt: (dir === "left" ? -1 : 1) * eased * Math.PI * 0.46,
      alpha: 1 - Math.max(0, animProgress - 0.75) * 1.6,
    });
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    drawFrame(ctx, "idle", "down", 0, cx, feetY, u, scale, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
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
    drawFrame(ctx, "walk", dir, idx + 1, cx, feetY, u, scale);
  } else {
    /* parado da folha idle guardando a direção: os 2 quadros
       alternam devagar (respiração da própria folha), sem
       levantar a sola do chão */
    const idx = Math.floor(time / 0.9) % IDLE_FRAMES;
    drawFrame(ctx, "idle", dir, idx, cx, feetY, u, scale);
  }
}
