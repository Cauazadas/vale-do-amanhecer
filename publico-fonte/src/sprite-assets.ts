/**
 * Utilitários para carregar sprites PNG no Canvas.
 * Mantém compatibilidade com o desenho atual: o jogo só desenha
 * o sprite quando a imagem já terminou de carregar; caso contrário,
 * o chamador pode continuar usando o desenho atual como fallback.
 */
export function loadCanvasSprite(url: string): HTMLImageElement {
  const cache = loadCanvasSprite.cache;
  const existing = cache.get(url);
  if (existing) return existing;

  const image = new Image();
  image.src = url;
  cache.set(url, image);
  return image;
}

loadCanvasSprite.cache = new Map<string, HTMLImageElement>();

export function drawCanvasSpriteFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  frameX: number,
  frameY: number,
  frameWidth: number,
  frameHeight: number,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  if (!image.complete || image.naturalWidth === 0) return false;

  ctx.drawImage(
    image,
    frameX * frameWidth,
    frameY * frameHeight,
    frameWidth,
    frameHeight,
    x - width / 2,
    y - height,
    width,
    height,
  );
  return true;
}
