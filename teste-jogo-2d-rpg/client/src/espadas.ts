/* As 18 espadas que Leo mandou em ZIP (3 por raridade), já
   limpas dos pontinhos soltos e recortadas sem cortar a lâmina.
   A arte é horizontal: no inventário/equipamento ela encaixa
   inteira na largura do slot (object-contain) e, quando cai de
   um monstro, aparece deitada no chão do mapa por alguns
   segundos antes de sumir — o item em si entra na bag na hora,
   como todos os drops do Vale. */
import espadaNovaFerroUrl from "./assets/espada-nova-ferro.png";
import espadaNovaCurvaUrl from "./assets/espada-nova-curva.png";
import espadaNovaFendidaUrl from "./assets/espada-nova-fendida.png";
import espadaNovaVigiaUrl from "./assets/espada-nova-vigia.png";
import espadaNovaSerrilhadaUrl from "./assets/espada-nova-serrilhada.png";
import espadaNovaFlorestalUrl from "./assets/espada-nova-florestal.png";
import espadaNovaMarUrl from "./assets/espada-nova-mar.png";
import espadaNovaAzuritaUrl from "./assets/espada-nova-azurita.png";
import espadaNovaGuardiaoUrl from "./assets/espada-nova-guardiao.png";
import espadaNovaSombriaUrl from "./assets/espada-nova-sombria.png";
import espadaNovaEtereaUrl from "./assets/espada-nova-eterea.png";
import espadaNovaCaosUrl from "./assets/espada-nova-caos.png";
import espadaNovaSolarUrl from "./assets/espada-nova-solar.png";
import espadaNovaImperialUrl from "./assets/espada-nova-imperial.png";
import espadaNovaLeaoUrl from "./assets/espada-nova-leao.png";
import espadaNovaCelestialUrl from "./assets/espada-nova-celestial.png";
import espadaNovaPrimordialUrl from "./assets/espada-nova-primordial.png";
import espadaNovaDeusGuerraUrl from "./assets/espada-nova-deus-guerra.png";

export const ESPADA_NOVA_ICON_URLS: Record<string, string> = {
  "espada-nova-ferro": espadaNovaFerroUrl,
  "espada-nova-curva": espadaNovaCurvaUrl,
  "espada-nova-fendida": espadaNovaFendidaUrl,
  "espada-nova-vigia": espadaNovaVigiaUrl,
  "espada-nova-serrilhada": espadaNovaSerrilhadaUrl,
  "espada-nova-florestal": espadaNovaFlorestalUrl,
  "espada-nova-mar": espadaNovaMarUrl,
  "espada-nova-azurita": espadaNovaAzuritaUrl,
  "espada-nova-guardiao": espadaNovaGuardiaoUrl,
  "espada-nova-sombria": espadaNovaSombriaUrl,
  "espada-nova-eterea": espadaNovaEtereaUrl,
  "espada-nova-caos": espadaNovaCaosUrl,
  "espada-nova-solar": espadaNovaSolarUrl,
  "espada-nova-imperial": espadaNovaImperialUrl,
  "espada-nova-leao": espadaNovaLeaoUrl,
  "espada-nova-celestial": espadaNovaCelestialUrl,
  "espada-nova-primordial": espadaNovaPrimordialUrl,
  "espada-nova-deus-guerra": espadaNovaDeusGuerraUrl,
};

export const isEspadaNovaIcon = (kind: string): boolean =>
  kind in ESPADA_NOVA_ICON_URLS;

/* Pré-carrega as artes para o drop no chão já aparecer desenhado
   no primeiro monstro que deixar uma espada cair. */
const espadaNovaImages = new Map<string, HTMLImageElement>();
if (typeof Image !== "undefined") {
  for (const [kind, url] of Object.entries(ESPADA_NOVA_ICON_URLS)) {
    const img = new Image();
    img.src = url;
    espadaNovaImages.set(kind, img);
  }
}

/** Desenha a espada horizontal centrada em (cx, cy), com a
    largura pedida e a altura proporcional da arte. */
export function drawEspadaNovaIcon(
  ctx: CanvasRenderingContext2D,
  kind: string,
  cx: number,
  cy: number,
  width: number,
): boolean {
  const img = espadaNovaImages.get(kind);
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const height = width * (img.naturalHeight / img.naturalWidth);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, cx - width / 2, cy - height / 2, width, height);
  ctx.restore();
  return true;
}
