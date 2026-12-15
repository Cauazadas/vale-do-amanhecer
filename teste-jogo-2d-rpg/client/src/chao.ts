/* Chão de pedra: os 9 tiles recortados da grade 3x3 que Cauã
   mandou (pedrinhas bege com moldura de tijolinhos), com as linhas
   brancas da grade removidas — mesmo processo dos outros recortes.
   Nada aqui redesenha o chão por código: cada tile é drawImage de
   um recorte do atlas (assets/atlas-chao-pedra.png, 384x384, tiles
   de 128), pixelado, sem suavizar.

   Autotile 3x3: o centro repete no meio da área de pedra, as
   bordas fecham as laterais e os cantos fecham os cantos, para a
   moldura de tijolinhos contornar ruas e praça sem repetir no meio
   e sem linha branca entre os tiles. */

import atlasChaoPedraUrl from "./assets/atlas-chao-pedra.png";
import chaoVerdeTileUrl from "./assets/chao-verde-tile.png";
import gramaMamacoTileUrl from "./assets/grama-mamaco-tile.png";
import aguaTileUrl from "./assets/agua-tile.png";
import aguaTile2Url from "./assets/agua-tile-2.png";
import terraPazTileUrl from "./assets/terra-paz-tile.png";
import gramaPazTileUrl from "./assets/grama-paz-tile.png";

type Ctx = CanvasRenderingContext2D;

const TILE_SRC = 128;

/** posição [coluna, linha] de cada tile no atlas 3x3 */
const STONE_TILES = {
  cantoSuperiorEsquerdo: [0, 0],
  bordaSuperior: [1, 0],
  cantoSuperiorDireito: [2, 0],
  bordaEsquerda: [0, 1],
  centro: [1, 1],
  bordaDireita: [2, 1],
  cantoInferiorEsquerdo: [0, 2],
  bordaInferior: [1, 2],
  cantoInferiorDireito: [2, 2],
} as const;

type StoneTile = keyof typeof STONE_TILES;

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasChaoPedraUrl;
  }
  return atlas;
}

export interface StoneNeighbors {
  /** há pedra no tile vizinho de cima/baixo/esquerda/direita */
  north: boolean;
  south: boolean;
  west: boolean;
  east: boolean;
}

/** Escolhe o tile do autotile pela vizinhança: canto quando faltam
    dois lados vizinhos, borda quando falta um, centro no meio. */
function pickStoneTile(n: StoneNeighbors): StoneTile {
  if (!n.north && !n.west) return "cantoSuperiorEsquerdo";
  if (!n.north && !n.east) return "cantoSuperiorDireito";
  if (!n.south && !n.west) return "cantoInferiorEsquerdo";
  if (!n.south && !n.east) return "cantoInferiorDireito";
  if (!n.north) return "bordaSuperior";
  if (!n.south) return "bordaInferior";
  if (!n.west) return "bordaEsquerda";
  if (!n.east) return "bordaDireita";
  return "centro";
}

/** Desenha um tile do chão de pedra recortado em (x, y) com `size`
    de lado, escolhendo centro/borda/canto pela vizinhança. Um fio
    de sobreposição evita costura entre tiles vizinhos. */
export function drawStoneGroundTile(
  ctx: Ctx, x: number, y: number, size: number, neighbors: StoneNeighbors,
) {
  const img = atlasImage();
  if (!img.complete || img.naturalWidth === 0) {
    /* atlas ainda carregando: bege das pedrinhas, sem cinza */
    ctx.fillStyle = "#c9b18c";
    ctx.fillRect(x, y, size, size);
    return;
  }
  const [col, row] = STONE_TILES[pickStoneTile(neighbors)];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img,
    col * TILE_SRC, row * TILE_SRC, TILE_SRC, TILE_SRC,
    x, y, size + 0.6, size + 0.6,
  );
  ctx.restore();
}

/* Chão verde de folhas da textura que Cauã mandou
   (chao-verde-tile.png, 256x256, tile sem costura preparado a
   partir da imagem), usado em toda a parte verde do jogo: grama
   da vila/praça e chão da Floresta Verde. Repete em período de
   4 tiles do mapa (160 de lado), escala em que as folhas ficam
   legíveis sem ficar gigantes nem miúdas, sem costura visível.
   Na floresta, matinhos e florzinhas continuam balançando com o
   vento por cima; na vila é só a textura, sem voltar vegetação. */


