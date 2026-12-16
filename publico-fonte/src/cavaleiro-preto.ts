/* Cavaleiro Preto (protótipos de Cauã, 2026-12-15): ele
   mandou duas folhas do cavaleiro de capa vermelha e pediu
   para mudar o personagem para "o nosso cavaleiro preto"
   (o Guerreiro de Preto de cabelo espetado, roupa e capa
   pretas, escudo e espada) nas duas folhas, e depois
   colocar no teste para testarem — só na versão de teste,
   sem publicar no GitHub nem no link público.

   Nada redesenhado: assets/atlas-cavaleiro-preto.png
   (1040x1000) são recortes das duas folhas geradas
   (workspace/imagine_media/media-generation-prototipo-
   cavaleiro-preto-noss-0-880ae880-883e-4af0-937c-
   e76309723712.webp e ...-outr-0-989bb924-f962-4c76-
   8cc9-62a9ee8663ce.webp), só com o fundo branco ligado
   às bordas removido. Cada pose foi normalizada para a
   mesma altura em pé (160px do topo do cabelo à sola) e
   encaixada numa célula igual de 260x250, eixo do corpo
   em x=130 e sola dos pés na linha y=205:

     0 frente       1 costas       2 esquerda     3 direita
     4 frente passo 5 costas passo 6 esq. passo   7 dir. passo
     8 ataque frente 9 ataque lado 10 ataque cima 11 dano
     12 caindo      13 morte       14 habilidade  15 vitória

   Frente/costas/esquerda parados, caindo e morte vieram
   da segunda folha; o resto, da primeira. É traje
   OPCIONAL da lista do Status: o Cavaleiro continua o
   personagem principal/padrão e ninguém nasce nem migra
   para o Cavaleiro Preto; só veste quem escolher na
   troca de traje, e a escolha fica salva. Andar nas 4
   direções retas alternando parado/passo da folha no
   ritmo do bloco de 64, sem diagonal e sem correr (as
   linhas de correr das folhas ficaram de fora, igual ao
   resto do jogo). Ataque: de frente é o corte com o
   escudo erguido, de lado é o avanço com o arco do
   corte (esquerda espelhado), de costas é a espada
   erguida por cima; habilidade é a pose de espada para
   o alto avançando mais. Dano é a pose de guarda
   tremendo (de costas, o recorte de costas); morte cai
   de joelhos e fica deitado na pose da folha. Arma/
   armadura equipadas não mudam a imagem dele (só os
   números), igual ao Cavaleiro e à Capa Azul. */

import atlasCavaleiroPretoUrl from "./assets/atlas-cavaleiro-preto.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL_W = 260;
const CELL_H = 250;
const ANCHOR_X = 130;
/* linha da sola dos pés dentro da célula */
const GROUND_Y = 205;
/* altura em pé do corpo na célula (topo do cabelo à sola) */
const BODY_H = 160;

const POSE = {
  frente: 0,
  costas: 1,
  esquerda: 2,
  direita: 3,
  frentePasso: 4,
  costasPasso: 5,
  esquerdaPasso: 6,
  direitaPasso: 7,
  ataqueFrente: 8,
  ataqueLado: 9,
  ataqueCima: 10,
  dano: 11,
  caindo: 12,
  morte: 13,
  habilidade: 14,
  vitoria: 15,
} as const;

const IDLE_POSE: Record<Dir, number> = {
  down: POSE.frente,
  up: POSE.costas,
  left: POSE.esquerda,
  right: POSE.direita,
};
const STEP_POSE: Record<Dir, number> = {
  down: POSE.frentePasso,
  up: POSE.costasPasso,
  left: POSE.esquerdaPasso,
  right: POSE.direitaPasso,
};
const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasCavaleiroPretoUrl;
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
  /* recorte detalhado das folhas: suaviza na redução para
     não serrilhar o cabelo espetado no tamanho do mapa */
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.squashY) ctx.scale(1, opts.squashY);
  ctx.drawImage(
    img,
    (pose % 4) * CELL_W, Math.floor(pose / 4) * CELL_H, CELL_W, CELL_H,
    -ANCHOR_X * scale, -GROUND_Y * scale,
    CELL_W * scale, CELL_H * scale,
  );
  ctx.restore();
}

