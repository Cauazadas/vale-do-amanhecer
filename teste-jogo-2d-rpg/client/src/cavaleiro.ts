/* Cavaleiro principal/padrão com as sprites revisadas que Cauã
   mandou no ZIP vale_amanhecer_sprites_revisados.zip
   (2026-12-15, só versão de teste): 22 poses individuais
   convertidas para quadros transparentes de 64x64 (pedido de
   Cauã no mesmo dia), sem redesenhar nem distorcer — linha 1
   de frente (andar + ataque com o corte da espada), linha 2
   de costas (andar) e linha 3 de lado (andar para
   esquerda/direita e o avanço do ataque). O eixo do corpo
   fica no centro do quadro (x=32) e a sola na linha y≈61,1
   em quase todas; as poses de avanço de lado têm a sola
   mais alta no canvas e são assentadas na mesma linha dos pés
   ao desenhar, sem flutuar nem mudar de tamanho. Personagem
   novo nasce com ele e save antigo já migrou para o estilo
   "cavaleiro", então trocar a arte aqui troca o principal de
   todo mundo que está com o padrão; Capa Azul, Cavaleiro Preto
   e Traje do Criador seguem opcionais na troca de traje.
   Arma/armadura equipadas não mudam a imagem (só os números). */

import l1p1 from "./assets/revisado-cavaleiro_linha1_pose01.png";
import l1p2 from "./assets/revisado-cavaleiro_linha1_pose02.png";
import l1p3 from "./assets/revisado-cavaleiro_linha1_pose03.png";
import l1p4 from "./assets/revisado-cavaleiro_linha1_pose04.png";
import l1p5 from "./assets/revisado-cavaleiro_linha1_pose05.png";
import l1p6 from "./assets/revisado-cavaleiro_linha1_pose06.png";
import l1p7 from "./assets/revisado-cavaleiro_linha1_pose07.png";
import l2p1 from "./assets/revisado-cavaleiro_linha2_pose01.png";
import l2p2 from "./assets/revisado-cavaleiro_linha2_pose02.png";
import l2p3 from "./assets/revisado-cavaleiro_linha2_pose03.png";
import l2p4 from "./assets/revisado-cavaleiro_linha2_pose04.png";
import l2p5 from "./assets/revisado-cavaleiro_linha2_pose05.png";
import l2p6 from "./assets/revisado-cavaleiro_linha2_pose06.png";
import l2p7 from "./assets/revisado-cavaleiro_linha2_pose07.png";
import l3p1 from "./assets/revisado-cavaleiro_linha3_pose01.png";
import l3p2 from "./assets/revisado-cavaleiro_linha3_pose02.png";
import l3p3 from "./assets/revisado-cavaleiro_linha3_pose03.png";
import l3p4 from "./assets/revisado-cavaleiro_linha3_pose04.png";
import l3p5 from "./assets/revisado-cavaleiro_linha3_pose05.png";
import l3p6 from "./assets/revisado-cavaleiro_linha3_pose06.png";
import l3p7 from "./assets/revisado-cavaleiro_linha3_pose07.png";
import l3p8 from "./assets/revisado-cavaleiro_linha3_pose08.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

/* quadro 64x64 das poses e âncora comum (proporcional à
   arte original de 220x220): eixo x=32, sola y≈61,1 */
const CELL = 64;
const ANCHOR_X = 32;
const FEET_BOTTOM = 61.09;
/* altura do corpo em pé no quadro (penacho até a sola) */
const BODY_H = 52.65;

interface Pose {
  url: string;
  /** deslocamento do eixo do corpo dentro do canvas, em px da
      pose: a pose de avanço de lado vem encostada à esquerda e
      é recentrada no mesmo eixo das outras */
  dx?: number;
  /** sola visível dentro do canvas quando não é a linha comum */
  feet?: number;
}

