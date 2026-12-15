/* Guerreiro da Capa Azul (folha de Cauã, 2026-12-15): a folha
   3x3 que ele mandou (workspace/user/files/37D884FD-0846-4720-
   B5C9-658F2841D5C4-photo-A661FAF2-8C5A-4D2C-B64D-
   E782F107352C.jpg) recortada como está, sem redesenho: cabelo
   castanho, armadura prateada, capa azul-marinho, espada e
   escudo do leão. Só o fundo branco ligado às bordas foi
   removido (o brilho claro da armadura/espada fica), e cada
   pose foi encaixada numa célula igual de 400x300 em
   assets/atlas-capa-azul.png (1200x900, 3x3 na mesma ordem
   da folha), eixo do corpo sempre em x=200 e sola dos pés
   sempre na linha y=272:

     0 frente parado    1 costas parado    2 frente passo
     3 esquerda         4 direita          5 ataque de lado
     6 ataque de frente 7 dano             8 morte deitado

   É traje OPCIONAL da lista do Status: o Cavaleiro continua
   o personagem principal/padrão (personagem novo nasce com
   ele); quem quiser veste a Capa Azul na troca de traje e a
   escolha fica salva. Andar nas 4 direções retas, sem
   diagonal e sem correr: frente alterna o passo da folha com
   o parado de frente no ritmo do bloco de 64, esquerda/
   direita usam a passada de perfil da folha balançando no
   bloco e costas balança a capa no mesmo ritmo (a folha só
   tem um quadro de costas). Ataque: de frente é a pose do
   escudo com a espada erguida, de lado é o avanço da folha
   (esquerda espelhado), de costas avança com o arco do
   corte por cima. Dano é a pose chorando da folha (de
   costas, o recorte de costas tremendo); morte cai e fica
   deitado na pose da folha, espada no chão. Arma/armadura
   equipadas não mudam a imagem dele (só os números), igual
   ao Cavaleiro e aos outros trajes recortados. */

import atlasCapaAzulUrl from "./assets/atlas-capa-azul.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL_W = 400;
const CELL_H = 300;
const ANCHOR_X = 200;
/* linha da sola dos pés dentro da célula */
const GROUND_Y = 272;
/* altura em pé do corpo na célula (topo do cabelo à sola) */
const BODY_H = 259;

const POSE = {
  frente: 0,
  costas: 1,
  passo: 2,
  esquerda: 3,
  direita: 4,
  ataqueLado: 5,
  ataqueFrente: 6,
  dano: 7,
  morte: 8,
} as const;

const IDLE_POSE: Record<Dir, number> = {
  down: POSE.frente,
  up: POSE.costas,
  left: POSE.esquerda,
  right: POSE.direita,
};
const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCapaAzulUrl;
  }
  return atlas;
}

interface PoseOpts {
  /** deslocamento em unidades de grade (u) */
  dx?: number;
  dy?: number;
  /** inclinação em radianos, girando nos pés */
  tilt?: number;
  /** espelha na horizontal (ataque para a esquerda) */
  flip?: boolean;
  /** achatamento vertical (sentado) */
  squashY?: number;
  alpha?: number;
}

function drawPose(
  ctx: Ctx, pose: number, cx: number, feetY: number, u: number,
  scale: number, opts: PoseOpts = {},
) {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  /* recorte detalhado de foto: suaviza na redução para não
     serrilhar o cabelo/armadura no tamanho do mapa */
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.squashY) ctx.scale(1, opts.squashY);
  ctx.drawImage(
    img,
    (pose % 3) * CELL_W, Math.floor(pose / 3) * CELL_H, CELL_W, CELL_H,
    -ANCHOR_X * scale, -GROUND_Y * scale,
    CELL_W * scale, CELL_H * scale,
  );
  ctx.restore();
}

