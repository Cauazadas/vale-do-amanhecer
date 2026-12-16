/* NPCs da vila recortados da folha que Cauã mandou (fundo preto e
   etiquetas de texto removidos, sem redesenhar): Lina de cabelo
   vermelho em rabo de cavalo e avental verde, Tom de barba com
   óculos de aviador na testa, Mika de cabelo rosa com flor branca
   e o Ancião Teobaldo de barba/cabelo brancos, manto roxo e cajado
   com orbe azul. Cada um tem os quadros da fileira dele no atlas
   transparente (assets/atlas-npcs.png, 1024x928): parado nas quatro
   direções, andando frente/direita/trás/esquerda (3 quadros cada)
   e o retrato emoldurado da esquerda (sem a plaquinha com o nome)
   para os diálogos. Desenho com drawImage pixelado, sem suavizar. */

import atlasNpcsUrl from "./assets/atlas-npcs.png";
import atlasNpcMocaUrl from "./assets/atlas-npc-moca.png";
/* Sprites revisadas do ZIP de Cauã (2026-12-15, só teste):
   uma pose de frente por NPC, convertidas para quadros
   64x64 com a sola em y≈61,3, sem distorcer, nos NPCs
   correspondentes —
   Lume na moça do Vilarejo, mago encapuzado no Ancião,
   mercador na Lina da loja, ferreiro no Tobé, pesquisador
   no Sábio Lino e guarda no Pai. Tom e Mika seguem na
   folha antiga. Como a pose é só de frente, andando ele
   balança nos pés e espelha para a esquerda, sem inventar
   costas que o ZIP não trouxe. */
import npcLumeUrl from "./assets/revisado-npc_01_lume.png";
import npcMagoUrl from "./assets/revisado-npc_02_mago_encapuzado.png";
import npcMercadorUrl from "./assets/revisado-npc_03_mercador.png";
import npcFerreiroUrl from "./assets/revisado-npc_04_ferreiro.png";
import npcPesquisadorUrl from "./assets/revisado-npc_05_pesquisador.png";
import npcGuardaUrl from "./assets/revisado-npc_06_guarda.png";
import { walkCycleIndex, type Dir } from "./game";

type Ctx = CanvasRenderingContext2D;

export type NpcArtId = "lina" | "tom" | "mika" | "anciao" | "moca" | "pai" | "tobe" | "lino";

/* Moça do Vilarejo da Paz: folha própria que Cauã mandou
   (cabelo castanho, vestido marrom e avental branco, com
   bandeja), recortada como está sem redesenhar — fundo
   cinza-azulado removido em workspace/npc-moca/recortar.py,
   atlas transparente próprio (assets/atlas-npc-moca.png,
   545x145) com parado nas quatro direções (frente, costas,
   esquerda e direita da folha) e o retrato de frente para o
   diálogo. A folha não tem quadros de andar: andando, ela
   usa o quadro parado da direção com um balancinho nos pés. */
const MOCA_FRAMES: Record<string, [number, number, number, number]> = {
  moca_retrato: [0, 0, 125, 145],
  moca_parado_down: [127, 0, 125, 145],
  moca_parado_up: [254, 0, 125, 145],
  moca_parado_left: [381, 0, 80, 145],
  moca_parado_right: [463, 0, 80, 145],
};
let mocaAtlas: HTMLImageElement | null = null;
function mocaAtlasImage(): HTMLImageElement {
  if (!mocaAtlas) {
    mocaAtlas = new Image();
    mocaAtlas.src = atlasNpcMocaUrl;
  }
  return mocaAtlas;
}