let chaoVerdeTile: HTMLImageElement | null = null;
function chaoVerdeTileImage(): HTMLImageElement {
  if (!chaoVerdeTile) {
    chaoVerdeTile = new Image();
    chaoVerdeTile.src = chaoVerdeTileUrl;
  }
  return chaoVerdeTile;
}

/** Desenha um tile do chão de folhas em (x, y): a textura se
    repete a cada 4 tiles do mapa (i, j), sem costura visível. */
export function drawGrassTile(
  ctx: Ctx, x: number, y: number, size: number, i: number, j: number,
) {
  const img = chaoVerdeTileImage();
  if (!img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "#667807"; // verde-oliva das folhas, enquanto carrega
    ctx.fillRect(x, y, size, size);
    return;
  }
  const period = 4;
  const crop = 256 / period;
  const sx = ((i % period) + period) % period * crop;
  const sy = ((j % period) + period) % period * crop;
  ctx.save();
  /* textura pintada de folhas: suaviza para não serrilhar */
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, sx, sy, crop, crop, x, y, size + 0.6, size + 0.6);
  ctx.restore();
}


/* Grama verde viva das Regiões do Mamaco: trecho recortado da
   própria imagem do cenário que Cauã mandou (grama-mamaco-tile.png,
   256x256, fechado sem costura), repetindo em período de 5 tiles
   do mapa (200 de lado): o detalhe do mato do chão fica menor e
   proporcional ao personagem, como Cauã pediu no print. Só essa região usa
   esse chão; vila e Floresta Verde mantêm o chão de folhas. */

let gramaMamacoTile: HTMLImageElement | null = null;
function gramaMamacoTileImage(): HTMLImageElement {
  if (!gramaMamacoTile) {
    gramaMamacoTile = new Image();
    gramaMamacoTile.src = gramaMamacoTileUrl;
  }
  return gramaMamacoTile;
}

/** Desenha um tile da grama viva do Mamaco em (x, y). */
export function drawMamacoGrassTile(
  ctx: Ctx, x: number, y: number, size: number, i: number, j: number,
) {
  const img = gramaMamacoTileImage();
  if (!img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "#69c91f"; // grama verde viva, enquanto carrega
    ctx.fillRect(x, y, size, size);
    return;
  }
  const period = 5;
  const crop = 256 / period;
  const sx = ((i % period) + period) % period * crop;
  const sy = ((j % period) + period) % period * crop;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, crop, crop, x, y, size + 0.6, size + 0.6);
  ctx.restore();
}

/* Terra do caminho do Vilarejo da Paz: textura marrom com
   pintinhas da imagem que Cauã mandou (terra-paz-tile.png,
   166x166 = a amostrinha de 83 ampliada só por inteiro, bordas
   fundidas para fechar sem costura), repetindo menor, em
   período de 2 tiles do mapa (80 de lado, perto do tamanho
   original da amostra) e com pixel nítido, sem suavizar — nada
   de esticar a textura nem embaçar as pintinhas (correção de
   Cauã). Caminho contínuo, sem quadriculado alternado e sem
   emenda visível entre um tile e outro. Só o caminho de terra
   do vilarejo usa; a Floresta Verde mantém a terra dela. */

let terraPazTile: HTMLImageElement | null = null;
function terraPazTileImage(): HTMLImageElement {
  if (!terraPazTile) {
    terraPazTile = new Image();
    terraPazTile.src = terraPazTileUrl;
  }
  return terraPazTile;
}

/** Desenha um tile da terra do Vilarejo da Paz em (x, y): a
    textura se repete a cada 2 tiles do mapa (i, j), contínua
    pelo caminho em T inteiro, com pixel nítido. */
export function drawVilarejoDirtTile(
  ctx: Ctx, x: number, y: number, size: number, i: number, j: number,
) {
  const img = terraPazTileImage();
  if (!img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "#604404"; // marrom da textura, enquanto carrega
    ctx.fillRect(x, y, size, size);
    return;
  }
  const period = 2;
  const crop = 166 / period;
  const sx = ((i % period) + period) % period * crop;
  const sy = ((j % period) + period) % period * crop;
  ctx.save();
  /* pixel nítido: sem suavizar, para a terra não embaçar */
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, crop, crop, x, y, size + 0.6, size + 0.6);
  ctx.restore();
}