export interface CapaAzulOpts {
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

/** Desenha o Guerreiro da Capa Azul na mesma unidade `u` do
    elenco: corpo de 259px da célula vira as mesmas ~66
    unidades de grade do Cavaleiro e dos outros trajes, pés
    em (cx, feetY) com a sombra oval de sempre, escala
    uniforme sem esticar. Só anda — não há quadro nem
    velocidade de corrida para ele. Parado guarda a última
    direção. */
export function drawCapaAzul(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CapaAzulOpts = {},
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
    /* preparação curta na pose da direção, depois a pose de
       ataque da folha avançando para onde ele olha, com o
       arco do corte; habilidade avança mais e o arco sai
       maior e azul, da cor da capa */
    const skill = anim === "habilidade";
    const [vx, vy] = DIR_VEC[dir];
    if (animProgress < 0.16) {
      const pull = animProgress / 0.16;
      drawPose(ctx, IDLE_POSE[dir], cx, feetY, u, scale, {
        dx: -vx * pull * 2.5,
        dy: -vy * pull * 1.8,
      });
      return;
    }
    const p = (animProgress - 0.16) / 0.84;
    const swing = Math.sin(p * Math.PI);
    const lunge = swing * (skill ? 13 : 9);
    const pose = dir === "down" ? POSE.ataqueFrente
      : dir === "up" ? POSE.costas
      : POSE.ataqueLado;
    drawPose(ctx, pose, cx, feetY, u, scale, {
      dx: vx * lunge,
      dy: vy * lunge * 0.7 - swing * 1.4,
      flip: dir === "left",
      tilt: (vx !== 0 ? vx : dir === "down" ? 1 : -1) * swing * 0.05,
    });
    if (p > 0.12 && p < 0.85) {
      const arcP = (p - 0.12) / 0.73;
      const r = (skill ? 36 : 29) * u;
      const centerA = Math.atan2(vy, vx);
      const sweep = (skill ? 2.1 : 1.7) * arcP;
      ctx.save();
      ctx.strokeStyle = skill ? "rgba(87,160,255,0.92)" : "rgba(220,238,255,0.92)";
      ctx.lineWidth = (skill ? 5 : 3.6) * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        cx + vx * lunge * u, feetY - 32 * u + vy * lunge * 0.7 * u,
        r, centerA - sweep / 2 - 0.4, centerA + sweep / 2 - 0.4,
      );
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (anim === "dano") {
    /* pose de dano da folha tremendo; de costas ele continua
       de costas tremendo, sem virar para a câmera */
    const shake = Math.sin(animProgress * Math.PI * 6) * 3 * (1 - animProgress);
    drawPose(ctx, dir === "up" ? POSE.costas : POSE.dano, cx, feetY, u, scale, {
      dx: shake,
      tilt: shake * 0.012,
    });
    return;
  }
  if (anim === "morrendo") {
    /* cambaleia caindo de lado e fica deitado na pose de
       morte da folha, com a espada no chão */
    if (animProgress < 0.42) {
      const fall = animProgress / 0.42;
      const eased = fall * fall * (3 - 2 * fall);
      drawPose(ctx, IDLE_POSE[dir], cx, feetY, u, scale, {
        tilt: eased * 1.15,
        dy: eased * 2,
        alpha: 1 - eased * 0.25,
      });
    } else {
      const settle = Math.min(1, (animProgress - 0.42) / 0.2);
      const bounce = Math.sin(settle * Math.PI) * 1.6 * (1 - settle);
      drawPose(ctx, POSE.morte, cx, feetY, u, scale, { dy: -bounce });
    }
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    drawPose(ctx, POSE.frente, cx, feetY, u, scale, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    drawPose(ctx, POSE.frente, cx, feetY, u, scale, { squashY: 0.9 });
    return;
  }

  if (moving) {
    /* andar amarrado no bloco de 64 (4 poses por bloco com
       walkPhase; relógio nas prévias): frente alterna passo/
       parado da folha, lado/costas balançam a passada com a
       onda zerando na troca de pose — passo contínuo na
       velocidade única de andar, sem correr */
    const phase = opts.walkPhase !== undefined
      ? opts.walkPhase
      : frame * 0.72;
    const step = Math.floor(phase);
    const frac = phase - step;
    const wave = Math.sin(Math.PI * frac);
    const side = step % 2 === 0 ? 1 : -1;
    if (dir === "down") {
      drawPose(ctx, step % 2 === 0 ? POSE.passo : POSE.frente, cx, feetY, u, scale, {
        dx: side * wave * 0.8,
        dy: -wave * 2,
        tilt: side * wave * 0.025,
      });
    } else if (dir === "up") {
      drawPose(ctx, POSE.costas, cx, feetY, u, scale, {
        dx: side * wave * 1.1,
        dy: -wave * 2.3,
        tilt: side * wave * 0.04,
      });
    } else {
      const vx = dir === "left" ? -1 : 1;
      drawPose(ctx, IDLE_POSE[dir], cx, feetY, u, scale, {
        dy: -wave * 2.6,
        tilt: vx * wave * 0.045,
      });
    }
  } else {
    /* parado respira leve guardando a última direção, sem
       virar para a frente */
    const breath = Math.sin(time * 2.4) * 0.45;
    drawPose(ctx, IDLE_POSE[dir], cx, feetY, u, scale, { dy: breath });
  }
}
