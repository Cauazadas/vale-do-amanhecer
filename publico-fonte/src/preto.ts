/* Guerreiro de Preto (PixelLab, 2026-12-15): Cauã gerou o
   personagem de roupa preta e cabelo espetado, com escudo
   numa mão e espada na outra, no PixelLab e mandou o ZIP
   (warrior_wearing_black_clothes_spiky.zip). O pacote veio
   só com o parado (Idle) em 8 direções, um quadro de 48x48
   por direção, sem quadros de andar/ataque — então entram
   só as 4 direções retas (south/west/east/north, sem
   diagonal), recortadas como vieram em
   assets/atlas-preto.png (192x48, células de 48x48 na ordem
   baixo/esquerda/direita/cima, eixo do corpo x=24, sola dos
   pés na linha 47), sem redesenho.

   Como o ZIP não tem quadros de andar, o andar é o mesmo
   recurso já aprovado no Personagem Principal de frente:
   o corpo sobe/desce leve e balança alternando o lado a
   cada pose da fase do bloco de 64 (walkPhase), onda
   zerando na troca de pose para nada pular — sensação de
   passo na velocidade única de andar do jogo, sem correr,
   sem poeira e sem inclinação de corrida. Ataque é o
   avanço do corpo na direção que ele olha com o arco do
   corte da espada que ele já segura; dano treme, morte cai
   de lado e vitória é o pulinho de frente. Arma/armadura
   equipadas não mudam a imagem dele (só os números), igual
   ao Principal e aos cavaleiros. */

import atlasPretoUrl from "./assets/atlas-preto.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 48;
const ANCHOR_X = 24;
/* linha logo abaixo da sola dos pés (bbox bottom exclusiva) */
const FEET_BOTTOM = 47;
/* altura em pé do corpo na célula (topo do cabelo à sola) */
const BODY_H = 46;

const COL: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasPretoUrl;
  }
  return atlas;
}

interface Pose {
  /** deslocamento em unidades de grade (u) */
  dx?: number;
  dy?: number;
  /** inclinação em radianos, girando nos pés */
  tilt?: number;
  /** achatamento vertical (sentado) */
  squashY?: number;
  alpha?: number;
}

function drawCell(
  ctx: Ctx, dir: Dir, cx: number, feetY: number, u: number,
  scale: number, pose: Pose = {},
) {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (pose.alpha !== undefined) ctx.globalAlpha *= pose.alpha;
  ctx.translate(cx + (pose.dx ?? 0) * u, feetY + (pose.dy ?? 0) * u);
  if (pose.tilt) ctx.rotate(pose.tilt);
  if (pose.squashY) ctx.scale(1, pose.squashY);
  ctx.drawImage(
    img,
    COL[dir] * CELL, 0, CELL, CELL,
    -ANCHOR_X * scale, -FEET_BOTTOM * scale,
    CELL * scale, CELL * scale,
  );
  ctx.restore();
}

export interface PretoOpts {
  /** segundos, para a respiração do parado */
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
      de 64 (principalWalkPhase: 4 poses por bloco) */
  walkPhase?: number;
}

/** Desenha o Guerreiro de Preto na mesma unidade `u` do
    elenco: corpo de 46px da célula vira as mesmas ~66
    unidades de grade do Personagem Principal, pés em
    (cx, feetY) com a sombra oval de sempre, escala uniforme
    sem esticar. Só anda — não há quadro nem velocidade de
    corrida para ele. Parado guarda a última direção. */
export function drawPreto(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: PretoOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));

  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* avança na direção que olha e volta, com o arco do
       corte na frente do corpo; habilidade avança mais e o
       arco sai maior e azulado */
    const skill = anim === "habilidade";
    const swing = Math.sin(animProgress * Math.PI);
    const [vx, vy] = DIR_VEC[dir];
    const lunge = swing * (skill ? 13 : 9);
    drawCell(ctx, dir, cx, feetY, u, scale, {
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
    const shake = Math.sin(animProgress * Math.PI * 6) * 3 * (1 - animProgress);
    drawCell(ctx, dir, cx, feetY, u, scale, {
      dx: shake,
      tilt: shake * 0.012,
    });
    return;
  }
  if (anim === "morrendo") {
    /* cai de lado girando nos pés e fica deitado */
    const fall = Math.min(1, animProgress * 1.25);
    const eased = fall * fall * (3 - 2 * fall);
    drawCell(ctx, dir, cx, feetY, u, scale, {
      tilt: eased * 1.38,
      dy: eased * 2,
    });
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    drawCell(ctx, "down", cx, feetY, u, scale, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    /* sem quadro sentado no pacote: parado de frente, abaixado */
    drawCell(ctx, "down", cx, feetY, u, scale, { squashY: 0.9 });
    return;
  }

  if (moving) {
    /* andar sem quadros próprios no ZIP: a onda sobe/desce e
       balança alternando o lado a cada pose da fase (4 poses
       por bloco de 64 com walkPhase; relógio nas prévias),
       zerando na troca de pose — passo contínuo na velocidade
       única de andar, sem correr */
    const phase = opts.walkPhase !== undefined
      ? opts.walkPhase
      : frame * 0.72;
    const frac = phase - Math.floor(phase);
    const wave = Math.sin(Math.PI * frac);
    const side = Math.floor(phase) % 2 === 0 ? 1 : -1;
    const [vx] = DIR_VEC[dir];
    drawCell(ctx, dir, cx, feetY, u, scale, {
      dx: vx !== 0 ? 0 : side * wave * 0.9,
      dy: -wave * 2.3,
      tilt: vx !== 0
        ? vx * wave * 0.035
        : side * wave * 0.028,
    });
  } else {
    /* parado respira leve guardando a última direção, sem
       virar para a frente */
    const breath = Math.sin(time * 2.4) * 0.45;
    drawCell(ctx, dir, cx, feetY, u, scale, { dy: breath });
  }
}