/* Grama do Vilarejo da Paz: textura verde da imagem que Cauã
   mandou (grama-paz-tile.png, 166x166 = a amostrinha de 83
   ampliada só por inteiro, bordas fundidas para fechar sem
   costura), no mesmo nível de resolução nítida da terra do
   caminho: repete no mesmo período de 2 tiles do mapa (80 de
   lado) e com pixel nítido, sem suavizar nem embaçar. O efeito
   de grama mexendo é uma ondulação suave de luz passando pelo
   campo (brilho leve andando na diagonal, com a sombrinha da
   onda logo atrás), sem deslocar nem borrar a textura; com
   "reduzir animações" a grama fica parada. Só o Vilarejo da
   Paz usa; vila e Floresta Verde mantêm o chão de folhas. */

let gramaPazTile: HTMLImageElement | null = null;
function gramaPazTileImage(): HTMLImageElement {
  if (!gramaPazTile) {
    gramaPazTile = new Image();
    gramaPazTile.src = gramaPazTileUrl;
  }
  return gramaPazTile;
}

/** Desenha um tile da grama do Vilarejo da Paz em (x, y): a
    textura se repete a cada 2 tiles do mapa (i, j), contínua
    pelo campo inteiro, com pixel nítido e a ondulação de luz
    do vento por cima (`t` em segundos; `calm` = reduzir
    animações, sem onda). */
export function drawVilarejoGrassTile(
  ctx: Ctx, x: number, y: number, size: number, i: number, j: number,
  t: number, calm: boolean,
) {
  const img = gramaPazTileImage();
  if (!img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "#649828"; // verde da textura, enquanto carrega
    ctx.fillRect(x, y, size, size);
    return;
  }
  const period = 2;
  const crop = 166 / period;
  const sx = ((i % period) + period) % period * crop;
  const sy = ((j % period) + period) % period * crop;
  ctx.save();
  /* pixel nítido: sem suavizar, igual à terra do caminho */
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, crop, crop, x, y, size + 0.6, size + 0.6);
  ctx.restore();
  if (!calm) {
    /* onda de vento: fase pela posição no mundo, para o brilho
       andar pelo campo sem quadriculado entre os tiles */
    const wave = Math.sin(t * 1.55 - ((x + size / 2) + (y + size / 2)) * 0.009);
    if (wave > 0.02) {
      ctx.fillStyle = `rgba(196,255,140,${(wave * wave * 0.1).toFixed(3)})`;
      ctx.fillRect(x, y, size + 0.6, size + 0.6);
    } else if (wave < -0.02) {
      ctx.fillStyle = `rgba(18,74,18,${(-wave * 0.045).toFixed(3)})`;
      ctx.fillRect(x, y, size + 0.6, size + 0.6);
    }
  }
}

/** Tufinho de grama no estilo da foto (folhinhas verde-escuras em
    pixel), inclinando com o vento: `sway` desloca as pontas. */
export function drawWindTuft(ctx: Ctx, x: number, y: number, sway: number, scale = 1) {
  const dark = "#1e7a3c";
  const mid = "#2e9e4f";
  ctx.fillStyle = dark;
  /* três folhinhas: esquerda, meio e direita, pontas no vento */
  ctx.fillRect(x - 5 * scale + sway * 0.55, y - 9 * scale, 2.6 * scale, 9 * scale);
  ctx.fillRect(x - 1.3 * scale + sway, y - 12 * scale, 2.6 * scale, 12 * scale);
  ctx.fillRect(x + 2.6 * scale + sway * 0.75, y - 8 * scale, 2.6 * scale, 8 * scale);
  ctx.fillStyle = mid;
  ctx.fillRect(x - 3.4 * scale + sway * 0.4, y - 6 * scale, 2 * scale, 6 * scale);
  ctx.fillRect(x + 1.2 * scale + sway * 0.85, y - 7 * scale, 2 * scale, 7 * scale);
}

/** Florzinha branca de centro amarelo no estilo da foto, com o
    cabinho inclinando e a flor balançando com o vento. */
