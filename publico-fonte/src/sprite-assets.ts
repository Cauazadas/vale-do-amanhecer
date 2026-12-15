/**
 * Carregamento compartilhado de sprites para o Canvas.
 * As imagens são armazenadas em cache para evitar criar um Image
 * novo a cada quadro de animação.
 */
const spriteCache = new Map<string, HTMLImageElement>();

export function loadCanvasSprite(url: string): HTMLImageElement {
  const cached = spriteCache.get(url);
  if (cached) return cached;

  const image = new Image();
  image.src = url;
  spriteCache.set(url, image);
  return image;
}

/**
 * Desenha um quadro de uma spritesheet sem suavização.
 * x é o centro horizontal e y é a linha inferior do quadro.
 * Retorna false enquanto a imagem ainda não estiver pronta.
 */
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

  ctx.save();
  ctx.imageSmoothingEnabled = false;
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
  ctx.restore();
  return true;
}