const FRENTE: Pose[] = [
  { url: l1p1 }, { url: l1p2 }, { url: l1p3 }, { url: l1p4 },
  { url: l1p5 }, { url: l1p6 }, { url: l1p7 },
];
const COSTAS: Pose[] = [
  { url: l2p1 }, { url: l2p2 }, { url: l2p3 }, { url: l2p4 },
  { url: l2p5 }, { url: l2p6 }, { url: l2p7 },
];
const LADO: Pose[] = [
  { url: l3p1 }, { url: l3p2 }, { url: l3p3 }, { url: l3p4 },
  { url: l3p5 }, { url: l3p6 },
  { url: l3p7, dx: 11.35, feet: 55.27 },
  { url: l3p8, feet: 54.4 },
];

/* ============================================================
   Quadro a quadro do boneco principal (2026-12-15, só teste):
   cada animação é uma tabela de quadros desenhados um a um,
   sem interpolação nem redesenho — só as 22 poses revisadas
   de Cauã, na ordem de contato/passagem de um ciclo de andar
   de verdade. Cada quadro carrega o seu pedaço das camadas:

     1. sombra  — camada do chão, desenhada antes do corpo:
                  elipse apertada embaixo da sola, mais larga
                  e escura no contato (dois pés no chão) e
                  mais estreita e clara na passagem (um pé no
                  ar); de lado ela estica para onde o passo
                  vai. Nunca descola dos pés nem duplica.
     2. corpo   — a pose revisada como está (armadura, capa,
                  escudo e espada já vêm na arte dele; arma/
                  armadura equipadas seguem mudando só os
                  números, como Cauã aprovou).
     3. efeito  — clarão do dano por cima, quando tem.

   A profundidade (Y-Sort) continua sendo a linha dos pés
   (feetY) de quem chama: sombra e corpo entram juntos na
   camada Characters, então ele passa atrás de copa/telhado
   e na frente deles igual a todo mundo. Proporção: escala
   uniforme, corpo de ~66 unidades de grade em toda direção
   e todo quadro — nenhum quadro estica nem encolhe.
   ============================================================ */
interface Frame {
  pose: Pose;
  /** espelha a pose de lado (avanço para a esquerda) */
  flip?: boolean;
  /** sobe o corpo neste quadro (passagem: um pé no ar), em
      px do quadro 64x64; a sombra fica no chão */
  lift?: number;
  /** meia-largura da sombra em unidades de grade */
  shadow?: number;
  /** força da sombra (contato escuro, passagem clara) */
  shadowAlpha?: number;
  /** desloca a sombra para onde o passo vai, em unidades */
  shadowDx?: number;
  /** peso do quadro no ataque (antecipação segura mais) */
  hold?: number;
}

const F = (pose: Pose | undefined, extra: Partial<Frame> = {}): Frame =>
  ({ pose: pose as Pose, ...extra });

/* parado de cada direção: frente/costas a primeira pose da
   linha; esquerda o perfil de escudo com os pés juntos;
   direita o perfil de espada baixa (antes era a pose de capa
   do recuo do ataque, sem espada nem escudo aparecendo) */
const IDLE: Record<Dir, Frame> = {
  down: F(FRENTE[0]),
  up: F(COSTAS[0]),
  left: F(LADO[1], { shadow: 12.5 }),
  right: F(LADO[4], { shadow: 12.5 }),
};

/* andar quadro a quadro amarrado na distância percorrida:
   1 quadro a cada 16px deslizados, ciclo de 8 quadros
   (2 blocos de 64px) usando TODAS as poses de andar da
   folha, contato -> passagem alternando a perna. Os quadros
   pares são sempre contato (pé plantado), então o centro de
   cada bloco — onde a fase chega com meia pose de
   deslocamento, ver App — cai num passo de verdade e sair
   do parado nunca desliza na pose parada, em nenhuma
   direção nem paridade de bloco. Na passagem o corpo sobe
   um fio e a sombra encolhe/clareia; no contato ele assenta
   e a sombra abre. Frente usa as 3 poses de passo da linha
   1 com a de pés juntos de passagem; costas gira as 6 poses
   da linha 2 (a capa balança quadro a quadro); esquerda
   usa as 4 poses viradas para a esquerda; direita alterna
   as duas passadas largas com a pose de passagem (a folha
   só tem essas três para a direita fora o ataque). */
