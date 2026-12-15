/* ============================================================
   Layers (camadas) da renderização do mapa — TESTE reversível
   (pedido de Cauã, 2026-12-14; só na versão teste, sem publicar).

   O cenário é desenhado nesta ordem, igual à estrutura pedida:

     1. Background  — céu, sol, montanhas e paisagem distante
                      (só aparece onde o chão não cobre: bordas
                      do mapa/tela maior que a área; dentro de
                      caverna/masmorra/taverna/calabouço vira o
                      fundo escuro de pedra)
     2. Ground      — grama, terra, caminhos, pisos, água, ponte
                      e marcadores de chão (destino do toque)
     3. Environment — casas, pedras, cercas, portais, placas,
                      construções e objetos do cenário
     4. Characters  — herói, Cauã jr, NPCs, monstros, galinhas
                      e jogadores online
     5. Foreground  — copas de árvore, plaquinhas das casas e
                      objetos altos que podem ficar na frente
                      do personagem
     6. Effects     — explosões de golpe, números de dano e a
                      vinheta escura das áreas fechadas

   Y-Sort: Environment, Characters e Foreground NÃO são desenhados
   em blocos separados. Eles entram numa fila só e são ordenados
   pela linha da base (depthY = onde a coisa "pisa" no chão):
   quem está mais embaixo na tela desenha por último (na frente),
   quem está mais em cima desenha antes (atrás). É isso que faz o
   personagem passar atrás da copa da árvore e do telhado da casa
   quando sobe, e na frente deles quando desce — sem mudar sprite,
   colisão nem movimentação (continua só nas 4 direções).

   Empate de depthY: vale a ordem em que entrou na fila (seq),
   exatamente como a fila única antiga fazia — nada muda de lugar
   por causa da reorganização.

   Sombras de contato continuam desenhadas junto do sprite dono
   (casa, árvore, personagem): separar a sombra da sprite faria
   ela descolar embaixo de telhado/copa. A camada Effects cuida
   dos efeitos soltos (golpe, dano, vinheta).

   Reversível: apagar este arquivo e voltar o trecho de desenho
   do mapa em App.tsx para a fila única antiga (backup em
   ~/workspace/backups/vale-layers-teste-2026-12-14/). Nenhum
   sprite, arquivo ou funcionalidade foi apagado nesta mudança.
   ============================================================ */

export type RenderLayer =
  | "background"
  | "ground"
  | "environment"
  | "characters"
  | "foreground"
  | "effects";

/** Ordem oficial das camadas, da mais distante para a mais perto. */
export const RENDER_LAYERS: readonly RenderLayer[] = [
  "background",
  "ground",
  "environment",
  "characters",
  "foreground",
  "effects",
];

/** Camadas que participam do Y-Sort (profundidade pela base). */
export const Y_SORTED_LAYERS: readonly RenderLayer[] = [
  "environment",
  "characters",
  "foreground",
];

type QueuedDraw = {
  layer: RenderLayer;
  /** Linha da base no mundo (pés/base do objeto). Só importa nas
      camadas do Y-Sort; nas outras fica 0 e vale a ordem de entrada. */
  depthY: number;
  seq: number;
  draw: () => void;
};

/**
 * Fila de desenho de um quadro do mapa. Cada parte do cenário
 * entra na sua camada; `flush()` desenha Background e Ground na
 * ordem, depois Environment+Characters+Foreground ordenados por
 * depthY (Y-Sort), e por fim Effects por cima de tudo.
 */
export class LayerQueue {
  private items: QueuedDraw[] = [];
  private seq = 0;

  add(layer: RenderLayer, depthY: number, draw: () => void): void {
    this.items.push({ layer, depthY, seq: this.seq++, draw });
  }

  background(draw: () => void): void {
    this.add("background", 0, draw);
  }

  ground(draw: () => void): void {
    this.add("ground", 0, draw);
  }

  environment(depthY: number, draw: () => void): void {
    this.add("environment", depthY, draw);
  }

  characters(depthY: number, draw: () => void): void {
    this.add("characters", depthY, draw);
  }

  foreground(depthY: number, draw: () => void): void {
    this.add("foreground", depthY, draw);
  }

  effects(draw: () => void): void {
    this.add("effects", 0, draw);
  }

