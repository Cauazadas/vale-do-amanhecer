/* Trajes do 64x64 Hero Pack (ZIP que Cauã mandou em
   2026-12-15, só versão de teste): os 16 heróis do pack —
   Assassino, Bárbaro, Ciborgue, Elfo, Caçador, Cavaleiro de
   Aço, Monge, Mosqueteiro, Paladino, Pirata, Clérigo,
   Ceifador, Samurai, Valquíria, Viking e Mago Ancião —
   copiados como vieram para assets/hero-pack-*.png, um
   quadro transparente de 64x64 por herói, sem redesenhar
   nenhum pixel. São trajes opcionais da lista do Status: o
   Cavaleiro continua o principal/padrão e ninguém nasce nem
   migra para eles; só veste quem escolher, e a escolha fica
   salva (ver HERO_PACK_OUTFITS em game.ts).

   O ZIP traz só a pose de frente de cada herói — sem
   costas, sem lado e sem quadros de andar/ataque. Então,
   igual ao recurso já usado no Guerreiro de Preto: para a
   esquerda a pose espelha (a arma aponta para onde ele
   anda), andando o corpo balança no ritmo da fase do bloco
   de 64 com a sombra encolhendo na passagem, atacando ele
   avança na direção do golpe com o arco do corte, dano
   recua com clarão, morte tomba de lado e vitória é o
   pulinho de frente. Só anda, sem correr; arma/armadura
   equipadas não mudam a imagem (só os números). */

import assassinoUrl from "./assets/hero-pack-assassino.png";
import barbaroUrl from "./assets/hero-pack-barbaro.png";
import ciborgueUrl from "./assets/hero-pack-ciborgue.png";
import elfoUrl from "./assets/hero-pack-elfo.png";
import cacadorUrl from "./assets/hero-pack-cacador.png";
import cavaleiroAcoUrl from "./assets/hero-pack-cavaleiro-aco.png";
import mongeUrl from "./assets/hero-pack-monge.png";
import mosqueteiroUrl from "./assets/hero-pack-mosqueteiro.png";
import paladinoUrl from "./assets/hero-pack-paladino.png";
import pirataUrl from "./assets/hero-pack-pirata.png";
import clerigoUrl from "./assets/hero-pack-clerigo.png";
import ceifadorUrl from "./assets/hero-pack-ceifador.png";
import samuraiUrl from "./assets/hero-pack-samurai.png";
import valquiriaUrl from "./assets/hero-pack-valquiria.png";
import vikingUrl from "./assets/hero-pack-viking.png";
import magoAnciaoUrl from "./assets/hero-pack-mago-anciao.png";
import type { Dir, HeroPackStyle } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

const CELL = 64;
const ANCHOR_X = 32;
/* sola dos pés na última linha do quadro (bbox bottom = 64
   em todos os 16, medido nas sprites do ZIP) */
const FEET_BOTTOM = 64;

/* altura visível de cada herói no quadro (topo do desenho à
   sola, medido no bbox da sprite): normaliza os 16 para as
   mesmas ~66 unidades de grade do elenco, sem esticar —
   quem tem chapéu/penacho alto não fica gigante e quem é
   mais baixo no quadro não fica anão */
const SPRITES: Record<HeroPackStyle, { url: string; bodyH: number }> = {
  "hero-assassino": { url: assassinoUrl, bodyH: 58 },
  "hero-barbaro": { url: barbaroUrl, bodyH: 56 },
  "hero-ciborgue": { url: ciborgueUrl, bodyH: 58 },
  "hero-elfo": { url: elfoUrl, bodyH: 58 },
  "hero-cacador": { url: cacadorUrl, bodyH: 57 },
  "hero-cavaleiro-aco": { url: cavaleiroAcoUrl, bodyH: 59 },
  "hero-monge": { url: mongeUrl, bodyH: 56 },
  "hero-mosqueteiro": { url: mosqueteiroUrl, bodyH: 60 },
  "hero-paladino": { url: paladinoUrl, bodyH: 58 },
  "hero-pirata": { url: pirataUrl, bodyH: 61 },
  "hero-clerigo": { url: clerigoUrl, bodyH: 55 },
  "hero-ceifador": { url: ceifadorUrl, bodyH: 60 },
  "hero-samurai": { url: samuraiUrl, bodyH: 61 },
  "hero-valquiria": { url: valquiriaUrl, bodyH: 63 },
  "hero-viking": { url: vikingUrl, bodyH: 61 },
  "hero-mago-anciao": { url: magoAnciaoUrl, bodyH: 63 },
};

const DIR_VEC: Record<Dir, [number, number]> = {
  down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0],
};

const images = new Map<string, HTMLImageElement>();
function spriteImage(url: string): HTMLImageElement {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    images.set(url, img);
  }
  return img;
}

interface Pose {
  /** deslocamento em unidades de grade (u) */
  dx?: number;
  dy?: number;
  /** inclinação em radianos, girando nos pés */
  tilt?: number;
  /** achatamento vertical (respiração/sentado) */
  squashY?: number;
  alpha?: number;
  /** clarão do dano */
  flash?: boolean;
}