const contato = (pose: Pose | undefined, extra: Partial<Frame> = {}): Frame =>
  F(pose, { shadow: 14, shadowAlpha: 0.34, ...extra });
const passagem = (pose: Pose | undefined, extra: Partial<Frame> = {}): Frame =>
  F(pose, { lift: 0.9, shadow: 11.5, shadowAlpha: 0.24, ...extra });

const WALK: Record<Dir, Frame[]> = {
  down: [
    contato(FRENTE[2]), passagem(FRENTE[0]),
    contato(FRENTE[3]), passagem(FRENTE[0]),
    contato(FRENTE[1]), passagem(FRENTE[0]),
    contato(FRENTE[3]), passagem(FRENTE[0]),
  ],
  up: [
    contato(COSTAS[1]), passagem(COSTAS[2]),
    contato(COSTAS[3]), passagem(COSTAS[4]),
    contato(COSTAS[1]), passagem(COSTAS[5]),
    contato(COSTAS[3]), passagem(COSTAS[6]),
  ],
  left: [
    contato(LADO[2], { shadowDx: -1.6 }), passagem(LADO[1], { shadow: 11 }),
    contato(LADO[0], { shadowDx: -1.6 }), passagem(LADO[3], { shadow: 11 }),
    contato(LADO[2], { shadowDx: -1.6 }), passagem(LADO[1], { shadow: 11 }),
    contato(LADO[0], { shadowDx: -1.6 }), passagem(LADO[3], { shadow: 11 }),
  ],
  right: [
    contato(LADO[5], { shadowDx: 1.6 }), passagem(LADO[4], { shadow: 11 }),
    contato(LADO[6], { shadowDx: 1.6 }), passagem(LADO[4], { shadow: 11 }),
    contato(LADO[5], { shadowDx: 1.6 }), passagem(LADO[4], { shadow: 11 }),
    contato(LADO[6], { shadowDx: 1.6 }), passagem(LADO[4], { shadow: 11 }),
  ],
};

/* ataque quadro a quadro com tempo de cada quadro: segura a
   antecipação, corta rápido e volta. De frente levanta a
   espada, corta com o arco azul e recolhe; de lado recua e
   avança com a espada (esquerda é o espelho exato do avanço
   para a direita) com a sombra esticando no avanço; de
   costas a capa gira no golpe, já que a linha 2 não tem
   pose de espada */
const ATTACK: Record<Dir, Frame[]> = {
  down: [
    F(FRENTE[4], { hold: 3, shadow: 13.5 }),
    F(FRENTE[5], { hold: 2, shadow: 15, shadowAlpha: 0.36 }),
    F(FRENTE[6], { hold: 2, shadow: 13.5 }),
    F(FRENTE[0], { hold: 1 }),
  ],
  up: [
    F(COSTAS[3], { hold: 3, shadow: 13.5 }),
    F(COSTAS[1], { hold: 2, shadow: 14.5, shadowAlpha: 0.36 }),
    F(COSTAS[0], { hold: 1 }),
  ],
  left: [
    F(LADO[6], { hold: 3, flip: true, shadow: 13, shadowDx: 1.2 }),
    F(LADO[7], { hold: 2, flip: true, shadow: 15.5, shadowAlpha: 0.36, shadowDx: -2 }),
    F(LADO[1], { hold: 1, shadow: 12.5 }),
  ],
  right: [
    F(LADO[6], { hold: 3, shadow: 13, shadowDx: -1.2 }),
    F(LADO[7], { hold: 2, shadow: 15.5, shadowAlpha: 0.36, shadowDx: 2 }),
    F(LADO[4], { hold: 1, shadow: 12.5 }),
  ],
};