/** [x, y, w, h] de cada recorte no atlas */
const FRAMES: Record<string, [number, number, number, number]> = {
  lina_retrato: [0, 0, 173, 189],
  lina_parado_down: [175, 0, 57, 119],
  lina_parado_right: [234, 0, 64, 114],
  lina_parado_up: [300, 0, 57, 116],
  lina_parado_left: [359, 0, 64, 115],
  lina_andando_down_0: [425, 0, 58, 119],
  lina_andando_down_1: [485, 0, 58, 119],
  lina_andando_down_2: [545, 0, 57, 120],
  lina_andando_right_0: [604, 0, 65, 112],
  lina_andando_right_1: [671, 0, 67, 107],
  lina_andando_right_2: [740, 0, 65, 108],
  lina_andando_up_0: [807, 0, 58, 116],
  lina_andando_up_1: [867, 0, 56, 115],
  lina_andando_up_2: [925, 0, 55, 115],
  lina_andando_left_0: [0, 191, 65, 111],
  lina_andando_left_1: [67, 191, 67, 112],
  lina_andando_left_2: [136, 191, 66, 110],
  tom_retrato: [204, 191, 174, 181],
  tom_parado_down: [380, 191, 68, 113],
  tom_parado_right: [450, 191, 60, 111],
  tom_parado_up: [512, 191, 64, 113],
  tom_parado_left: [578, 191, 58, 111],
  tom_andando_down_0: [638, 191, 63, 113],
  tom_andando_down_1: [703, 191, 64, 112],
  tom_andando_down_2: [769, 191, 62, 111],
  tom_andando_right_0: [833, 191, 61, 111],
  tom_andando_right_1: [896, 191, 60, 110],
  tom_andando_right_2: [958, 191, 62, 111],
  tom_andando_up_0: [0, 374, 64, 112],
  tom_andando_up_1: [66, 374, 63, 112],
  tom_andando_up_2: [131, 374, 64, 112],
  tom_andando_left_0: [197, 374, 62, 113],
  tom_andando_left_1: [261, 374, 61, 111],
  tom_andando_left_2: [324, 374, 60, 111],
  mika_retrato: [386, 374, 174, 171],
  mika_parado_down: [562, 374, 72, 112],
  mika_parado_right: [636, 374, 68, 111],
  mika_parado_up: [706, 374, 66, 112],
  mika_parado_left: [774, 374, 63, 113],
  mika_andando_down_0: [839, 374, 68, 111],
  mika_andando_down_1: [909, 374, 69, 112],
  mika_andando_down_2: [0, 547, 68, 112],
  mika_andando_right_0: [70, 547, 69, 109],
  mika_andando_right_1: [141, 547, 69, 106],
  mika_andando_right_2: [212, 547, 66, 106],
  mika_andando_up_0: [280, 547, 69, 112],
  mika_andando_up_1: [351, 547, 68, 110],
  mika_andando_up_2: [421, 547, 68, 112],
  mika_andando_left_0: [491, 547, 70, 110],
  mika_andando_left_1: [563, 547, 72, 111],
  mika_andando_left_2: [637, 547, 72, 109],
  anciao_retrato: [711, 547, 174, 159],
  anciao_parado_down: [887, 547, 78, 108],
  anciao_parado_right: [0, 708, 78, 107],
  anciao_parado_up: [80, 708, 69, 107],
  anciao_parado_left: [151, 708, 72, 107],
  anciao_andando_down_0: [225, 708, 73, 108],
  anciao_andando_down_1: [300, 708, 73, 108],
  anciao_andando_down_2: [375, 708, 68, 108],
  anciao_andando_right_0: [445, 708, 62, 107],
  anciao_andando_right_1: [509, 708, 68, 106],
  anciao_andando_right_2: [579, 708, 67, 107],
  anciao_andando_up_0: [648, 708, 65, 109],
  anciao_andando_up_1: [715, 708, 64, 109],
  anciao_andando_up_2: [781, 708, 64, 111],
  anciao_andando_left_0: [847, 708, 70, 108],
  anciao_andando_left_1: [919, 708, 66, 109],
  anciao_andando_left_2: [0, 821, 71, 107],
};

/** altura de referência de cada NPC na folha (quadro parado de
    frente): todos desenham na mesma grade dos personagens atuais */
const REF_HEIGHT: Record<NpcArtId, number> = {
  lina: 119,
  tom: 113,
  mika: 112,
  anciao: 108,
  moca: 145,
  /* pai/tobe/lino desenham pela sprite revisada; a referência
     aqui é só para o tipo fechar */
  pai: 50.93,
  tobe: 50.4,
  lino: 47.2,
};

/* NPCs com sprite revisada do ZIP: url e altura do corpo no
   quadro 64x64 (cabelo até a sola), para todos desenharem
   nas mesmas ~66 unidades de grade do elenco */
