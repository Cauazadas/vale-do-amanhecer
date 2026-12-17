// Vale do Amanhecer — dados do mundo e desenho pixel art em canvas.
// Personagens/cenário desenhados por código; os objetos góticos da
// caverna e a natureza da praça/vila/floresta são recortes reais das
// folhas de sprites que Cauã mandou (atlas transparentes em assets/).
import atlasCavernaUrl from "./assets/atlas-caverna.png";
import atlasPracaUrl from "./assets/atlas-praca.png";
import atlasGalinhaUrl from "./assets/atlas-galinha.png";
import portalCristalUrl from "./assets/portal-cristal.png";
import portalRegiaoUrl from "./assets/portal-regiao.png";
import pontePedraUrl from "./assets/ponte-pedra.png";
import casaVermelhaUrl from "./assets/casa-vermelha.png";
import casaTavernaUrl from "./assets/casa-taverna.png";
import casaForjaUrl from "./assets/casa-forja.png";
import casaTopdownUrl from "./assets/casa-topdown.png";
import portaTavernaUrl from "./assets/porta-taverna.png";
import atlasMonstrosMamacoUrl from "./assets/atlas-monstros-mamaco.png";
import atlasCenarioMamacoUrl from "./assets/atlas-cenario-mamaco.png";
import masmorraMamacoUrl from "./assets/masmorra-mamaco.jpg";
import portalVermelhoUrl from "./assets/portal-vermelho.png";
import atlasGolemPedraUrl from "./assets/atlas-golem-pedra.png";
import atlasLoboCristalinoUrl from "./assets/atlas-lobo-cristalino.png";
import atlasMorcegoCavernaUrl from "./assets/atlas-morcego-caverna.png";
import atlasAranhaPedrasUrl from "./assets/atlas-aranha-pedras.png";
import atlasLodoCristalinoUrl from "./assets/atlas-lodo-cristalino.png";
import espadaGeloUrl from "./assets/espada-gelo.png";
import cercaPazUrl from "./assets/cerca-paz.png";
import casaPazUrl from "./assets/casa-paz.png";
import escadaCalaboucoUrl from "./assets/escada-calabouco.png";
import escadaCalaboucoSubidaUrl from "./assets/escada-calabouco-subida.png";
import atlasSlimePazUrl from "./assets/atlas-slime-paz.png";
import chaoCalaboucoUrl from "./assets/chao-calabouco.png";
import atlasGuardiaoUrl from "./assets/atlas-guardiao.png";
import paredesCalaboucoUrl from "./assets/paredes-calabouco.png";
import atlasNaturezaPazUrl from "./assets/atlas-natureza-paz.png";
import arvoreTopdownPazUrl from "./assets/arvore-topdown-paz.png";
import atlasLoboCinzaUrl from "./assets/atlas-lobo-cinza.png";
/* Sprites escolhidos dos ZIPs que Cauã mandou (items.zip /
   tiles.zip, 83x83, como estão, sem redesenhar) para a
   expansão da trilha: árvore verde e de outono, arbusto de
   frutinhas, fogueira, banco, girassóis, barraca, barril,
   pedra com musgo, trigo e poço. */
import oesteArvoreVerdeUrl from "./assets/oeste-arvore-verde.png";
import oesteArvoreOutonoUrl from "./assets/oeste-arvore-outono.png";
import oesteArbustoUrl from "./assets/oeste-arbusto-frutas.png";
import oesteFogueiraUrl from "./assets/oeste-fogueira.png";
import oesteBancoUrl from "./assets/oeste-banco.png";
import oesteGirassoisUrl from "./assets/oeste-girassois.png";
import oesteBarracaUrl from "./assets/oeste-barraca.png";
import oesteBarrilUrl from "./assets/oeste-barril.png";
import oestePedraMusgoUrl from "./assets/oeste-pedra-musgo.png";
import oesteTrigoUrl from "./assets/oeste-trigo.png";
import oestePocoUrl from "./assets/oeste-poco.png";
/* Objetos compostos (primeiro teste: uma árvore na Região Oeste,
   ver compound.ts). A árvore antiga continua em OESTE_TREES. */
import { OESTE_OLD_TREE_POS, compoundCollides, isCompoundTreeTestEnabled, placedCompoundObject } from "./compound";
/* Editor completo da trilha (Oeste/Aldeia/Campos): edições
   salvas neste aparelho — ver trail-editor.ts. Desenho, colisão,
   interação e minimapa leem a posição editada daqui. */
import {
addedTrailObjects, editedTrailPos, isTrailArea, trailDirtWithPaint,
type TrailAddedObject, type TrailAreaId, type TrailCatalogKind,
} from "./trail-editor";
/* Fantasma da Trilha: mob original em layers (fantasma-oeste.ts),
   criado para testar o sistema de layers na Região Oeste sem
   usar arte de outro jogo. */
import { drawFantasmaOeste } from "./fantasma-oeste";
/* Vampiros do Oeste: folhas originais do ZIP de Cauã
   (vampiro-oeste.ts), os três do pack nas quatro direções. */
import { drawVampiroOeste } from "./vampiro-oeste";
/* Monstros revisados do ZIP de Cauã (2026-12-15, só teste):
   uma pose por monstro, convertidas para quadros 64x64
   (arte encaixada sem distorcer, sola em y≈56,7) nos
   monstros correspondentes — slime,
   lobo, goblin e esqueleto trocam de arte onde já existiam
   (inclusive as variantes do Mamaco; o Slime Azul é o mesmo
   slime com a cor virada para azul) e assassino/orc, que
   não existiam, entram como monstros novos nos Campos
   Dourados. Morcego, aranha, javali, golems, Guardião,
   Fantasma e os mobs especiais da masmorra seguem como
   estavam. */
import monstroSlimeUrl from "./assets/revisado-monstro_01_slime.png";
import monstroLoboUrl from "./assets/revisado-monstro_02_lobo.png";
import monstroAssassinoUrl from "./assets/revisado-monstro_03_assassino.png";
import monstroGoblinUrl from "./assets/revisado-monstro_04_goblin.png";
import monstroEsqueletoUrl from "./assets/revisado-monstro_05_esqueleto.png";
import monstroOrcUrl from "./assets/revisado-monstro_06_orc.png";

export type AreaId = "vila" | "oeste" | "aldeia" | "campos" | "vilarejo" | "calabouco" | "floresta-paz" | "floresta" | "caverna" | "taverna" | "mamaco" | "masmorra" | "masmorra2" | "masmorra3";

/** As três seções da Masmorra do Mamaco usam o mesmo cenário,
    colisões, câmera, minimapa e escala de personagens. */
export const isMasmorra = (areaId: AreaId) =>
  areaId === "masmorra" || areaId === "masmorra2" || areaId === "masmorra3";

/** Portal de cima da masmorra: o círculo mágico no canto
    superior direito do cenário (coordenadas da imagem ~1045,132,
    convertidas para o mapa). Pisável, sem barreira: na primeira
    seção ele é azul e leva à segunda; na segunda, é o círculo
    mágico VERMELHO da imagem de Cauã e leva à terceira; na
    terceira, está selado (é a última seção). */
export const MASMORRA_PORTAL_AZUL = { x: 1109, y: 383 };

/** Chegada segura de qualquer seção da masmorra: perto do portão
    de baixo, em chão aberto do pátio das tochas, com caminho livre
    para andar. Nenhuma transição nasce no platô do portal de cima
    (cercado por rochas e água, onde Cauã ficava preso sem conseguir
    descer) nem dentro de colisão. */
export const MASMORRA_CHEGADA = { x: 796, y: 761 };
/* Só duas vocações no Vale (decisão de Leo): Mago e Guerreiro.
   Personagem antigo de outra vocação vira Guerreiro/Mago ao
   carregar o save (ver normalizeSave no App). */
export type Vocation = "guerreiro" | "mago";
export type Gender = "masculino" | "feminino";
/* O Vale do Amanhecer usa somente quatro direções a pé:
   cima, baixo, esquerda e direita — sem diagonal. */
export type Dir = "down" | "up" | "left" | "right";

/* Fase do andar amarrada na distância realmente percorrida:
   1 unidade = 1 pose de um ciclo de 4 poses (contato ->
   passagem -> outro contato -> passagem), ou seja, o ciclo
   inteiro fecha a cada 64px andados no mapa. Quem desenha
   recebe a fase acumulada dos pixels que a entidade de fato
   deslizou (nunca de um relógio solto) e converte para o
   quadro da folha dele com walkCycleIndex, tenha a folha 3,
   4, 5, 7, 8 ou 13 quadros: todos fecham o ciclo na mesma
   distância, então o pé não patina nem arrasta em nenhum
   traje, direção ou velocidade. Sem fase (prévia/batalha),
   cada traje segue no ritmo de relógio de sempre. */
export const WALK_CYCLE_POSES = 4;
export function walkCycleIndex(walkPhase: number, frameCount: number): number {
  if (frameCount <= 0) return 0;
  const cycle = ((walkPhase / WALK_CYCLE_POSES) % 1 + 1) % 1;
  return Math.min(frameCount - 1, Math.floor(cycle * frameCount));
}

/** Trajes do 64x64 Hero Pack que Cauã mandou em 2026-12-15
    (só teste): 16 heróis, uma pose de frente 64x64 cada, sem
    quadros de andar/ataque no ZIP — ver hero-pack.ts. São
    trajes opcionais da lista do Status: o Cavaleiro continua
    o principal/padrão e ninguém nasce nem migra para eles. */
export type HeroPackStyle =
  | "hero-assassino" | "hero-barbaro" | "hero-ciborgue" | "hero-elfo"
  | "hero-cacador" | "hero-cavaleiro-aco" | "hero-monge" | "hero-mosqueteiro"
  | "hero-paladino" | "hero-pirata" | "hero-clerigo" | "hero-ceifador"
  | "hero-samurai" | "hero-valquiria" | "hero-viking" | "hero-mago-anciao";

export interface Appearance {
  gender: Gender;
  hair: string;
  outfit: string;
  vocation: Vocation;
  /** traje do herói de Cauã: "principal" (o boneco de capa azul
      e espadinha azul, o principal agora — arma e armadura
      equipadas não mudam a imagem dele), "base" (personagem
      pelado, só de cueca/calcinha, no sexo escolhido na
      criação), "criador" (exclusivo, só com o código do
      criador), "sombrio", "prateado", "coelho" e "dourado"
      (recortes das folhas), "ninja" (laranja, corre) ou
      "casaco" (branco) */
  style?: "padrao" | "principal" | "base" | "ninja" | "casaco" | "dourado" | "coelho" | "prateado" | "criador" | "sombrio" | "cavaleiro" | "capa-vermelha" | "preto" | "capa-azul" | "cavaleiro-preto" | "leon" | "abobora" | "musculoso" | "gato" | "principal-lpc" | "cachecol-vermelho" | HeroPackStyle;
}

/** Traje Ninja Laranja: cabelo loiro espetado, bandana azul-marinho com
    pontas voando, conjunto laranja com ombros azul-marinhos e gola
    branca, calça laranja, faixa na perna, bolsinha atrás e sandálias
    azul-marinhas. Ao se mover ele corre inclinado para a frente, como
    na folha de sprites que Cauã mandou. */
export const NINJA_LOOK = {
  gender: "masculino" as Gender,
  hair: "#f2c230",
  outfit: "#ef7d1a",
  style: "ninja" as const,
};

/** Casaco Branco: cabelo espetado branco/prateado, casaco longo branco
    com debruns marrom-dourados, calça cinza e botas marrons. */
export const COAT_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e9edf6",
  outfit: "#f7f3e8",
  style: "casaco" as const,
};

/** Guerreiro Dourado: cabelo dourado comprido e roupa laranja/azul,
    desenhado só com os recortes reais da folha de sprites que Cauã
    mandou (client/src/golden.ts, atlas com fundo preto removido) —
    parado, andar, dash com aura, soco, chute, rajada, raio e bola
    de energia são os quadros da folha, sem redesenho. */
export const GOLDEN_LOOK = {
  gender: "masculino" as Gender,
  hair: "#f7c948",
  outfit: "#ef7d1a",
  style: "dourado" as const,
};

/** Coelho Sombrio: capuz e manto escuros, máscara de coelho branca
    com marcas vermelhas e cabelo vermelho comprido, desenhado só com
    os recortes reais da folha top-down que Cauã mandou
    (client/src/coelho.ts, atlas com fundo xadrez removido) — andar
    nas quatro direções, retratos da máscara e forma com asas de
    fogo são os quadros da folha, sem redesenho. */
export const COELHO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#b52a22",
  outfit: "#3a2a2e",
  style: "coelho" as const,
};

/** Casaco Prateado: cabelo prateado espetado e casaco branco longo
    com debruns, desenhado só com os recortes reais da folha de
    sprites que Cauã mandou (client/src/prateado.ts, atlas com fundo
    preto e etiquetas removidos) — andar nas quatro direções,
    correndo, ataque de espada, habilidade com aura azul, dano,
    morrendo e vitória são os quadros da folha, sem redesenho. */
export const PRATEADO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e9edf6",
  outfit: "#f7f3e8",
  style: "prateado" as const,
};

/** Traje do Criador: cabelo loiro espetado, bandana e manto
    branco comprido com chamas vermelhas na barra, desenhado só
    com os recortes reais da folha de sprites que Cauã mandou
    (client/src/criador.ts, atlas com fundo branco e etiquetas
    removidos) — andar nas quatro direções, correndo, ataque,
    habilidade com esfera azul e vórtice, ferido e morte são os
    quadros da folha, sem redesenho. Exclusivo do criador do
    jogo: só aparece na troca de trajes de quem desbloqueou pelo
    prompt escondido (5 toques no nome no topo do menu Herói);
    sem desbloqueio, nenhum sinal dele aparece nos menus. */
export const CRIADOR_LOOK = {
  gender: "masculino" as Gender,
  hair: "#f2c230",
  outfit: "#f7f3e8",
  style: "criador" as const,
};

/** Manto Sombrio: cabelo branco espetado, roupa e manto pretos
    e olhos vendados, desenhado só com os recortes reais da folha
    de sprites que Cauã mandou (client/src/sombrio.ts, atlas com
    fundo branco e etiquetas removidos) — andar nas quatro
    direções, ataque roxo em cada direção, levando dano, morte e
    chamas roxas são os quadros da folha, sem redesenho. Traje
    comum da lista do Status: ninguém é vestido à força nele. */
export const SOMBRIO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e9edf6",
  outfit: "#241f33",
  style: "sombrio" as const,
};

/** Personagem Principal (pedido de Cauã na fase teste): cabelo
    castanho, armadura prateada, capa azul e espadinha azul,
    desenhado só com os recortes reais da folha que ele mandou
    (client/src/principal.ts) — movimento e ataque nas quatro
    direções, dano e morte são os quadros da folha, sem
    redesenho. Quem escolhe feminino na criação usa a folha
    feminina dele (rabo de cavalo, mesma capa e espadinha, com
    os quadrados errados da folha corrigidos por espelhamento);
    masculino mantém a folha de sempre. Ele é o boneco
    principal agora: personagem existente migra para ele uma
    única vez e personagem novo já nasce com ele. A espadinha
    azul fica sempre na mão no
    ataque, qualquer que seja a arma equipada (a arma de
    verdade continua valendo no dano), e armadura/elmo/escudo/
    botas equipados não alteram a imagem dele. */
export const PRINCIPAL_LOOK = {
  gender: "masculino" as Gender,
  hair: "#6b3a1a",
  outfit: "#2456c8",
  style: "principal" as const,
};

/** Personagem Principal no sexo escolhido: feminino desenha a
    folha feminina, masculino a de sempre (ver principal.ts). */
export const principalLook = (gender: Gender) => ({
  ...PRINCIPAL_LOOK,
  gender,
});

/** Cavaleiro das sprites revisadas do ZIP de Cauã (ver
    client/src/cavaleiro.ts) — parado e andando nas 4
    direções retas, ataque de frente e de lado. Ele é o
    personagem principal/padrão: personagem novo nasce com
    ele e save antigo migrou para ele. Na troca de traje do
    Status fica disponível também o Guerreiro da Capa Azul
    (folha que Cauã mandou), opcional; os outros trajes
    seguem fora da lista (o Traje do Criador escondido, só
    para quem desbloqueou). Arma/armadura equipadas não
    mudam a imagem dele. */
export const CAVALEIRO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#c0392b",
  outfit: "#b03a2e",
  style: "cavaleiro" as const,
};

/** Cavaleiro da Capa Vermelha: Knight do pacote Top-Down
    Heroes que Cauã mandou em 2026-12-15 no lugar da folha
    dele, sem as linhas de correr (ver
    client/src/capa-vermelha.ts) — andar e parado nas 4
    direções retas, ataque de espada, dano e morte, mesma
    altura do Principal. Só anda, na velocidade única de
    andar; liberado na lista do Status para o teste e
    arma/armadura equipadas não mudam a imagem dele. */
export const CAPA_VERMELHA_LOOK = {
  gender: "masculino" as Gender,
  hair: "#7a3b14",
  outfit: "#a4133c",
  style: "capa-vermelha" as const,
};

/** Guerreiro de Preto: personagem de roupa preta, cabelo
    espetado, escudo e espada que Cauã gerou no PixelLab e
    mandou em ZIP (ver client/src/preto.ts) — o pacote veio
    só com o parado nas 8 direções, então entram as 4 retas
    e o andar balança no ritmo do bloco, sem diagonal e sem
    correr, mesma altura do Principal. Liberado na lista do
    Status para o teste; arma/armadura equipadas não mudam
    a imagem dele. */
export const PRETO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#1c1c22",
  outfit: "#23232b",
  style: "preto" as const,
};

/** Guerreiro da Capa Azul: cabelo castanho, armadura
    prateada, capa azul-marinho, espada e escudo do leão,
    recortado da folha 3x3 que Cauã mandou em 2026-12-15
    (ver client/src/capa-azul.ts) — frente/costas/esquerda/
    direita, passo de frente, ataque de frente e de lado,
    dano e morte são as poses da folha, sem redesenho.
    Traje opcional da lista do Status: o Cavaleiro continua
    o principal/padrão e ninguém nasce nem migra para a
    Capa Azul; só veste quem escolher na troca de traje, e
    a escolha fica salva. Só anda, sem correr; arma/
    armadura equipadas não mudam a imagem dele. */
export const CAPA_AZUL_LOOK = {
  gender: "masculino" as Gender,
  hair: "#6b3a1a",
  outfit: "#2c4a7c",
  style: "capa-azul" as const,
};

/** Cavaleiro Preto: o nosso Guerreiro de Preto (cabelo
    espetado, roupa e capa pretas, escudo e espada) nas
    duas folhas de protótipo que Cauã aprovou para testar
    em 2026-12-15 (ver client/src/cavaleiro-preto.ts) —
    parado e passo nas 4 direções retas, ataque de frente/
    lado/cima, habilidade de espada erguida, dano, caindo
    e morte são os recortes das folhas, sem redesenho e
    sem as linhas de correr. Traje opcional da lista do
    Status, só na versão de teste por enquanto: o
    Cavaleiro continua o principal/padrão e ninguém nasce
    nem migra para o Cavaleiro Preto; só veste quem
    escolher na troca de traje, e a escolha fica salva.
    Só anda, sem correr; arma/armadura equipadas não
    mudam a imagem dele. */
export const CAVALEIRO_PRETO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#1c1c22",
  outfit: "#23232b",
  style: "cavaleiro-preto" as const,
};

/** Leon: sprite top-down de jaqueta marrom caminhando nas
    4 direções (8 quadros por direção) da folha que Cauã
    gerou e pediu para colocar no jogo para testar em
    2026-12-15 (ver client/src/leon.ts) — recortes da folha
    em células transparentes de 64x64, sem redesenho.
    Traje opcional da lista do Status, só na versão de
    teste por enquanto: o Cavaleiro continua o principal/
    padrão e ninguém nasce nem migra para o Leon; só veste
    quem escolher na troca de traje, e a escolha fica
    salva. Só anda, sem correr; arma/armadura equipadas
    não mudam a imagem dele. */
export const LEON_LOOK = {
  gender: "masculino" as Gender,
  hair: "#c98a2d",
  outfit: "#7a4a21",
  style: "leon" as const,
};

/** Cabeça de Abóbora: personagem LPC de cabeça de abóbora
    e cardigã azul-céu do ZIP que Cauã mandou em 2026-12-15
    (ver client/src/abobora.ts) — por enquanto só o básico
    de movimentação, parado (idle, 2 quadros) e caminhando
    (walk, 8 quadros) nas 4 direções retas, sem correr. A
    folha de emote do ZIP ficou guardada preparada, sem
    opção no menu e sem uso no personagem por enquanto.
    Traje opcional da lista Herói > Status, só na versão de
    teste: o Cavaleiro continua o principal/padrão e
    ninguém nasce nem migra para ele; só veste quem
    escolher na troca de traje, e a escolha fica salva.
    Arma/armadura equipadas não mudam a imagem dele. */
export const ABOBORA_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e8761a",
  outfit: "#8fc7e8",
  style: "abobora" as const,
};

/** Musculoso: personagem LPC de corpo musculoso, careca e
    barba cinza do ZIP que Cauã mandou em 2026-12-15 (ver
    client/src/musculoso.ts) — só o básico de movimentação,
    parado (idle, 2 quadros) e caminhando (walk, 8 quadros,
    machado na mão) nas 4 direções retas, sem correr.
    Traje opcional da lista Herói > Status, só na versão de
    teste: o Cavaleiro continua o principal/padrão e
    ninguém nasce nem migra para ele; só veste quem
    escolher na troca de traje, e a escolha fica salva.
    Arma/armadura equipadas não mudam a imagem dele. */
export const MUSCULOSO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#8a8f98",
  outfit: "#d9a066",
  style: "musculoso" as const,
};

/** Orelha de Gato: personagem de pele clara e orelhas de
    gato laranja da folha de sprites que Cauã mandou em
    2026-12-15 (ver client/src/gato.ts) — recorte da folha:
    parado (idle, 2 quadros) e caminhando (walk, 8 quadros)
    nas 4 direções retas, sem correr, e na luta o corte de
    katana da folha (6 quadros por direção). Traje opcional da lista Herói > Status, só
    na versão de teste: o Cavaleiro continua o principal/
    padrão e ninguém nasce nem migra para ele; só veste
    quem escolher na troca de traje, e a escolha fica
    salva. Arma/armadura equipadas não mudam a imagem
    dele. */
export const GATO_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e8761a",
  outfit: "#f2c9a8",
  style: "gato" as const,
};

/** Jogador Principal novo: personagem LPC de cabelo branco,
    roupa preta e espada prateada na mão do ZIP que Cauã
    mandou em 2026-12-16 (ver client/src/principal-lpc.ts)
    — parado (idle, 2 quadros) e caminhando (walk, 8
    quadros) nas 4 direções retas, sem correr, corte de
    espada da folha na luta, dano/morte da folha hurt e
    sentado da folha sit. Ele é o jogador principal/padrão
    agora, no lugar do Cavaleiro: personagem novo nasce com
    ele e save antigo com traje retirado da lista migra
    para ele; na troca de traje do Status só ficam ele, o
    Cabeça de Abóbora e o Musculoso (e, escondido, o Traje
    do Criador de quem desbloqueou). Arma/armadura
    equipadas não mudam a imagem dele. */
export const PRINCIPAL_LPC_LOOK = {
  gender: "masculino" as Gender,
  hair: "#e8e8f0",
  outfit: "#23232b",
  style: "principal-lpc" as const,
};

/** Guerreiro do Cachecol Vermelho: cabelo castanho
    espetado, cachecol/capa vermelha, armadura
    verde-dourada e espada na mão, das folhas que Cauã
    mandou em 2026-12-17 (ver client/src/cachecol.ts) —
    parado (idle, 2 quadros) e caminhando (walk, 8
    quadros) nas 4 direções retas, sem correr, e o corte
    de espada com arco azul da folha na luta (6 quadros
    por direção). Traje opcional da lista Herói > Status,
    só na versão de teste: o Personagem Principal continua
    o principal/padrão e ninguém nasce nem migra para ele;
    só veste quem escolher na troca de traje, e a escolha
    fica salva. Arma/armadura equipadas não mudam a imagem
    dele. */
export const CACHECOL_LOOK = {
  gender: "masculino" as Gender,
  hair: "#5a3421",
  outfit: "#a4133c",
  style: "cachecol-vermelho" as const,
};

/** Os 16 trajes do 64x64 Hero Pack (ZIP de Cauã, só teste),
    na ordem do pack: nome em português, descrição curta da
    lista do Status e cores de cabelo/roupa que acompanham o
    traje no save e no online (a imagem é a sprite do pack,
    sem redesenho — ver hero-pack.ts). O ZIP traz uma pose
    de frente por herói, sem costas/lado nem quadros de
    andar/ataque: andando ele balança no ritmo do bloco e
    atacando avança na direção do golpe, igual ao recurso do
    Guerreiro de Preto. Arma/armadura equipadas não mudam a
    imagem (só os números), igual aos outros trajes. */
export interface HeroPackOutfit {
  style: HeroPackStyle;
  name: string;
  sub: string;
  hair: string;
  outfit: string;
}
export const HERO_PACK_OUTFITS: HeroPackOutfit[] = [
  { style: "hero-assassino", name: "Assassino", sub: "Traje opcional do pack: capuz escuro e adagas", hair: "#2b2b33", outfit: "#3a3f4a" },
  { style: "hero-barbaro", name: "Bárbaro", sub: "Traje opcional do pack: barba ruiva e machado de guerra", hair: "#6b3a1a", outfit: "#8a5a2b" },
  { style: "hero-ciborgue", name: "Ciborgue", sub: "Traje opcional do pack: armadura futurista e rifle", hair: "#1c1c22", outfit: "#148f8f" },
  { style: "hero-elfo", name: "Elfo", sub: "Traje opcional do pack: manto verde", hair: "#c98a2d", outfit: "#2ea86a" },
  { style: "hero-cacador", name: "Caçador", sub: "Traje opcional do pack: besta e roupa de couro", hair: "#6b3a1a", outfit: "#8a5a2b" },
  { style: "hero-cavaleiro-aco", name: "Cavaleiro de Aço", sub: "Traje opcional do pack: armadura prateada e espada", hair: "#c7d2e0", outfit: "#7d8aa0" },
  { style: "hero-monge", name: "Monge", sub: "Traje opcional do pack: túnica laranja e bastão", hair: "#e8a06a", outfit: "#e08a1e" },
  { style: "hero-mosqueteiro", name: "Mosqueteiro", sub: "Traje opcional do pack: mosquete e colete", hair: "#6b3a1a", outfit: "#7a4a21" },
  { style: "hero-paladino", name: "Paladino", sub: "Traje opcional do pack: armadura dourada e martelo", hair: "#f2d16b", outfit: "#e8e3d5" },
  { style: "hero-pirata", name: "Pirata", sub: "Traje opcional do pack: chapéu, casaco e sabre", hair: "#3a2410", outfit: "#2456c8" },
  { style: "hero-clerigo", name: "Clérigo", sub: "Traje opcional do pack: manto branco e maça", hair: "#e8e8f0", outfit: "#f7f3e8" },
  { style: "hero-ceifador", name: "Ceifador", sub: "Traje opcional do pack: armadura sombria e foice", hair: "#241f33", outfit: "#3a2a4a" },
  { style: "hero-samurai", name: "Samurai", sub: "Traje opcional do pack: armadura vermelha e katana", hair: "#b03a2e", outfit: "#a4133c" },
  { style: "hero-valquiria", name: "Valquíria", sub: "Traje opcional do pack: elmo alado, lança e escudo", hair: "#f2d16b", outfit: "#c7d2e0" },
  { style: "hero-viking", name: "Viking", sub: "Traje opcional do pack: elmo de chifres e machado", hair: "#c98a2d", outfit: "#8a5a2b" },
  { style: "hero-mago-anciao", name: "Mago Ancião", sub: "Traje opcional do pack: manto roxo e cajado", hair: "#e8e8f0", outfit: "#7d3fd1" },
];
export const heroPackOutfit = (style: unknown): HeroPackOutfit | undefined =>
  HERO_PACK_OUTFITS.find((o) => o.style === style);
export const isHeroPackStyle = (style: unknown): style is HeroPackStyle =>
  heroPackOutfit(style) !== undefined;
/** Visual salvo de um traje do pack (sexo do personagem é
    preservado por quem veste, igual aos outros trajes). */
export const heroPackLook = (style: unknown) => {
  const o = heroPackOutfit(style);
  return o
    ? { gender: "masculino" as Gender, hair: o.hair, outfit: o.outfit, style: o.style }
    : undefined;
};

/** Personagem base: liberado no começo do jogo (pedido de
    Cauã). O jogador escolhe o sexo na criação — masculino ou
    feminino, os dois só de cueca/calcinha, recortados da folha
    que ele mandou (client/src/base.ts). Os outros trajes ficam
    bloqueados para personagem novo (o do Criador continua
    escondido, só para Cauã); personagem antigo que já tinha
    traje mantém o dele. A vocação continua valendo
    (arma/habilidade), só o visual muda. */
export const baseLook = (gender: Gender) => ({
  gender,
  hair: "#f3bd8d",
  outfit: "#8a93a6",
  style: "base" as const,
});

/** Herói novo começa como o Jogador Principal novo, o
    personagem principal/padrão (Cabeça de Abóbora e
    Musculoso são só trajes opcionais do Status). */
export const HERO_LOOK = PRINCIPAL_LPC_LOOK;

export const MAP_W = 1600;
export const MAP_H = 1120;
export const TILE = 40;

/* Cada vocação tem DUAS habilidades: a primeira (skill, recarga
   curta de 4s no App) e a segunda (skill2, botão próprio ao lado
   do botão de ação, custo e recarga maiores — skill2CooldownMs).
   A segunda mira o monstro mais perto em até 4 blocos. */
export const VOCATIONS: Record<
  Vocation,
  {
    label: string; desc: string; hp: number; mp: number; atk: number;
    skill: string; skillDesc: string; skillCost: number;
    skill2: string; skill2Desc: string; skill2Cost: number; skill2CooldownMs: number;
  }
> = {
  guerreiro: { label: "Guerreiro", desc: "Espada e escudo. Muita vida e golpe forte. Escudo: -40% de dano à distância.", hp: 90, mp: 24, atk: 13, skill: "Golpe Giratório", skillDesc: "Dano pesado girando a espada", skillCost: 8, skill2: "Investida Brutal", skill2Desc: "Avança até o monstro e bate forte, empurrando ele um bloco para trás se houver espaço livre", skill2Cost: 14, skill2CooldownMs: 12000 },
  mago: { label: "Mago", desc: "Cajado e magia. Pouca vida, dano mágico alto. Ataca a 2 blocos de distância.", hp: 62, mp: 55, atk: 11, skill: "Bola de Fogo", skillDesc: "Explosão de fogo no monstro, a até 2 blocos de distância", skillCost: 12, skill2: "Raio Congelante", skill2Desc: "Raio de gelo que fere e deixa o monstro lento por 5 segundos, andando e atacando bem devagar", skill2Cost: 20, skill2CooldownMs: 14000 },
};

export const HAIR_COLORS = ["#3a2410", "#6b3a1a", "#c98a2d", "#f2d16b", "#b03a2e", "#e8e8f0", "#2e6fd8", "#7d3fd1", "#e56aa0", "#2ea86a"];
export const OUTFIT_COLORS = ["#2e6fd8", "#c0392b", "#2ea86a", "#7d3fd1", "#e08a1e", "#148f8f", "#e8e3d5", "#3a3f4a", "#e56aa0", "#8a5a2b"];

export type HouseKind = "casa" | "loja" | "taverna" | "forja";
/** recorte da folha de casas que Cauã mandou: "vermelha" (casa de
    cima, telhado vermelho), "taverna" (telhado azul, placa de
    caneca) ou "forja" (escudo de martelos, fornalha e bigorna).
    "topdown" é a sprite vista de cima que Cauã mandou (telhado
    vermelho, chaminé com fumaça, deck lateral e barris, recortada
    da imagem sem grama/cerca/caminho): testada numa casinha e
    aprovada, vale para todas as casas de telhado vermelho comum
    da praça, porque as antigas pareciam flutuar. "paz" é a casa
    top-down do GIF que Cauã mandou para o Vilarejo da Paz
    (telhado vermelho, chaminé com fumaça animada nos 4 quadros
    do GIF, anexo lateral e varandinha na porta), recortada sem
    o fundo cinza e sem o quintal/cerca da imagem */
export type HouseArt = "vermelha" | "taverna" | "forja" | "topdown" | "paz";
export interface House {
  x: number; y: number; w: number; h: number; roof: string; wall: string; door: number;
  id: string; kind: HouseKind; name: string; seed: number;
  art: HouseArt;
  /** espelha o recorte (casas vermelhas reutilizadas não ficam
      todas idênticas; a porta acompanha em `door`) */
  flip?: boolean;
}
export type TreeKind = "frondosa" | "pinheiro" | "sakura" | "seca";
export interface Tree {
  x: number; y: number; s: number; tone: string; kind: TreeKind; seed: number;
  /** quadro específico do atlas de natureza recortado da folha */
  frame?: number;
}
export type DecorKind = "arbusto" | "flores" | "grama" | "cogumelos" | "toco" | "tronco" | "planta-sombria" | "cristais";
export interface Decor { x: number; y: number; s: number; kind: DecorKind; seed: number }
export interface Rock { x: number; y: number; s: number }
/** Recorte de natureza posicionado à mão nas laterais da praça/ruas.
    (x, y) é o centro da base; w é a largura desenhada. Só árvores e
    pedras grandes recebem collision (raio na base); o resto é baixo
    e não bloqueia herói, NPC, galinha nem saída. */
export interface NatureProp {
  frame: number; x: number; y: number; w: number;
  collision?: number; flip?: boolean;
}
export interface Portal {
  x: number; y: number; to: AreaId; tx: number; ty: number; label: string;
  /** "regiao" usa o portal de mudança de região recortado da imagem
      que Cauã mandou: arco de pedra com runas, vórtice azul em
      espiral, chamas azuis, cristais em pedestais e escada de pedra
      (ida e volta Vila do Amanhecer <-> Regiões do Mamaco) */
  /** "masmorra": só a placa (boca da caverna/portão já estão no
      cenário); "portal-azul"/"portal-vermelho": o círculo
      mágico de cima da masmorra, brilhante e pisável, que leva
      à próxima seção (vermelho = recorte da imagem de Cauã);
      "escada": a escada de pedra recortada da imagem de Cauã,
      entre as casas do Vilarejo da Paz (desce para o Calabouço)
      e na parede norte de lá (sobe de volta) — andar até ela
      entra/sai automaticamente, sem botão */
  art?: "regiao" | "masmorra" | "portal-azul" | "portal-vermelho" | "escada";
}
export interface NodeItem { id: string; kind: "erva" | "cristal"; x: number; y: number }
export interface Sign { x: number; y: number; text: string }

/* ---------- salão gótico da caverna (recortes da folha de Cauã) ----------
   Cada objeto é o recorte de verdade da folha gótica que Cauã mandou,
   desenhado com drawImage a partir do atlas transparente — sem
   redesenho por código. Distribuídos por zonas dentro da Caverna do
   Cristal: entrada/corredor ao sul, salão principal com círculo
   ritual e trono ao norte, biblioteca a oeste, cripta a leste e
   natureza morta nos cantos. Objetos grandes têm colisão na base;
   itens pequenos no chão não bloqueiam. Cristais da missão,
   monstros, portal e o Golem ficam livres. */
export type GothicKind =
  | "pilar" | "gargula" | "caveira-pedestal" | "candelabro" | "grade"
  | "grade-janela" | "estandarte" | "cortina" | "trono" | "dragao"
  | "vitral" | "espelho" | "lareira" | "estante" | "orgao" | "mesa"
  | "cadeira" | "bau" | "caixa" | "barril" | "caixao-fechado"
  | "caixao-aberto" | "sarcofago" | "lapide" | "cruz" | "montinho-terra"
  | "arvore-seca" | "espinhos" | "cogumelo-sombrio" | "escudo-parede"
  | "armas" | "correntes"
  | "circulo-ritual" | "mancha" | "ossos" | "caveira-chao"
  | "esqueleto-chao" | "pergaminho" | "livro-aberto" | "livros-pilha"
  | "garrafas" | "pocao-chao" | "moedas" | "folhas-secas" | "galhos"
  | "teia" | "vela-chao"
  | "obelisco" | "porta-gotica" | "cavaleiro" | "busto" | "caixas-madeira"
  | "poco" | "balanca" | "tesouro" | "caldeirao" | "placa" | "pote"
  | "cadeiras" | "mesa-redonda" | "banquinho" | "banco" | "vinha"
  | "vitral-quadrado" | "caixao-lateral";

export interface GothicProp {
  kind: GothicKind; x: number; y: number;
  s?: number; flip?: boolean; variant?: number;
  /** deslocamento de profundidade (cortina/estandarte atrás do resto) */
  dy?: number;
}

const G = (kind: GothicKind, x: number, y: number, extra: Partial<GothicProp> = {}): GothicProp =>
  ({ kind, x, y, ...extra });

/** Itens de chão: desenhados sobre o piso, o herói anda por cima. */
export const CAVE_FLOOR: GothicProp[] = [
  G("circulo-ritual", 800, 600),
  G("vela-chao", 695, 478), G("vela-chao", 905, 478),
  G("vela-chao", 695, 728), G("vela-chao", 905, 728),
  G("mancha", 430, 565, { s: 1.25 }), G("mancha", 1180, 905),
  G("mancha", 305, 905, { s: 0.9 }), G("mancha", 1360, 255, { s: 0.85 }),
  G("ossos", 300, 318), G("ossos", 1205, 528), G("ossos", 655, 300),
  G("ossos", 950, 885),
  G("caveira-chao", 425, 862), G("caveira-chao", 1428, 648),
  G("esqueleto-chao", 1382, 722),
  G("pergaminho", 432, 702), G("pergaminho", 1022, 302),
  G("livro-aberto", 252, 768), G("livro-aberto", 1082, 792),
  G("livros-pilha", 472, 652), G("livros-pilha", 185, 642, { s: 0.85 }),
  G("garrafas", 458, 602), G("garrafas", 1162, 962),
  G("pocao-chao", 422, 482), G("pocao-chao", 1242, 882),
  G("moedas", 1188, 1022), G("moedas", 482, 242, { s: 0.8 }),
  G("balanca", 382, 742), G("placa", 1408, 612),
];

/** Objetos em pé/parede: profundidade pela base, colisão na base. */
export const CAVE_PROPS: GothicProp[] = [
  /* parede norte do salão: cortina, trono, dragões, vitrais, estandartes */
  G("cortina", 800, 202, { s: 2.3, dy: -42 }),
  G("cortina", 688, 210, { variant: 1, dy: -46 }),
  G("cortina", 912, 210, { variant: 2, dy: -46, flip: true }),
  G("grade-janela", 130, 152), G("grade-janela", 1535, 152, { variant: 1 }),
  G("vitral-quadrado", 208, 156),
  G("vitral", 290, 158, { variant: 0 }), G("vitral", 1310, 158, { variant: 1 }),
  G("vitral", 1438, 158, { variant: 2 }),
  G("espelho", 372, 152),
  G("estandarte", 452, 162), G("estandarte", 1148, 162, { variant: 1, flip: true }),
  G("escudo-parede", 1232, 152),
  G("dragao", 558, 212), G("dragao", 1042, 212, { variant: 1 }),
  G("armas", 652, 208, { s: 0.9 }),
  G("trono", 800, 196),
  G("candelabro", 665, 238), G("candelabro", 935, 238),
  G("cavaleiro", 592, 462), G("cavaleiro", 1008, 462, { variant: 1 }),
  G("vinha", 545, 302), G("vinha", 1062, 302, { flip: true }),
  /* canto noroeste: natureza morta e tumbas antigas */
  G("cogumelo-sombrio", 92, 212),
  G("lapide", 180, 228), G("cruz", 355, 232),
  G("montinho-terra", 448, 258),
  G("porta-gotica", 98, 382),
  G("arvore-seca", 152, 338, { s: 0.95 }),
  /* biblioteca a oeste: órgão, estantes, mesa de estudo, baús e barris */
  G("orgao", 335, 408),
  G("candelabro", 472, 472),
  G("estante", 150, 548, { variant: 0 }),
  G("estante", 150, 708, { variant: 1 }),
  G("mesa", 315, 618),
  G("cadeira", 222, 678), G("cadeira", 408, 682, { flip: true }),
  G("banquinho", 455, 565), G("pote", 492, 648),
  G("mesa-redonda", 478, 742), G("cadeiras", 335, 792),
  G("bau", 150, 858), G("caixa", 255, 862), G("barril", 345, 868),
  G("barril", 392, 882, { variant: 1 }), G("caixas-madeira", 472, 886),
  G("cogumelo-sombrio", 92, 762, { s: 0.85 }),
  /* cripta a leste: grades, caixões, sarcófago, lápides e ossos */
  G("grade", 1110, 438), G("grade", 1110, 618),
  G("caixao-fechado", 1188, 272, { variant: 1 }),
  G("caixao-aberto", 1338, 338),
  G("lapide", 1458, 302, { variant: 1 }),
  G("escudo-parede", 1528, 432, { s: 0.9 }),
  G("caixao-fechado", 1478, 528, { variant: 0 }),
  G("espinhos", 1548, 588, { s: 0.9, flip: true }),
  G("caixao-lateral", 1312, 502),
  G("sarcofago", 1288, 628),
  G("candelabro", 1168, 668),
  G("cruz", 1238, 708, { s: 0.9, variant: 1 }),
  G("lapide", 1528, 688),
  G("cogumelo-sombrio", 1162, 802, { s: 0.85 }),
  G("montinho-terra", 1452, 848, { variant: 1 }),
  G("espelho", 1528, 788, { s: 0.9 }),
  /* canto sudoeste: árvore seca, espinhos e túmulos */
  G("espinhos", 82, 888), G("poco", 262, 908),
  G("arvore-seca", 158, 988, { s: 1.05, variant: 1 }),
  G("montinho-terra", 308, 1018),
  G("lapide", 438, 1028, { variant: 1 }),
  /* entrada/corredor ao sul: pilares, gárgulas, caveiras e grades */
  G("caveira-pedestal", 595, 808), G("caveira-pedestal", 1005, 808, { variant: 1 }),
  G("candelabro", 548, 908), G("candelabro", 1052, 908),
  G("busto", 428, 922), G("busto", 1172, 922),
  G("pilar", 620, 908), G("pilar", 980, 908),
  G("pilar", 620, 1048, { variant: 1 }), G("pilar", 980, 1048),
  G("obelisco", 420, 1032, { s: 0.85 }), G("obelisco", 1180, 1032, { s: 0.85 }),
  G("gargula", 515, 1018, { variant: 1 }),
  G("gargula", 1085, 1018, { variant: 0, flip: true }),
  G("estandarte", 375, 1102, { s: 0.9 }),
  G("estandarte", 1225, 1102, { s: 0.9, flip: true }),
  G("grade", 640, 1088, { s: 0.9, variant: 1 }), G("grade", 960, 1088, { s: 0.9, variant: 1 }),
  G("cortina", 655, 1114, { variant: 1, s: 0.95, dy: -30 }),
  G("cortina", 945, 1114, { variant: 3, s: 0.95, dy: -30, flip: true }),
  /* canto sudeste: lareira acesa, poltrona, tesouro e armas */
  G("bau", 1128, 958, { variant: 1 }),
  G("mesa", 1278, 938, { s: 0.8, variant: 1 }),
  G("lareira", 1452, 998),
  G("cadeira", 1318, 1028, { variant: 1, flip: true }),
  G("tesouro", 1218, 1042), G("banco", 1180, 1088),
  G("caldeirao", 1512, 1092),
  G("armas", 1338, 1098, { s: 0.9 }),
];

/** Colisão na base dos objetos grandes (largura x altura da caixa). */
const GOTHIC_COLLISION: Partial<Record<GothicKind, [number, number]>> = {
  pilar: [54, 18], gargula: [58, 18], "caveira-pedestal": [56, 18],
  candelabro: [34, 14], grade: [168, 18], trono: [104, 26],
  dragao: [128, 24], vitral: [64, 14], espelho: [58, 14],
  lareira: [172, 24], estante: [140, 24], orgao: [176, 26],
  mesa: [132, 22], cadeira: [50, 16], bau: [84, 20], caixa: [58, 18],
  barril: [52, 16], "caixao-fechado": [70, 20], "caixao-aberto": [150, 40],
  sarcofago: [150, 42], lapide: [48, 14], cruz: [44, 14],
  "montinho-terra": [70, 16], "arvore-seca": [40, 16], espinhos: [42, 14],
  "cogumelo-sombrio": [36, 12], armas: [48, 14],
  obelisco: [40, 16], "porta-gotica": [110, 18], cavaleiro: [44, 16],
  busto: [48, 16], "caixas-madeira": [104, 22], poco: [62, 20],
  tesouro: [68, 18], caldeirao: [50, 16], pote: [42, 14],
  cadeiras: [104, 20], "mesa-redonda": [84, 20], banquinho: [44, 14],
  banco: [112, 18], vinha: [36, 12], "vitral-quadrado": [52, 12],
  "caixao-lateral": [150, 40],
};

export function cavePropCollides(x: number, y: number): boolean {
  for (const p of CAVE_PROPS) {
    const box = GOTHIC_COLLISION[p.kind];
    if (!box) continue;
    const s = p.s ?? 1;
    const w = (box[0] * s) / 2 + 9;
    if (x > p.x - w && x < p.x + w && y > p.y - box[1] * s && y < p.y + 11) return true;
  }
  return false;
}

/** Pontos de clima para interagir (só frase, sem item nem missão). */
export interface GothicInteract {
  id: string; name: string; x: number; y: number; radius: number; lines: string[];
}
export const CAVE_INTERACTS: GothicInteract[] = [
  {
    id: "trono", name: "Trono Vermelho", x: 800, y: 242, radius: 105,
    lines: [
      "Um trono de veludo vermelho, gasto pelo tempo, diante do círculo ritual.",
      "Quem sentava aqui não queria ser esquecido...",
    ],
  },
  {
    id: "orgao", name: "Órgão Antigo", x: 335, y: 448, radius: 100,
    lines: [
      "As teclas estão frias, mas as velas douradas continuam acesas.",
      "Uma nota grave ecoa sozinha pela caverna e arrepia sua nuca.",
    ],
  },
  {
    id: "caixao", name: "Caixão Aberto", x: 1338, y: 398, radius: 100,
    lines: [
      "Dentro, só ossos antigos e poeira. Nada se mexe... por enquanto.",
      "Melhor não tocar. A missão dos cristais continua.",
    ],
  },
  {
    id: "circulo", name: "Círculo Ritual", x: 800, y: 772, radius: 105,
    lines: [
      "O círculo vermelho pulsa devagar ao redor do lago de cristal.",
      "Os cristais roxos respondem com um brilho fraco. Algo antigo dorme aqui.",
    ],
  },
];

export interface AreaDef {
  id: AreaId;
  name: string;
  houses: House[];
  trees: Tree[];
  decor: Decor[];
  rocks: Rock[];
  nature: NatureProp[];
  portals: Portal[];
  nodes: NodeItem[];
  signs: Sign[];
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function scatterTrees(
  seed: number, count: number, avoid: (x: number, y: number) => boolean,
  kinds: TreeKind[] = ["frondosa"], base: Tree[] = [],
  opts: { spacing?: number; reject?: (t: Tree) => boolean } = {},
): Tree[] {
  const rnd = seeded(seed);
  const tones = ["#1e7a3c", "#27a04b", "#176b34", "#35b558", "#2c8a44"];
  const spacing = opts.spacing ?? 92;
  const out: Tree[] = [...base];
  let guard = 0;
  while (out.length < count + base.length && guard++ < count * 400) {
    const x = 70 + rnd() * (MAP_W - 140);
    const y = 110 + rnd() * (MAP_H - 160);
    if (avoid(x, y)) continue;
    if (out.some((t) => Math.hypot(t.x - x, t.y - y) < spacing)) continue;
    const kind = kinds[Math.floor(rnd() * kinds.length)] ?? "frondosa";
    const tree: Tree = {
      x, y, kind, seed: Math.floor(rnd() * 100000),
      s: kind === "pinheiro" ? 0.9 + rnd() * 0.55 : 0.92 + rnd() * 0.46,
      tone: tones[Math.floor(rnd() * tones.length)] ?? "#27a04b",
    };
    /* rejeita a árvore já com tipo/tamanho sorteados (ex.: copa na frente
       da fachada/plaquinha de uma casa) e tenta outro lugar */
    if (opts.reject?.(tree)) continue;
    out.push(tree);
  }
  return out;
}

function scatterDecor(
  seed: number, count: number, kinds: DecorKind[],
  avoid: (x: number, y: number) => boolean,
): Decor[] {
  const rnd = seeded(seed);
  const out: Decor[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const x = 55 + rnd() * (MAP_W - 110);
    const y = 75 + rnd() * (MAP_H - 110);
    if (avoid(x, y)) continue;
    if (out.some((d) => Math.hypot(d.x - x, d.y - y) < 46)) continue;
    out.push({
      x, y, seed: Math.floor(rnd() * 100000),
      kind: kinds[Math.floor(rnd() * kinds.length)] ?? "grama",
      s: 0.8 + rnd() * 0.55,
    });
  }
  return out;
}

/* Casas da praça (só fase teste): Cauã aprovou a sprite top-down
   de telhado vermelho e ela vale para TODAS as casas de telhado
   vermelho da vila — as três casinhas, a Loja da Lina e agora
   também a Forja do Tom, igual às outras (espelhadas alternando
   o deck de lado para não ficarem idênticas; plaquinhas LOJA DA
   LINA e FORJA DO TOM, funções e portas mantidas). Só a casa
   azul da Taverna do Tom fica como está (depois acham outro
   modelo para ela). Fileiras alinhadas pela base (correção de
   Leo: tudo no lugar certo): norte todo com base em y=300 e
   sul todo com base em y=936, sem casa adiantada/atrasada na
   mesma rua. Mesmos centros de antes, um pouco
   mais altas porque a sprite de cima mostra o telhado inteiro;
   tamanhos proporcionais aos personagens, ruas e portal do
   centro livres. A porta da taverna continua em x=495, para
   entrar/sair andando como antes. */
const vilaHouses: House[] = [
  { id: "casa-oeste", kind: "casa", name: "Casa da vila", seed: 101, art: "topdown", x: 82, y: 54, w: 292, h: 246, roof: "#c22e24", wall: "#f3dfc2", door: 0.535 },
  { id: "taverna-tom", kind: "taverna", name: "Taverna do Tom", seed: 202, art: "taverna", x: 396, y: 70, w: 252, h: 230, roof: "#2456c8", wall: "#b85a38", door: 0.395 },
  { id: "loja-lina", kind: "loja", name: "Loja da Lina", seed: 303, art: "topdown", flip: true, x: 938, y: 54, w: 292, h: 246, roof: "#c22e24", wall: "#f3dfc2", door: 0.465 },
  { id: "casa-sudoeste", kind: "casa", name: "Casa da vila", seed: 404, art: "topdown", flip: true, x: 82, y: 690, w: 292, h: 246, roof: "#c22e24", wall: "#eed9b8", door: 0.465 },
  { id: "forja-tom", kind: "forja", name: "Forja do Tom", seed: 505, art: "topdown", flip: true, x: 400, y: 690, w: 292, h: 246, roof: "#c22e24", wall: "#f3dfc2", door: 0.465 },
  { id: "casa-sudeste", kind: "casa", name: "Casa da vila", seed: 606, art: "topdown", x: 938, y: 690, w: 292, h: 246, roof: "#c22e24", wall: "#f6e3c4", door: 0.535 },
];

/* Vilarejo da Paz: REGIÃO NOVA separada no mapa, igual às
   Regiões do Mamaco (correção de Cauã: nada de vilarejo no lado
   esquerdo da praça — a Vila do Amanhecer fica como estava).
   RECOMEÇADO DO ZERO a pedido de Cauã: base limpa para construir
   aos poucos como ele dirigir — região separada, portal de
   ida/volta com nome, chão/caminho básico de terra, nascimento
   do personagem novo aqui, cerca no contorno em T desenhado por
   ele e, agora, as duas casas top-down do GIF dentro do cercado,
   onde ficavam as duas casas anteriores (quadradinhos vermelhos
   do minimapa dele). Sem árvores, mato, poço, galinhas nem
   móveis por enquanto; a moça da primeira quest ("Mate 20
   slimes") fica no caminho perto das casas e os slimes dela
   ficam FORA do cercado (correção de Cauã), espalhados ao
   redor do vilarejo inteiro — laterais, norte e sul (ver
   SPAWNS) — o Calabouço, por enquanto, fica sem slimes.
   Só fase teste, sem publicar. */
export const VILAREJO_SPAWN = { x: 816, y: 624 };

/* As duas casas do Vilarejo da Paz: mesmo recorte top-down do
   GIF de Cauã (casa-paz.png, 4 quadros da fumaça da chaminé,
   fundo cinza e quintal/cerca da imagem removidos, sem
   redesenhar), simétricas no eixo da escada do Calabouço
   (x=816, centro exato de um bloco da grade de 64, cujos
   centros são 48+64k): centros em x=622 e x=1010, vão de
   726 a 906 no meio com a escada bem no centro dele — antes o par inteiro
   estava um bloco (64) para oeste do eixo e a escada do
   Calabouço caía fora do caminho (correção de Leo pelo print:
   "tudo posicionado no lugar certo, tá desalinhado o
   calabouço"). Mais para fora da terra (correção de Cauã:
   estavam muito em cima do caminho): a base do recorte termina
   bem rente à linha onde a grama encontra a terra (y=440, topo
   da faixa de terra do T), sem invadir o caminho — portas
   voltadas para o caminho, ao sul. Tamanho proporcional ao
   personagem, à cerca fina e ao caminho; a da direita é
   espelhada para as duas não ficarem idênticas, igual às casas
   da praça. Sombra em gradiente vertical começando da base,
   colisão no corpo/anexo e profundidade pela base acompanham a
   posição (atrás do telhado passa, na frente aparece na
   frente). */
const vilarejoHouses: House[] = [
  { id: "casa-paz-oeste", kind: "casa", name: "Casa do Vilarejo da Paz", seed: 707, art: "paz", x: 519, y: 190, w: 207, h: 250, roof: "#c22e24", wall: "#f3dfc2", door: 0.622 },
  { id: "casa-paz-leste", kind: "casa", name: "Casa do Vilarejo da Paz", seed: 808, art: "paz", flip: true, x: 906, y: 190, w: 207, h: 250, roof: "#c22e24", wall: "#f3dfc2", door: 0.378 },
];

/* Escada do Calabouço entre as duas casas do Vilarejo da Paz:
   recorte da imagem que Cauã mandou (escada-calabouco.png,
   83x83, escada de pedra descendo para o escuro, sem
   redesenhar), no meio do vão entre as casas (726 a 906) e
   EXATA em cima de 1 bloco da grade de movimento (correção
   de Leo pelo print: "tá entre 2 blocos, tem que tá em cima
   de 1 bloco"): centro no centro do bloco (816, 432), o
   bloco de x=784 a 848 e y=400 a 464, sem metade em cada
   bloco. Bem menor que antes (correção de Cauã: estava
   muito grande) e proporcional ao jogador, como uma escada
   para ele subir/descer — 48x48, na largura do personagem,
   centrada dentro do bloco dela (8 de folga até cada borda
   do bloco), assentada no pátio de terra que sobe entre as
   casas até ela (ver vilarejoDirtAt no App.tsx) e
   sombra em gradiente
   saindo da base, igual às casas. Andar até ela desce
   automaticamente para a nova área, o Calabouço; lá dentro,
   na parede norte, a escada de subir é o outro recorte que
   Cauã mandou (degraus de pedra subindo,
   escada-calabouco-subida.png), no mesmo tamanho
   proporcional e também exata num bloco só: centro
   (816, 304), o bloco logo ao norte da chegada, encostada
   na parede norte, sem placa de nome e sem flutuar —
   andar até ela sobe de volta, saindo entre as casas, no
   caminho de terra ao sul dela. Só fase teste, sem publicar. */
export const ESCADA_CALABOUCO = { x: 816, y: 432, w: 48, h: 48 };
/** Chegada dentro do Calabouço: logo ao sul da escada de volta,
    em chão aberto da sala, olhando para dentro dela. */
export const CALABOUCO_ENTRY = { x: 816, y: 368 };
/** Saída de volta ao Vilarejo da Paz: no caminho de terra, ao
    sul da escada entre as casas, fora do gatilho dela. */
export const CALABOUCO_EXIT_FRONT = { x: 816, y: 496 };

/* Calabouço: área nova embaixo do Vilarejo da Paz, interior
   de pedra escura (pedido de Cauã) — sala retangular de chão
   e paredes de pedra e escada de volta na parede norte.
   Sem slimes (correção de Cauã: os da quest da moça ficam
   fora do cercado do vilarejo, ver SPAWNS) e sem móveis:
   lá dentro mora só o Guardião das chamas roxas, um único,
   no fundo da sala guardando o tesouro que os avisos da
   escada mencionam (o tesouro em si ainda não existe no
   jogo, é só mencionado). Colisão em todas as bordas. */
/* Sala em grade das fotos de Cauã: 11x10 peças de 83 (tamanho
   nativo, sem esticar) — parede de uma peça de espessura ao
   redor e chão visível de 9x8 peças (747x664) entre elas,
   centrado em x=800. A escada de volta fica na parede norte,
   exata num bloco da grade (centro 816,304) e a chegada no
   bloco logo ao sul dela (816,368), livre. */
export const CALABOUCO_WALL = 83;
export const CALABOUCO_ROOM = { x: 344, y: 207, w: 913, h: 830 };

/** Colisão do Calabouço: as quatro paredes de painel (83 de
    espessura) — ninguém sai da sala senão pela escada da
    parede norte, que fica livre para subir. */
export function calaboucoCollides(x: number, y: number): boolean {
  const r = 14;
  const room = CALABOUCO_ROOM;
  const w = CALABOUCO_WALL;
  return x < room.x + w + r || x > room.x + room.w - w - r ||
    y < room.y + w + r || y > room.y + room.h - w - r;
}

/** Cercado de madeira do Vilarejo da Paz: recorte só da cerca do
    canto inferior direito da folha que Cauã mandou (sem bandeira,
    árvore, escada, caixa, casa, água nem móvel), seguindo o
    contorno em T desenhado por ele no minimapa — começa do lado
    do portal embaixo, sobe pelas laterais do caminho, passa por
    trás das casas e deixa entrada/passagem livre nas duas pontas
    laterais (oeste e leste da barra do T). */
export const VILAREJO_FENCE_SEGMENTS: [number, number, number, number][] = [
  [320, 210, 1280, 210],   // atrás das casas
  [320, 210, 320, 515],    // lateral oeste, acima da passagem
  [320, 605, 320, 710],    // lateral oeste, abaixo da passagem
  [320, 710, 680, 710],    // embaixo da barra, oeste do pé
  [680, 710, 680, 1030],   // lateral oeste do pé do T
  [680, 1030, 738, 1030],  // termina do lado oeste do portal
  [862, 1030, 920, 1030],  // termina do lado leste do portal
  [920, 1030, 920, 710],   // lateral leste do pé do T
  [920, 710, 1280, 710],   // embaixo da barra, leste do pé
  [1280, 710, 1280, 605],  // lateral leste, abaixo da passagem
  [1280, 515, 1280, 210],  // lateral leste, acima da passagem
];

/* Natureza do Vilarejo da Paz, recortada das imagens que Cauã
   mandou (atlas-natureza-paz.png, fundo branco e sombrinha
   removidos, sem redesenhar — ver workspace/vilarejo-natureza/
   recortar.py): os matinhos da folha e as flores azuis e
   amarelas. A árvore dele era um recorte LATERAL (copa redonda
   sobre tronco/raiz em pontinha) e flutuava no mapa, como Cauã
   apontou no print: agora só a textura verde da copa é
   reaproveitada, remapeada numa copa elíptica vista de cima
   (arvore-topdown-paz.png, ver workspace/vilarejo-natureza/
   arvore-topdown.py) — mais larga que alta, base larga e
   achatada tocando a grama, sem raiz pendurada, altura perto
   da do personagem (~59 unidades) e sombra elipse escura
   colada embaixo. Flores bem pequenininhas, pontinhos no
   chão; matinhos pequenos. Árvores poucas e espalhadas FORA do
   cercado e longe do caminho de terra, das passagens laterais
   e do portal, para não empatar o jogador de andar: base da
   copa sólida (não atravessa, desliza ao redor), profundidade
   pela base (passa atrás e na frente da copa).
   Matinhos discretos pelo campo, balançando com o vento, sem
   colisão. Flores azuis e amarelas pelo campo (a maioria fora
   do cercado, algumas na grama de dentro): são as da segunda
   quest da moça — andar por cima coleta com a quest ativa e a
   flor volta a nascer depois. */
const PAZ_NATURE_FRAMES: Record<string, [number, number, number, number]> = {
  matinho_0: [178, 0, 30, 24], matinho_1: [247, 0, 18, 23],
  matinho_2: [82, 0, 34, 27], matinho_3: [301, 0, 15, 21],
  matinho_4: [267, 0, 32, 23], matinho_5: [318, 0, 18, 21],
  matinho_6: [118, 0, 20, 27], matinho_7: [140, 0, 36, 25],
  matinho_8: [338, 0, 16, 20], matinho_9: [210, 0, 15, 24],
  matinho_10: [227, 0, 18, 24],
  flor_azul_0: [400, 0, 23, 19], flor_azul_1: [425, 0, 19, 19],
  flor_azul_2: [446, 0, 18, 19], flor_azul_3: [495, 0, 11, 12],
  flor_azul_4: [44, 85, 12, 11], flor_azul_5: [58, 85, 12, 11],
  flor_azul_6: [72, 85, 8, 9], flor_azul_7: [82, 85, 9, 7],
  flor_azul_8: [93, 85, 8, 7], flor_azul_9: [103, 85, 7, 7],
  flor_amarela_0: [356, 0, 20, 20], flor_amarela_1: [378, 0, 20, 20],
  flor_amarela_2: [466, 0, 13, 13], flor_amarela_3: [481, 0, 12, 13],
  flor_amarela_4: [0, 85, 13, 12], flor_amarela_5: [15, 85, 13, 12],
  flor_amarela_6: [30, 85, 12, 12],
};
const PAZ_TUFT_VARIANTS = 11;
const PAZ_FLOWER_VARIANTS: Record<"azul" | "amarela", number> = { azul: 10, amarela: 7 };

let naturezaPazImg: HTMLImageElement | null = null;
function naturezaPazImage(): HTMLImageElement {
  if (!naturezaPazImg) {
    naturezaPazImg = new Image();
    naturezaPazImg.src = atlasNaturezaPazUrl;
  }
  return naturezaPazImg;
}

let arvoreTopdownPazImg: HTMLImageElement | null = null;
function arvoreTopdownPazImage(): HTMLImageElement {
  if (!arvoreTopdownPazImg) {
    arvoreTopdownPazImg = new Image();
    arvoreTopdownPazImg.src = arvoreTopdownPazUrl;
  }
  return arvoreTopdownPazImg;
}

export interface VilarejoTree { x: number; y: number; s: number; flip?: boolean }
/** (x, y) é o centro da base da copa, assentada na grama. Todas fora do cercado,
    longe das passagens (y 515..605 em x=320/1280), do portal e
    dos nascimentos dos slimes, com espaço livre entre elas. */
export const VILAREJO_TREES: VilarejoTree[] = [
  { x: 140, y: 175, s: 1.05 }, { x: 235, y: 335, s: 0.9, flip: true },
  { x: 120, y: 905, s: 1.0, flip: true }, { x: 250, y: 995, s: 0.88 },
  { x: 1460, y: 175, s: 0.95, flip: true }, { x: 1370, y: 345, s: 1.05 },
  { x: 1490, y: 915, s: 0.9 }, { x: 1360, y: 1005, s: 1.0, flip: true },
  { x: 560, y: 140, s: 0.92, flip: true }, { x: 1040, y: 140, s: 1.0 },
  { x: 470, y: 885, s: 0.95 }, { x: 1130, y: 875, s: 0.9, flip: true },
];

export interface VilarejoTuft {
  x: number; y: number; variant: number; s: number; phase: number; flip?: boolean;
}
export interface VilarejoFlower {
  id: string; color: "azul" | "amarela"; x: number; y: number;
  variant: number; s: number;
}
/** Flores do campo: 15 azuis e 15 amarelas (a quest pede 10 de
    cada, então dá para catar sem esperar renascer). (x, y) é o
    centro da base; nenhuma no caminho de terra, nas casas, na
    escada, no portal nem embaixo de copa de árvore. */
const pazFlowerSpots = (
  color: "azul" | "amarela", spots: [number, number][],
): VilarejoFlower[] => spots.map(([x, y], i) => ({
  id: `flor-${color}-${i + 1}`, color, x, y,
  variant: i % PAZ_FLOWER_VARIANTS[color],
  s: 0.92 + ((i * 37) % 5) * 0.045,
}));
export const VILAREJO_FLOWERS: VilarejoFlower[] = [
  ...pazFlowerSpots("azul", [
    [380, 300], [1220, 320], [751, 300],
    [150, 300], [240, 470], [95, 640], [210, 760],
    [400, 790], [560, 960], [1040, 960], [1210, 780],
    [1470, 380], [1360, 480], [1500, 650], [1390, 760],
  ]),
  ...pazFlowerSpots("amarela", [
    [395, 255], [1205, 260], [881, 300],
    [230, 215], [95, 500], [260, 660], [140, 830],
    [330, 930], [610, 820], [990, 830], [1270, 940],
    [1370, 215], [1490, 470], [1345, 640], [1460, 830],
  ]),
];

/** Matinhos espalhados pelo campo do vilarejo (sorteio com
    semente fixa, sempre os mesmos): fora do caminho de terra,
    das casas, da escada, do portal, da linha da cerca, do
    tronco das árvores e das flores, com respiro entre eles
    para ficar discreto e não empatar o andar. */
export const VILAREJO_TUFTS: VilarejoTuft[] = (() => {
  const rnd = seeded(20261214);
  const dirtAt = (x: number, y: number) =>
    (x > 322 && x < 1278 && y > 422 && y < 706) ||
    (x > 682 && x < 918 && y >= 672 && y < 1026) ||
    (x > 716 && x < 916 && y > 392 && y <= 455); // pátio da escada
  const houseAt = (x: number, y: number) =>
    (x > 507 && x < 738 && y > 178 && y < 452) ||
    (x > 894 && x < 1125 && y > 178 && y < 452);
  const fenceDist = (x: number, y: number) => Math.min(
    ...VILAREJO_FENCE_SEGMENTS.map(([x1, y1, x2, y2]) => {
      const dx = x2 - x1; const dy = y2 - y1;
      const len2 = dx * dx + dy * dy || 1;
      const tt = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
      return Math.hypot(x - (x1 + tt * dx), y - (y1 + tt * dy));
    }),
  );
  const out: VilarejoTuft[] = [];
  let guard = 0;
  while (out.length < 64 && guard++ < 6000) {
    const x = 62 + rnd() * (MAP_W - 124);
    const y = 92 + rnd() * (MAP_H - 150);
    if (dirtAt(x, y) || houseAt(x, y)) continue;
    if (Math.hypot(x - ESCADA_CALABOUCO.x, y - ESCADA_CALABOUCO.y) < 52) continue;
    if (Math.hypot(x - 800, y - 980) < 84) continue; // portal ao sul
    if (fenceDist(x, y) < 20) continue;
    if (VILAREJO_TREES.some((tr) => Math.hypot(x - tr.x, y - tr.y) < 50)) continue;
    if (VILAREJO_FLOWERS.some((f) => Math.hypot(x - f.x, y - f.y) < 30)) continue;
    if (out.some((tu) => Math.hypot(x - tu.x, y - tu.y) < 66)) continue;
    out.push({
      x, y, variant: out.length % PAZ_TUFT_VARIANTS,
      s: 0.85 + rnd() * 0.38, phase: rnd() * Math.PI * 2,
      flip: rnd() < 0.5,
    });
  }
  return out;
})();

/** Árvore do Vilarejo da Paz top-down de verdade: copa elíptica
    vista de cima (textura verde da árvore que Cauã mandou, sem o
    tronco/raiz lateral que fazia ela flutuar), mais larga que
    alta e com a base larga achatada assentada na grama em
    (x, y), altura perto da do personagem. Sombra elipse escura
    colada embaixo da base — só a borda dela aparece ao redor da
    copa, prendendo a árvore no chão. Balanço de vento só
    desliza a copa de leve na horizontal, sem levantar a base
    (parado com "reduzir animações"). Pixel nítido, sem
    suavizar. Profundidade pela base: atrás da copa some, na
    frente aparece. */
export function drawVilarejoTree(
  ctx: Ctx, tree: VilarejoTree, t: number, calm: boolean,
) {
  const w = 88 * tree.s;
  const h = w * (64 / 96);
  ctx.save();
  /* sombra de contato: elipse escura larga colada embaixo da
     base, um pouco mais larga que a copa */
  ctx.fillStyle = "rgba(14,48,10,0.42)";
  ctx.beginPath();
  ctx.ellipse(tree.x, tree.y - 4 * tree.s, w * 0.47, 11 * tree.s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(10,38,8,0.40)";
  ctx.beginPath();
  ctx.ellipse(tree.x, tree.y - 3 * tree.s, w * 0.34, 7.5 * tree.s, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = arvoreTopdownPazImage();
  if (img.complete && img.naturalWidth > 0) {
    const sway = calm ? 0 : Math.sin(t * 1.15 + tree.x * 0.013 + tree.y * 0.007) * 0.7 * tree.s;
    ctx.translate(tree.x + sway, tree.y);
    if (tree.flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -w / 2, -h, w, h);
  }
  ctx.restore();
}

/** Matinho recortado pequeno, assentado no chão com sombrinha
    de contato na base, balançando com o vento: gira de leve ao
    redor da base, cada um na sua fase, discreto no campo.
    Sem colisão: dá para andar por cima. */
export function drawVilarejoTuft(
  ctx: Ctx, tuft: VilarejoTuft, t: number, calm: boolean,
) {
  const frame = PAZ_NATURE_FRAMES[`matinho_${tuft.variant % PAZ_TUFT_VARIANTS}`];
  if (!frame) return;
  const [sx, sy, sw, sh] = frame;
  const h = 20 * tuft.s;
  const w = h * (sw / sh);
  const img = naturezaPazImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.fillStyle = "rgba(16,44,10,0.20)";
  ctx.beginPath();
  ctx.ellipse(tuft.x, tuft.y + 1, w * 0.34, 3 * tuft.s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(tuft.x, tuft.y);
  if (!calm) {
    const gust = 0.6 + 0.4 * Math.sin(t * 0.7 - tuft.x * 0.004 + tuft.y * 0.002);
    ctx.rotate(Math.sin(t * 2.15 + tuft.phase) * 0.075 * gust);
  }
  if (tuft.flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h, w, h);
  ctx.restore();
}

/** Flor recortada do campo (azul ou amarela) bem pequenininha,
    pontinho assentado no chão na mesma resolução nítida do
    vídeo (perto do tamanho do recorte, sem esticar nem
    embaçar), com sombrinha de contato na base e balanço bem
    leve. Com `highlight` (quest das flores ativa e ainda falta
    dessa cor) ganha um anelzinho dourado pulsante no chão,
    maior que a florzinha, para continuar achável na coleta. */
export function drawVilarejoFlower(
  ctx: Ctx, flower: VilarejoFlower, t: number, calm: boolean, highlight: boolean,
) {
  const frame = PAZ_NATURE_FRAMES[`flor_${flower.color}_${flower.variant}`];
  if (!frame) return;
  const [sx, sy, sw, sh] = frame;
  const w = Math.max(12, sw * 0.78) * flower.s;
  const h = w * (sh / sw);
  ctx.save();
  ctx.fillStyle = "rgba(16,44,10,0.22)";
  ctx.beginPath();
  ctx.ellipse(flower.x, flower.y + 1, w * 0.36, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (highlight) {
    const pulse = calm ? 0.5 : (Math.sin(t * 4.2 + flower.x * 0.02) + 1) / 2;
    ctx.strokeStyle = `rgba(255,210,62,${0.6 + pulse * 0.4})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(flower.x, flower.y + 1, Math.max(12, w * 0.62) + pulse * 2.5, 6 + pulse * 1.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const img = naturezaPazImage();
  if (img.complete && img.naturalWidth > 0) {
    ctx.translate(flower.x, flower.y);
    if (!calm) ctx.rotate(Math.sin(t * 1.9 + flower.x * 0.017 + flower.y * 0.011) * 0.025);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h, w, h);
  }
  ctx.restore();
}

/* Floresta (a oeste do Vilarejo da Paz, sem portal: entra
   andando até a borda esquerda do vilarejo e volta andando
   até a borda direita daqui — gatilho no App.tsx). Mesma
   grama, árvores top-down assentadas e matinhos do Vilarejo
   da Paz, espalhados sem bloquear: faixa leste livre para
   chegar/sair pela borda, clareira do Pai livre no leste e
   espaço largo entre as copas para andar e lutar com os
   lobos sem ficar preso. */
export const FLORESTA_PAZ_TREES: VilarejoTree[] = [
  { x: 150, y: 150, s: 1.0 }, { x: 340, y: 120, s: 0.92, flip: true },
  { x: 700, y: 140, s: 1.05 }, { x: 900, y: 120, s: 0.9, flip: true },
  { x: 1250, y: 160, s: 1.0 }, { x: 180, y: 380, s: 0.9, flip: true },
  { x: 420, y: 320, s: 1.0 }, { x: 760, y: 380, s: 0.92 },
  { x: 980, y: 340, s: 0.95, flip: true }, { x: 1180, y: 360, s: 1.02, flip: true },
  { x: 1400, y: 300, s: 0.9 }, { x: 90, y: 700, s: 0.95, flip: true },
  { x: 300, y: 680, s: 1.0 }, { x: 620, y: 700, s: 0.9, flip: true },
  { x: 1050, y: 640, s: 1.05 }, { x: 150, y: 980, s: 0.92 },
  { x: 480, y: 980, s: 1.0, flip: true }, { x: 640, y: 880, s: 1.0 },
  { x: 850, y: 1020, s: 0.95 }, { x: 1180, y: 980, s: 1.0, flip: true },
  { x: 1250, y: 760, s: 0.95, flip: true }, { x: 1400, y: 980, s: 0.9 },
];
export const FLORESTA_PAZ_TUFTS: VilarejoTuft[] = (() => {
  const rnd = seeded(20261215);
  const out: VilarejoTuft[] = [];
  let guard = 0;
  while (out.length < 72 && guard++ < 6000) {
    const x = 62 + rnd() * (MAP_W - 124);
    const y = 92 + rnd() * (MAP_H - 150);
    if (x > 1220 && x < 1450 && y > 440 && y < 680) continue; // clareira do Pai
    if (Math.hypot(x - 1470, y - 470) < 46) continue; // placa da volta
    if (FLORESTA_PAZ_TREES.some((tr) => Math.hypot(x - tr.x, y - tr.y) < 50)) continue;
    if (out.some((tu) => Math.hypot(x - tu.x, y - tu.y) < 64)) continue;
    out.push({
      x, y, variant: out.length % PAZ_TUFT_VARIANTS,
      s: 0.9 + rnd() * 0.25, phase: rnd() * Math.PI * 2, flip: rnd() < 0.5,
    });
  }
  return out;
})();
/** Árvore da Floresta sólida igual à do vilarejo: elipse
    achatada no pé largo da copa top-down, sem atravessar. */
export function florestaPazCollides(x: number, y: number): boolean {
  for (const tree of FLORESTA_PAZ_TREES) {
    const dx = (x - tree.x) / (34 * tree.s);
    const dy = (y - (tree.y - 8 * tree.s)) / (16 * tree.s);
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

/* Região Oeste (nome provisório, só fase teste): região nova a
   oeste da Vila do Amanhecer, sem portal nenhum — entra andando
   até a borda esquerda da Vila e volta andando até a borda
   direita daqui (gatilhos no App.tsx), igual à Floresta do
   Vilarejo da Paz. Visual original: mesma grama e caminho de
   terra nas texturas do Vilarejo da Paz (o caminho continua a
   rua da Vila na altura y=560, com ramificação ao norte e outra
   ao sul), árvores top-down sólidas, matinhos, pedras e placa,
   tudo nas layers com Y-Sort e na grade de bloco 64 de sempre.
   (O teste de bloco 83x83 com os tiles do ZIP e a câmera bem
   afastada ficou guardado em backup fora do jogo, a pedido de
   Cauã, para ele tentar outra coisa a partir do original.)
   Agora viva (teste reversível): Ravi, o Explorador, na
   entrada com a quest da Trilha do Explorador, slimes ao
   norte, lobos ao sul, goblins guardando o baú no fim da
   trilha a oeste, flores, placas de objetivo e vaga-lumes. */
/** Caminho de terra da Região Oeste: faixa horizontal na altura
    da rua da Vila (y 470..650) com ramificação ao norte
    (x 600..690, até y=190) e ao sul (x 1095..1185, até y=930). */
export function oesteDirtAt(px: number, py: number): boolean {
  const original = (py > 470 && py < 650)
    || (px > 600 && px < 690 && py > 190 && py <= 470)
    || (px > 1095 && px < 1185 && py >= 650 && py < 930);
  /* pintura de terreno do editor manda sobre o caminho original */
  return trailDirtWithPaint("oeste", px, py, original);
}
export const OESTE_TREES: VilarejoTree[] = [
  { x: 150, y: 150, s: 1.0 }, { x: 360, y: 120, s: 0.92, flip: true },
  { x: 520, y: 180, s: 0.95 }, { x: 830, y: 140, s: 1.05 },
  { x: 1010, y: 170, s: 0.9, flip: true }, { x: 1290, y: 130, s: 1.0 },
  { x: 1470, y: 180, s: 0.92, flip: true }, { x: 220, y: 360, s: 0.95, flip: true },
  { x: 450, y: 330, s: 1.02 }, { x: 880, y: 340, s: 0.9 },
  { x: 1200, y: 320, s: 1.0, flip: true }, { x: 1420, y: 360, s: 0.95 },
  { x: 140, y: 790, s: 0.95, flip: true }, { x: 380, y: 830, s: 1.0 },
  { x: 640, y: 780, s: 0.92 }, { x: 900, y: 850, s: 1.05, flip: true },
  { x: 1330, y: 800, s: 0.95 }, { x: 1490, y: 760, s: 0.9, flip: true },
  { x: 240, y: 1000, s: 1.0 }, { x: 560, y: 990, s: 0.9, flip: true },
  { x: 830, y: 1010, s: 0.98 }, { x: 1240, y: 1000, s: 1.02, flip: true },
];
export const OESTE_TUFTS: VilarejoTuft[] = (() => {
  const rnd = seeded(20261216);
  const out: VilarejoTuft[] = [];
  let guard = 0;
  while (out.length < 64 && guard++ < 6000) {
    const x = 62 + rnd() * (MAP_W - 124);
    const y = 92 + rnd() * (MAP_H - 150);
    if (oesteDirtAt(x, y)) continue;
    if (Math.hypot(x - 1470, y - 470) < 46) continue; // placa da volta
    if (OESTE_TREES.some((tr) => Math.hypot(x - tr.x, y - tr.y) < 50)) continue;
    if (out.some((tu) => Math.hypot(x - tu.x, y - tu.y) < 64)) continue;
    out.push({
      x, y, variant: out.length % PAZ_TUFT_VARIANTS,
      s: 0.9 + rnd() * 0.25, phase: rnd() * Math.PI * 2, flip: rnd() < 0.5,
    });
  }
  return out;
})();
/* Flores da Região Oeste (mesma arte recortada do Vilarejo da
   Paz, ids próprios para não confundir com as de lá): enfeitam
   a trilha e marcam os trechos da quest do Ravi. Só cenário,
   sem catar — a quest dele é de monstros e do baú. */
const oesteFlowerSpots = (
  color: "azul" | "amarela", spots: [number, number][],
): VilarejoFlower[] => spots.map(([x, y], i) => ({
  id: `oeste-flor-${color}-${i + 1}`, color, x, y,
  variant: i % PAZ_FLOWER_VARIANTS[color],
  s: 0.92 + ((i * 37) % 5) * 0.045,
}));
export const OESTE_FLOWERS: VilarejoFlower[] = [
  ...oesteFlowerSpots("azul", [
    [1240, 440], [1080, 430], [820, 445], [560, 445],
    [430, 250], [720, 300], [980, 250], [1330, 260],
    [300, 700], [760, 720], [1020, 760], [1380, 700],
    [520, 920], [1180, 940],
  ]),
  ...oesteFlowerSpots("amarela", [
    [1160, 680], [900, 680], [640, 685], [380, 680],
    [260, 280], [580, 300], [900, 300], [1240, 290],
    [180, 700], [620, 760], [900, 780], [1280, 740],
    [380, 940], [980, 1000],
  ]),
];

/** Baú do fim da trilha, a oeste: os goblins guardam ele.
    Abrir uma vez por personagem (save no App.tsx) dá o
    Escudo de Ferro e ouro; depois fica aberto no mapa. */
export const OESTE_CHEST = { x: 170, y: 560 };

/* ---------- expansão da trilha (teste reversível) ----------
   Oeste ganha duas regiões ligadas pelas bordas, sem portal:
   Aldeia do Rio a oeste (vila nova com casas e NPCs) e
   Campos Dourados ao norte (trigo, esqueletos e o baú
   final), e a Aldeia liga por cima nos Campos, fechando o
   circuito. Mesma grama/terra/árvores do Oeste. */
export function aldeiaDirtAt(px: number, py: number): boolean {
  return trailDirtWithPaint("aldeia", px, py,
    (py > 470 && py < 650) || (px > 700 && px < 900));
}
export function camposDirtAt(px: number, py: number): boolean {
  return trailDirtWithPaint("campos", px, py,
    (px > 600 && px < 790) || (py > 500 && py < 650));
}
export const ALDEIA_TREES: VilarejoTree[] = [
  { x: 120, y: 420, s: 0.95 }, { x: 940, y: 180, s: 1.0, flip: true },
  { x: 1180, y: 420, s: 0.95 }, { x: 1480, y: 180, s: 0.9, flip: true },
  { x: 130, y: 980, s: 1.0 }, { x: 620, y: 1010, s: 0.92, flip: true },
  { x: 1450, y: 980, s: 0.95 }, { x: 1120, y: 1010, s: 0.9 },
];
export const CAMPOS_TREES: VilarejoTree[] = [
  { x: 180, y: 180, s: 1.0 }, { x: 420, y: 300, s: 0.92, flip: true },
  { x: 1020, y: 220, s: 1.0 }, { x: 1400, y: 320, s: 0.95, flip: true },
  { x: 240, y: 820, s: 0.95, flip: true }, { x: 480, y: 980, s: 1.0 },
  { x: 1450, y: 950, s: 0.92 }, { x: 1050, y: 420, s: 0.9, flip: true },
];
const trailTufts = (seed: number, dirt: (x: number, y: number) => boolean, trees: VilarejoTree[]): VilarejoTuft[] => {
  const rnd = seeded(seed);
  const out: VilarejoTuft[] = [];
  let guard = 0;
  while (out.length < 56 && guard++ < 6000) {
    const x = 62 + rnd() * (MAP_W - 124);
    const y = 92 + rnd() * (MAP_H - 150);
    if (dirt(x, y)) continue;
    if (trees.some((tr) => Math.hypot(x - tr.x, y - tr.y) < 50)) continue;
    if (out.some((tu) => Math.hypot(x - tu.x, y - tu.y) < 64)) continue;
    out.push({ x, y, variant: out.length % PAZ_TUFT_VARIANTS, s: 0.9 + rnd() * 0.25, phase: rnd() * Math.PI * 2, flip: rnd() < 0.5 });
  }
  return out;
};
export const ALDEIA_TUFTS = trailTufts(20261217, aldeiaDirtAt, ALDEIA_TREES);
export const CAMPOS_TUFTS = trailTufts(20261218, camposDirtAt, CAMPOS_TREES);
export const ALDEIA_FLOWERS: VilarejoFlower[] = [
  ...oesteFlowerSpots("azul", [[620, 440], [980, 440], [300, 680], [1240, 680]]).map((f) => ({ ...f, id: `aldeia-${f.id}` })),
  ...oesteFlowerSpots("amarela", [[760, 440], [460, 680], [1100, 680], [1380, 440]]).map((f) => ({ ...f, id: `aldeia-${f.id}` })),
];
export const CAMPOS_FLOWERS: VilarejoFlower[] = [
  ...oesteFlowerSpots("azul", [[520, 440], [880, 440], [340, 700], [1240, 700]]).map((f) => ({ ...f, id: `campos-${f.id}` })),
  ...oesteFlowerSpots("amarela", [[460, 240], [940, 300], [700, 720], [1340, 460]]).map((f) => ({ ...f, id: `campos-${f.id}` })),
];
export const ALDEIA_CHEST = { x: 1420, y: 300 };
export const CAMPOS_CHEST = { x: 800, y: 185 };
export const TRAIL_CHESTS: Partial<Record<AreaId, { x: number; y: number }>> = {
  oeste: OESTE_CHEST, aldeia: ALDEIA_CHEST, campos: CAMPOS_CHEST,
};

/* Props dos ZIPs de Cauã espalhados pela trilha: acampamento
   do Ravi (barraca, fogueira, banco, barril), árvores
   verde/de outono, arbustos, girassóis, pedras com musgo,
   trigo dos Campos e o poço da Aldeia. Sólidos colidem num
   círculo na base; girassol/trigo são baixos, anda por cima. */
export interface TrailProp { area: AreaId; img: string; x: number; y: number; w: number; solid: number; tall?: boolean }
export const TRAIL_PROPS: TrailProp[] = [
  { area: "oeste", img: oesteBarracaUrl, x: 1405, y: 712, w: 112, solid: 40, tall: true },
  { area: "oeste", img: oesteFogueiraUrl, x: 1305, y: 712, w: 78, solid: 26 },
  { area: "oeste", img: oesteBancoUrl, x: 1238, y: 706, w: 74, solid: 24 },
  { area: "oeste", img: oesteBarrilUrl, x: 1472, y: 700, w: 54, solid: 22 },
  { area: "oeste", img: oesteArvoreVerdeUrl, x: 960, y: 418, w: 122, solid: 26, tall: true },
  { area: "oeste", img: oesteArvoreOutonoUrl, x: 700, y: 800, w: 116, solid: 26, tall: true },
  { area: "oeste", img: oesteArbustoUrl, x: 860, y: 438, w: 66, solid: 20 },
  { area: "oeste", img: oesteArbustoUrl, x: 1085, y: 712, w: 66, solid: 20 },
  { area: "oeste", img: oesteGirassoisUrl, x: 600, y: 712, w: 58, solid: 0 },
  { area: "oeste", img: oesteGirassoisUrl, x: 1225, y: 438, w: 58, solid: 0 },
  { area: "oeste", img: oestePedraMusgoUrl, x: 420, y: 770, w: 78, solid: 28 },
  { area: "aldeia", img: oestePocoUrl, x: 800, y: 430, w: 92, solid: 34, tall: true },
  { area: "aldeia", img: oesteBancoUrl, x: 700, y: 700, w: 74, solid: 24 },
  { area: "aldeia", img: oesteBarrilUrl, x: 920, y: 700, w: 54, solid: 22 },
  { area: "aldeia", img: oesteArvoreVerdeUrl, x: 1240, y: 820, w: 122, solid: 26, tall: true },
  { area: "aldeia", img: oesteArvoreOutonoUrl, x: 360, y: 430, w: 116, solid: 26, tall: true },
  { area: "aldeia", img: oesteArbustoUrl, x: 1080, y: 440, w: 66, solid: 20 },
  { area: "aldeia", img: oesteGirassoisUrl, x: 560, y: 712, w: 58, solid: 0 },
  { area: "aldeia", img: oesteFogueiraUrl, x: 800, y: 820, w: 78, solid: 26 },
  { area: "campos", img: oesteBarracaUrl, x: 1265, y: 782, w: 112, solid: 40, tall: true },
  { area: "campos", img: oesteFogueiraUrl, x: 1165, y: 782, w: 78, solid: 26 },
  { area: "campos", img: oesteBancoUrl, x: 1098, y: 776, w: 74, solid: 24 },
  { area: "campos", img: oesteArvoreOutonoUrl, x: 300, y: 430, w: 116, solid: 26, tall: true },
  { area: "campos", img: oesteArvoreVerdeUrl, x: 1300, y: 220, w: 122, solid: 26, tall: true },
  { area: "campos", img: oestePedraMusgoUrl, x: 980, y: 860, w: 78, solid: 28 },
  { area: "campos", img: oesteArbustoUrl, x: 880, y: 720, w: 66, solid: 20 },
  ...[180, 300, 420].flatMap((x) => [760, 880, 1000].map((y) => (
    { area: "campos" as AreaId, img: oesteTrigoUrl, x, y, w: 104, solid: 0 }
  ))),
  ...[1020, 1140, 1260, 1380].flatMap((x) => [180, 300].map((y) => (
    { area: "campos" as AreaId, img: oesteTrigoUrl, x, y, w: 104, solid: 0 }
  ))),
  { area: "campos", img: oesteGirassoisUrl, x: 520, y: 720, w: 58, solid: 0 },
  { area: "campos", img: oesteGirassoisUrl, x: 920, y: 470, w: 58, solid: 0 },
];
const trailPropImgs = new Map<string, HTMLImageElement>();
/** Prop da trilha assentado pela base (o sprite 83x83 já traz
    a sombrinha dele embaixo; ancora a base no chão, sem
    flutuar, no tamanho proporcional pedido). */
export function drawTrailProp(ctx: Ctx, prop: TrailProp) {
  let img = trailPropImgs.get(prop.img);
  if (!img) { img = new Image(); img.src = prop.img; trailPropImgs.set(prop.img, img); }
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, prop.x - prop.w / 2, prop.y - prop.w, prop.w, prop.w);
  ctx.restore();
}
/* ---------- editor completo da trilha (Oeste/Aldeia/Campos) ----------
   Tudo que existe nas três regiões tem id estável e pode ser
   selecionado, movido e apagado pelo editor (trail-editor.ts
   guarda as edições deste aparelho); o catálogo adiciona coisa
   nova com a arte que já existe. Desenho, colisão, interação e
   minimapa leem as listas "edited" daqui, então a edição vale
   na hora em tudo — e restaurar o original é só limpar as
   edições. Quest/save do personagem não são tocados: baú, NPC
   e mob movidos continuam sendo os mesmos (mesmo id/flag). */
export const trailTreeId = (area: TrailAreaId, i: number) => `${area}-arvore-${i}`;
export const trailTuftId = (area: TrailAreaId, i: number) => `${area}-matinho-${i}`;
export const trailPropId = (area: TrailAreaId, i: number) => `${area}-prop-${i}`;
export const trailRockId = (area: TrailAreaId, i: number) => `${area}-pedra-${i}`;
export const trailSignId = (area: TrailAreaId, i: number) => `${area}-placa-${i}`;
export const trailChestId = (area: TrailAreaId) => `${area}-bau`;

const trailTreesOf = (area: TrailAreaId): VilarejoTree[] =>
  area === "oeste" ? OESTE_TREES : area === "aldeia" ? ALDEIA_TREES : CAMPOS_TREES;
const trailTuftsOf = (area: TrailAreaId): VilarejoTuft[] =>
  area === "oeste" ? OESTE_TUFTS : area === "aldeia" ? ALDEIA_TUFTS : CAMPOS_TUFTS;
const trailFlowersOf = (area: TrailAreaId): VilarejoFlower[] =>
  area === "oeste" ? OESTE_FLOWERS : area === "aldeia" ? ALDEIA_FLOWERS : CAMPOS_FLOWERS;

/** Árvore antiga do Oeste que a composta substitui com o teste
    ligado: some do desenho/colisão/seleção nesse modo (quem
    representa ela no editor é a árvore composta). */
const isCompoundReplacedTree = (area: TrailAreaId, tree: VilarejoTree) =>
  area === "oeste" && tree.x === OESTE_OLD_TREE_POS.x && tree.y === OESTE_OLD_TREE_POS.y;

export function editedTrailTrees(area: TrailAreaId): VilarejoTree[] {
  const compoundOn = isCompoundTreeTestEnabled();
  return trailTreesOf(area).flatMap((tree, i) => {
    if (compoundOn && isCompoundReplacedTree(area, tree)) return [];
    const pos = editedTrailPos(trailTreeId(area, i), tree.x, tree.y);
    return pos.removed ? [] : [{ ...tree, x: pos.x, y: pos.y }];
  });
}
export function editedTrailTufts(area: TrailAreaId): VilarejoTuft[] {
  return trailTuftsOf(area).flatMap((tuft, i) => {
    const pos = editedTrailPos(trailTuftId(area, i), tuft.x, tuft.y);
    return pos.removed ? [] : [{ ...tuft, x: pos.x, y: pos.y }];
  });
}
export function editedTrailFlowers(area: TrailAreaId): VilarejoFlower[] {
  return trailFlowersOf(area).flatMap((flower) => {
    const pos = editedTrailPos(flower.id, flower.x, flower.y);
    return pos.removed ? [] : [{ ...flower, x: pos.x, y: pos.y }];
  });
}
/** Nome de cada prop dos ZIPs, para o editor mostrar o que é. */
export function trailPropLabel(prop: TrailProp): string {
  if (prop.img === oestePocoUrl) return "Poço";
  if (prop.img === oesteBarracaUrl) return "Barraca";
  if (prop.img === oesteFogueiraUrl) return "Fogueira";
  if (prop.img === oesteBancoUrl) return "Banco";
  if (prop.img === oesteBarrilUrl) return "Barril";
  if (prop.img === oesteArvoreVerdeUrl) return "Árvore verde";
  if (prop.img === oesteArvoreOutonoUrl) return "Árvore de outono";
  if (prop.img === oesteArbustoUrl) return "Arbusto de frutinhas";
  if (prop.img === oesteGirassoisUrl) return "Girassóis";
  if (prop.img === oestePedraMusgoUrl) return "Pedra com musgo";
  if (prop.img === oesteTrigoUrl) return "Trigo";
  return "Objeto";
}
export function editedTrailProps(area: TrailAreaId): TrailProp[] {
  return TRAIL_PROPS.flatMap((prop, i) => {
    if (prop.area !== area) return [];
    const pos = editedTrailPos(trailPropId(area, i), prop.x, prop.y);
    return pos.removed ? [] : [{ ...prop, x: pos.x, y: pos.y }];
  });
}
/** Casa editada: a âncora do editor é o centro da base dela. */
export function editedTrailHouses(area: TrailAreaId): House[] {
  return AREAS[area].houses.flatMap((house) => {
    const pos = editedTrailPos(house.id, house.x + house.w / 2, house.y + house.h);
    return pos.removed ? [] : [{
      ...house, x: pos.x - house.w / 2, y: pos.y - house.h,
    }];
  });
}
export function editedTrailRocks(area: TrailAreaId): Rock[] {
  return AREAS[area].rocks.flatMap((rock, i) => {
    const pos = editedTrailPos(trailRockId(area, i), rock.x, rock.y);
    return pos.removed ? [] : [{ ...rock, x: pos.x, y: pos.y }];
  });
}
export function editedTrailSigns(area: TrailAreaId): (Sign & { id: string })[] {
  return AREAS[area].signs.flatMap((sign, i) => {
    const id = trailSignId(area, i);
    const pos = editedTrailPos(id, sign.x, sign.y);
    return pos.removed ? [] : [{ ...sign, id, x: pos.x, y: pos.y }];
  });
}
/** Baú da região na posição editada, ou null se apagado. */
export function editedTrailChest(area: TrailAreaId): { x: number; y: number } | null {
  const chest = TRAIL_CHESTS[area];
  if (!chest) return null;
  const pos = editedTrailPos(trailChestId(area), chest.x, chest.y);
  return pos.removed ? null : { x: pos.x, y: pos.y };
}

/** Catálogo do editor: o que dá para adicionar, com nome. */
export const TRAIL_CATALOG: { kind: TrailCatalogKind; label: string }[] = [
  { kind: "arvore", label: "Árvore" },
  { kind: "arvore-verde", label: "Árvore verde" },
  { kind: "arvore-outono", label: "Árvore de outono" },
  { kind: "arbusto", label: "Arbusto" },
  { kind: "pedra", label: "Pedra" },
  { kind: "pedra-musgo", label: "Pedra com musgo" },
  { kind: "flor-azul", label: "Flor azul" },
  { kind: "flor-amarela", label: "Flor amarela" },
  { kind: "matinho", label: "Matinho" },
  { kind: "girassois", label: "Girassóis" },
  { kind: "trigo", label: "Trigo" },
  { kind: "placa", label: "Placa" },
  { kind: "cerca", label: "Cerca" },
  { kind: "casa", label: "Casa" },
  { kind: "poco", label: "Poço" },
  { kind: "barraca", label: "Barraca" },
  { kind: "fogueira", label: "Fogueira" },
  { kind: "banco", label: "Banco" },
  { kind: "barril", label: "Barril" },
  { kind: "galinha", label: "Galinha" },
  { kind: "slime", label: "Slime" },
  { kind: "lobo", label: "Lobo" },
  { kind: "goblin", label: "Goblin" },
  { kind: "esqueleto", label: "Esqueleto" },
  { kind: "fantasma", label: "Fantasma da Trilha" },
  { kind: "vampiro", label: "Vampiro do Oeste" },
];
export const trailCatalogLabel = (kind: TrailCatalogKind): string =>
  TRAIL_CATALOG.find((c) => c.kind === kind)?.label ?? "Objeto";

/** Prop do catálogo (arte dos ZIPs) na base (x, y), ou null se
    o tipo não é prop (árvore top-down, pedra, flor, casa...). */
export function trailCatalogProp(
  kind: TrailCatalogKind, area: TrailAreaId, x: number, y: number,
): TrailProp | null {
  const base = { area, x, y };
  switch (kind) {
    case "arvore-verde": return { ...base, img: oesteArvoreVerdeUrl, w: 122, solid: 26, tall: true };
    case "arvore-outono": return { ...base, img: oesteArvoreOutonoUrl, w: 116, solid: 26, tall: true };
    case "arbusto": return { ...base, img: oesteArbustoUrl, w: 66, solid: 20 };
    case "pedra-musgo": return { ...base, img: oestePedraMusgoUrl, w: 78, solid: 28 };
    case "girassois": return { ...base, img: oesteGirassoisUrl, w: 58, solid: 0 };
    case "trigo": return { ...base, img: oesteTrigoUrl, w: 104, solid: 0 };
    case "poco": return { ...base, img: oestePocoUrl, w: 92, solid: 34, tall: true };
    case "barraca": return { ...base, img: oesteBarracaUrl, w: 112, solid: 40, tall: true };
    case "fogueira": return { ...base, img: oesteFogueiraUrl, w: 78, solid: 26 };
    case "banco": return { ...base, img: oesteBancoUrl, w: 74, solid: 24 };
    case "barril": return { ...base, img: oesteBarrilUrl, w: 54, solid: 22 };
    default: return null;
  }
}
/** Casa do catálogo (mesma top-down das casas da Aldeia) com a
    base centrada em (x, y). */
export const trailCatalogHouse = (id: string, x: number, y: number): House => ({
  id, kind: "casa", name: "Casa", seed: 909, art: "topdown",
  x: x - 130, y: y - 220, w: 260, h: 220,
  roof: "#c22e24", wall: "#f3dfc2", door: 0.535,
});
/** Casas adicionadas pelo catálogo numa região. */
export const addedTrailHouses = (area: TrailAreaId): House[] =>
  addedTrailObjects(area)
    .filter((a) => a.kind === "casa")
    .map((a) => trailCatalogHouse(a.id, a.x, a.y));

/** Um objeto selecionável do editor: âncora na base (x, y),
    meia-largura e altura do toque, nome para a barra. */
export interface TrailEditable {
  id: string;
  area: TrailAreaId;
  /** categoria para a prévia fantasma: arvore/matinho/flor-azul/
      flor-amarela/prop/casa/pedra/placa/bau ou o tipo do catálogo */
  kind: string;
  label: string;
  x: number;
  y: number;
  removed: boolean;
  hitR: number;
  hitTop: number;
  added: boolean;
  prop?: TrailProp;
  house?: House;
}

/** Caminho de terra original (sem a pintura do editor), para
    pintar de volta ao original limpar a pintura daquele bloco. */
export function trailOriginalDirt(area: TrailAreaId, x: number, y: number): boolean {
  if (area === "oeste") {
    return (y > 470 && y < 650)
      || (x > 600 && x < 690 && y > 190 && y <= 470)
      || (x > 1095 && x < 1185 && y >= 650 && y < 930);
  }
  if (area === "aldeia") return (y > 470 && y < 650) || (x > 700 && x < 900);
  return (x > 600 && x < 790) || (y > 500 && y < 650);
}

/** Todo o cenário selecionável de uma região da trilha (NPCs,
    monstros, galinhas e os compostos entram pelo App, que é
    quem guarda as entidades deles). Removido continua na lista
    marcado, para dar para colocar de volta. */
export function trailEditableScenery(area: TrailAreaId): TrailEditable[] {
  const out: TrailEditable[] = [];
  const compoundOn = isCompoundTreeTestEnabled();
  const push = (
    id: string, kind: string, label: string, x: number, y: number,
    hitR: number, hitTop: number, added = false,
    extra?: { prop?: TrailProp; house?: House },
  ) => {
    const pos = added ? { x, y, removed: false } : editedTrailPos(id, x, y);
    out.push({
      id, area, kind, label, x: pos.x, y: pos.y, removed: pos.removed,
      hitR, hitTop, added,
      prop: extra?.prop ? { ...extra.prop, x: pos.x, y: pos.y } : undefined,
      house: extra?.house
        ? { ...extra.house, x: pos.x - extra.house.w / 2, y: pos.y - extra.house.h }
        : undefined,
    });
  };
  trailTreesOf(area).forEach((tree, i) => {
    if (compoundOn && isCompoundReplacedTree(area, tree)) return;
    push(trailTreeId(area, i), "arvore", `Árvore ${i + 1}`, tree.x, tree.y, 46, 72);
  });
  trailTuftsOf(area).forEach((tuft, i) => {
    push(trailTuftId(area, i), "matinho", `Matinho ${i + 1}`, tuft.x, tuft.y, 24, 28);
  });
  trailFlowersOf(area).forEach((flower) => {
    const n = flower.id.split("-").pop() ?? "";
    push(flower.id, `flor-${flower.color}`, `Flor ${flower.color} ${n}`, flower.x, flower.y, 22, 26);
  });
  const propCounts = new Map<string, number>();
  TRAIL_PROPS.forEach((prop, i) => {
    if (prop.area !== area) return;
    const label = trailPropLabel(prop);
    const n = (propCounts.get(label) ?? 0) + 1;
    propCounts.set(label, n);
    push(trailPropId(area, i), "prop", n > 1 ? `${label} ${n}` : label,
      prop.x, prop.y, Math.max(26, prop.w / 2), prop.w, false, { prop });
  });
  AREAS[area].houses.forEach((house) => {
    push(house.id, "casa", house.name, house.x + house.w / 2, house.y + house.h,
      house.w / 2, house.h, false, { house });
  });
  AREAS[area].rocks.forEach((rock, i) => {
    push(trailRockId(area, i), "pedra", `Pedra ${i + 1}`, rock.x, rock.y, 36, 46);
  });
  AREAS[area].signs.forEach((sign, i) => {
    push(trailSignId(area, i), "placa", `Placa ${i + 1}`, sign.x, sign.y, 30, 56);
  });
  const chest = TRAIL_CHESTS[area];
  if (chest) push(trailChestId(area), "bau", "Baú do tesouro", chest.x, chest.y, 40, 56);
  for (const a of addedTrailObjects(area)) {
    if (a.kind === "galinha" || a.kind === "slime" || a.kind === "lobo"
      || a.kind === "goblin" || a.kind === "esqueleto" || a.kind === "fantasma"
      || a.kind === "vampiro") continue; // entidade, pelo App
    const prop = trailCatalogProp(a.kind, area, a.x, a.y);
    const hitR = a.kind === "casa" ? 130 : prop ? Math.max(26, prop.w / 2)
      : a.kind === "arvore" ? 46 : a.kind === "cerca" ? 36 : 30;
    const hitTop = a.kind === "casa" ? 220 : prop ? prop.w
      : a.kind === "arvore" ? 72 : a.kind === "placa" ? 56 : 40;
    push(a.id, a.kind, `${trailCatalogLabel(a.kind)} (novo)`, a.x, a.y, hitR, hitTop, true,
      { prop: prop ?? undefined, house: a.kind === "casa" ? trailCatalogHouse(a.id, a.x, a.y) : undefined });
  }
  return out;
}

/** Colisão de um objeto adicionado pelo catálogo (casa e cerca
    incluídas; flor/matinho/placa/galinha/mob não bloqueiam
    aqui — mob e galinha são entidades, com corpo próprio). */
function addedTrailCollides(obj: TrailAddedObject, x: number, y: number): boolean {
  const prop = trailCatalogProp(obj.kind, obj.area, obj.x, obj.y);
  if (prop) {
    return prop.solid > 0 && Math.hypot(x - prop.x, y - (prop.y - 6)) < prop.solid;
  }
  if (obj.kind === "arvore") {
    const dx = (x - obj.x) / 34;
    const dy = (y - (obj.y - 8)) / 16;
    return dx * dx + dy * dy < 1;
  }
  if (obj.kind === "pedra") return Math.hypot(x - obj.x, y - obj.y) < 24;
  if (obj.kind === "cerca") {
    return Math.abs(y - obj.y) < 10 && x > obj.x - 34 && x < obj.x + 34;
  }
  if (obj.kind === "casa") {
    const r = 14;
    return houseCollisionRects(trailCatalogHouse(obj.id, obj.x, obj.y))
      .some((rect) => x + r > rect.x && x - r < rect.x + rect.w
        && y > rect.y && y < rect.y + rect.h);
  }
  return false;
}

/** Colisão das regiões da trilha valendo o editor: árvores
    top-down, props sólidos, baú e objetos adicionados, todos na
    posição editada; removido não colide. Casas (originais e
    adicionadas) colidem no worldCollides do App, igual às
    outras áreas. */
export function trailCollides(areaId: AreaId, x: number, y: number): boolean {
  if (!isTrailArea(areaId)) return false;
  for (const tree of editedTrailTrees(areaId)) {
    const dx = (x - tree.x) / (34 * tree.s);
    const dy = (y - (tree.y - 8 * tree.s)) / (16 * tree.s);
    if (dx * dx + dy * dy < 1) return true;
  }
  for (const prop of editedTrailProps(areaId)) {
    if (prop.solid <= 0) continue;
    if (Math.hypot(x - prop.x, y - (prop.y - 6)) < prop.solid) return true;
  }
  for (const obj of addedTrailObjects(areaId)) {
    if (addedTrailCollides(obj, x, y)) return true;
  }
  const chest = editedTrailChest(areaId);
  return !!chest && Math.hypot(x - chest.x, y - chest.y) < 30;
}

/** Região Oeste: a colisão da trilha (árvores/props/baú/
    adicionados na posição editada) mais os objetos compostos
    na posição do editor deles — árvore só no pé do tronco,
    pedra só no pé da pedra grande; removido não colide. A
    pedra vale sempre (o interruptor do OPTION é só da árvore)
    e a árvore antiga some do lugar dela com o teste ligado,
    mesmo se a composta for movida. */
export function oesteCollides(x: number, y: number): boolean {
  const compoundOn = isCompoundTreeTestEnabled();
  const compoundTree = compoundOn ? placedCompoundObject("arvore") : null;
  if (compoundTree && compoundCollides(compoundTree, x, y)) return true;
  const compoundRock = placedCompoundObject("pedra");
  if (compoundRock && compoundCollides(compoundRock, x, y)) return true;
  return trailCollides("oeste", x, y);
}

/* Colisão acompanha a cerca fina: faixa estreita sobre a linha
   do trecho, sem sobra nas pontas (passagens e portal livres).
   A árvore é sólida na base larga da copa top-down, igual ao
   vídeo: elipse achatada (vista de cima) acompanhando o pé da
   copa assentado na grama, então não dá para atravessar a
   árvore — encostando, o movimento desliza ao redor dela
   (moveEntity) e a profundidade pela base deixa passar atrás
   e na frente da copa sem entrar nela. */
export function vilarejoCollides(x: number, y: number): boolean {
  for (const [x1, y1, x2, y2] of VILAREJO_FENCE_SEGMENTS) {
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);
    if (x1 === x2) {
      if (Math.abs(x - x1) < 10 && y > top - 4 && y < bottom + 4) return true;
    } else if (Math.abs(y - y1) < 10 && x > x1 - 4 && x < x2 + 4) {
      return true;
    }
  }
  for (const tree of VILAREJO_TREES) {
    const dx = (x - tree.x) / (34 * tree.s);
    const dy = (y - (tree.y - 8 * tree.s)) / (16 * tree.s);
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

/** Interior do cercado em T do Vilarejo da Paz (barra de cima
    + pé do T até o portal). Os slimes da quest da moça moram
    fora do cercado: o movimento deles é bloqueado aqui para
    não entrarem pelas passagens laterais vagando ou
    perseguindo o herói — quem sai pelas pontas é o jogador. */
export function vilarejoInsideFence(x: number, y: number): boolean {
  return (x > 320 && x < 1280 && y > 210 && y < 710) ||
    (x > 680 && x < 920 && y >= 710 && y < 1030);
}

let cercaPazImg: HTMLImageElement | null = null;
/** Cercado do Vilarejo da Paz, menor e mais fino (correção de
    Cauã: um pedaço passava por cima do outro e estava muito
    largo). Mesma cerca recortada da folha dele, agora montada
    estaca por estaca: o recorte de UMA estaca inteira (ponta,
    corpo e travessa atravessando) repete em quantidade exata
    para o comprimento do trecho — encaixe justo, sem sobrepor,
    sem sobra nas pontas/cantos e com a travessa contínua. Na
    vertical repete a MESMA estaca inteira, com a ponta visível
    em cada repetição e a mesma finura da horizontal (correção
    do bug em que só o corpo liso repetia e virava um poste
    esticado sem estacas). O trecho vertical é desenhado em
    pedaços para a profundidade, mas a grade das estacas é
    calculada no trecho inteiro (segmentTop/segmentBottom) e
    recortada no pedaço, para a ponta não deformar nem
    desencontrar nas emendas. Redução com suavização para a
    resolução ficar limpa. Profundidade pela base. */
export function drawVilarejoFence(
  ctx: Ctx, x1: number, y1: number, x2: number, y2: number,
  segmentTop?: number, segmentBottom?: number,
) {
  const horizontal = y1 === y2;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!cercaPazImg) {
    cercaPazImg = new Image();
    cercaPazImg.src = cercaPazUrl;
  }
  ctx.fillStyle = "rgba(20,12,6,0.2)";
  if (horizontal) ctx.fillRect(x1, y1 + 2, length, 5);
  else ctx.fillRect(x1 - 6, Math.min(y1, y2) + 2, 15, length);
  if (!cercaPazImg.complete || cercaPazImg.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (horizontal) {
    /* estacas finas (~17px) e baixas (34px, na cintura do herói),
       número exato para fechar o trecho de ponta a ponta */
    const count = Math.max(1, Math.round(length / 17.5));
    const unitW = length / count;
    for (let i = 0; i < count; i++) {
      ctx.drawImage(
        cercaPazImg, 50, 0, 43, 121,
        x1 + i * unitW, y1 - 30, unitW, 34,
      );
    }
  } else {
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);
    /* estaca inteira (mesmo recorte e mesmo tamanho da
       horizontal: ~16px de largura por ~34px de altura)
       repetindo de ponta em ponta pelo trecho inteiro, em
       quantidade exata para fechar sem sobra no canto, na
       passagem e do lado do portal */
    const segTop = segmentTop ?? top;
    const segBottom = segmentBottom ?? bottom;
    const segLength = Math.max(1, segBottom - segTop);
    const count = Math.max(1, Math.round(segLength / 34));
    const unitH = segLength / count;
    ctx.beginPath();
    ctx.rect(x1 - 9, top, 18, length);
    ctx.clip();
    for (let i = 0; i < count; i++) {
      const py = segTop + i * unitH;
      if (py + unitH <= top || py >= bottom) continue;
      ctx.drawImage(
        cercaPazImg, 50, 0, 43, 121,
        x1 - 8, py, 16, unitH,
      );
    }
  }
  ctx.restore();
}

const N = (
  frame: number, x: number, y: number, w: number,
  collision?: number, flip?: boolean,
): NatureProp => ({ frame, x, y, w, collision, flip });

/* Floresta no mesmo estilo recortado: canteiros nas bordas do caminho,
   salgueiro na margem do lago e frutífera no canto leste, sem mudar
   missões, monstros, ervas nem saídas. */
const florestaNature: NatureProp[] = [
  N(22, 220, 482, 52), N(13, 420, 482, 56), N(24, 620, 482, 52),
  N(17, 1020, 482, 56), N(23, 1220, 482, 52),
  N(12, 220, 638, 56), N(21, 360, 638, 52), N(16, 620, 638, 56),
  N(24, 1020, 638, 52), N(14, 1220, 638, 56),
  N(18, 632, 258, 54), N(15, 928, 258, 54),
  N(22, 665, 250, 50), N(24, 895, 250, 50),
  N(5, 1005, 772, 104, 12), N(9, 1390, 820, 96, 12),
  N(31, 180, 900, 78, 24), N(39, 1420, 300, 66), N(37, 240, 180, 62),
  N(45, 1460, 980, 58), N(56, 700, 940, 46),
];

export const AREAS: Record<AreaId, AreaDef> = {
  vila: {
    id: "vila",
    name: "Vila do Amanhecer",
    houses: vilaHouses,
    /* Praça/vila sem árvores por enquanto: Cauã achou as recortadas
       não bacanas e vai mandar o modelo do jeito certo depois.
       Sem árvores = sem desenho, sem colisão de tronco e sem copa
       no minimapa. A Floresta Verde mantém as árvores dela. */
    trees: [],
    /* Praça/vila totalmente limpa por enquanto: sem arbustos,
       flores, canteiros nem matinhos — só o chão de folhas e o chão de
       pedra, até Cauã mandar o modelo do jeito certo. */
    decor: [],
    rocks: [{ x: 1500, y: 880, s: 1.2 }, { x: 1460, y: 240, s: 0.9 }],
    nature: [],
    portals: [
      { x: 1545, y: 560, to: "floresta", tx: 110, ty: 560, label: "Floresta Verde" },
      /* portal de mudança de região ao norte da rua da praça
         (recorte da imagem que Cauã mandou): andando em direção a
         ele a partir da vila entra nas Regiões do Mamaco; a placa
         acima do portal mostra o nome e o aviso na tela confirma
         ao entrar. Chegada lá ao norte do portal de volta, livre
         da escada dele. */
      { x: 800, y: 130, to: "mamaco", tx: 800, ty: 900, label: "Regiões do Mamaco", art: "regiao" },
      /* portal do vilarejo inicial no fim sul da rua de pedra da
         praça, sem ocupar o lado esquerdo: andando para sul em
         direção a ele atravessa para a região nova do vilarejo,
         chegando ao norte do portal de volta de lá. */
      { x: 800, y: 1020, to: "vilarejo", tx: 800, ty: 880, label: "Vilarejo da Paz", art: "regiao" },
    ],
    nodes: [],
    /* Sem placas/postes de placa na praça por enquanto (modelo novo
       vem depois); as plaquinhas de nome das casas continuam. */
    signs: [],
  },
  /* Vilarejo da Paz: região nova separada, onde o personagem
     novo nasce na primeira vez. Base limpa recomeçada do zero:
     grama, caminho básico de terra em T, portal ao sul para a
     Vila do Amanhecer, cercado de madeira no contorno em T e as
     duas casas top-down dentro do cercado, onde ficavam as
     anteriores, a moça das quests no caminho e os slimes dela
     fora do cercado, ao redor do vilarejo inteiro (laterais,
     norte e sul, ver SPAWNS).
     Grama nova da textura de Cauã (mesma resolução nítida da
     terra, ondulação de vento), árvores recortadas poucas e
     espalhadas fora do cercado sem empatar o andar, matinhos
     balançando e flores azuis/amarelas pelo campo para a
     segunda quest dela (VILAREJO_TREES/TUFTS/FLOWERS acima). */
  vilarejo: {
    id: "vilarejo",
    name: "Vilarejo da Paz",
    houses: vilarejoHouses,
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      /* portal de volta ao sul do caminho de terra: andando em
         direção a ele atravessa para a Vila do Amanhecer,
         chegando ao norte do portal de lá, na rua da praça */
      { x: 800, y: 980, to: "vila", tx: 800, ty: 900, label: "Vila do Amanhecer", art: "regiao" },
      /* escada de pedra entre as duas casas: andar até ela
         desce automaticamente para o Calabouço, sem botão
         (gatilho no App.tsx, como a boca da masmorra) */
      { x: ESCADA_CALABOUCO.x, y: ESCADA_CALABOUCO.y, to: "calabouco", tx: CALABOUCO_ENTRY.x, ty: CALABOUCO_ENTRY.y, label: "Calabouço", art: "escada" },
    ],
    nodes: [],
    /* sem portal na borda esquerda: andando até a borda do
       mapa atravessa para a Floresta (gatilho no App.tsx);
       a placa só avisa o caminho */
    signs: [{ x: 84, y: 420, text: "Floresta: ande até a borda esquerda do mapa, fora do cercado, e você atravessa para lá. Cuidado com os lobos!" }],
  },
  /* Floresta: região nova a oeste do Vilarejo da Paz, sem
     portal nenhum — entra andando até a borda esquerda do
     vilarejo e volta andando até a borda direita daqui
     (gatilhos no App.tsx). Mesma grama do vilarejo, árvores
     top-down sólidas espalhadas sem bloquear, o Pai na
     clareira do leste com a quest das 20 peles de lobo e os
     lobos espalhados pela floresta (ver SPAWNS). Não é a
     Floresta Verde da Vila do Amanhecer, que continua igual. */
  "floresta-paz": {
    id: "floresta-paz",
    name: "Floresta",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [],
    nodes: [],
    signs: [{ x: 1470, y: 470, text: "Vilarejo da Paz: ande até a borda direita do mapa e você atravessa de volta para lá." }],
  },
  /* Região Oeste (nome provisório, só fase teste): a oeste da
     Vila do Amanhecer, sem portal — entra andando até a borda
     esquerda da Vila (a rua de pedra continua como caminho de
     terra aqui, na mesma altura y=560, com ramificações norte
     e sul) e volta andando até a borda direita daqui
     (gatilhos no App.tsx). Árvores top-down e matinhos em
     OESTE_TREES/OESTE_TUFTS; aqui as pedras e a placa da volta. */
  oeste: {
    id: "oeste",
    name: "Região Oeste",
    houses: [],
    trees: [],
    decor: [],
    rocks: [
      { x: 645, y: 150, s: 1.0 }, { x: 1140, y: 975, s: 1.0 },
      { x: 300, y: 250, s: 0.8 }, { x: 1080, y: 260, s: 0.9 },
      { x: 480, y: 900, s: 0.85 }, { x: 1420, y: 950, s: 0.9 },
      { x: 90, y: 950, s: 0.75 }, { x: 1520, y: 300, s: 0.8 },
    ],
    nature: [],
    portals: [],
    nodes: [],
    signs: [
      { x: 1470, y: 470, text: "Trilha do Explorador! Fale com o Ravi aqui na entrada: ele tem uma quest com recompensa. Vila do Amanhecer: borda direita do mapa, sem portal." },
      { x: 745, y: 425, text: "Trecho norte: slimes pulando na grama. Chegue perto que a luta começa sozinha — eles dropam clava, anel roxo e poções!" },
      { x: 1035, y: 705, text: "Trecho sul: lobos rondando os campos. Eles mordem forte, leve poção! Drop de equipamento de vez em quando." },
      { x: 300, y: 455, text: "Fim da trilha: goblins guardam um baú de tesouro a oeste. Derrote os três e abra o baú!" },
    ],
  },
  /* Aldeia do Rio: vila nova a oeste da Região Oeste (entra
     andando até a borda esquerda de lá, volta pela borda
     direita daqui; por cima liga nos Campos Dourados).
     Casas top-down, poço na praça, Mira/Tobé/Nia morando
     aqui, galinhas, e goblins/slimes/lobos nos arredores
     com um baú guardado a nordeste. */
  aldeia: {
    id: "aldeia",
    name: "Aldeia do Rio",
    houses: [
      { id: "aldeia-casa-1", kind: "casa", name: "Casa da Aldeia do Rio", seed: 909, art: "topdown", x: 150, y: 160, w: 260, h: 220, roof: "#c22e24", wall: "#f3dfc2", door: 0.535 },
      { id: "aldeia-casa-2", kind: "casa", name: "Casa da Mira", seed: 1010, art: "paz", x: 430, y: 130, w: 207, h: 250, roof: "#c22e24", wall: "#f3dfc2", door: 0.622 },
      { id: "aldeia-casa-3", kind: "casa", name: "Casa da Aldeia do Rio", seed: 1111, art: "topdown", flip: true, x: 980, y: 160, w: 260, h: 220, roof: "#c22e24", wall: "#eed9b8", door: 0.465 },
      { id: "aldeia-casa-4", kind: "casa", name: "Casa do Tobé", seed: 1212, art: "topdown", flip: true, x: 190, y: 730, w: 260, h: 220, roof: "#c22e24", wall: "#f6e3c4", door: 0.465 },
      { id: "aldeia-casa-5", kind: "casa", name: "Casa da Aldeia do Rio", seed: 1313, art: "topdown", x: 1040, y: 730, w: 260, h: 220, roof: "#c22e24", wall: "#f3dfc2", door: 0.535 },
    ],
    trees: [], decor: [], rocks: [{ x: 1330, y: 760, s: 0.9 }, { x: 240, y: 300, s: 0.8 }],
    nature: [], portals: [], nodes: [],
    signs: [
      { x: 1470, y: 470, text: "Aldeia do Rio! A Mira fica na praça, perto do poço — ela precisa de ajuda. Região Oeste: borda direita. Campos Dourados: borda de cima." },
      { x: 800, y: 690, text: "Praça da Aldeia do Rio. Poço, fogueira e banco para descansar. Cuidado: goblins e slimes rondam os arredores!" },
      { x: 1330, y: 420, text: "Baú da aldeia a nordeste, guardado por goblins. Quem abrir fica com o tesouro!" },
    ],
  },
  /* Campos Dourados: ao norte da Região Oeste (sobe pela
     ramificação norte da trilha e atravessa a borda de cima;
     volta descendo pela borda de baixo, e a borda esquerda
     liga na Aldeia do Rio). Trigo, girassóis, lobos, goblins
     e esqueletos guardando o baú final ao norte; o Sábio
     Lino acampa a sudeste. */
  campos: {
    id: "campos",
    name: "Campos Dourados",
    houses: [], trees: [], decor: [],
    rocks: [{ x: 520, y: 860, s: 0.9 }, { x: 1420, y: 620, s: 0.85 }],
    nature: [], portals: [], nodes: [],
    signs: [
      { x: 860, y: 1010, text: "Campos Dourados! Região Oeste: desça pela borda de baixo. Aldeia do Rio: borda esquerda. O Sábio Lino acampa a sudeste." },
      { x: 860, y: 470, text: "Esqueletos guardam um baú de tesouro ao norte, no fim do caminho. Leve poções e equipamento bom!" },
      { x: 1080, y: 700, text: "Acampamento do Sábio Lino. Ele conhece o segredo dos Campos Dourados." },
    ],
  },
  /* Calabouço: interior de pedra escura embaixo do Vilarejo
     da Paz. Entra descendo a escada entre as casas e sai
     subindo a escada de degraus de pedra na parede norte da
     sala (recorte próprio de Cauã, mesmo tamanho proporcional
     da entrada, base no encontro da parede com o chão e sem
     placa de nome), de volta entre as casas. Sem slimes por
     enquanto: os da quest da moça ficam fora do cercado do
     vilarejo (ver SPAWNS). */
  calabouco: {
    id: "calabouco",
    name: "Calabouço",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      { x: 816, y: 304, to: "vilarejo", tx: CALABOUCO_EXIT_FRONT.x, ty: CALABOUCO_EXIT_FRONT.y, label: "Vilarejo da Paz", art: "escada" },
    ],
    nodes: [],
    signs: [],
  },
  floresta: {
    id: "floresta",
    name: "Floresta Verde",
    houses: [],
    trees: scatterTrees(42, 50, (x, y) =>
      Math.abs(y - 560) < 88 || (x > 695 && x < 865 && y < 625) ||
      Math.hypot(x - 1180, y - 820) < 198 || x < 175 || x > 1400 ||
      [[360, 760], [980, 430], [1240, 350], [560, 210], [1330, 940],
       [430, 640], [900, 700], [1080, 520], [620, 330], [1280, 700], [300, 300],
      ].some(([px2, py2]) => Math.hypot(x - (px2 ?? 0), y - (py2 ?? 0)) < 86),
      ["frondosa", "frondosa", "frondosa", "pinheiro", "pinheiro", "seca"],
      [
        { x: 642, y: 178, s: 1.3, tone: "#176b34", kind: "pinheiro", seed: 7201, frame: 4 },
        { x: 924, y: 178, s: 1.24, tone: "#176b34", kind: "pinheiro", seed: 7202, frame: 4 },
        { x: 250, y: 470, s: 1.16, tone: "#1e7a3c", kind: "frondosa", seed: 7203, frame: 0 },
        { x: 1360, y: 452, s: 1.2, tone: "#27a04b", kind: "frondosa", seed: 7204, frame: 11 },
      ]),
    decor: scatterDecor(77, 96, ["arbusto", "arbusto", "flores", "grama", "grama", "cogumelos", "toco", "tronco"], (x, y) =>
      Math.abs(y - 560) < 62 || (x > 700 && x < 860 && y < 620) ||
      Math.hypot(x - 1180, y - 820) < 176 || x < 120 || x > 1460 ||
      Math.hypot(x - 55, y - 560) < 105 || Math.hypot(x - 780, y - 70) < 130 ||
      [[360, 760], [980, 430], [1240, 350], [560, 210], [1330, 940],
       [430, 640], [900, 700], [1080, 520], [620, 330], [1280, 700], [300, 300],
      ].some(([px2, py2]) => Math.hypot(x - (px2 ?? 0), y - (py2 ?? 0)) < 74)),
    rocks: [{ x: 420, y: 300, s: 1 }, { x: 1050, y: 260, s: 1.3 }, { x: 600, y: 900, s: 0.9 }, { x: 1350, y: 620, s: 1 }],
    nature: florestaNature,
    portals: [
      { x: 55, y: 560, to: "vila", tx: 1480, ty: 560, label: "Vila do Amanhecer" },
      { x: 780, y: 70, to: "caverna", tx: 800, ty: 1020, label: "Caverna do Cristal" },
    ],
    nodes: [
      { id: "erva1", kind: "erva", x: 368, y: 752 },
      { id: "erva2", kind: "erva", x: 1008, y: 432 },
      { id: "erva3", kind: "erva", x: 1264, y: 368 },
      { id: "erva4", kind: "erva", x: 560, y: 240 },
      { id: "erva5", kind: "erva", x: 1328, y: 944 },
    ],
    signs: [
      { x: 200, y: 500, text: "Floresta Verde. Ervas douradas brilham entre as árvores." },
      { x: 730, y: 170, text: "Ao norte, a entrada da Caverna do Cristal. Leve poções!" },
    ],
  },
  /* Regiões do Mamaco, ao norte da Vila do Amanhecer (pedido do
     LeoBR de dentro do jogo). O cenário é o da imagem que Cauã
     mandou, recortado dela mesma (MAMACO_DIRT/MAMACO_PROPS abaixo):
     grama verde viva, entrada de caverna de pedra com duas tochas
     no canto superior esquerdo, caminho e manchas de terra marrom,
     árvores redondas, arbustos, capim, flores e rochas cinza.
     Substitui o visual limpo anterior (sem lago nem mirante).
     O portal azul de volta à vila fica livre ao sul; a boca da
     caverna é a entrada da Masmorra do Mamaco (andando para cima
     em direção a ela entra automaticamente). Sem itens coletáveis novos,
     para o inventário seguir só com o que o herói realmente obteve
     nas missões/lojas/drops de sempre. */
  mamaco: {
    id: "mamaco",
    name: "Regiões do Mamaco",
    houses: [],
    /* árvores/rochas/arbustos/flores/capim vêm dos recortes do
       cenário (MAMACO_PROPS), não das listas genéricas */
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      { x: 800, y: 1050, to: "vila", tx: 800, ty: 215, label: "Vila do Amanhecer", art: "regiao" },
      /* boca da caverna: entrada da masmorra. O gatilho é andar
         para cima em direção a ela (App.tsx), sem botão; aqui só
         fica a placa com o nome e o destino no minimapa. */
      { x: 185, y: 205, to: "masmorra", tx: 796, ty: 761, label: "Masmorra do Mamaco", art: "masmorra" },
    ],
    nodes: [],
    signs: [
      { x: 925, y: 975, text: "Regiões do Mamaco. A Masmorra do Mamaco fica no canto noroeste: é só andar em direção à boca da caverna, com as tochas acesas. A Vila do Amanhecer fica ao sul, pelo portal azul." },
      { x: 455, y: 255, text: "Masmorra do Mamaco. Cuidado, cara: os monstros daqui de fora batem bem mais forte que os da floresta! Goblin, esqueleto, slimes, aranha, morcego, lobo, javali... e um golem enorme guarda o caminho de terra." },
    ],
  },
  caverna: {
    id: "caverna",
    name: "Caverna do Cristal",
    houses: [],
    trees: [],
    /* plantas/cristais menores longe dos móveis do salão gótico, do
       círculo ritual, do tapete do corredor e dos pontos da missão */
    decor: scatterDecor(99, 34, ["planta-sombria", "planta-sombria", "cristais", "cogumelos"], (x, y) =>
      ((x - 800) / 292) ** 2 + ((y - 600) / 198) ** 2 < 1 ||
      (Math.abs(x - 800) < 155 && y > 730) || (Math.abs(x - 800) < 118 && y < 470) ||
      CAVE_PROPS.some((p) => Math.hypot(x - p.x, y - p.y) < 82) ||
      CAVE_FLOOR.some((p) => p.kind !== "circulo-ritual" && Math.hypot(x - p.x, y - p.y) < 58) ||
      [[260, 180], [880, 240], [1240, 760], [430, 1010], [1420, 420],
       [480, 520], [1085, 652], [1180, 380], [640, 820], [800, 210], [800, 1065],
      ].some(([px2, py2]) => Math.hypot(x - (px2 ?? 0), y - (py2 ?? 0)) < 82)),
    rocks: [
      { x: 482, y: 338, s: 1.3 }, { x: 1122, y: 302, s: 1.3 },
      { x: 478, y: 768, s: 1.3 }, { x: 1128, y: 858, s: 1.3 },
    ],
    nature: [],
    portals: [{ x: 800, y: 1065, to: "floresta", tx: 780, ty: 170, label: "Floresta Verde" }],
    nodes: [
      { id: "cristal1", kind: "cristal", x: 240, y: 176 },
      { id: "cristal2", kind: "cristal", x: 880, y: 240 },
      { id: "cristal3", kind: "cristal", x: 1264, y: 752 },
      { id: "cristal4", kind: "cristal", x: 496, y: 944 },
      { id: "cristal5", kind: "cristal", x: 1392, y: 432 },
    ],
    signs: [{ x: 800, y: 960, text: "Salão Gótico da Caverna do Cristal. Biblioteca a oeste, cripta a leste... e algo enorme se mexe ao fundo, diante do trono." }],
  },
  /* Masmorra do Mamaco: interior da caverna das Regiões do
     Mamaco, reproduzindo o cenário da imagem que Cauã mandou
     (paredes de rocha roxa, chão de terra, cristais azuis/roxos,
     cachoeiras e lagos, tochas, suportes de madeira, ponte,
     trilhos com carrinho, acampamento e círculo mágico). A
     imagem entra inteira como base do mapa, sem deformar
     (drawMasmorra/masmorraCollides abaixo); entra pela boca da
     caverna e sai andando para baixo pelo portão de madeira
     com duas tochas, de volta às Regiões do Mamaco. */
  masmorra: {
    id: "masmorra",
    name: "Masmorra do Mamaco — Seção 1",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      { x: 796, y: 798, to: "mamaco", tx: 185, ty: 258, label: "Regiões do Mamaco", art: "masmorra" },
      /* portal azul lá em cima: pisar nele transporta para a
         segunda seção, chegando perto do portão de baixo dela */
      { x: MASMORRA_PORTAL_AZUL.x, y: MASMORRA_PORTAL_AZUL.y, to: "masmorra2", tx: 796, ty: 761, label: "Seção 2", art: "portal-azul" },
    ],
    nodes: [],
    signs: [],
  },
  /* Segunda seção da Masmorra do Mamaco: cópia da primeira, com
     o mesmo cenário, tamanho proporcional, colisões, ponte e
     minimapa. Chega pelo portal azul da primeira seção, perto do
     portão de baixo; sair andando para baixo pelo portão volta
     para a primeira seção, também perto do portão de baixo dela
     (chão aberto — nunca no platô do portal, onde Cauã ficava
     preso). O portal de cima daqui é VERMELHO (círculo mágico da
     imagem de Cauã) e leva à terceira seção. Aqui moram os
     Lobos Cristalinos e os Morcegos da Caverna espalhados
     (SPAWNS abaixo); a primeira seção continua sem mob. */
  masmorra2: {
    id: "masmorra2",
    name: "Masmorra do Mamaco — Seção 2",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      { x: 796, y: 798, to: "masmorra", tx: MASMORRA_CHEGADA.x, ty: MASMORRA_CHEGADA.y, label: "Seção 1", art: "masmorra" },
      /* portal VERMELHO lá em cima (círculo mágico da imagem de
         Cauã, deitado no chão): pisar nele leva à terceira seção */
      { x: MASMORRA_PORTAL_AZUL.x, y: MASMORRA_PORTAL_AZUL.y, to: "masmorra3", tx: 796, ty: 761, label: "Seção 3", art: "portal-vermelho" },
    ],
    nodes: [],
    signs: [],
  },
  /* Terceira e última seção da Masmorra do Mamaco: cópia do
     mesmo cenário das outras, mas SEM portal lá em cima (acabou:
     o círculo mágico some e o chão daquele canto fica normal) e
     com os Golems de Pedra espalhados (SPAWNS abaixo). Chega
     pelo portal vermelho da segunda seção, perto do portão de
     baixo; sair andando para baixo pelo portão volta para a
     segunda seção, também perto do portão de baixo dela (chão
     aberto — nunca no platô do portal vermelho, onde Cauã
     ficava preso sem conseguir descer). */
  masmorra3: {
    id: "masmorra3",
    name: "Masmorra do Mamaco — Seção 3",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [
      { x: 796, y: 798, to: "masmorra2", tx: MASMORRA_CHEGADA.x, ty: MASMORRA_CHEGADA.y, label: "Seção 2", art: "masmorra" },
    ],
    nodes: [],
    signs: [],
  },
  /* Interior da Taverna do Tom: salão simples de chão de madeira
     com balcão e mesas só como cenário por enquanto — sem
     espadas, machados nem loja; isso vem depois. Entra pela
     porta da casinha azul e sai pela porta do fundo do salão. */
  taverna: {
    id: "taverna",
    name: "Taverna do Tom",
    houses: [],
    trees: [],
    decor: [],
    rocks: [],
    nature: [],
    portals: [],
    nodes: [],
    signs: [],
  },
};

/* Salão da taverna nas coordenadas do mapa: paredes ao redor,
   porta de saída no meio da parede sul, balcão ao norte e mesas
   no meio. Herói e Cauã jr andam lá dentro nas 4 direções e por
   toque, desviando do balcão e das mesas. */
export const TAVERN_ROOM = { x: 460, y: 170, w: 680, h: 760 };
export const TAVERN_DOOR = { x: 800, y: 905 };
export const TAVERN_ENTRY = { x: 800, y: 845 };
export const TAVERN_EXIT_FRONT = { x: 495, y: 356 };

/** Colisão do interior vazio (a taverna vai ser refeita do zero,
    devagar, com Cauã; por enquanto a porta só avisa que está
    sendo preparada e ninguém entra). */
export function tavernCollides(x: number, y: number): boolean {
  const r = 14;
  const room = TAVERN_ROOM;
  return x < room.x + 34 + r || x > room.x + room.w - 34 - r ||
    y < room.y + 118 + r || y > room.y + room.h - 30 - r;
}

export interface NpcDef {
  id: string; name: string; role: string; x: number; y: number;
  appearance: Appearance; beard?: boolean; apron?: boolean; hat?: string; small?: boolean;
  /** região onde o NPC mora (sem campo = Vila do Amanhecer) */
  area?: AreaId;
}

export const NPCS: NpcDef[] = [
  /* moça do Vilarejo da Paz, recortada da folha que Cauã mandou
     (atlas-npc-moca.png, frente/costas/esquerda/direita, ver
     npcs.ts): fica no caminho de terra perto das casas e da
     escada, passeia por ali, vira para o herói quando ele
     chega perto e dá a primeira quest do vilarejo — "Mate 20
     slimes" fora do cercado, saindo pelas passagens laterais
     (fluxo no App.tsx) */
  { id: "moca", name: "Lume", role: "Guardiã do Vilarejo da Paz", x: 688, y: 560, area: "vilarejo", apron: true, appearance: { gender: "feminino", hair: "#a0522d", outfit: "#8a4a2b", vocation: "mago" } },
  /* Pai, na clareira do leste da Floresta (a oeste do
     Vilarejo da Paz): quest de pegar 20 peles de lobo dos
     lobos da floresta, com ?/! pulando e Despedida! no
     diálogo igual aos outros NPCs (fluxo no App.tsx) */
  { id: "pai", name: "Pai", role: "Caçador da Floresta", x: 1328, y: 560, area: "floresta-paz", beard: true, appearance: { gender: "masculino", hair: "#3a2410", outfit: "#4a6741", vocation: "guerreiro" } },
  /* Ravi, o Explorador, no acampamento da entrada da Região
     Oeste: quest da Trilha do Explorador (slimes ao norte,
     lobos ao sul, goblins e o baú a oeste), com ?/! pulando
     igual aos outros NPCs (fluxo no App.tsx) */
  { id: "ravi", name: "Ravi", role: "Explorador da Trilha do Oeste", x: 1328, y: 624, area: "oeste", appearance: { gender: "masculino", hair: "#2b1a0e", outfit: "#0f766e", vocation: "guerreiro" } },
  { id: "mira", name: "Mira", role: "Guardiã da Aldeia do Rio", x: 816, y: 624, area: "aldeia", apron: true, appearance: { gender: "feminino", hair: "#7a2e1d", outfit: "#c2571b", vocation: "mago" } },
  { id: "tobe", name: "Tobé", role: "Ferreiro da Aldeia do Rio", x: 560, y: 688, area: "aldeia", beard: true, appearance: { gender: "masculino", hair: "#241611", outfit: "#5a4632", vocation: "guerreiro" } },
  { id: "nia", name: "Nia", role: "Criança da Aldeia do Rio", x: 944, y: 624, area: "aldeia", small: true, appearance: { gender: "feminino", hair: "#2b1a0e", outfit: "#2ea86a", vocation: "guerreiro" } },
  { id: "lino", name: "Sábio Lino", role: "Guardião dos Campos Dourados", x: 1200, y: 688, area: "campos", beard: true, appearance: { gender: "masculino", hair: "#e8e8f0", outfit: "#7a5a1e", vocation: "mago" } },
  { id: "anciao", name: "Ancião Teobaldo", role: "Guardião do Cristal da Praça", x: 816, y: 432, beard: true, appearance: { gender: "masculino", hair: "#e8e8f0", outfit: "#5b4a8a", vocation: "mago" } },
  { id: "lina", name: "Lina", role: "Vendedora da loja", x: 944, y: 624, apron: true, appearance: { gender: "feminino", hair: "#b03a2e", outfit: "#2ea86a", vocation: "guerreiro" } },
  { id: "tom", name: "Tom", role: "Dono da taverna", x: 688, y: 368, appearance: { gender: "masculino", hair: "#3a2410", outfit: "#8a5a2b", vocation: "guerreiro" } },
  { id: "mika", name: "Mika", role: "Criança da vila", x: 752, y: 688, small: true, appearance: { gender: "feminino", hair: "#e56aa0", outfit: "#f2d16b", vocation: "mago" } },
];

export type MonsterType =
  | "slime" | "lobo" | "goblin" | "morcego" | "esqueleto" | "golem"
  /* monstros das Regiões do Mamaco, recortados da folha que Cauã
     mandou (atlas-monstros-mamaco.png), com os nomes da folha */
  | "goblin-guerreiro" | "esqueleto-mamaco" | "slime-verde" | "slime-azul"
  | "aranha" | "morcego-mamaco" | "lobo-mamaco" | "javali" | "golem-mamaco"
  /* Aranha das Pedras e Lodo Cristalino da primeira seção da
     masmorra, recortados das folhas que Cauã mandou
     (atlas-aranha-pedras.png / atlas-lodo-cristalino.png) */
  | "aranha-pedras" | "lodo-cristalino"
  /* Lobo Cristalino e Morcego da Caverna da segunda seção da
     masmorra, recortados das folhas que Cauã mandou
     (atlas-lobo-cristalino.png / atlas-morcego-caverna.png) */
  | "lobo-cristalino" | "morcego-caverna"
  /* Golem de Pedra da terceira seção da masmorra, recortado da
     folha que Cauã mandou (atlas-golem-pedra.png) */
  | "golem-pedra"
  /* slime verde de fora do cercado do Vilarejo da Paz,
     recortado da folha que Cauã mandou (atlas-slime-paz.png:
     IDLE/WALK/RUN+ATTACK/JUMP); mesmos números do Slime Verde
     da floresta, que continua com o desenho dele */
  | "slime-paz"
  /* Guardião do Calabouço: o cara das chamas roxas da folha
     que Cauã mandou (atlas-guardiao.png: andando nas quatro
     direções, parado, ataque, levando dano, aura e efeitos
     extras recortados, sem redesenhar). Um único, no fundo
     do Calabouço. Não é o chefão da missão do Ancião (boss),
     é o guardião do tesouro: flag própria (guardian) para
     tamanho/alcance de chefe sem mexer nas missões. */
  | "guardiao"
  /* Fantasma da Trilha: mob original em layers (fantasma-oeste.ts:
     aura, cauda, braços, manto, capuz, rosto e gema separados),
     nas quatro direções, para testar o sistema de layers na
     Região Oeste. Arte desenhada do zero para o Vale — nenhum
     JPG de outro jogo entra aqui. */
  | "fantasma-oeste"
  /* Assassino e Orc das sprites revisadas do ZIP: monstros
     novos dos Campos Dourados, depois do esqueleto na
     progressão da área final da trilha */
  | "assassino" | "orc"
  /* Vampiros do Oeste: os três do ZIP que Cauã mandou
     (free-vampire-4-direction-pixel-character-sprite-pack,
     folhas originais em vampiro-oeste.ts: idle/andar/ataque
     com magia de sangue/dano/morte nas quatro direções) —
     capa verde, capa azul e capa vermelha, um de cada na
     Região Oeste */
  | "vampiro-verde" | "vampiro-azul" | "vampiro-vermelho";

/* Balanceamento de XP (pedido de Cauã: estava upando rápido
   demais): slime/lobo iniciais valem bem menos e os demais mobs
   acompanham, para nenhum mob sozinho pular nível. A curva de
   nível em App.tsx (xpNext) cresce de forma progressiva, então
   cada nível pede mais abates que o anterior. Ouro, dano e HP
   não mudam. */
export const MONSTERS: Record<MonsterType, { name: string; hp: number; atk: number; critAtk?: number; fleeChance?: number; xp: number; gold: number; boss?: boolean; guardian?: boolean }> = {
  slime: { name: "Slime Verde", hp: 30, atk: 6, xp: 8, gold: 8 },
  "slime-paz": { name: "Slime Verde", hp: 30, atk: 6, xp: 8, gold: 8 },
  /* atk 13: a mordida do lobo tem que doer de verdade no herói
     (antes 9 virava 2-5 depois de nível/defesa e nem parecia
     que ele atacava) */
  lobo: { name: "Lobo da Floresta", hp: 44, atk: 13, xp: 14, gold: 12 },
  goblin: { name: "Goblin Saqueador", hp: 56, atk: 11, xp: 20, gold: 22 },
  morcego: { name: "Morcego da Caverna", hp: 48, atk: 12, xp: 24, gold: 16 },
  esqueleto: { name: "Esqueleto de Cristal", hp: 78, atk: 15, xp: 36, gold: 30 },
  golem: { name: "Golem de Cristal", hp: 230, atk: 17, xp: 120, gold: 220, boss: true },
  /* Regiões do Mamaco: a pedido de Cauã, todos os monstros
     dessa região dão 30 de dano básico e 60 no crítico, e
     fugir deles é bem mais difícil (25% de chance, contra
     72% nos monstros comuns) — bem mais fortes e perigosos
     que os monstros das áreas iniciais. HP, XP e ouro
     continuam variando por monstro.
     O golem daqui não é chefão de missão: respawna e não
     mexe nas missões. */
  "slime-verde": { name: "Slime (Verde)", hp: 70, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 35, gold: 35 },
  "slime-azul": { name: "Slime (Azul)", hp: 85, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 45, gold: 45 },
  "morcego-mamaco": { name: "Morcego", hp: 90, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 55, gold: 55 },
  aranha: { name: "Aranha", hp: 105, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 65, gold: 65 },
  "lobo-mamaco": { name: "Lobo", hp: 115, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 75, gold: 70 },
  javali: { name: "Javali", hp: 140, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 90, gold: 85 },
  "goblin-guerreiro": { name: "Goblin (Guerreiro)", hp: 130, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 100, gold: 110 },
  "esqueleto-mamaco": { name: "Esqueleto", hp: 160, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 120, gold: 130 },
  "golem-mamaco": { name: "Golem", hp: 300, atk: 30, critAtk: 60, fleeChance: 0.25, xp: 200, gold: 300 },
  /* Primeira seção da masmorra: a mais leve da dungeon, abaixo
     da segunda seção, sem variação nem redução, fugir difícil
     (25%). Drop de arma/armadura pela tabela da masmorra
     (App.tsx: 20% de cair, raridade empurrada para cima). */
  "lodo-cristalino": { name: "Lodo Cristalino", hp: 140, atk: 30, critAtk: 50, fleeChance: 0.25, xp: 95, gold: 110 },
  "aranha-pedras": { name: "Aranha das Pedras", hp: 170, atk: 40, critAtk: 65, fleeChance: 0.25, xp: 115, gold: 140 },
  /* Segunda seção da masmorra: dano intermediário entre os mobs
     da primeira seção e o Golem de Pedra (100/150), sem variação
     nem redução, fugir difícil (25%). Drop pela tabela da
     masmorra, como os outros mobs das seções. */
  "morcego-caverna": { name: "Morcego da Caverna", hp: 190, atk: 45, critAtk: 70, fleeChance: 0.25, xp: 130, gold: 160 },
  "lobo-cristalino": { name: "Lobo Cristalino", hp: 260, atk: 60, critAtk: 90, fleeChance: 0.25, xp: 170, gold: 220 },
  /* Golem de Pedra (terceira seção): a pedido de Cauã, 100 de
     dano básico e 150 no crítico, sem variação nem redução
     (mesma regra dos monstros com critAtk). Chefe de
     masmorra no drop: 80% de arma/armadura de raridade alta,
     além dos 25% exclusivos da Espada de Gelo Mítica. */
  "golem-pedra": { name: "Golem de Pedra", hp: 420, atk: 100, critAtk: 150, fleeChance: 0.25, xp: 260, gold: 350 },
  /* Guardião do Calabouço (pedido de Cauã): dano básico de
     1000, no mínimo — 1000 no golpe normal e 1500 no crítico,
     sem variação nem redução de defesa (mesma regra dos
     monstros com critAtk). HP alto de chefe e um único na
     sala; quem entra curioso no nível baixo cai num golpe só,
     como os dois avisos da escada preparam. Drop de chefe
     do Calabouço: um equipamento garantido e 35% de cair um
     segundo — os dois só Lendário ou Divino, incluindo as
     espadas novas dessas raridades (App.tsx). */
  guardiao: { name: "Guardião do Calabouço", hp: 10000, atk: 1000, critAtk: 1500, xp: 800, gold: 1000, guardian: true },
  /* Fantasma da Trilha (Oeste): entre o goblin e o esqueleto —
     flutua, persegue e ataca com as garras; drop comum de
     equipamento pela tabela de monstro comum. */
  "fantasma-oeste": { name: "Fantasma da Trilha", hp: 64, atk: 12, xp: 28, gold: 26 },
  /* Assassino e Orc (sprites revisadas): degrau acima do
     Esqueleto de Cristal dos Campos, abaixo dos monstros do
     Mamaco — dano comum, sem crítico fixo */
  assassino: { name: "Assassino", hp: 92, atk: 17, xp: 48, gold: 55 },
  orc: { name: "Orc Brutamontes", hp: 150, atk: 20, xp: 75, gold: 80 },
  /* Vampiros do Oeste: degrau acima do Fantasma da Trilha e
     do Esqueleto, perto do Assassino dos Campos — a magia de
     sangue bate forte, mas sem crítico fixo; drop pela tabela
     forte (App.tsx), respawn de 15s como os outros do Oeste */
  "vampiro-verde": { name: "Vampiro de Capa Verde", hp: 88, atk: 16, xp: 44, gold: 52 },
  "vampiro-azul": { name: "Vampiro de Capa Azul", hp: 88, atk: 16, xp: 44, gold: 52 },
  "vampiro-vermelho": { name: "Vampiro de Capa Vermelha", hp: 88, atk: 16, xp: 44, gold: 52 },
};

export interface MonsterSpawn { type: MonsterType; area: AreaId; x: number; y: number }

export const SPAWNS: MonsterSpawn[] = [
  { type: "slime", area: "floresta", x: 430, y: 640 },
  { type: "slime", area: "floresta", x: 900, y: 700 },
  { type: "lobo", area: "floresta", x: 1080, y: 520 },
  { type: "lobo", area: "floresta", x: 620, y: 330 },
  { type: "goblin", area: "floresta", x: 1280, y: 700 },
  { type: "goblin", area: "floresta", x: 300, y: 300 },
  { type: "morcego", area: "caverna", x: 480, y: 520 },
  { type: "morcego", area: "caverna", x: 1085, y: 652 },
  { type: "esqueleto", area: "caverna", x: 1180, y: 380 },
  { type: "esqueleto", area: "caverna", x: 640, y: 820 },
  { type: "golem", area: "caverna", x: 800, y: 210 },
  /* Regiões do Mamaco: os nove monstros da folha de Cauã
     espalhados pelo cenário novo, longe do portal de entrada/volta
     (800,1050; chegada em 800,950) e fora da colisão da caverna,
     das árvores e das rochas, sem bloquear a passagem. O golem
     guarda o caminho de terra que sai da caverna. */
  { type: "slime-verde", area: "mamaco", x: 390, y: 990 },
  { type: "slime-azul", area: "mamaco", x: 610, y: 790 },
  { type: "morcego-mamaco", area: "mamaco", x: 420, y: 545 },
  { type: "morcego-mamaco", area: "mamaco", x: 1240, y: 1010 },
  { type: "aranha", area: "mamaco", x: 760, y: 350 },
  { type: "aranha", area: "mamaco", x: 1330, y: 500 },
  { type: "lobo-mamaco", area: "mamaco", x: 1240, y: 300 },
  { type: "lobo-mamaco", area: "mamaco", x: 1180, y: 760 },
  { type: "javali", area: "mamaco", x: 330, y: 660 },
  { type: "javali", area: "mamaco", x: 1260, y: 860 },
  { type: "goblin-guerreiro", area: "mamaco", x: 500, y: 520 },
  { type: "goblin-guerreiro", area: "mamaco", x: 1170, y: 620 },
  { type: "esqueleto-mamaco", area: "mamaco", x: 930, y: 285 },
  { type: "esqueleto-mamaco", area: "mamaco", x: 1210, y: 170 },
  { type: "golem-mamaco", area: "mamaco", x: 520, y: 330 },
  /* Masmorra do Mamaco: na primeira seção, Aranhas das Pedras e
     Lodos Cristalinos espalhados pelo salão, plataformas e
     acampamento. Na segunda seção, Lobos Cristalinos e Morcegos
     da Caverna nos mesmos pontos seguros. Todos longe da
     chegada/portão de baixo (796,761) e do portal lá em cima
     (1109,383), sem bloquear a ponte nem as escadas. Na terceira
     e última seção, os Golems de Pedra espalhados pelo cenário,
     longe da chegada e da saída pelo portão de baixo, sem
     bloquear a ponte nem a escada. */
  { type: "aranha-pedras", area: "masmorra", x: 680, y: 560 },
  { type: "aranha-pedras", area: "masmorra", x: 940, y: 500 },
  { type: "aranha-pedras", area: "masmorra", x: 700, y: 650 },
  { type: "aranha-pedras", area: "masmorra", x: 940, y: 640 },
  { type: "lodo-cristalino", area: "masmorra", x: 560, y: 500 },
  { type: "lodo-cristalino", area: "masmorra", x: 760, y: 600 },
  { type: "lodo-cristalino", area: "masmorra", x: 540, y: 620 },
  { type: "lodo-cristalino", area: "masmorra", x: 1030, y: 680 },
  { type: "lobo-cristalino", area: "masmorra2", x: 680, y: 560 },
  { type: "lobo-cristalino", area: "masmorra2", x: 940, y: 500 },
  { type: "lobo-cristalino", area: "masmorra2", x: 700, y: 650 },
  { type: "lobo-cristalino", area: "masmorra2", x: 940, y: 640 },
  { type: "morcego-caverna", area: "masmorra2", x: 560, y: 500 },
  { type: "morcego-caverna", area: "masmorra2", x: 760, y: 600 },
  { type: "morcego-caverna", area: "masmorra2", x: 540, y: 620 },
  { type: "morcego-caverna", area: "masmorra2", x: 1030, y: 680 },
  { type: "golem-pedra", area: "masmorra3", x: 660, y: 600 },
  { type: "golem-pedra", area: "masmorra3", x: 940, y: 640 },
  { type: "golem-pedra", area: "masmorra3", x: 560, y: 640 },
  { type: "golem-pedra", area: "masmorra3", x: 1010, y: 640 },
  { type: "golem-pedra", area: "masmorra3", x: 740, y: 500 },
  { type: "golem-pedra", area: "masmorra3", x: 900, y: 540 },
  /* Vilarejo da Paz, FORA do cercado (correção de Cauã: os
     slimes não ficam no Calabouço): os slimes da primeira
     quest da moça ("Mate 20 slimes"), fracos como o Slime
     Verde da floresta e com a arte da folha nova dele
     (slime-paz). Quantidade dobrada a pedido de Cauã e
     espalhados ao redor do vilarejo inteiro, espelhados:
     quatro a oeste e quatro a leste, ao redor das passagens
     laterais (x=320 e x=1280, y 515-605), quatro ao norte,
     na faixa de grama acima da cerca de trás das casas
     (y=210), e quatro ao sul, nos campos abaixo da barra
     do T (y=710), dois de cada lado do pé do T. Nenhum
     nasce dentro do cercado, no caminho de terra, nas
     casas, na escada nem no portal, e os de cima/baixo
     nascem longe das bocas das passagens e do portal ao
     sul (800,980) para não bloquear a passagem de ninguém
     — com o raio de vaga deles, nem vagando chegam na boca
     das passagens. Espaçados entre si para não juntar um
     monte em cima do jogador de uma vez. O jogador sai
     pelas pontas para matar; eles não entram no cercado
     (vilarejoInsideFence no movimento, App.tsx) e o
     Calabouço fica sem slimes por enquanto. Respawn rápido
     aqui (ver killMonster no App.tsx) para dar para
     cumprir os 20 sem esperar parado. */
  { type: "slime-paz", area: "vilarejo", x: 180, y: 430 },
  { type: "slime-paz", area: "vilarejo", x: 110, y: 560 },
  { type: "slime-paz", area: "vilarejo", x: 200, y: 660 },
  { type: "slime-paz", area: "vilarejo", x: 140, y: 780 },
  { type: "slime-paz", area: "vilarejo", x: 1420, y: 430 },
  { type: "slime-paz", area: "vilarejo", x: 1490, y: 560 },
  { type: "slime-paz", area: "vilarejo", x: 1400, y: 660 },
  { type: "slime-paz", area: "vilarejo", x: 1460, y: 780 },
  { type: "slime-paz", area: "vilarejo", x: 400, y: 130 },
  { type: "slime-paz", area: "vilarejo", x: 680, y: 118 },
  { type: "slime-paz", area: "vilarejo", x: 920, y: 118 },
  { type: "slime-paz", area: "vilarejo", x: 1200, y: 130 },
  { type: "slime-paz", area: "vilarejo", x: 380, y: 905 },
  { type: "slime-paz", area: "vilarejo", x: 580, y: 1015 },
  { type: "slime-paz", area: "vilarejo", x: 1020, y: 1015 },
  { type: "slime-paz", area: "vilarejo", x: 1220, y: 905 },
  /* Floresta (oeste do Vilarejo da Paz): lobos da quest do
     Pai espalhados pela grama entre as árvores, longe da
     clareira dele no leste e da borda direita de chegada/
     volta, espaçados para não juntar monte no jogador.
     Cada um dropa 1 Pele de Lobo de verdade (App.tsx) e
     volta em 15s para dar para juntar as 20 sem esperar
     parado. Os lobos da Floresta Verde não mudam. */
  { type: "lobo", area: "floresta-paz", x: 260, y: 240 },
  { type: "lobo", area: "floresta-paz", x: 520, y: 180 },
  { type: "lobo", area: "floresta-paz", x: 820, y: 260 },
  { type: "lobo", area: "floresta-paz", x: 1120, y: 200 },
  { type: "lobo", area: "floresta-paz", x: 240, y: 520 },
  { type: "lobo", area: "floresta-paz", x: 560, y: 470 },
  { type: "lobo", area: "floresta-paz", x: 880, y: 540 },
  { type: "lobo", area: "floresta-paz", x: 1150, y: 470 },
  { type: "lobo", area: "floresta-paz", x: 380, y: 820 },
  { type: "lobo", area: "floresta-paz", x: 760, y: 860 },
  { type: "lobo", area: "floresta-paz", x: 1080, y: 820 },
  /* Região Oeste viva (teste): slimes ao norte da trilha
     (mesma arte e números do Vilarejo da Paz, com os drops
     dele), lobos nos campos do sul e goblins guardando o
     baú no fim da trilha a oeste. Longe da entrada leste
     (1450,560) e do acampamento do Ravi, espaçados para não
     juntar monte no jogador. Respawn de 15s (App.tsx) para
     a quest do Ravi andar sem esperar parado. */
  { type: "slime-paz", area: "oeste", x: 500, y: 270 },
  { type: "slime-paz", area: "oeste", x: 790, y: 270 },
  { type: "slime-paz", area: "oeste", x: 540, y: 395 },
  { type: "slime-paz", area: "oeste", x: 770, y: 400 },
  { type: "lobo", area: "oeste", x: 960, y: 900 },
  { type: "lobo", area: "oeste", x: 1280, y: 900 },
  { type: "lobo", area: "oeste", x: 760, y: 960 },
  { type: "lobo", area: "oeste", x: 1140, y: 1010 },
  { type: "goblin", area: "oeste", x: 340, y: 500 },
  { type: "goblin", area: "oeste", x: 340, y: 625 },
  { type: "goblin", area: "oeste", x: 475, y: 560 },
  /* Aldeia do Rio: arredores com goblins (baú a nordeste),
     slimes ao sul e lobos a oeste, longe da praça e das
     casas. Campos Dourados: progressão mais forte — lobos,
     goblins e esqueletos guardando o baú final ao norte. */
  { type: "goblin", area: "aldeia", x: 1330, y: 260 },
  { type: "goblin", area: "aldeia", x: 1470, y: 380 },
  { type: "goblin", area: "aldeia", x: 1250, y: 180 },
  { type: "slime-paz", area: "aldeia", x: 420, y: 1010 },
  { type: "slime-paz", area: "aldeia", x: 760, y: 980 },
  { type: "slime-paz", area: "aldeia", x: 1240, y: 1000 },
  { type: "lobo", area: "aldeia", x: 140, y: 820 },
  { type: "lobo", area: "aldeia", x: 300, y: 250 },
  { type: "lobo", area: "campos", x: 300, y: 560 },
  { type: "lobo", area: "campos", x: 1080, y: 560 },
  { type: "lobo", area: "campos", x: 420, y: 180 },
  { type: "goblin", area: "campos", x: 240, y: 360 },
  { type: "goblin", area: "campos", x: 1180, y: 420 },
  { type: "goblin", area: "campos", x: 900, y: 820 },
  { type: "slime-paz", area: "campos", x: 520, y: 560 },
  { type: "slime-paz", area: "campos", x: 920, y: 300 },
  { type: "esqueleto", area: "campos", x: 660, y: 240 },
  { type: "esqueleto", area: "campos", x: 940, y: 240 },
  { type: "esqueleto", area: "campos", x: 800, y: 330 },
  { type: "esqueleto", area: "campos", x: 1360, y: 820 },
  /* Calabouço: um único Guardião, no fundo da sala (sul),
     longe da escada de entrada (800,368) para quem desce
     poder olhar e voltar; ele vaga só ao redor do posto
     dele e persegue quem chega perto (App.tsx). */
  { type: "guardiao", area: "calabouco", x: 800, y: 760 },
  /* Fantasma da Trilha (teste de layers, Região Oeste): três
     flutuando fora do caminho — um a nordeste, perto da entrada
     (dá para ver logo ao chegar), um ao sul e um a noroeste.
     Longe do Ravi, da placa da volta e do baú dos goblins, sem
     bloquear a trilha. Ficam no FIM da lista de propósito: o
     editor da trilha guarda mob pelo índice (mob-<n>), então
     spawn novo nunca entra no meio e desloca os outros.
     Mesmo com as áreas limpas (só o chão) eles aparecem, para o
     teste ser visível sem restaurar o mapa — apagar/mover pelo
     editor continua valendo (App.tsx/trail-editor.ts). */
  { type: "fantasma-oeste", area: "oeste", x: 1240, y: 385 },
  { type: "fantasma-oeste", area: "oeste", x: 735, y: 860 },
  { type: "fantasma-oeste", area: "oeste", x: 350, y: 285 },
  /* Assassino e Orc das sprites revisadas, nos Campos
     Dourados: assassinos rondando o leste e o sul, orcs
     guardando o norte e o sudoeste, longe do Sábio Lino
     (1180,700) e sem bloquear o baú final. No FIM da lista,
     igual ao Fantasma, para o editor da trilha não deslocar
     o índice dos mobs antigos. */
  { type: "assassino", area: "campos", x: 1240, y: 560 },
  { type: "assassino", area: "campos", x: 520, y: 860 },
  { type: "orc", area: "campos", x: 1120, y: 180 },
  { type: "orc", area: "campos", x: 240, y: 820 },
  /* Vampiros do Oeste (ZIP de Cauã): um de cada capa, em
     centros de bloco livres — o de capa verde a nordeste,
     perto da entrada (dá para ver logo ao chegar, sem
     bloquear a trilha nem o acampamento do Ravi), o de capa
     azul na ramificação norte e o de capa vermelha nos
     campos do sul. Longe de árvore/pedra/prop/baú e dos
     outros mobs, sem juntar monte no jogador. No FIM da
     lista, igual ao Fantasma, para o editor da trilha não
     deslocar o índice dos mobs antigos. Mesmo com as áreas
     limpas (só o chão) eles aparecem, para o teste ser
     visível sem restaurar o mapa — apagar/mover pelo editor
     continua valendo (App.tsx/trail-editor.ts), e o catálogo
     do editor adiciona mais vampiros onde Cauã quiser. */
  { type: "vampiro-verde", area: "oeste", x: 1136, y: 368 },
  { type: "vampiro-azul", area: "oeste", x: 624, y: 240 },
  { type: "vampiro-vermelho", area: "oeste", x: 496, y: 816 },
];

// ---------- desenho pixel art ----------

type Ctx = CanvasRenderingContext2D;

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

/* Personagens (herói, Cauã jr e NPCs) são desenhados em
   client/src/characters.ts, no padrão grande e detalhado que Cauã
   escolheu. Este arquivo guarda o mundo: áreas, casas, natureza,
   monstros e itens. */

/* ---------- monstros das Regiões do Mamaco (recortes da folha) ----------
   Folha de sprites enviada por Cauã: 9 fileiras x 10 quadros
   (Goblin (Guerreiro), Esqueleto, Slime (Verde), Slime (Azul),
   Aranha, Morcego, Lobo, Javali e Golem), recortados como estão,
   sem redesenhar, com o fundo preto e as etiquetas removidos
   (preparados em workspace/mamaco-monstros/, atlas transparente
   1024x1025 em assets/atlas-monstros-mamaco.png). Cada quadro é
   desenhado com drawImage pixelado; por cima só a sombra no chão.
   Os quadros de cada fileira animam: parado/andando no mapa,
   ataque e apanhando na batalha. */
const MAMACO_FRAMES: [number, number, number, number][] = [
  [0, 0, 93, 101], [95, 0, 85, 103], [182, 0, 97, 102], [281, 0, 112, 104], [395, 0, 116, 104], [513, 0, 140, 96],
  [655, 0, 136, 104], [793, 0, 100, 101], [895, 0, 78, 100], [0, 106, 97, 102], [99, 106, 84, 98], [185, 106, 89, 98],
  [276, 106, 97, 103], [375, 106, 94, 104], [471, 106, 162, 96], [635, 106, 91, 88], [728, 106, 120, 96], [850, 106, 117, 96],
  [0, 212, 82, 100], [84, 212, 86, 102], [172, 212, 77, 63], [251, 212, 75, 64], [328, 212, 100, 64], [430, 212, 107, 71],
  [539, 212, 111, 77], [652, 212, 128, 68], [782, 212, 123, 63], [907, 212, 77, 64], [0, 316, 73, 60], [75, 316, 74, 61],
  [151, 316, 76, 62], [229, 316, 76, 61], [307, 316, 100, 61], [409, 316, 110, 71], [521, 316, 113, 84], [636, 316, 126, 65],
  [764, 316, 111, 60], [877, 316, 76, 58], [0, 402, 76, 61], [78, 402, 76, 60], [156, 402, 103, 79], [261, 402, 111, 79],
  [374, 402, 111, 75], [487, 402, 119, 78], [608, 402, 144, 80], [754, 402, 112, 83], [868, 402, 112, 79], [0, 487, 126, 71],
  [128, 487, 115, 77], [245, 487, 103, 77], [350, 487, 95, 69], [447, 487, 100, 75], [549, 487, 93, 75], [644, 487, 103, 74],
  [749, 487, 138, 90], [889, 487, 129, 69], [0, 579, 118, 67], [120, 579, 97, 70], [219, 579, 123, 67], [344, 579, 125, 66],
  [471, 579, 85, 92], [558, 579, 112, 91], [672, 579, 93, 88], [767, 579, 104, 88], [0, 673, 153, 91], [155, 673, 102, 81],
  [259, 673, 88, 84], [349, 673, 98, 80], [449, 673, 91, 82], [542, 673, 94, 77], [638, 673, 79, 88], [719, 673, 80, 85],
  [801, 673, 99, 85], [902, 673, 107, 78], [0, 766, 127, 79], [129, 766, 146, 83], [277, 766, 114, 88], [393, 766, 91, 79],
  [486, 766, 110, 82], [598, 766, 98, 81], [698, 766, 111, 126], [811, 766, 102, 125], [915, 766, 100, 127], [0, 895, 125, 119],
  [127, 895, 108, 130], [237, 895, 124, 118], [363, 895, 166, 125], [531, 895, 133, 122], [666, 895, 98, 116], [766, 895, 111, 124],
];

/** fileira da folha, altura de referência do desenho, altura alvo
    em unidades `u` e os quadros de cada pose. Cauã pediu os mobs
    das Regiões do Mamaco um pouco menores: todos ficaram ~20%
    menores que antes (hFactor x 0,8), mantendo a proporção entre
    eles — goblin/esqueleto um pouco menores que os personagens,
    slime/morcego menores ainda e o golem continua o grandão. */

const MAMACO_ART: Partial<Record<MonsterType, {
  row: number; refH: number; hFactor: number;
  cycle: number[]; attack: number[]; hurt: number; hover?: boolean;
}>> = {
  "goblin-guerreiro": { row: 0, refH: 102, hFactor: 16, cycle: [0, 1, 2, 3, 8, 9], attack: [4, 5, 6], hurt: 7 },
  "esqueleto-mamaco": { row: 1, refH: 98, hFactor: 16, cycle: [0, 1, 2, 3, 8, 9], attack: [4, 5, 6, 7], hurt: 5 },
  "slime-verde": { row: 2, refH: 63, hFactor: 11.52, cycle: [0, 1, 2, 3, 6, 7, 8, 9], attack: [4, 5, 3], hurt: 2 },
  "slime-azul": { row: 3, refH: 61, hFactor: 11.52, cycle: [0, 1, 2, 3, 6, 7, 8, 9], attack: [4, 5, 3], hurt: 2 },
  aranha: { row: 4, refH: 78, hFactor: 12.8, cycle: [0, 1, 2, 3, 5, 6, 7, 8, 9], attack: [4, 5], hurt: 7 },
  "morcego-mamaco": { row: 5, refH: 70, hFactor: 12.16, cycle: [0, 1, 2, 3, 5, 6, 7, 8, 9], attack: [4, 5], hurt: 7, hover: true },
  "lobo-mamaco": { row: 6, refH: 88, hFactor: 14.08, cycle: [0, 1, 3, 7, 8, 9, 2], attack: [4, 5], hurt: 2 },
  javali: { row: 7, refH: 84, hFactor: 14.08, cycle: [2, 3, 7, 8, 9], attack: [4, 5, 6], hurt: 0 },
  "golem-mamaco": { row: 8, refH: 124, hFactor: 22.4, cycle: [0, 1, 2, 8, 9], attack: [3, 5, 6], hurt: 7 },
};

let mamacoAtlas: HTMLImageElement | null = null;
function mamacoAtlasImage(): HTMLImageElement {
  if (!mamacoAtlas) {
    mamacoAtlas = new Image();
    mamacoAtlas.src = atlasMonstrosMamacoUrl;
  }
  return mamacoAtlas;
}

export type MonsterPose = "idle" | "attack" | "hurt" | "die";

function drawMamacoMonster(
  ctx: Ctx, cx: number, feetY: number, u: number,
  type: MonsterType, frame: number, dir: Dir, pose: MonsterPose,
) {
  const art = MAMACO_ART[type];
  if (!art) return;
  const seq = pose === "attack" ? art.attack : pose === "hurt" ? [art.hurt] : art.cycle;
  const step = Math.abs(Math.floor(frame * (pose === "attack" ? 1 : 0.8)));
  const col = seq[step % seq.length] ?? 0;
  const f = MAMACO_FRAMES[art.row * 10 + col];
  if (!f) return;
  const [fx, fy, fw, fh] = f;
  /* escala fixa pela altura de referência da fileira: o quadro de
     ataque, mais largo por causa do corte da espada, cresce para o
     lado sem o corpo mudar de tamanho */
  let scale = (u * art.hFactor) / art.refH;
  /* na batalha o canvas é pequeno: o recorte cabe inteiro nele */
  scale = Math.min(scale, (ctx.canvas.width - 6) / fw, (ctx.canvas.height - 16) / fh);
  const dw = fw * scale;
  const dh = fh * scale;
  const lift = art.hover ? u * 3.2 + Math.sin(frame * 1.6) * u * 0.9 : 0;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.4, Math.max(u * 4.4, dw * 0.34), u * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = mamacoAtlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (dir === "left") {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, fx, fy, fw, fh, -dw / 2, feetY - lift - dh, dw, dh);
  } else {
    ctx.drawImage(img, fx, fy, fw, fh, cx - dw / 2, feetY - lift - dh, dw, dh);
  }
  ctx.restore();
}

/* ---------- Golem de Pedra (terceira seção da masmorra) ----------
   Recortes da folha que Cauã mandou (andar/ataque nas quatro
   direções, dano, morrer e parado), fundo preto, etiquetas e
   molduras removidos, sem redesenhar — atlas transparente em
   assets/atlas-golem-pedra.png. Ordem dos quadros: andar
   frente/trás/esquerda/direita (0-15), ataque nas quatro
   direções (16-31), dano (32-33), morrer (34-37) e parado
   (38-39). */
const GOLEM_PEDRA_FRAMES: [number, number, number, number][] = [
  [0,0,82,84], [84,0,78,86], [164,0,77,86], [243,0,77,86],
  [322,0,79,84], [403,0,77,85], [482,0,79,86], [563,0,76,84],
  [670,0,62,73], [734,0,62,77], [798,0,72,77], [890,25,57,67],
  [20,94,62,69], [84,94,58,69], [144,94,71,68], [235,119,57,67],
  [302,94,89,84], [393,94,96,77], [491,94,92,88], [585,94,118,66],
  [705,94,86,82], [793,94,95,81], [890,94,98,82], [0,188,118,64],
  [120,188,67,76], [189,188,74,75], [265,188,107,73], [374,188,110,65],
  [486,188,69,67], [557,188,87,71], [646,188,68,69], [716,188,115,59],
  [833,188,122,109], [0,299,118,109], [120,299,101,101], [223,299,102,82],
  [327,299,99,74], [428,299,91,80], [521,299,118,109], [641,299,119,110],
];

let golemPedraAtlas: HTMLImageElement | null = null;
function golemPedraImage(): HTMLImageElement {
  if (!golemPedraAtlas) {
    golemPedraAtlas = new Image();
    golemPedraAtlas.src = atlasGolemPedraUrl;
  }
  return golemPedraAtlas;
}

function drawGolemPedra(
  ctx: Ctx, cx: number, feetY: number, u: number,
  frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  const dirIndex = dir === "down" ? 0 : dir === "up" ? 1 : dir === "left" ? 2 : 3;
  const step = Math.abs(Math.floor(frame * (pose === "attack" ? 1.15 : 0.85)));
  const index = pose === "attack" ? 16 + dirIndex * 4 + (step % 4)
    : pose === "hurt" ? 32 + (step % 2)
    : pose === "die" ? 34 + Math.min(3, Math.floor(frame * 0.55))
    : moving ? dirIndex * 4 + (step % 4)
    : 38 + (step % 2);
  const f = GOLEM_PEDRA_FRAMES[index];
  if (!f) return;
  const [fx, fy, fw, fh] = f;
  /* grandão, maior que o herói sem engolir a tela: altura alvo
     de 25 unidades u (o golem do Mamaco tem 22,4) */
  let scale = (u * 25) / 86;
  scale = Math.min(scale, (ctx.canvas.width - 6) / fw, (ctx.canvas.height - 16) / fh);
  const dw = fw * scale;
  const dh = fh * scale;
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.4, Math.max(u * 5, dw * 0.36), u * 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = golemPedraImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, fx, fy, fw, fh, cx - dw / 2, feetY - dh, dw, dh);
  ctx.restore();
}

/* ---------- Mobs das seções 1 e 2 da masmorra ----------
   Aranha das Pedras e Lodo Cristalino (primeira seção) e Lobo
   Cristalino e Morcego da Caverna (segunda seção): recortes das
   folhas que Cauã mandou (andar/voo nas quatro direções, ataque,
   dano e morte), fundo preto, etiquetas e molduras removidos, sem
   redesenhar — atlas transparentes em assets/ (preparados em
   workspace/secao1-mobs/recortar.py e workspace/secao2-mobs/
   recortar.py). Ordem dos quadros igual à do Golem de Pedra:
   andar frente/trás/esquerda/direita (0-15), ataque, dano e
   morte. O morcego voa flutuando com a sombra no chão; os outros
   parados ficam no primeiro quadro da direção, sem andar no
   lugar. */
const ARANHA_PEDRAS_FRAMES: [number, number, number, number][] = [
  [0,0,129,87], [131,0,115,86], [248,0,118,88], [368,0,115,92],
  [485,0,107,77], [594,0,103,75], [699,0,111,79], [812,0,111,81],
  [0,94,114,79], [116,94,114,79], [232,94,118,78], [352,94,119,78],
  [473,94,122,83], [597,94,130,81], [729,94,130,81], [861,94,122,83],
  [0,179,137,98], [139,179,145,103], [286,179,168,111], [456,179,181,105],
  [639,179,126,98], [767,179,131,107], [0,292,128,94], [130,292,127,87],
  [259,292,127,71], [388,292,140,55],
];
const LODO_CRISTALINO_FRAMES: [number, number, number, number][] = [
  [0,0,115,81], [117,0,102,80], [221,0,108,76], [331,0,115,83],
  [448,0,113,83], [563,0,106,84], [671,0,106,87], [779,0,116,84],
  [897,0,110,80], [0,89,104,84], [106,89,109,81], [217,89,121,82],
  [340,89,110,76], [452,89,107,85], [561,89,107,78], [670,89,116,79],
  [788,89,110,76], [0,176,126,87], [128,176,165,89], [295,176,157,77],
  [454,176,111,78], [567,176,113,81], [682,176,116,88], [800,176,124,95],
  [0,273,112,80], [114,273,115,85], [231,273,115,69], [348,273,121,73],
  [471,273,127,63], [600,273,126,51],
];
const LOBO_CRISTALINO_FRAMES: [number, number, number, number][] = [
  [0,0,79,112], [81,0,81,112], [164,0,77,109], [243,0,80,111],
  [325,0,73,105], [400,0,70,103], [472,0,70,103], [544,0,71,103],
  [617,0,154,84], [773,0,148,82], [0,114,147,84], [149,114,156,83],
  [307,114,154,81], [463,114,149,79], [614,114,152,77], [768,114,147,80],
  [0,200,132,77], [134,200,135,75], [271,200,140,93], [413,200,135,99],
  [550,200,130,78], [682,200,126,80], [810,200,140,83],
  [0,301,136,90], [138,301,134,85], [274,301,139,69], [415,301,159,63],
  [576,301,159,40],
];
const MORCEGO_CAVERNA_FRAMES: [number, number, number, number][] = [
  [0,0,154,68], [156,0,142,61], [300,0,159,60], [461,0,151,66],
  [614,0,147,67], [763,0,131,67], [0,70,145,67], [147,70,144,67],
  [293,70,100,65], [395,70,97,65], [494,70,110,56], [606,70,100,65],
  [708,70,103,71], [813,70,98,65], [0,143,112,59], [114,143,101,71],
  [217,143,152,66], [371,143,152,79], [525,143,158,76], [685,143,157,89],
  [844,143,156,70], [0,234,153,80],
  [155,234,147,75], [304,234,141,74], [447,234,139,50], [588,234,174,44],
];

const MOBS_MASMORRA_ART: Partial<Record<MonsterType, {
  frames: [number, number, number, number][];
  url: string; refH: number; targetU: number;
  attack: number; attackCount: number; hurt: number; hurtCount: number;
  die: number; dieCount: number; hover?: boolean;
}>> = {
  /* a aranha é larga e baixa (~86 de altura na folha): alvo de
     14u deixa ela proporcional ao herói, sem engolir a tela */
  "aranha-pedras": {
    frames: ARANHA_PEDRAS_FRAMES, url: atlasAranhaPedrasUrl,
    refH: 86, targetU: 14, attack: 16, attackCount: 4,
    hurt: 20, hurtCount: 2, die: 22, dieCount: 4,
  },
  /* o lodo é uma bolinha baixa (~82 de altura na folha): alvo de
     13,5u, um pouco menor que a aranha */
  "lodo-cristalino": {
    frames: LODO_CRISTALINO_FRAMES, url: atlasLodoCristalinoUrl,
    refH: 82, targetU: 13.5, attack: 16, attackCount: 5,
    hurt: 21, hurtCount: 4, die: 25, dieCount: 5,
  },
  /* de lado o lobo tem ~82 de altura na folha: alvo de 17u deixa
     ele um pouco menor que o herói de comprimento, sem engolir a
     tela (o golem da seção 3 tem 25u) */
  "lobo-cristalino": {
    frames: LOBO_CRISTALINO_FRAMES, url: atlasLoboCristalinoUrl,
    refH: 84, targetU: 17, attack: 16, attackCount: 5,
    hurt: 21, hurtCount: 2, die: 23, dieCount: 5,
  },
  /* asas abertas têm ~67 de altura na folha: alvo de 15u, voando
     flutuando acima da sombra */
  "morcego-caverna": {
    frames: MORCEGO_CAVERNA_FRAMES, url: atlasMorcegoCavernaUrl,
    refH: 67, targetU: 15, attack: 16, attackCount: 4,
    hurt: 20, hurtCount: 2, die: 22, dieCount: 4, hover: true,
  },
};

const mobsMasmorraAtlas: Partial<Record<MonsterType, HTMLImageElement>> = {};
function mobsMasmorraImage(type: MonsterType, url: string): HTMLImageElement {
  let img = mobsMasmorraAtlas[type];
  if (!img) {
    img = new Image();
    img.src = url;
    mobsMasmorraAtlas[type] = img;
  }
  return img;
}

function drawMobMasmorra(
  ctx: Ctx, cx: number, feetY: number, u: number,
  type: MonsterType, frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  const art = MOBS_MASMORRA_ART[type];
  if (!art) return;
  const dirIndex = dir === "down" ? 0 : dir === "up" ? 1 : dir === "left" ? 2 : 3;
  const step = Math.abs(Math.floor(frame * (pose === "attack" ? 1.15 : 0.9)));
  const index = pose === "attack" ? art.attack + (step % art.attackCount)
    : pose === "hurt" ? art.hurt + (step % art.hurtCount)
    : pose === "die" ? art.die + Math.min(art.dieCount - 1, Math.floor(frame * 0.55))
    : moving || art.hover ? dirIndex * 4 + (step % 4)
    : dirIndex * 4;
  const f = art.frames[index];
  if (!f) return;
  const [fx, fy, fw, fh] = f;
  let scale = (u * art.targetU) / art.refH;
  scale = Math.min(scale, (ctx.canvas.width - 6) / fw, (ctx.canvas.height - 16) / fh);
  const dw = fw * scale;
  const dh = fh * scale;
  const lift = art.hover && pose !== "die"
    ? u * 3.4 + Math.sin(frame * 1.7) * u * 0.9
    : 0;
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.4, Math.max(u * 4.6, dw * 0.34), u * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = mobsMasmorraImage(type, art.url);
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, fx, fy, fw, fh, cx - dw / 2, feetY - lift - dh, dw, dh);
  ctx.restore();
}

/* ---------- Slime de fora do cercado do Vilarejo da Paz ----------
   Recortes da folha que Cauã mandou (slime verde gelatinoso de
   lado sobre fundo cinza), sem redesenhar, fundo removido em
   workspace/slime-paz/recortar.py para atlas-slime-paz.png
   (580x254). Ordem dos quadros: IDLE parado (0-7), WALK
   andando (8-15), RUN+ATTACK atacando (16-23) e JUMP
   pulando (24-31), usado ao apanhar e na morte. Cada quadro
   guarda a base da fileira, então os quadros no ar do ataque
   e do pulo ficam acima do chão. A folha é de lado: andando
   nas quatro direções ele vira no eixo horizontal (esquerda
   espelhada) e mantém o último lado subindo/descendo, como
   os outros mobs de folha. Proporcional ao herói: parado tem
   13 unidades u de altura (o slime do Mamaco tem 11,52). */
const SLIME_PAZ_FRAMES: [number, number, number, number][] = [
  [0, 0, 66, 44], [68, 0, 66, 44], [136, 0, 65, 44], [203, 0, 66, 44],
  [271, 0, 66, 44], [339, 0, 66, 44], [407, 0, 66, 44], [475, 0, 67, 44],
  [0, 46, 65, 42], [67, 46, 70, 38], [139, 46, 75, 35], [216, 46, 75, 34],
  [293, 46, 73, 36], [368, 46, 73, 42], [443, 46, 70, 46], [515, 46, 65, 47],
  [0, 95, 63, 46], [65, 95, 68, 49], [135, 95, 66, 63], [203, 95, 62, 75],
  [267, 95, 62, 75], [331, 95, 64, 72], [397, 95, 58, 64], [457, 95, 65, 56],
  [0, 172, 69, 45], [71, 172, 54, 56], [127, 172, 48, 76], [177, 172, 54, 80],
  [233, 172, 62, 82], [297, 172, 68, 76], [367, 172, 55, 76], [424, 172, 49, 66],
];

let slimePazAtlas: HTMLImageElement | null = null;
function slimePazImage(): HTMLImageElement {
  if (!slimePazAtlas) {
    slimePazAtlas = new Image();
    slimePazAtlas.src = atlasSlimePazUrl;
  }
  return slimePazAtlas;
}

function drawSlimePaz(
  ctx: Ctx, cx: number, feetY: number, u: number,
  frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  /* na morte, frame já vem como progresso 0..8 do JUMP (quem
     chama conta o tempo desde a morte); nas outras poses é o
     relógio contínuo da animação */
  const index = pose === "die" ? 24 + Math.min(7, Math.max(0, Math.floor(frame)))
    : pose === "attack" ? 16 + (Math.abs(Math.floor(frame * 3)) % 8)
    : pose === "hurt" ? 24 + (Math.abs(Math.floor(frame * 2)) % 8)
    : moving ? 8 + (Math.abs(Math.floor(frame * 1.4)) % 8)
    : Math.abs(Math.floor(frame * 0.7)) % 8;
  const f = SLIME_PAZ_FRAMES[index];
  if (!f) return;
  const [fx, fy, fw, fh] = f;
  /* escala fixa pelo IDLE (44 de altura na folha, com respiro):
     o corpo não muda de tamanho entre as poses, só estica e
     pula como na folha */
  let scale = (u * 13) / 44;
  scale = Math.min(scale, (ctx.canvas.width - 6) / fw, (ctx.canvas.height - 16) / fh);
  const dw = fw * scale;
  const dh = fh * scale;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.4, Math.max(u * 4.6, dw * 0.36), u * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = slimePazImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (dir === "left") {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, fx, fy, fw, fh, -dw / 2, feetY - dh, dw, dh);
  } else {
    ctx.drawImage(img, fx, fy, fw, fh, cx - dw / 2, feetY - dh, dw, dh);
  }
  ctx.restore();
}


/* ---------- Guardião do Calabouço ---------- 
   Recortes da folha que Cauã mandou (o cara das chamas roxas
   sobre fundo preto, com etiquetas), sem redesenhar, fundo
   removido em workspace/guardiao-calabouco/recortar.py para
   atlas-guardiao.png (1031x1373). Ordem dos quadros: andando
   baixo (0-3), cima (4-7), esquerda (8-11), direita (12-15),
   parado (16-19), ataque (20-23, o 21 é o corte da chama,
   mais largo), levando dano (24-28), aura (29-33) e efeitos
   extras (34-43: corte, vórtice, pilares e chamas soltas,
   círculo mágico no 40). Cada quadro guarda [x, y, w, h,
   ancoraX]: a âncora é o centro do corpo dentro da caixa
   (no corte da chama o corpo fica à esquerda), e os pés
   ficam na base da caixa (baseline da fileira da folha).
   Maior que o herói, proporcional a chefe: 35 unidades u de
   altura com a escala de chefe (u=3,4 no mapa, ~119 de
   altura contra ~78 do herói), sem engolir a sala. Parado,
   ele fica dentro da aura da folha (quadro de aura maior
   atrás, parado na frente) sobre o círculo mágico recortado
   achatado no chão; andando usa as quatro direções da folha,
   atacando o ataque dela e apanhando os quadros de dano. */
const GUARDIAO_FRAMES: [number, number, number, number, number][] = [
  [0, 0, 88, 156, 44], [90, 0, 85, 156, 42], [177, 0, 81, 156, 40], [260, 0, 79, 156, 39],
  [0, 158, 90, 156, 44], [92, 158, 86, 156, 42], [180, 158, 81, 156, 40], [263, 158, 86, 156, 42],
  [0, 316, 85, 150, 42], [87, 316, 85, 150, 42], [174, 316, 79, 150, 39], [255, 316, 78, 150, 38],
  [0, 468, 76, 150, 38], [78, 468, 75, 150, 37], [155, 468, 69, 150, 34], [226, 468, 69, 150, 34],
  [0, 620, 90, 148, 44], [92, 620, 83, 148, 41], [177, 620, 88, 148, 44], [267, 620, 91, 148, 45],
  [0, 770, 103, 150, 51], [105, 770, 138, 150, 37], [245, 770, 77, 150, 32], [324, 770, 89, 150, 44],
  [0, 922, 107, 149, 53], [109, 922, 101, 149, 50], [212, 922, 90, 149, 44], [304, 922, 95, 149, 47],
  [401, 922, 109, 149, 54], [0, 1073, 120, 160, 60], [122, 1073, 118, 160, 58], [242, 1073, 122, 160, 60],
  [366, 1073, 117, 160, 58], [485, 1073, 117, 160, 58], [0, 1243, 140, 130, 70], [142, 1244, 158, 129, 78],
  [302, 1241, 97, 132, 48], [401, 1248, 116, 125, 58], [519, 1253, 82, 120, 40], [603, 1251, 64, 122, 32],
  [669, 1235, 188, 138, 94], [859, 1283, 58, 90, 28], [919, 1242, 54, 131, 26], [975, 1289, 56, 84, 28],
];
const GUARDIAO_CIRCULO = 40; // círculo mágico dos efeitos extras

let guardiaoAtlas: HTMLImageElement | null = null;
function guardiaoImage(): HTMLImageElement {
  if (!guardiaoAtlas) {
    guardiaoAtlas = new Image();
    guardiaoAtlas.src = atlasGuardiaoUrl;
  }
  return guardiaoAtlas;
}

function drawGuardiao(
  ctx: Ctx, cx: number, feetY: number, u: number,
  frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  const img = guardiaoImage();
  /* escala fixa pela altura de referência da folha (~156):
     o corpo não muda de tamanho entre as poses */
  let scale = (u * 35) / 156;
  scale = Math.min(scale, (ctx.canvas.width - 6) / 150, (ctx.canvas.height - 16) / 165);
  const drawFrame = (index: number, s: number, alpha = 1) => {
    const f = GUARDIAO_FRAMES[index];
    if (!f || !img.complete || img.naturalWidth === 0) return;
    const [fx, fy, fw, fh, anchor] = f;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, fx, fy, fw, fh, cx - anchor * s, feetY - fh * s, fw * s, fh * s);
    ctx.restore();
  };
  /* sombra e círculo mágico recortado achatado no chão,
     embaixo dele, pulsando devagar */
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.5, u * 10, u * 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const circ = GUARDIAO_FRAMES[GUARDIAO_CIRCULO];
  if (circ && img.complete && img.naturalWidth > 0) {
    const pulse = 1 + Math.sin(frame * 0.55) * 0.04;
    const cw = u * 33 * pulse;
    const ch = u * 12.5 * pulse;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, circ[0], circ[1], circ[2], circ[3], cx - cw / 2, feetY + u * 1.6 - ch, cw, ch);
    ctx.restore();
  }
  if (pose === "die") {
    /* morrendo: aura da folha se desfazendo (quem chama conta
       o progresso e o fade) */
    drawFrame(29 + Math.min(4, Math.floor(frame / 2)), scale * 1.06);
    return;
  }
  if (pose === "attack") {
    drawFrame(20 + (Math.abs(Math.floor(frame * 1.5)) % 4), scale);
    return;
  }
  if (pose === "hurt") {
    drawFrame(24 + (Math.abs(Math.floor(frame * 2)) % 5), scale);
    return;
  }
  if (moving) {
    const base = dir === "down" ? 0 : dir === "up" ? 4 : dir === "left" ? 8 : 12;
    drawFrame(base + (Math.abs(Math.floor(frame * 1.1)) % 4), scale);
    return;
  }
  /* parado no posto: aura animada da folha atrás, um pouco
     maior, e o quadro parado na frente */
  drawFrame(29 + (Math.abs(Math.floor(frame * 0.55)) % 5), scale * 1.07, 0.95);
  drawFrame(16 + (Math.abs(Math.floor(frame * 0.55)) % 4), scale);
}

/* ---------- Lobo cinza da Floresta (quest do Pai) ----------
   Recorte da primeira folha que Cauã escolheu
   (workspace/sprites-lobo/lobo1.png, grade 12x8 de células
   32x32 sobre fundo verde): o lobo cinza das colunas 9-11,
   fileiras 4-7, sem redesenhar, fundo removido em
   workspace/lobo-cinza/recortar.py para atlas-lobo-cinza.png
   (96x128). Fileiras na ordem frente/esquerda/direita/costas,
   3 quadros cada (o do meio é o parado; andando alterna
   meio-lado-meio-outro lado, como na folha). Conferido na
   folha: fileira 0 = frente (descendo, olhos azuis à vista),
   1 = esquerda, 2 = direita, 3 = costas (subindo). A folha
   não tem fileira de ataque: atacando ele avança de verdade
   na direção do herói com a cabeça baixa (corpo achatado) e
   a mordida aparece na frente do focinho — presas brancas e
   o corte vermelho — para ficar claro que ele mordeu. Só os
   lobos da Floresta (floresta-paz)
   usam essa arte; os da Floresta Verde mantêm o desenho por
   código. Top-down assentado: as patas ficam na base da
   célula, ancoradas em feetY, com a sombra colada embaixo;
   a célula tem 24 unidades u (~70 no mapa, comprimento do
   lobo de lado perto da altura do herói, sem engolir a tela). */
let loboCinzaAtlas: HTMLImageElement | null = null;
function loboCinzaImage(): HTMLImageElement {
  if (!loboCinzaAtlas) {
    loboCinzaAtlas = new Image();
    loboCinzaAtlas.src = atlasLoboCinzaUrl;
  }
  return loboCinzaAtlas;
}

function drawLoboCinza(
  ctx: Ctx, cx: number, feetY: number, u: number,
  frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  const row = dir === "down" ? 0 : dir === "left" ? 1 : dir === "right" ? 2 : 3;
  const cycle = [1, 0, 1, 2];
  const col = pose === "attack"
    ? cycle[Math.abs(Math.floor(frame * 2.2)) % cycle.length] ?? 1
    : pose === "hurt" || !moving ? 1
    : cycle[Math.abs(Math.floor(frame * 0.9)) % cycle.length] ?? 1;
  let scale = (u * 24) / 32;
  scale = Math.min(scale, (ctx.canvas.width - 6) / 32, (ctx.canvas.height - 16) / 32);
  /* mordida: avanço forte na direção do herói, corpo achatado
     com a cabeça baixa no auge do avanço (squash ancorado nas
     patas, sem sair do chão) */
  const bite = pose === "attack" ? Math.abs(Math.sin(frame * 1.7)) : 0;
  const dw = 32 * scale * (1 + bite * 0.1);
  const dh = 32 * scale * (1 - bite * 0.14);
  const lunge = bite * u * 5.2;
  const lx = dir === "left" ? -lunge : dir === "right" ? lunge : 0;
  const ly = dir === "up" ? -lunge : dir === "down" ? lunge : 0;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(
    cx + lx * 0.6, feetY + ly * 0.6 - u * 1.1,
    dw * (dir === "left" || dir === "right" ? 0.44 : 0.32), u * 2,
    0, 0, Math.PI * 2,
  );
  ctx.fill();
  const img = loboCinzaImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, col * 32, row * 32, 32, 32, cx + lx - dw / 2, feetY + ly - dh, dw, dh);
  ctx.restore();
  /* a mordida em si, na frente do focinho e na direção certa:
     duas presas brancas fechando e o corte vermelho do golpe,
     mais fortes no auge do avanço */
  if (pose === "attack" && bite > 0.25) {
    const hx = dir === "left" ? cx + lx - dw * 0.5
      : dir === "right" ? cx + lx + dw * 0.5 : cx + lx;
    const hy = dir === "down" ? feetY + ly - dh * 0.16
      : dir === "up" ? feetY + ly - dh * 0.92
      : feetY + ly - dh * 0.46;
    const s = u * (2.6 + bite * 1.8);
    ctx.save();
    ctx.globalAlpha = Math.min(1, bite * 1.15);
    ctx.lineJoin = "round";
    /* corte vermelho em arco, abrindo para onde ele morde */
    ctx.strokeStyle = "#e8452c";
    ctx.lineWidth = Math.max(2, u * 0.85);
    ctx.beginPath();
    if (dir === "left") ctx.arc(hx + s * 0.4, hy, s, Math.PI * 0.62, Math.PI * 1.38);
    else if (dir === "right") ctx.arc(hx - s * 0.4, hy, s, -Math.PI * 0.38, Math.PI * 0.38);
    else if (dir === "down") ctx.arc(hx, hy - s * 0.4, s, Math.PI * 0.12, Math.PI * 0.88);
    else ctx.arc(hx, hy + s * 0.4, s, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    /* presas: triângulos brancos de cima e de baixo fechando
       na boca, apontando para a direção da mordida */
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(20,10,4,0.85)";
    ctx.lineWidth = 1.4;
    const fang = (ox: number, oy: number, tx: number, ty: number) => {
      ctx.beginPath();
      ctx.moveTo(hx + ox - s * 0.34, hy + oy);
      ctx.lineTo(hx + ox + s * 0.34, hy + oy);
      ctx.lineTo(hx + tx, hy + ty);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    if (dir === "left" || dir === "right") {
      const fwd = dir === "left" ? -1 : 1;
      fang(0, -s * 0.52, fwd * s * 0.72, -s * 0.06);
      fang(0, s * 0.52, fwd * s * 0.72, s * 0.06);
    } else {
      const fwd = dir === "down" ? 1 : -1;
      fang(-s * 0.52, 0, -s * 0.06, fwd * s * 0.72);
      fang(s * 0.52, 0, s * 0.06, fwd * s * 0.72);
    }
    ctx.restore();
  }
}


/* ---------- Monstros revisados do ZIP ---------- */
/* Uma pose por monstro: altura do corpo no quadro 64x64 (refH) e
   altura alvo em unidades u do drawMonster (u~2,9 no mapa,
   herói com ~46px): slime baixinho, lobo comprido de lado,
   goblin/esqueleto/assassino perto da altura do herói e o
   orc grandão acima dele. Andando balança nos pés, atacando
   avança na direção do golpe, apanhando clareia e achata;
   nenhuma pose é redesenhada. */
const REVISADO_MONSTRO: Partial<Record<MonsterType, {
  url: string; refH: number; targetU: number; hue?: number;
}>> = {
  slime: { url: monstroSlimeUrl, refH: 27.57, targetU: 11.5 },
  "slime-paz": { url: monstroSlimeUrl, refH: 27.57, targetU: 11.5 },
  "slime-verde": { url: monstroSlimeUrl, refH: 27.57, targetU: 11.5 },
  "slime-azul": { url: monstroSlimeUrl, refH: 27.57, targetU: 11.5, hue: 105 },
  lobo: { url: monstroLoboUrl, refH: 33.72, targetU: 13.5 },
  "lobo-mamaco": { url: monstroLoboUrl, refH: 33.72, targetU: 13.5 },
  assassino: { url: monstroAssassinoUrl, refH: 42.83, targetU: 16 },
  goblin: { url: monstroGoblinUrl, refH: 39.38, targetU: 15.5 },
  "goblin-guerreiro": { url: monstroGoblinUrl, refH: 39.38, targetU: 15.5 },
  esqueleto: { url: monstroEsqueletoUrl, refH: 41.6, targetU: 16 },
  "esqueleto-mamaco": { url: monstroEsqueletoUrl, refH: 41.6, targetU: 16 },
  orc: { url: monstroOrcUrl, refH: 46.03, targetU: 19 },
};
const revisadoMonstroImages = new Map<string, HTMLImageElement>();
function revisadoMonstroImage(url: string): HTMLImageElement {
  let img = revisadoMonstroImages.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    revisadoMonstroImages.set(url, img);
  }
  return img;
}

function drawMonstroRevisado(
  ctx: Ctx, cx: number, feetY: number, u: number,
  type: MonsterType, frame: number, dir: Dir, pose: MonsterPose, moving: boolean,
) {
  const art = REVISADO_MONSTRO[type];
  if (!art) return;
  let scale = (u * art.targetU) / art.refH;
  scale = Math.min(scale, (ctx.canvas.width - 6) / 64, (ctx.canvas.height - 16) / 64);
  const dw = 64 * scale;
  /* poses: ataque avança e achata no auge, dano achata e
     clareia, morte afunda achatando (frame vem 0..8), andando
     balança nos pés e parado respira leve sem sair do chão */
  const pulse = Math.abs(Math.sin(frame * 1.7));
  const lunge = pose === "attack" ? pulse * u * 3.6 : 0;
  const lx = dir === "left" ? -lunge : dir === "right" ? lunge : 0;
  const ly = dir === "up" ? -lunge * 0.7 : dir === "down" ? lunge * 0.7 : 0;
  const squash = pose === "die" ? Math.max(0.35, 1 - Math.max(0, frame) / 8 * 0.65)
    : pose === "attack" ? 1 - pulse * 0.07
    : pose === "hurt" ? 0.92
    : moving ? 1 + Math.sin(frame * 2.8) * 0.02
    : 1 + Math.sin(frame * 0.9) * 0.012;
  const lift = moving && pose === "idle"
    ? Math.abs(Math.sin(frame * 1.4)) * u * 0.8 : 0;
  const dh = 64 * scale * squash;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx + lx * 0.6, feetY + ly * 0.6 + u * 0.4,
    Math.max(u * 4.6, dw * 0.3), u * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = revisadoMonstroImage(art.url);
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const filters: string[] = [];
  if (art.hue) filters.push(`hue-rotate(${art.hue}deg) saturate(1.25)`);
  if (pose === "hurt") filters.push("brightness(1.9) saturate(0.35)");
  if (filters.length) ctx.filter = filters.join(" ");
  const x = cx + lx - dw / 2;
  const y = feetY + ly - lift - 56.69 * scale * squash;
  if (dir === "left") {
    ctx.translate(cx + lx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, x - (cx + lx), y, dw, dh);
  } else {
    ctx.drawImage(img, x, y, dw, dh);
  }
  ctx.restore();
}

export function drawMonster(ctx: Ctx, cx: number, feetY: number, u: number, type: MonsterType, frame: number, dir: Dir, pose: MonsterPose = "idle", moving = true, area?: AreaId) {
  /* sprites revisadas do ZIP nos monstros correspondentes:
     slime/lobo/goblin/esqueleto (e variantes) e os novos
     assassino/orc desenham pela pose nova em toda área */
  if (REVISADO_MONSTRO[type]) {
    drawMonstroRevisado(ctx, cx, feetY, u, type, frame, dir, pose, moving);
    return;
  }
  if (type === "fantasma-oeste") {
    drawFantasmaOeste(ctx, cx, feetY, u, frame, dir, pose, moving);
    return;
  }
  if (type === "vampiro-verde" || type === "vampiro-azul" || type === "vampiro-vermelho") {
    drawVampiroOeste(ctx, cx, feetY, u,
      type === "vampiro-verde" ? 1 : type === "vampiro-azul" ? 2 : 3,
      frame, dir, pose, moving);
    return;
  }
  if (type === "lobo" && area === "floresta-paz") {
    drawLoboCinza(ctx, cx, feetY, u, frame, dir, pose, moving);
    return;
  }
  if (type === "guardiao") {
    drawGuardiao(ctx, cx, feetY, u, frame, dir, pose, moving);
    return;
  }
  if (type === "slime-paz") {
    drawSlimePaz(ctx, cx, feetY, u, frame, dir, pose, moving);
    return;
  }
  if (type === "golem-pedra") {
    drawGolemPedra(ctx, cx, feetY, u, frame, dir, pose, moving);
    return;
  }
  if (MOBS_MASMORRA_ART[type]) {
    drawMobMasmorra(ctx, cx, feetY, u, type, frame, dir, pose, moving);
    return;
  }
  if (MAMACO_ART[type]) {
    drawMamacoMonster(ctx, cx, feetY, u, type, frame, dir, pose);
    return;
  }
  const bob = Math.sin(frame * 0.9) * u * 0.5;
  const flip = dir === "left" ? -1 : 1;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.4, u * (type === "golem" ? 8 : 5), u * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const P = (gx: number, gy: number, gw: number, gh: number, c: string) =>
    px(ctx, cx + flip * gx * u - (flip < 0 ? gw * u : 0), feetY + gy * u, gw * u, gh * u, c);

  if (type === "slime") {
    const sq = Math.sin(frame * 1.4) * 0.8;
    P(-5, -6.4 + sq * 0.4, 10, 6.4 - sq * 0.4, "#3ecf5a");
    P(-4, -8 + sq * 0.4, 8, 2.4, "#3ecf5a");
    P(-4, -8 + sq * 0.4, 3, 1.4, "#8df0a4");
    P(-2.6, -4.6, 1.4, 2, "#123d1c"); P(1.4, -4.6, 1.4, 2, "#123d1c");
    P(-0.9, -2.2, 1.8, 0.7, "#1e7a3c");
    P(-5, -1.2, 10, 1.2, "#27a04b");
  } else if (type === "lobo") {
    const step = frame % 2 === 0 ? 0.8 : -0.4;
    P(-6.4, -7.6 + bob * 0.3, 11, 4.6, "#5a6068"); // corpo
    P(-6.4, -8.6 + bob * 0.3, 9, 1.4, "#3f444c"); // crina
    P(4.2, -9.6 + bob * 0.3, 4.4, 4.2, "#6a7078"); // cabeça
    P(8, -7.8 + bob * 0.3, 2.6, 2, "#7d838c"); // focinho
    P(9.8, -7.4 + bob * 0.3, 0.9, 0.9, "#16181c");
    P(4.8, -11.4 + bob * 0.3, 1.4, 2, "#3f444c"); P(7, -11.2 + bob * 0.3, 1.4, 1.8, "#3f444c"); // orelhas
    P(6.6, -8.6 + bob * 0.3, 1, 1, "#ffd23e"); // olho
    P(8.4, -5.9 + bob * 0.3, 1.6, 0.7, "#ffffff"); // presas
    P(-9.6, -9.4 + bob * 0.3, 3.6, 2, "#4a4f57"); // rabo
    P(-5.6, -3.4, 1.8, 3.4 + step * 0.4, "#4a4f57");
    P(-2.4, -3.4, 1.8, 3.4 - step * 0.4, "#5a6068");
    P(1.6, -3.4, 1.8, 3.4 - step * 0.4, "#4a4f57");
    P(4.2, -3.4, 1.8, 3.4 + step * 0.4, "#5a6068");
  } else if (type === "goblin") {
    const step = frame % 2 === 0 ? 1 : -0.6;
    P(-3.4, -4.6, 2, 4.2, "#4a3220"); P(1.6, -4.6, 2, 4.2, "#4a3220");
    P(-3.8 + step * 0.3, -0.9, 2.4, 0.9, "#2b1c10"); P(1.6 - step * 0.3, -0.9, 2.4, 0.9, "#2b1c10");
    P(-3.6, -9.4 + bob * 0.4, 7.2, 5.2, "#7a4a22"); // colete
    P(-3.6, -9.4 + bob * 0.4, 7.2, 1, "#96602f");
    P(-5.4, -9 + bob * 0.4, 1.9, 4.6, "#5da244"); P(3.6, -9 + bob * 0.4, 1.9, 4.6, "#5da244");
    P(4.8, -13.4 + bob * 0.4, 1, 5, "#dfe6f2"); P(4.2, -8.6 + bob * 0.4, 2.2, 0.8, "#c98a2d"); // adaga
    P(-3.8, -15.6 + bob * 0.4, 7.6, 6.4, "#6db954"); // cabeça
    P(-7, -14.6 + bob * 0.4, 3.4, 1.6, "#5da244"); P(3.6, -14.6 + bob * 0.4, 3.4, 1.6, "#5da244"); // orelhas
    P(-2.2, -12.6 + bob * 0.4, 1.3, 1.7, "#7a1410"); P(1.2, -12.6 + bob * 0.4, 1.3, 1.7, "#7a1410");
    P(-1.6, -10.2 + bob * 0.4, 3.4, 0.8, "#2e4a22");
    P(-1.2, -10.2 + bob * 0.4, 0.8, 1.2, "#ffffff"); P(1, -10.2 + bob * 0.4, 0.8, 1.2, "#ffffff");
  } else if (type === "morcego") {
    const flap = Math.sin(frame * 2.2) * 2.2;
    const fy = -9 + bob;
    P(-9.4, fy - 2.6 - flap, 6.4, 3.4, "#4a3a6e");
    P(3, fy - 2.6 - flap, 6.4, 3.4, "#4a3a6e");
    P(-7.6, fy + 0.4 - flap * 0.5, 4.6, 2.2, "#3a2c58");
    P(3, fy + 0.4 - flap * 0.5, 4.6, 2.2, "#3a2c58");
    P(-3.2, fy - 3, 6.4, 6.8, "#5d4a86");
    P(-3, fy - 5.6, 1.6, 2.8, "#4a3a6e"); P(1.4, fy - 5.6, 1.6, 2.8, "#4a3a6e");
    P(-1.9, fy - 1.2, 1.2, 1.6, "#ff4757"); P(0.9, fy - 1.2, 1.2, 1.6, "#ff4757");
    P(-1.2, fy + 1.6, 0.8, 1.4, "#ffffff"); P(0.6, fy + 1.6, 0.8, 1.4, "#ffffff");
  } else if (type === "esqueleto") {
    const step = frame % 2 === 0 ? 1 : -0.6;
    P(-3, -5, 1.7, 4.6, "#e8e4d8"); P(1.4, -5, 1.7, 4.6, "#d8d2c2");
    P(-3.4 + step * 0.3, -0.9, 2.2, 0.9, "#c9c2ae"); P(1.4 - step * 0.3, -0.9, 2.2, 0.9, "#c9c2ae");
    P(-3.6, -10.6 + bob * 0.4, 7.2, 6, "#e8e4d8");
    for (let i = 0; i < 3; i++) P(-3.6, -9.4 + i * 1.7 + bob * 0.4, 7.2, 0.7, "#8f887a");
    P(-0.7, -9.8 + bob * 0.4, 1.4, 4.6, "#b8b09a");
    P(-5.6, -10.2 + bob * 0.4, 1.8, 5.4, "#e8e4d8"); P(3.8, -10.2 + bob * 0.4, 1.8, 5.4, "#e8e4d8");
    P(4.6, -15 + bob * 0.4, 1.1, 6, "#cfd8e6"); P(3.9, -9.2 + bob * 0.4, 2.4, 0.8, "#8a6a3a");
    P(-3.6, -17 + bob * 0.4, 7.2, 6.6, "#f2eee2");
    P(-2.4, -14.6 + bob * 0.4, 1.8, 2.2, "#16121e"); P(0.8, -14.6 + bob * 0.4, 1.8, 2.2, "#16121e");
    P(-1.9, -14 + bob * 0.4, 0.8, 0.8, "#57c8ff"); P(1.3, -14 + bob * 0.4, 0.8, 0.8, "#57c8ff");
    P(-0.5, -12.4 + bob * 0.4, 1, 1.2, "#8f887a");
    for (let i = 0; i < 4; i++) P(-2.2 + i * 1.2, -11.2 + bob * 0.4, 0.6, 1, "#c9c2ae");
    P(1.8, -17.8 + bob * 0.4, 1.6, 2.2, "#9b5de5"); // cristal na cabeça
  } else {
    // golem de cristal (chefão)
    const step = frame % 2 === 0 ? 0.7 : -0.4;
    P(-6.4, -6.4, 4.4, 6, "#4a4f63"); P(2.2, -6.4, 4.4, 6, "#3d4256");
    P(-7 + step * 0.3, -1.2, 5.4, 1.2, "#2e3244"); P(1.8 - step * 0.3, -1.2, 5.4, 1.2, "#2e3244");
    P(-7.6, -16.4 + bob * 0.3, 15.2, 10.6, "#565d75");
    P(-7.6, -16.4 + bob * 0.3, 15.2, 2, "#6e7692");
    P(-4.6, -13.6 + bob * 0.3, 3, 3, "#9b5de5"); P(2, -12.4 + bob * 0.3, 2.4, 2.4, "#57c8ff");
    P(-1.4, -11 + bob * 0.3, 2.8, 3.6, "#c77dff");
    P(-11.4, -15.6 + bob * 0.3, 4, 9.6, "#4a4f63"); P(7.6, -15.6 + bob * 0.3, 4, 9.6, "#4a4f63");
    P(-11.8, -6.4 + bob * 0.3, 4.8, 3.4, "#3d4256"); P(7.2, -6.4 + bob * 0.3, 4.8, 3.4, "#3d4256");
    P(-4.4, -21.6 + bob * 0.3, 8.8, 5.6, "#646c86");
    P(-2.8, -19.4 + bob * 0.3, 1.8, 1.4, "#ff4757"); P(1.2, -19.4 + bob * 0.3, 1.8, 1.4, "#ff4757");
    P(-2.4, -17.4 + bob * 0.3, 5, 0.9, "#23273a");
    P(-1.2, -25.4 + bob * 0.3, 2.4, 4.2, "#9b5de5");
    P(-4.4, -24 + bob * 0.3, 1.8, 2.8, "#57c8ff"); P(2.8, -24.4 + bob * 0.3, 1.8, 3.2, "#c77dff");
  }
}

/* ---------- sprites detalhados de natureza (estilo folha de sprites) ----------
   Cada sprite é desenhado uma vez num canvas fora da tela (cache por tipo,
   tom e variante) e reaproveitado com drawImage — fundo transparente,
   sombra suave no chão e copa em cachos de pixels com luz e sombra. */

const spriteCache = new Map<string, HTMLCanvasElement>();

function makeSprite(key: string, w: number, h: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx);
  if (spriteCache.size > 160) spriteCache.clear();
  spriteCache.set(key, c);
  return c;
}

function softShadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.26) {
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
  g.addColorStop(0, `rgba(10,30,14,${alpha})`);
  g.addColorStop(0.72, `rgba(10,30,14,${alpha * 0.55})`);
  g.addColorStop(1, "rgba(10,30,14,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}


/* ---------- cenário das Regiões do Mamaco (recortes da imagem) ----------
   Imagem enviada por Cauã (campo de grama verde viva com entrada de
   caverna de pedra e duas tochas no canto superior esquerdo, caminho
   e manchas de terra marrom, árvores redondas, arbustos, capim,
   flores brancas/rosas/amarelas e rochas cinza). Os elementos foram
   recortados da própria imagem, sem redesenhar (preparados em
   workspace/mamaco-cenario/, atlas transparente 1024x773 em
   assets/atlas-cenario-mamaco.png; a grama do chão é um trecho da
   mesma imagem em assets/grama-mamaco-tile.png, ver chao.ts).
   (x, y) é o centro da base e w a largura desenhada. Cauã testou
   duas vezes e achou o cenário desproporcional: "o mato é
   grandão, meu personagem é pequenininho". Agora a proporção é
   pelo personagem (que nas Regiões do Mamaco é desenhado ~30%
   maior e com a câmera mais perto, ver App.tsx): arbusto, capim
   e flor baixinhos, na altura do joelho/cintura dele; pedra e
   rocha pequenas; árvore com a copa maior que ele sem engolir
   a tela; caverna larga e imponente, mas sem tomar a tela
   toda. Posições e distribuição pelo campo não mudaram — só o
   caminho de terra da caverna encostou na boca dela para não
   ficar desligado dela. Colisão só nos sólidos (caverna, tronco
   das árvores e base das rochas/pedras), acompanhando o desenho;
   arbusto, capim e flor são baixos e não bloqueiam. A terra é
   camada de chão. */
const MAMACO_SCENERY_FRAMES = {
  "caverna": [0, 0, 405, 196],
  "arvore-a": [408, 0, 167, 182],
  "arvore-b": [578, 0, 154, 176],
  "arbusto-a": [735, 0, 91, 57],
  "arbusto-b": [829, 0, 98, 72],
  "capim-grande-a": [0, 199, 109, 74],
  "capim-grande-b": [112, 199, 113, 77],
  "capim-grande-c": [228, 199, 97, 66],
  "capim-a": [328, 199, 78, 64],
  "capim-b": [409, 199, 71, 49],
  "capim-c": [483, 199, 72, 57],
  "flores-mistas": [558, 199, 134, 90],
  "flores-brancas-a": [695, 199, 90, 59],
  "flores-brancas-b": [788, 199, 83, 57],
  "flores-rosas-a": [874, 199, 85, 58],
  "flores-rosas-b": [0, 292, 85, 69],
  "flores-amarelas": [88, 292, 94, 70],
  "rochas-a": [185, 292, 190, 106],
  "rochas-b": [378, 292, 136, 97],
  "rochas-c": [517, 292, 172, 135],
  "rochas-d": [692, 292, 127, 102],
  "pedra-a": [822, 292, 87, 64],
  "pedra-b": [912, 292, 80, 92],
  "pedra-c": [0, 430, 72, 53],
  "terra-caverna": [75, 430, 332, 245],
  "terra-a": [410, 430, 147, 138],
  "terra-b": [560, 430, 132, 123],
  "terra-c": [695, 430, 185, 129],
  "terra-d": [0, 678, 147, 95],
  "terra-e": [150, 678, 54, 39],
} as const;

export type MamacoSceneryFrame = keyof typeof MAMACO_SCENERY_FRAMES;

export interface MamacoProp {
  frame: MamacoSceneryFrame;
  x: number; y: number; w: number;
  flip?: boolean;
  solid?: "caverna" | "arvore" | "rocha" | "pedra";
}

const MP = (
  frame: MamacoSceneryFrame, x: number, y: number, w: number,
  extra: Partial<MamacoProp> = {},
): MamacoProp => ({ frame, x, y, w, ...extra });

/** Caminho de terra saindo da caverna e manchas de terra do campo. */
export const MAMACO_DIRT: MamacoProp[] = [
  /* caminho saindo da caverna, encostado na boca dela */
  MP("terra-caverna", 222, 326, 142),
  MP("terra-e", 535, 360, 26),
  MP("terra-a", 875, 480, 68, { flip: true }),
  MP("terra-b", 545, 760, 63),
  MP("terra-c", 1045, 845, 78),
  MP("terra-d", 575, 1055, 74),
];

/** Caverna, árvores, rochas, arbustos, capim e flores do cenário,
    na mesma distribuição da imagem (caverna no canto superior
    esquerdo, árvores redondas e rochas espalhadas pelo campo). */
export const MAMACO_PROPS: MamacoProp[] = [
  /* entrada da caverna com arco de pedras e as duas tochas */
  MP("caverna", 185, 218, 170, { solid: "caverna" }),
  /* árvores redondas de tronco marrom */
  MP("arvore-a", 665, 212, 62, { solid: "arvore" }),
  MP("arvore-b", 1125, 228, 58, { solid: "arvore", flip: true }),
  MP("arvore-b", 1438, 382, 64, { solid: "arvore" }),
  MP("arvore-b", 132, 535, 61, { solid: "arvore", flip: true }),
  MP("arvore-a", 1048, 625, 54, { solid: "arvore" }),
  MP("arvore-a", 138, 945, 66, { solid: "arvore" }),
  MP("arvore-a", 1370, 978, 69, { solid: "arvore", flip: true }),
  /* conjuntos de rochas cinza */
  MP("rochas-a", 1395, 185, 56, { solid: "rocha" }),
  MP("rochas-b", 1330, 705, 46, { solid: "rocha" }),
  MP("rochas-c", 128, 770, 52, { solid: "rocha" }),
  MP("rochas-c", 150, 1088, 54, { solid: "rocha", flip: true }),
  MP("rochas-d", 1485, 1062, 52, { solid: "rocha" }),
  /* pedras soltas */
  MP("pedra-a", 1255, 462, 30, { solid: "pedra" }),
  MP("pedra-b", 505, 940, 28, { solid: "pedra" }),
  MP("pedra-c", 1215, 905, 26, { solid: "pedra" }),
  MP("pedra-c", 620, 1015, 23, { solid: "pedra", flip: true }),
  /* arbustos verdes (baixos, sem colisão) */
  MP("arbusto-b", 760, 585, 27),
  MP("arbusto-b", 555, 330, 28),
  MP("arbusto-a", 945, 430, 27),
  MP("arbusto-a", 680, 660, 26),
  MP("arbusto-b", 365, 775, 29),
  MP("arbusto-b", 1475, 835, 29),
  MP("arbusto-a", 1055, 945, 28),
  /* flores brancas, rosas e amarelas */
  MP("flores-mistas", 905, 180, 36),
  MP("flores-mistas", 985, 345, 31, { flip: true }),
  MP("flores-brancas-a", 260, 625, 28),
  MP("flores-brancas-b", 455, 610, 25, { flip: true }),
  MP("flores-rosas-a", 1490, 595, 27),
  MP("flores-brancas-b", 1385, 815, 27),
  MP("flores-rosas-b", 650, 920, 27),
  MP("flores-amarelas", 1468, 925, 28),
  /* moitas de capim */
  MP("capim-c", 720, 150, 22),
  MP("capim-grande-a", 1215, 205, 30),
  MP("capim-b", 1450, 285, 23),
  MP("capim-b", 815, 300, 24),
  MP("capim-a", 455, 455, 26),
  MP("capim-a", 1240, 560, 27, { flip: true }),
  MP("capim-b", 585, 565, 23),
  MP("capim-grande-b", 90, 665, 32),
  MP("capim-c", 930, 760, 24, { flip: true }),
  MP("capim-c", 300, 855, 25),
  MP("capim-grande-c", 760, 855, 30),
  MP("capim-grande-a", 350, 1055, 29),
];

/** Colisão dos sólidos do cenário: parede da caverna, tronco das
    árvores e base das rochas/pedras, acompanhando o desenho
    proporcional. O resto é baixo e passa; portal, caminhos e
    monstros livres. */
export function mamacoSceneryCollides(x: number, y: number): boolean {
  for (const p of MAMACO_PROPS) {
    if (!p.solid) continue;
    if (p.solid === "caverna") {
      if (x > p.x - p.w * 0.45 && x < p.x + p.w * 0.45 &&
          y > p.y - p.w * 0.475 && y < p.y - 4) return true;
    } else if (p.solid === "arvore") {
      if (Math.hypot(x - p.x, y - (p.y - 2)) < 7) return true;
    } else if (p.solid === "rocha") {
      const dx = (x - p.x) / (p.w * 0.38);
      const dy = (y - (p.y - 8)) / Math.max(9, p.w * 0.17);
      if (dx * dx + dy * dy < 1) return true;
    } else {
      const dx = (x - p.x) / (p.w * 0.36);
      const dy = (y - (p.y - 5)) / 7;
      if (dx * dx + dy * dy < 1) return true;
    }
  }
  return false;
}

let mamacoSceneryAtlas: HTMLImageElement | null = null;
function mamacoSceneryImage(): HTMLImageElement {
  if (!mamacoSceneryAtlas) {
    mamacoSceneryAtlas = new Image();
    mamacoSceneryAtlas.src = atlasCenarioMamacoUrl;
  }
  return mamacoSceneryAtlas;
}

/** Desenha um recorte do cenário com a base em (x, y), pixelado.
    Por cima do recorte só a sombra no chão e, na caverna, o brilho
    tremulando das duas tochas acesas. */
export function drawMamacoProp(ctx: Ctx, prop: MamacoProp, t = 0, calm = false) {
  const [sx, sy, sw, sh] = MAMACO_SCENERY_FRAMES[prop.frame];
  const height = prop.w * (sh / sw);
  if (prop.solid || prop.frame.startsWith("arbusto")) {
    softShadow(ctx, prop.x + prop.w * 0.04, prop.y - 1,
      prop.w * 0.38, Math.max(2, prop.w * 0.07), 0.24);
  }
  const img = mamacoSceneryImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (prop.flip) {
    ctx.translate(prop.x, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, -prop.w / 2, prop.y - height, prop.w, height);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, prop.x - prop.w / 2, prop.y - height, prop.w, height);
  }
  ctx.restore();
  if (prop.frame === "caverna") {
    /* brilho das tochas do recorte (centros das chamas na imagem) */
    const flicker = calm ? 0.5 : 0.5 + Math.sin(t * 9.3) * 0.22 + Math.sin(t * 23.7) * 0.12;
    for (const fx of [58, 245]) {
      const tx = prop.x + ((fx / sw) - 0.5) * prop.w;
      const ty = prop.y - (1 - 112 / sh) * height;
      const glow = ctx.createRadialGradient(tx, ty, 1, tx, ty, 23);
      glow.addColorStop(0, `rgba(255,190,80,${0.34 + flicker * 0.16})`);
      glow.addColorStop(0.55, `rgba(255,130,40,${0.14 + flicker * 0.08})`);
      glow.addColorStop(1, "rgba(255,120,30,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tx, ty, 23, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}


/* ---------- Masmorra do Mamaco (cenário da imagem de Cauã) ----------
   A imagem que Cauã mandou (1179x786) entra inteira como base do
   mapa, sem esticar nem deformar, em cerca de metade do tamanho
   inicial (Cauã achou desproporcional): 800 de largura por 534 de
   altura, centrada no mapa de 1600x1120, com a câmera seguindo o
   herói no mesmo zoom/proporção das Regiões do Mamaco — cristais,
   cachoeiras, suportes e acampamento legíveis sem engolir a tela. Paredes de
   rocha roxa, lagos/cachoeiras, cristais grandes, suportes de
   madeira, carrinho de mina e acampamento bloqueiam; chão de
   terra, escadas, círculo mágico e a ponte de madeira são
   transitáveis. A colisão é o mapa de chão gerado da própria
   imagem (abaixo), então o clique para andar desvia igual ao
   andar manual, e só bloqueia o que se vê bloqueando.
   Objetos altos (cristal central, suportes, portão, barraca,
   carrinho, cristais grandes) são redesenhados por cima com
   recorte da própria imagem na profundidade da base: quem está
   atrás deles some atrás, quem está na frente passa na frente. */
export const MASMORRA_RECT = { x: 400, y: 293, w: 800, h: 534 };
const MASMORRA_IMG_W = 1179;
const masmorraScale = MASMORRA_RECT.w / MASMORRA_IMG_W;
const masmorraToWorld = (ix: number, iy: number) => ({
  x: MASMORRA_RECT.x + ix * masmorraScale,
  y: MASMORRA_RECT.y + iy * masmorraScale,
});
const masmorraToImage = (x: number, y: number) => ({
  x: (x - MASMORRA_RECT.x) / masmorraScale,
  y: (y - MASMORRA_RECT.y) / masmorraScale,
});

type MasmorraPoint = [number, number];

/* Mapa de chão transitável da masmorra, gerado a partir da própria
   imagem do cenário (masmorra-mamaco.jpg): terra, escadas, círculo
   mágico e o tabuleiro de madeira da ponte são chão; parede de
   rocha, água dos lagos/cachoeiras, cristais grandes, postes dos
   suportes, barraca, mesa, carrinho e tochas bloqueiam. Grade de
   6px da imagem (196x131 células), 1 bit por célula em base64.
   Antes a colisão era polígonos desenhados à mão, mais largos que
   o desenho: Cauã batia em parede invisível no meio da terra e,
   na ponte, a área "segura" cobria a água do lado, então ele
   flutuava sobre o lago. Agora só bloqueia o que se vê
   bloqueando, e da ponte só o tabuleiro é transitável: dos lados
   é água, então não dá para cair nem andar sobre ela. */
const MASMORRA_GRID_COLS = 196;
const MASMORRA_GRID_ROWS = 131;
const MASMORRA_GRID_CELL = 6;
const MASMORRA_GRID_B64 =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAH8fAQAAAAAAAAAAAAAAAAAAAAAAHAAAAAf/+" +
  "DgAAAAAAAAAAAAAAAAAAAAAAcAAAAB//4PAAAAAAHgAAAAAAAAAAAAA4DwAIwB///g8AAAAAB/AAAAAAAAAAAAAHwfAf/4f/" +
  "/+DwAAAAAP+AAAAAAAAAAAAAfB8H//////8fAAAAAB/+AAAAAAAAAAAAB8H3////////8AAAAAP//AAAAAAAAAAAAH8f////" +
  "/////wAAAAA//+AAAAAAAAAAAAf5//////////AAAAAB//wAAAAAAAAAAAB/n//4P/8AH/8AAAAGP//AAAAAAAAAAAAD+f/8" +
  "Af/AAH/wAAAP///8AAAAAAAAAAAAP///gB/8AAP/AAAB////4AAAAAAAAAAAA///+AH/wAA/8AAAf////gAAAAAAAAAAAB//" +
  "/4Af/AAD/wAAP////gAAAAAAAAAAAAD///AB/8AAP/8AA////+AAAAAAAAAAAAAH//8AH/wAA//4AD////gAAAAAAAAAAAAA" +
  "P/5wAf/AYD7/gAH//4AAAAAAAAYAAAAAAf/vAB/8D8PD8AAf//AAAAAAAABx4AAAAA//+AH/4Hw8DgAD//4AAAAAAAAH/wAA" +
  "AAD//8A//wfAAGAAP//gAAAAAAAAf/AAAAAP//wD//g4AA4AA//+AAAAAAAAA4+AAAAB//+Af//PgEPgAD//4AAAAAAAADjw" +
  "AAAAH//4A////j5+AAP//gAAAAAAP4eOAAAAAf//AB/////n4AAP/+AAAAAAB/w44AAAAH//8AH////+fgAA//4AAAAAAH/j" +
  "nwYAAA///gA//////+AAD//gAAAAAA//////AAH//+AH//////8AAP//AAAAAAH//////AB///4D///////4AA///8AAAAAf" +
  "4D///+AP///x////////gAH///wAAAAB/AH////A////////////+AB////AAAAAH8Af///+D////////////4AP///4AAAA" +
  "AfwB/////f////////////gD////AAAAAB/AH/////////////////8A///8AAAAAAP8Af////////////H////wH//4AAAA" +
  "AAB/4D////////////wP////v///AAAAAAAP/8////////////+Af///////4AAAAAAA///////////////gA//////8AAAA" +
  "AAAAD//////////////4AB//////AAAAAAAAAD/MP//+P//////+AAH/////4AAAAAAAAAH8A///gj//////wAAH////+AAA" +
  "AAAAAAAEAAP/8AB/H///+AAAP////wAAAAAAAAAAAAA//AAHYI///4AAA////+AAAAAAAAAAAAAD/4AAAAP///AAAD////4A" +
  "AAAAAAAAAAAAP/wAAAB///4AAAH////AAAAAAAAAAAAAA//AAAAH///gAAAA///wAAAAAAAAAAAAAAP8AA4w///8AAAAB//+" +
  "AAAAAAAAAAAAAeA/AAPn////gAAAAP//4AAAAAAAAAAAAf4D8AA/////+AAAAA///gAAAAAAAAAAAB/gAAAD7////wAAAAD/" +
  "/8AAAAAAAAAAAAD8AAAAP/////gAAAAf//wAAAAAAAAAAAAf4DAAA+/////gAAAD///AAAAAAAAAAAAf//8AADz////+AAAA" +
  "///8AAAAAAAAAAAD///wAAOP////8AAAP//8AAAAAAAAAAAAP7/8AAAQf////4AD////AAAAAAAAAAAAB/HHwAAAB///////" +
  "////gAAAAAAAAAAAAP8YHAAAEP//////////4AAAAB4AAAAAAA/xgAAAA////////////AAAAAPwAAAAAAB/HAAAAP//////" +
  "/////wAAAAA/AAAAAAAH8cAAAD///////////8AAAAAH+AAAAAAAfx8AAP////////////wAAAAH/8AAAAAAB/H/AA//////" +
  "/////8f4MAAB//wAAAAAAH8f+AD///////////f//4AAP//AAAAAAAP//+AP//////////4H//gAB//4AAAAAAAf///B////" +
  "/3////4Af/mAAP/gAAAAAAAAf//8////+cP////ABn+AAB/8AAAAAAAAA////////8A////8AGfQAAH/wAAAAAAAAB//////" +
  "///D////gAZ8AAA/+AAAAAAAAAD////////+P///8ABnwIA//5AAAAAAAAAP////////9////gAAfh+P//OgAAAAAAAA////" +
  "/////////8AAB/H///4/AAAAAAAAD/////////////wAAH+f///j8AAAAAAAAP/////////////AAAf////+HwAAAAAAAD//" +
  "/////x//////AAH/////8fAAAAAAAA//////+OD//////AA///////8AAAAAAAH//////wAP//////4H///////gAAAAAAA/" +
  "//////AQf//////////////gCAAAAAAB//////8Bg//////////////8A8AAAAAAAP/////wOB//////////////wHwAAAAA" +
  "AAP/////B8H//////////////AfgAAAAAAAf////8Hgf//////////wf/+D//wAAAAAB8////weD//////////8A//////gA" +
  "AAAABh////B4f//////////gD/////+AAAAAAAH///+P///////////8AH/n///4AAAAAAAf/+P//x//////////wAfwH///" +
  "gAAAAAAD/+A//wH//////////AB/AP//+AAAAAAAPAAD/+AP/////////8AGAAH//4AAAAAAAQAAP/wAf/f///////4AYAAD" +
  "//AAAAAAAAAAAP+AB/8////////gDgAAB/8AAAAAAAAAAA5wAH5h/////8f/AeAAAAeAAAAAAAAAAAAAAAfGD/////x//H4A" +
  "AAAAAAAAAAAAAAAAAAB84D/////D//+AAAAAAAAAAAAAAAAAAAAHzAH///+cAH/wAAAAAAAAAAAAAAAAAAAA+AAf/8HxwAP/" +
  "AAAAAAAAAAAAAAAAAAAADwD8//gAAAAA/AAAAAAAAAAAAAAAAAAAAMAPz/+AAAAAAMAAAAAAAAAAAAAAAAAAAAAB/P/4AAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAP8//gAAAAAAAAAAAAAAAAAAAAAAAAAAAB/j/+AAAAAAAAAAAAAAAAAAAAAAAAAAAAPgP/4AA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAA8A//gAAAAAAAAAAAAAAAAAAAAAAAAAAADwD/+AAAAAAAAAAAAAAAAAAAAAAAAAAAAPAP/4" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAA8A//gAAAAAAAAAAAAAAAAAAAAAAAAAAADwH//AQAAAAAAAAAAAAAAAAAAAAAAAAAAHh/" +
  "//DAAAAAAAAAAAAAAAAAAAAAAAAAAAf////8AAAAAAAAAAAAAAAAAAAAAAAAAAD/////wAAAAAAAAAAAAAAAAAAAAAAAAAAH" +
  "/////AAAAAAAAAAAAAAAAAAAAAAAAAAAP////8AAAAAAAAAAAAAAAAAAAAAAAAAAAf////AAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AB////4AAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAA";;
let masmorraGridBits: Uint8Array | null = null;
function masmorraWalkableImagePoint(ix: number, iy: number): boolean {
  if (!masmorraGridBits) {
    const bin = atob(MASMORRA_GRID_B64);
    masmorraGridBits = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) masmorraGridBits[i] = bin.charCodeAt(i);
  }
  const cx = Math.floor(ix / MASMORRA_GRID_CELL);
  const cy = Math.floor(iy / MASMORRA_GRID_CELL);
  if (cx < 0 || cy < 0 || cx >= MASMORRA_GRID_COLS || cy >= MASMORRA_GRID_ROWS) return false;
  const idx = cy * MASMORRA_GRID_COLS + cx;
  return ((masmorraGridBits[idx >> 3] ?? 0) >> (7 - (idx & 7)) & 1) === 1;
}

/** Colisão da masmorra (a mesma nas três seções): vale a caixa
    pequena dos pés — centro e uma folguinha nas laterais — sobre
    o mapa de chão da imagem, então encostar na parede/água para
    no desenho, sem parede invisível na terra aberta. Parede
    invisível só nas bordas externas do cenário: ninguém — herói a
    pé ou montado, Cauã jr ou mob, com joystick, teclado ou toque
    no mapa — cai da borda do jogo nem fica preso fora da área. A
    parede fica dentro da rocha da borda, sem fechar o portão de
    baixo (saída) nem os portais de cima. */
export function masmorraCollides(x: number, y: number): boolean {
  if (x < MASMORRA_RECT.x + 16 || x > MASMORRA_RECT.x + MASMORRA_RECT.w - 16 ||
      y < MASMORRA_RECT.y + 16 || y > MASMORRA_RECT.y + MASMORRA_RECT.h - 16) {
    return true;
  }
  for (const [ox, oy] of [[0, 0], [3, 0], [-3, 0], [0, 2], [0, -2]] as [number, number][]) {
    const p = masmorraToImage(x + ox, y + oy);
    if (!masmorraWalkableImagePoint(p.x, p.y)) return true;
  }
  return false;
}

let masmorraImg: HTMLImageElement | null = null;
function masmorraImage(): HTMLImageElement {
  if (!masmorraImg) {
    masmorraImg = new Image();
    masmorraImg.src = masmorraMamacoUrl;
  }
  return masmorraImg;
}

/** Cenário inteiro da masmorra como camada do chão, com brilho
    tremulando nas tochas e nos cristais por cima da imagem
    (parado com "reduzir animações"). */
export function drawMasmorra(ctx: Ctx, t = 0, calm = false, semPortal = false) {
  ctx.fillStyle = "#070510";
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  const img = masmorraImage();
  if (img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, MASMORRA_RECT.x, MASMORRA_RECT.y, MASMORRA_RECT.w, MASMORRA_RECT.h);
    ctx.restore();
  } else {
    ctx.fillStyle = "#2a2138";
    ctx.fillRect(MASMORRA_RECT.x, MASMORRA_RECT.y, MASMORRA_RECT.w, MASMORRA_RECT.h);
  }
  const flicker = calm ? 0.5 : 0.5 + Math.sin(t * 9.3) * 0.22 + Math.sin(t * 23.7) * 0.12;
  const glow = (ix: number, iy: number, r: number, color: string, alpha: number) => {
    const p = masmorraToWorld(ix, iy);
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const [ix, iy] of [[522, 688], [660, 688], [400, 128], [705, 88], [925, 218]] as [number, number][]) {
    glow(ix, iy, 24, "255,150,50", 0.16 + flicker * 0.12);
  }
  const pulse = calm ? 0.5 : 0.5 + Math.sin(t * 2.2) * 0.5;
  glow(618, 330, 46, "87,200,255", 0.10 + pulse * 0.08);
  if (!semPortal) glow(1045, 132, 38, "199,125,255", 0.08 + pulse * 0.06);
  if (semPortal) {
    /* Terceira seção: acabou o portal lá em cima. O círculo
       mágico azul/roxo do cenário é coberto com chão normal de
       terra/rocha daquele canto (mesmos tons do piso ao redor,
       com pedrinhas e manchinhas), sem nada azul no lugar. */
    const c = masmorraToWorld(1045, 132);
    const rx = 44 * masmorraScale * 1.35;
    const ry = 27 * masmorraScale * 1.35;
    ctx.save();
    const ground = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, rx);
    ground.addColorStop(0, "#6b4a33");
    ground.addColorStop(0.62, "#5d4030");
    ground.addColorStop(0.88, "#4c3a34");
    ground.addColorStop(1, "rgba(62,48,48,0)");
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    /* manchinhas e pedrinhas do piso, fixas (sem piscar) */
    const spots: [number, number, number, string][] = [
      [-24, -6, 5, "#7a5a3d"], [-10, 7, 4, "#4a3428"], [4, -9, 5, "#75543a"],
      [16, 5, 4, "#50382c"], [26, -4, 3.4, "#6e4f36"], [-32, 4, 3.4, "#584034"],
      [10, 11, 3, "#7d5f42"], [-16, -12, 3, "#4e3a30"], [32, 8, 2.8, "#5a4438"],
    ];
    for (const [ox, oy, r, color] of spots) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(c.x + ox * masmorraScale * 1.35, c.y + oy * masmorraScale * 1.35,
        r * masmorraScale * 1.35, r * 0.62 * masmorraScale * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Miniatura da masmorra no minimapa: a própria imagem do cenário. */
export function drawMasmorraMinimap(
  ctx: Ctx, x: number, y: number, w: number, h: number, semPortal = false,
) {
  const img = masmorraImage();
  if (!img.complete || img.naturalWidth === 0) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h);
  if (semPortal) {
    /* terceira seção no minimapa também sem o círculo do portal */
    ctx.fillStyle = "#5d4030";
    ctx.beginPath();
    ctx.ellipse(x + (1045 / 1179) * w, y + (132 / 786) * h, w * 0.045, h * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
}

/* Objetos altos redesenhados na profundidade da base, recortados
   da própria imagem por uma silhueta aproximada (coordenadas da
   imagem): cristal central, suportes de madeira, portão com
   tochas, barraca/bandeira/mesa do acampamento, carrinho de mina
   e cristais grandes. */
const MASMORRA_FOREGROUND_IMAGE: MasmorraPoint[][] = [
  [[545, 365], [560, 335], [590, 345], [605, 300], [625, 285], [645, 320], [670, 330], [690, 355], [685, 390], [650, 402], [575, 400], [548, 385]],
  [[58, 255], [58, 190], [150, 180], [150, 255], [132, 255], [132, 205], [76, 210], [76, 255]],
  [[350, 170], [350, 95], [430, 88], [430, 170], [412, 170], [412, 112], [368, 112], [368, 170]],
  [[758, 255], [758, 180], [828, 190], [828, 255], [810, 255], [810, 205], [776, 200], [776, 255]],
  [[118, 472], [118, 405], [218, 400], [218, 472], [200, 472], [200, 425], [136, 425], [136, 472]],
  [[710, 530], [710, 465], [790, 460], [790, 530], [772, 530], [772, 482], [728, 482], [728, 530]],
  [[535, 722], [535, 642], [650, 638], [650, 722], [630, 722], [630, 665], [555, 665], [555, 722]],
  [[500, 730], [505, 682], [522, 668], [540, 682], [545, 730]],
  [[638, 730], [643, 682], [660, 668], [678, 682], [683, 730]],
  [[1015, 565], [1045, 505], [1085, 520], [1095, 565], [1060, 575], [1025, 575]],
  [[982, 545], [982, 492], [1015, 492], [1015, 545]],
  [[945, 575], [945, 545], [990, 540], [990, 575]],
  [[1085, 585], [1085, 548], [1115, 548], [1115, 585]],
  [[105, 300], [105, 270], [160, 258], [165, 300], [145, 308], [120, 308]],
  [[535, 105], [555, 65], [580, 75], [600, 60], [620, 105]],
  [[940, 125], [960, 65], [990, 60], [1010, 125]],
  [[1060, 125], [1080, 65], [1110, 60], [1130, 125]],
  [[205, 245], [220, 210], [245, 245]],
  [[505, 250], [525, 215], [555, 250]],
  [[275, 405], [295, 360], [320, 405]],
  [[800, 500], [820, 455], [850, 500]],
  [[375, 655], [400, 605], [430, 655]],
];

export interface MasmorraForeground {
  points: { x: number; y: number }[];
  baseY: number;
}

export const MASMORRA_FOREGROUND: MasmorraForeground[] =
  MASMORRA_FOREGROUND_IMAGE.map((poly) => {
    const points = poly.map(([ix, iy]) => masmorraToWorld(ix, iy));
    return { points, baseY: Math.max(...points.map((p) => p.y)) };
  });

export function drawMasmorraForeground(ctx: Ctx, fg: MasmorraForeground) {
  const img = masmorraImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.beginPath();
  fg.points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, MASMORRA_RECT.x, MASMORRA_RECT.y, MASMORRA_RECT.w, MASMORRA_RECT.h);
  ctx.restore();
}

/* ---------- natureza recortada da folha de Cauã (2026-12-13) ----------
   58 objetos recortados da folha de natureza (árvores, arbustos,
   flores, pedras, troncos/tocos, cerca, cogumelos e detalhes), com
   fundo removido, em atlas transparente assets/atlas-praca.png
   (1024x567). Nada aqui redesenha a vegetação: cada objeto é
   drawImage pixelado de um recorte. Os losangos de grama isométricos
   do fim da folha ficaram de fora de propósito (mapa top-down). */
const NATURE_FRAMES: [number, number, number, number][] = [
  [0, 0, 109, 161], [111, 0, 104, 164], [217, 0, 109, 165], [328, 0, 113, 158], [443, 0, 95, 168], [540, 0, 111, 167],
  [653, 0, 110, 153], [765, 0, 107, 158], [874, 0, 113, 160], [0, 170, 111, 148], [113, 170, 108, 153], [223, 170, 102, 155],
  [327, 170, 75, 76], [404, 170, 70, 77], [476, 170, 69, 63], [547, 170, 66, 64], [615, 170, 61, 60], [678, 170, 67, 74],
  [747, 170, 67, 65], [816, 170, 70, 67], [888, 170, 72, 75], [0, 327, 70, 65], [72, 327, 66, 63], [140, 327, 74, 63],
  [216, 327, 70, 58], [288, 327, 71, 52], [361, 327, 79, 58], [442, 327, 68, 53], [512, 327, 66, 46], [580, 327, 57, 42],
  [639, 327, 86, 81], [727, 327, 92, 86], [821, 327, 104, 92], [0, 421, 108, 99], [110, 421, 68, 62], [180, 421, 67, 59],
  [249, 421, 84, 68], [335, 421, 81, 67], [418, 421, 65, 55], [485, 421, 74, 61], [561, 421, 64, 68], [627, 421, 20, 16],
  [649, 421, 63, 40], [714, 421, 55, 37], [771, 421, 58, 58], [831, 421, 61, 59], [894, 421, 20, 16], [916, 421, 22, 16],
  [940, 421, 20, 15], [962, 421, 52, 36], [0, 522, 52, 36], [54, 522, 50, 37], [106, 522, 32, 29], [140, 522, 46, 33],
  [188, 522, 54, 45], [244, 522, 39, 37], [285, 522, 53, 39], [340, 522, 23, 15],
];

let natureAtlas: HTMLImageElement | null = null;
function natureAtlasImage(): HTMLImageElement {
  if (!natureAtlas) {
    natureAtlas = new Image();
    natureAtlas.src = atlasPracaUrl;
  }
  return natureAtlas;
}

/** Desenha um recorte da folha com a base em (cx, baseY) e a largura
    dada, pixelado, com sombrinha suave no chão. */
export function drawNatureFrame(
  ctx: Ctx, frame: number, cx: number, baseY: number, width: number,
  flip = false,
) {
  const f = NATURE_FRAMES[frame];
  if (!f) return;
  const [sx, sy, sw, sh] = f;
  const height = width * (sh / sw);
  softShadow(ctx, cx + width * 0.04, baseY - 2, width * 0.36, Math.max(4, width * 0.075), 0.24);
  const img = natureAtlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flip) {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, -width / 2, baseY - height, width, height);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, cx - width / 2, baseY - height, width, height);
  }
  ctx.restore();
}

export function drawNatureProp(ctx: Ctx, prop: NatureProp) {
  drawNatureFrame(ctx, prop.frame, prop.x, prop.y, prop.w, prop.flip);
}

function treeNatureFrame(tree: Tree): number {
  if (tree.frame !== undefined) return tree.frame;
  if (tree.kind === "sakura") return 8;
  if (tree.kind === "pinheiro") return 4;
  if (tree.kind === "seca") return 3;
  const frames = [0, 1, 11, 10, 9, 2, 5, 6, 7, 3];
  return frames[Math.abs(tree.seed) % frames.length] ?? 0;
}

/** Árvore recortada da folha. (x, y) = base do tronco; a copa sobe
    acima do herói e, pela profundidade, cobre quem passa atrás. */
export function drawTree(ctx: Ctx, tree: Tree, dark = false) {
  const width = (tree.kind === "pinheiro" ? 88 : 96) * tree.s;
  drawNatureFrame(ctx, treeNatureFrame(tree), tree.x, tree.y + 5, width, tree.seed % 2 === 0);
  if (dark && tree.kind === "frondosa") {
    // floresta um pouco mais fechada: véu verde-escuro sobre a copa
    ctx.fillStyle = "rgba(8,52,24,0.13)";
    ctx.beginPath();
    ctx.ellipse(tree.x, tree.y - 82 * tree.s, 42 * tree.s, 48 * tree.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function decorSprite(d: Decor): HTMLCanvasElement {
  const variant = Math.abs(d.seed) % 8;
  const key = `decor:${d.kind}:${variant}`;
  const W = 150; const H = 110;
  return makeSprite(key, W, H, (ctx) => {
    const cx = W / 2; const baseY = H - 18;
    const seed = variant * 197 + 31;
    const rnd = seeded(seed);
    if (d.kind === "planta-sombria") {
      softShadow(ctx, cx, baseY + 4, 46, 11, 0.4);
      for (let i = 0; i < 13; i++) {
        const gx = cx - 44 + rnd() * 88;
        const gh = 24 + rnd() * 36;
        const lean = (rnd() - 0.5) * 26;
        ctx.strokeStyle = ["#2c5a5e", "#3a7a6e", "#4a3a6e", "#2e6b5e"][Math.floor(rnd() * 4)] ?? "#2c5a5e";
        ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(gx, baseY + 4);
        ctx.quadraticCurveTo(gx + lean * 0.3, baseY - gh * 0.6, gx + lean, baseY - gh);
        ctx.stroke();
        px(ctx, gx + lean - 3, baseY - gh - 4, 6, 6, i % 3 ? "#57c8ff" : "#c77dff");
      }
    } else {
      // cristais menores
      softShadow(ctx, cx, baseY + 4, 44, 10, 0.42);
      const shard = (dx: number, h: number, w: number, c: string, hi: string) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(cx + dx - w / 2, baseY + 2);
        ctx.lineTo(cx + dx - w * 0.18, baseY - h);
        ctx.lineTo(cx + dx + w / 2, baseY + 2);
        ctx.closePath(); ctx.fill();
        px(ctx, cx + dx - 2, baseY - h + 7, 4, h * 0.5, hi);
      };
      shard(-26, 34, 20, "#7d3fd1", "#c77dff");
      shard(24, 42, 22, "#2e7ad8", "#8fdcff");
      shard(0, 56, 26, "#9b5de5", "#e3c6ff");
      shard(-44, 20, 14, "#57c8ff", "#ffffff");
      shard(44, 24, 15, "#c77dff", "#ffffff");
    }
  });
}

export function drawDecor(ctx: Ctx, d: Decor) {
  /* vila/floresta: recortes reais da folha de natureza */
  const pick = (frames: number[]) => frames[Math.abs(d.seed) % frames.length] ?? frames[0] ?? 12;
  if (d.kind === "arbusto") {
    drawNatureFrame(ctx, pick([12, 13, 14, 15, 16, 17, 18, 19, 20]), d.x, d.y + 4, 68 * d.s, d.seed % 2 === 0);
    return;
  }
  if (d.kind === "flores") {
    drawNatureFrame(ctx, pick([21, 22, 23, 24]), d.x, d.y + 4, 58 * d.s, d.seed % 2 === 0);
    return;
  }
  if (d.kind === "grama") {
    drawNatureFrame(ctx, pick([25, 26, 27, 28, 29, 49, 50, 51, 54, 55]), d.x, d.y + 4, 54 * d.s, d.seed % 2 === 0);
    return;
  }
  if (d.kind === "cogumelos") {
    drawNatureFrame(ctx, pick([52, 53, 56]), d.x, d.y + 3, 44 * d.s, d.seed % 2 === 0);
    return;
  }
  if (d.kind === "toco") {
    drawNatureFrame(ctx, 37, d.x, d.y + 4, 58 * d.s, d.seed % 2 === 0);
    return;
  }
  if (d.kind === "tronco") {
    drawNatureFrame(ctx, pick([38, 39, 40]), d.x, d.y + 4, 68 * d.s, d.seed % 2 === 0);
    return;
  }
  /* caverna: planta sombria e cristais seguem o desenho próprio */
  const sprite = decorSprite(d);
  const w = 118 * d.s;
  const h = 86 * d.s;
  ctx.drawImage(sprite, d.x - w / 2, d.y - h + 14 * d.s, w, h);
}


/* ---------- casas da praça (recortes da folha de Cauã) ----------
   As três casas são recortes de verdade da folha que Cauã mandou
   (assets/casa-vermelha.png, casa-taverna.png e casa-forja.png,
   fundo preto removido), desenhadas com drawImage pixelado, sem
   redesenhar: telhado, chaminé com fumaça, bandeira/placa de
   caneca/escudo de martelos, lanternas, flores, barris, bigorna,
   caminho de pedrinhas e graminha da base já vêm no recorte. Por
   cima só a sombra suave na base. */

const HOUSE_ART_URL: Record<HouseArt, string> = {
  vermelha: casaVermelhaUrl,
  taverna: casaTavernaUrl,
  forja: casaForjaUrl,
  topdown: casaTopdownUrl,
  paz: casaPazUrl,
};

/** Atlas da casa do Vilarejo da Paz: 4 quadros lado a lado
    (635x768 cada), a fumaça da chaminé do GIF de Cauã. */
const CASA_PAZ_FRAME_W = 635;
const CASA_PAZ_FRAME_H = 768;
const CASA_PAZ_FRAMES = 4;

/** Corpo sólido de cada recorte, em frações [esquerda, direita,
    topo, base] da caixa da casa: só a parede/forja bloqueia. A
    bandeira, a placa de caneca pendurada, a cerca, os barris da
    frente e a graminha da base ficam com o chão livre embaixo, e
    atrás do telhado dá para passar (a casa cobre pela
    profundidade, com o telhado translúcido). */
const HOUSE_COLLISION: Record<HouseArt, [number, number, number, number]> = {
  vermelha: [0.19, 0.88, 0.56, 0.88],
  taverna: [0.13, 0.81, 0.55, 0.90],
  forja: [0.08, 0.95, 0.58, 0.92],
  /* top-down: só o corpo (parede da frente, base de pedra e o
     barril do canto) bloqueia; o telhado visto de cima e os
     degraus da porta ficam livres — atrás do telhado passa,
     na frente pisa no degrau */
  topdown: [0.185, 0.985, 0.64, 0.925],
  /* casa da Paz: corpo principal (parede de enxaimel, varanda e
     anexo de madeira da direita) bloqueia; telhado visto de
     cima e fumaça ficam livres — atrás do telhado passa, na
     frente chega na porta pelo caminho */
  paz: [0.354, 0.921, 0.681, 0.935],
};

function houseRectFromFractions(
  h: House, [l, r, t, b]: [number, number, number, number],
): { x: number; y: number; w: number; h: number } {
  const left = h.flip ? 1 - r : l;
  const right = h.flip ? 1 - l : r;
  return {
    x: h.x + h.w * left,
    y: h.y + h.h * t,
    w: h.w * (right - left),
    h: h.h * (b - t),
  };
}

/** Retângulo sólido da casa no mapa (colisão do herói, do Cauã jr,
    das galinhas e do clique para andar usam o mesmo). */
export function houseCollisionRect(h: House): { x: number; y: number; w: number; h: number } {
  return houseRectFromFractions(h, HOUSE_COLLISION[h.art]);
}

/** Todos os retângulos sólidos da casa: a top-down tem um segundo
    para o deck lateral com os barris (não dá para atravessar o
    deck nem andar por cima dele), além do corpo principal. A
    casa da Paz tem o anexo lateral aberto (barril e piso sob o
    telhado), o caixote da frente e os dois postes da varanda —
    entre os postes dá para pisar até a porta. */
export function houseCollisionRects(h: House): { x: number; y: number; w: number; h: number }[] {
  const rects = [houseCollisionRect(h)];
  if (h.art === "topdown") {
    rects.push(houseRectFromFractions(h, [0.005, 0.20, 0.40, 0.925]));
  }
  if (h.art === "paz") {
    rects.push(houseRectFromFractions(h, [0.024, 0.362, 0.779, 0.941])); // anexo lateral
    rects.push(houseRectFromFractions(h, [0.409, 0.516, 0.896, 0.990])); // caixote
    rects.push(houseRectFromFractions(h, [0.512, 0.543, 0.870, 0.990])); // poste esquerdo da varanda
    rects.push(houseRectFromFractions(h, [0.701, 0.732, 0.870, 0.990])); // poste direito da varanda
  }
  return rects;
}

/** Linha de profundidade da casa (onde ela "pisa" no chão): nas
    casas de frente é a base do recorte; na top-down é a base de
    pedra/deck, acima dos degraus, e na casa da Paz é a base da
    parede/varanda — quem está na frente aparece na frente da
    casa, quem está atrás some atrás do telhado. */
export function houseDepthY(h: House): number {
  if (h.art === "topdown") return h.y + h.h * 0.925;
  if (h.art === "paz") return h.y + h.h * 0.935;
  return h.y + h.h;
}

const houseImgs: Partial<Record<HouseArt, HTMLImageElement>> = {};
function houseImage(art: HouseArt): HTMLImageElement {
  let img = houseImgs[art];
  if (!img) {
    img = new Image();
    img.src = HOUSE_ART_URL[art];
    houseImgs[art] = img;
  }
  return img;
}

let portaTavernaImg: HTMLImageElement | null = null;
/** Porta da taverna recortada da sprite de Cauã (porta-taverna.png,
    216x310, madeira arqueada com moldura de pedra e ferragens),
    desenhada com drawImage pixelado, sem redesenhar. (cx, base) é
    o centro da base; w é a largura desenhada. Vai só por dentro da
    taverna; por fora fica a porta do recorte da casa azul. */
export function drawPortaTaverna(ctx: Ctx, cx: number, base: number, w: number) {
  if (!portaTavernaImg) {
    portaTavernaImg = new Image();
    portaTavernaImg.src = portaTavernaUrl;
  }
  const img = portaTavernaImg;
  if (!img.complete || img.naturalWidth === 0) return;
  const h = (w * 310) / 216;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, cx - w / 2, base - h, w, h);
  ctx.restore();
}

export function drawHouse(ctx: Ctx, h: House, t = 0, calm = false) {
  const base = h.y + h.h;
  /* sombra suave sob o corpo da casa */
  const rect = houseCollisionRect(h);
  if (h.art === "paz") {
    /* sombra em gradiente vertical começando da base (pedido de
       Cauã): escura colada na base da parede/varanda e sumindo
       para baixo, sobre a grama e a borda do caminho — é o que
       assenta a casa no chão sem parecer flutuando */
    const groundY = houseDepthY(h);
    const shadowH = 46;
    const grad = ctx.createLinearGradient(0, groundY, 0, groundY + shadowH);
    grad.addColorStop(0, "rgba(24,14,8,0.46)");
    grad.addColorStop(0.35, "rgba(24,14,8,0.28)");
    grad.addColorStop(1, "rgba(24,14,8,0)");
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(h.x + h.w * 0.03, groundY);
    ctx.lineTo(h.x + h.w * 0.97, groundY);
    ctx.lineTo(h.x + h.w * 1.015, groundY + shadowH);
    ctx.quadraticCurveTo(h.x + h.w / 2, groundY + shadowH + 10, h.x - h.w * 0.015, groundY + shadowH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (h.art === "topdown") {
    /* sombra de contato assentando a base de pedra e o deck no
       chão (é o que tira a sensação de casa flutuando): uma
       mancha larga e suave mais uma faixa escura colada na base */
    const groundY = houseDepthY(h);
    softShadow(ctx, h.x + h.w / 2, groundY + 6, h.w * 0.54, 17, 0.38);
    softShadow(ctx, h.x + h.w / 2, groundY + 3, h.w * 0.47, 9, 0.36);
  } else {
    softShadow(ctx, rect.x + rect.w / 2, base - 2, rect.w * 0.56, 13, 0.3);
  }
  const img = houseImage(h.art);
  if (img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (h.art === "paz") {
      /* fumaça da chaminé animada nos 4 quadros do GIF (0,2s por
         quadro, como no arquivo), defasada entre as duas casas;
         com reduzir animações, fica o primeiro quadro */
      const frame = calm ? 0 : Math.floor(t / 0.2 + h.seed) % CASA_PAZ_FRAMES;
      const sx = frame * CASA_PAZ_FRAME_W;
      if (h.flip) {
        ctx.translate(h.x + h.w, h.y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, 0, CASA_PAZ_FRAME_W, CASA_PAZ_FRAME_H, 0, 0, h.w, h.h);
      } else {
        ctx.drawImage(img, sx, 0, CASA_PAZ_FRAME_W, CASA_PAZ_FRAME_H, h.x, h.y, h.w, h.h);
      }
    } else if (h.flip) {
      ctx.translate(h.x + h.w, h.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, h.w, h.h);
    } else {
      ctx.drawImage(img, h.x, h.y, h.w, h.h);
    }
    ctx.restore();
  } else {
    /* enquanto o recorte carrega: telhado e parede nas cores da casa */
    px(ctx, h.x + h.w * 0.08, h.y + h.h * 0.5, h.w * 0.84, h.h * 0.42, h.wall);
    px(ctx, h.x + h.w * 0.04, h.y + h.h * 0.18, h.w * 0.92, h.h * 0.36, h.roof);
  }
}

/** Plaquinha de madeira no quintal identificando de quem é a casa
    (Taverna do Tom, Loja da Lina, Forja do Tom). Desenhada separada
    da casa, com letra legível no celular. A da taverna é de
    tamanho médio — nem grande nem tão pequena — e fica ao lado
    dela, sem tampar a porta nem o Tom; é uma plaquinha simples
    por enquanto, fácil de trocar pela sprite que Cauã vai mandar.
    Não há mais placa "Casa do Ancião". */
export function drawHouseSign(ctx: Ctx, h: House) {
  if (h.kind === "casa") return;
  const taverna = h.kind === "taverna";
  const labelText = taverna ? "Taverna do Tom" : h.kind === "loja" ? "LOJA DA LINA" : "FORJA DO TOM";
  const base = h.y + h.h;
  ctx.font = taverna
    ? "900 15px 'Trebuchet MS', Verdana, sans-serif"
    : "900 16px 'Trebuchet MS', Verdana, sans-serif";
  const bw = ctx.measureText(labelText).width + (taverna ? 22 : 26);
  const postX = taverna ? h.x + h.w - 10 : h.x + h.w - 14;
  const boardY = base + 16;
  const boardH = taverna ? 30 : 34;
  /* sombra no chão e poste */
  ctx.fillStyle = "rgba(10,30,14,0.28)";
  ctx.beginPath(); ctx.ellipse(postX - bw / 2 + 4, boardY + boardH + 34, bw * 0.42, 7, 0, 0, Math.PI * 2); ctx.fill();
  px(ctx, postX - 4, boardY + 10, 8, 46, "#57331a");
  px(ctx, postX - 4, boardY + 10, 3, 46, "#7a4a26");
  /* tábua com veios de madeira */
  px(ctx, postX - bw, boardY, bw, boardH, "#8a5a2b");
  px(ctx, postX - bw, boardY, bw, 6, "#a8743d");
  px(ctx, postX - bw, boardY + boardH - 5, bw, 5, "#6e472a");
  ctx.strokeStyle = "rgba(87,51,26,0.55)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(postX - bw + 5, boardY + boardH * 0.52); ctx.lineTo(postX - 5, boardY + boardH * 0.52); ctx.stroke();
  ctx.strokeStyle = "rgba(43,24,12,0.85)"; ctx.lineWidth = 2.6;
  ctx.strokeRect(postX - bw, boardY, bw, boardH);
  /* pregos nos cantos */
  for (const [nx, ny] of [[postX - bw + 6, boardY + 6], [postX - 6, boardY + 6], [postX - bw + 6, boardY + boardH - 6], [postX - 6, boardY + boardH - 6]] as [number, number][]) {
    ctx.fillStyle = "#3a2c20";
    ctx.beginPath(); ctx.arc(nx, ny, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  /* nome bem legível: sombra escura atrás da letra clara */
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(43,24,12,0.9)";
  ctx.fillText(labelText, postX - bw / 2 + 1.4, boardY + boardH / 2 + 1.6);
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText(labelText, postX - bw / 2, boardY + boardH / 2);
  ctx.textBaseline = "alphabetic";
}


export function drawTavernRoom(ctx: Ctx, t: number, calm: boolean) {
  void t; void calm;
  const room = TAVERN_ROOM;
  /* fora do salão: escuro, para o interior se destacar */
  ctx.fillStyle = "#17100a";
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  /* chão de tábuas (interior vazio, refazendo do zero devagar) */
  for (let y = room.y; y < room.y + room.h; y += 34) {
    const alt = Math.round((y - room.y) / 34) % 2 === 0;
    px(ctx, room.x, y, room.w, 34, alt ? "#9a6a3d" : "#8a5c33");
    px(ctx, room.x, y, room.w, 3, "rgba(60,36,16,0.55)");
    for (let x = room.x + ((y * 7) % 150); x < room.x + room.w; x += 170) {
      px(ctx, x, y + 3, 3, 31, "rgba(60,36,16,0.4)");
    }
  }
  /* paredes básicas */
  px(ctx, room.x, room.y, room.w, 118, "#e8dcc4");
  px(ctx, room.x, room.y + 104, room.w, 14, "#6e472a");
  px(ctx, room.x, room.y, 34, room.h, "#d9c9a8");
  px(ctx, room.x + room.w - 34, room.y, 34, room.h, "#d9c9a8");
  px(ctx, room.x, room.y + room.h - 30, room.w, 30, "#cbb894");
  ctx.strokeStyle = "rgba(87,51,26,0.8)"; ctx.lineWidth = 4;
  ctx.strokeRect(room.x + 2, room.y + 2, room.w - 4, room.h - 4);
  /* a mesma porta recortada por dentro, na parede sul:
     andar para baixo em direção a ela sai automaticamente */
  drawPortaTaverna(ctx, TAVERN_DOOR.x, room.y + room.h - 2, 46);
}

/* Chão do Calabouço: quadrado montado das 8 fotos 83x83 que
   Cauã mandou (cantos, bordas e centro de um quadrado 3x3 de
   pedra escura rachada, com moldura dupla clara por fora e
   desenho em H no meio; o canto superior esquerdo que
   faltava entrou espelhado do superior direito, montado em
   workspace/chao-calabouco/montar.py para
   assets/chao-calabouco.png, 249x249, sem redesenhar). O
   quadrado repete pelo chão da sala no tamanho nativo, sem
   esticar nem embaçar, com um quadrado inteiro centrado na
   sala e os vizinhos cortados pelas paredes. */
/* Paredes do Calabouço: as 6 fotos 83x83 que Cauã mandou são
   as peças de dois painéis de pedra escura com moldura clara
   dupla — 1 ponta esquerda, 2 meio e 3 ponta direita do painel
   horizontal; 4 ponta de cima, 5 meio e 6 ponta de baixo do
   painel vertical (montadas em workspace/paredes-calabouco/
   montar.py para assets/paredes-calabouco.png, 498x83, sem
   redesenhar). Cada parede da sala é um painel inteiro no
   tamanho nativo: norte/sul com 1-2-...-3 entre as laterais e
   oeste/leste com 4-5-...-6 de ponta a ponta, molduras
   alinhadas nos cantos, sem costura nem embaçado. */
let paredesCalaboucoImg: HTMLImageElement | null = null;
function paredesCalaboucoImage(): HTMLImageElement {
  if (!paredesCalaboucoImg) {
    paredesCalaboucoImg = new Image();
    paredesCalaboucoImg.src = paredesCalaboucoUrl;
  }
  return paredesCalaboucoImg;
}

let chaoCalaboucoImg: HTMLImageElement | null = null;
function chaoCalaboucoImage(): HTMLImageElement {
  if (!chaoCalaboucoImg) {
    chaoCalaboucoImg = new Image();
    chaoCalaboucoImg.src = chaoCalaboucoUrl;
  }
  return chaoCalaboucoImg;
}

/** Interior do Calabouço: sala de pedra escura — chão do
    quadrado das fotos de Cauã repetindo entre as paredes de
    painel das 6 fotos dele (norte/sul horizontais, laterais
    verticais, cantos alinhados), escada de subir desenhada
    por cima da parede norte pelo portal "escada", base no
    encontro da parede com o chão e livre para sair. Fora da
    sala tudo preto. Sem slimes (os da quest ficam fora do
    cercado do vilarejo); lá dentro só o Guardião. */
export function drawCalaboucoRoom(ctx: Ctx) {
  const room = CALABOUCO_ROOM;
  const hash = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  /* fora da sala: preto, o calabouço é embaixo da terra */
  ctx.fillStyle = "#060708";
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  /* chão de lajes de pedra escura */
  const T = 40;
  for (let x = room.x; x < room.x + room.w; x += T) {
    for (let y = room.y; y < room.y + room.h; y += T) {
      const i = Math.round((x - room.x) / T);
      const j = Math.round((y - room.y) / T);
      const alt = (i + j) % 2 === 0;
      px(ctx, x, y, T, T, alt ? "#2e3238" : "#282c31");
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 0.8, y + 0.8, T - 1.6, T - 1.6);
      /* manchinhas e rachadurinhas nas lajes, sem enfeite */
      const h1 = hash(i, j);
      if (h1 > 0.72) {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(x + 6 + h1 * 20, y + 8 + hash(j, i) * 22, 7, 4);
      }
      if (h1 < 0.16) {
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + 8 + h1 * 60, y + 6);
        ctx.lineTo(x + 16 + h1 * 60, y + 20);
        ctx.lineTo(x + 11 + h1 * 60, y + 33);
        ctx.stroke();
      }
    }
  }
  /* chão do quadrado das fotos repetindo por cima das lajes
     (que ficam de fundo enquanto a imagem carrega): 249x249
     no tamanho nativo, pixelado sem embaçar, recortado no
     chão visível entre as paredes — três quadrados inteiros
     na largura (747) e a fileira do meio centrada na altura */
  const chao = chaoCalaboucoImage();
  const innerX = room.x + CALABOUCO_WALL;
  const innerY = room.y + CALABOUCO_WALL;
  const innerW = room.w - CALABOUCO_WALL * 2;
  const innerH = room.h - CALABOUCO_WALL * 2;
  if (chao.complete && chao.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, innerY, innerW, innerH);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    for (let x = innerX; x < innerX + innerW; x += 249) {
      for (let y = innerY - 42; y < innerY + innerH; y += 249) {
        ctx.drawImage(chao, x, y, 249, 249);
      }
    }
    ctx.restore();
  }
  /* paredes de painel das 6 fotos, peça de 83 no tamanho
     nativo: laterais verticais de ponta a ponta (4 em cima,
     5 no meio, 6 embaixo) e norte/sul horizontais entre elas
     (1 na esquerda, 2 no meio, 3 na direita) */
  const paredes = paredesCalaboucoImage();
  const cols = Math.round(room.w / CALABOUCO_WALL);
  const rows = Math.round(room.h / CALABOUCO_WALL);
  if (paredes.complete && paredes.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const piece = (index: number, col: number, row: number) => {
      ctx.drawImage(
        paredes, index * CALABOUCO_WALL, 0, CALABOUCO_WALL, CALABOUCO_WALL,
        room.x + col * CALABOUCO_WALL, room.y + row * CALABOUCO_WALL,
        CALABOUCO_WALL, CALABOUCO_WALL,
      );
    };
    for (let row = 0; row < rows; row++) {
      const side = row === 0 ? 3 : row === rows - 1 ? 5 : 4;
      piece(side, 0, row);
      piece(side, cols - 1, row);
    }
    for (let col = 1; col < cols - 1; col++) {
      const horiz = col === 1 ? 0 : col === cols - 2 ? 2 : 1;
      piece(horiz, col, 0);
      piece(horiz, col, rows - 1);
    }
    ctx.restore();
  } else {
    /* enquanto o atlas carrega: faixa escura onde vai a parede */
    px(ctx, room.x, room.y, room.w, CALABOUCO_WALL, "#23262d");
    px(ctx, room.x, room.y + room.h - CALABOUCO_WALL, room.w, CALABOUCO_WALL, "#23262d");
    px(ctx, room.x, room.y, CALABOUCO_WALL, room.h, "#23262d");
    px(ctx, room.x + room.w - CALABOUCO_WALL, room.y, CALABOUCO_WALL, room.h, "#23262d");
  }
  /* sombra da parede norte caindo no chão da sala */
  const grad = ctx.createLinearGradient(0, innerY, 0, innerY + 44);
  grad.addColorStop(0, "rgba(0,0,0,0.5)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(innerX, innerY, innerW, 44);
  /* contorno da sala */
  ctx.strokeStyle = "rgba(0,0,0,0.9)";
  ctx.lineWidth = 4;
  ctx.strokeRect(room.x + 2, room.y + 2, room.w - 4, room.h - 4);
}

/* ---------- galinha branca ciscando (estilo da referência) ----------
   state: "peck" abaixa a cabeça e bica o chão, "pause" olha ao redor,
   "walk" anda com balanço e passinhos, "flee" foge batendo as asas.
   phase = segundos dentro do estado atual. dir: 1 direita, -1 esquerda. */
export type ChickenState = "peck" | "pause" | "walk" | "flee";

/* Galinhas recortadas do GIF que Cauã mandou: 9 galinhas, cada uma
   com 8 quadros de animação de 150ms (atlas-galinha.png, 448x504,
   célula 56x56), desenhadas com drawImage pixelado, sem redesenho.
   Cada galinha do quintal usa uma variante pelo seed; o quadro avança
   com a fase do estado (ciscar, pausar, andar, fugir). Quando ela
   anda para o lado oposto ao desenho, o recorte é espelhado. */
/** lado para o qual cada variante olha no recorte (0 = frente/costas) */
const CHICKEN_FACING = [-1, 1, -1, 1, -1, -1, 1, 0, 0] as const;
let chickenAtlas: HTMLImageElement | null = null;
function chickenAtlasImage(): HTMLImageElement {
  if (!chickenAtlas) {
    chickenAtlas = new Image();
    chickenAtlas.src = atlasGalinhaUrl;
  }
  return chickenAtlas;
}

export function drawChicken(
  ctx: Ctx, x: number, y: number, dir: 1 | -1,
  state: ChickenState, phase: number, seed = 0,
) {
  /* sombra nos pés (galinha a 65% do tamanho, pedido de Cauã) */
  ctx.fillStyle = "rgba(10,30,14,0.28)";
  ctx.beginPath(); ctx.ellipse(x, y + 1.5, 7.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();

  const img = chickenAtlasImage();
  if (!img.complete || img.naturalWidth === 0) return;
  /* variante da galinha pelo seed (as 9 do GIF, uma para cada uma) */
  const variant = Math.abs(Math.round((seed - 0.6) / 1.37)) % 9;
  /* quadros de 150ms como no GIF; fugindo acelera, pausada desacelera */
  const frameSeconds = state === "flee" ? 0.09 : state === "pause" ? 0.3 : 0.15;
  const frame = Math.floor(phase / frameSeconds + seed * 3) % 8;
  const facing = CHICKEN_FACING[variant] ?? 0;
  const flip = facing !== 0 && facing !== dir;
  const size = 27.3; // 65% dos 42 de antes
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flip) {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, frame * 56, variant * 56, 56, 56, -size / 2, y + 3 - size, size, size);
  } else {
    ctx.drawImage(img, frame * 56, variant * 56, 56, 56, x - size / 2, y + 3 - size, size, size);
  }
  ctx.restore();
}

export function drawRock(ctx: Ctx, x: number, y: number, s: number, cave = false) {
  if (!cave) {
    /* pedra recortada da folha de natureza (vila/floresta) */
    const frames = [34, 35, 30, 31, 36, 32, 33];
    const frame = frames[Math.abs(Math.round(x * 3 + y * 7)) % frames.length] ?? 34;
    drawNatureFrame(ctx, frame, x, y + 4, 68 * s, Math.round(x + y) % 2 === 0);
    return;
  }
  softShadow(ctx, x + 6 * s, y + 5 * s, 38 * s, 11 * s, 0.42);
  const base = cave ? "#3d4256" : "#7d838e";
  const light = cave ? "#5d6478" : "#aab0ba";
  const hi = cave ? "#7d8499" : "#c7ccd4";
  const darkC = cave ? "#262a3c" : "#565b64";
  // corpo facetado
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(x - 32 * s, y);
  ctx.lineTo(x - 26 * s, y - 22 * s);
  ctx.lineTo(x - 12 * s, y - 42 * s);
  ctx.lineTo(x + 8 * s, y - 50 * s);
  ctx.lineTo(x + 26 * s, y - 30 * s);
  ctx.lineTo(x + 32 * s, y);
  ctx.closePath(); ctx.fill();
  // faceta de luz (topo-esquerda)
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 22 * s);
  ctx.lineTo(x - 12 * s, y - 42 * s);
  ctx.lineTo(x + 8 * s, y - 50 * s);
  ctx.lineTo(x + 6 * s, y - 20 * s);
  ctx.lineTo(x - 10 * s, y - 8 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = hi;
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 42 * s);
  ctx.lineTo(x + 8 * s, y - 50 * s);
  ctx.lineTo(x + 2 * s, y - 34 * s);
  ctx.lineTo(x - 8 * s, y - 30 * s);
  ctx.closePath(); ctx.fill();
  // faceta de sombra (direita) e rachaduras
  ctx.fillStyle = darkC;
  ctx.beginPath();
  ctx.moveTo(x + 8 * s, y - 50 * s);
  ctx.lineTo(x + 26 * s, y - 30 * s);
  ctx.lineTo(x + 32 * s, y);
  ctx.lineTo(x + 12 * s, y);
  ctx.lineTo(x + 6 * s, y - 20 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(20,22,30,0.55)";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y - 30 * s); ctx.lineTo(x - 6 * s, y - 18 * s); ctx.lineTo(x - 12 * s, y - 6 * s);
  ctx.moveTo(x + 14 * s, y - 36 * s); ctx.lineTo(x + 18 * s, y - 20 * s);
  ctx.stroke();
  // pedrinhas na base
  px(ctx, x - 40 * s, y - 7 * s, 11 * s, 8 * s, base);
  px(ctx, x - 38 * s, y - 10 * s, 7 * s, 4 * s, light);
  px(ctx, x + 30 * s, y - 6 * s, 9 * s, 7 * s, darkC);
  if (cave) {
    // cristais cravados na pedra
    const shard = (dx: number, h: number, c: string, hiC: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x + dx * s - 5 * s, y - 30 * s);
      ctx.lineTo(x + dx * s, y - (30 + h) * s);
      ctx.lineTo(x + dx * s + 5 * s, y - 30 * s);
      ctx.closePath(); ctx.fill();
      px(ctx, x + dx * s - 1.6 * s, y - (24 + h) * s, 3 * s, h * 0.55 * s, hiC);
    };
    shard(-6, 26, "#9b5de5", "#e3c6ff");
    shard(12, 18, "#57c8ff", "#ffffff");
    shard(-20, 14, "#c77dff", "#ffffff");
  } else {
    // musgo no topo e na base
    px(ctx, x - 18 * s, y - 40 * s, 16 * s, 6 * s, "#35b558");
    px(ctx, x - 12 * s, y - 44 * s, 9 * s, 5 * s, "#57c86a");
    px(ctx, x + 16 * s, y - 9 * s, 15 * s, 6 * s, "#2e7a3c");
  }
}

export function drawNode(ctx: Ctx, n: NodeItem, t: number) {
  const bob = Math.sin(t * 3 + n.x) * 3;
  if (n.kind === "erva") {
    ctx.fillStyle = "rgba(255,220,90,0.35)";
    ctx.beginPath(); ctx.arc(n.x, n.y - 12 + bob, 20, 0, Math.PI * 2); ctx.fill();
    for (let i = -2; i <= 2; i++) {
      px(ctx, n.x + i * 6 - 2, n.y - 16 - Math.abs(2 - Math.abs(i)) * 4 + bob * 0.4, 4, 18, i % 2 ? "#35b558" : "#27a04b");
    }
    px(ctx, n.x - 5, n.y - 30 + bob, 10, 10, "#ffd23e");
    px(ctx, n.x - 2, n.y - 27 + bob, 4, 4, "#fff3b0");
  } else {
    ctx.fillStyle = "rgba(155,93,229,0.35)";
    ctx.beginPath(); ctx.arc(n.x, n.y - 18 + bob, 26, 0, Math.PI * 2); ctx.fill();
    const shard = (dx: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(n.x + dx - 8, n.y);
      ctx.lineTo(n.x + dx, n.y - h + bob);
      ctx.lineTo(n.x + dx + 8, n.y);
      ctx.closePath(); ctx.fill();
    };
    shard(-14, 34, "#7d3fd1"); shard(14, 40, "#57c8ff"); shard(0, 54, "#9b5de5");
    px(ctx, n.x - 3, n.y - 44 + bob, 5, 12, "#e3c6ff");
  }
}

/* Portal de mudança de região: recorte real da imagem que Cauã
   mandou (assets/portal-regiao.png, fundo preto removido): arco de
   pedra cinza/azul com runas brilhantes, vórtice azul em espiral,
   chamas azuis em volta, dois cristais azuis em pedestais e escada
   de pedra na frente, desenhado com drawImage pixelado sem
   redesenhar — mesmo portal na ida (norte da vila) e na volta (sul
   das Regiões do Mamaco). Por cima do recorte só sombra/halo no
   chão, o miolo do vórtice girando devagar (o próprio recorte
   rodado, com a borda esfumada) e brilho pulsante. */
let escadaCalaboucoImg: HTMLImageElement | null = null;
let escadaCalaboucoSubidaImg: HTMLImageElement | null = null;

let portalRegiaoImg: HTMLImageElement | null = null;
function portalRegiaoImage(): HTMLImageElement {
  if (!portalRegiaoImg) {
    portalRegiaoImg = new Image();
    portalRegiaoImg.src = portalRegiaoUrl;
  }
  return portalRegiaoImg;
}

/* miolo do vórtice no recorte (frações da caixa desenhada) */
const VORTEX = { cx: 0.505, cy: 0.475, r: 0.185 };
let vortexCanvas: HTMLCanvasElement | null = null;

let portalVermelhoImg: HTMLImageElement | null = null;
function portalVermelhoImage(): HTMLImageElement {
  if (!portalVermelhoImg) {
    portalVermelhoImg = new Image();
    portalVermelhoImg.src = portalVermelhoUrl;
  }
  return portalVermelhoImg;
}

export function drawPortal(ctx: Ctx, p: Portal, t: number, cave = false, calm = false) {
  /* placa com o nome da área, acima do portal/portão */
  const drawLabel = (top: number, small = false) => {
    ctx.font = `bold ${small ? 12.5 : 15}px 'Trebuchet MS', Verdana, sans-serif`;
    const w = ctx.measureText(p.label).width + (small ? 14 : 18);
    const h = small ? 20 : 24;
    px(ctx, p.x - w / 2, top, w, h, "rgba(43,28,16,0.88)");
    px(ctx, p.x - w / 2, top, w, 3, "#c98a2d");
    ctx.fillStyle = "#ffe9b8";
    ctx.textAlign = "center";
    ctx.fillText(p.label, p.x, top + h - 6);
  };

  if (p.art === "escada") {
    /* escadas de pedra do Calabouço, recortadas das imagens de
       Cauã (83x83 cada) sem redesenhar, proporcionais ao
       jogador (48x48, na largura dele, como para subir nela):
       entre as casas do Vilarejo da Paz, a escada descendo
       para o escuro, base rente à linha da terra e sombra em
       gradiente saindo da base igual às casas, com a plaquinha
       "Calabouço" acima; dentro do Calabouço, a outra imagem
       que ele mandou — degraus de pedra subindo — assentada
       na parede norte com a base no encontro da parede com o
       chão, sem placa de nome e sem flutuar, para sair de
       volta entre as casas andando até ela. */
    const w = ESCADA_CALABOUCO.w;
    const h = ESCADA_CALABOUCO.h;
    const base = p.y + h / 2;
    const shadowH = 14;
    const grad = ctx.createLinearGradient(0, base, 0, base + shadowH);
    grad.addColorStop(0, "rgba(16,12,8,0.46)");
    grad.addColorStop(0.4, "rgba(16,12,8,0.26)");
    grad.addColorStop(1, "rgba(16,12,8,0)");
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, base);
    ctx.lineTo(p.x + w / 2, base);
    ctx.lineTo(p.x + w / 2 + 4, base + shadowH);
    ctx.quadraticCurveTo(p.x, base + shadowH + 5, p.x - w / 2 - 4, base + shadowH);
    ctx.closePath();
    ctx.fill();
    /* lá fora desce (destino Calabouço); lá dentro sobe
       (destino Vilarejo da Paz), com o recorte próprio */
    const subindo = p.to !== "calabouco";
    if (subindo && !escadaCalaboucoSubidaImg) {
      escadaCalaboucoSubidaImg = new Image();
      escadaCalaboucoSubidaImg.src = escadaCalaboucoSubidaUrl;
    }
    if (!subindo && !escadaCalaboucoImg) {
      escadaCalaboucoImg = new Image();
      escadaCalaboucoImg.src = escadaCalaboucoUrl;
    }
    const img = subindo ? escadaCalaboucoSubidaImg : escadaCalaboucoImg;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, p.x - w / 2, p.y - h / 2, w, h);
    } else {
      /* enquanto o recorte carrega: boca escura de pedra */
      px(ctx, p.x - w / 2, p.y - h / 2, w, h, "#565e57");
      px(ctx, p.x - w / 2 + 8, p.y - h / 2 + 10, w - 16, h * 0.52, "#0c0e0c");
      px(ctx, p.x - w / 2 + 8, base - 18, w - 16, 14, "#aeb8ad");
    }
    ctx.restore();
    /* plaquinha discreta e legível só lá fora, acima da
       entrada entre as casas; lá dentro, sem placa de nome
       (correção de Cauã pela foto) — só os degraus assentados
       na parede/chão para subir */
    if (p.to === "calabouco") drawLabel(p.y - h / 2 - 28, true);
    return;
  }

  if (p.art === "masmorra") {
    /* entrada/saída da masmorra: a boca da caverna e o portão de
       madeira já estão no cenário; aqui só a placa com o nome,
       acima da caverna (ida) ou do portão (volta) */
    drawLabel(p.to === "masmorra" && p.x < 400 ? p.y - 96 : p.y - 92, true);
    return;
  }

  if (p.art === "portal-vermelho") {
    /* círculo mágico vermelho recortado da imagem de Cauã
       (assets/portal-vermelho.png, fundo preto removido), deitado
       no chão no lugar do círculo de cima da segunda seção:
       achatado em perspectiva, girando devagar, com brilho
       pulsante — pisável, sem barreira. O disco escuro por baixo
       cobre o círculo azul/roxo do cenário. */
    const pulse = calm ? 0.5 : 0.5 + Math.sin(t * 3.2) * 0.5;
    ctx.save();
    const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 58);
    halo.addColorStop(0, `rgba(239,68,68,${0.30 + pulse * 0.18})`);
    halo.addColorStop(0.55, `rgba(185,28,28,${0.15 + pulse * 0.10})`);
    halo.addColorStop(1, "rgba(185,28,28,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 58, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(12,4,8,0.90)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 45, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = portalVermelhoImage();
    if (img.complete && img.naturalWidth > 0) {
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.58);
      ctx.rotate(calm ? 0 : t * 0.16);
      ctx.globalAlpha = 0.88 + pulse * 0.12;
      ctx.imageSmoothingEnabled = true;
      const size = 92 + pulse * 4;
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.globalAlpha = 1;
    } else {
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(248,113,113,${0.75 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 34 + pulse * 3, 20 + pulse * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    /* faíscas vermelhas subindo do círculo */
    if (!calm) {
      ctx.save();
      ctx.fillStyle = "rgba(252,165,165,0.9)";
      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.55 + i / 6) % 1;
        const sx = p.x + Math.sin(i * 2.4 + t * 1.7) * 24;
        const sy = p.y - 4 - phase * 36;
        ctx.globalAlpha = 1 - phase;
        ctx.fillRect(sx - 1.6, sy - 1.6, 3.2, 3.2);
      }
      ctx.restore();
    }
    drawLabel(p.y - 60, true);
    return;
  }

  if (p.art === "portal-azul") {
    /* círculo mágico do cenário reforçado por cima: anéis azuis
       pulsantes e girando devagar, brilho no chão e plaquinha com
       o destino — visível de longe e pisável, sem barreira */
    const pulse = calm ? 0.5 : 0.5 + Math.sin(t * 3.2) * 0.5;
    ctx.save();
    const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 52);
    halo.addColorStop(0, `rgba(87,200,255,${0.34 + pulse * 0.18})`);
    halo.addColorStop(0.55, `rgba(59,130,246,${0.16 + pulse * 0.10})`);
    halo.addColorStop(1, "rgba(59,130,246,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 52, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(125,211,252,${0.75 + pulse * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 30 + pulse * 3, 17 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = `rgba(199,125,255,${0.65 + pulse * 0.3})`;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = calm ? 0 : -t * 22;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 22, 12.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(224,242,254,${0.55 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7 + pulse * 2, 4 + pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    /* faíscas subindo do círculo */
    if (!calm) {
      ctx.fillStyle = "rgba(165,243,252,0.9)";
      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.55 + i / 6) % 1;
        const sx = p.x + Math.sin(i * 2.4 + t * 1.7) * 20;
        const sy = p.y - 4 - phase * 34;
        ctx.globalAlpha = 1 - phase;
        ctx.fillRect(sx - 1.6, sy - 1.6, 3.2, 3.2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawLabel(p.y - 58, true);
    return;
  }

  if (p.art === "regiao") {
    /* proporcional aos personagens, sem engolir a rua da praça nem
       o caminho do Mamaco: 154 de largura (a escada e os pedestais
       pedem mais que o portal redondo anterior), base abaixo do
       ponto do portal — o gatilho continua sendo andar em direção
       a ele, e a placa de destino fica acima das chamas */
    const w = 154;
    const h = (w * 583) / 645;
    const baseY = p.y + 34;
    const topY = baseY - h;
    const centerX = p.x - w / 2 + w * VORTEX.cx;
    const centerY = topY + h * VORTEX.cy;
    const pulse = calm ? 0.5 : 0.5 + Math.sin(t * 2.6) * 0.5;

    /* sombra e halo azul no chão */
    ctx.fillStyle = "rgba(18,20,38,0.32)";
    ctx.beginPath();
    ctx.ellipse(p.x, baseY - 4, w * 0.47, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    const halo = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, w * 0.62);
    halo.addColorStop(0, `rgba(64,180,255,${0.20 + pulse * 0.10})`);
    halo.addColorStop(0.62, `rgba(37,99,235,${0.10 + pulse * 0.05})`);
    halo.addColorStop(1, "rgba(37,99,235,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(centerX, centerY, w * 0.62, 0, Math.PI * 2);
    ctx.fill();

    const img = portalRegiaoImage();
    if (img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, p.x - w / 2, topY, w, h);
      ctx.restore();

      /* miolo do vórtice girando devagar: o próprio recorte rodado
         em volta do centro da espiral, com a borda esfumada para
         não marcar costura no desenho (parado com reduzir
         animações) */
      if (!calm) {
        const r = w * VORTEX.r;
        const size = Math.ceil(r * 2);
        if (!vortexCanvas) vortexCanvas = document.createElement("canvas");
        if (vortexCanvas.width !== size) {
          vortexCanvas.width = size;
          vortexCanvas.height = size;
        }
        const vctx = vortexCanvas.getContext("2d");
        if (vctx) {
          vctx.clearRect(0, 0, size, size);
          vctx.save();
          vctx.imageSmoothingEnabled = false;
          vctx.translate(r, r);
          vctx.rotate(t * 0.35);
          vctx.drawImage(img, -w * VORTEX.cx, -h * VORTEX.cy, w, h);
          vctx.restore();
          vctx.globalCompositeOperation = "destination-in";
          const fade = vctx.createRadialGradient(r, r, r * 0.55, r, r, r);
          fade.addColorStop(0, "rgba(0,0,0,1)");
          fade.addColorStop(1, "rgba(0,0,0,0)");
          vctx.fillStyle = fade;
          vctx.fillRect(0, 0, size, size);
          vctx.globalCompositeOperation = "source-over";
          ctx.drawImage(vortexCanvas, centerX - r, centerY - r);
        }
      }
    } else {
      /* enquanto o recorte carrega: só o brilho azul no lugar dele */
      ctx.fillStyle = "rgba(56,189,248,0.85)";
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, w * 0.20, h * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* pulso leve no vórtice e faíscas girando, sem tampar o desenho */
    const core = ctx.createRadialGradient(centerX, centerY, 2, centerX, centerY, w * 0.26);
    core.addColorStop(0, `rgba(224,242,254,${0.14 + pulse * 0.14})`);
    core.addColorStop(0.55, `rgba(56,189,248,${0.07 + pulse * 0.08})`);
    core.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, w * 0.24, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!calm) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 5; i++) {
        const a = t * 1.8 + i * 1.7;
        px(ctx, centerX + Math.cos(a) * w * 0.20 - 2, centerY + Math.sin(a) * h * 0.22 - 2, 4, 4, "#ffffff");
      }
    }

    drawLabel(topY - 24, true);
    return;
  }

  const glow = 0.55 + Math.sin(t * 3) * 0.2;
  ctx.fillStyle = `rgba(87,200,255,${glow * 0.35})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
  // arco de pedra/madeira
  px(ctx, p.x - 34, p.y - 74, 12, 78, cave ? "#4a4f63" : "#6b4423");
  px(ctx, p.x + 22, p.y - 74, 12, 78, cave ? "#4a4f63" : "#6b4423");
  px(ctx, p.x - 40, p.y - 88, 80, 16, cave ? "#565d75" : "#8a5a2b");
  px(ctx, p.x - 40, p.y - 88, 80, 5, cave ? "#6e7692" : "#a8743d");
  // brilho interno
  ctx.fillStyle = `rgba(140,225,255,${glow})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 34, 20, 36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 4; i++) {
    const a = t * 2 + i * 1.7;
    px(ctx, p.x + Math.cos(a) * 16 - 2, p.y - 34 + Math.sin(a) * 30 - 2, 4, 4, "#ffffff");
  }
  drawLabel(p.y - 122);
}

export function drawSign(ctx: Ctx, s: Sign, scale = 1) {
  const k = scale;
  px(ctx, s.x - 3 * k, s.y - 26 * k, 6 * k, 28 * k, "#5a3a1a");
  px(ctx, s.x - 22 * k, s.y - 52 * k, 44 * k, 28 * k, "#8a5a2b");
  px(ctx, s.x - 22 * k, s.y - 52 * k, 44 * k, 5 * k, "#a8743d");
  px(ctx, s.x - 15 * k, s.y - 42 * k, 30 * k, 4 * k, "#5a3a1a");
  px(ctx, s.x - 15 * k, s.y - 34 * k, 22 * k, 4 * k, "#5a3a1a");
}

export function drawLamp(ctx: Ctx, x: number, y: number, t: number) {
  px(ctx, x - 3, y - 58, 6, 60, "#3a3f4a");
  px(ctx, x - 10, y - 78, 20, 22, "#2b1c10");
  const flick = 0.85 + Math.sin(t * 7 + x) * 0.15;
  ctx.fillStyle = `rgba(255,205,90,${0.35 * flick})`;
  ctx.beginPath(); ctx.arc(x, y - 67, 30, 0, Math.PI * 2); ctx.fill();
  px(ctx, x - 6, y - 74, 12, 14, "#ffd97a");
  px(ctx, x - 12, y - 84, 24, 7, "#3a3f4a");
}

/* Portal de cristal da praça: recorte real da sprite que Cauã
   mandou (cristal azul flutuante com anéis de energia sobre base
   circular de pedra com gemas, fundo branco removido, otimizado
   em assets/portal-cristal.png), desenhado com drawImage pixelado
   no meio da praça, no lugar do portal deitado anterior. Um pouco
   maior que o portal anterior, proporcional ao personagem, sem
   engolir a praça: 142 de largura por ~160 de altura, base
   centrada em (800, 560). Por cima do recorte só brilho pulsante,
   flutuação leve e partículas subindo (parados com "reduzir
   animações"). Colisão só na base circular; profundidade pela
   base, então o herói passa atrás e na frente dele. */
export const PORTAL_PRACA = { x: 800, y: 560, w: 142, h: 160, baseY: 592 };

/** Barreira invisível em toda a base circular do portal de
    cristal da praça: elipse cobrindo a base inteira da sprite
    (pedras de ~119 de largura por ~61 de altura) com uma folga
    para os pés, para herói, Cauã jr e galinhas baterem na borda
    sem entrar embaixo do cristal nem atravessar. O clique para
    andar usa a mesma colisão e desvia ao redor. Portal só de
    enfeite por enquanto: encostar não teleporta. */
export function portalPracaCollides(x: number, y: number): boolean {
  const dx = (x - PORTAL_PRACA.x) / 68;
  const dy = (y - (PORTAL_PRACA.y + 2)) / 36;
  return dx * dx + dy * dy < 1;
}

let portalCristalImg: HTMLImageElement | null = null;
function portalCristalImage(): HTMLImageElement {
  if (!portalCristalImg) {
    portalCristalImg = new Image();
    portalCristalImg.src = portalCristalUrl;
  }
  return portalCristalImg;
}

export function drawPortalDaPraca(ctx: Ctx, x: number, y: number, t: number, calm = false) {
  const w = PORTAL_PRACA.w;
  const h = PORTAL_PRACA.h;
  /* a base circular fica centrada em (x, y): no recorte ela está a
     ~80% da altura, então o topo sobe 0,8 x h a partir do centro */
  const top = y - h * 0.8;
  const bob = calm ? 0 : Math.sin(t * 1.6) * 1.6;

  /* sombra e halo azul no chão, pulsando com a flutuação */
  ctx.fillStyle = "rgba(18,24,48,0.32)";
  ctx.beginPath();
  ctx.ellipse(x, y + 14, w * 0.42, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  const haloPulse = calm ? 0.16 : 0.15 + Math.sin(t * 2.2) * 0.05;
  const halo = ctx.createRadialGradient(x, y - h * 0.42, 6, x, y - h * 0.42, w * 0.72);
  halo.addColorStop(0, `rgba(56,189,248,${haloPulse + 0.10})`);
  halo.addColorStop(0.55, `rgba(37,99,235,${haloPulse * 0.55})`);
  halo.addColorStop(1, "rgba(37,99,235,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.42, w * 0.72, 0, Math.PI * 2);
  ctx.fill();

  const img = portalCristalImage();
  if (img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, x - w / 2, top + bob, w, h);
    ctx.restore();
  } else {
    /* enquanto o recorte carrega: só o brilho azul no lugar dele */
    ctx.fillStyle = "rgba(56,189,248,0.85)";
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.42, w * 0.16, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* partículas mágicas subindo ao redor do cristal */
  if (!calm) {
    for (let i = 0; i < 12; i++) {
      const seed = Math.sin(i * 127.1) * 43758.5453;
      const hash = seed - Math.floor(seed);
      const f = (t / 3.8 + i / 12 + hash * 0.35) % 1;
      if (f > 0.74) continue;
      const angle = i * 2.399 + hash * 0.8;
      const radius = 0.34 + hash * 0.58;
      const px2 = x + Math.cos(angle) * w * 0.5 * radius +
        Math.sin(t * 1.7 + i * 1.9) * 3;
      const py2 = y - f * h * 0.72;
      const alpha = Math.sin((f / 0.74) * Math.PI) * 0.78;
      ctx.fillStyle = i % 3 === 0
        ? `rgba(125,211,252,${alpha})`
        : i % 3 === 1
          ? `rgba(56,189,248,${alpha})`
          : `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(px2, py2, 1.5 + hash * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* Ponte de pedra sobre o rio da vila: recorte real da imagem que
   Cauã mandou (assets/ponte-pedra.png, 810x410, arcos vazados),
   desenhado com drawImage pixelado no lugar da antiga ponte de
   madeira, no mesmo sentido de travessia leste-oeste. As
   extremidades encostam nas margens dos dois lados do rio
   (x 1270..1430); o tabuleiro curvo entre as muretas é a pista
   de travessia e os arcos ficam sobre a água, ao sul. */
export const PONTE_PEDRA = { x: 1242, y: 505, w: 216, h: 109 };

function pontePedraLane(x: number): { top: number; bottom: number } {
  const u = (x - (PONTE_PEDRA.x + PONTE_PEDRA.w / 2)) / (PONTE_PEDRA.w / 2);
  const scaleY = PONTE_PEDRA.h / 410;
  /* bordas internas das muretas no recorte: a de cima desce do
     centro para as pontas e a de baixo acompanha o arco, com uma
     folguinha sobre as pedras para herói e Cauã jr passarem */
  return {
    top: PONTE_PEDRA.y + (55 + 110 * u * u) * scaleY - 5,
    bottom: PONTE_PEDRA.y + (205 + 50 * u * u) * scaleY + 7,
  };
}

/** Dentro do vão da ponte, fora do tabuleiro entre as muretas:
    mureta, arco e água bloqueiam; o rio fora da ponte também. */
export function pontePedraCollides(x: number, y: number): boolean {
  if (x < PONTE_PEDRA.x || x > PONTE_PEDRA.x + PONTE_PEDRA.w) return false;
  const lane = pontePedraLane(x);
  return y < lane.top || y > lane.bottom;
}

/** Save antigo parado sobre a ponte de madeira fora da pista nova:
    volta para o meio do tabuleiro em vez de ficar preso. */
export function pontePedraSafeY(x: number, y: number): number {
  return pontePedraCollides(x, y) ? 555 : y;
}

let pontePedraImg: HTMLImageElement | null = null;
export function drawPontePedra(ctx: Ctx) {
  const { x, y, w, h } = PONTE_PEDRA;
  /* sombra da ponte sobre a água, sob os arcos */
  ctx.fillStyle = "rgba(8,42,66,0.34)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h - 24, w * 0.52, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!pontePedraImg) {
    pontePedraImg = new Image();
    pontePedraImg.src = pontePedraUrl;
  }
  if (pontePedraImg.complete && pontePedraImg.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pontePedraImg, x, y, w, h);
    ctx.restore();
  }
}

/* ---------- salão gótico: recortes reais da folha de Cauã ----------
   O atlas (assets/atlas-caverna.png) foi recortado da folha gótica
   que Cauã mandou, com o fundo preto removido. Cada objeto da
   caverna é desenhado com drawImage direto do recorte — trono,
   dragões, círculo ritual, caixões, órgão, lareira e todo o resto
   são os desenhos da folha, não versões redesenhadas por código.
   (x, y) é a base do objeto (centro, para itens de chão); por cima
   do recorte só entram sombra no piso e brilho de luz (velas,
   lareira, vitrais e o pulso do círculo). */
const CAVE_ATLAS: Record<string, [number, number, number, number]> = {
  estante: [0, 0, 92, 92],
  estatua_demonio: [94, 0, 46, 92],
  estatua_caveira: [142, 0, 46, 92],
  pilar: [190, 0, 46, 94],
  pilar_rachado: [238, 0, 46, 118],
  obelisco: [286, 0, 44, 122],
  trono: [332, 0, 68, 92],
  orgao: [402, 0, 116, 92],
  cadeira_vermelha: [520, 0, 46, 88],
  mesa_redonda: [568, 0, 46, 48],
  banco: [616, 0, 92, 48],
  banquinho: [710, 0, 46, 44],
  gargula_pedestal: [758, 0, 46, 92],
  estatua_pedestal: [806, 0, 46, 92],
  porta_gotica: [854, 0, 86, 92],
  grade_janela: [942, 0, 46, 46],
  grade_janela2: [0, 124, 46, 44],
  estandarte: [48, 124, 46, 92],
  estandarte2: [96, 124, 46, 92],
  mesa_livros: [144, 124, 92, 46],
  cerca_ferro: [238, 124, 184, 46],
  barril: [424, 124, 43, 46],
  caixa: [469, 124, 46, 46],
  dragao: [517, 124, 92, 92],
  dragao2: [611, 124, 92, 92],
  candelabro: [705, 124, 46, 84],
  cavaleiro: [753, 124, 46, 92],
  cavaleiro2: [801, 124, 46, 88],
  busto_gargula: [849, 124, 46, 92],
  cortina: [897, 124, 46, 92],
  cortina2: [945, 124, 46, 92],
  cortina3: [0, 218, 46, 92],
  caixas_madeira: [48, 218, 92, 92],
  grade_cela: [142, 218, 184, 92],
  caixao_lateral: [328, 218, 92, 46],
  caixao: [422, 218, 46, 92],
  caixao2: [470, 218, 46, 92],
  espelho: [518, 218, 46, 92],
  circulo_ritual: [566, 218, 138, 138],
  cortina_rasgada: [706, 218, 184, 92],
  caixao_deitado: [892, 218, 92, 46],
  sarcofago: [0, 358, 92, 46],
  lapide_grande: [94, 358, 46, 92],
  monte_terra: [142, 358, 46, 42],
  buraco: [190, 358, 46, 44],
  vitral_quadrado: [238, 358, 46, 42],
  lareira: [286, 358, 138, 92],
  armas: [426, 358, 40, 32],
  barril_pequeno: [468, 358, 46, 45],
  arvore_seca: [516, 358, 78, 138],
  arvore_seca2: [596, 358, 86, 138],
  espinhos: [684, 358, 46, 138],
  vinha: [732, 358, 46, 121],
  vitral: [780, 358, 46, 92],
  vitral2: [828, 358, 46, 90],
  vitral3: [876, 358, 45, 92],
  pote: [923, 358, 44, 46],
  cadeiras_vermelhas: [0, 498, 92, 46],
  esqueleto: [94, 498, 46, 46],
  caveira_ossos: [142, 498, 36, 46],
  pergaminho: [180, 498, 46, 34],
  livro_aberto: [228, 498, 46, 43],
  mancha: [276, 498, 44, 46],
  poco: [322, 498, 46, 46],
  balanca: [370, 498, 46, 40],
  tesouro: [418, 498, 46, 46],
  caldeirao: [466, 498, 46, 46],
  cruz: [514, 498, 46, 92],
  lapide: [562, 498, 41, 46],
  cruz_pedra: [605, 498, 32, 45],
  escudo: [639, 498, 32, 46],
  placa: [673, 498, 46, 46],
  caveira: [721, 498, 32, 46]
};

let caveAtlasImg: HTMLImageElement | null = null;
function caveAtlas(): HTMLImageElement {
  if (!caveAtlasImg) {
    caveAtlasImg = new Image();
    caveAtlasImg.src = atlasCavernaUrl;
  }
  return caveAtlasImg;
}

/** kind (+variant) -> recorte(s) da folha e largura no mundo.
    floor: item de chão, (x, y) é o centro e o herói anda por cima.
    Alguns nomes do manifesto não batem com o conteúdo do recorte
    (ex.: o baú de ouro está em "caldeirao", a estátua de caveira em
    "pilar"); o mapeamento abaixo segue o desenho de verdade. */
const GOTHIC_SPRITE: Record<GothicKind, { sprites: string[]; w: number[]; floor?: boolean }> = {
  pilar: { sprites: ["pilar_rachado", "pilar_rachado"], w: [72, 72] },
  gargula: { sprites: ["gargula_pedestal", "estatua_pedestal"], w: [76, 76] },
  "caveira-pedestal": { sprites: ["pilar", "estatua_caveira"], w: [78, 78] },
  candelabro: { sprites: ["candelabro"], w: [58] },
  grade: { sprites: ["grade_cela", "cerca_ferro"], w: [184, 184] },
  "grade-janela": { sprites: ["grade_janela", "grade_janela2"], w: [66, 66] },
  estandarte: { sprites: ["estandarte", "estandarte2"], w: [74, 74] },
  cortina: { sprites: ["cortina_rasgada", "cortina_rasgada", "cortina_rasgada", "cortina_rasgada"], w: [168, 128, 128, 128] },
  trono: { sprites: ["trono"], w: [122] },
  dragao: { sprites: ["dragao", "dragao2"], w: [154, 154] },
  vitral: { sprites: ["vitral", "vitral2", "vitral3"], w: [80, 80, 80] },
  espelho: { sprites: ["espelho"], w: [74] },
  lareira: { sprites: ["lareira"], w: [196] },
  estante: { sprites: ["estante"], w: [156] },
  orgao: { sprites: ["orgao"], w: [196] },
  mesa: { sprites: ["mesa_livros", "mesa_redonda"], w: [150, 104] },
  cadeira: { sprites: ["cadeira_vermelha", "banquinho"], w: [66, 60] },
  bau: { sprites: ["caixa", "caldeirao"], w: [96, 88] },
  caixa: { sprites: ["caixa"], w: [72] },
  barril: { sprites: ["barril", "barril_pequeno"], w: [68, 60] },
  "caixao-fechado": { sprites: ["caixao", "caixao2"], w: [86, 86] },
  "caixao-aberto": { sprites: ["caixao_deitado", "caixao_lateral"], w: [168, 168] },
  sarcofago: { sprites: ["sarcofago"], w: [168] },
  lapide: { sprites: ["lapide_grande", "lapide"], w: [72, 60] },
  cruz: { sprites: ["cruz", "cruz_pedra"], w: [66, 58] },
  "montinho-terra": { sprites: ["monte_terra", "buraco"], w: [84, 84] },
  "arvore-seca": { sprites: ["arvore_seca", "arvore_seca2"], w: [122, 122] },
  espinhos: { sprites: ["espinhos"], w: [56] },
  "cogumelo-sombrio": { sprites: ["vinha"], w: [48] },
  "escudo-parede": { sprites: ["escudo"], w: [56] },
  armas: { sprites: ["armas"], w: [62] },
  correntes: { sprites: ["cerca_ferro"], w: [140] },
  "circulo-ritual": { sprites: ["circulo_ritual"], w: [520], floor: true },
  mancha: { sprites: ["mancha"], w: [84], floor: true },
  ossos: { sprites: ["caveira_ossos"], w: [58], floor: true },
  "caveira-chao": { sprites: ["caveira_ossos"], w: [42], floor: true },
  "esqueleto-chao": { sprites: ["caveira_ossos"], w: [54], floor: true },
  pergaminho: { sprites: ["pergaminho"], w: [72], floor: true },
  "livro-aberto": { sprites: ["livro_aberto"], w: [66], floor: true },
  "livros-pilha": { sprites: ["mesa_livros"], w: [96], floor: true },
  garrafas: { sprites: ["pote"], w: [52], floor: true },
  "pocao-chao": { sprites: ["pote"], w: [40], floor: true },
  moedas: { sprites: ["caldeirao"], w: [64], floor: true },
  "folhas-secas": { sprites: ["mancha"], w: [64], floor: true },
  galhos: { sprites: ["vinha"], w: [40], floor: true },
  teia: { sprites: ["cortina_rasgada"], w: [120], floor: true },
  "vela-chao": { sprites: ["poco"], w: [52], floor: true },
  obelisco: { sprites: ["obelisco"], w: [66] },
  "porta-gotica": { sprites: ["porta_gotica"], w: [128] },
  cavaleiro: { sprites: ["cavaleiro", "cavaleiro2"], w: [74, 74] },
  busto: { sprites: ["busto_gargula"], w: [72] },
  "caixas-madeira": { sprites: ["caixa"], w: [112] },
  poco: { sprites: ["poco"], w: [76] },
  balanca: { sprites: ["balanca"], w: [62], floor: true },
  tesouro: { sprites: ["caldeirao"], w: [84] },
  caldeirao: { sprites: ["poco"], w: [68] },
  placa: { sprites: ["placa"], w: [66], floor: true },
  pote: { sprites: ["pote"], w: [56] },
  cadeiras: { sprites: ["cadeiras_vermelhas"], w: [120] },
  "mesa-redonda": { sprites: ["mesa_redonda"], w: [104] },
  banquinho: { sprites: ["banquinho"], w: [60] },
  banco: { sprites: ["banco"], w: [130] },
  vinha: { sprites: ["vinha"], w: [52] },
  "vitral-quadrado": { sprites: ["vitral_quadrado"], w: [64] },
  "caixao-lateral": { sprites: ["caixao_lateral"], w: [168] },
};

export function drawGothicProp(ctx: Ctx, p: GothicProp, t: number) {
  const def = GOTHIC_SPRITE[p.kind];
  const variant = Math.abs(p.variant ?? 0) % def.sprites.length;
  const cell = CAVE_ATLAS[def.sprites[variant] ?? ""];
  if (!cell) return;
  const [sx, sy, sw, sh] = cell;
  const s = p.s ?? 1;
  const w = (def.w[variant] ?? def.w[0] ?? 64) * s;
  /* o círculo ritual é redondo na folha; no chão ele deita em
     perspectiva ao redor do lago de cristal */
  const h = p.kind === "circulo-ritual" ? 320 * s : (w * sh) / sw;
  const flip = !!p.flip || (p.kind === "estante" && (p.variant ?? 0) === 1);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  /* brilho de luz por trás/por cima do recorte (não é redesenho) */
  const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  const flicker = 0.85 + Math.sin(t * 9 + p.x * 0.7 + p.y) * 0.15;
  if (p.kind === "circulo-ritual") {
    glow(p.x, p.y, 270, "193,39,61", 0.13 + Math.sin(t * 2.2) * 0.04);
  } else if (p.kind === "vitral" || p.kind === "vitral-quadrado") {
    glow(p.x, p.y - h * 0.55, w * 0.95, "120,140,255", 0.16);
  } else if (!def.floor && p.kind !== "cortina" && p.kind !== "estandarte") {
    softShadow(ctx, p.x + 4, p.y + 4, w * 0.42, Math.max(6, w * 0.09), 0.42);
  }

  const img = caveAtlas();
  if (img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (flip) ctx.scale(-1, 1);
    const top = def.floor ? -h / 2 : -h;
    ctx.drawImage(img, sx, sy, sw, sh, -w / 2, top, w, h);
    ctx.restore();
  }

  /* luz das velas do candelabro/órgão e do fogo da lareira */
  if (p.kind === "candelabro") glow(p.x, p.y - h * 0.92, 52 * s, "255,176,66", 0.3 * flicker);
  if (p.kind === "orgao") glow(p.x, p.y - h * 0.94, 84, "255,196,80", 0.26 * flicker);
  if (p.kind === "lareira") {
    glow(p.x, p.y - h * 0.3, 96, "255,140,50", 0.34 * flicker);
    glow(p.x, p.y - h * 0.22, 44, "255,205,110", 0.4 * flicker);
  }
  if (p.kind === "vela-chao") glow(p.x, p.y - 16, 44, "255,150,60", 0.3 * flicker);
  ctx.restore();
}

/* Nova Espada de Gelo: recorte da imagem que Cauã mandou, como
   está (fundo transparente), no lugar do desenho antigo. */
let espadaGeloImg: HTMLImageElement | null = null;
function espadaGeloImage(): HTMLImageElement {
  if (!espadaGeloImg) {
    espadaGeloImg = new Image();
    espadaGeloImg.src = espadaGeloUrl;
  }
  return espadaGeloImg;
}

/** Ícones pixel art do inventário (arma, escudo, poção...). */
export function drawItemIcon(ctx: Ctx, kind: string, size: number) {
  if (kind === "espada-gelo") {
    const img = espadaGeloImage();
    if (img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, size, size);
      ctx.restore();
      return;
    }
    /* enquanto o recorte carrega, cai no desenho antigo abaixo */
  }
  const u = size / 16;
  const P = (gx: number, gy: number, gw: number, gh: number, c: string) =>
    px(ctx, gx * u, gy * u, gw * u, gh * u, c);
  if (kind === "espada") {
    for (let i = 0; i < 9; i++) P(4 + i, 11 - i, 2.2, 2.2, i > 6 ? "#ffffff" : "#dfe6f2");
    P(2.6, 10.4, 4.6, 1.6, "#c98a2d"); P(1.4, 12, 2.4, 2.4, "#5a3a1a"); P(0.8, 13.6, 1.8, 1.8, "#f2d16b");
  } else if (kind === "machado") {
    for (let i = 0; i < 11; i++) P(4.6 + i * 0.62, 13.4 - i, 1.9, 1.9, "#6b4423");
    P(8.6, 0.8, 6.4, 3.2, "#dfe6f2"); P(10.6, 3.4, 4.6, 3.2, "#b8c2d2");
    P(12.8, 6, 2.4, 2.6, "#dfe6f2"); P(8.6, 0.8, 2, 2, "#ffffff");
    P(3.4, 13.2, 2.6, 2.2, "#5a3a1a");
  } else if (kind === "cajado") {
    for (let i = 0; i < 11; i++) P(4 + i * 0.7, 13 - i, 1.7, 1.7, "#6b4423");
    P(10.4, 0.8, 4.4, 4.4, "#57c8ff"); P(11.4, 1.8, 1.6, 1.6, "#ffffff");
  } else if (kind === "escudo") {
    P(3, 1.6, 10, 9, "#7a4a22"); P(4.2, 2.8, 7.6, 7.4, "#b03a2e");
    P(5, 11, 6, 2.6, "#7a4a22"); P(6.4, 13.2, 3.2, 1.8, "#5a3a1a");
    P(7.2, 4.4, 1.8, 5.4, "#f2d16b"); P(5.6, 6, 5, 1.8, "#f2d16b");
  } else if (kind === "pocao") {
    P(6.6, 1.4, 2.8, 2.4, "#c98a2d");
    P(6.2, 3.8, 3.6, 2.6, "#bfe8ff");
    P(3.6, 6.4, 8.8, 7.6, "#e8452c");
    P(3.6, 6.4, 8.8, 1.8, "#ff7a5c");
    P(5, 8.6, 2, 3.6, "rgba(255,255,255,0.75)");
    P(10.4, 10.6, 1.4, 1.4, "#ffb3a0");
  } else if (kind === "erva") {
    for (let i = -2; i <= 2; i++) P(7.2 + i * 1.9, 5 + Math.abs(i) * 1.4, 1.8, 9 - Math.abs(i), i % 2 ? "#35b558" : "#27a04b");
    P(5.8, 2.2, 4.4, 4.4, "#ffd23e"); P(7, 3.4, 2, 2, "#fff3b0");
  } else if (kind === "cristal") {
    P(6.4, 1.6, 3.4, 11, "#9b5de5"); P(7.2, 1.6, 1.2, 7, "#e3c6ff");
    P(3, 6, 2.8, 7, "#57c8ff"); P(10.4, 5, 2.8, 8, "#7d3fd1");
    P(2.4, 12.6, 11.4, 1.8, "#4a4f63");
  } else if (kind === "ouro") {
    P(3.4, 5, 9.4, 9.4, "#e8a81c"); P(4.6, 6.2, 7, 7, "#ffd23e");
    P(6.8, 7.6, 2.6, 4.4, "#e8a81c");
    P(9.6, 2.6, 4.6, 4.6, "#ffd23e"); P(10.4, 3.4, 3, 3, "#ffe98a");
  } else if (kind === "armadura") {
    P(4.6, 2, 6.8, 3, "#9aa4b5"); P(3, 4.4, 10, 7.6, "#b8c2d2");
    P(3, 4.4, 10, 1.8, "#dfe6f2"); P(7.2, 6.4, 1.8, 4.4, "#f2d16b");
    P(4.4, 12, 7.2, 2.2, "#7d838c");
  } else if (kind === "botas") {
    P(3.4, 3, 3.6, 8.4, "#7a4a22"); P(9, 3, 3.6, 8.4, "#8a5a2b");
    P(3.4, 10.6, 5.6, 2.8, "#5a3a1a"); P(9, 10.6, 5.6, 2.8, "#6b4423");
    P(3.4, 3, 3.6, 1.6, "#a8743d"); P(9, 3, 3.6, 1.6, "#b98a4d");
  } else if (kind === "espada-gelo") {
    for (let i = 0; i < 9; i++) P(4.6 + i, 10.4 - i, 2.4, 2.4, i > 6 ? "#ffffff" : "#8fdcff");
    for (let i = 0; i < 7; i++) P(5.4 + i, 10.8 - i, 1, 1, "#e6f7ff");
    P(12.6, 0.6, 2.2, 2.2, "#c9f2ff");
    P(2.4, 10.2, 4.8, 1.7, "#2e7ad8"); P(1.2, 11.8, 2.4, 2.4, "#164a7a"); P(0.6, 13.4, 1.9, 1.9, "#8fdcff");
    P(8.6, 3.4, 1.2, 2.6, "#c9f2ff"); P(5.2, 6.8, 1.1, 2.2, "#c9f2ff"); P(11.8, 6.2, 1, 2, "#ffffff");
  } else if (kind === "pele-lobo") {
    /* pele de lobo esticada: corpo cinza, cabeça com focinho
       e orelhas, quatro patinhas e rabo */
    P(4.4, 5.4, 7.2, 6.4, "#8b929c"); P(4.4, 5.4, 7.2, 1.6, "#aab2bd");
    P(5.4, 7.6, 5.2, 3.2, "#6e737d");
    P(6.2, 2.2, 3.6, 3.6, "#8b929c"); P(7.2, 3.2, 1.6, 1.6, "#dfe6f2");
    P(5.6, 1, 1.4, 1.8, "#6e737d"); P(9, 1, 1.4, 1.8, "#6e737d");
    P(3, 6.2, 1.8, 3.4, "#6e737d"); P(11.2, 6.2, 1.8, 3.4, "#6e737d");
    P(3.4, 10.6, 1.8, 3.2, "#6e737d"); P(10.8, 10.6, 1.8, 3.2, "#6e737d");
    P(7.2, 12, 1.6, 2.6, "#565d68");
  } else if (kind === "livro") {
    P(3, 2.4, 10.4, 11.4, "#6b2d1a"); P(4, 3.2, 8.6, 9.8, "#f3dfae");
    P(7.6, 3.2, 0.9, 9.8, "#c9a86a");
    P(5, 5, 2, 0.8, "#7a5a30"); P(5, 7, 2, 0.8, "#7a5a30"); P(9.4, 5, 2, 0.8, "#7a5a30"); P(9.4, 7, 2, 0.8, "#7a5a30");
    P(6.6, 10.2, 2.8, 2.8, "#c93a26"); P(7.4, 11, 1.2, 1.2, "#ffd23e");
  } else if (kind === "elmo") {
    P(4.4, 2.2, 7.2, 2, "#c7d0de"); P(3.4, 4, 9.2, 6.4, "#9aa4b5");
    P(3.4, 4, 9.2, 1.6, "#dfe6f2"); P(7.2, 5.6, 1.8, 4.8, "#57452e");
    P(4.6, 8.6, 2.2, 1.2, "#2b2118"); P(9.2, 8.6, 2.2, 1.2, "#2b2118");
    P(3, 10.4, 10, 1.8, "#7d838c"); P(7.2, 0.8, 1.8, 2.2, "#c93a26");
  } else if (kind === "amuleto") {
    P(4, 1.6, 1.4, 5, "#c98a2d"); P(10.6, 1.6, 1.4, 5, "#c98a2d");
    P(5.4, 5.4, 5.2, 1.4, "#c98a2d");
    P(5.2, 7, 5.6, 6.4, "#e8a81c"); P(6.4, 8.2, 3.2, 4, "#2ea86a"); P(7.2, 9, 1.4, 1.4, "#bff0c8");
  } else if (kind === "anel") {
    P(4.6, 6.4, 6.8, 6.8, "#e8a81c"); P(6.2, 8, 3.6, 3.6, "#2b2118");
    P(6.2, 1.8, 3.6, 4, "#57c8ff"); P(7.1, 2.6, 1.4, 1.4, "#ffffff");
  } else if (kind === "bolsa") {
    // bolsinha dourada amarrada, do slot da bolsa ao redor do boneco
    P(6.2, 1.4, 3.6, 2.2, "#a8743d"); P(5.2, 3.4, 5.6, 1.8, "#7a4a00");
    P(4, 5.2, 8, 2, "#e8a81c"); P(3, 7.2, 10, 5.4, "#d99a1e");
    P(4.2, 7.2, 2.2, 5.4, "#f2c14e"); P(6.8, 8.6, 2.4, 2.4, "#7a4a00");
    P(7.4, 9.2, 1.2, 1.2, "#ffd23e"); P(3, 12.6, 10, 1.4, "#a8743d");
  } else {
    P(4, 4, 8, 8, "#5a4632");
  }
}

/* ---------- Região Oeste viva: baú e ambiente ---------- */

/** Baú de tesouro do fim da trilha: madeira com ferragens
    douradas, desenhado por código no mesmo pixel art do
    resto. Fechado brilha com faíscas douradas pulando para
    chamar o olho; aberto mostra a tampa levantada e o
    interior escuro, sem brilho. Base no chão, sombra única. */
export function drawOesteChest(
  ctx: Ctx, x: number, y: number, opened: boolean, t: number, calm = false,
) {
  ctx.save();
  ctx.translate(x, y);
  /* sombra única no chão */
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const wood = "#8a5a2b"; const woodD = "#6e4420"; const woodL = "#a8743d";
  const gold = "#e8b34b"; const goldD = "#b87f1e";
  if (opened) {
    /* tampa aberta, levantada atrás */
    px(ctx, -30, -58, 60, 22, woodD);
    px(ctx, -30, -58, 60, 5, woodL);
    px(ctx, -6, -58, 12, 22, goldD);
    /* interior escuro com um restinho de brilho */
    px(ctx, -30, -36, 60, 8, "#2b1a0e");
    px(ctx, -22, -34, 10, 4, gold);
    px(ctx, 8, -34, 14, 4, goldD);
  } else {
    /* tampa fechada, abaulada */
    px(ctx, -30, -52, 60, 10, woodL);
    px(ctx, -30, -44, 60, 12, wood);
    px(ctx, -30, -34, 60, 4, woodD);
    px(ctx, -6, -52, 12, 22, gold);
    px(ctx, -6, -52, 4, 22, goldD);
  }
  /* corpo */
  px(ctx, -30, -30, 60, 30, wood);
  px(ctx, -30, -30, 60, 4, woodL);
  px(ctx, -30, -16, 60, 3, woodD);
  px(ctx, -30, -4, 60, 4, woodD);
  /* ferragens laterais e fechadura */
  px(ctx, -30, -30, 7, 30, goldD);
  px(ctx, 23, -30, 7, 30, goldD);
  if (!opened) {
    px(ctx, -7, -36, 14, 16, gold);
    px(ctx, -7, -36, 14, 4, "#ffd97a");
    px(ctx, -2, -29, 4, 7, "#4a2c00");
  }
  ctx.restore();
  if (!opened) {
    /* faíscas douradas chamando para o baú */
    const sparkles: [number, number][] = [[-38, -58], [36, -66], [0, -78], [-24, -40], [28, -44]];
    sparkles.forEach(([sx, sy], i) => {
      const pulse = calm ? 0.75 : 0.45 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.7));
      const r = 3 + pulse * 4;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath();
      ctx.moveTo(x + sx, y + sy - r);
      ctx.lineTo(x + sx + r * 0.35, y + sy - r * 0.35);
      ctx.lineTo(x + sx + r, y + sy);
      ctx.lineTo(x + sx + r * 0.35, y + sy + r * 0.35);
      ctx.lineTo(x + sx, y + sy + r);
      ctx.lineTo(x + sx - r * 0.35, y + sy + r * 0.35);
      ctx.lineTo(x + sx - r, y + sy);
      ctx.lineTo(x + sx - r * 0.35, y + sy - r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }
}

/** Ambiente da Região Oeste: vaga-lumes/pólen dourado
    flutuando sobre a grama e três borboletas passeando entre
    as flores. Posições derivadas do tempo (sem estado), e
    com reduzir animações ficam parados e discretos. */
export function drawOesteAmbient(ctx: Ctx, t: number, calm = false) {
  const tt = calm ? 0 : t;
  for (let i = 0; i < 26; i++) {
    const bx = 90 + ((i * 173) % 1420);
    const by = 130 + ((i * 211) % 860);
    const x = bx + Math.sin(tt * 0.55 + i * 1.93) * 26;
    const y = by + Math.cos(tt * 0.42 + i * 2.41) * 16;
    const glow = calm ? 0.35 : 0.25 + 0.55 * Math.abs(Math.sin(tt * 1.8 + i * 2.7));
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = "#ffe27a";
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const butterflies: [number, number, string][] = [
    [620, 430, "#7ac2ff"], [1120, 720, "#ffb02e"], [420, 700, "#efa8c2"],
  ];
  butterflies.forEach(([bx, by, color], i) => {
    const x = bx + Math.sin(tt * 0.5 + i * 2.2) * 70;
    const y = by + Math.sin(tt * 0.9 + i * 1.4) * 30 - 26;
    const flap = calm ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(tt * 9 + i * 2));
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-5 * flap, -2, 6 * flap, 4.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5 * flap, -2, 6 * flap, 4.2, 0.5, 0, Math.PI * 2);
    ctx.ellipse(-4 * flap, 3, 4.6 * flap, 3.2, 0.5, 0, Math.PI * 2);
    ctx.ellipse(4 * flap, 3, 4.6 * flap, 3.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b2118";
    ctx.fillRect(-1.2, -5, 2.4, 11);
    ctx.restore();
  });
}