/** quadro do ataque pelo progresso 0..1, respeitando o
    tempo (hold) de cada quadro da tabela */
function attackFrame(dir: Dir, progress: number): Frame {
  const seq = ATTACK[dir];
  const total = seq.reduce((sum, fr) => sum + (fr.hold ?? 1), 0);
  let at = Math.max(0, Math.min(0.999, progress)) * total;
  for (const fr of seq) {
    at -= fr.hold ?? 1;
    if (at < 0) return fr;
  }
  return seq[seq.length - 1] as Frame;
}

const images = new Map<string, HTMLImageElement>();
function poseImage(url: string): HTMLImageElement {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    images.set(url, img);
  }
  return img;
}

function drawPose(
  ctx: Ctx, pose: Pose, cx: number, feetY: number, scale: number,
  opts: { flip?: boolean; squashY?: number; rotate?: number; alpha?: number; flash?: boolean } = {},
) {
  const img = poseImage(pose.url);
  if (!img.complete || img.naturalWidth === 0) return;
  const w = CELL * scale;
  const h = CELL * scale * (opts.squashY ?? 1);
  /* a sola visível da pose pousa em feetY e o eixo do corpo
     (centro do canvas + dx) fica em cx, espelhado quando a
     pose de lado precisa virar para a esquerda */
  const feet = pose.feet ?? FEET_BOTTOM;
  const x = cx - (ANCHOR_X + (pose.dx ?? 0)) * scale;
  const y = feetY - feet * scale * (opts.squashY ?? 1);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  if (opts.rotate) {
    ctx.translate(cx, feetY);
    ctx.rotate(opts.rotate);
    ctx.translate(-cx, -feetY);
  }
  if (opts.flip) {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, x - cx, y, w, h);
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}

/* camada 1 (chão): a sombra do quadro, apertada embaixo da
   sola na linha dos pés — elipse de fora suave + miolo mais
   escuro embaixo das botas, na largura/força que o quadro
   pede (contato abre e escurece, passagem fecha e clareia,
   avanço de lado estica para onde ele vai) */