export function drawWindFlower(ctx: Ctx, x: number, y: number, sway: number, scale = 1) {
  ctx.fillStyle = "#1e7a3c";
  ctx.fillRect(x - 1 * scale + sway * 0.35, y - 8 * scale, 2 * scale, 8 * scale);
  const fx = x + sway;
  const fy = y - 11 * scale;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(fx - 1.8 * scale, fy - 5.4 * scale, 3.6 * scale, 3.6 * scale);
  ctx.fillRect(fx - 1.8 * scale, fy + 1.8 * scale, 3.6 * scale, 3.6 * scale);
  ctx.fillRect(fx - 5.4 * scale, fy - 1.8 * scale, 3.6 * scale, 3.6 * scale);
  ctx.fillRect(fx + 1.8 * scale, fy - 1.8 * scale, 3.6 * scale, 3.6 * scale);
  ctx.fillStyle = "#ffd23e";
  ctx.fillRect(fx - 1.8 * scale, fy - 1.8 * scale, 3.6 * scale, 3.6 * scale);
}

/* Água azul-esverdeada com brilhos da folha que Cauã mandou
   (cachoeiras e tiles de água): dois tons recortados da folha,
   sem as bordas brancas, em tiles sem costura (agua-tile.png
   claro e agua-tile-2.png escuro, 288x152/156). Usada em todas
   as partes de água: rio da vila sob a ponte de pedra, lago da
   Floresta Verde e lago de cristal da caverna. A textura desliza
   devagar na correnteza e os dois tons se alternam em cruzamento
   suave; com "reduzir animações" a água fica parada. */

let aguaTile: HTMLImageElement | null = null;
let aguaTile2: HTMLImageElement | null = null;
function aguaImages(): { claro: HTMLImageElement; escuro: HTMLImageElement } {
  if (!aguaTile) {
    aguaTile = new Image();
    aguaTile.src = aguaTileUrl;
  }
  if (!aguaTile2) {
    aguaTile2 = new Image();
    aguaTile2.src = aguaTile2Url;
  }
  return { claro: aguaTile, escuro: aguaTile2 };
}

const AGUA_W = 192;
const AGUA_H = 102;

/** Preenche o retângulo (x, y, w, h) com a água recortada
    repetindo sem costura. `flowX`/`flowY` dão o sentido da
    correnteza (rio desce: flowY = 1). Quem chama já recortou
    (clip) a forma da água, se ela não for retangular. */
function fillWater(
  ctx: Ctx, x: number, y: number, w: number, h: number,
  t: number, calm: boolean, flowX: number, flowY: number,
) {
  const { claro, escuro } = aguaImages();
  ctx.fillStyle = "#4d8a9c"; // azul-esverdeado da folha, enquanto carrega
  ctx.fillRect(x, y, w, h);
  const layer = (img: HTMLImageElement, alpha: number, ox: number, oy: number) => {
    if (!img.complete || img.naturalWidth === 0 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    const startX = x - AGUA_W + ((ox % AGUA_W) + AGUA_W) % AGUA_W;
    const startY = y - AGUA_H + ((oy % AGUA_H) + AGUA_H) % AGUA_H;
    for (let tx = startX; tx < x + w; tx += AGUA_W) {
      for (let ty = startY; ty < y + h; ty += AGUA_H) {
        ctx.drawImage(img, tx, ty, AGUA_W + 0.6, AGUA_H + 0.6);
      }
    }
    ctx.restore();
  };
  if (calm) {
    /* reduzir animações: água parada, tom claro com um véu do escuro */
    layer(claro, 1, 0, 0);
    layer(escuro, 0.35, AGUA_W / 2, AGUA_H / 2);
    return;
  }
  /* correnteza: a textura desliza devagar no sentido do fluxo e
     os dois tons se alternam, para os brilhos mexerem */
  const drift = t * 11;
  const mix = 0.5 + 0.5 * Math.sin(t * 0.55);
  layer(claro, 1, flowX * drift, flowY * drift);
  layer(escuro, 0.18 + 0.42 * mix, flowX * drift * 0.6 + AGUA_W / 2, flowY * drift * 0.6 + AGUA_H / 2);
}

/** Rio: água recortada no retângulo, descendo na correnteza. */
export function drawWaterRect(
  ctx: Ctx, x: number, y: number, w: number, h: number,
  t: number, calm: boolean,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  fillWater(ctx, x, y, w, h, t, calm, 0, 1);
  ctx.restore();
}

/** Lago: água recortada dentro da elipse, deslizando de leve. */
export function drawWaterEllipse(
  ctx: Ctx, cx: number, cy: number, rx: number, ry: number,
  t: number, calm: boolean,
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  fillWater(ctx, cx - rx, cy - ry, rx * 2, ry * 2, t, calm, 0.35, 0.55);
  ctx.restore();
}