const REVISADO_NPC: Partial<Record<NpcArtId, { url: string; refH: number }>> = {
  moca: { url: npcLumeUrl, refH: 51.2 },
  anciao: { url: npcMagoUrl, refH: 49.6 },
  lina: { url: npcMercadorUrl, refH: 47.73 },
  tobe: { url: npcFerreiroUrl, refH: 50.4 },
  lino: { url: npcPesquisadorUrl, refH: 47.2 },
  pai: { url: npcGuardaUrl, refH: 50.93 },
};
const revisadoImages = new Map<string, HTMLImageElement>();
function revisadoImage(url: string): HTMLImageElement {
  let img = revisadoImages.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    revisadoImages.set(url, img);
  }
  return img;
}

let atlas: HTMLImageElement | null = null;
function atlasImage(): HTMLImageElement {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasNpcsUrl;
  }
  return atlas;
}

function frameOf(name: string): [number, number, number, number] | null {
  return FRAMES[name] ?? null;
}

/** Desenha o NPC com os pés em (cx, feetY), na mesma unidade `u`
    dos outros personagens (grade de ~66): parado usa o quadro
    parado da direção com respiração leve; andando gira os 3
    quadros de andar da direção. Sombra oval nos pés. */
export function drawNpc(
  ctx: Ctx, id: NpcArtId, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, time = 0,
  walkPhase?: number,
) {
  const revisado = REVISADO_NPC[id];
  if (revisado) {
    const scale = (u * 66) / revisado.refH;
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = revisadoImage(revisado.url);
    if (!img.complete || img.naturalWidth === 0) return;
    const dw = 64 * scale;
    const squash = moving ? 1 : 1 + Math.sin(time * 2.4) * 0.008;
    const dh = 64 * scale * squash;
    const lift = moving
      ? Math.abs(Math.sin((walkPhase ?? frame) * Math.PI)) * 1.7 * u : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (dir === "left") {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -dw / 2, feetY - lift - 61.33 * scale * squash, dw, dh);
    } else {
      ctx.drawImage(img, cx - dw / 2, feetY - lift - 61.33 * scale * squash, dw, dh);
    }
    ctx.restore();
    return;
  }
  const scale = (u * 66) / REF_HEIGHT[id];
  ctx.fillStyle = "rgba(20,12,6,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  const name = id === "moca"
    ? `moca_parado_${dir}`
    : moving
      ? `${id}_andando_${dir}_${walkPhase !== undefined
        ? walkCycleIndex(walkPhase, 3) : Math.floor(frame) % 3}`
      : `${id}_parado_${dir}`;
  const f = (id === "moca" ? MOCA_FRAMES[name] : frameOf(name))
    ?? (id === "moca" ? MOCA_FRAMES.moca_parado_down : frameOf(`${id}_parado_down`));
  if (!f) return;
  const img = id === "moca" ? mocaAtlasImage() : atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const [x, y, w, h] = f;
  const dw = w * scale;
  const dh = h * scale;
  /* moça andando: balancinho nos pés, já que a folha dela só
     tem o quadro parado de cada direção */
  const lift = moving
    ? (id === "moca"
      ? Math.abs(Math.sin((walkPhase ?? frame) * Math.PI)) * 1.6 * u : 0)
    : Math.sin(time * 2.4) * 0.45 * u;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h, cx - dw / 2, feetY - lift - dh, dw, dh);
  ctx.restore();
}

/** Retrato emoldurado recortado da folha, centrado em (cx, cy)
    ocupando `size` de altura (diálogos e loja da Lina). */
export function drawNpcPortrait(
  ctx: Ctx, id: NpcArtId, cx: number, cy: number, size: number,
) {
  const revisado = REVISADO_NPC[id];
  if (revisado) {
    const img = revisadoImage(revisado.url);
    if (!img.complete || img.naturalWidth === 0) return;
    const scale = size / revisado.refH;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      cx - (64 * scale) / 2,
      cy + size / 2 - 61.33 * scale,
      64 * scale, 64 * scale,
    );
    ctx.restore();
    return;
  }
  const f = id === "moca" ? MOCA_FRAMES.moca_retrato : frameOf(`${id}_retrato`);
  if (!f) return;
  const img = id === "moca" ? mocaAtlasImage() : atlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  const [x, y, w, h] = f;
  const scale = size / h;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h, cx - (w * scale) / 2, cy - size / 2, w * scale, size);
  ctx.restore();
}