function drawFrameShadow(
  ctx: Ctx, fr: Frame, cx: number, feetY: number, u: number,
  extra: { dx?: number; dy?: number; shrink?: number } = {},
) {
  const half = (fr.shadow ?? 13.5) * (extra.shrink ?? 1);
  const alpha = fr.shadowAlpha ?? 0.3;
  const x = cx + ((fr.shadowDx ?? 0) + (extra.dx ?? 0)) * u;
  const y = feetY + 0.9 * u + (extra.dy ?? 0);
  ctx.fillStyle = `rgba(20,12,6,${alpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(x, y, half * u, 2.9 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(20,12,6,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, half * 0.68 * u, 1.9 * u, 0, 0, Math.PI * 2);
  ctx.fill();
}

/* camadas 1+2 de um quadro: sombra no chão e corpo por cima,
   com o corpo subindo o `lift` do quadro sem levar a sombra
   junto (é o pé no ar da passagem) */
function drawFrame(
  ctx: Ctx, fr: Frame, cx: number, feetY: number, u: number, scale: number,
  opts: {
    hideShadow?: boolean; squashY?: number; rotate?: number;
    alpha?: number; flash?: boolean;
    shadowDx?: number; shadowDy?: number; shadowShrink?: number;
  } = {},
) {
  if (!opts.hideShadow) {
    drawFrameShadow(ctx, fr, cx, feetY, u, {
      dx: opts.shadowDx, dy: opts.shadowDy, shrink: opts.shadowShrink,
    });
  }
  drawPose(ctx, fr.pose, cx, feetY - (fr.lift ?? 0) * scale, scale, {
    flip: fr.flip,
    squashY: opts.squashY,
    rotate: opts.rotate,
    alpha: opts.alpha,
    flash: opts.flash,
  });
}

export interface CavaleiroOpts {
  /** segundos, para a respiração leve do parado */
  time?: number;
  /** animação forçada (ataque/dano/morte), mesmo canal do Principal */
  anim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** 0..1 progresso do golpe genérico (jogador remoto) */
  attack?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância deslizada no bloco de
      64: 1 unidade = 1 quadro a cada 16px, ciclo de 8 quadros
      fechando a cada 2 blocos, na velocidade do deslize */
  walkPhase?: number;
}

/** Desenha o Cavaleiro revisado na mesma unidade `u` do elenco:
    o corpo de ~52,7px do quadro 64x64 vira as mesmas ~66 unidades de
    grade dos outros trajes, pés em (cx, feetY). Escala
    uniforme em todo quadro, sem esticar, pixel nítido.
    Quadro a quadro: andando usa o ciclo de 8 quadros da
    direção amarrado na distância; parado fica no quadro da
    direção respirando leve sem sair do chão; ataque usa os
    quadros de espada do ZIP com o tempo de cada um. Sombra
    em camada própria no chão, acompanhando cada quadro. */
export function drawCavaleiro(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CavaleiroOpts = {},
) {
  const scale = u * (66 / BODY_H);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  const hideShadow = opts.hideShadow;

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    drawFrame(ctx, attackFrame(dir, animProgress), cx, feetY, u, scale, { hideShadow });
    return;
  }
  if (anim === "dano") {
    /* sem pose de dano no ZIP: recuo curto para trás da direção
       que ele olha, com clarão, voltando ao eixo no fim; a
       sombra acompanha o recuo sem descolar dos pés */
    const recoil = Math.sin(Math.min(1, animProgress) * Math.PI) * 5 * u;
    const rx = dir === "left" ? recoil : dir === "right" ? -recoil : 0;
    const ry = dir === "up" ? recoil * 0.6 : dir === "down" ? -recoil * 0.6 : 0;
    drawFrame(ctx, IDLE[dir], cx + rx, feetY + ry, u, scale, {
      hideShadow,
      flash: animProgress < 0.45,
    });
    return;
  }
  if (anim === "morrendo") {
    /* sem pose de morte no ZIP: ele tomba de lado em volta dos
       pés e fica caído, apagando no fim da queda; a sombra
       encolhe junto, sem ficar uma mancha órfã no chão */
    const fall = Math.min(1, animProgress * 1.15);
    const eased = fall * fall * (3 - 2 * fall);
    drawFrame(ctx, IDLE[dir], cx, feetY, u, scale, {
      hideShadow,
      rotate: (dir === "left" ? -1 : 1) * eased * Math.PI * 0.46,
      alpha: 1 - Math.max(0, animProgress - 0.75) * 1.6,
      shadowShrink: 1 - eased * 0.45,
    });
    return;
  }
  if (anim === "vitoria") {
    /* espada levantada de frente, o quadro de abertura do ataque */
    drawFrame(ctx, F(FRENTE[4], { shadow: 13.5 }), cx, feetY, u, scale, { hideShadow });
    return;
  }
  if (anim === "sentado") {
    /* ajoelhado tomando poção: pose de frente achatada nos pés */
    drawFrame(ctx, F(FRENTE[1], { shadow: 14.5 }), cx, feetY, u, scale, {
      hideShadow, squashY: 0.88,
    });
    return;
  }

  if (moving) {
    const seq = WALK[dir];
    const step = opts.walkPhase !== undefined
      ? ((Math.floor(opts.walkPhase) % seq.length) + seq.length) % seq.length
      : Math.floor(frame * 0.72) % seq.length;
    drawFrame(ctx, seq[step] ?? seq[0] ?? IDLE[dir], cx, feetY, u, scale, { hideShadow });
  } else {
    /* parado cravado na âncora: só a respiração leve no eixo
       vertical, sem levantar a sola do chão nem mexer a sombra */
    const breath = 1 + Math.sin(time * 2.2) * 0.008;
    drawFrame(ctx, IDLE[dir], cx, feetY, u, scale, { hideShadow, squashY: breath });
  }
}
