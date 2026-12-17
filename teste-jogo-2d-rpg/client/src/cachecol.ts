/* Guerreiro do Cachecol Vermelho (folhas que Cauã mandou
   em 2026-12-17, só versão de teste): cabelo castanho
   espetado, cachecol/capa vermelha, armadura verde-dourada
   e espada prateada na mão.

   Recortes das folhas sem redesenhar o desenho — o fundo
   branco dos JPEGs virou transparência e cada quadro foi
   alinhado pelos pés/centro do corpo numa célula regular,
   na mesma altura dos outros trajes, com a largura
   corporal normalizada entre as folhas (ver abaixo):
   - assets/atlas-cachecol-walk.png (1152x512, células
     128x128; linha 0 = cima, 1 = esquerda, 2 = baixo,
     3 = direita; coluna 0 é a pose parada da folha e as
     colunas 1-8 são o ciclo de caminhada, espada na mão)
   - assets/atlas-cachecol-idle.png (256x512, mesmas
     linhas; 2 quadros de parado por direção)
   - assets/atlas-cachecol-slash.png (1152x768, células
     192x192, mesmas linhas; 6 quadros do corte de espada
     com o arco azul da própria folha por direção — é a
     animação de ataque/habilidade na luta, na direção
     que ele olha, inclusive do jogador remoto no online)
   As outras folhas mandadas (pose de combate e os cortes
   repetidos em outro tamanho/fundo xadrez) não entraram:
   são o mesmo personagem e o mesmo corte.

   É traje OPCIONAL da lista Herói > Status: o Personagem
   Principal continua o principal/padrão e ninguém nasce
   nem migra para ele; só veste quem escolher na troca de
   traje, e a escolha fica salva. Andando, os 8 quadros do
   ciclo giram amarrados na distância percorrida, sem
   correr: o ciclo inteiro fecha a cada 2 blocos de 64
   (128px), então cada quadro dura 16px de caminhada
   (~0,20s na velocidade normal) e nenhum quadro é pulado
   — a fase é função contínua da distância, quadro a
   quadro na ordem da folha. (Correção 2026-12-17: antes
   o ciclo fechava num bloco só, cada quadro durava ~0,10s
   e Cauã viu os frames curtos/bugando.)
   Largura corporal normalizada (correção 2026-12-17,
   depois que Cauã viu ele emagrecendo ao andar mesmo sem
   o aperto da animação): a folha do parado desenha o
   corpo ~11-16% mais largo que a folha de andar na mesma
   altura (cabelo/corpo de 57-60px parado contra 50-53px
   andando), então ao começar a andar ele afinava de
   verdade nos recortes. Cada quadro de andar/parado foi
   renormalizado para a largura corporal do parado na
   mesma direção, altura de 100px, centro do corpo em
   x=64 e sola em y=112 cravados em todos os quadros
   (conferido medindo os quadros: largura a ±1px, altura
   99-101px, centro 63,5-64,5, pés sempre em 112); o corte
   de espada ganhou a mesma largura corporal (célula
   maior para o arco não cortar). Andando não há bob nem
   transform no corpo: sem sobe-e-desce, scaleX/scaleY,
   rotação/inclinação ou balanço lateral — só troca o
   quadro da folha, sempre na mesma escala.
   Cabelo travado (correção 2026-12-17, depois que Cauã
   viu "o cabelo dele tá mudando" andando): cada quadro
   da folha desenha os espinhos de um jeito (topo do
   cabelo variando de y=11 a 16 e largura mudando quadro
   a quadro), então andando o cabelo piscava/mudava de
   forma. Nos atlases walk/idle, a cabeça inteira (cabelo
   + rosto, acima do cachecol, y<62 da célula) é agora a
   MESMA imagem em todos os quadros de cada direção — a
   cabeça do quadro parado da folha idle daquela direção,
   colada na mesma posição; corpo, cachecol, espada e
   pés de cada quadro continuam os da folha, sem tocar
   (conferido: região da cabeça idêntica pixel a pixel
   entre os quadros da direção e corpo abaixo do corte
   inalterado). Parado e andando usam a mesma cabeça,
   então nem na transição o cabelo muda. O corte de
   espada (slash) ficou como estava: as poses inclinam/
   agacham e a cabeça acompanha o corpo do golpe.
   Dano recua
   com clarão, morte tomba de lado e
   vitória é o pulinho, igual ao recurso dos outros trajes
   sem folha de dano. Arma/armadura equipadas não mudam a
   imagem dele (só os números) — a espada da folha fica
   sempre na mão. A folha não traz sombra, então a sombra
   oval é a mesma dos outros trajes, colada na sola. */

import atlasWalkUrl from "./assets/atlas-cachecol-walk.png";
import atlasIdleUrl from "./assets/atlas-cachecol-idle.png";
import atlasSlashUrl from "./assets/atlas-cachecol-slash.png";
import type { Dir } from "./game";
import type { PrincipalAnim } from "./principal";

type Ctx = CanvasRenderingContext2D;

/* células normalizadas na extração: corpo de ~100px,
   sola em GROUND_Y e centro do corpo em ANCHOR_X */
const CELL = 128;
const ANCHOR_X = 64;
const GROUND_Y = 112;
const BODY_H = 100;
const WALK_FRAMES = 8;
/* poses de distância por ciclo de caminhada: 1 pose = 16px
   andados (walkPhase), então 8 poses = ciclo de 128px (2
   blocos de 64) e cada um dos 8 quadros dura 16px
   (~0,20s a 79px/s) — o dobro do tempo de antes, quando o
   ciclo fechava num bloco só e o quadro durava ~0,10s */