export interface CavaleiroPretoOpts {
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

/** Desenha o Cavaleiro Preto na mesma unidade `u` do
    elenco: corpo de 160px da célula vira as mesmas ~66
    unidades de grade do Cavaleiro e dos outros trajes,
    pés em (cx, feetY) com a sombra oval de sempre, escala
    uniforme sem esticar. Só anda — não há quadro nem
    velocidade de corrida para ele. Parado guarda a última
    direção. */
export function drawCavaleiroPreto(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CavaleiroPretoOpts = {},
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
       arco do corte; habilidade usa a pose de espada para
       o alto, avança mais e o arco sai maior e prateado */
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
    const pose = skill ? POSE.habilidade
      : dir === "down" ? POSE.ataqueFrente
      : dir === "up" ? POSE.ataqueCima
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
      ctx.strokeStyle = skill ? "rgba(199,210,224,0.95)" : "rgba(230,242,255,0.92)";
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
    /* pose de guarda da folha tremendo; de costas ele
       continua de costas tremendo, sem virar para a câmera */
    const shake = Math.sin(animProgress * Math.PI * 6) * 3 * (1 - animProgress);
    drawPose(ctx, dir === "up" ? POSE.costas : POSE.dano, cx, feetY, u, scale, {
      dx: shake,
      tilt: shake * 0.012,
    });
    return;
  }
  if (anim === "morrendo") {
    /* cai de joelhos na pose da segunda folha e fica
       deitado na pose de morte dela */
    if (animProgress < 0.45) {
      const fall = animProgress / 0.45;
      const eased = fall * fall * (3 - 2 * fall);
      drawPose(ctx, POSE.caindo, cx, feetY, u, scale, {
        dy: (1 - eased) * -4,
        alpha: 0.55 + eased * 0.45,
      });
    } else {
      const settle = Math.min(1, (animProgress - 0.45) / 0.2);
      const bounce = Math.sin(settle * Math.PI) * 1.6 * (1 - settle);
      drawPose(ctx, POSE.morte, cx, feetY, u, scale, { dy: -bounce });
    }
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    drawPose(ctx, POSE.vitoria, cx, feetY, u, scale, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    drawPose(ctx, POSE.frente, cx, feetY, u, scale, { squashY: 0.9 });
    return;
  }

  if (moving) {
    /* andar amarrado no bloco de 64 (4 poses por bloco com
       walkPhase; relógio nas prévias): alterna o parado e
       o passo da folha na direção, com a onda subindo/
       descendo e zerando na troca de pose — passo contínuo
       na velocidade única de andar, sem correr */
    const phase = opts.walkPhase !== undefined
      ? opts.walkPhase
      : frame * 0.72;
    const step = Math.floor(phase);
    const frac = phase - step;
    const wave = Math.sin(Math.PI * frac);
    const side = step % 2 === 0 ? 1 : -1;
    const pose = step % 2 === 0 ? STEP_POSE[dir] : IDLE_POSE[dir];
    if (dir === "left" || dir === "right") {
      const vx = dir === "left" ? -1 : 1;
      drawPose(ctx, pose, cx, feetY, u, scale, {
        dy: -wave * 2.6,
        tilt: vx * wave * 0.04,
      });
    } else {
      drawPose(ctx, pose, cx, feetY, u, scale, {
        dx: side * wave * 0.9,
        dy: -wave * 2.2,
        tilt: side * wave * 0.03,
      });
    }
  } else {
    /* parado respira leve guardando a última direção, sem
       virar para a frente */
    const breath = Math.sin(time * 2.4) * 0.45;
    drawPose(ctx, IDLE_POSE[dir], cx, feetY, u, scale, { dy: breath });
  }
}