  flush(): void {
    const fixed = (layer: RenderLayer) =>
      this.items.filter((item) => item.layer === layer);
    for (const item of fixed("background")) item.draw();
    for (const item of fixed("ground")) item.draw();
    const ySorted = this.items
      .filter((item) => Y_SORTED_LAYERS.includes(item.layer))
      .sort((a, b) => a.depthY - b.depthY || a.seq - b.seq);
    for (const item of ySorted) item.draw();
    for (const item of fixed("effects")) item.draw();
    this.items = [];
    this.seq = 0;
  }
}

export type BackgroundOptions = {
  /** Área fechada (caverna, masmorra, taverna, calabouço): fundo
      escuro de pedra em vez de céu. */
  indoor: boolean;
  camX: number;
  camY: number;
  /** Tamanho da tela em pixels CSS (sem dpr). */
  viewW: number;
  viewH: number;
  dpr: number;
  /** Relógio do desenho em segundos (brilho do sol). */
  t: number;
  calm: boolean;
};

/**
 * Camada Background: céu com sol e montanhas distantes em
 * parallax leve (mexem bem menos que a câmera), desenhada em
 * coordenadas de tela por baixo de tudo. O Ground cobre o mapa
 * inteiro, então ela só aparece nas bordas — quando a tela é
 * maior que a área ou a câmera encosta no limite do mapa —
 * em vez do vazio/transparente de antes. Nenhum sprite novo:
 * só formas simples de paisagem distante.
 */
export function drawBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  opts: BackgroundOptions,
): void {
  const { indoor, camX, camY, viewW, viewH, dpr, t, calm } = opts;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (indoor) {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, "#171423");
    g.addColorStop(0.55, "#100d1a");
    g.addColorStop(1, "#090713");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    /* fiadas de pedra bem apagadas, só para não ser um preto liso */
    ctx.strokeStyle = "rgba(120,110,160,0.07)";
    ctx.lineWidth = 1;
    const rowH = 46;
    const offY = -((camY * 0.12) % rowH);
    for (let y = offY; y < viewH; y += rowH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(viewW, y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  /* céu: amanhecer do Vale, claro no horizonte */
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, "#7ec3e8");
  sky.addColorStop(0.45, "#bfe3f2");
  sky.addColorStop(0.78, "#f6e3b4");
  sky.addColorStop(1, "#f2d492");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  /* sol com brilho, parallax quase parado no canto superior */
  const sunX = viewW * 0.82 - (camX * 0.03) % 60;
  const sunY = viewH * 0.14 - (camY * 0.02) % 40;
  const glow = calm ? 0.85 : 0.8 + Math.sin(t * 1.4) * 0.08;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  sunGlow.addColorStop(0, `rgba(255,244,190,${glow})`);
  sunGlow.addColorStop(0.35, "rgba(255,226,140,0.45)");
  sunGlow.addColorStop(1, "rgba(255,226,140,0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe27a";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
  ctx.fill();

  /* duas fileiras de montanhas distantes, parallax lento: a de
     trás mais clara (neblina), a da frente mais escura */
  const ridge = (
    baseY: number,
    peakH: number,
    parallax: number,
    color: string,
    seed: number,
  ) => {
    const spacing = 190;
    const off = -(((camX * parallax + seed) % spacing) + spacing) % spacing;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-spacing, viewH);
    for (let x = off - spacing; x < viewW + spacing; x += spacing) {
      const peak = baseY - peakH * (0.72 + 0.28 * Math.sin((x + seed) * 0.011));
      ctx.lineTo(x + spacing * 0.5, peak);
      ctx.lineTo(x + spacing, baseY);
    }
    ctx.lineTo(viewW + spacing, viewH);
    ctx.closePath();
    ctx.fill();
  };
  ridge(viewH * 0.72, viewH * 0.34, 0.06, "rgba(110,150,180,0.55)", 37);
  ridge(viewH * 0.86, viewH * 0.3, 0.11, "rgba(74,116,102,0.65)", 131);

  /* faixa de mata distante no rodapé do fundo */
  ctx.fillStyle = "rgba(52,94,62,0.8)";
  ctx.fillRect(0, viewH * 0.9, viewW, viewH * 0.1);
  ctx.restore();
}