function drawSprite(
  ctx: Ctx, style: HeroPackStyle, cx: number, feetY: number, u: number,
  scale: number, flip: boolean, pose: Pose = {},
) {
  const img = spriteImage(SPRITES[style].url);
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (pose.alpha !== undefined) ctx.globalAlpha *= pose.alpha;
  if (pose.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  ctx.translate(cx + (pose.dx ?? 0) * u, feetY + (pose.dy ?? 0) * u);
  if (pose.tilt) ctx.rotate(pose.tilt);
  if (flip) ctx.scale(-1, 1);
  if (pose.squashY) ctx.scale(1, pose.squashY);
  ctx.drawImage(
    img,
    -ANCHOR_X * scale, -FEET_BOTTOM * scale,
    CELL * scale, CELL * scale,
  );
  ctx.restore();
}

/* sombra oval no chão, apertada embaixo da sola: abre e
   escurece no contato, fecha e clareia quando o corpo sobe
   na passagem do passo, igual à camada do chão do
   Cavaleiro principal */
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

export interface HeroPackOpts {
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
      de 64 (1 unidade = 1 pose, ciclo de 4 por bloco) */
  walkPhase?: number;
}

/** Desenha um traje do Hero Pack na mesma unidade `u` do
    elenco: o herói vira as mesmas ~66 unidades de grade dos
    outros trajes, pés em (cx, feetY), escala uniforme sem
    esticar e pixel nítido. A pose é a de frente do ZIP
    (espelhada para a esquerda); andar/ataque/dano/morte são
    o movimento do corpo inteiro, sem quadro inventado. */
export function drawHeroPack(
  ctx: Ctx, style: HeroPackStyle, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: HeroPackOpts = {},
) {
  const scale = u * (66 / SPRITES[style].bodyH);
  const time = opts.time ?? 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));
  const flip = dir === "left";
  const hideShadow = opts.hideShadow;

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* avança na direção que olha e volta, com o arco do
       corte na frente do corpo; habilidade avança mais e o
       arco sai maior e azulado, igual ao Guerreiro de Preto */
    const skill = anim === "habilidade";
    const swing = Math.sin(animProgress * Math.PI);
    const [vx, vy] = DIR_VEC[dir];
    const lunge = swing * (skill ? 13 : 9);
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 13.5 + swing * 1.5, 0.3 + swing * 0.05, vx * lunge * 0.55);
    drawSprite(ctx, style, cx, feetY, u, scale, flip, {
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
    /* recuo curto para trás da direção que ele olha, com
       clarão, voltando ao eixo no fim; a sombra acompanha */
    const recoil = Math.sin(Math.min(1, animProgress) * Math.PI) * 5;
    const [vx, vy] = DIR_VEC[dir];
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 13.5, 0.3, -vx * recoil * 0.7);
    drawSprite(ctx, style, cx, feetY, u, scale, flip, {
      dx: -vx * recoil,
      dy: -vy * recoil * 0.6,
      tilt: (vx !== 0 ? -vx : dir === "down" ? -1 : 1) * Math.sin(animProgress * Math.PI) * 0.05,
      flash: animProgress < 0.45,
    });
    return;
  }
  if (anim === "morrendo") {
    /* sem pose de morte no ZIP: tomba de lado em volta dos
       pés e fica caído, apagando no fim; a sombra encolhe
       junto, sem mancha órfã no chão */
    const fall = Math.min(1, animProgress * 1.15);
    const eased = fall * fall * (3 - 2 * fall);
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 13.5 * (1 - eased * 0.45), 0.3);
    drawSprite(ctx, style, cx, feetY, u, scale, flip, {
      tilt: (dir === "left" ? -1 : 1) * eased * Math.PI * 0.46,
      alpha: 1 - Math.max(0, animProgress - 0.75) * 1.6,
    });
    return;
  }
  if (anim === "vitoria") {
    const lift = Math.abs(Math.sin(progress * Math.PI * 2)) * 7;
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 13.5 - lift * 0.35, 0.3 - lift * 0.012);
    drawSprite(ctx, style, cx, feetY, u, scale, false, { dy: -lift });
    return;
  }
  if (anim === "sentado") {
    /* sem quadro sentado no pack: pose de frente abaixada */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14.5, 0.32);
    drawSprite(ctx, style, cx, feetY, u, scale, false, { squashY: 0.88 });
    return;
  }

  if (moving) {
    /* andar sem quadros próprios no ZIP: a onda sobe/desce e
       balança alternando o lado a cada pose da fase (4 poses
       por bloco de 64 com walkPhase; relógio nas prévias),
       zerando na troca de pose — passo contínuo na
       velocidade única de andar, sem correr, e a sombra
       fecha/clareia quando o corpo sobe */
    const phase = opts.walkPhase !== undefined
      ? opts.walkPhase
      : frame * 0.72;
    const frac = phase - Math.floor(phase);
    const wave = Math.sin(Math.PI * frac);
    const side = Math.floor(phase) % 2 === 0 ? 1 : -1;
    const [vx] = DIR_VEC[dir];
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14 - wave * 2.5, 0.34 - wave * 0.1);
    drawSprite(ctx, style, cx, feetY, u, scale, flip, {
      dx: vx !== 0 ? 0 : side * wave * 0.9,
      dy: -wave * 2.3,
      tilt: vx !== 0
        ? vx * wave * 0.035
        : side * wave * 0.028,
    });
  } else {
    /* parado cravado na âncora: só a respiração leve, sem
       levantar a sola do chão nem mexer a sombra */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 13.5, 0.3);
    const breath = 1 + Math.sin(time * 2.2) * 0.008;
    drawSprite(ctx, style, cx, feetY, u, scale, flip, { squashY: breath });
  }
}