const WALK_POSES_PER_CYCLE = 8;
/* prévia sem walkPhase: `frame` avança 5,1/s; 0,12 ciclo
   por unidade dá o mesmo período do mapa (~1,6s/ciclo,
   ~0,20s por quadro) */
const PREVIEW_CYCLES_PER_FRAME = 0.12;
const IDLE_FRAMES = 2;
/* célula do corte: mesmo corpo de ~100px e mesma largura
   corporal do parado/andar, célula maior para caber a
   lâmina e o arco azul inteiros sem cortar */
const SLASH_CELL = 192;
const SLASH_ANCHOR_X = 96;
const SLASH_GROUND_Y = 148;
const SLASH_FRAMES = 6;
/* ordem das linhas nas folhas: cima, esquerda, baixo, direita */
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
  ctx: Ctx, sheet: "walk" | "idle" | "slash", dir: Dir, frameIdx: number,
  cx: number, feetY: number, u: number, scale: number,
  opts: PoseOpts = {},
) {
  const img = atlasImage(
    sheet === "walk" ? atlasWalkUrl
      : sheet === "slash" ? atlasSlashUrl : atlasIdleUrl,
  );
  if (!img.complete || img.naturalWidth === 0) return;
  const cell = sheet === "slash" ? SLASH_CELL : CELL;
  const anchorX = sheet === "slash" ? SLASH_ANCHOR_X : ANCHOR_X;
  const groundY = sheet === "slash" ? SLASH_GROUND_Y : GROUND_Y;
  ctx.save();
  /* suavização ligada: a arte é detalhada e desenhada
     menor que a célula; sem suavizar, a redução por
     vizinho mais próximo derruba colunas de pixel e o
     corpo parece afinar/piscar de largura ao se mover */
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.flash) ctx.filter = "brightness(1.9) saturate(0.35)";
  ctx.translate(cx + (opts.dx ?? 0) * u, feetY + (opts.dy ?? 0) * u);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.squashY) ctx.scale(1, opts.squashY);
  const srcX = frameIdx * cell;
  const srcY = DIR_ROW[dir] * cell;
  ctx.drawImage(
    img,
    srcX, srcY, cell, cell,
    -anchorX * scale, -groundY * scale,
    cell * scale, cell * scale,
  );
  ctx.restore();
}

/* sombra oval no chão, apertada embaixo da sola, igual à
   dos outros trajes (a folha não traz sombra) */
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

export interface CachecolOpts {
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
  /** fase do andar amarrada na distância deslizada
      (1 unidade = 1 pose de 16px; o ciclo dos 8 quadros
      fecha a cada 8 poses = 128px, 2 blocos de 64) */
  walkPhase?: number;
}

/** Desenha o Guerreiro do Cachecol Vermelho na mesma
    unidade `u` do elenco: corpo de ~100px da célula vira
    as mesmas ~66 unidades de grade dos outros trajes, pés
    em (cx, feetY), escala uniforme sem esticar no desenho
    (a largura já vem normalizada nos quadros do atlas).
    Andando são os 8 quadros do ciclo da folha na
    direção; parado são os 2 quadros do idle guardando a
    última direção. */
export function drawCachecol(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: CachecolOpts = {},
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
       ele olha, com o arco azul desenhado na própria folha
       e um avanço curto na direção do golpe; habilidade
       avança mais e soma um arco azulado por cima */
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
      alpha: 1 - Math.max(0, animProgress - 0.8) * 1.6,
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
       distância com walkPhase (relógio nas prévias, no
       mesmo período): o ciclo inteiro fecha a cada 128px
       (2 blocos de 64), cada quadro dura 16px andados
       (~0,20s) e a fase contínua da distância passa por
       todos os quadros na ordem, sem pular nenhum. No
       centro de cada bloco cai um contato (quadro 0 num
       bloco, quadro 4 no seguinte), alternando o pé.
       Sem bob nem transform no corpo andando: os quadros
       já vêm normalizados no atlas (mesma largura
       corporal do parado, mesma altura, centro e pés
       cravados — ver o cabeçalho), então aqui só troca o
       quadro, na mesma escala e com a sola sempre no
       mesmo lugar, para ele não parecer emagrecer ao
       andar. A sombra também fica com largura fixa, igual
       à do parado. O cabelo é a cabeça travada do atlas
       (mesma imagem em todos os quadros da direção), sem
       vento nem qualquer deformação andando. */
    const cycle = opts.walkPhase !== undefined
      ? ((opts.walkPhase / WALK_POSES_PER_CYCLE) % 1 + 1) % 1
      : ((frame * PREVIEW_CYCLES_PER_FRAME) % 1 + 1) % 1;
    const idx = Math.min(WALK_FRAMES - 1, Math.floor(cycle * WALK_FRAMES));
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3);
    drawFrame(ctx, "walk", dir, idx + 1, cx, feetY, u, scale);
  } else {
    /* parado da folha idle guardando a direção: os 2 quadros
       alternam devagar, sem levantar a sola do chão */
    if (!hideShadow) drawShadow(ctx, cx, feetY, u, 14, 0.3);
    const idx = Math.floor(time / 0.9) % IDLE_FRAMES;
    drawFrame(ctx, "idle", dir, idx, cx, feetY, u, scale);
  }
}
