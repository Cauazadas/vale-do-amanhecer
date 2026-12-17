/* Os 18 cajados/orbes que Leo mandou em ZIP (3 por raridade).
   Diferente das espadas, a arte veio com uma placa retangular
   em degradê atrás do cajado: ela foi removida sem redesenho
   (flood limitado por borda, ver limpar-cajados.py na pasta do
   jogo) e a arte recortada sem cortar ponta, asa nem chama.
   A arte é horizontal: no inventário/equipamento ela encaixa
   inteira na largura do slot (object-contain) e, quando cai de
   um monstro, aparece deitada no chão do mapa por alguns
   segundos antes de sumir — o item em si entra na bag na hora,
   como todos os drops do Vale. */
import cajadoNovoCristalAzulUrl from "./assets/cajado-novo-cristal-azul.png";
import cajadoNovoOrbeLunarUrl from "./assets/cajado-novo-orbe-lunar.png";
import cajadoNovoOrbeMadeiraUrl from "./assets/cajado-novo-orbe-madeira.png";
import cajadoNovoCristalFolhaUrl from "./assets/cajado-novo-cristal-folha.png";
import cajadoNovoOrbeNaturezaUrl from "./assets/cajado-novo-orbe-natureza.png";
import cajadoNovoOrbeVinhaUrl from "./assets/cajado-novo-orbe-vinha.png";
import cajadoNovoCajadoMarinhoUrl from "./assets/cajado-novo-cajado-marinho.png";
import cajadoNovoCajadoSafiraUrl from "./assets/cajado-novo-cajado-safira.png";
import cajadoNovoOrbeArcanoUrl from "./assets/cajado-novo-orbe-arcano.png";
import cajadoNovoCajadoAbissalUrl from "./assets/cajado-novo-cajado-abissal.png";
import cajadoNovoCajadoPortalUrl from "./assets/cajado-novo-cajado-portal.png";
import cajadoNovoOrbeCranioUrl from "./assets/cajado-novo-orbe-cranio.png";
import cajadoNovoCajadoAngelicalUrl from "./assets/cajado-novo-cajado-angelical.png";
import cajadoNovoCajadoLeaoUrl from "./assets/cajado-novo-cajado-leao.png";
import cajadoNovoOrbeSolarUrl from "./assets/cajado-novo-orbe-solar.png";
import cajadoNovoCajadoCelestialUrl from "./assets/cajado-novo-cajado-celestial.png";
import cajadoNovoCajadoFenixUrl from "./assets/cajado-novo-cajado-fenix.png";
import cajadoNovoOrbeCosmicoUrl from "./assets/cajado-novo-orbe-cosmico.png";

export const CAJADO_NOVO_ICON_URLS: Record<string, string> = {
  "cajado-novo-cristal-azul": cajadoNovoCristalAzulUrl,
  "cajado-novo-orbe-lunar": cajadoNovoOrbeLunarUrl,
  "cajado-novo-orbe-madeira": cajadoNovoOrbeMadeiraUrl,
  "cajado-novo-cristal-folha": cajadoNovoCristalFolhaUrl,
  "cajado-novo-orbe-natureza": cajadoNovoOrbeNaturezaUrl,
  "cajado-novo-orbe-vinha": cajadoNovoOrbeVinhaUrl,
  "cajado-novo-cajado-marinho": cajadoNovoCajadoMarinhoUrl,
  "cajado-novo-cajado-safira": cajadoNovoCajadoSafiraUrl,
  "cajado-novo-orbe-arcano": cajadoNovoOrbeArcanoUrl,
  "cajado-novo-cajado-abissal": cajadoNovoCajadoAbissalUrl,
  "cajado-novo-cajado-portal": cajadoNovoCajadoPortalUrl,
  "cajado-novo-orbe-cranio": cajadoNovoOrbeCranioUrl,
  "cajado-novo-cajado-angelical": cajadoNovoCajadoAngelicalUrl,
  "cajado-novo-cajado-leao": cajadoNovoCajadoLeaoUrl,
  "cajado-novo-orbe-solar": cajadoNovoOrbeSolarUrl,
  "cajado-novo-cajado-celestial": cajadoNovoCajadoCelestialUrl,
  "cajado-novo-cajado-fenix": cajadoNovoCajadoFenixUrl,
  "cajado-novo-orbe-cosmico": cajadoNovoOrbeCosmicoUrl,
};

export const isCajadoNovoIcon = (kind: string): boolean =>
  kind in CAJADO_NOVO_ICON_URLS;

/* Pré-carrega as artes para o drop no chão já aparecer desenhado
   no primeiro monstro que deixar um cajado cair. */
const cajadoNovoImages = new Map<string, HTMLImageElement>();
if (typeof Image !== "undefined") {
  for (const [kind, url] of Object.entries(CAJADO_NOVO_ICON_URLS)) {
    const img = new Image();
    img.src = url;
    cajadoNovoImages.set(kind, img);
  }
}

/** Desenha o cajado horizontal centrado em (cx, cy), com a
    largura pedida e a altura proporcional da arte. */
export function drawCajadoNovoIcon(
  ctx: CanvasRenderingContext2D,
  kind: string,
  cx: number,
  cy: number,
  width: number,
): boolean {
  const img = cajadoNovoImages.get(kind);
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const height = width * (img.naturalHeight / img.naturalWidth);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, cx - width / 2, cy - height / 2, width, height);
  ctx.restore();
  return true;
}
