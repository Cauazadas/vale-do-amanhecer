import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { OneScreen } from "./onescreen";
import { sendPedido } from "./pedidos";
import { api } from "./api";
import { pontoLocalDoPalco, vetorLocalDoPalco } from "./rotacao";
import {
cancelFriendRequest, cancelMarriageProposal, claimMarriageSettlement,
divorceMarriage, fetchFriendState, fetchMarriageState, leavePresence,
newMsgId, ONLINE_ENABLED, partyBattleAction, partyBattleStart, partyInvite, partyKick,
partyLeave, partyRespond, partyState, proposeMarriage, removeFriend,
respondFriendRequest, respondMarriageProposal, sendFriendRequest,
sendPresence, sendRemoteChat, submitMarriagePool, syncMarriagePool,
type FriendInfo, type FriendRequest, type FriendState,
type MarriageInfo, type MarriageProposal, type PartyBattle,
type PartyInfo, type PartyInvite, type PartySelf, type RemotePlayer,
} from "./multiplayer";
/* casamento (teste): compartilha SÓ o gold, saldo único
   sincronizado; inventário continua separado, de cada um */
import {
cleanPool, emptyPool, poolSlotCount, type SharedPool,
} from "./marriage-pool";
/* nome é só letra: sem vulgar, sem número e sem caractere
   especial — mesmo filtro do servidor (api/_nomes.js), para
   recusar já na tela de criar personagem/conta */
import { mensagemNome, problemaNome } from "./nomes";
import {
AREAS, CALABOUCO_ENTRY, CALABOUCO_EXIT_FRONT, CALABOUCO_ROOM, CALABOUCO_WALL, CAVE_FLOOR, CAVE_INTERACTS, CAVE_PROPS, CRIADOR_LOOK, PRINCIPAL_LPC_LOOK, ABOBORA_LOOK, MUSCULOSO_LOOK, CACHECOL_LOOK, isHeroPackStyle, ESCADA_CALABOUCO, MAMACO_DIRT, MAMACO_PROPS, MAP_H, MASMORRA_CHEGADA, MASMORRA_FOREGROUND, MASMORRA_PORTAL_AZUL, MASMORRA_RECT, MAP_W, MONSTERS, NPCS, SPAWNS, TAVERN_DOOR, TAVERN_ENTRY, TAVERN_EXIT_FRONT, TAVERN_ROOM, FLORESTA_PAZ_TREES, FLORESTA_PAZ_TUFTS, VILAREJO_FENCE_SEGMENTS, VILAREJO_FLOWERS, VILAREJO_SPAWN, VILAREJO_TREES, VILAREJO_TUFTS, VOCATIONS,
calaboucoCollides, cavePropCollides, drawChicken, drawGothicProp, drawHouse, drawHouseSign, drawItemIcon, drawMonster, drawNode, houseCollisionRects, houseDepthY,
drawCalaboucoRoom, drawDecor, drawMamacoProp, drawMasmorra, drawMasmorraForeground, drawNatureProp, drawPontePedra, drawPortal, drawPortalDaPraca, drawRock, drawSign, drawTavernRoom, drawTree, drawVilarejoFence, drawVilarejoFlower, drawVilarejoTree, drawVilarejoTuft, drawOesteChest, drawOesteAmbient, drawTrailProp,
florestaPazCollides, isMasmorra, oesteCollides, oesteDirtAt, aldeiaDirtAt, camposDirtAt, trailCollides, mamacoSceneryCollides, masmorraCollides, pontePedraCollides, pontePedraSafeY, portalPracaCollides, tavernCollides, vilarejoCollides, vilarejoInsideFence,
TRAIL_CATALOG, addedTrailHouses, editedTrailChest, editedTrailFlowers, editedTrailHouses, editedTrailProps, editedTrailRocks, editedTrailSigns, editedTrailTrees, editedTrailTufts, trailCatalogHouse, trailCatalogLabel, trailCatalogProp, trailEditableScenery, trailOriginalDirt, type TrailEditable,
type Appearance, type AreaId, type Gender, type ChickenState, type Dir, type MonsterType, type NpcDef, type Vocation
} from "./game";
import { drawPerson } from "./characters";
/* Árvore de Habilidades do Guerreiro (teste): estrutura, pontos,
   pré-requisitos e bônus derivados dos níveis comprados */
import {
WARRIOR_BRANCHES, WARRIOR_SKILLS, applyWarriorDamageReduction,
canBuyWarriorSkill, emptyWarriorSkills, equippedWarriorSkillId,
sanitizeWarriorEquipped, sanitizeWarriorSkills, warriorBonuses,
warriorBuffCircleColor, warriorPointsRemaining, warriorPointsSpent, warriorPointsTotal,
warriorSkillDef, warriorSkillDurationSec, warriorSkillIndicator, warriorSkillValue,
type WarriorEquipped, type WarriorSkillId, type WarriorSkillLevels,
} from "./guerreiro-arvore";
import { GOLDEN_ANIM_SECONDS, type GoldenAnim } from "./golden";
import { COELHO_ANIM_SECONDS, drawCoelhoPortrait, type CoelhoAnim } from "./coelho";
import { PRATEADO_ANIM_SECONDS, type PrateadoAnim } from "./prateado";
import { CRIADOR_ANIM_SECONDS, type CriadorAnim } from "./criador";
import { SOMBRIO_ANIM_SECONDS, type SombrioAnim } from "./sombrio";
import { PRINCIPAL_ANIM_SECONDS, type PrincipalAnim } from "./principal";
import { drawGrassTile, drawMamacoGrassTile, drawStoneGroundTile, drawVilarejoDirtTile, drawVilarejoGrassTile, drawWaterEllipse, drawWaterRect, drawWindFlower, drawWindTuft } from "./chao";
import menuInicialUrl from "./assets/menu-inicial.jpg";
import menuBotaoHeroiUrl from "./assets/menu-botao-heroi.png";
import menuBotaoMenuUrl from "./assets/menu-botao-menu.png";
import menuBotaoMissoesUrl from "./assets/menu-botao-missoes.png";
/* Barra de HP/mana/XP/level: a foto que Cauã mandou recortada
   INTEIRA, numa peça só (retrato, medalhões e as três barras
   juntos, fundo transparente), sem separar barra por barra.
   Por cima dela vão só o preenchimento proporcional, os
   números reais dentro das barras e o nível real na plaquinha. */
import hudInteiroUrl from "./assets/hud-inteiro.png";
/* Árvore do Guerreiro: retrato e os 12 ícones recortados como
   estão da imagem de referência oficial de Cauã (2026-12-17) */
import arvoreIconeGolpeUrl from "./assets/arvore-icone-golpe-poderoso.png";
import arvoreIconeCorteUrl from "./assets/arvore-icone-corte-giratorio.png";
import arvoreIconeFuriaUrl from "./assets/arvore-icone-furia.png";
import arvoreIconeMortalUrl from "./assets/arvore-icone-ataque-mortal.png";
import arvoreIconeEscudoUrl from "./assets/arvore-icone-escudo-reforcado.png";
import arvoreIconeBloqueioUrl from "./assets/arvore-icone-bloqueio.png";
import arvoreIconeResistenciaUrl from "./assets/arvore-icone-resistencia.png";
import arvoreIconeImplacavelUrl from "./assets/arvore-icone-defesa-implacavel.png";
import arvoreIconeVitalidadeUrl from "./assets/arvore-icone-vitalidade.png";
import arvoreIconeRegeneracaoUrl from "./assets/arvore-icone-regeneracao.png";
import arvoreIconeForcaUrl from "./assets/arvore-icone-forca-fisica.png";
import arvoreIconeSuspiroUrl from "./assets/arvore-icone-ultimo-suspiro.png";
/* Moldura que Cauã mandou (2026-12-17), recortada como está:
   a habilidade vai dentro dela (lista, tela da habilidade e
   botões de Ataque/Defesa do mapa). */
import molduraHabilidadeUrl from "./assets/moldura-habilidade.jpg";
/* Backdrop que Cauã mandou (2026-12-17), recortado como está
   (53x53, painel cinza quadriculado): fundo da interface de
   Habilidades, repetido em ladrilho no tamanho natural. */
import backdropHabilidadesUrl from "./assets/backdrop-habilidades.jpg";
/* Quadros do inventário que Cauã mandou (2026-12-17),
   recortados como estão (35x35 cada): o primeiro é o quadro
   parado e o segundo é o mesmo quadro clicado — ao apertar
   um slot, o fundo troca para a imagem do clicado. */
import inventarioQuadroParadoUrl from "./assets/inventario-quadro-parado.jpg";
import inventarioQuadroClicadoUrl from "./assets/inventario-quadro-clicado.jpg";

/* Mochila marrom pixel art que Cauã mandou, recortada como está
   (fundo transparente), no botão do inventário grande. */
import mochilaUrl from "./assets/mochila.png";
/* Joystick da folha que Cauã mandou, recortado como está nos
   cinco estados (neutro e a seta empurrada acesa em vermelho:
   cima, baixo, esquerda, direita), fundo transparente. Só a
   arte muda: o toque, a trava de eixo e a velocidade são os
   mesmos de antes. */
import joystickNeutroUrl from "./assets/joystick-neutro.png";
import joystickCimaUrl from "./assets/joystick-cima.png";
import joystickBaixoUrl from "./assets/joystick-baixo.png";
import joystickEsquerdaUrl from "./assets/joystick-esquerda.png";
import joystickDireitaUrl from "./assets/joystick-direita.png";
/* Nova Espada de Gelo que Cauã mandou, recortada como está
   (fundo transparente), no lugar do desenho antigo do item. */
import espadaGeloUrl from "./assets/espada-gelo.png";
/* Drops dos slimes do Vilarejo da Paz, recortados das fotos que
   Cauã mandou (fundo transparente), sem redesenho: clava e anel
   de gema roxa numa foto, poção vermelha (vida) e azul (mana)
   na outra. */
import clavaUrl from "./assets/clava.png";
import anelRoxoUrl from "./assets/anel-roxo.png";
/* Recompensas da trilha, recortadas dos ZIPs de Cauã como
   estão: escudo redondo, colar, elmo e armadura do
   Explorador (só quest/baú, nunca na loja). */
import escudoExploradorUrl from "./assets/item-escudo-explorador.png";
import colarExploradorUrl from "./assets/item-colar-explorador.png";
import elmoExploradorUrl from "./assets/item-elmo-explorador.png";
import armaduraExploradorUrl from "./assets/item-armadura-explorador.png";
import pocaoVidaUrl from "./assets/pocao-vida.png";
import pocaoManaUrl from "./assets/pocao-mana.png";
/* Setas de placa de mapa que Cauã mandou, recortadas como estão
   (fundo transparente) e diminuídas: são a nova abinha do
   minimapa — aberta aponta para a direita (fechar), fechada
   aponta para a esquerda (abrir). */
import setaMapaEsquerdaUrl from "./assets/seta-mapa-esquerda.png";
import setaMapaDireitaUrl from "./assets/seta-mapa-direita.png";
/* Peças recortadas da folha que Cauã separou para a seleção de
   personagem (botões, logo, faixa, pedestal, slot novo e painel),
   usadas como estão, sem redesenho. */
import selecaoBotaoCriarUrl from "./assets/selecao-botao-criar.png";
import selecaoBotaoJogarUrl from "./assets/selecao-botao-jogar.png";
import selecaoBotaoVoltarUrl from "./assets/selecao-botao-voltar.png";
import selecaoLogoUrl from "./assets/selecao-logo.png";
import selecaoFaixaUrl from "./assets/selecao-faixa.png";
import selecaoPedestalUrl from "./assets/selecao-pedestal.png";
import selecaoSlotNovoUrl from "./assets/selecao-slot-novo.png";
import selecaoPainelTopoUrl from "./assets/selecao-painel-topo.png";
import selecaoPainelMeioUrl from "./assets/selecao-painel-meio.png";
import selecaoPainelBaseUrl from "./assets/selecao-painel-base.png";
import selecaoFundoTopoUrl from "./assets/selecao-fundo-topo.jpg";
/* Foto que Cauã mandou para o primeiro quadro da historinha:
   entra inteira, sem deformar nem cortar o personagem. */
import historiaPrimeiroQuadroUrl from "./assets/historia-primeiro-quadro.jpg";
/* Foto que Cauã mandou para a segunda cena da historinha (rei das
   trevas contra os heróis): entra inteira, sem corte. */
import historiaSegundoQuadroUrl from "./assets/historia-segundo-quadro.jpg";
/* Foto que Cauã mandou para a terceira cena da historinha (Senhor
   das Trevas de capa vermelha olhando o vale): entra inteira. */
import historiaTerceiroQuadroUrl from "./assets/historia-terceiro-quadro.jpg";
/* Foto que Cauã mandou para a quarta cena da historinha (Senhor
   das Trevas alcançando o Sol sobre Artharian): entra inteira. */
import historiaQuartoQuadroUrl from "./assets/historia-quarto-quadro.jpg";
/* Foto que Cauã mandou para a quinta cena da historinha (heróis
   diante do portão azul, com o Senhor das Trevas sob o eclipse
   vermelho): entra inteira, sem corte. */
import historiaQuintoQuadroUrl from "./assets/historia-quinto-quadro.jpg";
import { drawNpc, drawNpcPortrait, type NpcArtId } from "./npcs";
import { drawMount, drawMountFrame, drawMountTransition } from "./montaria";
/* Layers do mapa (teste reversível): Background/Ground/Environment/
   Characters/Foreground/Effects com Y-Sort — ver client/src/layers.ts */
import { LayerQueue, drawBackgroundLayer } from "./layers";
/* Objetos compostos (primeiro teste: uma árvore na Região Oeste,
   ver compound.ts; desliga no OPTION e volta a árvore antiga) */
import {
COMPOUND_DEFAULT_PLACEMENTS, enqueueCompoundObject,
getCompoundPlacements, placedCompoundObject, previewCompoundObject,
setCompoundPlacements, setCompoundTreeTestEnabled,
type CompoundObjectId, type CompoundPlacements,
} from "./compound";
/* Editor completo da trilha (Oeste/Aldeia/Campos): editar tudo,
   mover, apagar, adicionar pelo catálogo e pintar o terreno —
   ver trail-editor.ts. Edições salvas neste aparelho, fora do
   save do personagem. */
import {
addedTrailObjects, clearedTrailEdits, cloneTrailEdits, editedTrailPos,
emptyTrailEdits, isTrailArea, isTrailCleared, normalizeTrailTerrain, setTrailEdits,
trailEditCount, trailObjectExplicitlyRemoved, trailObjectRemoved, trailPaintedTerrainBlocks,
trailTerrainKey, TRAIL_TERRAIN_BLOCK,
type TrailAddedObject, type TrailAreaId, type TrailCatalogKind,
type TrailEdits, type TrailTerrainPaint,
} from "./trail-editor";

/* Tamanho dos personagens: a base histórica era 40% da versão
   GegX grande (1,58 x 0,40 = 0,632 no mapa; 0,40 nos sprites de
   menus/status/batalha). Nas Regiões do Mamaco, Cauã aprovou o
   personagem ~30% maior que essa base, com a câmera ~18% mais
   perto para o cenário reduzido ficar proporcional. Depois ele
   pediu esse mesmo tamanho aparente em TODAS as áreas.
   Para não aumentar casas, árvores, portal, taverna, objetos nem
   o zoom das outras áreas, fora do Mamaco só o desenho dos
   personagens compensa os dois fatores (1,30 x 1,18): na tela,
   herói, Cauã jr e NPCs ficam do tamanho do Mamaco na Vila,
   Floresta, Caverna, Taverna e Mamaco. Menus/status/batalha,
   colisão, profundidade e saves continuam como estavam. */
const CHAR_MAP_SCALE = 0.632;
const CHAR_SPRITE_SCALE = 0.4;
const MAMACO_CAMERA_ZOOM = 1.18;
/* Câmera do mapa em TODAS as áreas: Cauã afastou (0,82 ->
   0,68, ver bem mais mapa de cima) e depois, com a árvore
   composta bem menor, pediu aproximar mais de novo — agora
   0,85, ou seja ~25% mais perto que a câmera afastada e um
   pouco mais perto que a de antes do afastamento, mantendo a
   proporção entre áreas (Mamaco/masmorra continuam mais
   perto). HUD, menus e painel não mudam — só a câmera do
   mapa aproxima. */
const CAMERA_ZOOM_OUT = 0.85;
const MAMACO_CHAR_SCALE = CHAR_MAP_SCALE * 1.3;
const CHAR_MAP_SCALE_OUTRAS_AREAS = MAMACO_CHAR_SCALE * MAMACO_CAMERA_ZOOM;
const charMapScale = (areaId: AreaId) =>
  areaId === "mamaco" || isMasmorra(areaId) ? MAMACO_CHAR_SCALE
  : CHAR_MAP_SCALE_OUTRAS_AREAS;
/* NPCs da cidade um pouco menores que o herói (Cauã pediu só um
   pouco: ~15% menores), sem mexer no personagem do jogador nem
   no Cauã jr. Nome e marcador de missão acompanham a altura. */
const NPC_MAP_SCALE_FACTOR = 0.85;
/* Monstros fora do Mamaco acompanham só um pouco (2,5 -> 2,9;
   chefão 3,1 -> 3,4) para não parecerem minúsculos ao lado do
   personagem maior, sem engolir a tela. Batalha não muda. */
const MONSTER_MAP_SCALE = 2.9;
const BOSS_MAP_SCALE = 3.4;
const MAMACO_MONSTER_MAP_SCALE = 2.85;

/* Colisão do mundo (herói, Cauã jr, galinhas, monstros e o
   caminho do toque no mapa usam a mesma): parede/base das casas,
   tronco das árvores, pedras grandes, rio fora da ponte de pedra,
   lago da floresta, lago de cristal e móveis do salão gótico.
   Atrás do telhado dá para passar (a casa cobre o herói pela
   profundidade); na frente, a porta fica acessível abaixo do
   degrau. O portal de cristal da praça tem colisão só na base. */
function worldCollides(x: number, y: number, areaId: AreaId): boolean {
  const r = 14;
  if (x < 36 || x > MAP_W - 36 || y < 44 || y > MAP_H - 26) return true;
  const def = AREAS[areaId];
  /* trilha editável: casas na posição do editor (apagada não
     colide) + casas adicionadas pelo catálogo */
  const housesHere = isTrailArea(areaId)
    ? [...editedTrailHouses(areaId), ...addedTrailHouses(areaId)]
    : def.houses;
  for (const h of housesHere) {
    /* casas recortadas da folha: só o corpo/parede de cada recorte
       bloqueia (houseCollisionRects; a top-down inclui o deck
       lateral); bandeira, placa pendurada, cerca, barris da frente
       e graminha da base têm o chão livre embaixo, e atrás do
       telhado dá para passar */
    for (const rect of houseCollisionRects(h)) {
      if (x + r > rect.x && x - r < rect.x + rect.w && y > rect.y && y < rect.y + rect.h) return true;
    }
  }
  /* natureza recortada: colisão só no tronco/base das árvores e
     nas pedras grandes; arbustos, flores, troncos caídos, cerca
     e cogumelos são baixos e não bloqueiam ninguém */
  for (const t of def.trees) {
    const trunkR = (t.kind === "pinheiro" || t.kind === "seca" ? 10 : 11) * t.s;
    if (Math.hypot(x - t.x, y - (t.y - 3)) < trunkR) return true;
  }
  const rocksHere = isTrailArea(areaId) ? editedTrailRocks(areaId) : def.rocks;
  for (const rk of rocksHere) {
    if (rk.s >= 0.9 && Math.hypot(x - rk.x, y - rk.y) < 24 * rk.s) return true;
  }
  for (const p of def.nature) {
    if (p.collision && Math.hypot(x - p.x, y - (p.y - 3)) < p.collision) return true;
  }
  if (areaId === "vila") {
    // ponte de pedra: só o tabuleiro curvo entre as muretas
    // atravessa o rio; mureta, arco e água bloqueiam
    if (pontePedraCollides(x, y)) return true;
    // base circular do portal de cristal no meio da praça
    if (portalPracaCollides(x, y)) return true;
  }
  if (areaId === "vilarejo") {
    // cercado de madeira no contorno em T bloqueia, com
    // passagens livres nas duas pontas laterais e no portal
    if (vilarejoCollides(x, y)) return true;
  }
  if (areaId === "floresta-paz") {
    // árvores top-down sólidas da Floresta, sem atravessar
    if (florestaPazCollides(x, y)) return true;
  }
  if (areaId === "oeste") {
    // árvores top-down sólidas da Região Oeste, sem atravessar
    if (oesteCollides(x, y)) return true;
  }
  if (areaId === "aldeia" || areaId === "campos") {
    if (trailCollides(areaId, x, y)) return true;
  }
  if (areaId === "floresta") {
    const dx = (x - 1180) / 155; const dy = (y - 820) / 84;
    if (dx * dx + dy * dy < 1) return true; // lago
  }
  if (areaId === "mamaco") {
    // cenário recortado: caverna, troncos e rochas bloqueiam
    if (mamacoSceneryCollides(x, y)) return true;
  }
  if (isMasmorra(areaId)) {
    // paredes de rocha, água, cristais, suportes e acampamento,
    // com parede invisível em todas as bordas do cenário (mesma
    // colisão nas três seções; os portais de cima são pisáveis)
    if (masmorraCollides(x, y)) return true;
  }
  if (areaId === "caverna") {
    const dx = (x - 800) / 130; const dy = (y - 600) / 66;
    if (dx * dx + dy * dy < 1) return true; // lago de cristal
    if (cavePropCollides(x, y)) return true; // móveis do salão gótico
  }
  if (areaId === "taverna") {
    return tavernCollides(x, y); // paredes, balcão e mesas do salão
  }
  if (areaId === "calabouco") {
    return calaboucoCollides(x, y); // paredes de pedra da sala, todas as bordas
  }
  return false;
}

/* Movimento em passinhos de no máximo 4px, conferindo a colisão a
   cada passinho: montado na Raposa de Fogo (ou com o celular
   engasgando), um passo único podia atravessar parede fina, água
   ou a borda do mapa e deixar o personagem preso do outro lado,
   sem conseguir sair. Encostando num obstáculo, desliza de lado
   ao longo dele em vez de travar seco: procura a quina mais perto
   (deslocando de lado, o caminho para a frente abre) e escorrega
   para lá; empurrando na diagonal no joystick/teclado (slideHint),
   desliza ao longo da parede na direção empurrada. Nunca entra em
   colisão: cada posição do deslizamento é conferida igual.
   Devolve quanto andou (0 = bateu na parede). */
function moveEntity(
  ent: { x: number; y: number }, dx: number, dy: number, areaId: AreaId,
  slideHint = 0, allowSlide = true,
  extraBlocked?: (x: number, y: number) => boolean,
): number {
  /* extraBlocked = corpo sólido dos monstros (e, para o monstro,
     herói/Cauã jr/NPCs/outros monstros): ninguém atravessa ninguém */
  const blockedAt = (x: number, y: number) =>
    worldCollides(x, y, areaId) || (extraBlocked ? extraBlocked(x, y) : false);
  const dist = Math.hypot(dx, dy);
  if (dist <= 0.01) return 0;
  const steps = Math.max(1, Math.ceil(dist / 4));
  const stepLen = dist / steps;
  /* direção perpendicular ao movimento, para deslizar de lado */
  const px = -dy / dist;
  const py = dx / dist;
  const sides = slideHint < 0 ? [-1, 1] : [1, -1];
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const nx = ent.x + dx / steps;
    const ny = ent.y + dy / steps;
    if (!blockedAt(nx, ny)) {
      ent.x = nx;
      ent.y = ny;
      moved += stepLen;
      continue;
    }
    /* Cauã jr e monstros andam estritamente em cruz: bater num
       obstáculo nunca empurra de lado (isso parecia diagonal e o
       sprite deslizava de lado). Só o herói desliza na parede. */
    if (!allowSlide) break;
    let slid = false;
    for (const offset of [5, 9, 13, 18]) {
      for (const side of sides) {
        const ox = px * side * offset;
        const oy = py * side * offset;
        if (blockedAt(ent.x + ox, ent.y + oy)) continue;
        if (blockedAt(nx + ox, ny + oy)) continue;
        const nudge = Math.min(stepLen, offset);
        const tx = ent.x + px * side * nudge;
        const ty = ent.y + py * side * nudge;
        if (blockedAt(tx, ty)) continue;
        ent.x = tx;
        ent.y = ty;
        moved += nudge;
        slid = true;
        break;
      }
      if (slid) break;
    }
    if (slid) continue;
    if (slideHint !== 0) {
      const side = slideHint > 0 ? 1 : -1;
      const nudge = stepLen * Math.min(1, Math.abs(slideHint));
      const tx = ent.x + px * side * nudge;
      const ty = ent.y + py * side * nudge;
      if (!blockedAt(tx, ty)) {
        ent.x = tx;
        ent.y = ty;
        moved += nudge;
        continue;
      }
    }
    break;
  }
  return moved;
}

/* Ponto seguro de cada área, para resgatar quem estiver fora dos
   limites ou preso dentro de colisão: chão aberto, com caminho
   livre para andar (na masmorra, perto do portão de baixo). */
const AREA_SAFE_SPAWN: Record<AreaId, { x: number; y: number }> = {
  vila: { x: 800, y: 700 },
  oeste: { x: 1450, y: 560 },
  aldeia: { x: 1450, y: 560 },
  campos: { x: 695, y: 980 },
  vilarejo: VILAREJO_SPAWN,
  calabouco: CALABOUCO_ENTRY,
  "floresta-paz": { x: 1450, y: 560 },
  floresta: { x: 110, y: 560 },
  caverna: { x: 800, y: 1020 },
  taverna: { x: TAVERN_ENTRY.x, y: TAVERN_ENTRY.y },
  mamaco: { x: 800, y: 900 },
  masmorra: MASMORRA_CHEGADA,
  masmorra2: MASMORRA_CHEGADA,
  masmorra3: MASMORRA_CHEGADA,
};

/* Toque/clique no mapa: o herói anda sozinho até o ponto tocado,
   só nas quatro direções, desviando de casas, rio/água, árvores
   e objetos com colisão. Caminho por busca em grade de 12px
   sobre a mesma colisão do mundo (grade fina para achar o
   tabuleiro estreito da ponte da masmorra); destino dentro de
   obstáculo vira o ponto livre mais perto dele. */
const PATH_CELL = 12;
function nearestFreePoint(x: number, y: number, areaId: AreaId, extraBlocked?: (x: number, y: number) => boolean): { x: number; y: number } {
  const freeAt = (px: number, py: number) => !worldCollides(px, py, areaId) && !(extraBlocked && extraBlocked(px, py));
  /* primeiro prende o ponto dentro da área jogável: na masmorra,
     dentro do retângulo do cenário (parede invisível nas bordas);
     nas outras áreas, dentro do mapa. Toque mirando fora do mapa
     ou save fora dos limites nunca vira destino fora da área. */
  const bounds = isMasmorra(areaId)
    ? {
        minX: MASMORRA_RECT.x + 20, maxX: MASMORRA_RECT.x + MASMORRA_RECT.w - 20,
        minY: MASMORRA_RECT.y + 20, maxY: MASMORRA_RECT.y + MASMORRA_RECT.h - 20,
      }
    : { minX: 40, maxX: MAP_W - 40, minY: 48, maxY: MAP_H - 30 };
  const cx = Math.max(bounds.minX, Math.min(bounds.maxX, x));
  const cy = Math.max(bounds.minY, Math.min(bounds.maxY, y));
  if (freeAt(cx, cy)) return { x: cx, y: cy };
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let radius = 14; radius <= 920; radius += 14) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (px < bounds.minX || px > bounds.maxX || py < bounds.minY || py > bounds.maxY) continue;
      if (!freeAt(px, py)) continue;
      const d = Math.hypot(px - cx, py - cy);
      if (d < bestD) { bestD = d; best = { x: px, y: py }; }
    }
    if (best) return best;
  }
  /* nunca devolve ponto dentro de colisão (era assim que o
     personagem ficava preso na borda sem conseguir sair) */
  return AREA_SAFE_SPAWN[areaId];
}

function findPath(
  fromX: number, fromY: number, toX: number, toY: number, areaId: AreaId,
  extraBlocked?: (x: number, y: number) => boolean,
): { x: number; y: number }[] | null {
  const blockedAt = (x: number, y: number) =>
    worldCollides(x, y, areaId) || (extraBlocked ? extraBlocked(x, y) : false);
  const cols = Math.floor(MAP_W / PATH_CELL);
  const rows = Math.floor(MAP_H / PATH_CELL);
  const center = (i: number, j: number) => ({ x: i * PATH_CELL + PATH_CELL / 2, y: j * PATH_CELL + PATH_CELL / 2 });
  const nodeOf = (x: number, y: number) => ({
    i: Math.max(0, Math.min(cols - 1, Math.floor(x / PATH_CELL))),
    j: Math.max(0, Math.min(rows - 1, Math.floor(y / PATH_CELL))),
  });
  const free = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const c = center(i, j);
      free[j * cols + i] = blockedAt(c.x, c.y) ? 0 : 1;
    }
  }
  const nearestNode = (x: number, y: number) => {
    const { i, j } = nodeOf(x, y);
    if (free[j * cols + i]) return { i, j };
    for (let radius = 1; radius < 16; radius++) {
      let best: { i: number; j: number } | null = null;
      let bestD = Infinity;
      for (let dj = -radius; dj <= radius; dj++) {
        for (let di = -radius; di <= radius; di++) {
          const ni = i + di; const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
          if (!free[nj * cols + ni]) continue;
          const c = center(ni, nj);
          const d = Math.hypot(c.x - x, c.y - y);
          if (d < bestD) { bestD = d; best = { i: ni, j: nj }; }
        }
      }
      if (best) return best;
    }
    return { i, j };
  };
  const start = nearestNode(fromX, fromY);
  const goal = nearestNode(toX, toY);
  const prev = new Int32Array(cols * rows).fill(-2);
  const queue: number[] = [start.j * cols + start.i];
  prev[start.j * cols + start.i] = -1;
  let head = 0;
  const goalIdx = goal.j * cols + goal.i;
  while (head < queue.length) {
    const cur = queue[head++] ?? -1;
    if (cur === goalIdx) break;
    const ci = cur % cols;
    const cj = Math.floor(cur / cols);
    const cc = center(ci, cj);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
      const ni = ci + di; const nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const nIdx = nj * cols + ni;
      if (!free[nIdx] || prev[nIdx] !== -2) continue;
      /* meio do passo também livre: não raspa tronco/parede */
      const nc = center(ni, nj);
      if (blockedAt((cc.x + nc.x) / 2, (cc.y + nc.y) / 2)) continue;
      prev[nIdx] = cur;
      queue.push(nIdx);
    }
  }
  if (prev[goalIdx] === -2) return null;
  const points: { x: number; y: number }[] = [];
  let cur = goalIdx;
  while (cur !== -1) {
    points.push(center(cur % cols, Math.floor(cur / cols)));
    cur = prev[cur] ?? -1;
  }
  points.reverse();
  /* tira pontos em linha reta, ficam só as viradas */
  const turns: { x: number; y: number }[] = [];
  for (let k = 0; k < points.length; k++) {
    const p = points[k];
    if (!p) continue;
    const a = turns[turns.length - 1];
    const b = points[k + 1];
    if (a && b && ((a.x === p.x && p.x === b.x) || (a.y === p.y && p.y === b.y))) continue;
    turns.push(p);
  }
  turns.push({ x: toX, y: toY });
  return turns;
}

/* ---------- movimento por bloco, tipo TibiaME (teste reversível) ----------
   Grade de blocos GRANDES de 64px (pedido de Cauã: bloco no tamanho
   do personagem, não passinho pequeno), centros em 48+64k — esse
   deslocamento mantém passáveis a ponte de pedra (fileira y=560),
   a passagem da cerca do Vilarejo (y=560) e as bordas do mapa
   (x=48 e x=1552, gatilhos da Floresta). Quem anda desliza suave
   de um centro ao vizinho (4 direções) e para alinhado na grade;
   soltar o joystick/tecla no meio termina o bloco atual. Colisão é
   por bloco: o bloco de destino precisa estar livre e o caminho
   entre os centros não pode cruzar parede/cerca/água (amostras no
   meio do passo pegam a cerca fina do Vilarejo). Desligando no
   OPTION ("Movimento por bloco"), volta o andar livre original. */
const TILE_SIZE = 64;
const TILE_OFFSET = 48;
/* Grade de bloco 64 em todas as áreas, Região Oeste incluída
   (o teste de bloco 83 ficou guardado em backup fora do jogo). */
interface GridSpec { size: number; offset: number }
const gridForArea = (_areaId?: AreaId): GridSpec =>
  ({ size: TILE_SIZE, offset: TILE_OFFSET });
const tileSizeForArea = (areaId?: AreaId) => gridForArea(areaId).size;
/* a pé não tem corridinha/dash: uma velocidade de andar só,
   constante, igual no joystick forte ou fraco, no teclado
   e no clique para andar, por bloco ou no andar livre. Sem
   animação de corrida, poeira nem inclinação a pé (run fica 0).
   A Raposa de Fogo mantém a velocidade própria dela, mais
   rápida, com o empurrão valendo como antes. */
const HERO_WALK_SPEED = 79;
/* ritmo de relógio só das prévias de traje (menu/status), onde
   não há distância percorrida; no mapa quem manda é a distância */
const HERO_WALK_FRAME_RATE = 5.1;
/* Sincronia do andar com a distância REALMENTE percorrida
   (correção do deslizamento): cada entidade acumula os pixels
   que de fato deslizou (walkDist, medido do deslocamento real
   a cada quadro — bloco a bloco, andar livre, clique,
   interpolação online) e a fase do ciclo sai daí: 1 pose a
   cada 16px, ciclo de 4 poses (contato/passagem/contato/
   passagem) fechando exato a cada bloco de 64px, nas quatro
   direções e em qualquer velocidade. A meia pose de
   deslocamento põe o centro do bloco no meio da pose de
   contato: sair do parado já é passo (nunca desliza na pose
   parada) e chegar no centro continua no contato até parar,
   quando o Idle da direção assume. Parou de deslizar (soltou
   o joystick e terminou o bloco, bateu na parede, pausou),
   a fase congela e o desenho é o parado — nada anda no lugar.
   A Raposa de Fogo tem passada maior: 22px por pose. */
const WALK_PX_PER_POSE = 16;
const WALK_CYCLE_PX = WALK_PX_PER_POSE * 4;
const MOUNT_PX_PER_POSE = 22;
const walkPhaseFromDistance = (dist: number) =>
  dist / WALK_PX_PER_POSE + 0.5;
const mountPhaseFromDistance = (dist: number) =>
  dist / MOUNT_PX_PER_POSE + 0.5;
/* sair do parado recomeça o ciclo alinhado (contato no centro
   do bloco), mesmo se um passo anterior foi cancelado no meio
   por portal/teleporte — sem pose torta no primeiro passo */
const alignWalkDistance = (dist: number) =>
  Math.round(dist / WALK_CYCLE_PX) * WALK_CYCLE_PX;
interface GridStep { toX: number; toY: number; dir: Dir; speed: number }
const tileSnap = (v: number, areaId?: AreaId) => {
  const g = gridForArea(areaId);
  return Math.round((v - g.offset) / g.size) * g.size + g.offset;
};
const tileOf = (x: number, y: number, areaId?: AreaId) =>
  ({ x: tileSnap(x, areaId), y: tileSnap(y, areaId) });
const isTileAligned = (x: number, y: number, areaId?: AreaId) =>
  Math.abs(x - tileSnap(x, areaId)) < 0.01 && Math.abs(y - tileSnap(y, areaId)) < 0.01;
const sameTile = (ax: number, ay: number, bx: number, by: number, areaId?: AreaId) =>
  tileSnap(ax, areaId) === tileSnap(bx, areaId) && tileSnap(ay, areaId) === tileSnap(by, areaId);
/* extra = bloco ocupado por corpo sólido (monstro etc.), já em
   coordenadas de centro de bloco */
function tileCenterFree(
  x: number, y: number, areaId: AreaId,
  extra?: (x: number, y: number) => boolean,
): boolean {
  const cx = tileSnap(x, areaId); const cy = tileSnap(y, areaId);
  return !worldCollides(cx, cy, areaId) && !(extra && extra(cx, cy));
}
/* Colisão nos pés: (x, y) de quem anda é o centro da linha dos
   pés (a mesma linha da sombra e do depthY do Y-Sort), nunca o
   centro do sprite — a cabeça pode passar atrás de telhado/copa,
   quem bate na parede/tronco/água é o pé. O passo confere essa
   linha em amostras ao longo do bloco inteiro, então ninguém
   atravessa parede fina nem corta a quina na diagonal. */
function tileStepFree(
  fromX: number, fromY: number, toX: number, toY: number, areaId: AreaId,
  extra?: (x: number, y: number) => boolean,
): boolean {
  if (extra && extra(toX, toY)) return false;
  for (const t of [0.25, 0.5, 0.75, 1]) {
    if (worldCollides(fromX + (toX - fromX) * t, fromY + (toY - fromY) * t, areaId)) return false;
  }
  return true;
}
/* centro de bloco livre mais perto do ponto (spawn, portal, save
   antigo e clique dentro de obstáculo caem num bloco válido) */
function nearestTilePoint(
  x: number, y: number, areaId: AreaId,
  extra?: (x: number, y: number) => boolean,
): { x: number; y: number } {
  const base = tileOf(x, y, areaId);
  const size = tileSizeForArea(areaId);
  for (let radius = 0; radius <= 16; radius++) {
    const candidates: { x: number; y: number; d: number }[] = [];
    for (let dj = -radius; dj <= radius; dj++) {
      for (let di = -radius; di <= radius; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== radius) continue;
        const cx = base.x + di * size;
        const cy = base.y + dj * size;
        candidates.push({ x: cx, y: cy, d: Math.hypot(cx - x, cy - y) });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    for (const c of candidates) {
      if (tileCenterFree(c.x, c.y, areaId, extra)) return { x: c.x, y: c.y };
    }
  }
  const safe = AREA_SAFE_SPAWN[areaId];
  return tileOf(safe.x, safe.y, areaId);
}
/* caminho do clique na grade: BFS bloco a bloco nas 4 direções,
   desviando de parede/água/cerca e de bloco com monstro; destino
   dentro de obstáculo vira o bloco livre mais perto dele */
function findTilePath(
  fromX: number, fromY: number, toX: number, toY: number, areaId: AreaId,
  extra?: (x: number, y: number) => boolean,
): { x: number; y: number }[] | null {
  const start = nearestTilePoint(fromX, fromY, areaId);
  const size = tileSizeForArea(areaId);
  const goal = tileCenterFree(toX, toY, areaId, extra)
    ? tileOf(toX, toY, areaId)
    : nearestTilePoint(toX, toY, areaId, extra);
  if (start.x === goal.x && start.y === goal.y) return [];
  const key = (x: number, y: number) => `${x},${y}`;
  const prev = new Map<string, string | null>([[key(start.x, start.y), null]]);
  const queue = [start];
  let head = 0;
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < queue.length) {
    const cur = queue[head++];
    if (!cur) break;
    if (cur.x === goal.x && cur.y === goal.y) break;
    const ordered = [...dirs].sort((a, b) =>
      Math.hypot(cur.x + a[0] * size - goal.x, cur.y + a[1] * size - goal.y)
      - Math.hypot(cur.x + b[0] * size - goal.x, cur.y + b[1] * size - goal.y));
    for (const [di, dj] of ordered) {
      const nx = cur.x + di * size;
      const ny = cur.y + dj * size;
      if (prev.has(key(nx, ny))) continue;
      if (!tileStepFree(cur.x, cur.y, nx, ny, areaId, extra)) continue;
      prev.set(key(nx, ny), key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(goal.x, goal.y))) return null;
  const points: { x: number; y: number }[] = [];
  let curKey: string | null = key(goal.x, goal.y);
  while (curKey && curKey !== key(start.x, start.y)) {
    const [px = 0, py = 0] = curKey.split(",").map(Number);
    points.push({ x: px, y: py });
    curKey = prev.get(curKey) ?? null;
  }
  points.reverse();
  return points;
}
/* passo continua válido se quem anda ainda está na linha dele
   (teleporte/spawn no meio cancela em vez de deslizar torto) */
function gridStepValid(
  ent: { x: number; y: number }, step: GridStep, areaId?: AreaId,
): boolean {
  const horizontal = step.dir === "left" || step.dir === "right";
  const offLine = horizontal ? Math.abs(ent.y - step.toY) : Math.abs(ent.x - step.toX);
  return offLine < 0.01
    && Math.hypot(step.toX - ent.x, step.toY - ent.y) <= tileSizeForArea(areaId) + 0.01;
}
/* avança um passo de bloco já começado; devolve o tempo que sobrou
   depois de chegar no centro (para encadear o próximo bloco sem
   pausa entre um bloco e outro) */
function advanceGridStep(
  ent: { x: number; y: number }, step: GridStep, dt: number,
): number {
  const dx = step.toX - ent.x;
  const dy = step.toY - ent.y;
  const dist = Math.hypot(dx, dy);
  const move = step.speed * dt;
  if (dist <= move) {
    ent.x = step.toX;
    ent.y = step.toY;
    return step.speed > 0 ? dt - dist / step.speed : 0;
  }
  ent.x += (dx / dist) * move;
  ent.y += (dy / dist) * move;
  return 0;
}

/* ---------------- tipos e estado ---------------- */

type EquipSlot = "arma" | "elmo" | "armadura" | "escudo" | "botas" | "colar" | "anel";
/* Raridades dos drops de armas e armaduras. O sprite/ícone é
   sempre o do item que já existe no jogo; a raridade muda o
   nome, a cor da moldura/etiqueta, o ataque/defesa e o valor.
   Itens de loja e iniciais são a versão Comum; versões Incomum
   até Mítica só vêm de drop de monstro. Itens especiais de
   quest/drop exclusivo têm raridade fixa (clava Incomum, anel
   roxo Raro, Explorador Épico/Lendário e Espada de Gelo
   Mítica) e não ganham variante mais forte. */
type Rarity = "comum" | "incomum" | "rara" | "epica" | "lendaria" | "mitica";
interface RarityDef {
  id: Rarity;
  label: string;
  /** cor viva para moldura, etiqueta e texto sobre fundo escuro */
  color: string;
  /** cor legível para texto sobre fundo claro */
  text: string;
  statMultiplier: number;
  statBonus: number;
  priceMultiplier: number;
}
const RARITIES: RarityDef[] = [
  { id: "comum", label: "Comum", color: "#cbd5e1", text: "#526173", statMultiplier: 1, statBonus: 0, priceMultiplier: 1 },
  { id: "incomum", label: "Incomum", color: "#4ade80", text: "#15803d", statMultiplier: 1.25, statBonus: 1, priceMultiplier: 1.8 },
  { id: "rara", label: "Rara", color: "#38bdf8", text: "#0369a1", statMultiplier: 1.6, statBonus: 2, priceMultiplier: 3.2 },
  { id: "epica", label: "Épica", color: "#c084fc", text: "#7e22ce", statMultiplier: 2.1, statBonus: 3, priceMultiplier: 6 },
  { id: "lendaria", label: "Lendária", color: "#fbbf24", text: "#b45309", statMultiplier: 2.8, statBonus: 5, priceMultiplier: 11 },
  { id: "mitica", label: "Mítica", color: "#fb7185", text: "#be123c", statMultiplier: 3.6, statBonus: 8, priceMultiplier: 20 },
];
const RARITY_BY_ID: Record<Rarity, RarityDef> = Object.fromEntries(
  RARITIES.map((rarity) => [rarity.id, rarity]),
) as Record<Rarity, RarityDef>;
const rarityOf = (def: { rarity: Rarity } | null | undefined): RarityDef =>
  RARITY_BY_ID[def?.rarity ?? "comum"];
interface EquipDef {
  id: string; name: string; slot: EquipSlot; icon: string;
  atk: number; def: number; price: number; desc: string;
  rarity: Rarity;
  /** id do item existente que deu origem a esta versão */
  baseId: string;
}
const SLOT_LABEL: Record<EquipSlot, string> = {
  arma: "Arma", elmo: "Elmo", armadura: "Armadura", escudo: "Escudo", botas: "Botas", colar: "Colar", anel: "Anel",
};
/* Regra de Cauã para a Espada de Gelo nova: ela NÃO entra de graça
   no inventário de ninguém ao entrar/criar personagem, NÃO é vendida
   na loja da Lina e NÃO dropa do Golem de Cristal (nem de outro mob).
   O único jeito de conseguir é drop dos Golems de Pedra da Masmorra
   do Mamaco, seção 3: 25% de chance por jogador, rolada individual
   para quem matou (no grupo, cada um rola a sua); se o jogador já
   tiver a espada, o drop vira ouro no lugar. Quem já tinha a espada
   antiga de verdade no save mantém a mesma, agora com a imagem nova
   e dano básico 100 (mesmo id "espada-gelo", sem duplicar). */
const ESPADA_GELO_ID = "espada-gelo";
const ESPADA_GELO_DROP_CHANCE = 0.25;
const ESPADA_GELO_OURO_NO_LUGAR = 150;
/* Drops exclusivos dos slimes de fora do cercado do Vilarejo
   da Paz: clava Incomum (arma, dano básico 10) e anel roxo
   Raro (+2 de defesa), além das poções vermelha (vida) e azul
   (mana). No sistema de raridades eles entram na chance baixa
   de equipamento de monstro comum: 8% no total, metade para
   cada item que o jogador ainda não tem. As poções rolam
   separadas, 10% cada. Só dropam desses slimes, não são
   vendidos na loja da Lina e não entram de graça no
   inventário de ninguém. */
const CLAVA_ID = "clava";
const ANEL_ROXO_ID = "anel-roxo";
const SLIME_PAZ_EQUIP_DROP_CHANCE = 0.08;
const SLIME_PAZ_POTION_DROP_CHANCE = 0.1;
const EQUIPMENT: Omit<EquipDef, "baseId">[] = [
  { id: "espada-amanhecer", name: "Espada do Amanhecer", slot: "arma", icon: "espada", atk: 2, def: 0, price: 0, rarity: "comum", desc: "A espada entregue a todo guerreiro do vale." },
  { id: "cajado-cristal", name: "Cajado de Cristal", slot: "arma", icon: "cajado", atk: 2, def: 0, price: 0, rarity: "comum", desc: "Cajado com um cristal que concentra a magia." },
  { id: "arco-floresta", name: "Arco da Floresta", slot: "arma", icon: "arco", atk: 2, def: 0, price: 0, rarity: "comum", desc: "Arco leve feito com madeira da Floresta Verde." },
  { id: "cajado-sagrado", name: "Cajado Sagrado", slot: "arma", icon: "cajado", atk: 2, def: 0, price: 0, rarity: "comum", desc: "Cajado abençoado que canaliza a luz sagrada." },
  { id: "espada-ferro", name: "Espada de Ferro", slot: "arma", icon: "espada", atk: 5, def: 0, price: 80, rarity: "comum", desc: "Lâmina de ferro bem afiada, forjada pelo Tom." },
  { id: "arco-longo", name: "Arco Longo", slot: "arma", icon: "arco", atk: 6, def: 0, price: 120, rarity: "comum", desc: "Arco comprido de tiro forte e preciso." },
  { id: "cajado-arcano", name: "Cajado Arcano", slot: "arma", icon: "cajado", atk: 7, def: 0, price: 160, rarity: "comum", desc: "Cajado antigo que pulsa com energia arcana." },
  { id: "espada-gelo", name: "Espada de Gelo", slot: "arma", icon: "espada-gelo", atk: 100, def: 1, price: 220, rarity: "mitica", desc: "Lâmina de gelo eterno. Dano básico: 100. Congela o ar ao redor e corta como o inverno. Drop dos Golems de Pedra da Masmorra do Mamaco, seção 3." },
  { id: "clava", name: "Clava", slot: "arma", icon: "clava", atk: 10, def: 0, price: 60, rarity: "incomum", desc: "Clava de madeira com pontas de pedra. Dano básico: 10. Drop dos slimes de fora do cercado do Vilarejo da Paz." },
  { id: "elmo-couro", name: "Elmo de Couro", slot: "elmo", icon: "elmo", atk: 0, def: 1, price: 0, rarity: "comum", desc: "Proteção simples para a cabeça." },
  { id: "elmo-ferro", name: "Elmo de Ferro", slot: "elmo", icon: "elmo", atk: 0, def: 3, price: 70, rarity: "comum", desc: "Elmo de ferro com crista vermelha." },
  { id: "elmo-cristal", name: "Elmo de Cristal", slot: "elmo", icon: "elmo", atk: 0, def: 5, price: 180, rarity: "comum", desc: "Elmo reforçado com cristais da caverna." },
  { id: "armadura-leve", name: "Armadura Leve", slot: "armadura", icon: "armadura", atk: 0, def: 2, price: 0, rarity: "comum", desc: "Armadura leve de couro e placas finas." },
  { id: "armadura-malha", name: "Cota de Malha", slot: "armadura", icon: "armadura", atk: 0, def: 4, price: 110, rarity: "comum", desc: "Anéis de ferro entrelaçados que seguram golpes." },
  { id: "armadura-cristal", name: "Armadura de Cristal", slot: "armadura", icon: "armadura", atk: 0, def: 7, price: 260, rarity: "comum", desc: "Placas de cristal roxo, leves e duríssimas." },
  { id: "escudo-carvalho", name: "Escudo de Carvalho", slot: "escudo", icon: "escudo", atk: 0, def: 2, price: 0, rarity: "comum", desc: "Escudo de madeira de carvalho com brasão dourado." },
  { id: "escudo-ferro", name: "Escudo de Ferro", slot: "escudo", icon: "escudo", atk: 0, def: 4, price: 90, rarity: "comum", desc: "Escudo pesado que aguenta pancada de goblin." },
  { id: "escudo-gelo", name: "Escudo de Gelo", slot: "escudo", icon: "escudo", atk: 1, def: 6, price: 200, rarity: "comum", desc: "Escudo de gelo eterno, frio ao toque." },
  { id: "botas-viagem", name: "Botas de Viagem", slot: "botas", icon: "botas", atk: 0, def: 1, price: 0, rarity: "comum", desc: "Botas confortáveis para andar pelo vale." },
  { id: "botas-reforcadas", name: "Botas Reforçadas", slot: "botas", icon: "botas", atk: 0, def: 2, price: 60, rarity: "comum", desc: "Botas com biqueira de ferro." },
  { id: "botas-vento", name: "Botas do Vento", slot: "botas", icon: "botas", atk: 1, def: 3, price: 140, rarity: "comum", desc: "Botas leves que parecem empurrar você para frente." },
  { id: "amuleto-madeira", name: "Colar de Madeira", slot: "colar", icon: "amuleto", atk: 1, def: 0, price: 0, rarity: "comum", desc: "Colar talhado à mão, traz sorte em batalha." },
  { id: "anel-forca", name: "Anel da Força", slot: "anel", icon: "anel", atk: 3, def: 0, price: 130, rarity: "comum", desc: "Anel com gema azul que aumenta sua força." },
  { id: "anel-gelo", name: "Anel de Gelo", slot: "anel", icon: "anel", atk: 4, def: 2, price: 240, rarity: "comum", desc: "Anel gelado que fortalece o golpe e a defesa." },
  { id: "anel-roxo", name: "Anel Roxo", slot: "anel", icon: "anel-roxo", atk: 0, def: 2, price: 50, rarity: "rara", desc: "Anel com gema roxa. Defesa: 2. Drop dos slimes de fora do cercado do Vilarejo da Paz." },
  { id: "escudo-explorador", name: "Escudo do Explorador", slot: "escudo", icon: "escudo-explorador", atk: 0, def: 5, price: 0, rarity: "epica", desc: "Escudo redondo de madeira reforçada, do baú no fim da Trilha do Oeste." },
  { id: "colar-explorador", name: "Colar do Explorador", slot: "colar", icon: "colar-explorador", atk: 3, def: 1, price: 0, rarity: "epica", desc: "Colar com gema vermelha que o Ravi entrega a quem limpa a trilha." },
  { id: "elmo-explorador", name: "Elmo do Explorador", slot: "elmo", icon: "elmo-explorador", atk: 1, def: 4, price: 0, rarity: "lendaria", desc: "Elmo de couro e ferro da Mira, para quem defende a Aldeia do Rio." },
  { id: "armadura-explorador", name: "Armadura do Explorador", slot: "armadura", icon: "armadura-explorador", atk: 1, def: 6, price: 0, rarity: "lendaria", desc: "Armadura reforçada do Sábio Lino, para quem vence os Campos Dourados." },
];
/* Bases que podem dropar em qualquer raridade. São só armas e
   armaduras que já existem (loja da Lina + colar inicial); o
   ícone/sprite continua exatamente o mesmo em todas as
   raridades. Espada de Gelo, clava, anel roxo e itens do
   Explorador ficam fora: são exclusivos e têm raridade fixa. */
const RARITY_DROP_BASE_IDS = new Set([
  "espada-ferro", "arco-longo", "cajado-arcano",
  "elmo-ferro", "elmo-cristal", "armadura-malha", "armadura-cristal",
  "escudo-ferro", "escudo-gelo", "botas-reforcadas", "botas-vento",
  "amuleto-madeira", "anel-forca", "anel-gelo",
]);
const raritySuffix = (baseId: string, rarity: Rarity): string => {
  if (rarity === "comum") return "";
  const femininePlural = baseId.startsWith("botas-");
  const feminine = baseId.startsWith("espada-") || baseId.startsWith("armadura-");
  const suffix: Record<Exclude<Rarity, "comum">, [string, string, string]> = {
    incomum: ["Incomum", "Incomum", "Incomuns"],
    rara: ["Raro", "Rara", "Raras"],
    epica: ["Épico", "Épica", "Épicas"],
    lendaria: ["Lendário", "Lendária", "Lendárias"],
    mitica: ["Mítico", "Mítica", "Míticas"],
  };
  const forms = suffix[rarity];
  return ` ${femininePlural ? forms[2] : feminine ? forms[1] : forms[0]}`;
};
const scaledRarityStat = (value: number, rarity: RarityDef): number =>
  value <= 0 ? 0 : Math.round(value * rarity.statMultiplier) + rarity.statBonus;
const equipVariantId = (baseId: string, rarity: Rarity): string =>
  rarity === "comum" ? baseId : `${baseId}@${rarity}`;
/** Resolve um equipamento salvo. Id sem "@" é o item existente
    na raridade fixa dele; "base@raridade" é a versão dropada
    daquele mesmo item, com nome/cor/status/valor da raridade.
    Variante de item exclusivo ou raridade inventada não vale. */
const equipById = (id: string | null | undefined): EquipDef | null => {
  if (!id) return null;
  const [baseId, rarityId, extra] = id.split("@");
  const base = EQUIPMENT.find((e) => e.id === baseId);
  if (!base || extra !== undefined) return null;
  if (rarityId === undefined) return { ...base, baseId: base.id };
  if (!RARITY_DROP_BASE_IDS.has(base.id)) return null;
  const rarity = RARITIES.find((r) => r.id === rarityId);
  if (!rarity || rarity.id === "comum") return null;
  const basePrice = base.price > 0 ? base.price : 50;
  return {
    ...base,
    id,
    baseId: base.id,
    name: `${base.name}${raritySuffix(base.id, rarity.id)}`,
    rarity: rarity.id,
    atk: scaledRarityStat(base.atk, rarity),
    def: scaledRarityStat(base.def, rarity),
    price: Math.round(basePrice * rarity.priceMultiplier),
    desc: `${base.desc} Versão ${rarity.label.toLowerCase()} dropada de monstro: mesmo visual, números mais fortes.`,
  };
};
/* Tabelas de drop de equipamento, em %. A primeira chance é
   cair arma ou armadura; caindo, a raridade rola pelos pesos
   da linha (somam 100%). Monstro comum é baixo de propósito:
   8% de cair algo e, dentro disso, só 0,5% de ser Mítico
   (0,04% por monstro comum morto). Masmorra sobe a chance e
   empurra a raridade para cima; chefe de masmorra/calabouço
   cai quase sempre e com muito mais Épica/Lendária/Mítica. */
type DropTier = "comum" | "forte" | "elite" | "masmorra" | "chefe" | "guardiao";
interface DropTable {
  label: string;
  chance: number;
  weights: Record<Rarity, number>;
}
const DROP_TABLES: Record<DropTier, DropTable> = {
  comum: {
    label: "Monstro comum", chance: 0.08,
    weights: { comum: 58, incomum: 26, rara: 10, epica: 4, lendaria: 1.5, mitica: 0.5 },
  },
  forte: {
    label: "Monstro forte", chance: 0.14,
    weights: { comum: 42, incomum: 30, rara: 17, epica: 7, lendaria: 3, mitica: 1 },
  },
  elite: {
    label: "Elite (Golem do Mamaco)", chance: 0.45,
    weights: { comum: 18, incomum: 27, rara: 27, epica: 17, lendaria: 8, mitica: 3 },
  },
  masmorra: {
    label: "Monstro da masmorra", chance: 0.2,
    weights: { comum: 30, incomum: 30, rara: 22, epica: 11, lendaria: 5, mitica: 2 },
  },
  chefe: {
    label: "Chefe de masmorra", chance: 0.8,
    weights: { comum: 8, incomum: 20, rara: 30, epica: 24, lendaria: 12, mitica: 6 },
  },
  guardiao: {
    label: "Guardião do Calabouço", chance: 1,
    weights: { comum: 0, incomum: 8, rara: 24, epica: 32, lendaria: 22, mitica: 14 },
  },
};
const GUARDIAN_SECOND_DROP_CHANCE = 0.35;
const formatDropPercent = (value: number): string =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
/** Em que tabela cada monstro entra. Guardião do Calabouço é o
    topo; Golem de Cristal (chefão) e Golem de Pedra (seção 3)
    são chefes de masmorra; os outros mobs das três seções usam
    a tabela da masmorra; Mamaco/Caverna são fortes; o resto é
    monstro comum. */
function dropTierOf(type: MonsterType, area: AreaId): DropTier {
  if (type === "guardiao") return "guardiao";
  if (type === "golem" || type === "golem-pedra") return "chefe";
  if (type === "golem-mamaco") return "elite";
  if (area === "masmorra" || area === "masmorra2" || area === "masmorra3") return "masmorra";
  if (area === "mamaco" || area === "caverna" || type === "esqueleto" || type === "assassino" || type === "orc" || type.startsWith("vampiro-")) return "forte";
  return "comum";
}
function rollDropRarity(tier: DropTier): Rarity {
  const weights = DROP_TABLES[tier].weights;
  let roll = Math.random() * 100;
  for (const rarity of RARITIES) {
    roll -= weights[rarity.id];
    if (roll < 0) return rarity.id;
  }
  return "comum";
}
/* Bases por força do monstro: comum dropa o equipamento mais
   simples, masmorra mistura o forte e chefe puxa as bases mais
   fortes que já existem. A raridade rolada entra por cima. */
const DROP_WEAPON_BASES: Record<DropTier, string[]> = {
  comum: ["espada-ferro", "arco-longo"],
  forte: ["espada-ferro", "arco-longo", "cajado-arcano"],
  elite: ["arco-longo", "cajado-arcano"],
  masmorra: ["espada-ferro", "arco-longo", "cajado-arcano"],
  chefe: ["arco-longo", "cajado-arcano", "espada-ferro"],
  guardiao: ["cajado-arcano", "arco-longo", "espada-ferro"],
};
const DROP_ARMOR_BASES: Record<DropTier, Record<Exclude<EquipSlot, "arma">, string[]>> = {
  comum: {
    elmo: ["elmo-ferro"], armadura: ["armadura-malha"], escudo: ["escudo-ferro"],
    botas: ["botas-reforcadas"], colar: ["amuleto-madeira"], anel: ["anel-forca"],
  },
  forte: {
    elmo: ["elmo-ferro", "elmo-cristal"], armadura: ["armadura-malha", "armadura-cristal"],
    escudo: ["escudo-ferro", "escudo-gelo"], botas: ["botas-reforcadas", "botas-vento"],
    colar: ["amuleto-madeira"], anel: ["anel-forca", "anel-gelo"],
  },
  elite: {
    elmo: ["elmo-cristal"], armadura: ["armadura-cristal"], escudo: ["escudo-gelo"],
    botas: ["botas-vento"], colar: ["amuleto-madeira"], anel: ["anel-gelo"],
  },
  masmorra: {
    elmo: ["elmo-ferro", "elmo-cristal"], armadura: ["armadura-malha", "armadura-cristal"],
    escudo: ["escudo-ferro", "escudo-gelo"], botas: ["botas-reforcadas", "botas-vento"],
    colar: ["amuleto-madeira"], anel: ["anel-forca", "anel-gelo"],
  },
  chefe: {
    elmo: ["elmo-cristal"], armadura: ["armadura-cristal"], escudo: ["escudo-gelo"],
    botas: ["botas-vento"], colar: ["amuleto-madeira"], anel: ["anel-gelo"],
  },
  guardiao: {
    elmo: ["elmo-cristal"], armadura: ["armadura-cristal"], escudo: ["escudo-gelo"],
    botas: ["botas-vento"], colar: ["amuleto-madeira"], anel: ["anel-gelo"],
  },
};
const pickDropBase = (ids: string[]): string =>
  ids[Math.floor(Math.random() * ids.length)] ?? ids[0] ?? "espada-ferro";
/** Rola um drop de arma/armadura da tabela. 45% arma, 55%
    armadura (slot sorteado entre elmo, armadura, escudo,
    botas, colar e anel). `force` pula a chance de cair e rola
    só raridade/base, para o drop garantido do Guardião. */
function rollEquipmentDrop(tier: DropTier, force = false): EquipDef | null {
  if (!force && Math.random() >= DROP_TABLES[tier].chance) return null;
  const rarity = rollDropRarity(tier);
  let baseId: string;
  if (Math.random() < 0.45) {
    baseId = pickDropBase(DROP_WEAPON_BASES[tier]);
  } else {
    const slots = Object.keys(DROP_ARMOR_BASES[tier]) as Exclude<EquipSlot, "arma">[];
    const slot = slots[Math.floor(Math.random() * slots.length)] ?? "armadura";
    baseId = pickDropBase(DROP_ARMOR_BASES[tier][slot]);
  }
  return equipById(equipVariantId(baseId, rarity));
}
const STARTER_WEAPON: Record<Vocation, string> = {
  guerreiro: "espada-amanhecer", mago: "cajado-cristal", arqueiro: "arco-floresta", sacerdote: "cajado-sagrado",
};
function defaultEquipped(vocation: Vocation): Record<EquipSlot, string | null> {
  return {
    arma: STARTER_WEAPON[vocation], elmo: "elmo-couro", armadura: "armadura-leve",
    escudo: "escudo-carvalho", botas: "botas-viagem", colar: "amuleto-madeira", anel: null,
  };
}
function equipBonuses(hero: Hero | null | undefined): { atk: number; def: number } {
  if (!hero?.equipped) return { atk: 0, def: 0 };
  let atk = 0; let def = 0;
  for (const id of Object.values(hero.equipped)) {
    const d = equipById(id);
    if (d) { atk += d.atk; def += d.def; }
  }
  return { atk, def };
}
/* Regra de Cauã: equipamento aparece só com ícone e nome, sem
   rótulo de ataque/defesa (nada de "Escudo +2" ou "Arma +100").
   O "+N" fica reservado para o futuro sistema de upgrade de
   equipamentos (ex.: "Espada +2" quando ela upar para o level 2),
   que ainda não existe. Os números atk/def continuam contando
   normalmente nos totais de Ataque/Defesa e na batalha, e o
   detalhe do item pode trazer o dano básico escrito na descrição
   (ex.: Espada de Gelo, dano básico 100). */

/* Atributos distribuíveis (tela do print de Cauã, em Herói >
   Atributos): todo jogador começa com HP, Mana, Ataque e Defesa
   em 0 e nenhum ponto no nível 1. Cada nível acima do 1 vale 3
   pontos para distribuir como o jogador quiser — personagem que
   já existia recebe de uma vez os pontos dos níveis já alcançados,
   todos sem distribuir. O atributo é bônus por cima da base da
   vocação, do nível e dos equipamentos: HP +10 de HP máximo,
   Mana +5 de MP máximo, Ataque +2 e Defesa +2 por ponto. Os
   pontos restantes são derivados (3 por nível acima do 1 menos
   os já distribuídos), então subir de nível libera +3 na hora e
   o Resetar só zera os atributos para redistribuir de graça. */
type AttributeKey = "hp" | "mana" | "atk" | "def";
interface HeroAttributes { hp: number; mana: number; atk: number; def: number }
const ATTRIBUTE_POINTS_PER_LEVEL = 3;
const ATTRIBUTE_BONUS: Record<AttributeKey, number> = { hp: 10, mana: 5, atk: 2, def: 2 };
const emptyAttributes = (): HeroAttributes => ({ hp: 0, mana: 0, atk: 0, def: 0 });
function heroAttributesOf(hero: Hero | null | undefined): HeroAttributes {
  const a = hero?.attributes;
  return {
    hp: clampCount(a?.hp), mana: clampCount(a?.mana),
    atk: clampCount(a?.atk), def: clampCount(a?.def),
  };
}
const attributePointsTotal = (level: number) =>
  Math.max(0, level - 1) * ATTRIBUTE_POINTS_PER_LEVEL;
const attributePointsSpent = (attrs: HeroAttributes) =>
  attrs.hp + attrs.mana + attrs.atk + attrs.def;
const attributePointsRemaining = (hero: Hero) =>
  Math.max(0, attributePointsTotal(hero.level) - attributePointsSpent(heroAttributesOf(hero)));
const attributeAttackBonus = (hero: Hero | null | undefined) =>
  heroAttributesOf(hero).atk * ATTRIBUTE_BONUS.atk;
const attributeDefenseBonus = (hero: Hero | null | undefined) =>
  heroAttributesOf(hero).def * ATTRIBUTE_BONUS.def;
/** Defesa fixa: equipamentos + atributo Defesa. O Escudo
    Reforçado da árvore virou buff por tempo (2026-12-17) e só
    soma enquanto ativo, lá no dano recebido (monsterHitHero) —
    não entra neste total fixo nem no save. */
const defenseTotalOf = (hero: Hero | null | undefined) =>
  equipBonuses(hero).def + attributeDefenseBonus(hero);

/* Treinamento de combate (teste, sistema do primo): bater treina.
   Golpe básico que acerta +1 XP de treino, habilidade que acerta
   +2 XP, separados um do outro. A cada 25 XP o grau sobe 1, até
   o grau 10, e cada grau dá +1% de dano daquele tipo de golpe
   (máximo +10%). Save antigo sem o campo entra grau 0 nos dois,
   sem perder nada. */
interface CombatTraining { basicXp: number; skillXp: number }
const TRAINING_XP_PER_GRADE = 25;
const TRAINING_MAX_GRADE = 10;
const TRAINING_MAX_XP = TRAINING_XP_PER_GRADE * TRAINING_MAX_GRADE;
const emptyCombatTraining = (): CombatTraining => ({ basicXp: 0, skillXp: 0 });
function combatTrainingOf(hero: Hero | null | undefined): CombatTraining {
  const t = hero?.combatTraining;
  return {
    basicXp: Math.min(TRAINING_MAX_XP, clampCount(t?.basicXp)),
    skillXp: Math.min(TRAINING_MAX_XP, clampCount(t?.skillXp)),
  };
}
const trainingGradeOf = (xp: number) =>
  Math.min(TRAINING_MAX_GRADE, Math.floor(clampCount(xp) / TRAINING_XP_PER_GRADE));
/** Multiplicador de dano do treino: grau 0 = 1, grau 10 = 1,10. */
const trainingMultiplierOf = (xp: number) => 1 + trainingGradeOf(xp) / 100;

/* Árvore de Habilidades do Guerreiro (teste, especificação
   aprovada): 12 habilidades em 3 ramos, 1 ponto por nível acima
   do 1 (retroativo), custo 1, máximo 5, pré-requisito em cadeia.
   O save guarda só os níveis comprados; todo bônus abaixo é
   recalculado deles — maxHp salvo continua sendo o base (vocação
   + nível + atributo HP) e o HP máximo de verdade é
   effectiveMaxHpOf. Só Guerreiro; outras vocações intactas. */
function warriorSkillsOf(hero: Hero | null | undefined): WarriorSkillLevels {
  if (!hero) return emptyWarriorSkills();
  return sanitizeWarriorSkills(hero.warriorSkills, hero.level, hero.vocation === "guerreiro");
}
/** Escolha salva de qual buff de Ataque/Defesa fica no botão do
    mapa (só um de cada ramo). */
function warriorEquippedOf(hero: Hero | null | undefined): WarriorEquipped {
  if (!hero) return {};
  return sanitizeWarriorEquipped(hero.warriorEquipped, hero.vocation === "guerreiro");
}
function warriorTreeBonusesOf(hero: Hero) {
  return warriorBonuses(warriorSkillsOf(hero));
}
/** HP máximo de verdade: base salvo + Vitalidade/Força Física. */
const effectiveMaxHpOf = (hero: Hero) => hero.maxHp + warriorTreeBonusesOf(hero).maxHp;
/** Ícones pixel art das 12 habilidades, recortados como estão
    da imagem de referência oficial da árvore (2026-12-17). */
const WARRIOR_SKILL_ICON_URLS: Record<WarriorSkillId, string> = {
  "golpe-poderoso": arvoreIconeGolpeUrl,
  "corte-giratorio": arvoreIconeCorteUrl,
  "furia": arvoreIconeFuriaUrl,
  "ataque-mortal": arvoreIconeMortalUrl,
  "escudo-reforcado": arvoreIconeEscudoUrl,
  "bloqueio": arvoreIconeBloqueioUrl,
  "resistencia": arvoreIconeResistenciaUrl,
  "defesa-implacavel": arvoreIconeImplacavelUrl,
  "vitalidade": arvoreIconeVitalidadeUrl,
  "regeneracao": arvoreIconeRegeneracaoUrl,
  "forca-fisica": arvoreIconeForcaUrl,
  "ultimo-suspiro": arvoreIconeSuspiroUrl,
};
function WarriorSkillIcon({ id, size = 34 }: { id: WarriorSkillId; size?: number }) {
  /* habilidade dentro da moldura de Cauã: a moldura inteira por
     baixo e o ícone só no miolo escuro dela (ver theme.css) */
  return (
    <span className="warrior-frame" aria-hidden="true"
      style={{ width: size, height: size }}>
      <img className="warrior-frame-img" src={molduraHabilidadeUrl} alt="" />
      <img className="warrior-frame-skill" src={WARRIOR_SKILL_ICON_URLS[id]} alt="" />
    </span>
  );
}

/** Ataque de verdade: vocação + nível + equipamentos + atributo
    Ataque + Força Física da árvore. */
const attackTotalOf = (hero: Hero) =>
  VOCATIONS[hero.vocation].atk + (hero.level - 1) * 2
  + equipBonuses(hero).atk + attributeAttackBonus(hero)
  + warriorTreeBonusesOf(hero).atk;

/* Traje do Criador: exclusivo de Cauã, criador do jogo. Quem não
   desbloqueou não vê sinal nenhum dele nos menus: nem traje, nome,
   prévia, cadeado ou campo de código. O desbloqueio é escondido:
   5 toques seguidos no nome do herói, no topo do menu Herói, abrem
   um prompt discreto só com "Código:". O código em si NUNCA fica
   no jogo: só o SHA-256 dele, comparado
   com o hash do que foi digitado (maiúsculas/espaços normalizados).
   Na versão de teste o save atual de Cauã já entra desbloqueado e
   vestido (migração única em normalizeSave); ao publicar no link
   dos primos, essa migração automática NÃO pode ir junto, senão
   todo save antigo de lá desbloqueia sozinho. */
const CRIADOR_CODE_HASH = "cfc9767825004c9cfc7d72440e747a907eb28b4984724579ce9b81f79fe29fad";

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Confere o código do criador digitado contra o hash guardado,
    normalizando maiúsculas e espaços. */
async function isCreatorCode(typed: string): Promise<boolean> {
  const variants = new Set([
    typed.trim(),
    typed.trim().toUpperCase(),
    typed.trim().toUpperCase().replace(/\s+/g, " "),
    typed.trim().toUpperCase().replace(/\s+/g, ""),
  ]);
  for (const variant of variants) {
    if (variant && (await sha256Hex(variant)) === CRIADOR_CODE_HASH) return true;
  }
  return false;
}

/* Casamento (teste): cônjuge só pode ser outro jogador online
   — NPC não tem opção de casar (pedido de Cauã). Casando, SÓ o
   gold dos dois vira um saldo único sincronizado (somando ao
   casar, sem duplicar nem perder); inventário, bags e
   equipamentos continuam separados, de cada um, por enquanto.
   No divórcio só o gold divide meio a meio. Save antigo sem o
   campo = solteiro; save casado com NPC entra solteiro, sem
   perder gold nem item (o NPC não tinha gold guardado). */
interface SpouseInfo {
  kind: "player";
  name: string;
  marriageId?: string;
  partnerId?: string;
  since: number;
}

interface Hero extends Appearance {
  name: string; level: number; xp: number;
  /** id único deste personagem (separa os personagens do mesmo
      slot no casamento online); save antigo ganha um ao carregar */
  heroId?: string;
  spouse?: SpouseInfo | null;
  /** NPCs amigos deste personagem (menu ao tocar no NPC >
      Adicionar amigo): ids de NPCS, guardados no save dele.
      Amigo jogador online fica no servidor (friendships). */
  npcFriends?: string[];
  /** true depois que o traje foi definido (migração p/ ninja ou troca no Status) */
  outfitChosen?: boolean;
  /** true depois da migração p/ o Guerreiro Dourado (ou troca no Status) */
  goldenChosen?: boolean;
  /** true depois da migração p/ o Coelho Sombrio (ou troca no Status):
      a partir daí a escolha salva é respeitada */
  rabbitChosen?: boolean;
  /** true depois da migração p/ o Casaco Prateado (ou troca no Status):
      a partir daí a escolha salva é respeitada */
  prateadoChosen?: boolean;
  /** true depois da migração p/ o Traje do Criador na versão de
      teste (ou da criação de um herói novo): a partir daí o
      desbloqueio e a escolha salvos são respeitados */
  criadorChosen?: boolean;
  /** true quando o Traje do Criador foi desbloqueado neste
      personagem com o código do criador; sem isso o traje nem
      aparece na lista de trajes */
  criadorUnlocked?: boolean;
  /** true depois da migração para o Personagem Principal (o
      boneco de capa azul, principal agora na fase teste) ou da
      troca de traje no Status: a partir daí a escolha salva é
      respeitada e ninguém é vestido à força de novo */
  principalChosen?: boolean;
  /** true depois da migração para o Cavaleiro como
      personagem principal/padrão (ou da criação já com ele):
      save de antes entra vestido de Cavaleiro uma única vez;
      depois, ele, o traje opcional Guerreiro da Capa Azul
      escolhido no Status, ou o Traje do Criador de quem já
      desbloqueou. */
  cavaleiroChosen?: boolean;
  /** true depois da migração para o Jogador Principal novo
      (cabelo branco, roupa preta e espada, principal/padrão
      agora) ou da criação já com ele: save com traje
      retirado da lista do Status migra para ele uma única
      vez; depois, ele, o Cabeça de Abóbora, o Musculoso
      escolhidos no Status, ou o Traje do Criador de quem já
      desbloqueou. */
  principalLpcChosen?: boolean;
  /** campo antigo dos outros trajes, mantido só para ler save
      velho sem quebrar: os outros trajes seguem fora da
      lista do Status (só Cavaleiro, Capa Azul e, escondido,
      o do Criador). */
  outfitsUnlocked?: boolean;
  /** true quando está montado na Raposa de Fogo (menu Herói > Montaria) */
  mounted?: boolean;
  /** níveis de atributo distribuídos pelo jogador (HP/Mana/Ataque/
      Defesa), todos 0 no começo; maxHp/maxMp já incluem o bônus
      de HP/Mana, ataque/defesa somam o bônus nas contas */
  attributes?: HeroAttributes;
  /** treinamento de combate: XP de treino do golpe básico e da
      habilidade, separados; save antigo sem o campo = grau 0 */
  combatTraining?: CombatTraining;
  /** Árvore do Guerreiro: SÓ os níveis comprados de cada
      habilidade (0..5). Nenhum bônus é somado nos atributos
      salvos — HP/ataque/defesa da árvore são recalculados
      destes níveis a cada uso, sem duplicar ao carregar.
      Save antigo sem o campo = árvore zerada com os pontos
      retroativos do nível esperando. Outras vocações: vazio. */
  warriorSkills?: WarriorSkillLevels;
  /** buff equipado no botão do mapa: um de Ataque e um de
      Defesa, definidos pelo "Escolher" na tela da habilidade.
      Save antigo sem o campo = primeira comprada de cada ramo. */
  warriorEquipped?: WarriorEquipped;
  hp: number; maxHp: number; mp: number; maxMp: number;
  gold: number; potions: number;
  /** poções de mana (azuis, drop dos slimes do Vilarejo da Paz):
      pilha própria, separada das de vida, numa bag só */
  manaPotions?: number;
  equipped: Record<EquipSlot, string | null>;
  /** Duas bags separadas, sem interligação (pedido de Cauã): a
      bag de mão é a grade 3x3 do painel inferior (9 slots) e a
      mochila é a janela escura do botão da mochila (16 slots).
      Item existe em um lugar só: mão, mochila ou equipado — o
      que está numa bag nunca aparece duplicado na outra.
      handEquip/backpackEquip guardam os equipamentos de cada
      bag; potionBag/herbBag/crystalBag dizem em qual bag está
      a pilha inteira de poções/ervas/cristais (a quantidade
      toda mora num lugar só e se move junta). bagEquip continua
      como a união das duas listas, para save antigo e checagens
      de "já tem" não quebrarem. */
  bagEquip: string[];
  handEquip?: string[];
  backpackEquip?: string[];
  potionBag?: BagId;
  manaPotionBag?: BagId;
  herbBag?: BagId;
  crystalBag?: BagId;
  /** pilha de peles de lobo (quest do Pai na Floresta) */
  peltBag?: BagId;
}
type BagId = "mao" | "mochila";
type StackKind = "pocao" | "pocao-mana" | "erva" | "cristal" | "pele-lobo";
type Selection =
  | { kind: "item"; stack: StackKind; bag: BagId; name: string; icon: string; desc: string }
  | { kind: "equip-bag"; bag: BagId; index: number; equipId: string }
  | { kind: "equip-slot"; slot: EquipSlot };
interface Progress {
  quest: number; herbs: number; herbsQuest: number;
  crystals: number; crystalsQuest: number;
  kills: number; questKills: number; bossDefeated: boolean;
  /** missão inicial do vilarejo: 0 = ainda falar com a Dona Rosa
      (só personagem novo, que nasce lá), 1 = já foi recebido e
      segue para o Ancião. Save antigo entra como 1, sem forçar
      quem já joga a voltar ao vilarejo. */
  welcome?: number;
  /** primeira quest da Lume do Vilarejo da Paz, separada da
      cadeia do Ancião (não mexe nas etapas dela):
      0 = ainda não aceitou, 1 = ativa ("Mate 20 slimes" fora
      do cercado do vilarejo), 2 = concluída e recompensa
      entregue */
  mocaQuest?: number;
  /** slimes de fora do cercado mortos com a quest ativa (0..20) */
  mocaSlimes?: number;
  /** segunda quest da Lume, só depois de entregar a dos slimes:
      0 = ainda não aceitou (o ? pula nela), 1 = ativa (catar
      20 flores: 10 azuis e 10 amarelas, andando por cima delas
      no campo do Vilarejo da Paz), 2 = concluída e recompensa
      entregue. Ela é a Lume, guardiã do vilarejo. */
  mocaFlowerQuest?: number;
  /** flores azuis catadas com a segunda quest ativa (0..10) */
  mocaBlueFlowers?: number;
  /** flores amarelas catadas com a segunda quest ativa (0..10) */
  mocaYellowFlowers?: number;
  /** quest do Pai na Floresta (oeste do Vilarejo da Paz, sem
      portal — entra pela borda esquerda do mapa), separada
      das outras: 0 = ainda não aceitou (o ? pula nele),
      1 = ativa (pegar 20 peles de lobo), 2 = entregue */
  paiQuest?: number;
  /** peles de lobo de verdade na bag (item real, pilha
      própria): cada lobo da Floresta dropa 1; o contador da
      quest é este número até 20, e entregar tira 20 da pilha */
  paiPelts?: number;
  /** checkpoint do Cristal da Praça salvo por este personagem
      (tocar/clicar no cristal no meio da praça, depois de
      entregar a primeira quest): com ele, ao morrer renasce na
      praça perto do cristal; sem ele — e sempre no começo, antes
      de entregar a quest dos slimes — renasce no Vilarejo da Paz */
  checkpoint?: boolean;
  /** cadeia da trilha (teste): Ravi no Oeste -> Mira na
      Aldeia do Rio -> Sábio Lino nos Campos Dourados.
      0 = não aceitou, 1 = ativa, 2 = entregue, em cada um;
      contadores e baús abertos por personagem. Save antigo
      sem os campos entra tudo em 0/fechado, sem perder nada. */
  raviQuest?: number; raviSlimes?: number; raviWolves?: number; raviGoblins?: number;
  miraQuest?: number; miraGoblins?: number; miraSlimes?: number;
  linoQuest?: number; linoSkeletons?: number;
  oesteChest?: boolean; aldeiaChest?: boolean; camposChest?: boolean;
  tobeGift?: boolean;
}
const MOCA_SLIME_GOAL = 20;
const MOCA_QUEST_XP = 60;
const MOCA_QUEST_GOLD = 100;
/* segunda quest da Lume: catar 20 flores, 10 azuis e 10
   amarelas; a flor catada volta a nascer no campo depois */
const MOCA_FLOWER_GOAL = 10;
const MOCA_FLOWER_XP = 80;
const MOCA_FLOWER_GOLD = 120;
const FLOWER_RESPAWN_MS = 25000;
/* quest do Pai na Floresta: pegar 20 peles de lobo */
const RAVI_SLIME_GOAL = 6; const RAVI_WOLF_GOAL = 4; const RAVI_GOBLIN_GOAL = 3;
const RAVI_QUEST_XP = 160; const RAVI_QUEST_GOLD = 200;
const MIRA_GOBLIN_GOAL = 6; const MIRA_SLIME_GOAL = 6;
const MIRA_QUEST_XP = 220; const MIRA_QUEST_GOLD = 260;
const LINO_SKELETON_GOAL = 4;
const LINO_QUEST_XP = 320; const LINO_QUEST_GOLD = 400;
const PAI_PELT_GOAL = 20;
const PAI_QUEST_XP = 120;
const PAI_QUEST_GOLD = 150;
interface SaveData {
  v: 1; hero: Hero; progress: Progress; area: AreaId; x: number; y: number;
  /** última direção olhada (facing do Idle): ao voltar para o
      personagem ele continua virado para onde estava, sem
      resetar para a frente. Save antigo sem o campo entra
      olhando para baixo, como antes. */
  dir?: Dir;
  /** casamento online: último saldo de gold compartilhado já
      sincronizado com o servidor (versão + gold), para juntar
      pela diferença o que mudar offline ou ao mesmo tempo que
      o cônjuge, sem duplicar nem perder. Save antigo guardava
      o pool inteiro; dele só o gold é aproveitado */
  household?: { marriageId: string; version: number; gold: number } | null;
  companion?: { active: boolean; waiting: boolean; waitingArea?: AreaId; hp: number };
  chat?: ChatMessage[];
  /** exploração do minimapa deste personagem, por área (bits em
      base64): o que já abriu continua aberto ao sair e voltar */
  explored?: Partial<Record<AreaId, string>>;
}

/* Duas bags separadas, sem interligação: bag de mão com 9 slots
   (3x3 no painel inferior, todos visíveis sem rolar) e mochila
   com 16 slots (4x4 na janela escura do botão da mochila).
   Cada item distinto ocupa 1 slot da bag onde ele está (poções,
   ervas e cristais empilham na quantidade inteira num lugar só;
   cada equipamento guardado ocupa o seu). Item novo entra
   primeiro na bag de mão; se ela estiver cheia, vai para a
   mochila; se as duas estiverem cheias, não entra e o jogo
   avisa, sem perder item de missão. Save antigo (uma bag só)
   migra sem perder nada: itens atuais começam na bag de mão
   até 9 e o excedente vai para a mochila. */
const HAND_CAPACITY = 9;
const BACKPACK_CAPACITY = 16;
const BAG_CAPACITY: Record<BagId, number> = { mao: HAND_CAPACITY, mochila: BACKPACK_CAPACITY };
const BAG_LABEL: Record<BagId, string> = { mao: "Bag de mão", mochila: "Mochila" };
const otherBag = (bag: BagId): BagId => (bag === "mao" ? "mochila" : "mao");
function stackBagOf(hero: Hero | null | undefined, stack: StackKind): BagId {
  const bag = stack === "pocao" ? hero?.potionBag
    : stack === "pocao-mana" ? hero?.manaPotionBag
    : stack === "erva" ? hero?.herbBag
    : stack === "pele-lobo" ? hero?.peltBag : hero?.crystalBag;
  return bag === "mochila" ? "mochila" : "mao";
}
function equipListOf(hero: Hero | null | undefined, bag: BagId): string[] {
  if (!hero) return [];
  const list = bag === "mao" ? hero.handEquip : hero.backpackEquip;
  if (Array.isArray(list)) return list.filter((id) => equipById(id));
  /* herói ainda sem as duas bags (só acontece antes da
     normalização do save): tudo conta como bag de mão */
  return bag === "mao" ? (hero.bagEquip ?? []).filter((id) => equipById(id)) : [];
}
function bagCount(hero: Hero | null | undefined, progress: Progress, bag: BagId): number {
  if (!hero) return 0;
  return (
    (hero.potions > 0 && stackBagOf(hero, "pocao") === bag ? 1 : 0) +
    ((hero.manaPotions ?? 0) > 0 && stackBagOf(hero, "pocao-mana") === bag ? 1 : 0) +
    (progress.herbs > 0 && stackBagOf(hero, "erva") === bag ? 1 : 0) +
    (progress.crystals > 0 && stackBagOf(hero, "cristal") === bag ? 1 : 0) +
    ((progress.paiPelts ?? 0) > 0 && stackBagOf(hero, "pele-lobo") === bag ? 1 : 0) +
    equipListOf(hero, bag).length
  );
}
/** Onde um item novo distinto entra: bag de mão primeiro,
    mochila se a mão estiver cheia, null se as duas estiverem. */
function placeForNewItem(
  hero: Hero | null | undefined, progress: Progress,
): BagId | null {
  if (!hero) return null;
  if (bagCount(hero, progress, "mao") < HAND_CAPACITY) return "mao";
  if (bagCount(hero, progress, "mochila") < BACKPACK_CAPACITY) return "mochila";
  return null;
}
/** Campos das duas bags a partir das listas de equipamentos,
    mantendo bagEquip como a união das duas. */
function equipBagFields(handEquip: string[], backpackEquip: string[]) {
  return { handEquip, backpackEquip, bagEquip: [...handEquip, ...backpackEquip] };
}
function withEquipAdded(hero: Hero, bag: BagId, id: string) {
  const hand = equipListOf(hero, "mao");
  const backpack = equipListOf(hero, "mochila");
  if (bag === "mao") hand.push(id); else backpack.push(id);
  return equipBagFields(hand, backpack);
}

/* ---------- casamento: só o gold é compartilhado ----------
   O saldo do casal é um gold único sincronizado no servidor;
   hero.gold é a cópia local dele enquanto casado com jogador
   online. Bags, itens e equipamentos são de cada um e nunca
   entram na sincronização. */
function poolOfHero(hero: Hero, progress: Progress): SharedPool {
  return {
    gold: hero.gold,
    potions: hero.potions,
    manaPotions: hero.manaPotions ?? 0,
    herbs: progress.herbs,
    crystals: progress.crystals,
    paiPelts: progress.paiPelts ?? 0,
    handEquip: equipListOf(hero, "mao"),
    backpackEquip: equipListOf(hero, "mochila"),
    potionBag: stackBagOf(hero, "pocao"),
    manaPotionBag: stackBagOf(hero, "pocao-mana"),
    herbBag: stackBagOf(hero, "erva"),
    crystalBag: stackBagOf(hero, "cristal"),
    peltBag: stackBagOf(hero, "pele-lobo"),
  };
}
const goldPool = (gold: number): SharedPool => ({ ...emptyPool(), gold });
const newHeroId = (): string => {
  const bytes = new Uint8Array(10);
  try { crypto.getRandomValues(bytes); } catch { /* segue com Date.now */ }
  return `h-${Date.now().toString(36)}-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
};
/* Minimapa com névoa de exploração (referência em vídeo de Cauã):
   o mapa começa todo preto e vai abrindo em quadradinhos
   coloridos conforme o herói anda, revelando ao redor dele em
   tempo real. A exploração é por personagem e por área (vila,
   floresta, caverna, taverna, Mamaco e as três seções da
   masmorra): personagem novo começa com o mapa preto e abre ao
   andar; quem já existia começa revelando ao redor de onde está,
   sem apagar progresso. Grade de 40px (o tile do mapa), um bit
   por quadradinho, salva em base64 no save do personagem. */
const FOG_CELL = 40;
const FOG_COLS = MAP_W / FOG_CELL;
const FOG_ROWS = MAP_H / FOG_CELL;
const FOG_AREA_IDS: AreaId[] = [
  "vila", "oeste", "aldeia", "campos", "vilarejo", "calabouco", "floresta-paz", "floresta", "caverna", "taverna", "mamaco",
  "masmorra", "masmorra2", "masmorra3",
];
type ExploredGrids = Record<AreaId, Uint8Array>;
const emptyExploredGrids = (): ExploredGrids => {
  const grids = {} as ExploredGrids;
  for (const id of FOG_AREA_IDS) grids[id] = new Uint8Array(Math.ceil((FOG_COLS * FOG_ROWS) / 8));
  return grids;
};
function decodeExplored(raw: unknown): ExploredGrids {
  const grids = emptyExploredGrids();
  if (!raw || typeof raw !== "object") return grids;
  const saved = raw as Partial<Record<AreaId, unknown>>;
  for (const id of FOG_AREA_IDS) {
    const text = saved[id];
    if (typeof text !== "string" || !text) continue;
    try {
      const binary = atob(text);
      const grid = grids[id];
      const n = Math.min(binary.length, grid.length);
      for (let i = 0; i < n; i++) grid[i] = binary.charCodeAt(i);
    } catch { /* exploração ilegível: aquela área recomeça preta */ }
  }
  return grids;
}
function encodeExplored(grids: ExploredGrids): Partial<Record<AreaId, string>> {
  const out: Partial<Record<AreaId, string>> = {};
  for (const id of FOG_AREA_IDS) {
    const grid = grids[id];
    if (!grid.some((byte) => byte !== 0)) continue;
    let binary = "";
    for (const byte of grid) binary += String.fromCharCode(byte);
    out[id] = btoa(binary);
  }
  return out;
}
/* raio de abertura ao redor do herói: nas áreas menores (masmorra
   e taverna) ele encolhe junto, para o preto não abrir de uma vez */
const fogRadius = (areaId: AreaId) =>
  isMasmorra(areaId) ? 185 : areaId === "taverna" || areaId === "calabouco" ? 210 : 250;
function revealExplored(grids: ExploredGrids, areaId: AreaId, x: number, y: number): void {
  const grid = grids[areaId];
  const radius = fogRadius(areaId);
  const i0 = Math.max(0, Math.floor((x - radius) / FOG_CELL));
  const i1 = Math.min(FOG_COLS - 1, Math.floor((x + radius) / FOG_CELL));
  const j0 = Math.max(0, Math.floor((y - radius) / FOG_CELL));
  const j1 = Math.min(FOG_ROWS - 1, Math.floor((y + radius) / FOG_CELL));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const cx = i * FOG_CELL + FOG_CELL / 2;
      const cy = j * FOG_CELL + FOG_CELL / 2;
      if (Math.hypot(cx - x, cy - y) > radius) continue;
      const bit = j * FOG_COLS + i;
      grid[bit >> 3] = (grid[bit >> 3] ?? 0) | (1 << (bit & 7));
    }
  }
}
function isExploredAt(grids: ExploredGrids, areaId: AreaId, x: number, y: number): boolean {
  const i = Math.floor(x / FOG_CELL);
  const j = Math.floor(y / FOG_CELL);
  if (i < 0 || i >= FOG_COLS || j < 0 || j >= FOG_ROWS) return false;
  const bit = j * FOG_COLS + i;
  return ((grids[areaId][bit >> 3] ?? 0) & (1 << (bit & 7))) !== 0;
}
/* casa "descoberta" quando o herói já explorou encostando nela:
   qualquer quadradinho aberto sobre o retângulo da casa */
function exploredNearRect(
  grids: ExploredGrids, areaId: AreaId,
  rect: { x: number; y: number; w: number; h: number },
): boolean {
  const i0 = Math.max(0, Math.floor(rect.x / FOG_CELL));
  const i1 = Math.min(FOG_COLS - 1, Math.floor((rect.x + rect.w) / FOG_CELL));
  const j0 = Math.max(0, Math.floor(rect.y / FOG_CELL));
  const j1 = Math.min(FOG_ROWS - 1, Math.floor((rect.y + rect.h) / FOG_CELL));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (isExploredAt(grids, areaId, i * FOG_CELL + 1, j * FOG_CELL + 1)) return true;
    }
  }
  return false;
}

/* Seleção de personagem: três slots, cada um com progresso próprio e
   separado (nível, ouro, inventário, missões, posição, traje, Cauã jr
   e chat). O save antigo de um herói só (v:1) vira automaticamente o
   personagem do primeiro slot, sem perder nada; o formato novo (v:2)
   guarda a lista de slots no mesmo lugar de sempre (servidor +
   cópia local), com carimbo de tempo para a cópia mais nova vencer. */
const SLOT_COUNT = 3;
interface SaveCollection {
  v: 2;
  slots: (SaveData | null)[];
  activeSlot: number;
  savedAt: number;
  /* dono desta coleção: "guest" para o boneco local sem conta ou
     o usuário da conta registrada. Coleções antigas não têm o
     campo; nelas o marcador local antigo diz o dono. */
  owner?: string;
}
const emptySlots = (): (SaveData | null)[] => Array.from({ length: SLOT_COUNT }, () => null);
const clampCount = (n: unknown) =>
  Math.max(0, Math.floor(typeof n === "number" && Number.isFinite(n) ? n : 0));
const finiteOr = (n: unknown, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? n : fallback;

function styleLabel(hero: Hero): string {
  /* Jogador Principal novo é o principal/padrão; o Cabeça
     de Abóbora e o Musculoso são os únicos trajes opcionais
     da lista do Status e o Traje do Criador só existe para
     quem desbloqueou */
  return hero.style === "criador" ? "Traje do Criador"
    : hero.style === "abobora" ? "Cabeça de Abóbora"
    : hero.style === "musculoso" ? "Musculoso"
    : hero.style === "cachecol-vermelho" ? "Guerreiro do Cachecol Vermelho"
    : "Personagem Principal";
}

/* trajes que usam o canal de animação do Principal
   (ataque/habilidade/dano/morte no mapa e na prévia):
   Principal, Cavaleiro, Capa Vermelha, Preto, Capa Azul,
   Cavaleiro Preto e os 16 do Hero Pack */
const usesPrincipalAnim = (style: Appearance["style"]): boolean =>
  style === "principal" || style === "cavaleiro" ||
  style === "capa-vermelha" || style === "preto" ||
  style === "capa-azul" || style === "cavaleiro-preto" ||
  style === "leon" || style === "abobora" || style === "musculoso" || style === "gato" || style === "principal-lpc" || style === "cachecol-vermelho" || isHeroPackStyle(style);

/** Visual jogável de um jogador: Jogador Principal novo
    (principal/padrão) para todo mundo, menos quem escolheu
    um dos trajes opcionais da lista do Status (Cabeça de
    Abóbora ou Musculoso) ou está com o Traje do Criador
    desbloqueado e vestido. Jogador remoto de versão
    antiga, com outro traje salvo, também aparece como o
    Principal novo aqui. */
function playableAppearance<T extends Appearance>(app: T): T {
  if (app.style === "criador" || app.style === "abobora" || app.style === "musculoso" || app.style === "principal-lpc" || app.style === "cachecol-vermelho") return app;
  return { ...app, ...PRINCIPAL_LPC_LOOK, gender: app.gender, vocation: app.vocation };
}

/* Normaliza um save de um personagem (migrações antigas incluídas):
   traje Casaco Prateado uma única vez, inventário sem duplicados e
   posição fora de parede/água. Save inválido vira slot vazio. */
function normalizeSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== "object") return null;
  const save = raw as Partial<SaveData>;
  const rawHero = save.hero as Partial<Hero> | undefined;
  if (!rawHero || typeof rawHero.name !== "string" || !rawHero.name.trim()) return null;
  const vocation: Vocation =
    rawHero.vocation && VOCATIONS[rawHero.vocation] ? rawHero.vocation : "guerreiro";
  const area: AreaId = save.area && AREAS[save.area] ? save.area : "vila";
  /* Slot antigo "acessorio" virou dois: colar e anel. O acessório
     que estava equipado passa para o slot certo sem perder bônus
     (colar de madeira vai para o colar; anel equipado vai para o
     anel, com o colar vazio). Quem não tinha anel começa com o
     slot de anel vazio, sem item inventado na bag. */
  const rawEquipped = (rawHero.equipped ?? {}) as Record<string, unknown>;
  const equipped: Record<EquipSlot, string | null> = { ...defaultEquipped(vocation) };
  for (const slot of ["arma", "elmo", "armadura", "escudo", "botas", "colar", "anel"] as EquipSlot[]) {
    if (slot in rawEquipped) {
      /* id vestido só vale se for equipamento de verdade daquele
         slot, incluindo versão de raridade dropada ("base@rara") */
      const def = equipById(typeof rawEquipped[slot] === "string" ? rawEquipped[slot] : null);
      equipped[slot] = def?.slot === slot ? def.id : null;
    }
  }
  if ("acessorio" in rawEquipped) {
    const legacy = equipById(typeof rawEquipped.acessorio === "string" ? rawEquipped.acessorio : null);
    if (!("colar" in rawEquipped)) equipped.colar = legacy?.slot === "colar" ? legacy.id : null;
    if (!("anel" in rawEquipped)) equipped.anel = legacy?.slot === "anel" ? legacy.id : null;
  }
  /* bagEquip é a união das duas bags e pode repetir o mesmo id
     (duas cópias do mesmo equipamento). Nada é deduplicado
     aqui, senão item de verdade sumia. */
  const legacyBagEquip = Array.isArray(rawHero.bagEquip)
    ? rawHero.bagEquip.filter((id) => equipById(id))
    : [];
  const progress: Progress = {
    quest: clampCount(save.progress?.quest),
    herbs: clampCount(save.progress?.herbs),
    herbsQuest: clampCount(save.progress?.herbsQuest),
    crystals: clampCount(save.progress?.crystals),
    crystalsQuest: clampCount(save.progress?.crystalsQuest),
    kills: clampCount(save.progress?.kills),
    questKills: clampCount(save.progress?.questKills),
    bossDefeated: !!save.progress?.bossDefeated,
    /* personagem que já existia antes do vilarejo não é forçado
       a fazer a missão inicial: sem o campo, entra como recebido */
    welcome: 1,
    /* quest da Lume: save antigo sem os campos entra como ainda
       não aceita, sem perder etapa nem contador de quem já fez */
    mocaQuest: Math.min(2, clampCount(save.progress?.mocaQuest)),
    mocaSlimes: Math.min(MOCA_SLIME_GOAL, clampCount(save.progress?.mocaSlimes)),
    /* segunda quest da Lume (flores): save antigo sem os campos
       entra como ainda não aceita; ela só existe depois de
       entregar a dos slimes, então sem isso volta a 0 */
    mocaFlowerQuest: Math.min(2, clampCount(save.progress?.mocaQuest)) >= 2
      ? Math.min(2, clampCount(save.progress?.mocaFlowerQuest)) : 0,
    mocaBlueFlowers: Math.min(MOCA_FLOWER_GOAL, clampCount(save.progress?.mocaBlueFlowers)),
    mocaYellowFlowers: Math.min(MOCA_FLOWER_GOAL, clampCount(save.progress?.mocaYellowFlowers)),
    /* quest do Pai: save antigo sem os campos entra como ainda
       não aceita e sem pele nenhuma, sem perder nada */
    paiQuest: Math.min(2, clampCount(save.progress?.paiQuest)),
    paiPelts: clampCount(save.progress?.paiPelts),
    /* checkpoint só vale depois de entregar a primeira quest:
       save antigo com checkpoint salvo antes disso (de quando a
       praça era o começo) volta a renascer no Vilarejo da Paz e
       precisa tocar no cristal de novo depois de entregar */
    checkpoint: !!save.progress?.checkpoint && Math.min(2, clampCount(save.progress?.mocaQuest)) >= 2,
    raviQuest: Math.min(2, clampCount(save.progress?.raviQuest)),
    raviSlimes: Math.min(RAVI_SLIME_GOAL, clampCount(save.progress?.raviSlimes)),
    raviWolves: Math.min(RAVI_WOLF_GOAL, clampCount(save.progress?.raviWolves)),
    raviGoblins: Math.min(RAVI_GOBLIN_GOAL, clampCount(save.progress?.raviGoblins)),
    miraQuest: Math.min(2, clampCount(save.progress?.miraQuest)),
    miraGoblins: Math.min(MIRA_GOBLIN_GOAL, clampCount(save.progress?.miraGoblins)),
    miraSlimes: Math.min(MIRA_SLIME_GOAL, clampCount(save.progress?.miraSlimes)),
    linoQuest: Math.min(2, clampCount(save.progress?.linoQuest)),
    linoSkeletons: Math.min(LINO_SKELETON_GOAL, clampCount(save.progress?.linoSkeletons)),
    oesteChest: !!save.progress?.oesteChest,
    aldeiaChest: !!save.progress?.aldeiaChest,
    camposChest: !!save.progress?.camposChest,
    tobeGift: !!save.progress?.tobeGift,
  };
  const level = Math.max(1, clampCount(rawHero.level) || 1);
  const maxHp = Math.max(1, clampCount(rawHero.maxHp) || VOCATIONS[vocation].hp);
  const maxMp = Math.max(0, clampCount(rawHero.maxMp) || VOCATIONS[vocation].mp);
  /* save de antes dos atributos distribuíveis: entra com tudo 0 e
     os pontos dos níveis já alcançados esperando para distribuir
     (3 por nível acima do 1), sem perder progresso nenhum */
  const attributes = heroAttributesOf(rawHero as Hero);
  /* herói que ainda não jogou tinha 3 poções de exemplo da criação
     antiga: saem; quem comprou/ganhou poção de verdade mantém */
  const pristineStarter =
    level === 1 && clampCount(rawHero.xp) === 0 && clampCount(rawHero.gold) === 40 &&
    progress.quest === 0 && progress.kills === 0 &&
    progress.herbs === 0 && progress.crystals === 0 && legacyBagEquip.length === 0;
  const potions = pristineStarter && rawHero.potions === 3 ? 0 : clampCount(rawHero.potions);
  const manaPotions = clampCount(rawHero.manaPotions);
  /* Duas bags separadas: save que já tem as duas listas mantém
     cada item onde estava (sem duplicar entre mão, mochila e
     equipado); save antigo, de uma bag só, começa com os itens
     atuais na bag de mão até 9 slots e o excedente na mochila,
     sem perder nada. Pilha com quantidade zero não ocupa slot
     e a próxima entrada dela escolhe a bag de novo. */
  const hasSplitBags = Array.isArray(rawHero.handEquip) || Array.isArray(rawHero.backpackEquip);
  let handEquip: string[] = [];
  let backpackEquip: string[] = [];
  let potionBag: BagId = stackBagOf(rawHero as Hero, "pocao");
  let manaPotionBag: BagId = stackBagOf(rawHero as Hero, "pocao-mana");
  let herbBag: BagId = stackBagOf(rawHero as Hero, "erva");
  let crystalBag: BagId = stackBagOf(rawHero as Hero, "cristal");
  let peltBag: BagId = stackBagOf(rawHero as Hero, "pele-lobo");
  if (hasSplitBags) {
    /* cópias repetidas do mesmo equipamento ficam: casado, o
       pool pode ter uma cópia de cada um dos dois */
    const cleanList = (list: unknown): string[] =>
      Array.isArray(list)
        ? list.filter((id): id is string => typeof id === "string" && !!equipById(id))
        : [];
    handEquip = cleanList(rawHero.handEquip);
    backpackEquip = cleanList(rawHero.backpackEquip);
    /* equipamento que só estava na união antiga não some: a
       conta é por cópia (união menos o que já está nas listas)
       e o que faltar entra na mão se couber, senão na mochila */
    const stackSlotsIn = (bag: BagId) =>
      (potions > 0 && potionBag === bag ? 1 : 0) +
      (manaPotions > 0 && manaPotionBag === bag ? 1 : 0) +
      (progress.herbs > 0 && herbBag === bag ? 1 : 0) +
      (progress.crystals > 0 && crystalBag === bag ? 1 : 0) +
      ((progress.paiPelts ?? 0) > 0 && peltBag === bag ? 1 : 0);
    const inLists = new Map<string, number>();
    for (const id of [...handEquip, ...backpackEquip]) {
      inLists.set(id, (inLists.get(id) ?? 0) + 1);
    }
    for (const id of legacyBagEquip) {
      const already = inLists.get(id) ?? 0;
      if (already > 0) { inLists.set(id, already - 1); continue; }
      if (handEquip.length + stackSlotsIn("mao") < HAND_CAPACITY) handEquip.push(id);
      else backpackEquip.push(id);
    }
    /* capacidade estourada num save mexido à mão: o excedente da
       mão desce para a mochila e o da mochila sobe para a mão se
       couber, sem apagar item nenhum */
    while (handEquip.length + stackSlotsIn("mao") > HAND_CAPACITY && handEquip.length > 0) {
      const moved = handEquip.pop();
      if (moved) backpackEquip.push(moved);
    }
    while (backpackEquip.length + stackSlotsIn("mochila") > BACKPACK_CAPACITY &&
      handEquip.length + stackSlotsIn("mao") < HAND_CAPACITY && backpackEquip.length > 0) {
      const moved = backpackEquip.pop();
      if (moved) handEquip.push(moved);
    }
  } else {
    let handUsed = 0;
    const placeStack = (count: number): BagId => {
      if (count <= 0) return "mao";
      if (handUsed < HAND_CAPACITY) { handUsed += 1; return "mao"; }
      return "mochila";
    };
    potionBag = placeStack(potions);
    manaPotionBag = placeStack(manaPotions);
    herbBag = placeStack(progress.herbs);
    crystalBag = placeStack(progress.crystals);
    peltBag = placeStack(progress.paiPelts ?? 0);
    for (const id of legacyBagEquip) {
      if (handUsed < HAND_CAPACITY) { handEquip.push(id); handUsed += 1; }
      else backpackEquip.push(id);
    }
  }
  /* Sexo escolhido na criação antiga fica salvo no personagem,
     mesmo com o Cavaleiro sendo o principal/padrão agora. */
  const savedGender: Gender = rawHero.gender === "feminino" ? "feminino" : "masculino";
  /* Desbloqueio do Traje do Criador já existente continua
     valendo (inclusive o da migração antiga da versão de
     teste); quem nunca desbloqueou continua sem ver sinal
     dele nos menus — só o prompt escondido com o código. */
  const legacyOutfitsUnlocked = rawHero.outfitsUnlocked === true ||
    (rawHero.outfitsUnlocked === undefined && rawHero.style !== "base");
  const criadorUnlocked = rawHero.criadorUnlocked === true ||
    (!rawHero.criadorChosen && legacyOutfitsUnlocked);
  /* Jogador Principal novo é o principal/padrão agora:
     quem está de Cabeça de Abóbora, Musculoso ou Traje do
     Criador desbloqueado continua como está; qualquer
     outro traje salvo (Cavaleiro, Capa Azul, Cavaleiro
     Preto, Leon, Orelha de Gato, os 16 do Hero Pack e os
     antigos) foi retirado da lista do Status e migra para
     o Principal novo já vestido, sem perder progresso,
     arma nem armadura. Depois da migração, a troca salva
     é respeitada entre Principal, Cabeça de Abóbora,
     Musculoso e o Traje do Criador de quem desbloqueou.
     Ninguém migra para os trajes opcionais: eles só entram
     por escolha na troca de traje. */
  const criadorVestido = rawHero.style === "criador" && criadorUnlocked;
  const aboboraVestido = rawHero.style === "abobora";
  const musculosoVestido = rawHero.style === "musculoso";
  const cachecolVestido = rawHero.style === "cachecol-vermelho";
  const hero: Hero = {
    ...(rawHero as Hero),
    name: rawHero.name,
    vocation,
    ...(criadorVestido ? CRIADOR_LOOK : aboboraVestido ? ABOBORA_LOOK : musculosoVestido ? MUSCULOSO_LOOK : cachecolVestido ? CACHECOL_LOOK : PRINCIPAL_LPC_LOOK),
    gender: savedGender,
    outfitsUnlocked: false,
    outfitChosen: true,
    goldenChosen: true,
    rabbitChosen: true,
    prateadoChosen: true,
    criadorChosen: true,
    principalChosen: true,
    cavaleiroChosen: true,
    principalLpcChosen: true,
    criadorUnlocked,
    mounted: rawHero.mounted === true,
    /* casamento: save antigo sem os campos entra solteiro e com
       id próprio, sem perder nada; cônjuge só vale jogador
       online bem formado — casado com NPC em save antigo entra
       solteiro, com o gold e o inventário intactos */
    heroId: typeof rawHero.heroId === "string" && rawHero.heroId.length >= 4
      ? rawHero.heroId : newHeroId(),
    spouse: rawHero.spouse &&
      rawHero.spouse.kind === "player" &&
      typeof rawHero.spouse.name === "string" && rawHero.spouse.name.trim()
      ? {
          kind: rawHero.spouse.kind,
          name: rawHero.spouse.name.slice(0, 40),
          marriageId: typeof rawHero.spouse.marriageId === "string" ? rawHero.spouse.marriageId : undefined,
          partnerId: typeof rawHero.spouse.partnerId === "string" ? rawHero.spouse.partnerId : undefined,
          since: clampCount(rawHero.spouse.since),
        }
      : null,
    /* amigos NPC: só ids que existem no jogo, sem repetir;
       save antigo sem o campo entra sem amigo NPC nenhum */
    npcFriends: Array.isArray(rawHero.npcFriends)
      ? [...new Set(rawHero.npcFriends.filter(
          (id): id is string => typeof id === "string" &&
            NPCS.some((n) => n.id === id),
        ))]
      : [],
    attributes,
    /* treinamento de combate: save antigo sem o campo entra
       grau 0 nos dois, sem perder nada; valor torto é aparado */
    combatTraining: {
      basicXp: Math.min(TRAINING_MAX_XP, clampCount(rawHero.combatTraining?.basicXp)),
      skillXp: Math.min(TRAINING_MAX_XP, clampCount(rawHero.combatTraining?.skillXp)),
    },
    /* árvore do Guerreiro: só os níveis comprados, limpos de
       pré-requisito/pontos; save antigo entra zerado com os
       pontos retroativos do nível. O bônus de HP da árvore NÃO
       entra no maxHp salvo (senão duplicava a cada carregamento):
       maxHp segue base e o HP atual apara no máximo efetivo */
    warriorSkills: sanitizeWarriorSkills(rawHero.warriorSkills, level, vocation === "guerreiro"),
    warriorEquipped: sanitizeWarriorEquipped(rawHero.warriorEquipped, vocation === "guerreiro"),
    level,
    xp: clampCount(rawHero.xp),
    hp: Math.max(0, Math.min(
      maxHp + warriorBonuses(
        sanitizeWarriorSkills(rawHero.warriorSkills, level, vocation === "guerreiro"),
      ).maxHp,
      clampCount(rawHero.hp),
    )),
    maxHp,
    mp: Math.max(0, Math.min(maxMp, clampCount(rawHero.mp))),
    maxMp,
    gold: clampCount(rawHero.gold),
    potions,
    manaPotions,
    equipped,
    ...equipBagFields(handEquip, backpackEquip),
    potionBag,
    manaPotionBag,
    herbBag,
    crystalBag,
    peltBag,
  };
  /* save parado onde hoje é a parede da Taverna do Tom: volta para a
     frente da porta; na vila, a ponte de pedra corrige o y; nas
     Regiões do Mamaco, quem salvou onde o cenário novo pôs caverna,
     árvore ou rocha volta para o ponto livre mais perto */
  const rawX = finiteOr(save.x, 800);
  const rawY = finiteOr(save.y, 700);
  const naParede = area === "vila" && rawX > 420 && rawX < 610 && rawY > 175 && rawY < 260;
  const naCasa = area === "vila" && !naParede && AREAS.vila.houses.some((h) =>
    houseCollisionRects(h).some((rect) =>
      rawX > rect.x && rawX < rect.x + rect.w && rawY > rect.y && rawY < rect.y + rect.h),
  ) ? nearestFreePoint(rawX, rawY, "vila") : null;
  const mamacoSafe = area === "mamaco" && worldCollides(rawX, rawY, area)
    ? nearestFreePoint(rawX, rawY, area) : null;
  const noPortal = area === "vila" && portalPracaCollides(rawX, rawY);
  let x = naParede ? 495 : noPortal ? 800 : mamacoSafe ? mamacoSafe.x : naCasa ? naCasa.x : rawX;
  let y = naParede ? 312 : noPortal ? 622 : mamacoSafe ? mamacoSafe.y : naCasa ? naCasa.y
    : area === "vila" ? pontePedraSafeY(rawX, rawY) : rawY;
  /* Save preso: fora dos limites, dentro de parede/água ou num
     cantinho sem saída (o platô do portal da masmorra, onde Cauã
     ficava preso ao voltar da seção 3) volta para o ponto seguro
     da área ao carregar — na masmorra, perto do portão de baixo,
     em chão aberto — sem apagar nível, ouro, inventário ou missão. */
  if (worldCollides(x, y, area) ||
      (isMasmorra(area) && !findPath(x, y, MASMORRA_CHEGADA.x, MASMORRA_CHEGADA.y, area))) {
    const safe = isMasmorra(area) || area === "taverna" || area === "calabouco"
      ? AREA_SAFE_SPAWN[area]
      : nearestFreePoint(x, y, area);
    x = safe.x;
    y = safe.y;
  }
  const comp = save.companion;
  const compMax = companionMaxHp(level);
  const chat = Array.isArray(save.chat)
    ? save.chat
      .filter((m) => m && typeof m.text === "string" && m.text.trim() && (m.author === "hero" || m.author === "companion"))
      .slice(-CHAT_KEEP)
      .map((m) => ({
        id: typeof m.id === "string" ? m.id : `${m.at ?? 0}-${m.text}`,
        author: m.author,
        name: typeof m.name === "string" && m.name ? m.name : m.author === "companion" ? COMPANION_NAME : hero.name,
        text: m.text.slice(0, CHAT_MAX_LEN),
        at: typeof m.at === "number" ? m.at : 0,
      }))
    : [];
  /* exploração do minimapa: mantém o que o personagem já abriu e
     revela ao redor de onde ele está (save de antes da névoa
     entra com o resto do mapa preto, sem apagar progresso) */
  const exploredGrids = decodeExplored(save.explored);
  revealExplored(exploredGrids, area, x, y);
  return {
    v: 1,
    hero,
    progress,
    area,
    x,
    y,
    dir: save.dir === "up" || save.dir === "left" || save.dir === "right" ? save.dir : "down",
    explored: encodeExplored(exploredGrids),
    companion: {
      active: comp ? comp.active !== false : true,
      waiting: !!comp?.waiting,
      waitingArea: comp?.waitingArea && AREAS[comp.waitingArea] ? comp.waitingArea : area,
      hp: Math.max(0, Math.min(compMax, typeof comp?.hp === "number" && Number.isFinite(comp.hp) ? Math.floor(comp.hp) : compMax)),
    },
    /* último saldo de gold sincronizado do casamento online;
       save antigo guardava o pool inteiro — só o gold vale */
    household: save.household &&
      typeof save.household.marriageId === "string" && save.household.marriageId &&
      hero.spouse?.kind === "player" &&
      hero.spouse.marriageId === save.household.marriageId
      ? {
          marriageId: save.household.marriageId,
          version: clampCount(save.household.version),
          gold: clampCount(
            typeof (save.household as { gold?: unknown }).gold === "number"
              ? (save.household as { gold: number }).gold
              : cleanPool(
                  (save.household as { pool?: unknown }).pool,
                  (id) => !!equipById(id),
                ).gold,
          ),
        }
      : null,
    chat,
  };
}

/* Lê o texto salvo (formato novo v:2 ou antigo v:1 de um herói só) e
   devolve os slots normalizados. O herói antigo entra no slot 1. */
function parseSaveCollection(text: string | null): SaveCollection | null {
  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as { v?: number; slots?: unknown; activeSlot?: unknown; savedAt?: unknown; owner?: unknown };
    if (parsed.v === 2 && Array.isArray(parsed.slots)) {
      const slots = emptySlots();
      parsed.slots.slice(0, SLOT_COUNT).forEach((slot, i) => {
        slots[i] = normalizeSave(slot);
      });
      const active = clampCount(parsed.activeSlot);
      return {
        v: 2,
        slots,
        activeSlot: active < SLOT_COUNT && slots[active] ? active : slots.findIndex(Boolean),
        savedAt: finiteOr(parsed.savedAt, 0),
        owner: typeof parsed.owner === "string" && parsed.owner ? parsed.owner : undefined,
      };
    }
    const legacy = normalizeSave(parsed);
    if (legacy) return { v: 2, slots: [legacy, null, null], activeSlot: 0, savedAt: 0 };
  } catch { /* save inválido: começa sem personagens */ }
  return null;
}

/* Coleções separadas neste aparelho, sem misturar ninguém:
   - a coleção visível (slots da seleção) fica na chave principal,
     com o dono gravado ao lado: "guest" sem login ou o usuário
     logado;
   - o boneco local sem conta fica guardado à parte enquanto
     alguém está logado numa conta, e volta ao sair;
   - os personagens de uma conta registrada ficam guardados à
     parte, escondidos, enquanto ninguém está logado nela — eles
     não ocupam os slots da seleção nem bloqueiam criar um boneco
     novo local. Logando, os da conta aparecem e o boneco local
     fica guardado, sem apagar nem misturar os dois. */
const MAIN_SAVE_KEY = "vale-do-amanhecer:v3:save";
const GUEST_SAVE_KEY = "vale-do-amanhecer:v3:save-guest";
const HIDDEN_ACCOUNT_SAVE_KEY = "vale-do-amanhecer:v3:save-hidden-account";
const SAVE_OWNER_KEY = "vale-do-amanhecer:v3:save-owner";
const HIDDEN_ACCOUNT_USERNAME_KEY = "vale-do-amanhecer:v3:account-hidden-username";
const GUEST_OWNER = "guest";
const readLocal = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const writeLocal = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* ignore */ }
};
const serializeCollection = (
  slots: (SaveData | null)[], activeSlot: number, owner: string, savedAt = Date.now(),
): string => JSON.stringify({ v: 2, slots, activeSlot, savedAt, owner } satisfies SaveCollection);

interface ChatMessage {
  id: string; author: "hero" | "companion" | "player"; name: string; text: string; at: number;
}
/* jogador real online interpolado no mapa (presença) */
interface RemoteEnt {
  data: RemotePlayer; x: number; y: number; frame: number;
  /* pixels que a interpolação realmente deslizou nesta tela:
     a fase do andar dele sai daí, igual ao herói local */
  walkDist: number;
  speech: string; speechUntil: number;
}
/* menu ao tocar em alguém no mapa (jogador online ou NPC):
   Adicionar amigo e Ver perfil; Casar só para jogador online,
   NPC não tem essa opção (pedido de Cauã).
   view "perfil" mostra os dados reais da pessoa na mesma
   janelinha; voltar retorna às opções. */
type PersonMenu =
  | { kind: "player"; player: RemotePlayer; view: "menu" | "perfil" }
  | { kind: "npc"; npc: NpcDef; view: "menu" | "perfil" };
const PEDIDO_MAX_LEN = 500;
const CHAT_MAX_LEN = 120;
const CHAT_KEEP = 40;

/* Pedidos de alteração de dentro do jogo: Menu > Suporte ou
   mensagem começando com "pedido:" vão para o servidor
   (api/pedidos.js) com o contexto do personagem, e o Cauã
   recebe o aviso. Uma cópia fica anotada neste aparelho, na
   aba Pedidos do chat. Comando solto fica só anotado aqui.
   Conversa normal continua conversa. */
interface ChangeRequest {
  id: number; text: string; status: "pendente" | "concluido";
  areaId: string; areaName: string; posX: number; posY: number;
  questStage: number; objective: string; heroName: string; heroLevel: number;
  createdAt: string; completedAt: string | null;
}
const REQUEST_SAVED_REPLY = "Anotado, cara! Guardei esse pedido aqui neste aparelho, na aba Pedidos.";
const REQUEST_SENT_REPLY = "Pedido enviado, cara! O Cauã vai receber seu pedido com o lugar onde você tá. Também guardei uma cópia na aba Pedidos.";
function pedidoText(raw: string): string | null {
  const m = raw.trim().match(/^pedido\s*[:\-]\s*/i);
  return m ? raw.trim().slice(m[0].length).trim() : null;
}
function isChangeRequest(raw: string): boolean {
  const t = raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (/^pedido\s*[:\-]/.test(t)) return true;
  return /\b(remova|remover|remove|tire|tirar|melhore|melhorar|adicione|adicionar|coloque|colocar|conserte|consertar|arrume|arrumar|diminua|diminuir|aumente|aumentar|muda|mude|mudar|defeito|bug|quebrado|quebrada)\b/.test(t);
}
function formatRequestDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/* Respostas do Cauã jr no chat global: curtas, informais e ligadas ao que
   Cauã escreveu e ao contexto do jogo. Ele é o parceiro de party do jogo,
   não finge ser outro jogador humano online. */
function companionReply(raw: string, ctx: { areaName: string; objective: string; active: boolean; waiting: boolean }): string {
  const t = raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const has = (...words: string[]) => words.some((w) => t.includes(w));
  if (!ctx.active) return "Tô descansando aqui, cara. Me chama no OPTION do menu que eu volto pra party!";
  if (has("missao", "quest", "objetivo", "o que fazer", "o que a gente faz", "e agora")) {
    return `Nossa missão agora: ${ctx.objective}`;
  }
  if (has("onde voce", "cade voce", "onde vc", "cade vc")) {
    return ctx.waiting ? "Tô esperando onde você pediu, cara. Me chama que eu volto!" : "Tô do seu ladinho, cara! Olha eu aqui.";
  }
  if (has("vem", "segue", "me segue", "volta pra ca", "chega ai")) {
    return ctx.waiting ? "Tô esperando aqui, cara. Aperta Seguir no OPTION do menu ou fala comigo que eu vou!" : "Já tô seguindo você, cara! Bora!";
  }
  if (has("espera", "para ai", "fica ai", "fica aqui")) {
    return "Quer que eu espere? Fala comigo aqui no mapa ou aperta Esperar no OPTION do menu.";
  }
  if (has("monstro", "batalha", "luta", "medo", "chefao", "golem")) {
    return "Se aparecer monstro, eu lanço faísca do cajado todo turno. A gente vence junto!";
  }
  if (has("ajuda", "socorro", "me ajuda")) return "Tô contigo, rapaz! Me fala o que você precisa.";
  if (has("mostra", "olha isso", "ve isso", "vem ver", "olha ai")) {
    return `Tô vendo, cara! Que daora aqui em ${ctx.areaName}!`;
  }
  if (has("oeste", "aldeia", "campos", "ravi", "mira", "lino", "trilha", "bau")) {
    return "A trilha, cara: Ravi no Oeste, Mira na Aldeia do Rio pela borda esquerda e o Sábio Lino nos Campos Dourados subindo pela borda de cima. Cada um tem quest e baú com tesouro!";
  }
  if (has("lobo", "pele", "pai")) {
    return "O Pai fica na Floresta, a oeste do Vilarejo da Paz: é só andar até a borda esquerda do mapa, sem portal. Ele pede 20 peles de lobo — cada lobo de lá dropa uma!";
  }
  if (has("vila", "floresta", "caverna", "praca", "ponte", "mamaco", "regioes", "mirante", "masmorra", "secao", "segunda", "terceira", "dungeon")) {
    return `A gente tá em ${ctx.areaName} agora. Quer ir pra outro lugar? Atravessa o portal — ou a borda do mapa, pra Floresta do Pai — que eu vou junto!`;
  }
  if (has("obrigado", "valeu", "brigado")) return "Tamo junto, cara! Pra isso que serve parceiro.";
  if (has("tchau", "ate mais", "fui")) return "Tchau nada, eu fico aqui do seu lado, rapaz!";
  if (has("kkk", "haha", "rsrs")) return "Kkkk boa, cara!";
  if (has("seu nome", "quem e voce", "quem e vc")) return "Sou o Cauã jr, seu parceiro de party aqui no Vale do Amanhecer!";
  if (has("nivel", "level", "forte", "fraco")) return "Tô no mesmo nível que você, cara. A gente sobe junto!";
  if (has("ouro", "gold", "dinheiro", "loja", "comprar")) return "Ouro a gente ganha vencendo monstro e missão. A Lina vende poção e equipamento na praça.";
  if (has("pocao", "vida", "hp", "cura", "descansar")) return "Se a vida baixar, usa poção ou descansa na loja da Lina. Eu me recupero aos poucos.";
  if (has("como voce ta", "como vc ta", "tudo bem", "como esta")) return "Tô ótimo, rapaz! E você, bora pra missão?";
  if (has("oi", "ola", "e ai", "fala ai", "opa", "salve")) return "E aí, cara! Bora jogar junto?";
  if (t.includes("?")) return "Boa pergunta, cara! Eu acho que sim — bora testar juntos?";
  const defaults = [
    `Entendi, cara! A gente tá em ${ctx.areaName}, bora continuar?`,
    "Boa! Tô contigo nessa, rapaz.",
    `Bora focar na missão: ${ctx.objective}`,
    "Isso aí! Se entrar em batalha, eu ajudo com o cajado.",
  ];
  return defaults[(raw.length + ctx.areaName.length) % defaults.length] ?? defaults[0] ?? "Bora, cara!";
}

/* Cauã jr: parceiro de party controlado pelo jogo, jogando junto do herói.
   Visual próprio (cabelo escuro, roupa verde-azulada e cajado), nível igual
   ao do herói. Começa ativo; dá para dispensar/chamar no OPTION do menu. */
const COMPANION_NAME = "Cauã jr";
const COMPANION_APP: Appearance = { gender: "masculino", hair: "#241611", outfit: "#148f8f", vocation: "mago" };
const companionMaxHp = (level: number) => 55 + (level - 1) * 10;
const COMPANION_IDLE_LINES = [
  "Bora, cara!", "Tô contigo, rapaz!", "Que lugar bonito, né?",
  "Se aparecer monstro, eu ajudo!", "A gente tá indo bem!", "Bora explorar mais um pouco?",
];
interface MonsterEnt {
  id: number; type: MonsterType; area: AreaId;
  /** identidade no editor da trilha: "mob-<spawn>" ou o id do
      mob adicionado pelo catálogo (mover/apagar/restaurar) */
  spawnKey: string;
  x: number; y: number; hx: number; hy: number;
  /* dir = para onde o sprite olha; moveDir = direção cardinal do
     movimento (trava o eixo da perseguição sem tremer) */
  dir: Dir; moveDir: Dir; vx: number; vy: number; timer: number; alive: boolean; respawnAt: number;
  /* lobo da Floresta: eixo cardinal travado da perseguição atual
     (null = sem perseguição); ele anda só nesse eixo até alinhar
     com o herói ou bater em algo, e só então vira para o outro
     eixo — nunca corta na diagonal nem faz escadinha */
  chaseDir: Dir | null;
  /* batalha automática no mapa: vida própria do mob (fica até ele
     morrer/respawnar), relógio do próximo golpe dele e janelas de
     animação de ataque/apanhando, tudo em performance.now() */
  hp: number; maxHp: number; nextAttackAt: number; attackUntil: number; hurtUntil: number;
  /* começo do golpe atual (performance.now()): a animação de
     ataque conta daqui — o vampiro tem 12 quadros de magia e
     precisa tocar a sequência inteira, não começar no meio */
  attackStartedAt: number;
  /* quando morreu (performance.now()), para a animação de
     morte do slime de fora do cercado (JUMP da folha) */
  diedAt: number;
  /* passo de bloco em andamento (movimento por bloco) */
  step: GridStep | null;
}

/* ---------- batalha automática no mapa (sem segunda tela) ----------
   Chegar perto do mob = herói ataca sozinho, virando para ele, sem
   clicar; o mob revida em intervalos; andar para longe para tudo e
   voltar perto retoma. O corpo do mob é sólido: herói, Cauã jr e o
   clique para andar não atravessam, e o mob também não atravessa
   herói, Cauã jr, NPC nem outro mob. Dano, XP, ouro, drop e missão
   são os mesmos da antiga tela de batalha. */
const HERO_ATTACK_RANGE = 80;      // alcance do ataque automático do herói
const BOSS_ATTACK_RANGE = 96;      // chefão/golem grande: alcance maior
const MONSTER_ATTACK_RANGE = 58;   // alcance do revide do mob
const HERO_ATTACK_MS = 900;        // intervalo entre golpes do herói
const MONSTER_ATTACK_MS = 1400;    // intervalo entre golpes do mob
const COMPANION_ATTACK_MS = 1300;  // intervalo do golpe do Cauã jr
const SKILL_COOLDOWN_MS = 4000;    // recarga da habilidade da vocação
const monsterBodyRadius = (m: MonsterEnt) =>
  m.type === "guardiao" ? 38
  : MONSTERS[m.type].boss || m.type === "golem-mamaco" || m.type === "golem-pedra" ? 34
  : m.type === "orc" ? 30 : 25;
/* alcance em pixels só do andar livre; por bloco o golpe é só
   em mob num bloco vizinho cardinal (cima/baixo/esquerda/
   direita), sem alcance em pixels e sem diagonal */
const heroRangeFor = (m: MonsterEnt) =>
  MONSTERS[m.type].boss || MONSTERS[m.type].guardian || m.type === "golem-mamaco" || m.type === "golem-pedra"
    ? BOSS_ATTACK_RANGE : HERO_ATTACK_RANGE;
/* quem tem quadro nas quatro direções olha para onde anda de
   verdade (frente descendo, costas subindo): mobs da masmorra,
   o Guardião, o lobo cinza da Floresta, o Fantasma da Trilha
   (layers próprios) e os Vampiros do Oeste (folhas do ZIP nas
   quatro direções). Os de folha só de
   lado/frente mantêm o último lado subindo/descendo. Sem isto
   o lobo andava para baixo aparecendo de lado e nunca descia
   de frente nem mordia virado para o herói. */
const isVampiro = (m: MonsterEnt) => m.type.startsWith("vampiro-");
const monsterFacesAllDirs = (m: MonsterEnt) =>
  isMasmorra(m.area) || m.type === "guardiao" || m.type === "fantasma-oeste"
  || isVampiro(m)
  || (m.type === "lobo" && m.area === "floresta-paz");
const isFlorestaWolf = (m: MonsterEnt) => m.type === "lobo" && m.area === "floresta-paz";
/* alcance do revide por mob: o lobo da Floresta morde de um
   pouco mais longe (76, quase o alcance do herói) e a primeira
   mordida sai rápido — senão herói forte mata o lobo num golpe
   só antes de ele encostar, e parece que ele nunca ataca */
const monsterRangeFor = (m: MonsterEnt) =>
  m.type === "guardiao" ? MONSTER_ATTACK_RANGE + 24
    : MONSTERS[m.type].boss ? MONSTER_ATTACK_RANGE + 14
      : isFlorestaWolf(m) ? 76 : MONSTER_ATTACK_RANGE;

interface MapFloater { id: number; x: number; y: number; text: string; color: string; startedAt: number }
interface MapBurst { x: number; y: number; color: string; startedAt: number; big: boolean }
/* Buff da árvore ativo: até quando vale, quanto durava no total
   (barra verde) e o valor do nível na hora de ativar */
interface WarriorBuffState { until: number; durationMs: number; value: number }
interface MapCombat {
  targetId: number | null;
  /* último mob que o herói bateu: cercado por vários nos blocos
     vizinhos, o próximo golpe automático vai para o próximo mob
     no sentido horário, alternando os alvos em vez de focar um só */
  lastHeroHitId: number | null;
  heroNextAt: number;
  companionNextAt: number;
  skillReadyAt: number;
  attackCount: number;
  /* janela da animação de ataque do herói/Cauã jr no mapa */
  heroAttackStartedAt: number; heroAttackUntil: number; heroSkillFx: boolean;
  /* janelas do Personagem Principal levando dano e morrendo no
     mapa (quadros dano/morte da folha dele) */
  heroHurtStartedAt: number; heroHurtUntil: number;
  heroDeathStartedAt: number; heroDeathUntil: number;
  companionAttackStartedAt: number; companionAttackUntil: number;
  floaters: MapFloater[];
  bursts: MapBurst[];
  /* Árvore do Guerreiro em combate (só relógio da sessão, não
     vai para o save): cada buff de Ataque/Defesa ativo com o fim
     dele, a duração cheia (para a barra verde) e o valor do
     nível comprado na ativação; a recarga de cada um (pronta-em,
     contada só depois que o buff acaba); recarga do Último
     Suspiro passivo (90s) e próximo tick da Regeneração (5s) */
  warriorBuffs: Partial<Record<WarriorSkillId, WarriorBuffState>>;
  warriorCd: Partial<Record<WarriorSkillId, number>>;
  ultimoReadyAt: number; regenNextAt: number;
  partyStartAt: number; partyPending: boolean;
}
const freshCombat = (): MapCombat => ({
  targetId: null, lastHeroHitId: null, heroNextAt: 0, companionNextAt: 0, skillReadyAt: 0,
  attackCount: 0, heroAttackStartedAt: 0, heroAttackUntil: 0, heroSkillFx: false,
  heroHurtStartedAt: 0, heroHurtUntil: 0, heroDeathStartedAt: 0, heroDeathUntil: 0,
  companionAttackStartedAt: 0, companionAttackUntil: 0, floaters: [], bursts: [],
  warriorBuffs: {}, warriorCd: {},
  ultimoReadyAt: 0, regenNextAt: 0,
  partyStartAt: 0, partyPending: false,
});
/* NPC da vila com os recortes da folha: passeia devagar perto do
   lugar dele (Lina na rua da loja, Tom em frente à taverna, Mika na
   praça, Ancião perto do portal), para e olha para o herói quando
   ele chega perto, para conversar sem fugir da interação. */
interface NpcEnt {
  id: string; area: AreaId; x: number; y: number; dir: Dir; frame: number;
  walkDist: number;
  /** casa dele (posição do editor da trilha, se movido) */
  hx: number; hy: number;
  moving: boolean; timer: number; tx: number; ty: number;
  zone: [number, number, number, number]; speed: number;
  step: GridStep | null;
}
/* NPCs passeando ~20% mais devagar, a pedido de Cauã */
const NPC_ZONES: Record<string, { zone: [number, number, number, number]; speed: number }> = {
  /* Lume do Vilarejo da Paz: passeia no caminho de terra em
     frente às casas, perto da escada do Calabouço, sem entrar
     no gatilho dela nem sair do cercado */
  moca: { zone: [556, 478, 692, 584], speed: 36 },
  /* Pai: passeia na clareira do leste da Floresta, perto da
     borda de volta, sem entrar no caminho dos lobos */
  pai: { zone: [1240, 470, 1420, 650], speed: 36 },
  ravi: { zone: [1240, 520, 1420, 645], speed: 38 },
  mira: { zone: [720, 540, 880, 660], speed: 36 },
  tobe: { zone: [480, 660, 640, 740], speed: 34 },
  nia: { zone: [880, 600, 1040, 700], speed: 50 },
  lino: { zone: [1100, 640, 1240, 740], speed: 32 },
  anciao: { zone: [730, 392, 872, 478], speed: 34 },
  lina: { zone: [882, 548, 1012, 656], speed: 42 },
  tom: { zone: [578, 356, 688, 446], speed: 40 },
  mika: { zone: [692, 664, 846, 746], speed: 50 },
};
/* galinhas brancas ciscando nos quintais das casas e na praça
   (Vilarejo da Paz recomeçado limpo: sem galinhas por enquanto);
   as da trilha são editáveis (key = id no editor) */
const CHICKEN_SPOTS: {
  key: string; area: AreaId; x: number; y: number;
  zone: [number, number, number, number];
}[] = [
  { key: "galinha-0", area: "vila", x: 238, y: 356, zone: [176, 318, 336, 408] },
  { key: "galinha-1", area: "vila", x: 272, y: 382, zone: [176, 318, 336, 408] },
  { key: "galinha-2", area: "vila", x: 572, y: 306, zone: [498, 282, 684, 368] },
  { key: "galinha-3", area: "vila", x: 628, y: 334, zone: [498, 282, 684, 368] },
  { key: "galinha-4", area: "vila", x: 918, y: 688, zone: [852, 632, 1018, 748] },
  { key: "galinha-5", area: "vila", x: 972, y: 718, zone: [852, 632, 1018, 748] },
  { key: "galinha-6", area: "vila", x: 612, y: 972, zone: [518, 950, 724, 1038] },
  { key: "galinha-7", area: "vila", x: 666, y: 1002, zone: [518, 950, 724, 1038] },
  { key: "galinha-8", area: "vila", x: 1138, y: 966, zone: [1078, 946, 1242, 1038] },
  { key: "galinha-9", area: "vila", x: 1192, y: 1000, zone: [1078, 946, 1242, 1038] },
  { key: "galinha-10", area: "oeste", x: 1350, y: 760, zone: [1260, 720, 1460, 820] },
  { key: "galinha-11", area: "oeste", x: 1410, y: 785, zone: [1260, 720, 1460, 820] },
  { key: "galinha-12", area: "aldeia", x: 760, y: 760, zone: [660, 720, 940, 860] },
  { key: "galinha-13", area: "aldeia", x: 850, y: 790, zone: [660, 720, 940, 860] },
  { key: "galinha-14", area: "aldeia", x: 980, y: 740, zone: [900, 700, 1080, 800] },
  { key: "galinha-15", area: "campos", x: 1120, y: 830, zone: [1040, 800, 1280, 900] },
];
interface ChickenEnt {
  id: number; area: AreaId; x: number; y: number; dir: 1 | -1; moveDir: Dir;
  /** identidade no editor da trilha + casa dela */
  key: string; hx: number; hy: number;
  state: ChickenState; timer: number; phase: number;
  tx: number; ty: number; seed: number; cluckUntil: number; fleeCd: number;
  zone: [number, number, number, number]; // quintal onde ela cisca
  step: GridStep | null;
}
/* Somente quatro direções a pé: cima, baixo, esquerda e direita.
   Qualquer vetor (joystick no canto, alvo do Cauã jr, NPC olhando
   para o herói) é reduzido ao eixo dominante; nunca existe diagonal. */
const DIR_VECTOR: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

/* combate por bloco (teste tipo TibiaME): golpe acerta quem
   está num bloco vizinho cardinal de quem bate — cima, baixo,
   esquerda ou direita, não importa o lado; nada de diagonal.
   O herói vira sozinho para o mob e bate automático, e cercado
   ele alterna os alvos a cada golpe; o mob faz o mesmo, virando
   para o herói vizinho e mordendo. Fora dos blocos vizinhos,
   mob persegue/aproxima sem bater. */
const cardinalAdjacentTile = (
  ax: number, ay: number, bx: number, by: number, areaId?: AreaId,
) => Math.abs(tileSnap(ax, areaId) - tileSnap(bx, areaId))
  + Math.abs(tileSnap(ay, areaId) - tileSnap(by, areaId)) === tileSizeForArea(areaId);
/* direção de um bloco vizinho cardinal em relação a quem bate
   (para onde virar para acertar aquele mob); null se não é
   vizinho cardinal (longe, diagonal ou mesmo bloco) */
const adjacentDirOf = (
  ax: number, ay: number, bx: number, by: number, areaId?: AreaId,
): Dir | null => {
  const size = tileSizeForArea(areaId);
  const dx = tileSnap(bx, areaId) - tileSnap(ax, areaId);
  const dy = tileSnap(by, areaId) - tileSnap(ay, areaId);
  if (dx === size && dy === 0) return "right";
  if (dx === -size && dy === 0) return "left";
  if (dy === size && dx === 0) return "down";
  if (dy === -size && dx === 0) return "up";
  return null;
};
/* ordem horária dos lados, para alternar o alvo cercado */
const CLOCKWISE_DIRS: Dir[] = ["up", "right", "down", "left"];

function dirFromVector(mx: number, my: number): Dir {
  if (Math.abs(mx) >= Math.abs(my)) return mx < 0 ? "left" : "right";
  return my < 0 ? "up" : "down";
}

/* Eixo dominante com trava (histerese): empurrando o joystick
   perto da diagonal perfeita, o eixo em que o herói já está
   andando continua valendo até o outro eixo passar dele com
   folga de 18% — sem isso, qualquer tremidinha do dedo trocava
   cima<->lado quadro a quadro e parecia andar em diagonal.
   Só existe direção cardinal: o vetor sempre vira UMA das
   quatro, nunca as duas ao mesmo tempo. */
function dominantDir(mx: number, my: number, current: Dir): Dir {
  const ax = Math.abs(mx);
  const ay = Math.abs(my);
  const horizontal: Dir = mx < 0 ? "left" : "right";
  const vertical: Dir = my < 0 ? "up" : "down";
  if (current === "left" || current === "right") {
    if (ax >= ay * 0.82) return horizontal;
    return vertical;
  }
  if (ay >= ax * 0.82) return vertical;
  return horizontal;
}

/* Direções cardinais que aproximam de um alvo, da mais útil para a
   menos útil. Serve para NPCs, Cauã jr, monstros e galinhas
   contornarem um obstáculo sem cortar na diagonal: um eixo de cada
   vez, nunca os dois no mesmo quadro. Com `current`, o eixo em que
   já está andando fica travado até alinhar com o alvo ou o outro
   eixo passar dele com folga (24px) — perto da diagonal perfeita
   ninguém fica alternando de direção quadro a quadro (o tremor que
   parecia andar em oito direções). */
function cardinalDirsToward(dx: number, dy: number, current?: Dir): Dir[] {
  const horizontal: Dir = dx < 0 ? "left" : "right";
  const vertical: Dir = dy < 0 ? "up" : "down";
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (current === horizontal && ax > 4 && ay <= ax + 24) {
    return [horizontal, vertical];
  }
  if (current === vertical && ay > 4 && ax <= ay + 24) {
    return [vertical, horizontal];
  }
  return ax >= ay ? [horizontal, vertical] : [vertical, horizontal];
}

/* Eixo dominante puro, sem trava nem folga: a direção cardinal do
   maior componente primeiro. É como o lobo da Floresta encara o
   herói para morder (o avanço da mordida sai só nesse eixo). */
function dominantCardinalDirs(dx: number, dy: number): Dir[] {
  const horizontal: Dir = dx < 0 ? "left" : "right";
  const vertical: Dir = dy < 0 ? "up" : "down";
  return Math.abs(dx) >= Math.abs(dy)
    ? [horizontal, vertical]
    : [vertical, horizontal];
}

/* Direção da perseguição do lobo da Floresta: começa pelo eixo
   dominante e fica travada nesse eixo até alinhar com o herói
   (restando no máximo 3px nesse eixo) — só aí vira para o outro
   eixo, que também trava. Sem isso, reavaliar o eixo dominante a
   cada quadro (ou com folga curta) fazia o caminho virar uma
   escadinha que parecia diagonal. Se o herói passar para o outro
   lado do eixo travado, reavalia pelo eixo dominante na hora. */
function wolfChaseDirs(dx: number, dy: number, locked: Dir | null): Dir[] {
  const dominant = dominantCardinalDirs(dx, dy);
  if (!locked) return dominant;
  const horizontal: Dir = dx < 0 ? "left" : "right";
  const vertical: Dir = dy < 0 ? "up" : "down";
  if ((locked === "left" || locked === "right")
    && locked === horizontal && Math.abs(dx) > 3) {
    return [locked, vertical];
  }
  if ((locked === "up" || locked === "down")
    && locked === vertical && Math.abs(dy) > 3) {
    return [locked, horizontal];
  }
  return dominant;
}

const OPPOSITE_DIR: Record<Dir, Dir> = {
  up: "down", down: "up", left: "right", right: "left",
};

const KEY_DIR: Record<string, Dir> = {
  w: "up", arrowup: "up",
  s: "down", arrowdown: "down",
  a: "left", arrowleft: "left",
  d: "right", arrowright: "right",
};

/* Curva de nível progressiva (balanceamento pedido por Cauã:
   estava upando rápido demais). Antes era linear e barata
   (40 + 35 por nível: 3 slimes já davam nível 2 e a quest dos
   20 slimes jogava direto pro nível 5). Agora cada nível pede
   mais que o anterior de forma crescente (75, 139, 221, 321,
   439...): os 20 slimes + recompensa da Lume levam ao nível 3,
   e os níveis altos pedem bem mais abates. Quem já tem nível
   não perde nada: nível e XP atual ficam como estão, só o
   próximo nível fica mais longe. */
const xpNext = (level: number) => {
  const n = Math.max(0, level - 1);
  return 75 + n * 55 + n * n * 9;
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const irand = (a: number, b: number) => Math.floor(rand(a, b + 1));

/** Linha da quest da Lume para o pergaminho, ao lado do
    objetivo do Ancião (as duas missões andam juntas, sem uma
    apagar a outra): null quando ela ainda não foi aceita ou
    já foi concluída. */
function mocaObjective(p: Progress): string | null {
  if ((p.mocaQuest ?? 0) === 1) {
    const kills = Math.min(p.mocaSlimes ?? 0, MOCA_SLIME_GOAL);
    return kills >= MOCA_SLIME_GOAL
      ? `Quest da Lume: slimes ${kills}/${MOCA_SLIME_GOAL} — volte a ela no Vilarejo da Paz e entregue!`
      : `Quest da Lume: mate slimes fora do cercado (${kills}/${MOCA_SLIME_GOAL})`;
  }
  /* segunda quest dela, depois de entregar a dos slimes */
  if ((p.mocaQuest ?? 0) >= 2) {
    const flowerStage = p.mocaFlowerQuest ?? 0;
    if (flowerStage === 0) {
      return "Nova quest da Lume no Vilarejo da Paz: fale com ela para catar flores";
    }
    if (flowerStage === 1) {
      const blue = Math.min(p.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL);
      const yellow = Math.min(p.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL);
      return blue >= MOCA_FLOWER_GOAL && yellow >= MOCA_FLOWER_GOAL
        ? `Quest da Lume: flores azuis ${blue}/${MOCA_FLOWER_GOAL} e amarelas ${yellow}/${MOCA_FLOWER_GOAL} — volte a ela e entregue!`
        : `Quest da Lume: cate flores no campo do Vilarejo da Paz — azuis ${blue}/${MOCA_FLOWER_GOAL}, amarelas ${yellow}/${MOCA_FLOWER_GOAL}`;
    }
  }
  return null;
}

/** Linha da quest do Pai para o pergaminho, ao lado das
    outras: null quando ainda não foi aceita ou já entregue. */
function paiObjective(p: Progress): string | null {
  if ((p.paiQuest ?? 0) !== 1) return null;
  const pelts = Math.min(p.paiPelts ?? 0, PAI_PELT_GOAL);
  return pelts >= PAI_PELT_GOAL
    ? `Quest do Pai: peles de lobo ${pelts}/${PAI_PELT_GOAL} — volte a ele na Floresta e entregue!`
    : `Quest do Pai: pegue peles dos lobos da Floresta (${pelts}/${PAI_PELT_GOAL})`;
}

/** Linha da cadeia da trilha para o pergaminho: mostra só o
    passo atual (Ravi -> Mira -> Lino), com contadores. */
function trilhaObjective(p: Progress): string | null {
  if ((p.raviQuest ?? 0) === 1) {
    const done = (p.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (p.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (p.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL;
    return done
      ? "Trilha do Explorador completa — volte ao Ravi no Oeste e entregue!"
      : `Quest do Ravi: slimes ${Math.min(p.raviSlimes ?? 0, RAVI_SLIME_GOAL)}/${RAVI_SLIME_GOAL} · lobos ${Math.min(p.raviWolves ?? 0, RAVI_WOLF_GOAL)}/${RAVI_WOLF_GOAL} · goblins ${Math.min(p.raviGoblins ?? 0, RAVI_GOBLIN_GOAL)}/${RAVI_GOBLIN_GOAL} (abra o baú a oeste!)`;
  }
  if ((p.raviQuest ?? 0) >= 2 && (p.miraQuest ?? 0) === 0) {
    return "Nova quest: atravesse a borda esquerda do Oeste até a Aldeia do Rio e fale com a Mira";
  }
  if ((p.miraQuest ?? 0) === 1) {
    const done = (p.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (p.miraSlimes ?? 0) >= MIRA_SLIME_GOAL;
    return done
      ? "Aldeia defendida — volte à Mira e entregue!"
      : `Quest da Mira: goblins ${Math.min(p.miraGoblins ?? 0, MIRA_GOBLIN_GOAL)}/${MIRA_GOBLIN_GOAL} · slimes ${Math.min(p.miraSlimes ?? 0, MIRA_SLIME_GOAL)}/${MIRA_SLIME_GOAL} nos arredores da Aldeia do Rio`;
  }
  if ((p.miraQuest ?? 0) >= 2 && (p.linoQuest ?? 0) === 0) {
    return "Nova quest: suba aos Campos Dourados (borda de cima do Oeste) e fale com o Sábio Lino";
  }
  if ((p.linoQuest ?? 0) === 1) {
    const done = (p.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL && !!p.camposChest;
    return done
      ? "Tesouro dos Campos conquistado — volte ao Sábio Lino e entregue!"
      : `Quest do Lino: esqueletos ${Math.min(p.linoSkeletons ?? 0, LINO_SKELETON_GOAL)}/${LINO_SKELETON_GOAL} · baú dos Campos ${p.camposChest ? "aberto ✓" : "fechado (ao norte)"}`;
  }
  if ((p.linoQuest ?? 0) >= 2) return "Trilha completa: Oeste, Aldeia do Rio e Campos Dourados em paz!";
  return null;
}

function objective(p: Progress): string {
  /* Jogador novo (ainda sem falar com o Ancião): o objetivo é
     a primeira quest da Lume, porque o portal do Vilarejo da
     Paz para a praça só libera depois de entregar os 20
     slimes. Depois disso vale a cadeia do Ancião, sem mudar
     etapas; a quest da Lume também aparece em linha própria
     no pergaminho e no Diário de Missões (mocaObjective). */
  if (p.quest === 0 && (p.mocaQuest ?? 0) < 2) {
    const kills = Math.min(p.mocaSlimes ?? 0, MOCA_SLIME_GOAL);
    if ((p.mocaQuest ?? 0) === 0) return "Fale com a Lume no Vilarejo da Paz e pegue a primeira quest: Mate 20 slimes";
    return kills >= MOCA_SLIME_GOAL
      ? "Entregue a quest dos 20 slimes para a Lume e libere o portal para a Vila do Amanhecer"
      : `Mate slimes fora do cercado do Vilarejo da Paz (${kills}/${MOCA_SLIME_GOAL}) e entregue para a Lume`;
  }
  switch (p.quest) {
    case 0: return "Fale com o Ancião Teobaldo na praça da vila";
    case 1: return `Colete ervas douradas na Floresta Verde (${Math.min(p.herbsQuest, 3)}/3) — atravesse a ponte a leste`;
    case 2: return "Entregue as ervas ao Ancião Teobaldo";
    case 3: return `Derrote monstros na Floresta Verde (${Math.min(p.questKills, 3)}/3)`;
    case 4: return "Volte ao Ancião Teobaldo e conte a vitória";
    case 5: return `Colete cristais na Caverna do Cristal (${Math.min(p.crystalsQuest, 3)}/3) — entrada ao norte da floresta`;
    case 6: return "Derrote o Golem de Cristal no fundo da caverna";
    case 7: return "Volte ao Ancião Teobaldo para a recompensa final";
    default: return "O Vale do Amanhecer está em paz. Explore, batalhe e suba de nível!";
  }
}

/* ---------------- diário de missões (etapas reais do save) ---------------- */

interface QuestDef {
  title: string; giver: string; stages: number[];
  describe: (p: Progress) => string;
  progressText: (p: Progress) => string | null;
  reward: string;
}
const QUESTS: QuestDef[] = [
  {
    title: "O chamado do Ancião", giver: "Ancião Teobaldo · Praça da Vila", stages: [0],
    describe: () => "Fale com o Ancião Teobaldo na praça da vila, perto do portal.",
    progressText: () => null, reward: "Nova missão: Ervas Douradas",
  },
  {
    title: "Ervas Douradas", giver: "Ancião Teobaldo · Floresta Verde", stages: [1, 2],
    describe: (p) => p.quest === 2
      ? "Você juntou as ervas! Entregue as 3 ao Ancião Teobaldo na praça."
      : "Colete 3 ervas douradas na Floresta Verde, atravessando a ponte a leste da vila.",
    progressText: (p) => p.quest === 2 ? "Entregar 3/3 ervas" : `Ervas coletadas: ${Math.min(p.herbsQuest, 3)}/3`,
    reward: "+30 de ouro",
  },
  {
    title: "Monstros da Floresta", giver: "Ancião Teobaldo · Floresta Verde", stages: [3, 4],
    describe: (p) => p.quest === 4
      ? "Floresta limpa! Volte ao Ancião Teobaldo e conte a vitória."
      : "Derrote 3 monstros na Floresta Verde para proteger os viajantes.",
    progressText: (p) => p.quest === 4 ? "Monstros derrotados: 3/3" : `Monstros derrotados: ${Math.min(p.questKills, 3)}/3`,
    reward: "+40 de ouro e +2 poções",
  },
  {
    title: "Cristais da Caverna", giver: "Ancião Teobaldo · Caverna do Cristal", stages: [5],
    describe: () => "Colete 3 cristais roxos na Caverna do Cristal, ao norte da Floresta Verde.",
    progressText: (p) => `Cristais coletados: ${Math.min(p.crystalsQuest, 3)}/3`,
    reward: "Desperta o Golem de Cristal",
  },
  {
    title: "O Golem de Cristal", giver: "Chefão · Fundo da Caverna", stages: [6],
    describe: (p) => p.bossDefeated
      ? "O Golem caiu! Volte ao Ancião Teobaldo."
      : "Derrote o Golem de Cristal no fundo da caverna. Descanse e leve poções!",
    progressText: (p) => p.bossDefeated ? "Chefão derrotado" : "Chefão vivo",
    reward: "O Vale em paz",
  },
  {
    title: "Recompensa Final", giver: "Ancião Teobaldo · Praça da Vila", stages: [7],
    describe: () => "Entregue os 3 cristais ao Ancião Teobaldo e receba a recompensa final.",
    progressText: () => "Entregar 3/3 cristais",
    reward: "+150 de ouro e +3 poções",
  },
];
function questStatus(p: Progress, index: number): "ativa" | "concluida" | "bloqueada" {
  const q = QUESTS[index];
  if (!q) return "bloqueada";
  if (p.quest >= 8) return "concluida";
  if (q.stages.includes(p.quest)) return "ativa";
  const lastStage = q.stages[q.stages.length - 1] ?? 0;
  return p.quest > lastStage ? "concluida" : "bloqueada";
}

type SidePanel = "personagem" | "menu" | "config" | "missoes";
type HeroPage = "lista" | "status" | "atributos" | "habilidades" | "montaria" | "conquistas";
/* gridMovement: movimento por bloco tipo TibiaME, aplicado no
   teste a pedido de Cauã (relatório do vídeo didático): Idle/Walk
   com facing da última direção, eixo dominante sem diagonal,
   bloco trava a entrada até chegar no centro, parede só vira o
   personagem (sem andar no lugar), colisão na linha dos pés e
   Y-Sort pela base. Fica sempre ligado neste teste — o andar
   livre antigo (com deslize de lado na parede, que parecia
   diagonal) não volta mais pelo OPTION.
*/
/* compoundTreeTest: primeiro teste de objeto composto (uma
   árvore completa na Região Oeste, tronco-base + copa filha,
   ver compound.ts) — começa ligado; desligando no OPTION volta
   a árvore antiga no mesmo lugar, com a colisão antiga dela.
   Só neste aparelho, fora do save. */
interface GameSettings { sound: boolean; vibration: boolean; reduceMotion: boolean; gridMovement: boolean; compoundTreeTest: boolean }
const loadSettings = (): GameSettings => {
  try {
    const raw = JSON.parse(localStorage.getItem("vale-do-amanhecer:v3:settings") ?? "{}") as Partial<GameSettings>;
    return { sound: raw.sound !== false, vibration: raw.vibration !== false, reduceMotion: raw.reduceMotion === true, gridMovement: true, compoundTreeTest: raw.compoundTreeTest !== false };
  } catch { return { sound: true, vibration: true, reduceMotion: false, gridMovement: true, compoundTreeTest: true }; }
};

/* Editor manual de objetos compostos (teste, Região Oeste):
   posições X/Y da pedra ID 2660 e da árvore compostas, salvas
   neste aparelho junto com a área (fora do save do personagem,
   igual às configurações). Sem edição salva, valem as posições
   originais de compound.ts. */
const COMPOUND_EDITOR_KEY = "vale-editor-objetos";
const loadCompoundPlacements = (): CompoundPlacements => {
  const fallback = (): CompoundPlacements => ({
    arvore: { ...COMPOUND_DEFAULT_PLACEMENTS.arvore },
    pedra: { ...COMPOUND_DEFAULT_PLACEMENTS.pedra },
  });
  try {
    const raw = JSON.parse(localStorage.getItem(COMPOUND_EDITOR_KEY) ?? "null") as {
      area?: string;
      placements?: Partial<Record<CompoundObjectId, { x?: unknown; y?: unknown; removed?: unknown }>>;
    } | null;
    if (!raw || raw.area !== "oeste" || !raw.placements) return fallback();
    const read = (id: CompoundObjectId) => {
      const p = raw.placements?.[id];
      const d = COMPOUND_DEFAULT_PLACEMENTS[id];
      return {
        x: typeof p?.x === "number" && Number.isFinite(p.x) ? Math.round(p.x) : d.x,
        y: typeof p?.y === "number" && Number.isFinite(p.y) ? Math.round(p.y) : d.y,
        removed: p?.removed === true,
      };
    };
    return { arvore: read("arvore"), pedra: read("pedra") };
  } catch { return fallback(); }
};
const saveCompoundPlacements = (placements: CompoundPlacements) => {
  try {
    localStorage.setItem(COMPOUND_EDITOR_KEY, JSON.stringify({ area: "oeste", placements }));
  } catch { /* sem salvar neste aparelho */ }
};

/* Editor completo da trilha (teste): edições de Oeste/Aldeia/
   Campos salvas neste aparelho, fora do save do personagem —
   objeto movido/apagado, objeto adicionado pelo catálogo e
   terreno pintado, tudo com área e X/Y. A pedido de Cauã
   (2026-12-15) as três áreas do centro-oeste abrem limpas, só
   com o chão (grama/caminho): sem nada salvo, e também na
   primeira abertura depois desta mudança (save antigo sem o
   campo "cleared" migra para limpo, mantendo só a pintura de
   terreno, que é chão). "Restaurar original" no editor volta
   tudo e grava cleared=false, então não limpa de novo sozinho.
   Leitura defensiva: dado torto é ignorado item a item, nunca
   quebra o jogo nem o save. */
const TRAIL_EDITOR_KEY = "vale-editor-trilha";
const TRAIL_CATALOG_KINDS = new Set<string>(TRAIL_CATALOG.map((c) => c.kind));
const loadTrailEdits = (): TrailEdits => {
  const out = clearedTrailEdits();
  try {
    const raw = JSON.parse(localStorage.getItem(TRAIL_EDITOR_KEY) ?? "null") as {
      overrides?: Record<string, { x?: unknown; y?: unknown; removed?: unknown }>;
      added?: { id?: unknown; area?: unknown; kind?: unknown; x?: unknown; y?: unknown }[];
      terrain?: Record<string, unknown>;
      cleared?: unknown;
    } | null;
    if (!raw) return out;
    /* save de antes da limpeza: limpa agora (só o chão), sem
       apagar a pintura de terreno; objeto movido/adicionado
       de antes sai junto, que é o pedido — restaurar o
       original pelo editor traz o mapa de volta */
    const migratingToCleared = typeof raw.cleared !== "boolean";
    out.cleared = migratingToCleared ? true : raw.cleared === true;
    if (migratingToCleared) {
      out.terrain = normalizeTrailTerrain(raw.terrain ?? {});
      return out;
    }
    const num = (v: unknown) => typeof v === "number" && Number.isFinite(v)
      ? Math.max(0, Math.min(1600, Math.round(v))) : null;
    for (const [id, o] of Object.entries(raw.overrides ?? {})) {
      const x = num(o?.x); const y = num(o?.y);
      if (x === null || y === null || id.length > 80) continue;
      out.overrides[id] = { x, y, removed: o?.removed === true };
    }
    for (const a of raw.added ?? []) {
      const x = num(a?.x); const y = num(a?.y);
      if (typeof a?.id !== "string" || a.id.length > 80 || x === null || y === null) continue;
      if (!isTrailArea(String(a.area)) || !TRAIL_CATALOG_KINDS.has(String(a.kind))) continue;
      out.added.push({
        id: a.id, area: a.area as TrailAreaId,
        kind: a.kind as TrailCatalogKind, x, y,
      });
      if (out.added.length >= 400) break;
    }
    /* pintura de terreno no bloco 64 do movimento; a antiga
       de 40 migra na leitura (ver trail-editor.ts) */
    out.terrain = normalizeTrailTerrain(raw.terrain ?? {});
    return out;
  } catch { return out; }
};
const saveTrailEdits = (edits: TrailEdits) => {
  try {
    localStorage.setItem(TRAIL_EDITOR_KEY, JSON.stringify(edits));
  } catch { /* sem salvar neste aparelho */ }
};

/* ---------------- sprites em canvas (prévia, batalha, inventário) ---------------- */

function HeroSprite({ app, size = 110, dir = "down", weaponId, equipped, attacking, identity, beard, apron, small, goldenAnim, goldenAnimAt, goldenLoop, coelhoAnim, coelhoAnimAt, prateadoAnim, prateadoAnimAt, criadorAnim, criadorAnimAt, sombrioAnim, sombrioAnimAt, principalAnim, principalAnimAt, cycleDirections }: {
  app: Appearance; size?: number; dir?: Dir; weaponId?: string;
  equipped?: Record<EquipSlot, string | null>; attacking?: boolean;
  identity?: string; beard?: boolean; apron?: boolean; small?: boolean;
  /** animação recortada do Guerreiro Dourado (soco, chute, aura...) */
  goldenAnim?: GoldenAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  goldenAnimAt?: number;
  /** repete a animação com pausa (prévia da criação) */
  goldenLoop?: boolean;
  /** animação recortada do Coelho Sombrio (ataque, asas, retrato) */
  coelhoAnim?: CoelhoAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  coelhoAnimAt?: number;
  /** animação recortada do Casaco Prateado (ataque, aura azul, dano...) */
  prateadoAnim?: PrateadoAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  prateadoAnimAt?: number;
  /** animação recortada do Traje do Criador (ataque, vórtice azul, dano...) */
  criadorAnim?: CriadorAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  criadorAnimAt?: number;
  /** animação recortada do Manto Sombrio (ataque roxo, chama roxa, dano...) */
  sombrioAnim?: SombrioAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  sombrioAnimAt?: number;
  /** animação recortada do Personagem Principal (espadinha azul, dano, morte...) */
  principalAnim?: PrincipalAnim;
  /** Date.now() de quando a animação começou (ex.: equipar no Status) */
  principalAnimAt?: number;
  /** prévia andando nas quatro direções (trajes recortados no Status) */
  cycleDirections?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const attackStart = useRef(0);
  const goldenStart = useRef(0);
  const coelhoStart = useRef(0);
  const prateadoStart = useRef(0);
  const criadorStart = useRef(0);
  const sombrioStart = useRef(0);
  const principalStart = useRef(0);
  useEffect(() => { if (attacking) attackStart.current = performance.now(); }, [attacking]);
  useEffect(() => { goldenStart.current = performance.now(); }, [goldenAnim, goldenAnimAt]);
  useEffect(() => { coelhoStart.current = performance.now(); }, [coelhoAnim, coelhoAnimAt]);
  useEffect(() => { prateadoStart.current = performance.now(); }, [prateadoAnim, prateadoAnimAt]);
  useEffect(() => { criadorStart.current = performance.now(); }, [criadorAnim, criadorAnimAt]);
  useEffect(() => { sombrioStart.current = performance.now(); }, [sombrioAnim, sombrioAnimAt]);
  useEffect(() => { principalStart.current = performance.now(); }, [principalAnim, principalAnimAt]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const tick = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      const attack = attacking ? Math.min(1, (now - attackStart.current) / 460) : 0;
      /* progresso da animação recortada do Guerreiro Dourado: toca uma
         vez e volta ao parado (aura/parado seguem em ciclo) */
      let anim: GoldenAnim | undefined;
      let animProgress = 0;
      if (goldenAnim && app.style === "dourado") {
        const seconds = GOLDEN_ANIM_SECONDS[goldenAnim] ?? 0.8;
        const elapsed = goldenAnimAt
          ? (Date.now() - goldenAnimAt) / 1000
          : (now - goldenStart.current) / 1000;
        if (goldenLoop) {
          anim = goldenAnim;
          animProgress = Math.min(1, (elapsed % (seconds + 0.9)) / seconds);
        } else if (goldenAnim === "aura" || goldenAnim === "parado" || elapsed <= seconds + 0.05) {
          anim = goldenAnim;
          animProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* animação recortada do Coelho Sombrio: com coelhoAnimAt toca
         uma vez e volta ao parado/prévia (equipar no Status); sem ele
         repete enquanto durar o estado (asas na vitória da batalha) */
      let cAnim: CoelhoAnim | undefined;
      let cProgress = 0;
      if (coelhoAnim && app.style === "coelho") {
        const seconds = COELHO_ANIM_SECONDS[coelhoAnim];
        const elapsed = coelhoAnimAt
          ? (Date.now() - coelhoAnimAt) / 1000
          : (now - coelhoStart.current) / 1000;
        if (!coelhoAnimAt) {
          cAnim = coelhoAnim;
          cProgress = (elapsed % seconds) / seconds;
        } else if (elapsed <= seconds + 0.05) {
          cAnim = coelhoAnim;
          cProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* animação recortada do Casaco Prateado: com prateadoAnimAt
         toca uma vez e volta ao parado/prévia (equipar no Status);
         sem ele repete enquanto durar o estado (vitória, sentado),
         menos o morrendo, que toca uma vez e fica caído no último
         quadro da folha */
      let pAnim: PrateadoAnim | undefined;
      let pProgress = 0;
      if (prateadoAnim && app.style === "prateado") {
        const seconds = PRATEADO_ANIM_SECONDS[prateadoAnim];
        const elapsed = prateadoAnimAt
          ? (Date.now() - prateadoAnimAt) / 1000
          : (now - prateadoStart.current) / 1000;
        if (!prateadoAnimAt && prateadoAnim !== "morrendo") {
          pAnim = prateadoAnim;
          pProgress = (elapsed % seconds) / seconds;
        } else if (elapsed <= seconds + 0.05 || prateadoAnim === "morrendo") {
          pAnim = prateadoAnim;
          pProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* animação recortada do Traje do Criador: igual à do Casaco
         Prateado (com criadorAnimAt toca uma vez e volta ao
         parado/prévia; sem ele repete, menos o morrendo) */
      let crAnim: CriadorAnim | undefined;
      let crProgress = 0;
      if (criadorAnim && app.style === "criador") {
        const seconds = CRIADOR_ANIM_SECONDS[criadorAnim];
        const elapsed = criadorAnimAt
          ? (Date.now() - criadorAnimAt) / 1000
          : (now - criadorStart.current) / 1000;
        if (!criadorAnimAt && criadorAnim !== "morrendo") {
          crAnim = criadorAnim;
          crProgress = (elapsed % seconds) / seconds;
        } else if (elapsed <= seconds + 0.05 || criadorAnim === "morrendo") {
          crAnim = criadorAnim;
          crProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* animação recortada do Manto Sombrio: igual à do Traje do
         Criador (com sombrioAnimAt toca uma vez e volta ao
         parado/prévia; sem ele repete, menos o morrendo) */
      let sAnim: SombrioAnim | undefined;
      let sProgress = 0;
      if (sombrioAnim && app.style === "sombrio") {
        const seconds = SOMBRIO_ANIM_SECONDS[sombrioAnim];
        const elapsed = sombrioAnimAt
          ? (Date.now() - sombrioAnimAt) / 1000
          : (now - sombrioStart.current) / 1000;
        if (!sombrioAnimAt && sombrioAnim !== "morrendo") {
          sAnim = sombrioAnim;
          sProgress = (elapsed % seconds) / seconds;
        } else if (elapsed <= seconds + 0.05 || sombrioAnim === "morrendo") {
          sAnim = sombrioAnim;
          sProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* animação recortada do Personagem Principal: igual à do
         Manto Sombrio (com principalAnimAt toca uma vez e volta
         ao parado/prévia; sem ele repete, menos o morrendo) */
      let prAnim: PrincipalAnim | undefined;
      let prProgress = 0;
      if (principalAnim && usesPrincipalAnim(app.style)) {
        const seconds = PRINCIPAL_ANIM_SECONDS[principalAnim];
        const elapsed = principalAnimAt
          ? (Date.now() - principalAnimAt) / 1000
          : (now - principalStart.current) / 1000;
        if (!principalAnimAt && principalAnim !== "morrendo") {
          prAnim = principalAnim;
          prProgress = (elapsed % seconds) / seconds;
        } else if (elapsed <= seconds + 0.05 || principalAnim === "morrendo") {
          prAnim = principalAnim;
          prProgress = Math.min(1, elapsed / seconds);
        }
      }
      /* prévia do traje recortado andando nas quatro direções:
         baixo, direita, cima e esquerda, um pouco em cada uma */
      const cycling = !!cycleDirections && (usesPrincipalAnim(app.style) || app.style === "base" || app.style === "coelho" || app.style === "prateado" || app.style === "criador" || app.style === "sombrio") && !cAnim && !pAnim && !crAnim && !sAnim && !prAnim;
      const cycleDirs: Dir[] = ["down", "right", "up", "left"];
      const cycleDir = cycling
        ? cycleDirs[Math.floor(now / 1150) % cycleDirs.length] ?? "down"
        : dir;
      /* mesma escala para todo mundo: sprite de ~66 pixels de grade,
         a 40% do tamanho GegX grande, como no mapa */
      drawPerson(ctx, c.width / 2, c.height - 3, (size / 75) * CHAR_SPRITE_SCALE, app, cycleDir,
        cycling ? (now / 1000) * HERO_WALK_FRAME_RATE : 0, cycling, {
        weaponId: weaponId ?? equipped?.arma ?? undefined,
        armorId: equipped?.armadura ?? undefined,
        helmetId: equipped?.elmo ?? undefined,
        shieldId: equipped?.escudo ?? undefined,
        bootsId: equipped?.botas ?? undefined,
        identity, beard, apron, small,
        time: now / 1000,
        attack,
        goldenAnim: anim,
        goldenProgress: animProgress,
        coelhoAnim: cAnim,
        coelhoProgress: cProgress,
        prateadoAnim: pAnim,
        prateadoProgress: pProgress,
        criadorAnim: crAnim,
        criadorProgress: crProgress,
        sombrioAnim: sAnim,
        sombrioProgress: sProgress,
        principalAnim: prAnim,
        principalProgress: prProgress,
        /* prévia a pé é andando, sem corrida/poeira/inclinação */
        run: 0,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [app, size, dir, weaponId, equipped, attacking, identity, beard, apron, small, goldenAnim, goldenAnimAt, goldenLoop, coelhoAnim, coelhoAnimAt, prateadoAnim, prateadoAnimAt, criadorAnim, criadorAnimAt, sombrioAnim, sombrioAnimAt, principalAnim, principalAnimAt, cycleDirections]);
  /* largura/altura/min/max travados no tamanho do canvas e
     flex:none: o sprite nunca é espremido nem esticado pelo
     contêiner (slot estreito da seleção, caixinha do meio da
     armadura, Status...) — proporção sempre original, e quem
     chama posiciona a caixinha com largura/altura fixas iguais
     às do canvas quando ele transborda transparente */
  return <canvas ref={ref} width={size} height={size}
    style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none" }}
    className="block max-w-none shrink-0" aria-hidden="true" />;
}

/* Caixinha de prévia do personagem: o canvas do HeroSprite é
   quadrado e o personagem ocupa a parte de baixo dele (o resto é
   transparente), então a caixa recorta esse vazio e o personagem
   aparece grande e centralizado, sempre na proporção original —
   sem esticar nem espremer. A caixa interna tem largura/altura
   fixas iguais às do canvas, igual à seleção e à armadura. */
function HeroPreviewBox({ width, height, size, children }: {
  width: number; height: number; size: number; children: ReactNode;
}) {
  return (
    <span className="relative block shrink-0 overflow-hidden" style={{ width, height }}>
      <span className="pointer-events-none absolute bottom-0 left-1/2 block -translate-x-1/2"
        style={{ width: size, height: size }}>
        {children}
      </span>
    </span>
  );
}

/* Retrato recortado da máscara do Coelho Sombrio (quadros da folha),
   para o Status. Só o recorte, sem redesenho. */
function CoelhoPortrait({ size = 44 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const tick = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      drawCoelhoPortrait(ctx, c.width / 2, c.height / 2, size - 4, Math.floor(now / 900));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none" }} className="block shrink-0" aria-hidden="true" />;
}

/* Retrato emoldurado do NPC recortado da folha (diálogos e loja
   da Lina), sem a plaquinha com o nome. */
function NpcPortrait({ id, size = 76 }: { id: NpcArtId; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      drawNpcPortrait(ctx, id, c.width / 2, c.height / 2, size - 4);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, size]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none" }} className="block shrink-0" aria-hidden="true" />;
}

/* Ícone da Raposa de Fogo (recorte parado da folha) para o menu
   Herói e o botão rápido do mapa. */
function MountIcon({ size = 44 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const tick = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      drawMountFrame(ctx, Math.floor(now / 650) % 2 === 0 ? "parado_0" : "parado_1",
        c.width / 2, c.height - 2, c.height - 5);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none" }} className="block shrink-0" aria-hidden="true" />;
}

/* Prévia da Montaria no menu Herói: o herói atual sentado na
   Raposa de Fogo, girando pelas quatro direções e correndo de
   lado, com os recortes da folha. */
function MountPreview({ hero }: { hero: Hero }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const tick = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      const phases: { dir: Dir; moving: boolean; run: number }[] = [
        { dir: "right", moving: true, run: 1 },
        { dir: "up", moving: true, run: 0.2 },
        { dir: "left", moving: true, run: 0.2 },
        { dir: "down", moving: true, run: 0.2 },
        { dir: "right", moving: false, run: 0 },
      ];
      const phase = phases[Math.floor(now / 1700) % phases.length] ?? phases[0]!;
      drawMount(ctx, c.width / 2, c.height - 12, 1.62, phase.dir,
          (now / 1000) * 8.5, phase.moving, {
            time: now / 1000,
            run: phase.run,
            drawRider: (rx, ry, ru, rdir) => drawPerson(ctx, rx, ry, ru, hero, rdir, 0, false, {
              weaponId: hero.equipped?.arma ?? undefined,
              armorId: hero.equipped?.armadura ?? undefined,
              helmetId: hero.equipped?.elmo ?? undefined,
              shieldId: hero.equipped?.escudo ?? undefined,
              bootsId: hero.equipped?.botas ?? undefined,
              time: now / 1000,
              hideShadow: true,
            }),
        });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hero]);
  return (
    <canvas ref={ref} width={300} height={205} role="img"
      aria-label={`${hero.name} sentado na Raposa de Fogo`}
      style={{ width: "min(300px, 100%)", height: "auto" }} />
  );
}

function ItemIcon({ kind, size = 44 }: { kind: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    drawItemIcon(ctx, kind, size);
  }, [kind, size]);
  /* Itens recortados das fotos de Cauã, como estão, em todos os
     lugares do item (bags, equipamentos, loja, batalha): Espada
     de Gelo, clava, anel roxo e as poções de vida e de mana */
  const cutoutUrl = kind === "espada-gelo" ? espadaGeloUrl
    : kind === "clava" ? clavaUrl
    : kind === "anel-roxo" ? anelRoxoUrl
    : kind === "escudo-explorador" ? escudoExploradorUrl
    : kind === "colar-explorador" ? colarExploradorUrl
    : kind === "elmo-explorador" ? elmoExploradorUrl
    : kind === "armadura-explorador" ? armaduraExploradorUrl
    : kind === "pocao" ? pocaoVidaUrl
    : kind === "pocao-mana" ? pocaoManaUrl
    : null;
  if (cutoutUrl) {
    return <img src={cutoutUrl} alt="" aria-hidden="true" width={size} height={size}
      style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none", imageRendering: "pixelated" }}
      className="block shrink-0 object-contain" />;
  }
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, minWidth: size, minHeight: size, maxWidth: "none", maxHeight: "none", flex: "none" }} className="block shrink-0" aria-hidden="true" />;
}

/** Etiqueta da raridade: nome na cor dela sobre fundo escuro,
    legível tanto nos painéis claros quanto nos escuros. */
function RarityBadge({ rarity, className = "" }: { rarity: Rarity; className?: string }) {
  const def = RARITY_BY_ID[rarity];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${className}`}
      style={{ color: def.color, borderColor: def.color, backgroundColor: "#241a10" }}>
      {def.label}
    </span>
  );
}

/** Chances de drop de armas e armaduras, do jeito que o jogo
    rola: chance de cair equipamento e, caindo, a % de cada
    raridade. Aparece na loja da Lina e nas Configurações. */
function DropChancesPanel() {
  const order: DropTier[] = ["comum", "forte", "masmorra", "elite", "chefe", "guardiao"];
  return (
    <div className="rounded-2xl border-[3px] border-[#57452e] bg-[#241a10] p-3 text-[#ffe9b8]">
      <p className="text-sm font-black">Drops de armas e armaduras</p>
      <p className="mt-0.5 text-xs font-semibold leading-snug text-[#e6ddc4]">
        Monstro comum tem chance baixa de deixar equipamento. Na masmorra a chance sobe, e chefe de masmorra/calabouço deixa quase sempre, com raridade bem mais forte. Caindo equipamento, são 45% de ser arma e 55% de ser armadura (elmo, armadura, escudo, botas, colar ou anel). A cor da moldura e da etiqueta mostra a raridade; quanto maior, mais ataque/defesa e mais ouro na venda.
      </p>
      <div className="mt-2.5 space-y-2">
        {order.map((tier) => {
          const table = DROP_TABLES[tier];
          return (
            <div key={tier} className="rounded-xl border border-[#57452e] bg-black/25 p-2">
              <p className="flex items-baseline justify-between gap-2 text-xs font-black">
                <span>{table.label}</span>
                <span className="shrink-0 text-[#ffd23e]">
                  {tier === "guardiao"
                    ? `1 garantido + ${formatDropPercent(GUARDIAN_SECOND_DROP_CHANCE * 100)} de outro`
                    : `${formatDropPercent(table.chance * 100)} de cair`}
                </span>
              </p>
              <p className="mt-1.5 flex flex-wrap gap-1">
                {RARITIES.map((rarity) => (
                  <span key={rarity.id}
                    className="rounded-full border px-1.5 py-0.5 text-[10px] font-black leading-tight"
                    style={{ color: rarity.color, borderColor: rarity.color }}>
                    {rarity.label} {formatDropPercent(table.weights[rarity.id])}
                  </span>
                ))}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs font-semibold leading-snug text-[#e6ddc4]">
        Exclusivos: Espada de Gelo (Mítica) só dos Golems de Pedra da seção 3 da Masmorra do Mamaco, {formatDropPercent(ESPADA_GELO_DROP_CHANCE * 100)} além do drop de chefe. Clava (Incomum) e Anel Roxo (Raro) só dos slimes de fora do cercado do Vilarejo da Paz, {formatDropPercent(SLIME_PAZ_EQUIP_DROP_CHANCE * 100)} no total.
      </p>
    </div>
  );
}

/* ---------------- mini mapa ---------------- */

interface MiniMapProps {
  area: AreaId;
  progress: Progress;
  open: boolean;
  onToggle: () => void;
  posRef: RefObject<{ x: number; y: number; dir: Dir; frame: number; moving: boolean }>;
  monstersRef: RefObject<MonsterEnt[]>;
  collectedRef: RefObject<Map<string, number>>;
  companionRef: RefObject<{ x: number; y: number }>;
  companionVisible: boolean;
  npcsRef: RefObject<NpcEnt[]>;
  /** quadradinhos já explorados por área (névoa preta no resto) */
  exploredRef: RefObject<ExploredGrids>;
}

function MiniMap({ area, progress, open, onToggle, posRef, monstersRef, collectedRef, companionRef, companionVisible, npcsRef, exploredRef }: MiniMapProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const areaRef = useRef(area);
  areaRef.current = area;
  const companionVisibleRef = useRef(companionVisible);
  companionVisibleRef.current = companionVisible;

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 66) return;
      lastDraw = now;
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const S = c.width; // quadrado
      const areaId = areaRef.current;
      /* na masmorra o minimapa aproxima no cenário (metade do
         tamanho, centrado no mapa) em vez de mostrar o mapa todo */
      const scale = isMasmorra(areaId) ? S / MASMORRA_RECT.w : S / MAP_W;
      const oy = isMasmorra(areaId)
        ? (S - MASMORRA_RECT.h * scale) / 2
        : (S - MAP_H * scale) / 2;
      const X = (x: number) => (isMasmorra(areaId) ? (x - MASMORRA_RECT.x) * scale : x * scale);
      const Y = (y: number) => oy + (isMasmorra(areaId) ? (y - MASMORRA_RECT.y) * scale : y * scale);
      const def = AREAS[areaId];
      const t = now / 1000;
      const npcPos = (id: string) => {
        const ent = npcsRef.current?.find((n) => n.id === id);
        const npcDef = NPCS.find((n) => n.id === id);
        return ent ?? (npcDef ? { x: npcDef.x, y: npcDef.y } : { x: 800, y: 560 });
      };

      /* névoa de exploração: o minimapa é todo preto e só os
         quadradinhos já explorados aparecem, em cores simples
         (grama verde, rua cinza, caminho/terra marrom, água azul,
         rocha cinza escuro, caverna/masmorra roxo e marrom) */
      const explored = exploredRef.current;
      const seen = (x: number, y: number) => isExploredAt(explored, areaId, x, y);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, S, S);

      // quadradinhos simplificados da área atual, só onde já explorou
      const T = FOG_CELL;
      for (let i = 0; i < MAP_W / T; i++) {
        for (let j = 0; j < MAP_H / T; j++) {
          const cx = i * T + T / 2;
          const cy = j * T + T / 2;
          if (!seen(cx, cy)) continue; // não explorado: continua preto
          const alt = (i + j) % 2 === 0;
          let color: string;
          if (areaId === "taverna") {
            const inRoom = cx > TAVERN_ROOM.x && cx < TAVERN_ROOM.x + TAVERN_ROOM.w &&
              cy > TAVERN_ROOM.y && cy < TAVERN_ROOM.y + TAVERN_ROOM.h;
            if (!inRoom) continue; // fora do salão é preto mesmo
            color = alt ? "#9a6a3d" : "#8a5c33"; // chão de tábuas marrom
            if (cy < TAVERN_ROOM.y + 118) color = "#e8dcc4"; // parede clara
          } else if (areaId === "calabouco") {
            const inRoom = cx > CALABOUCO_ROOM.x && cx < CALABOUCO_ROOM.x + CALABOUCO_ROOM.w &&
              cy > CALABOUCO_ROOM.y && cy < CALABOUCO_ROOM.y + CALABOUCO_ROOM.h;
            if (!inRoom) continue; // fora da sala é preto mesmo
            color = alt ? "#3d424b" : "#343943"; // lajes de pedra escura
            if (cy < CALABOUCO_ROOM.y + CALABOUCO_WALL) color = "#565e6a"; // parede norte, onde fica a escada
            else if (cx < CALABOUCO_ROOM.x + CALABOUCO_WALL || cx > CALABOUCO_ROOM.x + CALABOUCO_ROOM.w - CALABOUCO_WALL ||
              cy > CALABOUCO_ROOM.y + CALABOUCO_ROOM.h - CALABOUCO_WALL) color = "#4a505c"; // paredes laterais/sul
          } else if (areaId === "caverna") {
            color = alt ? "#4a4468" : "#3d3858"; // piso roxo da caverna
            if (i === 0 || j === 0 || i === MAP_W / T - 1 || j === MAP_H / T - 1) color = "#2c2844";
            const dx = (cx - 800) / 142; const dy = (cy - 600) / 76;
            if (dx * dx + dy * dy < 1) color = "#5d4a9e"; // lago de cristal
          } else if (areaId === "vila") {
            color = alt ? "#35b558" : "#2ea84e"; // grama verde
            const stone = (cx > 700 && cx < 900) || (cy > 470 && cy < 650 && cx < 1270) ||
              (cx > 630 && cx < 970 && cy > 420 && cy < 700) || (cx >= 1430 && cy > 500 && cy < 620);
            if (stone) color = alt ? "#9aa0a8" : "#8b929c"; // rua de pedra cinza
            if (cx >= 1270 && cx < 1430) color = cy > 500 && cy < 620 ? "#7d7fb8" : "#2477e8"; // ponte / rio azul
          } else if (areaId === "vilarejo") {
            color = alt ? "#6aa82c" : "#5c9024"; // grama nova da textura de Cauã
            // caminho básico de terra em T e descida ao portal
            const dirt = (cx > 340 && cx < 1260 && cy > 455 && cy < 690) ||
              (cx > 700 && cx < 900 && cy >= 690 && cy < 1010);
            if (dirt) color = "#6e4d08"; // marrom da textura de terra nova
          } else if (areaId === "floresta-paz") {
            color = alt ? "#5c9024" : "#4f7f1f"; // mesma grama do vilarejo, um tom mais fechado de floresta
          } else if (areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
            color = alt ? "#6aa82c" : "#5c9024"; // mesma grama do Vilarejo da Paz
            const dirtHere = areaId === "oeste" ? oesteDirtAt(cx, cy)
              : areaId === "aldeia" ? aldeiaDirtAt(cx, cy) : camposDirtAt(cx, cy);
            if (dirtHere) color = "#6e4d08"; // caminho de terra da trilha
          } else if (isMasmorra(areaId)) {
            if (cx < MASMORRA_RECT.x || cx > MASMORRA_RECT.x + MASMORRA_RECT.w ||
                cy < MASMORRA_RECT.y || cy > MASMORRA_RECT.y + MASMORRA_RECT.h) continue;
            /* chão de terra marrom onde dá para andar, rocha roxa
               onde é parede/água/cristal (mesma colisão do jogo) */
            color = masmorraCollides(cx, cy)
              ? (alt ? "#4a3a63" : "#3d2f55")
              : (alt ? "#8a5a34" : "#7d512e");
          } else if (areaId === "mamaco") {
            color = alt ? "#4ecb3a" : "#41bd31"; // grama verde viva
            // caminho da caverna e manchas de terra marrom (cenário
            // pela metade: raios pela metade, centros na nova base)
            const dirt = [[235, 272, 95, 60], [875, 435, 47.5, 37.5], [545, 719, 45, 35],
              [1045, 808, 55, 32.5], [575, 1022, 52.5, 27.5]].some(([ex, ey, rx, ry]) => {
              const dx = (cx - (ex ?? 0)) / (rx ?? 1); const dy = (cy - (ey ?? 0)) / (ry ?? 1);
              return dx * dx + dy * dy < 1;
            });
            if (dirt) color = alt ? "#c98a4b" : "#b87a3e"; // terra marrom
          } else {
            color = alt ? "#35b558" : "#2a9c46"; // grama da floresta
            if (cy > 510 && cy < 610 || (cx > 710 && cx < 850 && cy < 610)) color = alt ? "#b98a54" : "#a87a48";
            const dx = (cx - 1180) / 155; const dy = (cy - 820) / 84;
            if (dx * dx + dy * dy < 1) color = "#2477e8"; // lago azul
            if (Math.hypot(cx - 780, cy - 60) < 95) color = "#4a4f5e"; // boca da caverna
          }
          ctx.fillStyle = color;
          ctx.fillRect(X(i * T), Y(j * T), T * scale + 0.6, T * scale + 0.6);
        }
      }

      /* casas no minimapa do jeito que Cauã pediu: só um
         quadradinho na cor do telhado — vermelho nas casas de
         telhado vermelho e azul na casa azul (Taverna do Tom) —
         e só depois de explorar perto delas */
      const miniHouses = isTrailArea(areaId)
        ? [...editedTrailHouses(areaId), ...addedTrailHouses(areaId)]
        : def.houses;
      for (const h of miniHouses) {
        if (!exploredNearRect(explored, areaId, h)) continue;
        const size = h.kind === "taverna" ? 21 : h.art === "paz" ? 17 : h.w < 220 ? 12 : 17;
        const hx = X(h.x + h.w / 2) - size / 2;
        const hy = Y(h.y + h.h / 2) - size / 2;
        ctx.fillStyle = h.roof;
        ctx.fillRect(hx, hy, size, size);
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(hx, hy, size, size);
      }
      for (const d of def.decor) {
        if (!seen(d.x, d.y)) continue;
        if (d.kind === "arbusto") ctx.fillStyle = "#2c8a44";
        else if (d.kind === "cristais" || d.kind === "planta-sombria") ctx.fillStyle = "#9b5de5";
        else continue;
        ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), 2.2 * d.s, 0, Math.PI * 2); ctx.fill();
      }
      for (const tr of def.trees) {
        if (!seen(tr.x, tr.y)) continue;
        const canopy = tr.frame === 8 || tr.kind === "sakura" ? "#efa8c2"
          : tr.frame === 2 ? "#e8a33d"
          : tr.frame === 9 ? "#2e8a44"
          : tr.frame === 10 ? "#7ac74f"
          : tr.kind === "pinheiro" ? "#14532f" : tr.kind === "seca" ? "#6b5138" : "#176b34";
        const light = tr.frame === 8 || tr.kind === "sakura" ? "#fff0f5"
          : tr.frame === 2 ? "#ffd97a"
          : tr.frame === 9 ? "#ff9a3c"
          : tr.frame === 10 ? "#ffffff"
          : tr.kind === "pinheiro" ? "#2c8a50" : tr.kind === "seca" ? "#8a6a4a" : "#35b558";
        ctx.fillStyle = canopy;
        ctx.beginPath(); ctx.arc(X(tr.x), Y(tr.y), 5.2 * tr.s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = light;
        ctx.beginPath(); ctx.arc(X(tr.x) - 1.6, Y(tr.y) - 1.8, 2.7 * tr.s, 0, Math.PI * 2); ctx.fill();
      }
      const miniRocks = isTrailArea(areaId) ? editedTrailRocks(areaId) : def.rocks;
      for (const rk of miniRocks) {
        if (!seen(rk.x, rk.y)) continue;
        ctx.fillStyle = areaId === "caverna" ? "#565d75" : "#9aa4b5";
        ctx.beginPath(); ctx.arc(X(rk.x), Y(rk.y), 4 * rk.s, 0, Math.PI * 2); ctx.fill();
      }
      // canteiros recortados nas laterais da praça/ruas e do caminho
      for (const p of def.nature) {
        if (!seen(p.x, p.y)) continue;
        ctx.fillStyle = p.frame >= 30 && p.frame <= 36 ? "#9aa4b5"
          : p.frame >= 21 && p.frame <= 24 ? "#7ac2ff"
          : p.frame <= 11 ? "#176b34" : "#2c8a44";
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), p.frame <= 11 ? 5 : 2.4, 0, Math.PI * 2); ctx.fill();
      }
      // cenário das Regiões do Mamaco: caverna, árvores e rochas
      if (areaId === "mamaco") {
        for (const p of MAMACO_PROPS) {
          if (!seen(p.x, p.y)) continue;
          if (p.solid === "caverna") {
            ctx.fillStyle = "#8a8f9c";
            ctx.fillRect(X(p.x - p.w / 2), Y(p.y - p.w * 0.48), p.w * scale, p.w * 0.48 * scale);
            ctx.fillStyle = "#14101e";
            ctx.beginPath();
            ctx.ellipse(X(p.x - p.w * 0.16), Y(p.y - p.w * 0.2), p.w * 0.11 * scale, p.w * 0.16 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffb02e";
            ctx.beginPath(); ctx.arc(X(p.x - p.w * 0.36), Y(p.y - p.w * 0.22), 1.1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(X(p.x + p.w * 0.1), Y(p.y - p.w * 0.22), 1.1, 0, Math.PI * 2); ctx.fill();
          } else if (p.solid === "arvore") {
            ctx.fillStyle = "#1e8a34";
            ctx.beginPath(); ctx.arc(X(p.x), Y(p.y - p.w * 0.42), Math.max(1.7, p.w * 0.3 * scale), 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#57e85a";
            ctx.beginPath(); ctx.arc(X(p.x) - 0.8, Y(p.y - p.w * 0.42) - 0.9, Math.max(0.9, p.w * 0.16 * scale), 0, Math.PI * 2); ctx.fill();
          } else if (p.solid === "rocha" || p.solid === "pedra") {
            ctx.fillStyle = "#9aa4b5";
            ctx.beginPath(); ctx.arc(X(p.x), Y(p.y - 7), Math.max(1.3, p.w * 0.24 * scale), 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      // salão gótico: círculo ritual, trono, dragões, órgão, cripta e lareira
      if (areaId === "caverna") {
        /* tapete vermelho só nos quadradinhos já explorados */
        ctx.fillStyle = "rgba(142,31,47,0.9)";
        for (let j = 0; j < FOG_ROWS; j++) {
          for (let i = 0; i < FOG_COLS; i++) {
            const cx = i * FOG_CELL + FOG_CELL / 2;
            const cy = j * FOG_CELL + FOG_CELL / 2;
            const onCarpet = cx > 742 && cx < 858 && ((cy > 196 && cy < 448) || (cy > 752 && cy < 1065));
            if (onCarpet && seen(cx, cy)) {
              ctx.fillRect(X(i * FOG_CELL), Y(j * FOG_CELL), FOG_CELL * scale + 0.6, FOG_CELL * scale + 0.6);
            }
          }
        }
        if (seen(800, 600)) {
          ctx.strokeStyle = "#e63950";
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(X(800), Y(600), 252 * scale, 156 * scale, 0, 0, Math.PI * 2); ctx.stroke();
        }
        const mark = (x: number, y: number, w: number, h: number, c: string) => {
          if (!seen(x, y)) return;
          ctx.fillStyle = c;
          ctx.fillRect(X(x) - w / 2, Y(y) - h / 2, w, h);
          ctx.strokeStyle = "rgba(0,0,0,0.65)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(X(x) - w / 2, Y(y) - h / 2, w, h);
        };
        for (const p of CAVE_PROPS) {
          if (p.kind === "trono") mark(p.x, p.y - 40, 11, 11, "#c1273d");
          else if (p.kind === "dragao") mark(p.x, p.y - 30, 8, 8, "#8a92a8");
          else if (p.kind === "orgao") mark(p.x, p.y - 40, 12, 9, "#c9a86a");
          else if (p.kind === "estante") mark(p.x, p.y - 40, 7, 12, "#6e472a");
          else if (p.kind === "caixao-aberto" || p.kind === "caixao-fechado" || p.kind === "sarcofago") mark(p.x, p.y - 16, 10, 7, "#e8e0cc");
          else if (p.kind === "lareira") mark(p.x, p.y - 30, 10, 9, "#ff9a2e");
          else if (p.kind === "pilar" || p.kind === "gargula") mark(p.x, p.y - 24, 5, 5, "#aab0c2");
          else if (p.kind === "candelabro") mark(p.x, p.y - 30, 3.6, 3.6, "#ffd97a");
          else if (p.kind === "vitral") mark(p.x, p.y - 40, 6, 8, "#7d9bff");
        }
      }

      const diamond = (x: number, y: number, r: number, fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(X(x), Y(y) - r); ctx.lineTo(X(x) + r, Y(y));
        ctx.lineTo(X(x), Y(y) + r); ctx.lineTo(X(x) - r, Y(y));
        ctx.closePath(); ctx.fill();
      };

      // portal de cristal no centro da praça: base circular de
      // pedra com o cristal azul flutuando
      if (areaId === "vila" && seen(800, 560)) {
        ctx.fillStyle = "#3d4256";
        ctx.strokeStyle = "#57c8ff";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(X(800), Y(566), 7.2, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        diamond(800, 548, 4.6, "#38bdf8");
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath(); ctx.arc(X(800), Y(548), 1.4, 0, Math.PI * 2); ctx.fill();
      }

      // ponte de pedra sobre o rio, a leste da praça
      if (areaId === "vila" && seen(1350, 560)) {
        ctx.fillStyle = "#8b8fc7";
        ctx.strokeStyle = "#4c4f7d";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(X(1350), Y(560), 8.2, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#c9ccf2";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X(1248), Y(556)); ctx.quadraticCurveTo(X(1350), Y(546), X(1452), Y(556)); ctx.stroke();
      }

      // itens coletáveis disponíveis (só na parte explorada)
      for (const n of def.nodes) {
        if (!seen(n.x, n.y)) continue;
        const at = collectedRef.current.get(n.id);
        if (at && now - at <= 40000) continue;
        diamond(n.x, n.y, 5, n.kind === "erva" ? "#ffd23e" : "#c77dff");
      }
      // Vilarejo da Paz: copas das árvores novas e flores do
      // campo (azuis e amarelas) na parte já explorada; a flor
      // catada some do minimapa até renascer
      if (areaId === "vilarejo") {
        for (const tree of VILAREJO_TREES) {
          if (!seen(tree.x, tree.y)) continue;
          ctx.fillStyle = "#176b34";
          ctx.beginPath(); ctx.arc(X(tree.x), Y(tree.y - 29 * tree.s), 4.6 * tree.s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#35b558";
          ctx.beginPath(); ctx.arc(X(tree.x) - 1.6, Y(tree.y - 29 * tree.s) - 1.8, 2.5 * tree.s, 0, Math.PI * 2); ctx.fill();
        }
        for (const flower of VILAREJO_FLOWERS) {
          if (!seen(flower.x, flower.y)) continue;
          const at = collectedRef.current.get(flower.id);
          if (at && now - at <= FLOWER_RESPAWN_MS) continue;
          diamond(flower.x, flower.y, 4.2, flower.color === "azul" ? "#4d9fff" : "#ffd23e");
        }
      }
      // Floresta: copas das árvores top-down na parte explorada
      if (areaId === "floresta-paz") {
        for (const tree of FLORESTA_PAZ_TREES) {
          if (!seen(tree.x, tree.y)) continue;
          ctx.fillStyle = "#14532f";
          ctx.beginPath(); ctx.arc(X(tree.x), Y(tree.y - 29 * tree.s), 4.6 * tree.s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#2c8a50";
          ctx.beginPath(); ctx.arc(X(tree.x) - 1.6, Y(tree.y - 29 * tree.s) - 1.8, 2.5 * tree.s, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Trilha (Oeste/Aldeia/Campos): copas, baú e props na parte explorada
      if (areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
        /* editor da trilha: minimapa mostra onde as coisas estão
           de verdade (movido acompanha, apagado some, novo aparece) */
        for (const tree of editedTrailTrees(areaId)) {
          if (!seen(tree.x, tree.y)) continue;
          ctx.fillStyle = "#176b34";
          ctx.beginPath(); ctx.arc(X(tree.x), Y(tree.y - 29 * tree.s), 4.6 * tree.s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#35b558";
          ctx.beginPath(); ctx.arc(X(tree.x) - 1.6, Y(tree.y - 29 * tree.s) - 1.8, 2.5 * tree.s, 0, Math.PI * 2); ctx.fill();
        }
        const miniChest = editedTrailChest(areaId);
        if (miniChest && seen(miniChest.x, miniChest.y)) diamond(miniChest.x, miniChest.y, 6, "#ffd23e");
        for (const prop of editedTrailProps(areaId)) {
          if (!seen(prop.x, prop.y)) continue;
          ctx.fillStyle = prop.tall ? "#1e8a34" : "#c98a2d";
          ctx.beginPath(); ctx.arc(X(prop.x), Y(prop.y - prop.w * 0.4), 2.6, 0, Math.PI * 2); ctx.fill();
        }
        for (const obj of addedTrailObjects(areaId)) {
          if (!seen(obj.x, obj.y) || obj.kind === "casa") continue;
          ctx.fillStyle = obj.kind === "arvore" || obj.kind === "arvore-verde"
            || obj.kind === "arvore-outono" || obj.kind === "arbusto" ? "#1e8a34"
            : obj.kind === "pedra" || obj.kind === "pedra-musgo" ? "#9aa4b5"
            : obj.kind === "flor-azul" ? "#4d9fff"
            : obj.kind === "flor-amarela" || obj.kind === "girassois" ? "#ffd23e"
            : "#c98a2d";
          ctx.beginPath(); ctx.arc(X(obj.x), Y(obj.y - 14), 2.6, 0, Math.PI * 2); ctx.fill();
        }
        /* objetos compostos na posição do editor: copa verde e
           pedra cinza onde eles estão de verdade (removido some) */
        const placements = getCompoundPlacements();
        if (areaId === "oeste" && !placements.arvore.removed
          && !trailObjectRemoved("composto-arvore") && seen(placements.arvore.x, placements.arvore.y)) {
          ctx.fillStyle = "#14532f";
          ctx.beginPath(); ctx.arc(X(placements.arvore.x), Y(placements.arvore.y - 30), 4.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#35b558";
          ctx.beginPath(); ctx.arc(X(placements.arvore.x) - 1.6, Y(placements.arvore.y - 30) - 1.8, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        if (areaId === "oeste" && !placements.pedra.removed
          && !trailObjectRemoved("composto-pedra") && seen(placements.pedra.x, placements.pedra.y)) {
          ctx.fillStyle = "#6b7280";
          ctx.beginPath(); ctx.arc(X(placements.pedra.x), Y(placements.pedra.y - 14), 3.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#c7ccd4";
          ctx.beginPath(); ctx.arc(X(placements.pedra.x) - 1.2, Y(placements.pedra.y - 14) - 1.2, 1.9, 0, Math.PI * 2); ctx.fill();
        }
      }
      // saídas pelas bordas, sem portal: losango na borda
      // esquerda do vilarejo (Floresta), na borda direita da
      // Floresta (volta), na borda esquerda da Vila (Região
      // Oeste) e na borda direita da Região Oeste (volta),
      // só na parte explorada
      if (areaId === "vilarejo" && seen(60, 560)) diamond(48, 560, 7.5, "#7dff8a");
      if (areaId === "floresta-paz" && seen(1540, 560)) diamond(1552, 560, 7.5, "#7dff8a");
      if (areaId === "vila" && seen(60, 560)) diamond(48, 560, 7.5, "#7dff8a");
      if (areaId === "oeste" && seen(1540, 560)) diamond(1552, 560, 7.5, "#7dff8a");
      if (areaId === "oeste" && seen(60, 560)) diamond(48, 560, 7.5, "#7dff8a");
      if (areaId === "oeste" && seen(645, 60)) diamond(645, 48, 7.5, "#7dff8a");
      if (areaId === "aldeia" && seen(1540, 560)) diamond(1552, 560, 7.5, "#7dff8a");
      if (areaId === "aldeia" && seen(800, 60)) diamond(800, 48, 7.5, "#7dff8a");
      if (areaId === "campos" && seen(645, 1060)) diamond(645, 1072, 7.5, "#7dff8a");
      if (areaId === "campos" && seen(60, 560)) diamond(48, 560, 7.5, "#7dff8a");
      // portais / saídas (só na parte explorada)
      for (const p of def.portals) {
        if (!seen(p.x, p.y)) continue;
        diamond(p.x, p.y, 7.5, "#57c8ff");
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 2.2, 0, Math.PI * 2); ctx.fill();
      }
      // NPCs da região atual (vila, vilarejo ou Floresta)
      if (areaId === "vila" || areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
        for (const npc of NPCS) {
          if ((npc.area ?? "vila") !== areaId) continue;
          if (trailObjectRemoved(`npc-${npc.id}`)) continue;
          const np = npcPos(npc.id);
          if (!seen(np.x, np.y)) continue;
          ctx.fillStyle = npc.id === "anciao" || npc.id === "pai" ? "#ffd23e" : "#fff7e0";
          ctx.strokeStyle = "rgba(0,0,0,0.75)";
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(X(np.x), Y(np.y), 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      // monstros vivos da área (só na parte explorada)
      for (const m of monstersRef.current) {
        if (m.area !== areaId || !m.alive || !seen(m.x, m.y)) continue;
        const boss = !!MONSTERS[m.type].boss;
        const big = boss || !!MONSTERS[m.type].guardian || m.type === "golem-mamaco" || m.type === "golem-pedra" || m.type === "orc";
        ctx.fillStyle = boss || MONSTERS[m.type].guardian ? "#c77dff"
          : m.type === "fantasma-oeste" ? "#63ecd8"
          : m.type.startsWith("vampiro-") ? "#e01b3c" : "#ff4757";
        ctx.strokeStyle = "rgba(0,0,0,0.7)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), big ? 6 : 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // objetivo da missão
      const q = progressRef.current.quest;
      const pos = posRef.current;
      const portalTo = (to: AreaId) => def.portals.find((p) => p.to === to) ?? null;
      let target: { x: number; y: number } | null = null;
      const anciao = NPCS.find((n) => n.id === "anciao");
      if ([0, 2, 4, 7].includes(q)) {
        target = areaId === "taverna" ? { x: TAVERN_DOOR.x, y: TAVERN_DOOR.y }
          : areaId === "vila" && anciao ? npcPos(anciao.id)
          : portalTo(areaId === "caverna" ? "floresta" : areaId === "calabouco" ? "vilarejo" : areaId === "masmorra" ? "mamaco" : areaId === "masmorra2" ? "masmorra" : areaId === "masmorra3" ? "masmorra2" : "vila");
      } else if (q === 1) {
        if (areaId === "floresta") {
          const herbs = def.nodes.filter((n) => n.kind === "erva" && !(collectedRef.current.get(n.id) && now - (collectedRef.current.get(n.id) ?? 0) <= 40000));
          herbs.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
          target = herbs[0] ?? null;
        } else target = portalTo("floresta") ?? portalTo("vila") ?? portalTo("mamaco") ?? portalTo("vilarejo");
      } else if (q === 3) {
        if (areaId === "floresta") {
          const alive = monstersRef.current.filter((m) => m.area === "floresta" && m.alive);
          alive.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
          target = alive[0] ?? null;
        } else target = portalTo("floresta") ?? portalTo("vila") ?? portalTo("mamaco") ?? portalTo("vilarejo");
      } else if (q === 5 || q === 6) {
        if (areaId === "caverna") {
          if (q === 6) {
            const golem = monstersRef.current.find((m) => m.type === "golem" && m.alive);
            target = golem ? { x: golem.x, y: golem.y } : null;
          } else {
            const crystals = def.nodes.filter((n) => n.kind === "cristal" && !(collectedRef.current.get(n.id) && now - (collectedRef.current.get(n.id) ?? 0) <= 40000));
            crystals.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
            target = crystals[0] ?? null;
          }
        } else target = portalTo(areaId === "vila" ? "floresta" : areaId === "calabouco" ? "vilarejo" : areaId === "vilarejo" ? "vila" : areaId === "mamaco" ? "vila" : areaId === "masmorra" ? "mamaco" : areaId === "masmorra2" ? "masmorra" : areaId === "masmorra3" ? "masmorra2" : "caverna");
      }
      /* quest da Lume ativa: o círculo dourado aponta o próximo
         passo dela (slime vivo mais perto fora do cercado, a
         Lume para entregar quando completar e a escada de
         subir se estiver no Calabouço), sem apagar o objetivo
         do Ancião do pergaminho */
      if ((progressRef.current.mocaQuest ?? 0) === 1) {
        const mocaDone = (progressRef.current.mocaSlimes ?? 0) >= MOCA_SLIME_GOAL;
        if (areaId === "vilarejo") {
          if (mocaDone) {
            target = npcPos("moca");
          } else {
            const slimes = monstersRef.current.filter((m) => m.area === "vilarejo" && m.type === "slime-paz" && m.alive);
            slimes.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
            target = slimes[0] ?? npcPos("moca");
          }
        } else if (areaId === "calabouco") {
          target = portalTo("vilarejo");
        } else {
          target = portalTo(areaId === "vila" ? "vilarejo" : areaId === "floresta" ? "vila" : areaId === "caverna" ? "floresta" : areaId === "mamaco" ? "vila" : areaId === "masmorra" ? "mamaco" : areaId === "masmorra2" ? "masmorra" : areaId === "masmorra3" ? "masmorra2" : "vila") ?? target;
        }
      }
      /* segunda quest da Lume: o círculo aponta ela para pegar
         (depois dos slimes), a flor disponível mais perto da
         cor que falta, e ela de novo para entregar */
      if ((progressRef.current.mocaQuest ?? 0) >= 2
        && (progressRef.current.mocaFlowerQuest ?? 0) < 2
        && areaId === "vilarejo") {
        if ((progressRef.current.mocaFlowerQuest ?? 0) === 0) {
          target = npcPos("moca");
        } else {
          const blueHave = Math.min(progressRef.current.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL);
          const yellowHave = Math.min(progressRef.current.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL);
          if (blueHave >= MOCA_FLOWER_GOAL && yellowHave >= MOCA_FLOWER_GOAL) {
            target = npcPos("moca");
          } else {
            const wanted = VILAREJO_FLOWERS.filter((f) =>
              (f.color === "azul" ? blueHave : yellowHave) < MOCA_FLOWER_GOAL &&
              !(collectedRef.current.get(f.id) && now - (collectedRef.current.get(f.id) ?? 0) <= FLOWER_RESPAWN_MS));
            wanted.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
            target = wanted[0] ?? npcPos("moca");
          }
        }
      }
      /* quest do Pai ativa: na Floresta aponta o lobo vivo
         mais perto (ou o Pai, com as 20 peles); no vilarejo
         aponta a borda esquerda, que atravessa sem portal */
      if ((progressRef.current.paiQuest ?? 0) === 1) {
        const peltsDone = (progressRef.current.paiPelts ?? 0) >= PAI_PELT_GOAL;
        if (areaId === "floresta-paz") {
          if (peltsDone) {
            target = npcPos("pai");
          } else {
            const wolves = monstersRef.current.filter((m) => m.area === "floresta-paz" && m.type === "lobo" && m.alive);
            wolves.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
            target = wolves[0] ?? npcPos("pai");
          }
        } else if (areaId === "vilarejo") {
          target = { x: 48, y: 560 };
        }
      }
      /* cadeia da trilha: o círculo aponta o passo atual;
         NPC apagado/limpo (só o chão) não vira marcador no vazio */
      const progNow = progressRef.current;
      const trailNpcTarget = (id: string) =>
        trailObjectRemoved(`npc-${id}`) ? null : npcPos(id);
      if ((progNow.raviQuest ?? 0) === 1 && areaId === "oeste") {
        const done = (progNow.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (progNow.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (progNow.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL;
        if (done) target = trailNpcTarget("ravi");
        else {
          const wanted = monstersRef.current.filter((m) => m.area === "oeste" && m.alive && (
            (m.type === "slime-paz" && (progNow.raviSlimes ?? 0) < RAVI_SLIME_GOAL)
            || (m.type === "lobo" && (progNow.raviWolves ?? 0) < RAVI_WOLF_GOAL)
            || (m.type === "goblin" && (progNow.raviGoblins ?? 0) < RAVI_GOBLIN_GOAL)));
          wanted.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
          target = wanted[0] ?? trailNpcTarget("ravi");
        }
      } else if ((progNow.raviQuest ?? 0) >= 2 && (progNow.miraQuest ?? 0) === 0) {
        target = areaId === "aldeia" ? trailNpcTarget("mira") : areaId === "oeste" ? { x: 48, y: 560 } : target;
      } else if ((progNow.miraQuest ?? 0) === 1 && (areaId === "aldeia" || areaId === "campos")) {
        const done = (progNow.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (progNow.miraSlimes ?? 0) >= MIRA_SLIME_GOAL;
        if (done && areaId === "aldeia") target = trailNpcTarget("mira");
        else {
          const wanted = monstersRef.current.filter((m) => m.area === areaId && m.alive && (
            (m.type === "goblin" && (progNow.miraGoblins ?? 0) < MIRA_GOBLIN_GOAL)
            || (m.type === "slime-paz" && (progNow.miraSlimes ?? 0) < MIRA_SLIME_GOAL)));
          wanted.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
          target = wanted[0] ?? (areaId === "aldeia" ? trailNpcTarget("mira") : { x: 48, y: 560 });
        }
      } else if ((progNow.miraQuest ?? 0) >= 2 && (progNow.linoQuest ?? 0) === 0) {
        target = areaId === "campos" ? trailNpcTarget("lino") : areaId === "aldeia" ? { x: 800, y: 48 } : areaId === "oeste" ? { x: 645, y: 48 } : target;
      } else if ((progNow.linoQuest ?? 0) === 1 && areaId === "campos") {
        const done = (progNow.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL && !!progNow.camposChest;
        if (done) target = trailNpcTarget("lino");
        else if (!progNow.camposChest && (progNow.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL) target = editedTrailChest("campos") ?? target;
        else {
          const skels = monstersRef.current.filter((m) => m.area === "campos" && m.type === "esqueleto" && m.alive);
          skels.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y));
          target = skels[0] ?? editedTrailChest("campos") ?? target;
        }
      }
      if (areaId === "oeste" && !target) target = { x: 1552, y: 560 };
      /* objetivo só aparece na parte já explorada, sem revelar
         o que ainda está preto no mapa */
      if (target && seen(target.x, target.y)) {
        const pulse = 9 + Math.sin(t * 5) * 2.6;
        ctx.strokeStyle = "#ffd23e";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(X(target.x), Y(target.y), pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#ffd23e";
        ctx.strokeStyle = "rgba(0,0,0,0.8)";
        ctx.lineWidth = 3;
        ctx.font = "900 17px 'Trebuchet MS', Verdana, sans-serif";
        ctx.textAlign = "center";
        ctx.strokeText("!", X(target.x), Y(target.y) - pulse - 3);
        ctx.fillText("!", X(target.x), Y(target.y) - pulse - 3);
      }

      // Cauã jr: pontinho verde-azulado ao lado do herói
      if (companionVisibleRef.current && seen(companionRef.current.x, companionRef.current.y)) {
        const cp = companionRef.current;
        ctx.fillStyle = "#2ee6c8";
        ctx.strokeStyle = "rgba(0,0,0,0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(X(cp.x), Y(cp.y), 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(X(cp.x), Y(cp.y), 1.6, 0, Math.PI * 2); ctx.fill();
      }

      // jogador: setinha dourada na direção que está olhando
      const angle = {
        right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2,
      }[pos.dir];
      ctx.save();
      ctx.translate(X(pos.x), Y(pos.y));
      ctx.strokeStyle = "rgba(255,210,62,0.65)";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 10 + Math.sin(t * 4) * 1.8, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(angle);
      ctx.fillStyle = "#ffd23e";
      ctx.strokeStyle = "#2b1c10";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(10, 0); ctx.lineTo(-7, -6.4); ctx.lineTo(-3.4, 0); ctx.lineTo(-7, 6.4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(X(pos.x), Y(pos.y), 2.4, 0, Math.PI * 2); ctx.fill();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="vale-minimap absolute right-2 top-2 z-20 flex items-center pt-safe transition-transform duration-300 ease-in-out"
      style={{ transform: open ? "translateX(0)" : "translateX(calc(100% - 4.25rem + 0.5rem))" }}
    >
      {/* abinha do minimapa: a placa-seta de Cauã, diminuída.
          Mapa aberto = seta para a direita (fechar, ele desliza
          para a direita); mapa fechado = seta para a esquerda
          (abrir, ele volta para a esquerda). */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? "Ocultar mini mapa" : "Mostrar mini mapa"}
        title={open ? "Ocultar mini mapa" : "Mostrar mini mapa"}
        className="vale-minimap-toggle relative z-10 h-12 w-[4.25rem] shrink-0 bg-transparent p-0 active:brightness-125"
      >
        <img
          src={setaMapaDireitaUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)] transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <img
          src={setaMapaEsquerdaUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)] transition-opacity duration-200 ${open ? "opacity-0" : "opacity-100"}`}
        />
      </button>
      <div
        className="vale-minimap-frame relative shrink-0 overflow-hidden rounded-[4px] border-[3px] border-[#c98a2d] bg-black shadow-[0_8px_22px_rgba(0,0,0,0.65)] outline outline-2 outline-black/80"
        aria-hidden={!open}
      >
        <canvas
          ref={ref}
          width={288}
          height={288}
          className="vale-minimap-canvas block h-[7rem] w-[7rem] sm:h-40 sm:w-40"
          role="img"
          aria-label={`Mini mapa de ${AREAS[area].name}: a parte preta ainda não foi explorada e vai abrindo conforme você anda; a seta dourada é você, casas são quadradinhos na cor do telhado, pontos vermelhos são monstros, losangos azuis são saídas e o círculo dourado marca o objetivo da missão na parte já explorada`}
        />
        <span className="vale-minimap-label pointer-events-none absolute bottom-1 left-1 max-w-[calc(100%-0.5rem)] rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-black leading-tight text-[#ffe9b8]">
          {AREAS[area].name}
        </span>
      </div>
    </div>
  );
}

/* ---------------- app ---------------- */

export function App() {
  const [loading, setLoading] = useState(true);
  /* fluxo de entrada: título -> selecionar personagem -> mapa.
     Abrir o jogo nunca cai direto no mapa. */
  const [screen, setScreen] = useState<"title" | "select" | "create" | "story" | "game">("title");
  /* telinhas de história (só teste, cenas definitivas): aparecem
     uma vez, logo depois de criar personagem novo e antes de
     nascer no Vilarejo da Paz; personagem existente não repete */
  const [storyPage, setStoryPage] = useState(0);
  const [slots, setSlots] = useState<(SaveData | null)[]>(emptySlots);
  const [activeSlot, setActiveSlot] = useState(-1);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [creatingSlot, setCreatingSlot] = useState<number | null>(null);
  const [titleOptionsOpen, setTitleOptionsOpen] = useState(false);
  /* conta do jogador (fase teste): conta é opcional. Na tela
     inicial, JOGAR entra direto na seleção e dá para criar o
     boneco e jogar normalmente sem conta nenhuma; embaixo do
     JOGAR fica só Entrar na conta, para quem já tem conta
     baixar os personagens. Conta nova nasce dentro do jogo:
     quem está jogando sem login vê Salvar conta como primeira
     opção do Menu, cria login e senha ali e guarda os
     personagens locais atuais, se quiser. Depois de salvar,
     Salvar conta some do Menu e ele volta ao normal (Fórum
     abrindo o chat). Personagem de conta registrada só aparece
     logado nela: sem login ele fica guardado à parte, escondido,
     sem ocupar os slots da seleção nem bloquear criar um boneco
     novo local — a seleção mostra só um aviso discreto para
     entrar na conta e ver os personagens salvos nela. O boneco
     local e os da conta nunca se misturam nem se apagam: logando,
     os da conta aparecem e o local fica guardado; saindo, o
     local volta e os da conta ficam escondidos de novo. */
  const [account, setAccount] = useState<{ username: string; token: string } | null>(null);
  const accountRef = useRef<{ username: string; token: string } | null>(null);
  /* conta registrada com personagens escondidos neste aparelho
     (só para o aviso discreto e o "Entrar como ..."); não é dona
     dos slots visíveis e não bloqueia nada do boneco local */
  const [hiddenAccountUsername, setHiddenAccountUsername] = useState<string | null>(() =>
    readLocal(HIDDEN_ACCOUNT_USERNAME_KEY)
    ?? readLocal("vale-do-amanhecer:v3:account-saved-username")
    ?? readLocal("vale-do-amanhecer:v3:account-username"));
  const hiddenAccountUsernameRef = useRef(hiddenAccountUsername);
  const [hiddenAccountHasCharacters, setHiddenAccountHasCharacters] = useState<boolean>(() => {
    const hidden = parseSaveCollection(readLocal(HIDDEN_ACCOUNT_SAVE_KEY));
    if (hidden) return hidden.slots.some(Boolean);
    /* save antigo: marcador de conta salva sem coleção escondida
       separada — os personagens dela ainda estão na coleção
       principal e a carga inicial separa os dois */
    return !!(readLocal("vale-do-amanhecer:v3:account-saved-username") ?? readLocal("vale-do-amanhecer:v3:account-username"));
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountOrigin, setAccountOrigin] = useState<"menu" | "title">("title");
  const [accountMode, setAccountMode] = useState<"entrar" | "criar">("entrar");
  const [accountUser, setAccountUser] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountConfirm, setAccountConfirm] = useState("");
  const [accountError, setAccountError] = useState("");
  const [accountNotice, setAccountNotice] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  /* sincronização da conta chamada de dentro do persistCollection
     (definida mais abaixo, quando já dá para aplicar o save) */
  const accountSyncRef = useRef<(text: string, savedAt: number) => void>(() => {});
  const rememberHiddenAccount = (username: string | null, hasCharacters: boolean) => {
    hiddenAccountUsernameRef.current = username;
    setHiddenAccountUsername(username);
    setHiddenAccountHasCharacters(!!username && hasCharacters);
    writeLocal(HIDDEN_ACCOUNT_USERNAME_KEY, username);
    /* marcador antigo mantido só como memória do usuário da
       conta neste aparelho; quem manda nos slots é o dono da
       coleção visível, não este marcador */
    writeLocal("vale-do-amanhecer:v3:account-saved-username", username);
  };
  const [deleteSlotIndex, setDeleteSlotIndex] = useState<number | null>(null);
  const [sidePanel, setSidePanel] = useState<SidePanel | null>(null);
  const [heroPage, setHeroPage] = useState<HeroPage>("lista");
  /* página do herói pedida ao abrir (ex.: "Info do personagem" do
     Menu abre direto no Status); sem pedido, volta para a lista */
  const heroPageIntentRef = useRef<HeroPage>("lista");
  useEffect(() => {
    setHeroPage(heroPageIntentRef.current);
    heroPageIntentRef.current = "lista";
  }, [sidePanel]);
  /* tela cheia do Menu: lista principal ou a página Premium e Platina */
  const [menuPage, setMenuPage] = useState<"lista" | "premium">("lista");
  /* tela de Atributos: aviso curto dentro da própria tela (o toast
     do mapa fica atrás do menu) e confirmação do Resetar */
  const [attributeNotice, setAttributeNotice] = useState("");
  const [confirmAttributeReset, setConfirmAttributeReset] = useState(false);
  useEffect(() => {
    if (heroPage !== "atributos") { setAttributeNotice(""); setConfirmAttributeReset(false); }
  }, [heroPage]);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  /* editor completo da trilha (teste, Oeste/Aldeia/Campos):
     selecionar qualquer objeto tocando nele (árvore, pedra,
     casa, placa, baú, poço, flor, matinho, NPC, mob, galinha,
     pedra ID 2660 e árvore composta), tocar num bloco para a
     prévia fantasma, confirmar mover, apagar, adicionar pelo
     catálogo, pintar caminho/terreno, desfazer e restaurar o
     original. Vale na hora (desenho, colisão, Y-Sort, minimapa)
     e fica salvo neste aparelho com área e X/Y, fora do save
     do personagem. */
  const [compoundPlacements, setCompoundPlacementsState] = useState<CompoundPlacements>(loadCompoundPlacements);
  const [trailEdits, setTrailEditsState] = useState<TrailEdits>(loadTrailEdits);
  const [objectEditorOpen, setObjectEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"mover" | "adicionar" | "terreno">("mover");
  const [editorSelectedId, setEditorSelectedId] = useState<string | null>(null);
  const [editorCatalogKind, setEditorCatalogKind] = useState<TrailCatalogKind>("arvore");
  const [editorPaint, setEditorPaint] = useState<TrailTerrainPaint>("terra");
  const [editorPreview, setEditorPreview] = useState<{ x: number; y: number } | null>(null);
  const [editorListOpen, setEditorListOpen] = useState(false);
  const [editorMinimized, setEditorMinimized] = useState(false);
  const [editorListFilter, setEditorListFilter] = useState<
    "tudo" | "natureza" | "objetos" | "gente" | "apagados"
  >("tudo");
  const [editorConfirmRestore, setEditorConfirmRestore] = useState(false);
  const [editorConfirmClear, setEditorConfirmClear] = useState(false);
  const [editorUndo, setEditorUndo] = useState<
    { trail: TrailEdits; compound: CompoundPlacements }[]
  >([]);
  /* sincroniza NPCs/mobs/galinhas com as edições (definido
     junto das entidades, mais abaixo) */
  const syncTrailEntitiesRef = useRef<() => void>(() => {});
  // formulário de criação
  const [fName, setFName] = useState("Cauã");
  const [fVocation, setFVocation] = useState<Vocation>("guerreiro");
  const [nameError, setNameError] = useState("");

  const [hero, setHero] = useState<Hero | null>(null);
  const [progress, setProgress] = useState<Progress>({ quest: 0, herbs: 0, herbsQuest: 0, crystals: 0, crystalsQuest: 0, kills: 0, questKills: 0, bossDefeated: false, welcome: 1, mocaQuest: 0, mocaSlimes: 0, mocaFlowerQuest: 0, mocaBlueFlowers: 0, mocaYellowFlowers: 0, paiQuest: 0, paiPelts: 0, checkpoint: false, raviQuest: 0, raviSlimes: 0, raviWolves: 0, raviGoblins: 0, miraQuest: 0, miraGoblins: 0, miraSlimes: 0, linoQuest: 0, linoSkeletons: 0, oesteChest: false, aldeiaChest: false, camposChest: false, tobeGift: false });
  const [area, setArea] = useState<AreaId>("vila");
  /* diálogo estilo vídeo de referência (fluxo, sem copiar nomes/
     textos): janela grande, nome no topo, X, texto no centro e
     opções em lista embaixo. questLabel é a opção de aceitar/
     entregar — só ela dispara o efeito da quest. Despedida! e o
     X sempre encerram sem aceitar nada. */
  const [dialogue, setDialogue] = useState<{ name: string; role: string; lines: string[]; idx: number; npc?: NpcDef; companion?: boolean; questLabel?: string } | null>(null);
  const [companionActive, setCompanionActive] = useState(true);
  const [companionWaiting, setCompanionWaiting] = useState(false);
  const [companionWaitingArea, setCompanionWaitingArea] = useState<AreaId>("vila");
  const [companionHp, setCompanionHp] = useState(companionMaxHp(1));
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatUnread, setChatUnread] = useState(0);
  const [chatTab, setChatTab] = useState<"conversa" | "amigos" | "pedidos">("conversa");
  const [pedidosOpen, setPedidosOpen] = useState(false);
  const [pedidoInput, setPedidoInput] = useState("");
  const [pedidoSending, setPedidoSending] = useState(false);
  const [pedidoStatus, setPedidoStatus] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);
  /* online: jogadores reais (presença + chat), igual ao link público */
  const [onlinePlayers, setOnlinePlayers] = useState<RemotePlayer[]>([]);
  const onlineCount = Math.max(1, onlinePlayers.length);
  const remoteRef = useRef<Map<string, RemoteEnt>>(new Map());
  const selfIdRef = useRef("");
  const chatSinceRef = useRef(0);
  const seenRemoteMsgRef = useRef<Set<string>>(new Set());
  const othersOnlineRef = useRef(0);
  /* online: grupo/party e batalha conjunta */
  const [party, setParty] = useState<PartyInfo | null>(null);
  const [partyInviteIn, setPartyInviteIn] = useState<PartyInvite | null>(null);
  const partyRef = useRef<PartyInfo | null>(null);
  partyRef.current = party;
  const partyBattleRef = useRef<PartyBattle | null>(null);
  const claimedRewardsRef = useRef<Set<string>>(new Set());
  const seenInviteRef = useRef("");
  const partySeenAtRef = useRef(0);
  const inviteSeenAtRef = useRef(0);
  /* casamento (só jogador online): pedido recebido,
     pedido enviado esperando resposta, casamento juntando o
     gold e confirmação de divorciar.
     householdRef é o último saldo de gold já sincronizado com
     o servidor (versão + gold) deste personagem. */
  const [incomingProposal, setIncomingProposal] = useState<MarriageProposal | null>(null);
  const [outgoingProposal, setOutgoingProposal] = useState<MarriageProposal | null>(null);
  const [pendingMerge, setPendingMerge] = useState<MarriageInfo | null>(null);
  const [divorceConfirm, setDivorceConfirm] = useState(false);
  const [marriageBusy, setMarriageBusy] = useState(false);
  const householdRef = useRef<{ marriageId: string; version: number; gold: number } | null>(null);
  const marriageSyncingRef = useRef(false);
  /* última sincronização de gold enviada: se a resposta se
     perder, o reenvio usa o mesmo id e o servidor não soma a
     diferença de novo; sentGold é o saldo que foi enviado,
     para ganho novo durante a sincronização não duplicar */
  const marriageSyncAttemptRef = useRef<{
    id: string; marriageId: string; baseVersion: number;
    sentGold: number; uncertain: boolean;
  } | null>(null);
  const mergeSubmittedRef = useRef("");
  const outgoingProposalRef = useRef<MarriageProposal | null>(null);
  outgoingProposalRef.current = outgoingProposal;
  /* menu ao tocar em alguém (jogador online ou NPC) + amizade:
     lista de amigos jogadores, pedidos recebidos/enviados.
     Amigo NPC mora no save (hero.npcFriends). */
  const [personMenu, setPersonMenu] = useState<PersonMenu | null>(null);
  const [friends, setFriends] = useState<FriendInfo[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequest[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequest[]>([]);
  const [friendBusy, setFriendBusy] = useState(false);
  /* pedidos de amizade fechados com "Agora não": não reabrem a
     janelinha, mas continuam esperando em Chat Global > Amigos */
  const [dismissedFriendRequestIds, setDismissedFriendRequestIds] = useState<string[]>([]);
  /* pedidos de amizade já avisados com som, para não apitar a
     cada consulta enquanto o pedido espera resposta */
  const seenFriendRequestRef = useRef<Set<string>>(new Set());
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState("");
  const pendingRequests = changeRequests.filter((r) => r.status === "pendente").length;
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;
  const chatMessagesRef = useRef<ChatMessage[]>([]);
  chatMessagesRef.current = chatMessages;
  const [shopOpen, setShopOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  /* janela grande da mochila separada (botão da mochila no
     lugar dos Pedidos): 16 slots sobre o mapa, só o que está
     guardado nela; as setinhas de baixo alternam com a
     armadura, igual às do painel inferior */
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryMode, setInventoryMode] = useState<"inventario" | "armadura">("inventario");
  const inventoryOpenRef = useRef(false);
  inventoryOpenRef.current = inventoryOpen;
  const [selection, setSelection] = useState<Selection | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  /* avisos antes de descer a escada do Calabouço (pedido de
     Cauã): 1 = "seu nível é muito baixo", 2 = tesouro e
     guardião; só o segundo Sim libera a entrada, e toda
     tentativa nova pede os dois de novo */
  const [calaboucoConfirm, setCalaboucoConfirm] = useState<0 | 1 | 2>(0);
  /* batalha automática no mapa: alvo atual e recarga da habilidade,
     para o botão de ação virar a habilidade da vocação perto do mob */
  const [combatUi, setCombatUi] = useState<{
    targetId: number | null; skillReadyAt: number;
    warriorBuffs: Partial<Record<WarriorSkillId, WarriorBuffState>>;
    warriorCd: Partial<Record<WarriorSkillId, number>>;
    ultimoReadyAt: number;
  }>({ targetId: null, skillReadyAt: 0, warriorBuffs: {}, warriorCd: {}, ultimoReadyAt: 0 });
  const [combatNow, setCombatNow] = useState(0);
  /* árvore do Guerreiro na tela de Habilidades: aviso de compra/
     reset e confirmação do reset gratuito */
  const [warriorNotice, setWarriorNotice] = useState("");
  const [confirmWarriorReset, setConfirmWarriorReset] = useState(false);
  const [selectedWarriorSkill, setSelectedWarriorSkill] = useState<WarriorSkillId>("golpe-poderoso");
  /* tela de detalhe da habilidade (2026-12-17, organização do
     vídeo de Cauã): tocar numa linha da lista abre a tela dela
     com descrição, estrelas e pontos restantes; abaixo de 5
     estrelas os botões são Aumentar / Maximizar / Detalhes e
     com 5 estrelas só Escolher / Detalhes. "Detalhes" abre as
     informações completas dentro da própria tela. */
  const [warriorDetailOpen, setWarriorDetailOpen] = useState(false);
  const [warriorDetailInfoOpen, setWarriorDetailInfoOpen] = useState(false);
  /* tela própria da árvore: "treino" guarda ataque básico,
     habilidade da vocação e treinamento fora dela, sem vazar */
  const [warriorViewTab, setWarriorViewTab] = useState<"arvore" | "treino">("arvore");
  useEffect(() => {
    /* relógio da barra/recargas: anda com mob perto ou com
       recarga/buff da árvore pendente, e para quando acaba */
    const pending = Math.max(
      combatUi.skillReadyAt,
      ...Object.values(combatUi.warriorBuffs).map((b) => b?.until ?? 0),
      combatUi.ultimoReadyAt, ...Object.values(combatUi.warriorCd).map((v) => v ?? 0),
    );
    if (combatUi.targetId === null && pending <= performance.now()) return;
    setCombatNow(performance.now());
    const id = window.setInterval(() => setCombatNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, [combatUi]);
  /* quando o Guerreiro Dourado foi equipado no Status (animação de transformação) */
  const [goldenTransformAt] = useState(0);
  /* quando o Coelho Sombrio foi equipado no Status (lampejo das asas) */
  const [coelhoTransformAt] = useState(0);
  /* quando o Casaco Prateado foi equipado no Status (aura azul) */
  const [prateadoTransformAt] = useState(0);
  /* quando o Traje do Criador foi equipado/desbloqueado no Status (vórtice azul) */
  const [criadorTransformAt, setCriadorTransformAt] = useState(0);
  /* quando o Manto Sombrio foi equipado no Status (chama roxa) */
  const [sombrioTransformAt] = useState(0);
  /* quando o Personagem Principal foi equipado no Status (ataque de espadinha) */
  const [principalTransformAt, setPrincipalTransformAt] = useState(0);
  /* prompt escondido do código (só abre com 5 toques seguidos no
     nome do herói no topo do menu Herói; nada dele aparece antes) */
  const [creatorCode, setCreatorCode] = useState("");
  const [creatorCodeError, setCreatorCodeError] = useState("");
  const [creatorCodeBusy, setCreatorCodeBusy] = useState(false);
  const [creatorCodePromptOpen, setCreatorCodePromptOpen] = useState(false);
  const creatorNameTapsRef = useRef({ count: 0, lastAt: 0 });
  const [toast, setToast] = useState("");
  /* "Bem-vindo de volta" fica como estava antes da melhoria
     das notificações (correção de Cauã em 2026-12-17): faixa
     fina centralizada própria, fora da fila lateral */
  const [welcomeToast, setWelcomeToast] = useState("");
  const [interactLabel, setInteractLabel] = useState("");
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  /* painel inferior direito: as setinhas circulares alternam entre
     a bag de mão (9 slots) e os equipamentos/armadura vestidos */
  const [bagPanelMode, setBagPanelMode] = useState<"inventario" | "armadura">("inventario");
  const [savedAt, setSavedAt] = useState("");
  const [minimapOpen, setMinimapOpen] = useState<boolean>(() => {
    try { return localStorage.getItem("vale-do-amanhecer:v3:minimap-open") !== "0"; } catch { return true; }
  });
  const toggleMinimap = () => {
    setMinimapOpen((v) => {
      try { localStorage.setItem("vale-do-amanhecer:v3:minimap-open", v ? "0" : "1"); } catch { /* ignore */ }
      return !v;
    });
  };
  const toggleMinimapRef = useRef(toggleMinimap);
  toggleMinimapRef.current = toggleMinimap;

  const slotsRef = useRef<(SaveData | null)[]>(emptySlots());
  const activeSlotRef = useRef(-1);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  /* Os slots visíveis são sempre de um dono só: o boneco local
     sem login ou a conta logada. A outra coleção fica guardada
     à parte neste aparelho, sem ocupar slot nem bloquear a
     seleção: sem login, os personagens da conta registrada
     ficam escondidos e os slots livres criam boneco local novo;
     logando, os da conta aparecem e o local fica guardado. */
  const stashGuestSave = () => {
    writeLocal(GUEST_SAVE_KEY, serializeCollection(
      slotsRef.current, activeSlotRef.current, GUEST_OWNER,
    ));
    writeLocal("vale-do-amanhecer:v3:save-local", null);
    writeLocal("vale-do-amanhecer:v3:account-saved-username-local", null);
  };
  const stashHiddenAccountSave = (
    username: string, hiddenSlots: (SaveData | null)[], hiddenActive: number,
    savedAt = Date.now(),
  ) => {
    writeLocal(HIDDEN_ACCOUNT_SAVE_KEY, serializeCollection(
      hiddenSlots, hiddenActive, username, savedAt,
    ));
    rememberHiddenAccount(username, hiddenSlots.some(Boolean));
  };
  const clearHiddenAccountSaveIfSame = (username: string) => {
    if (hiddenAccountUsernameRef.current !== username) return;
    writeLocal(HIDDEN_ACCOUNT_SAVE_KEY, null);
    rememberHiddenAccount(username, false);
  };
  const readGuestCollection = (): SaveCollection | null => {
    const guest = parseSaveCollection(readLocal(GUEST_SAVE_KEY));
    /* formato anterior: o save local guardado à parte enquanto
       logado ficava em outra chave, com marcador quando era de
       outra conta registrada — migra sem apagar ninguém */
    const legacy = parseSaveCollection(readLocal("vale-do-amanhecer:v3:save-local"));
    const legacyMarker = readLocal("vale-do-amanhecer:v3:account-saved-username-local");
    if (legacy?.slots.some(Boolean) && legacyMarker
      && !parseSaveCollection(readLocal(HIDDEN_ACCOUNT_SAVE_KEY))) {
      stashHiddenAccountSave(legacyMarker, legacy.slots, legacy.activeSlot);
    }
    writeLocal("vale-do-amanhecer:v3:save-local", null);
    writeLocal("vale-do-amanhecer:v3:account-saved-username-local", null);
    if (guest) return guest;
    if (legacy && !legacyMarker) return legacy;
    return null;
  };
  /* fila de salvamento no servidor: um save nunca passa na frente do
     outro e sobrescreve um mais novo (troca de personagem, apagar) */
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  /* Máquina de estados do herói (relatório do vídeo didático):
     state "idle" = parado no centro do bloco, olhando para a
     última direção (dir/facing nunca reseta sozinho);
     state "walk" = deslizando para o bloco vizinho, com a
     entrada travada até chegar no centro (trocar de direção no
     meio só vale no bloco seguinte). pushing = empurrando
     parede/porta/escada/borda: só vira para lá (Idle virado),
     sem animação de andar no lugar; os gatilhos de porta/portal
     leem pushing em vez de fingir que ele está andando.
     walkDist = pixels já deslizados a pé/montado: os quadros do
     andar saem dessa distância, sincronizados com o deslize,
     nunca de um relógio solto. (x, y) é a linha dos pés: é nela
     que a colisão confere e é o depthY do Y-Sort. */
  const posRef = useRef({
    x: 800, y: 700, dir: "down" as Dir, frame: 0, moving: false, run: 0,
    state: "idle" as "idle" | "walk", pushing: false, walkDist: 0,
  });
  const heroRef = useRef<Hero | null>(null);
  const progressRef = useRef(progress);
  const areaRef = useRef<AreaId>("vila");
  const keysRef = useRef<Set<string>>(new Set());
  /* teclas de direção na ordem em que foram apertadas: vale só a
     última, então segurar W+D nunca soma os eixos na diagonal */
  const movementKeysRef = useRef<string[]>([]);
  const joyRef = useRef({ x: 0, y: 0 });
  const joyAxisRef = useRef<"x" | "y" | null>(null);
  /* destino do toque no mapa: caminho nas 4 direções até o ponto
     tocado (marcadorzinho no chão). Joystick/teclado cancela. */
  const autoRef = useRef<{
    dest: { x: number; y: number };
    path: { x: number; y: number }[];
    stuckFor: number;
    repaths: number;
  } | null>(null);
  const camRef = useRef({ x: 0, y: 0, zoom: 1 });
  /* passo de bloco do herói em andamento + área do quadro anterior
     (trocar de área cancela o passo e realinha na grade) */
  const heroStepRef = useRef<GridStep | null>(null);
  const gridAreaRef = useRef<AreaId>("vila");
  const pausedRef = useRef(false);
  const monstersRef = useRef<MonsterEnt[]>([]);
  const chickensRef = useRef<ChickenEnt[]>([]);
  const npcsRef = useRef<NpcEnt[]>([]);
  const collectedRef = useRef<Map<string, number>>(new Map());
  /* exploração do minimapa do personagem ativo, por área: o preto
     vai abrindo ao redor do herói conforme ele anda */
  const exploredRef = useRef<ExploredGrids>(emptyExploredGrids());
  const graceRef = useRef(0);
  const portalCdRef = useRef(0);
  /* aviso do Calabouço armado: abre uma vez ao pisar na escada
     e só rearma depois de sair da frente dela, para o Não não
     ficar reabrindo enquanto o jogador empurra a escada */
  const calaboucoPromptArmedRef = useRef(true);
  /* aviso do portal selado da última seção: só repete depois de
     sair de cima do portal e pisar de novo */
  const portalAzulSeladoRef = useRef(false);
  const dialogueEffectRef = useRef<(() => void) | null>(null);
  const combatRef = useRef<MapCombat>(freshCombat());
  const combatUiRef = useRef<{
    targetId: number | null; skillReadyAt: number;
    warriorBuffs: Partial<Record<WarriorSkillId, WarriorBuffState>>;
    warriorCd: Partial<Record<WarriorSkillId, number>>;
    ultimoReadyAt: number;
  }>({ targetId: null, skillReadyAt: 0, warriorBuffs: {}, warriorCd: {}, ultimoReadyAt: 0 });
  const resetCombat = () => {
    /* recargas e buffs da árvore sobrevivem à troca de área/
       alvo (senão trocar de mapa zerava recarga de graça) */
    const prev = combatRef.current;
    combatRef.current = {
      ...freshCombat(),
      warriorBuffs: prev.warriorBuffs, warriorCd: prev.warriorCd,
      ultimoReadyAt: prev.ultimoReadyAt, regenNextAt: prev.regenNextAt,
      partyStartAt: prev.partyStartAt, partyPending: prev.partyPending,
    };
    combatUiRef.current = {
      targetId: null, skillReadyAt: 0,
      warriorBuffs: prev.warriorBuffs, warriorCd: prev.warriorCd,
      ultimoReadyAt: prev.ultimoReadyAt,
    };
    setCombatUi(combatUiRef.current);
  };
  const interactRef = useRef<{ kind: string; id: string; label: string } | null>(null);
  const toastTimer = useRef<number>(0);
  /* fila dos avisos (2026-12-17, pedido de Cauã: notificação
     poluindo a tela): um aviso por vez, no máximo dois
     esperando, repetido igual agrupa com ×N em vez de
     empilhar/reabrir faixa nova a cada drop igual */
  const toastCurrentRef = useRef("");
  const toastRepeatRef = useRef(1);
  const toastQueueRef = useRef<{ msg: string; duration: number; count: number }[]>([]);
  const welcomeToastTimer = useRef<number>(0);
  const floaterId = useRef(0);
  const companionRef = useRef({
    x: 728, y: 728, dir: "down" as Dir, frame: 0, moving: false, walkDist: 0,
    speech: "", speechUntil: 0, nextSpeechAt: 0, stuckFor: 0, nextRegenAt: 0,
    step: null as GridStep | null,
  });
  const companionActiveRef = useRef(true);
  const companionWaitingRef = useRef(false);
  const companionWaitingAreaRef = useRef<AreaId>("vila");
  const companionHpRef = useRef(companionMaxHp(1));
  const heroSpeechRef = useRef({ text: "", until: 0 });
  /* transição de montar/desmontar da Raposa de Fogo no mapa */
  const mountTransitionRef = useRef<{ kind: "montar" | "desmontar"; startedAt: number | null; until: number } | null>(null);

  heroRef.current = hero;
  progressRef.current = progress;
  areaRef.current = area;
  companionActiveRef.current = companionActive;
  companionWaitingRef.current = companionWaiting;
  companionWaitingAreaRef.current = companionWaitingArea;
  companionHpRef.current = companionHp;
  /* pedido de amizade esperando na janelinha (o primeiro que
     não foi fechado com "Agora não" e não está atrás de outra
     janela maior: casamento, chat ou diálogo) */
  const friendModalRequest = !chatOpen && !incomingProposal && !pendingMerge &&
    !dialogue
    ? incomingFriendRequests.find(
        (r) => !dismissedFriendRequestIds.includes(r.id),
      ) ?? null
    : null;
  pausedRef.current = !!(dialogue || shopOpen || bagOpen || inventoryOpen || confirmReset || calaboucoConfirm || selection || sidePanel || chatOpen || pedidosOpen || partyInviteIn || accountOpen || incomingProposal || pendingMerge || divorceConfirm || personMenu || friendModalRequest);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  /* colisão da árvore composta acompanha o interruptor do OPTION:
     desligado, vale a elipse da árvore antiga (ver compound.ts) */
  setCompoundTreeTestEnabled(settings.compoundTreeTest);
  /* posições do editor sincronizadas com os módulos: desenho,
     colisão e minimapa leem daqui (compostos + trilha inteira) */
  setCompoundPlacements(compoundPlacements);
  setTrailEdits(trailEdits);
  const objectEditorRef = useRef({
    open: false, mode: "mover" as "mover" | "adicionar" | "terreno",
    selectedId: null as string | null,
    catalogKind: "arvore" as TrailCatalogKind,
    paint: "terra" as TrailTerrainPaint,
    preview: null as { x: number; y: number } | null,
    selected: null as TrailEditable | null,
  });
  objectEditorRef.current = {
    open: objectEditorOpen, mode: editorMode, selectedId: editorSelectedId,
    catalogKind: editorCatalogKind, paint: editorPaint, preview: editorPreview,
    selected: objectEditorRef.current.selected,
  };
  const audioRef = useRef<AudioContext | null>(null);
  const playSound = (freq = 660, dur = 0.09) => {
    if (!settingsRef.current.sound) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + dur);
    } catch { /* sem áudio neste aparelho */ }
  };
  const buzz = (ms = 35) => {
    if (settingsRef.current.vibration) { try { navigator.vibrate?.(ms); } catch { /* ignore */ } }
  };
  const updateSettings = (patch: Partial<GameSettings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      try { localStorage.setItem("vale-do-amanhecer:v3:settings", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const openSidePanel = (panel: SidePanel) => {
    playSound(panel === "menu" ? 520 : 700);
    if (panel === "menu") setMenuPage("lista");
    if (panel === "personagem") {
      creatorNameTapsRef.current = { count: 0, lastAt: 0 };
      setCreatorCodePromptOpen(false);
      setCreatorCode("");
      setCreatorCodeError("");
    }
    setSidePanel(panel);
  };

  /* avisos do jogo (pedido de Cauã em 2026-12-17: as
     notificações poluíam a tela — a faixa larga no centro
     tapava personagem e mapa a cada drop). Agora todo aviso
     é uma faixinha fina e pequena encostada na lateral
     esquerda (ver renders), some rápido conforme o tamanho
     do texto, nunca empilha: um por vez, fila de no máximo
     dois esperando (o mais novo ganha o lugar do mais velho
     da fila, sem backlog) e aviso repetido igual — drop da
     mesma poção, por exemplo — agrupa no mesmo aviso com
     ×N, só renovando o tempo curto. */
  const displayToast = (msg: string, duration: number, count: number) => {
    toastCurrentRef.current = msg;
    toastRepeatRef.current = count;
    setToast(count > 1 ? `${msg} ×${count}` : msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(advanceToast, duration);
  };
  const advanceToast = () => {
    const next = toastQueueRef.current.shift();
    if (next) {
      displayToast(next.msg, next.duration, next.count);
    } else {
      toastCurrentRef.current = "";
      toastRepeatRef.current = 1;
      setToast("");
    }
  };
  const showToast = (msg: string, durationMs?: number) => {
    const clean = msg.trim();
    if (!clean) return;
    /* tempo curto de leitura: aviso curtinho some em ~1,7s,
       texto longo ganha no máximo 3,2s — nada fica 3,4s+
       tapando o mapa como antes */
    const duration = Math.max(1200, Math.min(
      durationMs ?? (clean.length > 110 ? 3000 : clean.length > 55 ? 2300 : 1750),
      3200,
    ));
    if (toastCurrentRef.current === clean) {
      /* repetido igual: agrupa com ×N no aviso que já está
         na tela, sem faixa nova nem pilha */
      displayToast(clean, Math.min(duration, 2000), toastRepeatRef.current + 1);
      return;
    }
    if (toastCurrentRef.current) {
      const queued = toastQueueRef.current.find((q) => q.msg === clean);
      if (queued) {
        queued.count += 1;
        return;
      }
      if (toastQueueRef.current.length >= 2) toastQueueRef.current.shift();
      toastQueueRef.current.push({ msg: clean, duration, count: 1 });
      return;
    }
    displayToast(clean, duration, 1);
  };

  /* "Bem-vindo de volta": como estava antes (correção de
     Cauã em 2026-12-17) — faixa fina centralizada e tempo
     original (1,5s), fora da fila lateral das outras
     notificações */
  const showWelcomeToast = (msg: string, durationMs: number) => {
    setWelcomeToast(msg);
    window.clearTimeout(welcomeToastTimer.current);
    welcomeToastTimer.current = window.setTimeout(() => setWelcomeToast(""), durationMs);
  };

  /* ---------- editor completo da trilha (teste) ---------- */
  /* Tudo que dá para selecionar numa região: cenário (game.ts)
     + pedra ID 2660/árvore composta + NPCs + monstros +
     galinhas, com a posição atual de cada um (entidade viva
     onde ela está; apagado marcado, para colocar de volta). */
  const editorEditables = (areaId: TrailAreaId): TrailEditable[] => {
    const out = trailEditableScenery(areaId);
    if (areaId === "oeste") {
      out.push({
        id: "composto-pedra", area: areaId, kind: "composto-pedra",
        label: "Pedra ID 2660",
        x: compoundPlacements.pedra.x, y: compoundPlacements.pedra.y,
        /* áreas limpas (só o chão): composto fora do mapa até
           ser colocado de volta pela lista, igual ao resto */
        removed: compoundPlacements.pedra.removed
          || trailObjectRemoved("composto-pedra"),
        hitR: 72, hitTop: 84, added: false,
      });
      if (settings.compoundTreeTest) {
        out.push({
          id: "composto-arvore", area: areaId, kind: "composto-arvore",
          label: "Árvore composta",
          x: compoundPlacements.arvore.x, y: compoundPlacements.arvore.y,
          removed: compoundPlacements.arvore.removed
            || trailObjectRemoved("composto-arvore"),
          hitR: 58, hitTop: 150, added: false,
        });
      }
    }
    for (const npc of NPCS) {
      if ((npc.area ?? "vila") !== areaId) continue;
      const ent = npcsRef.current.find((n) => n.id === npc.id);
      const home = editedTrailPos(`npc-${npc.id}`, npc.x, npc.y);
      out.push({
        id: `npc-${npc.id}`, area: areaId, kind: "npc",
        label: `${npc.name} (NPC)`,
        x: ent?.x ?? home.x, y: ent?.y ?? home.y,
        removed: home.removed, hitR: 42, hitTop: npc.small ? 76 : 108,
        added: false,
      });
    }
    const mobCounts = new Map<string, number>();
    SPAWNS.forEach((spawn, i) => {
      if (spawn.area !== areaId) return;
      const name = MONSTERS[spawn.type].name;
      const n = (mobCounts.get(name) ?? 0) + 1;
      mobCounts.set(name, n);
      const ent = monstersRef.current.find((m) => m.spawnKey === `mob-${i}`);
      const home = editedTrailPos(`mob-${i}`, spawn.x, spawn.y);
      out.push({
        id: `mob-${i}`, area: areaId, kind: "mob",
        label: `${name} ${n}`,
        x: ent?.x ?? home.x, y: ent?.y ?? home.y,
        /* Fantasma da Trilha e Vampiros do Oeste aparecem
           mesmo com as áreas limpas (teste visível sem
           restaurar o mapa); só somem se Cauã apagar eles
           de propósito no editor */
        removed: spawn.type === "fantasma-oeste" || spawn.type.startsWith("vampiro-")
          ? trailObjectExplicitlyRemoved(`mob-${i}`) : home.removed,
        hitR: 44, hitTop: 84, added: false,
      });
    });
    let chickenN = 0;
    for (const spot of CHICKEN_SPOTS) {
      if (spot.area !== areaId) continue;
      chickenN += 1;
      const ent = chickensRef.current.find((c) => c.key === spot.key);
      const home = editedTrailPos(spot.key, spot.x, spot.y);
      out.push({
        id: spot.key, area: areaId, kind: "galinha",
        label: `Galinha ${chickenN}`,
        x: ent?.x ?? home.x, y: ent?.y ?? home.y,
        removed: home.removed, hitR: 32, hitTop: 48, added: false,
      });
    }
    for (const obj of addedTrailObjects(areaId)) {
      if (obj.kind !== "galinha" && obj.kind !== "slime" && obj.kind !== "lobo"
        && obj.kind !== "goblin" && obj.kind !== "esqueleto" && obj.kind !== "fantasma"
        && obj.kind !== "vampiro") continue;
      const ent = obj.kind === "galinha"
        ? chickensRef.current.find((c) => c.key === obj.id)
        : monstersRef.current.find((m) => m.spawnKey === obj.id);
      out.push({
        id: obj.id, area: areaId, kind: obj.kind,
        label: `${trailCatalogLabel(obj.kind)} (novo)`,
        x: ent?.x ?? obj.x, y: ent?.y ?? obj.y,
        removed: false, hitR: obj.kind === "galinha" ? 32 : 44,
        hitTop: obj.kind === "galinha" ? 48 : 84, added: true,
      });
    }
    return out;
  };
  const editorSelected = objectEditorOpen && isTrailArea(area)
    ? editorEditables(area).find((e) => e.id === editorSelectedId) ?? null
    : null;
  objectEditorRef.current.selected = editorSelected;

  /* aplica um estado novo do editor (trilha + compostos):
     guarda o anterior no desfazer, salva neste aparelho e
     sincroniza desenho/colisão/minimapa/entidades na hora */
  const applyEditorState = (
    nextTrail: TrailEdits, nextCompound: CompoundPlacements, msg: string,
    pushUndo = true,
  ) => {
    if (pushUndo) {
      setEditorUndo((stack) => [...stack.slice(-29), {
        trail: cloneTrailEdits(trailEdits), compound: compoundPlacements,
      }]);
    }
    setTrailEditsState(nextTrail);
    setTrailEdits(nextTrail);
    saveTrailEdits(nextTrail);
    setCompoundPlacementsState(nextCompound);
    setCompoundPlacements(nextCompound);
    saveCompoundPlacements(nextCompound);
    syncTrailEntitiesRef.current();
    setEditorPreview(null);
    setEditorConfirmRestore(false);
    setEditorConfirmClear(false);
    showToast(msg);
    playSound(700);
    buzz(18);
  };
  const openObjectEditor = () => {
    setSidePanel(null);
    if (!isTrailArea(areaRef.current)) {
      showToast("O editor é da trilha nova, cara: Região Oeste, Aldeia do Rio e Campos Dourados. Vai pra lá e abre de novo nas Configurações.");
      return;
    }
    autoRef.current = null;
    setEditorMode("mover");
    setEditorPreview(null);
    setEditorListOpen(false);
    setEditorMinimized(false);
    setEditorConfirmRestore(false);
    setEditorConfirmClear(false);
    setObjectEditorOpen(true);
    playSound(700);
  };
  const closeObjectEditor = () => {
    setObjectEditorOpen(false);
    setEditorPreview(null);
    setEditorListOpen(false);
    setEditorMinimized(false);
    setEditorConfirmRestore(false);
    setEditorConfirmClear(false);
    playSound(520);
  };
  const confirmEditorPreview = () => {
    if (!editorPreview || !isTrailArea(area)) return;
    const at = editorPreview;
    if (editorMode === "terreno") {
      const key = trailTerrainKey(area, at.x, at.y);
      const next = cloneTrailEdits(trailEdits);
      /* pintar igual ao original no bloco 64x64 inteiro limpa a
         pintura; se a borda do caminho corta o bloco, a pintura
         fica guardada para o bloco todo virar terra/grama */
      const wantDirt = editorPaint === "terra";
      const originalEverywhere = [-31, -16, 0, 16, 31].every((dx) =>
        [-31, -16, 0, 16, 31].every((dy) =>
          trailOriginalDirt(area, at.x + dx, at.y + dy) === wantDirt));
      if (originalEverywhere) {
        delete next.terrain[key];
      } else {
        next.terrain[key] = editorPaint;
      }
      applyEditorState(next, compoundPlacements,
        editorPaint === "terra"
          ? `Caminho de terra pintado em X ${at.x} · Y ${at.y}. Salvo neste aparelho.`
          : `Grama pintada em X ${at.x} · Y ${at.y} (caminho apagado ali). Salvo neste aparelho.`);
      return;
    }
    if (editorMode === "adicionar") {
      const obj: TrailAddedObject = {
        id: `novo-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
        area, kind: editorCatalogKind, x: at.x, y: at.y,
      };
      const next = cloneTrailEdits(trailEdits);
      next.added.push(obj);
      applyEditorState(next, compoundPlacements,
        `${trailCatalogLabel(editorCatalogKind)} no mapa em X ${at.x} · Y ${at.y}. Toca outro bloco para adicionar outro, ou muda para Mover para ajustar.`);
      return;
    }
    const selected = editorSelected;
    if (!selected) return;
    if (selected.id === "composto-pedra" || selected.id === "composto-arvore") {
      const cid: CompoundObjectId = selected.id === "composto-pedra" ? "pedra" : "arvore";
      /* áreas limpas: override próprio marca que este composto
         foi colocado de volta um a um (o resto segue só chão) */
      const nextTrail = cloneTrailEdits(trailEdits);
      if (nextTrail.cleared) {
        nextTrail.overrides[selected.id] = { x: at.x, y: at.y, removed: false };
      }
      applyEditorState(nextTrail, {
        ...compoundPlacements, [cid]: { x: at.x, y: at.y, removed: false },
      }, `${selected.label} ${selected.removed ? "colocada" : "movida"} para X ${at.x} · Y ${at.y}. Salvo neste aparelho.`);
      return;
    }
    const next = cloneTrailEdits(trailEdits);
    if (selected.added) {
      const obj = next.added.find((a) => a.id === selected.id);
      if (obj) { obj.x = at.x; obj.y = at.y; }
    } else {
      next.overrides[selected.id] = { x: at.x, y: at.y, removed: false };
    }
    applyEditorState(next, compoundPlacements,
      `${selected.label} ${selected.removed ? "colocado de volta" : "movido"} para X ${at.x} · Y ${at.y}. Salvo neste aparelho.`);
  };
  const removeEditorSelected = () => {
    const selected = editorSelected;
    if (!selected || selected.removed) return;
    if (selected.id === "composto-pedra" || selected.id === "composto-arvore") {
      const cid: CompoundObjectId = selected.id === "composto-pedra" ? "pedra" : "arvore";
      const nextTrail = cloneTrailEdits(trailEdits);
      delete nextTrail.overrides[selected.id];
      applyEditorState(nextTrail, {
        ...compoundPlacements,
        [cid]: { ...compoundPlacements[cid], removed: true },
      }, `${selected.label} apagada do mapa. Desfazer ou Restaurar traz de volta.`);
      return;
    }
    const next = cloneTrailEdits(trailEdits);
    if (selected.added) {
      next.added = next.added.filter((a) => a.id !== selected.id);
      setEditorSelectedId(null);
    } else {
      next.overrides[selected.id] = { x: selected.x, y: selected.y, removed: true };
    }
    applyEditorState(next, compoundPlacements,
      `${selected.label} apagado do mapa. Quest e save não mudam: Desfazer ou Restaurar traz de volta.`);
  };
  const undoEditorEdit = () => {
    const previous = editorUndo[editorUndo.length - 1];
    if (!previous) return;
    setEditorUndo((stack) => stack.slice(0, -1));
    applyEditorState(previous.trail, previous.compound,
      "Desfeito: voltou para como estava antes da última edição.", false);
    playSound(520);
  };
  const restoreEditorOriginal = () => {
    applyEditorState(emptyTrailEdits(), {
      arvore: { ...COMPOUND_DEFAULT_PLACEMENTS.arvore },
      pedra: { ...COMPOUND_DEFAULT_PLACEMENTS.pedra },
    }, "Mapa restaurado ao original nas três regiões, cara. Desfazer volta as suas edições.");
    setEditorSelectedId(null);
  };
  /* limpar o centro-oeste de novo: Região Oeste, Aldeia do Rio
     e Campos Dourados só com o chão (grama/caminho, pintura de
     terreno fica), sem objeto, casa, NPC, mob ou galinha —
     travessias pelas bordas iguais, outras áreas intactas.
     Reversível: Desfazer volta, Restaurar original traz tudo. */
  const clearEditorAreas = () => {
    applyEditorState({
      overrides: {}, added: [], terrain: { ...trailEdits.terrain },
      cleared: true,
    }, compoundPlacements,
    "Áreas limpas, cara: Região Oeste, Aldeia do Rio e Campos Dourados só com o chão. Desfazer ou Restaurar original traz tudo de volta.");
    setEditorSelectedId(null);
  };

  /* descer a escada do Calabouço: só depois dos dois avisos
     com Sim (calaboucoConfirm). A Raposa de Fogo desmonta na
     descida (escada estreita) e o Cauã jr acompanha. Lá
     dentro espera o Guardião, um único, no fundo da sala. */
  const enterCalabouco = () => {
    const pos = posRef.current;
    autoRef.current = null;
    portalCdRef.current = performance.now() + 1600;
    pos.x = CALABOUCO_ENTRY.x; pos.y = CALABOUCO_ENTRY.y; pos.dir = "down";
    pos.moving = false; pos.run = 0; pos.pushing = false; pos.state = "idle";
    const wasMounted = !!heroRef.current?.mounted;
    if (wasMounted) {
      mountTransitionRef.current = null;
      if (heroRef.current) heroRef.current = { ...heroRef.current, mounted: false };
      setHero((cur) => (cur ? { ...cur, mounted: false } : cur));
    }
    if (companionActiveRef.current && !companionWaitingRef.current) {
      const compSpawn = nearestFreePoint(pos.x - 72, pos.y + 28, "calabouco");
      companionRef.current.x = compSpawn.x;
      companionRef.current.y = compSpawn.y;
      companionRef.current.moving = false;
      companionRef.current.stuckFor = 0;
      window.setTimeout(() => sayCompanion("Calabouço, cara! O Guardião tá lá no fundo... cuidado, rapaz!"), 450);
    }
    setArea("calabouco");
    showToast(wasMounted ? "Calabouço · a Raposa de Fogo espera lá em cima" : "Calabouço");
    playSound(520);
  };

  /* liga/desliga uma configuração do OPTION (vale nos dois painéis:
     menu inicial e dentro do jogo) */
  const toggleSetting = (key: keyof GameSettings, value: boolean) => {
    const next = !value;
    updateSettings({ [key]: next });
    if (key === "sound" && next) window.setTimeout(() => playSound(760), 30);
    if (key === "vibration" && next) window.setTimeout(() => buzz(30), 30);
    if (key === "gridMovement") {
      /* troca na hora e é reversível: cancela passos/destino e o
         loop realinha todo mundo na grade (ligando) ou volta ao
         andar livre original (desligando) */
      heroStepRef.current = null;
      companionRef.current.step = null;
      for (const m of monstersRef.current) m.step = null;
      for (const n of npcsRef.current) n.step = null;
      for (const c of chickensRef.current) c.step = null;
      autoRef.current = null;
      showToast(next
        ? "Movimento por bloco ligado (teste): anda bloco a bloco, tipo TibiaME."
        : "Movimento por bloco desligado: voltou o andar livre original.");
    }
    if (key === "compoundTreeTest") {
      showToast(next
        ? "Árvore composta ligada (teste): uma árvore de várias peças na Região Oeste, perto da entrada."
        : "Árvore composta desligada: voltou a árvore antiga no mesmo lugar.");
    }
  };

  /* Desbloqueio escondido do Traje do Criador: 5 toques seguidos
     (no máximo 2,5s entre um toque e outro) no nome do herói, na
     barra do topo do menu Herói, abrem um prompt discreto só com
     "Código:" — sem texto que revele traje especial. Quem já
     desbloqueou não abre nada. */
  const tapHeroNameForCreatorCode = () => {
    if (!hero || hero.criadorUnlocked || creatorCodePromptOpen) return;
    const now = Date.now();
    const prev = creatorNameTapsRef.current;
    const count = now - prev.lastAt <= 2500 ? prev.count + 1 : 1;
    creatorNameTapsRef.current = { count: count >= 5 ? 0 : count, lastAt: now };
    if (count >= 5) {
      setCreatorCode("");
      setCreatorCodeError("");
      setCreatorCodePromptOpen(true);
    }
  };
  const closeCreatorCodePrompt = () => {
    setCreatorCodePromptOpen(false);
    setCreatorCode("");
    setCreatorCodeError("");
    creatorNameTapsRef.current = { count: 0, lastAt: 0 };
  };
  const submitCreatorCode = async () => {
    if (creatorCodeBusy) return;
    if (!creatorCode.trim()) { setCreatorCodeError("Digite o código."); return; }
    setCreatorCodeBusy(true);
    try {
      if (await isCreatorCode(creatorCode)) {
        closeCreatorCodePrompt();
        setCriadorTransformAt(Date.now());
        setHero((cur) => (cur ? { ...cur, ...CRIADOR_LOOK, gender: cur.gender, outfitChosen: true, goldenChosen: true, rabbitChosen: true, prateadoChosen: true, criadorChosen: true, principalChosen: true, cavaleiroChosen: true, principalLpcChosen: true, criadorUnlocked: true } : cur));
        setHeroPage("status");
        showToast("Traje do Criador desbloqueado e vestido!");
        playSound(880);
      } else {
        closeCreatorCodePrompt();
        showToast("Código não reconhecido.");
      }
    } catch {
      closeCreatorCodePrompt();
      showToast("Código não reconhecido.");
    } finally {
      setCreatorCodeBusy(false);
    }
  };

  /* Montar/desmontar a Raposa de Fogo (menu Herói > Montaria,
     botão rápido do mapa ou tecla R). O estado fica salvo no
     personagem; a transição é o herói pulando para a sela. */
  const toggleMount = (closeMenu = false) => {
    const h = heroRef.current;
    if (!h || screenRef.current !== "game") return;
    if (mountTransitionRef.current) return;
    const next = !h.mounted;
    /* o relógio da transição é o do desenho (requestAnimationFrame):
       startedAt nasce no primeiro quadro, então a animação sempre
       avança mesmo se o relógio do clique estiver adiantado */
    mountTransitionRef.current = {
      kind: next ? "montar" : "desmontar",
      startedAt: null,
      until: Number.POSITIVE_INFINITY,
    };
    autoRef.current = null;
    posRef.current.moving = false;
    posRef.current.pushing = false;
    posRef.current.state = "idle";
    posRef.current.run = 0;
    heroRef.current = { ...h, mounted: next };
    setHero((cur) => (cur ? { ...cur, mounted: next } : cur));
    playSound(next ? 760 : 520);
    buzz(30);
    if (closeMenu) setSidePanel(null);
    showToast(next
      ? "Você montou na Raposa de Fogo! Empurre o joystick até o fim para correr."
      : "Você desmontou da Raposa de Fogo.");
  };
  const toggleMountRef = useRef(toggleMount);
  toggleMountRef.current = toggleMount;

  /* Cauã jr fala num balãozinho sobre a cabeça dele, sem poluir a tela */
  const sayCompanion = (text: string, ms = 3000) => {
    if (!companionActiveRef.current) return;
    companionRef.current.speech = text;
    companionRef.current.speechUntil = performance.now() + ms;
    companionRef.current.nextSpeechAt = performance.now() + rand(20000, 38000);
  };
  const partySelf = (): PartySelf | null => {
    const h = heroRef.current; const slot = activeSlotRef.current;
    if (!h || slot < 0) return null;
    return {
      slot, name: h.name, level: h.level, vocation: h.vocation,
      hp: h.hp, maxHp: h.maxHp, area: areaRef.current,
    };
  };
  const leavePartyQuiet = () => {
    const self = partySelf();
    if (self && partyRef.current) void partyLeave(self);
    setParty(null); setPartyInviteIn(null);
    partyBattleRef.current = null;
  };
  const companionHere = () =>
    companionActiveRef.current &&
    (!companionWaitingRef.current || companionWaitingAreaRef.current === areaRef.current);

  /* entidades valendo o editor da trilha: mob/NPC/galinha
     movido nasce e vaga na casa nova, apagado não nasce, e o
     adicionado pelo catálogo nasce de verdade (mob novo conta
     para a quest igual aos outros, pelo tipo e região). */
  const addedMonsterType = (kind: TrailCatalogKind): MonsterType | null =>
    kind === "slime" ? "slime-paz" : kind === "lobo" ? "lobo"
    : kind === "goblin" ? "goblin" : kind === "esqueleto" ? "esqueleto"
    : kind === "fantasma" ? "fantasma-oeste"
    : kind === "vampiro" ? "vampiro-verde" : null;
  const makeMonster = (
    id: number, spawnKey: string, type: MonsterType, areaId: AreaId,
    x: number, y: number,
  ): MonsterEnt => ({
    id, spawnKey, type, area: areaId, x, y, hx: x, hy: y,
    dir: type === "guardiao" || type === "fantasma-oeste" || type.startsWith("vampiro-") || (type === "lobo" && areaId === "floresta-paz") ? "down" : "right",
    moveDir: "down", vx: 0, vy: 0, timer: rand(0, 2), alive: true, respawnAt: 0, chaseDir: null,
    hp: MONSTERS[type].hp, maxHp: MONSTERS[type].hp,
    nextAttackAt: 0, attackUntil: 0, hurtUntil: 0, attackStartedAt: 0, diedAt: 0, step: null,
  });
  const desiredMonsters = (): MonsterEnt[] => {
    const out: MonsterEnt[] = [];
    SPAWNS.forEach((spawn, i) => {
      if (isTrailArea(spawn.area)) {
        const home = editedTrailPos(`mob-${i}`, spawn.x, spawn.y);
        /* Fantasma da Trilha e Vampiros do Oeste: nascem
           mesmo com as áreas limpas (só o chão), para o teste
           ficar visível; apagar/mover eles pelo editor
           continua valendo */
        const removed = spawn.type === "fantasma-oeste" || spawn.type.startsWith("vampiro-")
          ? trailObjectExplicitlyRemoved(`mob-${i}`) : home.removed;
        if (removed) return;
        out.push(makeMonster(i, `mob-${i}`, spawn.type, spawn.area, home.x, home.y));
      } else {
        out.push(makeMonster(i, `mob-${i}`, spawn.type, spawn.area, spawn.x, spawn.y));
      }
    });
    let addedN = 0;
    for (const areaId of ["oeste", "aldeia", "campos"] as TrailAreaId[]) {
      for (const obj of addedTrailObjects(areaId)) {
        const type = addedMonsterType(obj.kind);
        if (!type) continue;
        out.push(makeMonster(10000 + addedN, obj.id, type, areaId, obj.x, obj.y));
        addedN += 1;
      }
    }
    return out;
  };
  const freshMonsters = (): MonsterEnt[] => desiredMonsters();

  const makeChicken = (
    id: number, key: string, areaId: AreaId, x: number, y: number,
    zone: [number, number, number, number], seed: number,
  ): ChickenEnt => ({
    id, key, area: areaId, x, y, hx: x, hy: y,
    dir: id % 2 === 0 ? 1 : -1,
    moveDir: id % 2 === 0 ? "right" : "left",
    state: "peck", timer: rand(1, 3), phase: rand(0, 2),
    tx: x, ty: y, seed, cluckUntil: 0, fleeCd: 0,
    zone, step: null,
  });
  const desiredChickens = (): ChickenEnt[] => {
    const out: ChickenEnt[] = [];
    CHICKEN_SPOTS.forEach((spot, i) => {
      if (isTrailArea(spot.area)) {
        const home = editedTrailPos(spot.key, spot.x, spot.y);
        if (home.removed) return;
        const dx = home.x - spot.x; const dy = home.y - spot.y;
        out.push(makeChicken(i, spot.key, spot.area, home.x, home.y,
          [spot.zone[0] + dx, spot.zone[1] + dy, spot.zone[2] + dx, spot.zone[3] + dy],
          i * 1.37 + 0.6));
      } else {
        out.push(makeChicken(i, spot.key, spot.area, spot.x, spot.y, spot.zone, i * 1.37 + 0.6));
      }
    });
    let addedN = 0;
    for (const areaId of ["oeste", "aldeia", "campos"] as TrailAreaId[]) {
      for (const obj of addedTrailObjects(areaId)) {
        if (obj.kind !== "galinha") continue;
        out.push(makeChicken(10000 + addedN, obj.id, areaId, obj.x, obj.y,
          [obj.x - 90, obj.y - 50, obj.x + 90, obj.y + 60],
          7.3 + addedN * 1.37));
        addedN += 1;
      }
    }
    return out;
  };
  const freshChickens = (): ChickenEnt[] => desiredChickens();

  const desiredNpcs = (): NpcEnt[] => NPCS.flatMap((npc, i) => {
    const cfg = NPC_ZONES[npc.id] ?? { zone: [npc.x - 60, npc.y - 40, npc.x + 60, npc.y + 40] as [number, number, number, number], speed: 40 };
    const areaId = npc.area ?? "vila";
    let home = { x: npc.x, y: npc.y, removed: false };
    if (isTrailArea(areaId)) {
      home = editedTrailPos(`npc-${npc.id}`, npc.x, npc.y);
      if (home.removed) return [];
    }
    const dx = home.x - npc.x; const dy = home.y - npc.y;
    return [{
      id: npc.id, area: areaId, x: home.x, y: home.y, hx: home.x, hy: home.y,
      dir: "down" as Dir, frame: 0, walkDist: 0,
      moving: false, timer: 1.2 + i * 0.9, tx: home.x, ty: home.y,
      zone: [cfg.zone[0] + dx, cfg.zone[1] + dy, cfg.zone[2] + dx, cfg.zone[3] + dy] as [number, number, number, number],
      speed: cfg.speed, step: null,
    }];
  });
  const freshNpcs = (): NpcEnt[] => desiredNpcs();
  const npcPos = (id: string) => {
    const ent = npcsRef.current.find((n) => n.id === id);
    const def = NPCS.find((n) => n.id === id);
    if (ent) return ent;
    if (!def) return { x: 800, y: 560 };
    const areaId = def.area ?? "vila";
    return isTrailArea(areaId)
      ? editedTrailPos(`npc-${def.id}`, def.x, def.y)
      : { x: def.x, y: def.y };
  };

  /* depois de editar: entidades acompanham sem perder vida/
     estado — movido vai para a casa nova, apagado some (e o
     alvo do combate limpa), adicionado/restaurado nasce. */
  const syncTrailEntities = () => {
    const oldMonsters = new Map(monstersRef.current.map((m) => [m.spawnKey, m]));
    monstersRef.current = desiredMonsters().map((want) => {
      const old = oldMonsters.get(want.spawnKey);
      if (!old) return want;
      const movedHome = old.hx !== want.hx || old.hy !== want.hy;
      old.area = want.area; old.hx = want.hx; old.hy = want.hy;
      if (movedHome) {
        old.x = want.hx; old.y = want.hy;
        old.vx = 0; old.vy = 0; old.step = null; old.chaseDir = null;
      }
      return old;
    });
    if (combatRef.current.targetId !== null
      && !monstersRef.current.some((m) => m.id === combatRef.current.targetId)) {
      resetCombat();
    }
    const oldNpcs = new Map(npcsRef.current.map((n) => [n.id, n]));
    npcsRef.current = desiredNpcs().map((want) => {
      const old = oldNpcs.get(want.id);
      if (!old) return want;
      if (old.hx !== want.hx || old.hy !== want.hy) {
        old.x = want.hx; old.y = want.hy; old.tx = want.hx; old.ty = want.hy;
        old.hx = want.hx; old.hy = want.hy; old.zone = want.zone;
        old.step = null; old.moving = false;
      }
      return old;
    });
    const oldChickens = new Map(chickensRef.current.map((c) => [c.key, c]));
    chickensRef.current = desiredChickens().map((want) => {
      const old = oldChickens.get(want.key);
      if (!old) return want;
      if (old.hx !== want.hx || old.hy !== want.hy) {
        old.x = want.hx; old.y = want.hy; old.tx = want.hx; old.ty = want.hy;
        old.hx = want.hx; old.hy = want.hy; old.zone = want.zone;
        old.step = null;
      }
      return old;
    });
  };
  syncTrailEntitiesRef.current = syncTrailEntities;

  /* ---------- salvar os slots visíveis (servidor + cópia local) ----------
     Grava só a coleção visível, com o dono dela: sem login é o
     boneco local (e a cópia guardada dele acompanha), logado é a
     conta (e o mesmo save sobe para ela). A outra coleção, guardada
     à parte, não é tocada aqui. */
  const persistCollection = (nextSlots: (SaveData | null)[], nextActive: number) => {
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    const owner = accountRef.current?.username ?? GUEST_OWNER;
    const collection: SaveCollection = {
      v: 2, slots: nextSlots, activeSlot: nextActive, savedAt: Date.now(), owner,
    };
    const text = JSON.stringify(collection);
    writeLocal(MAIN_SAVE_KEY, text);
    writeLocal(SAVE_OWNER_KEY, owner);
    if (!accountRef.current) writeLocal(GUEST_SAVE_KEY, text);
    saveChainRef.current = saveChainRef.current
      .then(() => api.saveGame({ data: text }))
      .then(() => setSavedAt(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })))
      .catch(() => { /* mantém cópia local */ });
    /* logado: o mesmo save sobe para a conta automaticamente */
    if (accountRef.current) accountSyncRef.current(text, collection.savedAt);
  };

  /* volta o boneco local guardado para a seleção (ao sair da
     conta ou com a sessão vencida), sem tocar nos personagens
     da conta, que ficam escondidos à parte */
  const restoreGuestSave = (): boolean => {
    const guest = readGuestCollection();
    const nextSlots = guest?.slots ?? emptySlots();
    activeSlotRef.current = -1;
    setActiveSlot(-1);
    persistCollection(nextSlots, guest?.activeSlot ?? -1);
    const firstOccupied = nextSlots.findIndex(Boolean);
    setSelectedSlot(firstOccupied >= 0 ? firstOccupied : 0);
    return nextSlots.some(Boolean);
  };

  /* ---------- carregar os personagens (sem entrar no mapa) ----------
     Separa as coleções antes de mostrar qualquer slot: logado,
     aparecem os personagens da conta e o boneco local fica
     guardado; sem login, aparece o boneco local (ou slots vazios
     para criar um novo) e os personagens de conta registrada
     ficam escondidos à parte, sem bloquear a criação. Save
     antigo, em que os personagens da conta ocupavam a coleção
     principal com o marcador de conta salva, migra aqui: eles
     vão para o esconderijo e a seleção abre livre para criar. */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let serverText: string | null = null;
      try { serverText = (await api.getSave({})).data; } catch { /* tenta local */ }
      if (cancelled) return;
      const fromServer = parseSaveCollection(serverText);
      const fromLocal = parseSaveCollection(readLocal(MAIN_SAVE_KEY));
      const legacyMarker = readLocal("vale-do-amanhecer:v3:account-saved-username")
        ?? readLocal("vale-do-amanhecer:v3:account-username");
      const localOwner = fromLocal?.owner ?? readLocal(SAVE_OWNER_KEY)
        ?? legacyMarker ?? GUEST_OWNER;
      let main = fromLocal;
      let mainOwner = localOwner;
      if (fromServer) {
        const serverOwner = fromServer.owner ?? null;
        if (!main) {
          main = fromServer;
          mainOwner = serverOwner ?? legacyMarker ?? GUEST_OWNER;
        } else if (serverOwner && serverOwner === mainOwner
          && fromServer.savedAt > main.savedAt) {
          /* mesma coleção, cópia do servidor mais nova */
          main = fromServer;
        } else if (serverOwner && serverOwner !== mainOwner) {
          /* outra coleção no servidor: guarda à parte se o
             esconderijo dela estiver vazio, sem mostrar nem
             misturar com a coleção deste aparelho */
          if (serverOwner === GUEST_OWNER) {
            const guest = parseSaveCollection(readLocal(GUEST_SAVE_KEY));
            if (!guest?.slots.some(Boolean)) {
              writeLocal(GUEST_SAVE_KEY, serializeCollection(
                fromServer.slots, fromServer.activeSlot, GUEST_OWNER, fromServer.savedAt,
              ));
            }
          } else {
            const hidden = parseSaveCollection(readLocal(HIDDEN_ACCOUNT_SAVE_KEY));
            if (!hidden?.slots.some(Boolean)) {
              stashHiddenAccountSave(
                serverOwner, fromServer.slots, fromServer.activeSlot, fromServer.savedAt,
              );
            }
          }
        } else if (!serverOwner && !main.slots.some(Boolean)
          && fromServer.slots.some(Boolean)) {
          /* cópia antiga do servidor, sem dono gravado, e nenhum
             personagem neste aparelho: ela é a coleção daqui, do
             dono do marcador antigo ou local sem conta */
          main = fromServer;
          mainOwner = legacyMarker ?? GUEST_OWNER;
        }
      }
      const guestCollection = readGuestCollection();
      const hiddenCollection = parseSaveCollection(readLocal(HIDDEN_ACCOUNT_SAVE_KEY));
      const showCollection = (coll: SaveCollection | null): (SaveData | null)[] => {
        const nextSlots = coll?.slots ?? emptySlots();
        slotsRef.current = nextSlots;
        setSlots(nextSlots);
        const firstOccupied = nextSlots.findIndex(Boolean);
        setSelectedSlot(firstOccupied >= 0 ? firstOccupied : 0);
        return nextSlots;
      };

      /* retoma a conta neste aparelho, se tiver sessão guardada */
      let sessionValid = false;
      const token = readLocal("vale-do-amanhecer:v3:account-token");
      if (token) {
        try {
          const res = await api.getAccountSave({ token });
          if (cancelled) return;
          if (res.ok && res.username) {
            sessionValid = true;
            const session = { username: res.username, token };
            accountRef.current = session;
            setAccount(session);
            /* a coleção principal atual vai para o esconderijo
               dela: boneco local guardado ou outra conta
               escondida, nunca misturada nesta conta */
            if (main?.slots.some(Boolean) && mainOwner === GUEST_OWNER) {
              writeLocal(GUEST_SAVE_KEY, serializeCollection(
                main.slots, main.activeSlot, GUEST_OWNER, main.savedAt,
              ));
            } else if (main?.slots.some(Boolean) && mainOwner !== res.username) {
              stashHiddenAccountSave(mainOwner, main.slots, main.activeSlot, main.savedAt);
            }
            let accountCollection = parseSaveCollection(res.data);
            if (mainOwner === res.username
              && (!accountCollection || (main?.savedAt ?? 0) > accountCollection.savedAt)) {
              /* cópia desta conta neste aparelho mais nova que a
                 do servidor da conta (save que não subiu) */
              accountCollection = main;
            }
            if (!accountCollection?.slots.some(Boolean)
              && hiddenCollection?.slots.some(Boolean)
              && hiddenAccountUsernameRef.current === res.username) {
              accountCollection = hiddenCollection;
            }
            clearHiddenAccountSaveIfSame(res.username);
            const nextSlots = showCollection(accountCollection);
            if (accountCollection || !res.data) {
              persistCollection(nextSlots, accountCollection?.activeSlot ?? -1);
            } else {
              /* save da conta ilegível: mostra seleção vazia sem
                 apagar o que está guardado nela */
              writeLocal(MAIN_SAVE_KEY, serializeCollection(nextSlots, -1, res.username));
              writeLocal(SAVE_OWNER_KEY, res.username);
            }
            if (guestCollection?.slots.some(Boolean)
              || (mainOwner === GUEST_OWNER && main?.slots.some(Boolean))) {
              setAccountNotice("Personagens deste aparelho ficaram guardados e voltam ao sair da conta.");
            }
          } else {
            /* sessão vencida: login volta a ser na tela inicial e
               os personagens da conta ficam escondidos abaixo */
            writeLocal("vale-do-amanhecer:v3:account-token", null);
            writeLocal("vale-do-amanhecer:v3:account-username", null);
          }
        } catch { /* sem rede: não mostra a conta; o token fica para a próxima abertura */ }
      }

      if (!sessionValid) {
        accountRef.current = null;
        setAccount(null);
        if (mainOwner !== GUEST_OWNER) {
          /* coleção principal de conta registrada sem login:
             esconde os personagens dela à parte e abre a seleção
             com o boneco local guardado ou slots vazios livres
             para criar um novo, sem tela de bloqueio */
          if (main?.slots.some(Boolean) || !hiddenCollection?.slots.some(Boolean)
            || (main?.savedAt ?? 0) >= (hiddenCollection?.savedAt ?? 0)) {
            stashHiddenAccountSave(
              mainOwner, main?.slots ?? emptySlots(), main?.activeSlot ?? -1,
              main?.savedAt ?? Date.now(),
            );
          }
          const nextSlots = showCollection(guestCollection);
          persistCollection(nextSlots, guestCollection?.activeSlot ?? -1);
        } else {
          const visibleGuest = main?.slots.some(Boolean)
            ? main
            : guestCollection?.slots.some(Boolean)
              ? guestCollection
              : main ?? guestCollection;
          const nextSlots = showCollection(visibleGuest);
          persistCollection(nextSlots, visibleGuest?.activeSlot ?? -1);
          /* aviso discreto da conta escondida, se tiver uma */
          if (hiddenCollection) {
            rememberHiddenAccount(
              hiddenCollection.owner ?? hiddenAccountUsernameRef.current,
              hiddenCollection.slots.some(Boolean),
            );
          } else if (legacyMarker) {
            rememberHiddenAccount(legacyMarker, true);
          }
        }
      }
      if (cancelled) return;
      setScreen("title");
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- salvar automaticamente o personagem ativo ---------- */
  const currentSaveData = (): SaveData | null => {
    const h = heroRef.current;
    if (!h || activeSlotRef.current < 0) return null;
    return {
      v: 1, hero: h, progress: progressRef.current, area: areaRef.current,
      household: householdRef.current,
      x: Math.round(posRef.current.x), y: Math.round(posRef.current.y),
      dir: posRef.current.dir,
      companion: {
        active: companionActiveRef.current,
        waiting: companionWaitingRef.current,
        waitingArea: companionWaitingAreaRef.current,
        hp: companionHpRef.current,
      },
      chat: chatMessagesRef.current.slice(-CHAT_KEEP),
      explored: encodeExplored(exploredRef.current),
    };
  };
  const persist = () => {
    if (screenRef.current !== "game") return;
    const save = currentSaveData();
    if (!save) return;
    const nextSlots = [...slotsRef.current];
    nextSlots[activeSlotRef.current] = save;
    persistCollection(nextSlots, activeSlotRef.current);
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;

  useEffect(() => {
    if (screen !== "game" || !hero) return;
    const id = window.setTimeout(() => persistRef.current(), 700);
    return () => window.clearTimeout(id);
  }, [hero, progress, area, screen, companionActive, companionWaiting, companionWaitingArea, companionHp, chatMessages]);

  useEffect(() => {
    if (screen !== "game") return;
    const id = window.setInterval(() => persistRef.current(), 6000);
    return () => window.clearInterval(id);
  }, [screen]);

  /* ---------- entrar com um personagem do slot ---------- */
  /* ---------- online: presença e chat real ----------
     Enquanto está no mapa, o aparelho avisa onde o herói está e
     recebe quem mais está online (nome, nível, traje, área, posição,
     montaria) e as mensagens novas dos outros jogadores. Quem fecha
     o jogo some da lista em poucos segundos. Era isso que faltava
     na versão teste: o online só existia no link público. */
  useEffect(() => {
    if (screen !== "game") return;
    let alive = true;
    let lastWriteAt = 0;
    let lastSent = "";
    const tick = async () => {
      const h = heroRef.current;
      const slot = activeSlotRef.current;
      if (!h || slot < 0) return;
      const pos = posRef.current;
      const areaNow = areaRef.current;
      const signature = [
        areaNow, Math.round(pos.x), Math.round(pos.y), pos.dir,
        pos.moving ? 1 : 0, h.name, h.level, h.style ?? "",
        h.mounted ? 1 : 0, h.hp, combatRef.current.targetId !== null && !h.mounted ? 1 : 0,
        h.spouse?.name ?? "",
        poolSlotCount(poolOfHero(h, progressRef.current)),
      ].join("|");
      const nowMs = Date.now();
      const write = signature !== lastSent || nowMs - lastWriteAt > 3000;
      const result = await sendPresence({
        slot, name: h.name, level: h.level, area: areaNow,
        x: Math.round(pos.x), y: Math.round(pos.y), dir: pos.dir,
        moving: pos.moving, run: h.mounted ? pos.run : 0,
        gender: h.gender, hair: h.hair, outfit: h.outfit,
        vocation: h.vocation, style: h.style ?? "base",
        mounted: !!h.mounted,
        attacking: combatRef.current.targetId !== null && !h.mounted,
        equipped: {
          arma: h.equipped?.arma ?? null, armadura: h.equipped?.armadura ?? null,
          elmo: h.equipped?.elmo ?? null, escudo: h.equipped?.escudo ?? null,
          botas: h.equipped?.botas ?? null,
        },
        hp: h.hp,
        maxHp: effectiveMaxHpOf(h),
        bagSlots: poolSlotCount(poolOfHero(h, progressRef.current)),
        spouseName: h.spouse?.name ?? "",
        write, chatSince: chatSinceRef.current,
      });
      if (!alive || !result) return;
      if (write) { lastSent = signature; lastWriteAt = nowMs; }
      selfIdRef.current = result.selfId;
      const fresh = result.players;
      const freshIds = new Set(fresh.map((pl) => pl.id));
      const kept = [...remoteRef.current.values()]
        .map((ent) => ent.data)
        .filter((pl) => !freshIds.has(pl.id) && nowMs - (pl.at ?? 0) < 12000);
      const mergedPlayers = [...fresh, ...kept];
      const others = mergedPlayers.filter((pl) => pl.id !== result.selfId);
      othersOnlineRef.current = others.length;
      setOnlinePlayers(mergedPlayers);
      const seen = new Set<string>();
      for (const pl of others) {
        seen.add(pl.id);
        const ent = remoteRef.current.get(pl.id);
        if (ent) {
          if (ent.data.area !== pl.area) { ent.x = pl.x; ent.y = pl.y; }
          ent.data = pl;
        } else remoteRef.current.set(pl.id, { data: pl, x: pl.x, y: pl.y, frame: 0, walkDist: 0, speech: "", speechUntil: 0 });
      }
      for (const [id, ent] of [...remoteRef.current.entries()]) {
        if (!seen.has(id) && nowMs - (ent.data.at ?? 0) >= 12000) remoteRef.current.delete(id);
      }
      for (const m of result.messages) {
        if (m.at > chatSinceRef.current) chatSinceRef.current = m.at;
        if (seenRemoteMsgRef.current.has(m.id)) continue;
        seenRemoteMsgRef.current.add(m.id);
        if (m.playerId === result.selfId) continue;
        const ent = remoteRef.current.get(m.playerId);
        if (ent) {
          ent.speech = m.text;
          ent.speechUntil = performance.now() + Math.min(7000, 3800 + m.text.length * 45);
        }
        setChatMessages((prev) => prev.some((x) => x.id === m.id)
          ? prev
          : [...prev, { id: m.id, author: "player" as const, name: m.name, text: m.text, at: m.at }].slice(-CHAT_KEEP));
        if (!chatOpenRef.current) setChatUnread((n) => n + 1);
        playSound(760, 0.06);
      }
    };
    void tick();
    const id = window.setInterval(() => { void tick(); }, 900);
    const onHide = () => {
      const slot = activeSlotRef.current;
      if (slot >= 0) leavePresence(slot);
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener("pagehide", onHide);
      onHide();
      remoteRef.current.clear();
      othersOnlineRef.current = 0;
      setOnlinePlayers([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  /* ---------- casamento (teste): só jogador online ----------
     NPC não tem opção de casar. Casou com jogador online, SÓ o
     gold dos dois vira um saldo único sincronizado (somando ao
     casar); inventário, bags e equipamentos continuam
     separados, de cada um, por enquanto. O saldo mora no
     servidor: cada ganho/gasto
     sincroniza com versão e o cônjuge adota; mudança dos dois
     ao mesmo tempo junta pela diferença. Divórcio divide só o
     gold meio a meio; a parte de quem estiver offline fica
     guardada no servidor até abrir o jogo.
     Gold infinito (corrigido): matar mob casado somava o ganho
     de novo quando a consulta do cônjuge chegava no meio da
     sincronização, quando ganhava mais gold durante ela, ou
     quando a resposta se perdia e reenviava. Agora a consulta
     espera a sincronização terminar, ganho durante ela entra
     só pela diferença depois do saldo enviado, e reenvio usa
     o mesmo id, que o servidor reconhece e não soma de novo. */
  const applyGoldLocal = (gold: number, spouse?: SpouseInfo | null) => {
    const h = heroRef.current;
    if (!h) return;
    const nextHero: Hero = {
      ...(spouse === undefined ? h : { ...h, spouse }),
      gold: Math.max(0, Math.floor(gold)),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
  };
  const marriageIdentityNow = () => {
    const h = heroRef.current;
    const slot = activeSlotRef.current;
    if (!h?.heroId || slot < 0) return null;
    return { slot, heroId: h.heroId };
  };

  const adoptMarriageState = (state: {
    ok: boolean; error: string | null;
    marriage: MarriageInfo | null;
    incomingProposal: MarriageProposal | null;
    outgoingProposal: MarriageProposal | null;
  } | null) => {
    if (!state) return;
    if (!state.ok) {
      if (state.error) showToast(state.error);
      return;
    }
    const h = heroRef.current;
    if (!h) return;
    const info = state.marriage;
    /* pedido recebido já sendo casado (ex.: com NPC, que o
       servidor não conhece): recusa sem abrir janela */
    if (state.incomingProposal && h.spouse) {
      const identity = marriageIdentityNow();
      if (identity) {
        void respondMarriageProposal({
          ...identity, name: h.name,
          proposalId: state.incomingProposal.id, accept: false,
        });
      }
      setIncomingProposal(null);
    } else {
      setIncomingProposal(info ? null : state.incomingProposal);
    }
    if (!state.outgoingProposal && outgoingProposalRef.current && !info) {
      showToast("Seu pedido de casamento foi recusado ou expirou, cara.");
    }
    setOutgoingProposal(info ? null : state.outgoingProposal);

    if (!info) {
      setPendingMerge(null);
      return;
    }
    if (info.status === "pending_merge") {
      setPendingMerge(info);
      const identity = marriageIdentityNow();
      if (identity && mergeSubmittedRef.current !== info.id) {
        mergeSubmittedRef.current = info.id;
        void submitMarriagePool({
          ...identity, marriageId: info.id, pool: goldPool(h.gold),
        }).then((res) => adoptMarriageState(res));
      }
      return;
    }
    setPendingMerge(null);
    if (info.status === "active" && info.pool) {
      const spouse: SpouseInfo = {
        kind: "player", name: info.partnerName,
        marriageId: info.id, partnerId: info.partnerId, since: info.since,
      };
      const household = householdRef.current;
      const newlyMarried = h.spouse?.marriageId !== info.id;
      if (household?.marriageId === info.id) {
        /* consulta velha (resposta atrasada): ignora, senão o
           saldo voltava e a diferença somava de novo */
        if (info.version < household.version) return;
        /* própria sincronização em andamento: espera a resposta
           dela, senão o ganho já aplicado no servidor entrava
           outra vez pela diferença */
        if (info.version > household.version && marriageSyncingRef.current) return;
        if (info.version === household.version) {
          if (newlyMarried) {
            const nextHero = { ...h, spouse };
            heroRef.current = nextHero;
            setHero(nextHero);
          }
          return;
        }
      }
      /* base da diferença: se o servidor confirma que a minha
         última sincronização já entrou neste saldo, só vale o
         que mudou depois do saldo enviado; senão, vale o que
         mudou desde o último saldo sincronizado */
      const attempt = marriageSyncAttemptRef.current;
      const ownSyncApplied = attempt?.marriageId === info.id &&
        info.lastSyncId === attempt.id;
      const mergeBaseGold = ownSyncApplied
        ? attempt.sentGold
        : household?.marriageId === info.id ? household.gold : h.gold;
      const localGold = h.gold;
      householdRef.current = {
        marriageId: info.id, version: info.version, gold: info.pool.gold,
      };
      if (attempt?.marriageId === info.id) {
        marriageSyncAttemptRef.current = null;
      }
      applyGoldLocal(
        Math.max(0, info.pool.gold + (localGold - mergeBaseGold)),
        spouse,
      );
      if (newlyMarried) {
        playSound(880, 0.2); buzz(60);
        showToast(`Casados! Você e ${info.partnerName} agora têm um saldo de gold só: ${info.pool.gold} de ouro dos dois. O inventário continua separado, de cada um.`);
        sayCompanion(`Casou com ${info.partnerName}, cara! Agora o gold é dos dois, inventário de cada um!`, 4200);
      }
      persistRef.current();
      return;
    }
    if (info.status === "divorced") {
      const identity = marriageIdentityNow();
      if (info.settlement) applyGoldLocal(info.settlement.gold, null);
      else if (h.spouse?.marriageId === info.id) {
        const nextHero = { ...h, spouse: null };
        heroRef.current = nextHero;
        setHero(nextHero);
      }
      householdRef.current = null;
      marriageSyncAttemptRef.current = null;
      mergeSubmittedRef.current = "";
      playSound(440, 0.16);
      showToast(info.settlement
        ? `Divórcio com ${info.partnerName} concluído: o gold foi dividido meio a meio. Sua parte ficou com ${info.settlement.gold} de ouro. Seu inventário continua seu.`
        : `Você se divorciou de ${info.partnerName}.`);
      persistRef.current();
      if (identity) {
        void claimMarriageSettlement({ ...identity, marriageId: info.id });
      }
      return;
    }
    /* cancelled: o casamento não chegou a juntar o gold, então
       nada muda para ninguém */
    if (h.spouse?.marriageId === info.id) {
      const nextHero = { ...h, spouse: null };
      heroRef.current = nextHero;
      setHero(nextHero);
    }
    householdRef.current = null;
    marriageSyncAttemptRef.current = null;
    mergeSubmittedRef.current = "";
    showToast(`O casamento com ${info.partnerName} foi cancelado antes de juntar o gold. Nada mudou.`);
    persistRef.current();
    const identity = marriageIdentityNow();
    if (identity) {
      void claimMarriageSettlement({ ...identity, marriageId: info.id });
    }
  };
  const adoptMarriageStateRef = useRef(adoptMarriageState);
  adoptMarriageStateRef.current = adoptMarriageState;

  /* consulta o casamento a cada poucos segundos enquanto joga:
     pedido novo, aceite, gold do cônjuge, divórcio feito pelo
     outro lado — tudo chega por aqui */
  useEffect(() => {
    if (screen !== "game") return;
    let alive = true;
    const tick = async () => {
      const identity = marriageIdentityNow();
      if (!identity) return;
      const [state, friendState] = await Promise.all([
        fetchMarriageState(identity),
        fetchFriendState(identity),
      ]);
      if (alive) {
        adoptMarriageStateRef.current(state);
        adoptFriendStateRef.current(friendState);
      }
    };
    void tick();
    const id = window.setInterval(() => { void tick(); }, 2500);
    return () => { alive = false; window.clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  /* casado com jogador online: qualquer mudança no gold
     (matar mob, comprar, vender, quest) sobe para o saldo
     compartilhado; o cônjuge adota na consulta dele */
  const syncHouseholdNow = async () => {
    const household = householdRef.current;
    const h = heroRef.current;
    const identity = marriageIdentityNow();
    if (!household || !h || !identity || marriageSyncingRef.current) return;
    if (h.spouse?.kind !== "player" || h.spouse.marriageId !== household.marriageId) return;
    if (h.gold === household.gold) return;
    const attempt = marriageSyncAttemptRef.current;
    if (attempt?.uncertain && attempt.marriageId === household.marriageId &&
        h.gold !== attempt.sentGold) {
      /* a resposta anterior se perdeu e o gold já mudou de
         novo: reconcilia com o servidor antes de mandar, para
         não somar o ganho anterior outra vez */
      marriageSyncingRef.current = true;
      try {
        const state = await fetchMarriageState(identity);
        marriageSyncingRef.current = false;
        adoptMarriageStateRef.current(state);
      } finally {
        marriageSyncingRef.current = false;
      }
      void syncHouseholdNow();
      return;
    }
    /* reenvio da mesma mudança usa o mesmo id: o servidor
       reconhece e não aplica a diferença de novo */
    const reuse = attempt?.marriageId === household.marriageId &&
      attempt.baseVersion === household.version &&
      attempt.sentGold === h.gold;
    const syncId = reuse ? attempt.id : newMsgId();
    marriageSyncAttemptRef.current = {
      id: syncId, marriageId: household.marriageId,
      baseVersion: household.version, sentGold: h.gold, uncertain: false,
    };
    marriageSyncingRef.current = true;
    try {
      const state = await syncMarriagePool({
        ...identity, marriageId: household.marriageId,
        baseVersion: household.version,
        basePool: goldPool(household.gold), pool: goldPool(h.gold),
        syncId,
      });
      marriageSyncingRef.current = false;
      if (state) {
        adoptMarriageStateRef.current(state);
      } else if (marriageSyncAttemptRef.current?.id === syncId) {
        marriageSyncAttemptRef.current = {
          ...marriageSyncAttemptRef.current, uncertain: true,
        };
      }
    } finally {
      marriageSyncingRef.current = false;
    }
    /* mudou de novo enquanto sincronizava: manda o resto */
    const after = householdRef.current;
    const heroNow = heroRef.current;
    if (after && heroNow && heroNow.gold !== after.gold) {
      void syncHouseholdNow();
    }
  };
  const syncHouseholdRef = useRef(syncHouseholdNow);
  syncHouseholdRef.current = syncHouseholdNow;
  useEffect(() => {
    if (screen !== "game" || hero?.spouse?.kind !== "player") return;
    const id = window.setTimeout(() => { void syncHouseholdRef.current(); }, 700);
    return () => window.clearTimeout(id);
  }, [hero, progress, screen]);

  const proposeToPlayer = async (player: RemotePlayer) => {
    const h = heroRef.current;
    const identity = marriageIdentityNow();
    if (!h || !identity || marriageBusy) return;
    if (h.spouse) {
      showToast(`Você já é casado com ${h.spouse.name}. Para casar de novo, primeiro se divorcia em Herói > Status.`);
      return;
    }
    if (player.spouseName) {
      showToast(`${player.name} já é casado com ${player.spouseName}.`);
      return;
    }
    setMarriageBusy(true);
    try {
      const state = await proposeMarriage({
        ...identity, name: h.name, toPlayerId: player.id,
      });
      if (state?.ok) {
        showToast(`Pedido de casamento enviado para ${player.name}! Se aceitar, só o gold de vocês vira um saldo único; o inventário continua de cada um.`);
        playSound(760);
      }
      adoptMarriageState(state);
    } finally {
      setMarriageBusy(false);
    }
  };

  const respondToProposal = async (accept: boolean) => {
    const h = heroRef.current;
    const identity = marriageIdentityNow();
    const proposal = incomingProposal;
    if (!h || !identity || !proposal || marriageBusy) return;
    setMarriageBusy(true);
    try {
      const state = await respondMarriageProposal({
        ...identity, name: h.name, proposalId: proposal.id, accept,
      });
      setIncomingProposal(null);
      if (state?.ok && !accept) showToast(`Você recusou o pedido de ${proposal.fromName}.`);
      adoptMarriageState(state);
    } finally {
      setMarriageBusy(false);
    }
  };

  const cancelOutgoingProposal = async () => {
    const identity = marriageIdentityNow();
    const proposal = outgoingProposal;
    if (!identity || !proposal || marriageBusy) return;
    setOutgoingProposal(null);
    outgoingProposalRef.current = null;
    const state = await cancelMarriageProposal({
      ...identity, proposalId: proposal.id,
    });
    showToast("Pedido de casamento cancelado.");
    adoptMarriageState(state);
  };

  /* ---------- amizade: jogador online e NPC ----------
     Jogador: pedido com aceite no servidor, lista em Chat
     Global > Amigos. NPC: aceita na hora e fica guardado no
     save do personagem (hero.npcFriends). */
  const outgoingFriendRef = useRef<FriendRequest[]>([]);
  const adoptFriendState = (state: FriendState | null) => {
    if (!state) return;
    if (!state.ok) {
      if (state.error) showToast(state.error);
      return;
    }
    /* pedido que eu mandei sumiu e a pessoa entrou na lista:
       ela aceitou */
    for (const sent of outgoingFriendRef.current) {
      if (!state.outgoing.some((r) => r.id === sent.id) &&
          state.friends.some((f) => f.playerId === sent.toId)) {
        showToast(`${sent.toName} aceitou seu pedido de amizade! Vocês são amigos agora.`);
        playSound(760);
      }
    }
    outgoingFriendRef.current = state.outgoing;
    setFriends(state.friends);
    setIncomingFriendRequests(state.incoming);
    setOutgoingFriendRequests(state.outgoing);
    for (const req of state.incoming) {
      if (!seenFriendRequestRef.current.has(req.id)) {
        seenFriendRequestRef.current.add(req.id);
        playSound(660, 0.14); buzz(45);
      }
    }
  };
  const adoptFriendStateRef = useRef(adoptFriendState);
  adoptFriendStateRef.current = adoptFriendState;

  const addFriendPlayer = async (player: RemotePlayer) => {
    const h = heroRef.current;
    const identity = marriageIdentityNow();
    if (!h || !identity || friendBusy) return;
    setFriendBusy(true);
    try {
      const state = await sendFriendRequest({
        ...identity, name: h.name, toPlayerId: player.id,
      });
      if (state?.ok) {
        showToast(`Pedido de amizade enviado para ${player.name}! Se aceitar, vocês viram amigos.`);
        playSound(700);
      }
      adoptFriendState(state);
    } finally {
      setFriendBusy(false);
    }
  };

  const respondFriend = async (request: FriendRequest, accept: boolean) => {
    const h = heroRef.current;
    const identity = marriageIdentityNow();
    if (!h || !identity || friendBusy) return;
    setFriendBusy(true);
    try {
      const state = await respondFriendRequest({
        ...identity, name: h.name, requestId: request.id, accept,
      });
      if (state?.ok) {
        showToast(accept
          ? `Você e ${request.fromName} são amigos agora!`
          : `Você recusou o pedido de amizade de ${request.fromName}.`);
        if (accept) playSound(760);
      }
      adoptFriendState(state);
    } finally {
      setFriendBusy(false);
    }
  };

  const cancelFriend = async (request: FriendRequest) => {
    const identity = marriageIdentityNow();
    if (!identity || friendBusy) return;
    setFriendBusy(true);
    try {
      const state = await cancelFriendRequest({
        ...identity, requestId: request.id,
      });
      if (state?.ok) showToast(`Pedido de amizade para ${request.toName} cancelado.`);
      adoptFriendState(state);
    } finally {
      setFriendBusy(false);
    }
  };

  const unfriendPlayer = async (friend: FriendInfo) => {
    const identity = marriageIdentityNow();
    if (!identity || friendBusy) return;
    setFriendBusy(true);
    try {
      const state = await removeFriend({
        ...identity, friendshipId: friend.id,
      });
      if (state?.ok) showToast(`Você desfez a amizade com ${friend.name}.`);
      adoptFriendState(state);
    } finally {
      setFriendBusy(false);
    }
  };

  /* amigo NPC: adiciona/remove na hora, guardado no save */
  const toggleNpcFriend = (npc: NpcDef) => {
    const h = heroRef.current;
    if (!h) return;
    const current = h.npcFriends ?? [];
    const isFriend = current.includes(npc.id);
    const nextHero: Hero = {
      ...h,
      npcFriends: isFriend
        ? current.filter((id) => id !== npc.id)
        : [...current, npc.id],
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    playSound(isFriend ? 440 : 760);
    showToast(isFriend
      ? `Você desfez a amizade com ${npc.name}.`
      : `Você e ${npc.name} são amigos agora!`);
    persistRef.current();
  };

  /* menu da pessoa > Conversar (NPC): perto, conversa na hora;
     longe, anda até ele e a conversa abre ao chegar */
  const talkToNpcFromMenu = (npc: NpcDef) => {
    setPersonMenu(null);
    setChatOpen(false);
    const pos = posRef.current;
    const areaId = areaRef.current;
    const np = npcPos(npc.id);
    if (Math.hypot(pos.x - np.x, pos.y - np.y) < 75) {
      autoRef.current = null;
      talkTo(npc);
      return;
    }
    const grid = settingsRef.current.gridMovement;
    const dest = grid
      ? nearestTilePoint(np.x, np.y, areaId)
      : nearestFreePoint(np.x, np.y, areaId);
    const path = grid
      ? findTilePath(pos.x, pos.y, dest.x, dest.y, areaId)
      : findPath(pos.x, pos.y, dest.x, dest.y, areaId);
    if (!path || path.length === 0) {
      showToast(`Não achei caminho até ${npc.name}, cara. Chega mais perto e fala com ele.`);
      return;
    }
    autoRef.current = { dest, path, stuckFor: 0, repaths: 0 };
    pendingTalkRef.current = {
      npcId: npc.id, area: areaId, until: performance.now() + 30_000,
    };
    buzz(18);
  };

  const confirmDivorce = async () => {
    const h = heroRef.current;
    if (!h?.spouse || marriageBusy) return;
    const spouse = h.spouse;
    setDivorceConfirm(false);
    const identity = marriageIdentityNow();
    if (!identity || !spouse.marriageId) return;
    setMarriageBusy(true);
    try {
      const state = await divorceMarriage({
        ...identity, marriageId: spouse.marriageId,
      });
      adoptMarriageState(state);
    } finally {
      setMarriageBusy(false);
    }
  };

  const applySaveToGame = (save: SaveData, slotIndex: number, opts?: { story?: boolean }) => {
    const comp = save.companion ?? { active: true, waiting: false, waitingArea: save.area, hp: companionMaxHp(save.hero.level) };
    /* casamento deste personagem: saldo de gold sincronizado
       dele, sem misturar com o de outro personagem */
    marriageSyncAttemptRef.current = null;
    householdRef.current = save.household ?? null;
    mergeSubmittedRef.current = "";
    setIncomingProposal(null); setOutgoingProposal(null); setPendingMerge(null);
    setDivorceConfirm(false);
    setPersonMenu(null); setFriends([]);
    setIncomingFriendRequests([]); setOutgoingFriendRequests([]);
    outgoingFriendRef.current = [];
    setHero(save.hero);
    heroRef.current = save.hero;
    setProgress(save.progress);
    progressRef.current = save.progress;
    setArea(save.area);
    areaRef.current = save.area;
    posRef.current = { x: save.x, y: save.y, dir: save.dir ?? "down", frame: 0, moving: false, run: 0, state: "idle", pushing: false, walkDist: 0 };
    /* exploração salva deste personagem (personagem novo: tudo
       preto) e abertura ao redor de onde ele está */
    exploredRef.current = decodeExplored(save.explored);
    revealExplored(exploredRef.current, save.area, save.x, save.y);
    setCompanionActive(comp.active);
    setCompanionWaiting(comp.waiting);
    setCompanionWaitingArea(comp.waitingArea ?? save.area);
    setCompanionHp(comp.hp);
    companionActiveRef.current = comp.active;
    companionWaitingRef.current = comp.waiting;
    companionWaitingAreaRef.current = comp.waitingArea ?? save.area;
    companionHpRef.current = comp.hp;
    const compSpawn = nearestFreePoint(save.x - 72, save.y + 28, save.area);
    companionRef.current = {
      x: compSpawn.x,
      y: compSpawn.y,
      dir: "down", frame: 0, moving: false, walkDist: 0,
      speech: "", speechUntil: 0, nextSpeechAt: performance.now() + 24000, stuckFor: 0, nextRegenAt: 0, step: null,
    };
    setChatMessages(save.chat ?? []);
    chatMessagesRef.current = save.chat ?? [];
    setChatInput(""); setChatOpen(false); setChatUnread(0);
    heroSpeechRef.current = { text: "", until: 0 };
    monstersRef.current = freshMonsters(); chickensRef.current = freshChickens(); npcsRef.current = freshNpcs();
    collectedRef.current.clear();
    autoRef.current = null;
    mountTransitionRef.current = null;
    resetCombat();
    setDialogue(null); setShopOpen(false); setBagOpen(false); setInventoryOpen(false); setSelection(null); setSidePanel(null);
    activeSlotRef.current = slotIndex;
    setActiveSlot(slotIndex);
    setSelectedSlot(slotIndex);
    /* personagem recém-criado passa antes pelas telinhas de
       história; o mapa só abre no Começar/Pular */
    setScreen(opts?.story ? "story" : "game");
    if (!opts?.story && comp.active && !comp.waiting) {
      window.setTimeout(() => sayCompanion("E aí, cara! Bora jogar junto?", 3800), 500);
    }
  };

  const enterCharacter = (slotIndex: number) => {
    const save = slotsRef.current[slotIndex];
    if (!save) { startCreate(slotIndex); return; }
    playSound(700);
    /* voltando do EXIT com o mesmo personagem: o estado ao vivo já é
       ele, então só retoma o mapa sem resetar monstros/coletas */
    if (activeSlotRef.current === slotIndex && heroRef.current?.name === save.hero.name) {
      setSelectedSlot(slotIndex);
      setScreen("game");
      showWelcomeToast(`Bem-vindo de volta, ${save.hero.name}!`, 1500);
      if (companionActiveRef.current && !companionWaitingRef.current) {
        const compSpawn = nearestFreePoint(posRef.current.x - 72, posRef.current.y + 28, areaRef.current);
        companionRef.current.x = compSpawn.x;
        companionRef.current.y = compSpawn.y;
        window.setTimeout(() => sayCompanion("Bora continuar, cara!"), 500);
      }
      return;
    }
    /* salva o personagem anterior antes de trocar, sem misturar */
    if (screenRef.current === "game") persistRef.current();
    applySaveToGame(save, slotIndex);
    showWelcomeToast(`Bem-vindo de volta, ${save.hero.name}!`, 1500);
  };

  /* ---------- criar personagem num slot vazio ---------- */
  const startCreate = (slotIndex: number) => {
    playSound(620);
    setCreatingSlot(slotIndex);
    setSelectedSlot(slotIndex);
    setFName(slotsRef.current.some(Boolean) ? "" : "Cauã");
    setFVocation("guerreiro");
    setNameError("");
    setScreen("create");
  };

  const startGame = () => {
    const name = fName.normalize("NFC").trim().replace(/\s+/g, " ");
    if (!name) { setNameError("Escreva um nome para o herói."); return; }
    const problema = problemaNome(name);
    if (problema) {
      setNameError(mensagemNome(problema, "heroi"));
      return;
    }
    const slotIndex = creatingSlot ?? slotsRef.current.findIndex((s) => !s);
    if (slotIndex < 0 || slotsRef.current[slotIndex]) {
      setNameError("Esse slot já tem um personagem. Volte e escolha um slot vazio.");
      return;
    }
    const v = VOCATIONS[fVocation];
    const newHero: Hero = {
      /* Jogador Principal novo é o principal/padrão:
         personagem novo já nasce com ele; Cabeça de Abóbora
         e Musculoso são só trajes opcionais que ele pode
         vestir depois, na troca de traje do Status */
      name, heroId: newHeroId(), spouse: null, ...PRINCIPAL_LPC_LOOK, outfitsUnlocked: false, outfitChosen: true, goldenChosen: true, rabbitChosen: true, prateadoChosen: true, criadorChosen: true, principalChosen: true, cavaleiroChosen: true, principalLpcChosen: true, criadorUnlocked: false, vocation: fVocation,
      level: 1, xp: 0, hp: v.hp, maxHp: v.hp, mp: v.mp, maxMp: v.mp, gold: 40, potions: 0, manaPotions: 0,
      /* todo jogador começa com 0 de atributo e 0 pontos */
      attributes: emptyAttributes(),
      combatTraining: emptyCombatTraining(),
      warriorSkills: emptyWarriorSkills(),
      equipped: defaultEquipped(fVocation), bagEquip: [],
      handEquip: [], backpackEquip: [],
      potionBag: "mao", manaPotionBag: "mao", herbBag: "mao", crystalBag: "mao",
      mounted: false,
    };
    /* personagem novo nasce no Vilarejo da Paz (região nova
       separada e limpa, com portal para a vila), no caminho de
       terra; personagem existente continua onde estava */
    const newProgress: Progress = { quest: 0, herbs: 0, herbsQuest: 0, crystals: 0, crystalsQuest: 0, kills: 0, questKills: 0, bossDefeated: false, welcome: 1, mocaQuest: 0, mocaSlimes: 0, mocaFlowerQuest: 0, mocaBlueFlowers: 0, mocaYellowFlowers: 0, paiQuest: 0, paiPelts: 0, checkpoint: false, raviQuest: 0, raviSlimes: 0, raviWolves: 0, raviGoblins: 0, miraQuest: 0, miraGoblins: 0, miraSlimes: 0, linoQuest: 0, linoSkeletons: 0, oesteChest: false, aldeiaChest: false, camposChest: false, tobeGift: false };
    const save: SaveData = {
      v: 1, hero: newHero, progress: newProgress, area: "vilarejo",
      x: VILAREJO_SPAWN.x, y: VILAREJO_SPAWN.y,
      companion: { active: true, waiting: false, waitingArea: "vilarejo", hp: companionMaxHp(1) },
      chat: [],
      explored: {}, // personagem novo: minimapa todo preto, abre ao andar
    };
    const nextSlots = [...slotsRef.current];
    nextSlots[slotIndex] = save;
    persistCollection(nextSlots, slotIndex);
    setCreatingSlot(null);
    /* criado e salvo: antes de nascer no Vilarejo, as telinhas
       de história definitivas (só desta vez) */
    setStoryPage(0);
    applySaveToGame(save, slotIndex, { story: true });
    posRef.current = { x: VILAREJO_SPAWN.x, y: VILAREJO_SPAWN.y, dir: "up", frame: 0, moving: false, run: 0, state: "idle", pushing: false, walkDist: 0 };
    companionRef.current = {
      x: VILAREJO_SPAWN.x + 74, y: VILAREJO_SPAWN.y + 24, dir: "up", frame: 0, moving: false, walkDist: 0,
      speech: "", speechUntil: 0, nextSpeechAt: performance.now() + 24000, stuckFor: 0, nextRegenAt: 0, step: null,
    };
  };

  /* fim das telinhas (Começar na última ou Pular em qualquer
     uma): aí sim o personagem novo nasce no Vilarejo da Paz */
  const finishStory = () => {
    playSound(760);
    setScreen("game");
    window.setTimeout(() => sayCompanion("A gente nasceu no Vilarejo da Paz, cara! Fala com a Lume pra pegar a primeira quest!", 4600), 600);
    showToast(`Bem-vindo ao Vale do Amanhecer, ${heroRef.current?.name ?? "herói"}! Fale com a Lume.`);
  };

  /* ---------- apagar um personagem (só com confirmação) ---------- */
  const deleteCharacter = (slotIndex: number) => {
    /* personagem casado com jogador online sendo apagado:
       divorcia no servidor para o cônjuge receber a metade dele
       e não ficar casado com um fantasma */
    const deleting = slotsRef.current[slotIndex];
    if (deleting?.hero.spouse?.kind === "player" &&
        deleting.hero.spouse.marriageId && deleting.hero.heroId) {
      void divorceMarriage({
        slot: slotIndex, heroId: deleting.hero.heroId,
        marriageId: deleting.hero.spouse.marriageId,
      });
    }
    const nextSlots = [...slotsRef.current];
    nextSlots[slotIndex] = null;
    const wasActive = activeSlotRef.current === slotIndex;
    persistCollection(nextSlots, wasActive ? -1 : activeSlotRef.current);
    setDeleteSlotIndex(null);
    setConfirmReset(false);
    if (wasActive) {
      leavePartyQuiet();
      activeSlotRef.current = -1;
      setActiveSlot(-1);
      setHero(null); heroRef.current = null;
      resetCombat();
      setBagOpen(false); setInventoryOpen(false); setShopOpen(false); setDialogue(null); setSelection(null); setSidePanel(null);
      setChatMessages([]); chatMessagesRef.current = [];
      exploredRef.current = emptyExploredGrids();
      setChatInput(""); setChatOpen(false); setChatUnread(0);
      setCompanionActive(true); setCompanionWaiting(false); setCompanionWaitingArea("vila"); setCompanionHp(companionMaxHp(1));
      companionActiveRef.current = true; companionWaitingRef.current = false; companionHpRef.current = companionMaxHp(1);
      setScreen("select");
    }
    const firstOccupied = nextSlots.findIndex(Boolean);
    setSelectedSlot(firstOccupied >= 0 ? firstOccupied : slotIndex);
    playSound(330, 0.16);
  };
  /* reiniciar dentro do jogo = apagar só o personagem ativo */
  const resetGame = () => {
    if (activeSlotRef.current >= 0) deleteCharacter(activeSlotRef.current);
  };

  /* EXIT do menu gótico: salva e volta ao menu inicial (a imagem
     do Vale com JOGAR e MENU), sem apagar ninguém. CONTINUE só
     fecha o menu e volta ao mapa. */
  const exitToTitle = () => {
    leavePartyQuiet();
    persistRef.current();
    playSound(440, 0.14);
    setSidePanel(null); setBagOpen(false); setInventoryOpen(false); setShopOpen(false); setDialogue(null); setSelection(null);
    if (activeSlotRef.current >= 0) setSelectedSlot(activeSlotRef.current);
    setScreen("title");
  };

  /* ---------- conta do jogador: entrar, salvar, sair, sincronizar ----------
     Salvar conta pelo Menu cria login e senha e guarda nela só os
     personagens locais atuais; a opção some do Menu depois de
     salvar. Jogar sem conta é o caminho normal: JOGAR na tela
     inicial entra na seleção, cria o boneco e joga, sem nada
     obrigatório, mesmo que exista conta registrada escondida
     neste aparelho. Entrar na conta é só na tela inicial e baixa
     os personagens da conta (progresso, bags, atributos, trajes,
     minimapa explorado e posição); o boneco local fica guardado
     à parte e volta ao sair, sem apagar ninguém nem misturar as
     coleções — se a conta estiver cheia e o local tiver boneco,
     cada um fica na sua coleção, sem perda de slot. Logado, cada
     save automático sobe para a conta; conflito entre aparelhos
     fica com o save mais recente, avisando. Ao sair (ou se a
     sessão expirar), os personagens da conta ficam escondidos à
     parte e o boneco local volta para a seleção. */
  const adoptAccountCollection = (
    text: string, notice: string, ownerUsername: string,
  ) => {
    const coll = parseSaveCollection(text);
    if (!coll) return false;
    slotsRef.current = coll.slots;
    setSlots(coll.slots);
    writeLocal(MAIN_SAVE_KEY, serializeCollection(
      coll.slots, coll.activeSlot, ownerUsername, coll.savedAt,
    ));
    writeLocal(SAVE_OWNER_KEY, ownerUsername);
    clearHiddenAccountSaveIfSame(ownerUsername);
    const firstOccupied = coll.slots.findIndex(Boolean);
    setSelectedSlot(firstOccupied >= 0 ? firstOccupied : 0);
    /* se estava jogando e o save mais recente trocou o personagem
       ativo, aplica ele no mapa na hora */
    if (screenRef.current === "game") {
      const slotIndex = coll.activeSlot >= 0 && coll.slots[coll.activeSlot]
        ? coll.activeSlot : firstOccupied;
      const save = slotIndex >= 0 ? coll.slots[slotIndex] : null;
      if (save) applySaveToGame(save, slotIndex);
    }
    if (notice) { setAccountNotice(notice); showToast(notice); }
    return true;
  };

  accountSyncRef.current = (text: string, savedAt: number) => {
    const session = accountRef.current;
    if (!session) return;
    saveChainRef.current = saveChainRef.current
      .then(async () => {
        const res = await api.saveAccountGame({ token: session.token, data: text, savedAt });
        if (res.ok) return;
        if (res.conflict && res.data) {
          adoptAccountCollection(
            res.data,
            "Outro aparelho salvou mais novo na conta. Ficou o save mais recente.",
            session.username,
          );
          return;
        }
        /* sessão expirada: sem apagar nada, os personagens da
           conta ficam escondidos à parte até entrar de novo com
           login e senha na tela inicial, e o boneco local
           guardado volta para a seleção livre */
        stashHiddenAccountSave(session.username, slotsRef.current, activeSlotRef.current);
        accountRef.current = null;
        setAccount(null);
        writeLocal("vale-do-amanhecer:v3:account-token", null);
        writeLocal("vale-do-amanhecer:v3:account-username", null);
        const restoredGuest = restoreGuestSave();
        setHero(null);
        heroRef.current = null;
        resetCombat();
        setDeleteSlotIndex(null);
        setSidePanel(null); setBagOpen(false); setInventoryOpen(false);
        setShopOpen(false); setDialogue(null); setSelection(null);
        setScreen("title");
        showToast(restoredGuest
          ? "Sua sessão da conta expirou. Os personagens da conta ficaram escondidos até entrar de novo; os deste aparelho voltaram para a seleção."
          : "Sua sessão da conta expirou. Entre de novo na tela inicial para ver seus personagens, ou aperte JOGAR para criar e jogar sem conta.");
      })
      .catch(() => { /* sem rede: o save local fica e sobe no próximo */ });
  };

  const finishAccountEntry = (
    session: { username: string; token: string },
    data: string | null,
    notice: string,
    after?: () => void,
  ) => {
    /* boneco local guardado antes de trocar para a conta, para
       voltar ao sair sem misturar nem apagar */
    if (data && !accountRef.current) stashGuestSave();
    accountRef.current = session;
    setAccount(session);
    writeLocal("vale-do-amanhecer:v3:account-token", session.token);
    writeLocal("vale-do-amanhecer:v3:account-username", session.username);
    if (data) {
      adoptAccountCollection(data, "", session.username);
      /* o herói ao vivo era do boneco local guardado: sai de cena
         para entrar no personagem da conta aplicar o save dela,
         sem retomar o estado local por cima da conta */
      if (screenRef.current !== "game") {
        activeSlotRef.current = -1;
        setActiveSlot(-1);
        setHero(null);
        heroRef.current = null;
        resetCombat();
        setChatMessages([]);
        chatMessagesRef.current = [];
      }
    } else clearHiddenAccountSaveIfSame(session.username);
    setAccountPassword("");
    setAccountConfirm("");
    setAccountError("");
    setAccountNotice(notice);
    setAccountOpen(false);
    after?.();
    playSound(760);
    showToast(notice);
  };

  const submitAccount = async () => {
    const origin = accountOrigin;
    const mode = accountMode;
    const username = accountUser.normalize("NFC").trim();
    if (mode === "criar") {
      /* conta nova: só letras, sem vulgar, número ou símbolo */
      const problema = problemaNome(username, { espaco: false });
      if (problema) {
        setAccountError(mensagemNome(problema, "usuario"));
        return;
      }
      if (!/^\p{L}{3,20}$/u.test(username)) {
        setAccountError("Usuário precisa ter de 3 a 20 letras, sem espaço.");
        return;
      }
    } else if (!/^[\p{L}0-9_.-]{3,20}$/u.test(username)) {
      /* entrar aceita usuário antigo com número/símbolo */
      setAccountError("Confere o usuário: de 3 a 20 caracteres, sem espaço.");
      return;
    }
    if (accountPassword.length < 8) {
      setAccountError("Senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (mode === "criar" && accountPassword !== accountConfirm) {
      setAccountError("As senhas não conferem. Digita a mesma senha nos dois campos.");
      return;
    }
    setAccountBusy(true);
    setAccountError("");
    try {
      if (mode === "criar") {
        /* Salvar conta pelo Menu guarda só os personagens locais
           atuais (personagem de conta escondida nunca entra numa
           conta nova); salva o herói antes, com a posição */
        persistRef.current();
        const hasCharacters = slotsRef.current.some(Boolean);
        const collection: SaveCollection = {
          v: 2, slots: slotsRef.current,
          activeSlot: activeSlotRef.current, savedAt: Date.now(), owner: username,
        };
        const res = await api.registerAccount({
          username,
          password: accountPassword,
          data: hasCharacters ? JSON.stringify(collection) : null,
          savedAt: collection.savedAt,
        });
        if (!res.ok || !res.token || !res.username) {
          setAccountError(res.error ?? "Não consegui salvar a conta. Tenta de novo.");
          return;
        }
        finishAccountEntry(
          { username: res.username, token: res.token },
          null,
          `Conta salva, ${res.username}! Seus personagens ficaram guardados nela com seu login e senha.`,
          () => {
            /* os personagens locais viraram os da conta: a cópia
               local guardada sai para não voltar duplicada ao
               sair, e a coleção visível passa a ser da conta.
               Salvar conta é pelo Menu: fica no jogo, com o Menu
               já de volta ao normal atrás da janela */
            writeLocal(GUEST_SAVE_KEY, null);
            persistCollection(slotsRef.current, activeSlotRef.current);
          },
        );
      } else {
        const res = await api.loginAccount({ username, password: accountPassword });
        if (!res.ok || !res.token || !res.username) {
          setAccountError(res.error ?? "Usuário ou senha incorretos. Confere e tenta de novo.");
          return;
        }
        const hasGuestCharacters = slotsRef.current.some(Boolean);
        const guestNotice = hasGuestCharacters
          ? " Os personagens deste aparelho ficaram guardados e voltam ao sair da conta."
          : "";
        if (res.data) {
          /* entrar é na tela inicial e baixa os personagens da
             conta; o boneco local fica guardado à parte e volta
             ao sair, sem apagar ninguém nem sobrescrever a conta
             com o save local */
          finishAccountEntry(
            { username: res.username, token: res.token },
            res.data,
            `Bem-vindo de volta, ${res.username}! Personagens da conta carregados.${guestNotice}`,
            origin === "title" ? () => setScreen("select") : undefined,
          );
        } else {
          /* conta ainda sem personagens no servidor: se os dela
             estão escondidos neste aparelho, eles voltam e sobem
             para a conta; senão a conta começa vazia na seleção,
             com o boneco local guardado à parte, sem misturar */
          const hidden = parseSaveCollection(readLocal(HIDDEN_ACCOUNT_SAVE_KEY));
          if (hidden?.slots.some(Boolean)
            && hiddenAccountUsernameRef.current === res.username) {
            finishAccountEntry(
              { username: res.username, token: res.token },
              serializeCollection(hidden.slots, hidden.activeSlot, res.username, hidden.savedAt),
              `Bem-vindo de volta, ${res.username}! Personagens da conta carregados.${guestNotice}`,
              () => {
                persistCollection(slotsRef.current, activeSlotRef.current);
                if (origin === "title") setScreen("select");
              },
            );
          } else {
            stashGuestSave();
            finishAccountEntry(
              { username: res.username, token: res.token },
              null,
              `Bem-vindo, ${res.username}! Agora crie seu personagem: ele já salva na conta.${guestNotice}`,
              () => {
                slotsRef.current = emptySlots();
                setSlots(emptySlots());
                setSelectedSlot(0);
                activeSlotRef.current = -1;
                setActiveSlot(-1);
                setHero(null);
                heroRef.current = null;
                persistCollection(emptySlots(), -1);
                if (origin === "title") setScreen("select");
              },
            );
          }
        }
      }
    } catch {
      setAccountError("Não consegui falar com o servidor da conta. Confere a conexão e tenta de novo.");
    } finally {
      setAccountBusy(false);
    }
  };

  /* sair da conta: sincroniza antes, encerra a sessão, esconde
     os personagens da conta à parte e volta o boneco local
     guardado para a seleção, sem apagar ninguém. Volta para a
     tela inicial, onde fica o Entrar para logar de novo se
     quiser; sem logar, JOGAR cria e joga sem conta normalmente */
  const logoutAccount = async () => {
    if (accountBusy) return;
    const session = accountRef.current;
    setAccountBusy(true);
    try {
      /* salva e sincroniza o herói atual na conta antes de sair,
         esperando a fila de save terminar para a sessão não
         fechar no meio da sincronização */
      persistRef.current();
      await saveChainRef.current.catch(() => {});
      if (session) await api.logoutAccount({ token: session.token }).catch(() => null);
    } finally {
      /* se a sincronização já tratou a sessão expirada, ela já
         escondeu a conta e voltou o boneco local: não guarda o
         local no esconderijo da conta por cima */
      if (session && accountRef.current?.username === session.username) {
        stashHiddenAccountSave(session.username, slotsRef.current, activeSlotRef.current);
      }
      accountRef.current = null;
      setAccount(null);
      writeLocal("vale-do-amanhecer:v3:account-token", null);
      writeLocal("vale-do-amanhecer:v3:account-username", null);
      const restoredGuest = restoreGuestSave();
      leavePartyQuiet();
      setHero(null);
      heroRef.current = null;
      resetCombat();
      setChatMessages([]);
      chatMessagesRef.current = [];
      setDeleteSlotIndex(null);
      setAccountBusy(false);
      setAccountOpen(false);
      setAccountNotice("");
      setSidePanel(null); setBagOpen(false); setInventoryOpen(false);
      setShopOpen(false); setDialogue(null); setSelection(null);
      setScreen("title");
      playSound(440, 0.14);
      showToast(restoredGuest
        ? "Você saiu da conta. Os personagens deste aparelho voltaram para a seleção, e os da conta ficaram escondidos até entrar de novo aqui na tela inicial."
        : "Você saiu da conta. Seus personagens ficaram salvos nela e escondidos até entrar de novo; apertando JOGAR dá para criar e jogar sem conta.");
    }
  };

  /* Logout do Menu: logado, sai da conta e volta à tela inicial
     para logar de novo se quiser; sem conta, só salva e volta
     à tela inicial como antes */
  const logoutFromMenu = () => {
    if (accountRef.current) { void logoutAccount(); return; }
    exitToTitle();
  };

  /* abrir a janela da conta: pelo Menu é Salvar conta (cria
     login e senha e guarda os personagens locais atuais,
     salvando o herói antes, com a posição); pela tela inicial é
     só Entrar na conta, para quem já tem conta. Dentro do jogo
     não tem Entrar nem Minha conta */
  const openAccount = (mode: "entrar" | "criar", origin: "menu" | "title") => {
    if (origin === "menu") persistRef.current();
    playSound(620);
    setAccountError("");
    setAccountOrigin(origin);
    setAccountMode(mode);
    if (mode === "entrar" && hiddenAccountUsername && !accountUser) {
      setAccountUser(hiddenAccountUsername);
    }
    setAccountOpen(true);
  };

  /* ---------- recompensas / nível ---------- */
  const gainRewards = (xp: number, gold: number) => {
    const hNow = heroRef.current;
    if (hNow) {
      let lvl = hNow.level; let cur = hNow.xp + xp;
      while (cur >= xpNext(lvl)) { cur -= xpNext(lvl); lvl++; }
      if (lvl > hNow.level) setCompanionHp(companionMaxHp(lvl));
    }
    setHero((h) => {
      if (!h) return h;
      let { level, xp: cur, maxHp, maxMp } = h;
      cur += xp;
      let levelsGained = 0;
      while (cur >= xpNext(level)) {
        cur -= xpNext(level); level++; maxHp += 12; maxMp += 6; levelsGained++;
      }
      if (levelsGained > 0) {
        const points = levelsGained * ATTRIBUTE_POINTS_PER_LEVEL;
        const skillPoints = h.vocation === "guerreiro" ? levelsGained : 0;
        window.setTimeout(() => showToast(
          `Subiu para o nível ${level}! Vida e mana restauradas. +${points} ponto(s) de atributo em Herói > Atributos${skillPoints > 0 ? ` e +${skillPoints} ponto(s) de habilidade em Herói > Habilidades` : ""}.`,
        ), 60);
      }
      return {
        ...h, level, xp: cur, maxHp, maxMp, gold: h.gold + gold,
        /* vida cheia é o máximo efetivo (base novo + árvore),
           sem gravar o bônus da árvore no maxHp salvo */
        hp: levelsGained > 0 ? maxHp + warriorTreeBonusesOf(h).maxHp : h.hp,
        mp: levelsGained > 0 ? maxMp : Math.min(maxMp, h.mp + 4),
      };
    });
  };

  /* ---------- atributos distribuíveis ---------- */
  const ATTRIBUTE_LABEL: Record<AttributeKey, string> = {
    hp: "HP", mana: "Mana", atk: "Ataque", def: "Defesa",
  };
  const spendAttributePoint = (key: AttributeKey) => {
    const h = heroRef.current;
    if (!h) return;
    const remaining = attributePointsRemaining(h);
    if (remaining <= 0) {
      playSound(220, 0.12);
      setAttributeNotice("Sem pontos para distribuir. Suba de nível para ganhar +3 pontos.");
      return;
    }
    const attrs = heroAttributesOf(h);
    const nextAttrs = { ...attrs, [key]: attrs[key] + 1 };
    const next: Hero = {
      ...h,
      attributes: nextAttrs,
      maxHp: h.maxHp + (key === "hp" ? ATTRIBUTE_BONUS.hp : 0),
      maxMp: h.maxMp + (key === "mana" ? ATTRIBUTE_BONUS.mana : 0),
    };
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(880, 0.1);
    setConfirmAttributeReset(false);
    setAttributeNotice(
      `${ATTRIBUTE_LABEL[key]} subiu para ${nextAttrs[key]}! Restam ${remaining - 1} ponto(s).`,
    );
  };

  const resetAttributes = () => {
    const h = heroRef.current;
    if (!h) return;
    const attrs = heroAttributesOf(h);
    if (attributePointsSpent(attrs) <= 0) {
      playSound(220, 0.12);
      setConfirmAttributeReset(false);
      setAttributeNotice("Nenhum ponto distribuído ainda.");
      return;
    }
    const maxHp = Math.max(1, h.maxHp - attrs.hp * ATTRIBUTE_BONUS.hp);
    const maxMp = Math.max(0, h.maxMp - attrs.mana * ATTRIBUTE_BONUS.mana);
    const next: Hero = {
      ...h,
      attributes: emptyAttributes(),
      maxHp,
      maxMp,
      /* HP/MP atuais ajustam ao máximo novo (base + árvore),
         sem matar o herói */
      hp: h.hp > 0 ? Math.max(1, Math.min(h.hp, maxHp + warriorTreeBonusesOf(h).maxHp)) : 0,
      mp: Math.min(h.mp, maxMp),
    };
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(660, 0.14);
    setConfirmAttributeReset(false);
    setAttributeNotice(
      `Atributos resetados! ${attributePointsTotal(h.level)} ponto(s) para distribuir de novo.`,
    );
  };

  /* ---------- árvore de habilidades do Guerreiro ----------
     Comprar grava só o nível da habilidade no personagem; o
     bônus aparece na hora porque tudo é derivado dos níveis.
     Reset gratuito devolve todos os pontos, recalcula HP
     máximo/atributos na hora e preserva pelo menos 1 HP. */
  /* "Escolher" na tela da habilidade: define qual buff daquele
     ramo fica no botão do mapa (só um de Ataque e um de Defesa)
     e salva a escolha no personagem. Passiva não equipa. */
  const chooseWarriorSkill = (id: WarriorSkillId) => {
    const h = heroRef.current;
    if (!h || h.vocation !== "guerreiro") return;
    const def = warriorSkillDef(id);
    if (def.kind !== "buff" || def.branch === "vitalidade") return;
    if ((warriorSkillsOf(h)[id] ?? 0) <= 0) {
      playSound(220, 0.12);
      setWarriorNotice(`Compre ${def.name} nível 1 antes de equipar no mapa.`);
      return;
    }
    const next: Hero = {
      ...h,
      warriorEquipped: { ...warriorEquippedOf(h), [def.branch]: id },
    };
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(760, 0.12);
    setWarriorNotice(
      `${def.name} equipada no botão de ${def.branch === "ataque" ? "Ataque" : "Defesa"} do mapa.`,
    );
  };

  const buyWarriorSkill = (id: WarriorSkillId) => {
    const h = heroRef.current;
    if (!h || h.vocation !== "guerreiro") return;
    const levels = warriorSkillsOf(h);
    const check = canBuyWarriorSkill(levels, id, h.level);
    if (!check.ok) {
      playSound(220, 0.12);
      setWarriorNotice(check.reason);
      return;
    }
    const def = warriorSkillDef(id);
    const next: Hero = {
      ...h,
      warriorSkills: { ...levels, [id]: (levels[id] ?? 0) + 1 },
    };
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(880, 0.1);
    setConfirmWarriorReset(false);
    setWarriorNotice(
      `${def.name} nível ${next.warriorSkills?.[id]}! ${def.effectText(next.warriorSkills?.[id] ?? 1)}. Restam ${warriorPointsRemaining(next.warriorSkills ?? levels, h.level)} ponto(s).`,
    );
  };

  /* Maximizar (tela de detalhe): sobe a habilidade o máximo que
     der de uma vez — até 5 estrelas, limitado pelos pontos
     restantes — passando pela MESMA checagem de compra nível a
     nível (pré-requisito e pontos), e grava uma vez só no save.
     Sem ponto ou com pré-requisito faltando, não sobe nada. */
  const maximizeWarriorSkill = (id: WarriorSkillId) => {
    const h = heroRef.current;
    if (!h || h.vocation !== "guerreiro") return;
    let levels = warriorSkillsOf(h);
    const firstCheck = canBuyWarriorSkill(levels, id, h.level);
    if (!firstCheck.ok) {
      playSound(220, 0.12);
      setWarriorNotice(firstCheck.reason);
      return;
    }
    while (canBuyWarriorSkill(levels, id, h.level).ok) {
      levels = { ...levels, [id]: (levels[id] ?? 0) + 1 };
    }
    const def = warriorSkillDef(id);
    const next: Hero = { ...h, warriorSkills: levels };
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(880, 0.14);
    setConfirmWarriorReset(false);
    setWarriorNotice(
      `${def.name} nível ${levels[id]}! ${def.effectText(levels[id] ?? 1)}. Restam ${warriorPointsRemaining(levels, h.level)} ponto(s).`,
    );
  };

  const resetWarriorSkills = () => {
    const h = heroRef.current;
    if (!h || h.vocation !== "guerreiro") return;
    const levels = warriorSkillsOf(h);
    if (warriorPointsSpent(levels) <= 0) {
      playSound(220, 0.12);
      setConfirmWarriorReset(false);
      setWarriorNotice("Nenhum ponto gasto ainda na árvore.");
      return;
    }
    const next: Hero = {
      ...h,
      warriorSkills: emptyWarriorSkills(),
      /* HP máximo recalcula na hora (sem Vitalidade/Força o
         teto volta ao base salvo): HP atual apara, mínimo 1 */
      hp: h.hp > 0 ? Math.max(1, Math.min(h.hp, h.maxHp)) : 0,
    };
    /* buffs da árvore acabam junto; a recarga do Último Suspiro
       fica, para resetar e recomprar não virar cura infinita */
    combatRef.current.warriorBuffs = {};
    combatRef.current.warriorCd = {};
    syncCombatUi();
    setHero(next);
    heroRef.current = next;
    persistRef.current();
    playSound(660, 0.14);
    setConfirmWarriorReset(false);
    setWarriorNotice(
      `Árvore resetada de graça! ${warriorPointsTotal(h.level)} ponto(s) para distribuir de novo.`,
    );
  };

  /* ---------- batalha automática no mapa ----------
     Sem segunda tela e sem clicar para atacar: chegou perto do mob,
     o herói vira para ele e bate sozinho em intervalos, com animação
     do traje, efeito e número de dano subindo; o mob revida nos
     intervalos dele com o dano definido para a área/masmorra.
     Andar para longe para os ataques; voltar perto retoma. O botão
     de ação vira a habilidade da vocação (mana + recarga) com mob
     perto; poção continua pela bag. Em grupo (party de até 3 na
     mesma área), o HP do mob é compartilhado no servidor e as
     recompensas são divididas. */
  const updateHero = (fn: (h: Hero) => Hero) => {
    const cur = heroRef.current;
    if (!cur) return;
    const next = fn(cur);
    heroRef.current = next;
    setHero(next);
  };
  const syncCombatUi = () => {
    const c = combatRef.current;
    const prev = combatUiRef.current;
    if (prev.targetId !== c.targetId || prev.skillReadyAt !== c.skillReadyAt
      || prev.warriorCd !== c.warriorCd || prev.warriorBuffs !== c.warriorBuffs
      || prev.ultimoReadyAt !== c.ultimoReadyAt) {
      combatUiRef.current = {
        targetId: c.targetId, skillReadyAt: c.skillReadyAt,
        warriorBuffs: c.warriorBuffs, warriorCd: c.warriorCd,
        ultimoReadyAt: c.ultimoReadyAt,
      };
      setCombatUi(combatUiRef.current);
    }
  };
  const addMapFloater = (x: number, y: number, text: string, color: string) => {
    const c = combatRef.current;
    c.floaters = [...c.floaters.slice(-11), {
      id: ++floaterId.current, x: x + rand(-14, 14), y, text, color,
      startedAt: performance.now(),
    }];
  };
  const addMapBurst = (x: number, y: number, color: string, big = false) => {
    const c = combatRef.current;
    c.bursts = [...c.bursts.slice(-7), { x, y, color, startedAt: performance.now(), big }];
  };
  const burstColorOf = (h: Hero, skill: boolean) =>
    (h.style === "principal-lpc" ? "#c7d2e0"
    : h.style === "principal" ? "#57c8ff"
    : h.style === "base" ? "#ffd9a0"
    : h.style === "capa-vermelha" ? "#e8452c"
    : h.style === "preto" ? "#c7d2e0"
    : h.style === "capa-azul" ? "#57a0ff"
    : h.style === "cavaleiro-preto" ? "#c7d2e0"
    : h.style === "leon" ? "#c98a2d"
    : h.style === "abobora" ? "#e8761a"
    : h.style === "musculoso" ? "#d9a066"
    : h.style === "cachecol-vermelho" ? "#e8452c"
    : h.style === "gato" ? "#e8761a"
    : h.style === "sombrio" ? "#a855f7"
    : h.style === "criador" ? "#38bdf8"
    : h.style === "prateado" ? "#57c8ff"
    : h.style === "coelho" ? "#e8452c"
    : h.style === "dourado" ? "#ffd23e"
    : skill && h.vocation === "mago" ? "#ff8a3d"
    : skill && h.vocation === "sacerdote" ? "#ffe27a"
    : skill && h.vocation === "arqueiro" ? "#e8c87a"
    : "#bfe8ff");

  /* morte do mob no mapa: efeito, XP/ouro/drop/missão como antes,
     respawn no tempo de antes (45s; chefão não volta) */
  const killMonster = (m: MonsterEnt, partyReward?: { xp: number; gold: number; dropId: string | null; drops?: string[] }) => {
    const def = MONSTERS[m.type];
    m.hp = 0;
    m.alive = false;
    m.diedAt = performance.now();
    m.vx = 0; m.vy = 0; m.chaseDir = null;
    /* slime de fora do cercado do vilarejo volta rapidinho
       (8s) para a quest da Lume dar para cumprir os 20 sem
       esperar parado; os outros mobs mantêm o respawn de
       antes (45s) */
    /* lobo da Floresta volta em 15s, para juntar as 20 peles
       da quest do Pai sem esperar parado */
    m.respawnAt = performance.now() + (def.boss ? 999999999 : def.guardian ? 300000 : m.area === "vilarejo" ? 8000 : m.area === "floresta-paz" || m.area === "oeste" || m.area === "aldeia" || m.area === "campos" ? 15000 : 45000);
    m.nextAttackAt = 0;
    const rewardXp = partyReward ? partyReward.xp : def.xp;
    const rewardGold = partyReward ? partyReward.gold : def.gold;
    addMapBurst(m.x, m.y - 34, "#ffd23e", !!def.boss);
    addMapFloater(m.x, m.y - 86, `+${rewardXp} XP`, "#ffd23e");
    addMapFloater(m.x, m.y - 62, `+${rewardGold} ouro`, "#ffe9b8");
    playSound(def.boss ? 520 : 740, 0.14);
    buzz(def.boss ? 90 : 40);
    /* Drops de armas e armaduras por raridade (DROP_TABLES):
       monstro comum tem chance baixa de cair equipamento;
       masmorra sobe; chefe de masmorra/calabouço cai quase
       sempre e com raridade bem mais forte. O item que cai é
       sempre um que já existe, na versão da raridade rolada
       (mesmo ícone, nome/cor/status da raridade). Duplicado
       pode cair de novo para vender/trocar; só os exclusivos
       (Espada de Gelo, clava e anel roxo) não duplicam.
       Espada de Gelo continua fora de todos os pools: ela só
       dropa dos Golems de Pedra da seção 3, com 25% rolados
       para este jogador, além do drop de chefe dele; quem já
       tem a espada recebe ouro no lugar. */
    const hNow = heroRef.current;
    let ouroNoLugar = 0;
    /* slime de fora do cercado do Vilarejo da Paz: o drop de
       equipamento dele é o exclusivo (clava Incomum ou anel
       roxo Raro, 8% no total) e as poções rolam separadas;
       nada do pool genérico aqui */
    const slimePaz = m.type === "slime-paz" && (m.area === "vilarejo" || m.area === "oeste" || m.area === "aldeia" || m.area === "campos");
    /* lobo da Floresta (quest do Pai): sempre dropa 1 Pele de
       Lobo de verdade, item real em pilha própria na bag; o
       contador da quest é a pilha até 20. Bags cheias e ainda
       sem pilha: a pele fica para trás com aviso e não conta.
       Além da pele, ele rola o drop comum de equipamento. */
    const loboFloresta = m.type === "lobo" && m.area === "floresta-paz";
    let peleDropped = false;
    if (hNow) {
      /* simula as bags enquanto os drops entram, para vários
         drops do mesmo monstro respeitarem a capacidade real */
      let sim: Hero = hNow;
      let simProgress: Progress = progressRef.current;
      const got: { name: string; place: BagId; color: string; equip: boolean }[] = [];
      const missed: string[] = [];
      const ownsNow = (id: string) =>
        Object.values(sim.equipped ?? {}).includes(id) || (sim.bagEquip ?? []).includes(id);
      const addEquipDrop = (dropDef: EquipDef | null, unique = false) => {
        if (!dropDef || (unique && ownsNow(dropDef.id))) return;
        const place = placeForNewItem(sim, simProgress);
        const label = `${dropDef.name} (${rarityOf(dropDef).label})`;
        if (!place) { missed.push(label); return; }
        sim = { ...sim, ...withEquipAdded(sim, place, dropDef.id) };
        got.push({ name: label, place, color: rarityOf(dropDef).color, equip: true });
      };
      const addPotionDrop = (mana: boolean) => {
        const name = mana ? "Poção de Mana" : "Poção de Vida";
        const count = mana ? (sim.manaPotions ?? 0) : sim.potions;
        const place = count > 0
          ? stackBagOf(sim, mana ? "pocao-mana" : "pocao")
          : placeForNewItem(sim, simProgress);
        if (!place) { missed.push(name); return; }
        sim = mana
          ? { ...sim, manaPotions: count + 1, manaPotionBag: place }
          : { ...sim, potions: count + 1, potionBag: place };
        got.push({ name, place, color: mana ? "#7ac2ff" : "#7dff8a", equip: false });
      };

      if (loboFloresta && (!partyReward || (partyReward.drops ?? []).includes("pele-lobo"))) {
        /* a pele entra primeiro: item de quest tem prioridade
           no último slot livre das bags */
        const peltsNow = simProgress.paiPelts ?? 0;
        const place = peltsNow > 0
          ? stackBagOf(sim, "pele-lobo")
          : placeForNewItem(sim, simProgress);
        if (!place) {
          missed.push("Pele de Lobo");
        } else {
          peleDropped = true;
          if (peltsNow === 0) sim = { ...sim, peltBag: place };
          simProgress = { ...simProgress, paiPelts: peltsNow + 1 };
          got.push({ name: "Pele de Lobo", place, color: "#dfe6f2", equip: false });
        }
      }

      if (partyReward) {
        /* em party quem rola os drops é o servidor, por jogador,
           nas mesmas tabelas de raridade; a lista vem em drops */
        for (const id of partyReward.drops ?? (partyReward.dropId ? [partyReward.dropId] : [])) {
          if (id === "pocao") addPotionDrop(false);
          else if (id === "pocao-mana") addPotionDrop(true);
          else if (id === "pele-lobo") { /* pele já entrou acima */ }
          else if (id === ESPADA_GELO_ID && ownsNow(ESPADA_GELO_ID)) {
            ouroNoLugar = ESPADA_GELO_OURO_NO_LUGAR;
          } else {
            addEquipDrop(equipById(id),
              id === ESPADA_GELO_ID || id === CLAVA_ID || id === ANEL_ROXO_ID);
          }
        }
      } else if (slimePaz) {
        const exclusive = [CLAVA_ID, ANEL_ROXO_ID].filter((id) => !ownsNow(id));
        if (exclusive.length && Math.random() < SLIME_PAZ_EQUIP_DROP_CHANCE) {
          addEquipDrop(
            equipById(exclusive[Math.floor(Math.random() * exclusive.length)]),
            true,
          );
        }
        if (Math.random() < SLIME_PAZ_POTION_DROP_CHANCE) addPotionDrop(false);
        if (Math.random() < SLIME_PAZ_POTION_DROP_CHANCE) addPotionDrop(true);
      } else {
        if (m.type === "golem-pedra" && m.area === "masmorra3"
          && Math.random() < ESPADA_GELO_DROP_CHANCE) {
          if (ownsNow(ESPADA_GELO_ID)) ouroNoLugar = ESPADA_GELO_OURO_NO_LUGAR;
          else addEquipDrop(equipById(ESPADA_GELO_ID), true);
        }
        const tier = dropTierOf(m.type, m.area);
        if (tier === "guardiao") {
          /* Guardião do Calabouço: um drop garantido de
             raridade alta e 35% de cair um segundo */
          addEquipDrop(rollEquipmentDrop(tier, true));
          if (Math.random() < GUARDIAN_SECOND_DROP_CHANCE) {
            addEquipDrop(rollEquipmentDrop(tier, true));
          }
        } else {
          addEquipDrop(rollEquipmentDrop(tier));
        }
      }

      if (got.length) {
        const finalSim = sim;
        updateHero((cur) => ({
          ...cur,
          ...equipBagFields(
            equipListOf(finalSim, "mao"), equipListOf(finalSim, "mochila"),
          ),
          potions: finalSim.potions, potionBag: finalSim.potionBag,
          manaPotions: finalSim.manaPotions ?? 0,
          manaPotionBag: finalSim.manaPotionBag,
          peltBag: finalSim.peltBag,
        }));
        got.forEach((g, i) => addMapFloater(
          m.x, m.y - 110 - i * 24, `Drop: ${g.name}!`, g.color,
        ));
      }
      if (ouroNoLugar > 0) {
        addMapFloater(m.x, m.y - 38, `+${ouroNoLugar} ouro`, "#ffe9b8");
      }
      const peltsTotal = (progressRef.current.paiPelts ?? 0) + (peleDropped ? 1 : 0);
      const paiQuestNote = loboFloresta && peleDropped
        && (progressRef.current.paiQuest ?? 0) === 1
        ? peltsTotal >= PAI_PELT_GOAL
          ? ` · peles ${PAI_PELT_GOAL}/${PAI_PELT_GOAL}, entrega ao Pai!`
          : ` · peles ${peltsTotal}/${PAI_PELT_GOAL}`
        : "";
      /* texto curto do drop (2026-12-17): só o que caiu, sem
         "O Slime Verde deixou cair: ... (bag de mão)!" ocupando
         a tela — repetido igual agrupa com ×N no showToast */
      if (got.length) {
        showToast(
          `+ ${got.map((g) => g.name).join(" · ")}${got.some((g) => g.equip) ? " · toque p/ equipar" : ""}${missed.length ? ` · ${missed.join(", ")} ficou (bags cheias)` : ""}${ouroNoLugar > 0 ? ` · +${ouroNoLugar} ouro (Espada de Gelo repetida)` : ""}${paiQuestNote}`,
        );
      } else if (missed.length) {
        showToast(`Bags cheias — ${missed.join(", ")} ficou para trás${ouroNoLugar > 0 ? ` · +${ouroNoLugar} ouro (Espada de Gelo repetida)` : ""}`);
      } else if (ouroNoLugar > 0) {
        showToast(`+${ouroNoLugar} ouro — já tinha a Espada de Gelo`);
      } else if (def.boss || def.guardian) {
        showToast(`Vitória! +${rewardXp} XP · +${rewardGold} ouro`);
      }
    }
    gainRewards(rewardXp, rewardGold + ouroNoLugar);
    setProgress((prog) => {
      const np = { ...prog, kills: prog.kills + 1 };
      /* a missão dos monstros é da Floresta Verde: lutar nas
         Regiões do Mamaco dá XP/ouro/drop, mas não conta nela */
      if (prog.quest === 3 && m.area === "floresta") {
        np.questKills = prog.questKills + 1;
        if (np.questKills >= 3) {
          np.quest = 4;
          window.setTimeout(() => showToast("Missão cumprida! Volte ao Ancião Teobaldo."), 400);
        }
      }
      if (def.boss) {
        np.bossDefeated = true;
        if (prog.quest === 6 || prog.quest === 5) np.quest = 7;
      }
      /* quest da Lume: só slime morto fora do cercado do
         Vilarejo da Paz, com a quest ativa, conta — cada morte
         da batalha automática soma 1 até 20, sem mexer nas
         etapas do Ancião */
      if ((prog.mocaQuest ?? 0) === 1 && m.area === "vilarejo" && m.type === "slime-paz") {
        np.mocaSlimes = Math.min(MOCA_SLIME_GOAL, (prog.mocaSlimes ?? 0) + 1);
        if (np.mocaSlimes >= MOCA_SLIME_GOAL) {
          window.setTimeout(() => showToast("Quest da Lume cumprida! Volte a ela no Vilarejo da Paz para entregar."), 400);
        }
      }
      /* pele de lobo que entrou na bag soma na pilha real;
         com a quest ativa, completar as 20 avisa para entregar */
      if (peleDropped) {
        np.paiPelts = (prog.paiPelts ?? 0) + 1;
        if ((prog.paiQuest ?? 0) === 1 && np.paiPelts >= PAI_PELT_GOAL
          && (prog.paiPelts ?? 0) < PAI_PELT_GOAL) {
          window.setTimeout(() => showToast("Quest do Pai cumprida! Volte a ele na Floresta para entregar as 20 peles de lobo."), 400);
        }
      }
      /* cadeia da trilha: contadores por região/tipo, só com
         a quest ativa; completar avisa para entregar */
      if ((prog.raviQuest ?? 0) === 1 && m.area === "oeste") {
        if (m.type === "slime-paz") np.raviSlimes = Math.min(RAVI_SLIME_GOAL, (prog.raviSlimes ?? 0) + 1);
        if (m.type === "lobo") np.raviWolves = Math.min(RAVI_WOLF_GOAL, (prog.raviWolves ?? 0) + 1);
        if (m.type === "goblin") np.raviGoblins = Math.min(RAVI_GOBLIN_GOAL, (prog.raviGoblins ?? 0) + 1);
        if ((np.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (np.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (np.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL
          && !((prog.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (prog.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (prog.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL)) {
          window.setTimeout(() => showToast("Quest do Ravi cumprida! Volte a ele no acampamento do Oeste para entregar."), 400);
        }
      }
      if ((prog.miraQuest ?? 0) === 1 && (m.area === "aldeia" || m.area === "campos")) {
        if (m.type === "goblin") np.miraGoblins = Math.min(MIRA_GOBLIN_GOAL, (prog.miraGoblins ?? 0) + 1);
        if (m.type === "slime-paz") np.miraSlimes = Math.min(MIRA_SLIME_GOAL, (prog.miraSlimes ?? 0) + 1);
        if ((np.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (np.miraSlimes ?? 0) >= MIRA_SLIME_GOAL
          && !((prog.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (prog.miraSlimes ?? 0) >= MIRA_SLIME_GOAL)) {
          window.setTimeout(() => showToast("Quest da Mira cumprida! Volte a ela na praça da Aldeia do Rio."), 400);
        }
      }
      if ((prog.linoQuest ?? 0) === 1 && m.area === "campos" && m.type === "esqueleto") {
        np.linoSkeletons = Math.min(LINO_SKELETON_GOAL, (prog.linoSkeletons ?? 0) + 1);
        if ((np.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL && prog.camposChest) {
          window.setTimeout(() => showToast("Quest do Lino cumprida! Volte ao acampamento dele nos Campos Dourados."), 400);
        }
      }
      return np;
    });
    if (combatRef.current.targetId === m.id) combatRef.current.targetId = null;
    syncCombatUi();
    if (companionHere() && Math.random() < 0.35) {
      sayCompanion(
        ["Boa, cara! A gente mandou bem!", "Vencemos juntos, rapaz!", "Isso aí! Ninguém segura a gente!"][Math.floor(Math.random() * 3)] ?? "Boa, cara!",
        3200,
      );
    }
  };

  const partyNearby = () => {
    const partyNow = partyRef.current;
    if (!partyNow || partyNow.members.length < 2) return [];
    const pos = posRef.current;
    return partyNow.members.filter((mb) => {
      if (mb.id === selfIdRef.current) return false;
      const ent = remoteRef.current.get(mb.id);
      return !!ent && ent.data.area === areaRef.current
        && Math.hypot(ent.x - pos.x, ent.y - pos.y) < 620;
    });
  };
  const sendPartyHit = async (m: MonsterEnt, kind: "attack" | "skill" | "companion" | "potion", damage: number, heal = 0) => {
    const pb = partyBattleRef.current;
    const self = partySelf(); const h = heroRef.current;
    if (!pb || pb.status !== "active" || !self || !h) return;
    const result = await partyBattleAction(
      { ...self, hp: h.hp },
      {
        battleId: pb.id, kind, damage, heal,
        atkBonus: equipBonuses(h).atk + attributeAttackBonus(h),
        defBonus: defenseTotalOf(h),
      },
    );
    if (result?.battle) syncPartyBattleRef.current(result.battle, m.id);
  };
  const ensurePartyBattle = (m: MonsterEnt, now: number) => {
    const c = combatRef.current;
    const pb = partyBattleRef.current;
    if (pb && pb.status === "active" && pb.monsterId === m.id && pb.area === m.area) return true;
    if (c.partyPending || now - c.partyStartAt < 2000) return false;
    const self = partySelf(); const h = heroRef.current;
    if (!self || !h) return false;
    c.partyPending = true; c.partyStartAt = now;
    void (async () => {
      const result = await partyBattleStart(self, {
        monsterType: m.type, area: m.area, x: Math.round(m.x), y: Math.round(m.y),
        monsterId: m.id, defBonus: defenseTotalOf(h),
      });
      c.partyPending = false;
      if (result?.battle) syncPartyBattleRef.current(result.battle, m.id);
    })();
    return false;
  };
  /* recompensas do grupo: XP/ouro divididos e drop individual
     rolado no servidor; progresso de missão conta igual ao solo */
  const claimPartyRewards = (pb: PartyBattle) => {
    if (pb.status !== "won" || claimedRewardsRef.current.has(pb.id)) return;
    claimedRewardsRef.current.add(pb.id);
    const reward = pb.rewards?.[selfIdRef.current];
    if (!reward) return;
    const mon = monstersRef.current.find((x) => x.id === pb.monsterId && x.area === pb.area)
      ?? monstersRef.current.find((x) => x.type === pb.type && x.area === pb.area && x.alive);
    if (mon) {
      mon.hp = 0;
      killMonster(mon, reward);
    } else {
      gainRewards(reward.xp, reward.gold);
      showToast(`Vitória do grupo! +${reward.xp} XP e +${reward.gold} de ouro pra você.`);
    }
  };

  const syncPartyBattle = (pb: PartyBattle, localMonsterId?: number) => {
    partyBattleRef.current = pb;
    const me = pb.participants.find((x) => x.id === selfIdRef.current);
    if (!me) return;
    const monId = localMonsterId ?? pb.monsterId;
    const mon = monstersRef.current.find((x) => x.id === monId && x.area === pb.area)
      ?? monstersRef.current
        .filter((x) => x.alive && x.area === pb.area && x.type === pb.type)
        .sort((a, b) => Math.hypot(a.x - posRef.current.x, a.y - posRef.current.y)
          - Math.hypot(b.x - posRef.current.x, b.y - posRef.current.y))[0];
    if (mon && pb.status === "active") {
      mon.hp = pb.hp; mon.maxHp = pb.maxHp;
      if (!mon.alive) mon.alive = true;
    }
    const h = heroRef.current;
    if (h && pb.status === "active" && me.hp < h.hp) {
      const next = { ...h, hp: Math.max(1, me.hp) };
      setHero(next); heroRef.current = next;
      addMapFloater(posRef.current.x, posRef.current.y - 92, `-${h.hp - me.hp}`, "#ff6b5c");
      buzz(45); playSound(180, 0.12);
    }
    if (pb.status === "lost" || (pb.status === "active" && me.hp <= 0)) {
      if (h && h.hp > 0) reviveHero();
      return;
    }
    claimPartyRewards(pb);
  };
  const syncPartyBattleRef = useRef(syncPartyBattle);
  syncPartyBattleRef.current = syncPartyBattle;

  const damageMonster = (m: MonsterEnt, dmg: number, color: string, crit: boolean,
    kind: "attack" | "skill" | "companion" = "attack") => {
    if (!m.alive) return;
    m.hurtUntil = performance.now() + 320;
    addMapFloater(m.x, m.y - (m.type === "guardiao" ? 126 : 78), `-${dmg}${crit ? " CRÍTICO!" : ""}`, crit ? "#ffd23e" : color);
    /* em grupo perto: o HP do mob mora no servidor */
    if (partyNearby().length > 0) {
      if (ensurePartyBattle(m, performance.now())) void sendPartyHit(m, kind, dmg);
      return;
    }
    m.hp -= dmg;
    if (m.hp <= 0) killMonster(m);
  };

  /* golpe do herói (automático ou habilidade): mesmo dano de antes,
     com a animação/efeito do traje no próprio mapa */
  const heroHitMonster = (m: MonsterEnt, skill: boolean) => {
    const h = heroRef.current;
    if (!h || !m.alive) return;
    const crit = Math.random() < 0.12;
    /* treinamento de combate: o grau de antes do golpe entra no
       dano de verdade (+1% por grau, até +10%), separado entre
       golpe básico e habilidade */
    const trainingBefore = combatTrainingOf(h);
    const trainingXpBefore = skill ? trainingBefore.skillXp : trainingBefore.basicXp;
    const c = combatRef.current;
    const now = performance.now();
    /* Buffs de Ataque da árvore (todos por tempo desde
       2026-12-17): Golpe Poderoso e Fúria somam % de dano em
       TODO golpe enquanto ativos; Ataque Mortal soma o % dele
       só contra alvo abaixo de 30% de HP. Somam num bolo só
       (sem multiplicar um pelo outro). attackTotalOf já inclui
       a Força Física passiva. */
    const buffPct = (id: WarriorSkillId) => {
      const b = h.vocation === "guerreiro" ? c.warriorBuffs[id] : undefined;
      return b && now < b.until ? b.value : 0;
    };
    const mortalPct = m.hp < m.maxHp * 0.3 ? buffPct("ataque-mortal") : 0;
    const attackBuffMult = 1
      + (buffPct("golpe-poderoso") + buffPct("furia") + mortalPct) / 100;
    let dmg = Math.round(
      (attackTotalOf(h) + irand(0, 5))
      * (skill ? 1.85 : 1) * (crit ? 1.6 : 1)
      * trainingMultiplierOf(trainingXpBefore) * attackBuffMult,
    );
    dmg = Math.max(3, dmg);
    c.attackCount += 1;
    c.heroAttackStartedAt = now;
    c.heroAttackUntil = now + (skill ? 680 : 460);
    c.heroSkillFx = skill;
    /* vira para o mob ao bater (só nas quatro direções), também
       por bloco: mob em qualquer bloco vizinho (cima, baixo,
       esquerda ou direita) faz o herói virar para ele e bater,
       sem precisar empurrar na direção dele. Andando, a direção
       do passo manda e ele não vira no meio do caminho. */
    const pos = posRef.current;
    if (!pos.moving && !pos.pushing) {
      pos.dir = (settingsRef.current.gridMovement
        ? adjacentDirOf(pos.x, pos.y, m.x, m.y, m.area)
        : null)
        ?? cardinalDirsToward(m.x - pos.x, m.y - pos.y, pos.dir)[0] ?? pos.dir;
    }
    c.lastHeroHitId = m.id;
    addMapBurst(m.x, m.y - 36, burstColorOf(h, skill), skill);
    playSound(skill ? 880 : 620, 0.09);
    buzz(crit ? 60 : 25);
    damageMonster(m, dmg, "#ffffff", crit, skill ? "skill" : "attack");
    /* Corte Giratório ativo (buff): o mesmo golpe respinga nos
       inimigos dos outros lados — uma célula ao redor, máximo
       de 4 alvos no total, um por lado — levando o % do nível
       comprado. Direto no damageMonster (sem recursão, sem
       treino extra); morte/drop contam normal. */
    const cortePct = buffPct("corte-giratorio");
    if (cortePct > 0) {
      const splashDmg = Math.max(1, Math.round(dmg * cortePct / 100));
      const bySide = new Map<string, MonsterEnt>();
      for (const other of monstersRef.current) {
        if (other.id === m.id || other.area !== areaRef.current || !other.alive) continue;
        let side: string | null = null;
        if (settingsRef.current.gridMovement) {
          side = adjacentDirOf(pos.x, pos.y, other.x, other.y, areaRef.current);
        } else {
          const dx = other.x - pos.x;
          const dy = other.y - pos.y;
          if (Math.hypot(dx, dy) <= heroRangeFor(other)) {
            side = Math.abs(dx) >= Math.abs(dy)
              ? (dx >= 0 ? "right" : "left") : (dy >= 0 ? "down" : "up");
          }
        }
        if (side && !bySide.has(side)) bySide.set(side, other);
      }
      for (const other of [...bySide.values()].slice(0, 3)) {
        addMapBurst(other.x, other.y - 36, "#ff8a70", false);
        damageMonster(other, splashDmg, "#ffb199", false, "skill");
      }
    }
    /* golpe que acertou treina: básico +1 XP, habilidade +2 XP,
       no campo separado de cada um (teto no domínio máximo).
       Depois do damageMonster para não atropelar drop/recompensa
       de uma eventual morte do mob neste mesmo golpe. */
    const trainingGain = skill ? 2 : 1;
    const trainingXpAfter = Math.min(TRAINING_MAX_XP, trainingXpBefore + trainingGain);
    if (trainingXpAfter > trainingXpBefore) {
      updateHero((cur) => {
        const curTraining = combatTrainingOf(cur);
        return {
          ...cur,
          combatTraining: skill
            ? { ...curTraining, skillXp: Math.min(TRAINING_MAX_XP, curTraining.skillXp + trainingGain) }
            : { ...curTraining, basicXp: Math.min(TRAINING_MAX_XP, curTraining.basicXp + trainingGain) },
        };
      });
      const gradeAfter = trainingGradeOf(trainingXpAfter);
      if (gradeAfter > trainingGradeOf(trainingXpBefore)) {
        showToast(skill
          ? `Treinamento de habilidade grau ${gradeAfter}/10 · +${gradeAfter}% de dano`
          : `Treinamento básico grau ${gradeAfter}/10 · +${gradeAfter}% de dano`);
        playSound(920, 0.14);
      }
    }
    if (skill && h.vocation === "sacerdote") {
      const heal = Math.round(effectiveMaxHpOf(h) * 0.18);
      updateHero((cur) => ({ ...cur, hp: Math.min(effectiveMaxHpOf(cur), cur.hp + heal) }));
      addMapFloater(pos.x, pos.y - 92, `+${heal}`, "#7dff8a");
    }
  };

  /* Cauã jr ajuda atacando perto do mob, como antes */
  const companionHitMonster = (m: MonsterEnt) => {
    const h = heroRef.current;
    if (!h || !m.alive) return;
    const dmg = Math.max(3, 5 + Math.round(h.level * 1.2) + irand(0, 4));
    const c = combatRef.current;
    const now = performance.now();
    c.companionAttackStartedAt = now;
    c.companionAttackUntil = now + 460;
    const comp = companionRef.current;
    comp.dir = cardinalDirsToward(m.x - comp.x, m.y - comp.y, comp.dir)[0] ?? comp.dir;
    addMapBurst(m.x, m.y - 36, "#7df0d8");
    playSound(980, 0.08);
    damageMonster(m, dmg, "#7df0d8", false, "companion");
  };

  /* morte do herói: HP cheio, sem perder progresso, ouro nem
     itens. O lugar de renascer é o checkpoint deste personagem:
     salvou no Cristal da Praça (só dá para salvar depois de
     entregar a primeira quest e chegar à praça), acorda na praça
     perto do cristal; sem checkpoint salvo — e sempre no começo,
     antes de entregar a quest dos slimes — acorda no Vilarejo
     da Paz, onde nasceu. Nunca teleporta para a praça no início. */
  const reviveHero = () => {
    updateHero((cur) => ({ ...cur, hp: effectiveMaxHpOf(cur), mp: cur.maxMp, mounted: false }));
    mountTransitionRef.current = null;
    autoRef.current = null;
    pendingCheckpointRef.current = false;
    const hasCheckpoint = !!progressRef.current.checkpoint &&
      (progressRef.current.mocaQuest ?? 0) >= 2;
    const spawn = hasCheckpoint
      ? { area: "vila" as AreaId, x: 800, y: 700 }
      : { area: "vilarejo" as AreaId, x: VILAREJO_SPAWN.x, y: VILAREJO_SPAWN.y };
    setArea(spawn.area);
    areaRef.current = spawn.area;
    posRef.current = { x: spawn.x, y: spawn.y, dir: "up", frame: 0, moving: false, run: 0, state: "idle", pushing: false, walkDist: 0 };
    if (companionActiveRef.current && !companionWaitingRef.current) {
      const compSpawn = nearestFreePoint(spawn.x - 72, spawn.y + 28, spawn.area);
      companionRef.current.x = compSpawn.x;
      companionRef.current.y = compSpawn.y;
      companionRef.current.moving = false;
      companionRef.current.stuckFor = 0;
      window.setTimeout(() => sayCompanion("Ufa! Te trouxe de volta, cara.", 3600), 400);
    }
    graceRef.current = performance.now() + 2500;
    resetCombat();
    playSound(440, 0.18);
    buzz(90);
    showToast(hasCheckpoint
      ? "Você caiu... e acordou na praça da Vila do Amanhecer, perto do cristal do seu checkpoint, com a vida cheia. Nenhum progresso foi perdido."
      : (progressRef.current.mocaQuest ?? 0) >= 2
        ? "Você caiu... e acordou no Vilarejo da Paz com a vida cheia. Nenhum progresso foi perdido. Quando chegar à praça, toque no cristal para salvar seu checkpoint lá."
        : "Você caiu... e acordou no Vilarejo da Paz com a vida cheia. Nenhum progresso foi perdido. Entregue a primeira quest para a Lume para liberar o portal para a praça.");
  };

  /* revide do mob: mesmo dano de antes (valores por área/masmorra,
     crítico exato onde Cauã definiu, defesa reduzindo o resto) */
  const monsterHitHero = (m: MonsterEnt) => {
    const h = heroRef.current;
    if (!h || h.hp <= 0) return; // já caiu: ninguém bate em quem está no chão
    const def = MONSTERS[m.type];
    /* lobo da Floresta: janela da mordida um pouco maior, para
       o avanço de cabeça baixa e as presas aparecerem inteiros;
       vampiro: janela maior ainda, para os 12 quadros da magia
       de sangue tocarem inteiros do começo ao fim */
    m.attackStartedAt = performance.now();
    m.attackUntil = m.attackStartedAt + (isVampiro(m) ? 720 : isFlorestaWolf(m) ? 560 : 420);
    /* lobo encara pelo eixo dominante puro: sprite e avanço da
       mordida saem só numa das quatro direções, sem diagonal.
       Por bloco, o mob vira para o lado exato do bloco vizinho
       onde o herói está (cima, baixo, esquerda ou direita). */
    const faceDir = (settingsRef.current.gridMovement
      ? adjacentDirOf(m.x, m.y, posRef.current.x, posRef.current.y, m.area)
      : null)
      ?? (isFlorestaWolf(m)
        ? dominantCardinalDirs(posRef.current.x - m.x, posRef.current.y - m.y)
        : cardinalDirsToward(posRef.current.x - m.x, posRef.current.y - m.y, m.moveDir))[0]
      ?? m.dir;
    m.moveDir = faceDir;
    if (isFlorestaWolf(m)) { m.dir = faceDir; m.vx = 0; m.vy = 0; }
    if (faceDir === "left" || faceDir === "right" || monsterFacesAllDirs(m)) m.dir = faceDir;
    /* Buffs de Defesa da árvore ativos agora (todos por tempo
       desde 2026-12-17): Escudo Reforçado soma defesa fixa
       (dobrado com escudo equipado) só enquanto dura */
    const nowHit = performance.now();
    const defBuffPct = (id: WarriorSkillId) => {
      const b = h.vocation === "guerreiro"
        ? combatRef.current.warriorBuffs[id] : undefined;
      return b && nowHit < b.until ? b.value : 0;
    };
    const escudoBuffDef = defBuffPct("escudo-reforcado")
      * (h.equipped?.escudo ? 2 : 1);
    const defReduction = Math.floor((defenseTotalOf(h) + escudoBuffDef) / 2);
    const crit = def.critAtk !== undefined && Math.random() < 0.12;
    const dmg = def.critAtk !== undefined
      ? (crit ? def.critAtk : def.atk)
      : Math.max(2, def.atk + irand(0, 4) - Math.floor(h.level / 2) - defReduction);
    buzz(crit ? 90 : 45);
    playSound(180, 0.12);
    // de vez em quando o mob acerta o Cauã jr, que segura o golpe por você
    // (por bloco não: a mordida é só no herói do bloco vizinho)
    const comp = companionRef.current;
    if (!settingsRef.current.gridMovement && companionHere() && companionHpRef.current > 0
      && Math.hypot(comp.x - m.x, comp.y - m.y) < 140 && Math.random() < 0.3) {
      const compHp = Math.max(0, companionHpRef.current - dmg);
      companionHpRef.current = compHp;
      setCompanionHp(compHp);
      addMapFloater(comp.x, comp.y - 92, `-${dmg}${crit ? " CRÍTICO!" : ""}`, crit ? "#ffd23e" : "#ff6b5c");
      if (compHp <= 0) {
        sayCompanion("Ai! Vou descansar um pouco atrás de você, cara...", 3600);
      }
      return;
    }
    /* Buffs de Defesa no dano recebido: Bloqueio ativo (chance
       de metade), Resistência ativa e Defesa Implacável ativa
       reduzem em %, empilhando com teto de 75% — nunca
       invulnerável. Sem buff ativo, nenhum dos três vale.
       EXCEÇÃO DO GUARDIÃO: contra ele nenhuma das três reduz
       (nem o Último Suspiro salva): os 1000 dele continuam
       letais e os dois avisos da escada continuam verdadeiros.
       O Cauã jr, quando segura o golpe, leva o dano cheio de
       antes (a árvore é do herói, não dele). */
    const isGuardiao = m.type === "guardiao" || !!def.guardian;
    const tree = warriorTreeBonusesOf(h);
    const blockChancePct = defBuffPct("bloqueio");
    const blocked = !isGuardiao && blockChancePct > 0
      && Math.random() * 100 < blockChancePct;
    const heroDmg = isGuardiao ? dmg : applyWarriorDamageReduction(dmg, {
      resistPct: defBuffPct("resistencia"),
      implacavelPct: defBuffPct("defesa-implacavel"),
      blocked,
    }).dmg;
    let hp = h.hp - heroDmg;
    addMapFloater(posRef.current.x, posRef.current.y - 92,
      `-${heroDmg}${blocked ? " BLOQUEADO!" : ""}${crit ? " CRÍTICO!" : ""}`,
      blocked ? "#7ac2ff" : crit ? "#ffd23e" : "#ff6b5c");
    /* Último Suspiro: caiu abaixo de 20% do HP máximo efetivo
       (mas não morreu) e a recarga de 90s já passou: cura o %
       comprado sobre o HP máximo efetivo, uma vez por recarga.
       Golpe que mata de uma vez não dispara — e contra o
       Guardião ele nunca dispara. */
    const effMaxHp = effectiveMaxHpOf(h);
    if (!isGuardiao && hp > 0 && tree.ultimoPct > 0
      && hp < effMaxHp * 0.2 && nowHit >= combatRef.current.ultimoReadyAt) {
      const heal = Math.round(effMaxHp * tree.ultimoPct / 100);
      hp = Math.min(effMaxHp, hp + heal);
      combatRef.current.ultimoReadyAt = nowHit + 90_000;
      syncCombatUi();
      addMapFloater(posRef.current.x, posRef.current.y - 124,
        `ÚLTIMO SUSPIRO +${heal}`, "#7dff8a");
      addMapBurst(posRef.current.x, posRef.current.y - 40, "#7dff8a", true);
      playSound(760, 0.16);
      showToast(`Último Suspiro! +${heal} de vida. Recarga de 90s.`);
    }
    /* mordida do lobo: clarão maior no herói, junto do número */
    addMapBurst(posRef.current.x, posRef.current.y - 40, "#ff6b5c", isFlorestaWolf(m));
    if (hp <= 0 && usesPrincipalAnim(h.style)) {
      /* Personagem Principal caindo: toca a morte da folha dele
         no mapa (cambaleia, ajoelha e cai deitado) e só então
         acorda no checkpoint/vilarejo, como antes */
      const nowMs = performance.now();
      combatRef.current.heroDeathStartedAt = nowMs;
      combatRef.current.heroDeathUntil = nowMs + PRINCIPAL_ANIM_SECONDS.morrendo * 1000;
      combatRef.current.targetId = null;
      autoRef.current = null;
      graceRef.current = nowMs + PRINCIPAL_ANIM_SECONDS.morrendo * 1000 + 2500;
      updateHero((cur) => ({ ...cur, hp: 0 }));
      window.setTimeout(() => {
        if (heroRef.current && heroRef.current.hp <= 0) reviveHero();
      }, PRINCIPAL_ANIM_SECONDS.morrendo * 1000);
    } else if (hp <= 0) {
      reviveHero();
    } else {
      /* levando dano: quadros RECEBER DANO da folha do principal */
      if (usesPrincipalAnim(h.style)) {
        const nowMs = performance.now();
        combatRef.current.heroHurtStartedAt = nowMs;
        combatRef.current.heroHurtUntil = nowMs + PRINCIPAL_ANIM_SECONDS.dano * 1000;
      }
      updateHero((cur) => ({ ...cur, hp }));
    }
  };

  /* mobs vivos nos blocos vizinhos cardinais do herói (cima,
     baixo, esquerda e direita), na ordem horária dos lados —
     é quem o ataque automático alcança por bloco, cercado ou
     não; diagonal e bloco longe ficam de fora */
  const adjacentCombatTargets = (): { mob: MonsterEnt; dir: Dir }[] => {
    const pos = posRef.current;
    const found: { mob: MonsterEnt; dir: Dir }[] = [];
    for (const m of monstersRef.current) {
      if (m.area !== areaRef.current || !m.alive) continue;
      const dir = adjacentDirOf(pos.x, pos.y, m.x, m.y, areaRef.current);
      if (dir) found.push({ mob: m, dir });
    }
    found.sort((a, b) =>
      CLOCKWISE_DIRS.indexOf(a.dir) - CLOCKWISE_DIRS.indexOf(b.dir));
    return found;
  };

  const nearestCombatTarget = (): MonsterEnt | null => {
    const pos = posRef.current;
    if (settingsRef.current.gridMovement) {
      /* por bloco: alvo do ataque automático e da habilidade é
         mob em qualquer bloco vizinho cardinal, não importa o
         lado — o herói vira para ele sozinho. Entre golpes o
         alvo atual se mantém (anel e Cauã jr estáveis); sem
         alvo atual, prefere o mob da frente e depois o próximo
         lado no sentido horário. A alternância cercado acontece
         no golpe automático (combatStep). */
      const adjacent = adjacentCombatTargets();
      if (adjacent.length === 0) return null;
      const current = adjacent.find(
        (a) => a.mob.id === combatRef.current.targetId);
      if (current) return current.mob;
      const front = adjacent.find((a) => a.dir === pos.dir);
      if (front) return front.mob;
      const start = CLOCKWISE_DIRS.indexOf(pos.dir);
      for (let i = 1; i <= CLOCKWISE_DIRS.length; i++) {
        const dir = CLOCKWISE_DIRS[(start + i) % CLOCKWISE_DIRS.length];
        const next = adjacent.find((a) => a.dir === dir);
        if (next) return next.mob;
      }
      return adjacent[0]?.mob ?? null;
    }
    let best: MonsterEnt | null = null;
    let bestD = Infinity;
    for (const m of monstersRef.current) {
      if (m.area !== areaRef.current || !m.alive) continue;
      const d = Math.hypot(m.x - pos.x, m.y - pos.y);
      if (d <= heroRangeFor(m) && d < bestD) { best = m; bestD = d; }
    }
    return best;
  };

  /* botão de ação com mob perto = habilidade da vocação, com custo
     de mana e recarga, direto no mapa */
  const useSkill = () => {
    const h = heroRef.current;
    if (!h || pausedRef.current) return;
    const target = nearestCombatTarget();
    if (!target) return;
    const v = VOCATIONS[h.vocation];
    const now = performance.now();
    if (h.mounted) {
      showToast("Desmonta da Raposa de Fogo para lutar, cara.");
      return;
    }
    if (now < combatRef.current.skillReadyAt) {
      showToast(`${v.skill} recarregando...`);
      return;
    }
    if (h.mp < v.skillCost) {
      showToast(`Mana insuficiente para ${v.skill} (custa ${v.skillCost} MP).`);
      playSound(220, 0.12);
      return;
    }
    updateHero((cur) => ({ ...cur, mp: cur.mp - v.skillCost }));
    combatRef.current.skillReadyAt = now + SKILL_COOLDOWN_MS;
    combatRef.current.heroNextAt = now + HERO_ATTACK_MS;
    combatRef.current.targetId = target.id;
    heroHitMonster(target, true);
    syncCombatUi();
  };
  const useSkillRef = useRef(useSkill);
  useSkillRef.current = useSkill;

  /* Buff da árvore do Guerreiro (barra de habilidades): TODAS
     as de Ataque e Defesa funcionam assim desde 2026-12-17 —
     clicar ativa o efeito por um tempo (duração do nível
     comprado, evoluir aumenta efeito e duração), sem precisar
     de alvo e sem golpe instantâneo; quando o buff acaba,
     começa a recarga dele. Cada buff tem o próprio relógio e
     vários podem ficar ativos juntos. Vitalidade é passiva e
     não passa por aqui. */
  const useWarriorSkill = (id: WarriorSkillId) => {
    const h = heroRef.current;
    if (!h || pausedRef.current || h.vocation !== "guerreiro" || h.hp <= 0) return;
    const def = warriorSkillDef(id);
    if (def.kind !== "buff") return;
    const levels = warriorSkillsOf(h);
    const lvl = levels[id] ?? 0;
    if (lvl <= 0) return;
    /* só a equipada daquele ramo é usável no mapa */
    if (def.branch !== "vitalidade"
      && equippedWarriorSkillId(levels, warriorEquippedOf(h), def.branch) !== id) return;
    if (h.mounted) {
      showToast("Desmonta da Raposa de Fogo para lutar, cara.");
      return;
    }
    const c = combatRef.current;
    const now = performance.now();
    const active = c.warriorBuffs[id];
    if (active && now < active.until) {
      showToast(`${def.name} já está ativa por mais ${Math.ceil((active.until - now) / 1000)}s.`);
      return;
    }
    if (now < (c.warriorCd[id] ?? 0)) {
      showToast(`${def.name} recarregando...`);
      return;
    }
    if (h.mp < def.mana) {
      showToast(`Mana insuficiente para ${def.name} (custa ${def.mana} MP).`);
      playSound(220, 0.12);
      return;
    }
    const value = warriorSkillValue(levels, id);
    const durationSec = warriorSkillDurationSec(def, lvl);
    const until = now + durationSec * 1000;
    updateHero((cur) => ({ ...cur, mp: cur.mp - def.mana }));
    /* nunca duas do mesmo ramo ativas juntas: se trocou a
       equipada com a anterior ainda ativa, a anterior desliga
       agora e entra na recarga dela */
    const nextBuffs = { ...c.warriorBuffs };
    const nextCd = { ...c.warriorCd };
    for (const other of WARRIOR_SKILLS) {
      if (other.id === id || other.branch !== def.branch) continue;
      const ob = nextBuffs[other.id];
      if (ob && now < ob.until) {
        delete nextBuffs[other.id];
        nextCd[other.id] = Math.max(nextCd[other.id] ?? 0,
          now + other.cooldownSec * 1000);
      }
    }
    nextBuffs[id] = { until, durationMs: durationSec * 1000, value };
    c.warriorBuffs = nextBuffs;
    /* recarga só DEPOIS que o buff acabar */
    c.warriorCd = { ...nextCd, [id]: until + def.cooldownSec * 1000 };
    const branch = WARRIOR_BRANCHES.find((b) => b.id === def.branch);
    const floater = id === "golpe-poderoso" ? `GOLPE PODEROSO +${value}%`
      : id === "corte-giratorio" ? "CORTE GIRATÓRIO"
      : id === "furia" ? `FÚRIA +${value}%`
      : id === "ataque-mortal" ? "ATAQUE MORTAL"
      : id === "escudo-reforcado"
        ? `ESCUDO +${value * (h.equipped?.escudo ? 2 : 1)} DEF`
      : id === "bloqueio" ? `BLOQUEIO ${value}%`
      : id === "resistencia" ? `RESISTÊNCIA -${value}%`
      : `DEFESA -${value}%`;
    addMapFloater(posRef.current.x, posRef.current.y - 92,
      `${floater} · ${durationSec}s`,
      def.branch === "ataque" ? "#ff8a70" : "#7ac2ff");
    addMapBurst(posRef.current.x, posRef.current.y - 40,
      branch?.color ?? "#ffd23e", true);
    if (def.branch === "ataque") {
      c.heroAttackStartedAt = now;
      c.heroAttackUntil = now + 460;
      c.heroSkillFx = true;
    }
    playSound(def.branch === "ataque" ? 720 : 520, 0.14);
    buzz(40);
    syncCombatUi();
  };

  /* passo do combate, chamado pelo loop do mapa a cada quadro */
  const combatStep = (now: number) => {
    const h = heroRef.current;
    const c = combatRef.current;
    if (!h || h.hp <= 0) return; // caído (morte do principal): sem atacar nem apanhar
    /* Regeneração (árvore do Guerreiro): +HP a cada 5s até o
       máximo efetivo, mesmo sem mob por perto */
    const regen = warriorTreeBonusesOf(h).regenPer5s;
    if (regen > 0 && now >= c.regenNextAt) {
      c.regenNextAt = now + 5000;
      const effMax = effectiveMaxHpOf(h);
      if (h.hp < effMax) {
        updateHero((cur) => ({ ...cur, hp: Math.min(effectiveMaxHpOf(cur), cur.hp + regen) }));
      }
    }
    const pos = posRef.current;
    let target = nearestCombatTarget();
    if ((target?.id ?? null) !== c.targetId) {
      c.targetId = target?.id ?? null;
      if (target) {
        /* primeiro golpe rapidinho ao chegar perto (220ms, tempo
           do lobo pular e morder primeiro); Cauã jr logo depois.
           Math.max: relógio velho no passado não vira golpe
           instantâneo que mata o mob antes de ele revidar */
        c.heroNextAt = Math.max(c.heroNextAt, now + 220);
        c.companionNextAt = Math.max(c.companionNextAt, now + 620);
      }
      syncCombatUi();
    }
    if (target) {
      if (!h.mounted && now >= c.heroNextAt) {
        c.heroNextAt = now + HERO_ATTACK_MS;
        if (settingsRef.current.gridMovement) {
          /* cercado: cada golpe automático vai para o próximo
             mob vizinho no sentido horário (cima, direita,
             baixo, esquerda), alternando os alvos — um em cima,
             um embaixo, um de cada lado, todos apanham por vez,
             sem focar um só enquanto os outros mordem */
          const adjacent = adjacentCombatTargets();
          if (adjacent.length > 1) {
            const lastIdx = adjacent.findIndex(
              (a) => a.mob.id === c.lastHeroHitId);
            if (lastIdx >= 0) {
              target = adjacent[(lastIdx + 1) % adjacent.length]?.mob ?? target;
              c.targetId = target.id;
            }
          }
        }
        heroHitMonster(target, false);
      }
      /* parado com mob no alcance, o herói fica virado para o
         alvo atual — por bloco, para o lado exato do bloco
         vizinho dele, qualquer que seja; andando, quem manda
         na direção é o passo */
      if (target.alive && !pos.moving && !pos.pushing && !h.mounted) {
        pos.dir = (settingsRef.current.gridMovement
          ? adjacentDirOf(pos.x, pos.y, target.x, target.y, areaRef.current)
          : null)
          ?? cardinalDirsToward(target.x - pos.x, target.y - pos.y, pos.dir)[0]
          ?? pos.dir;
      }
      if (target.alive && companionHere() && companionHpRef.current > 0 && now >= c.companionNextAt) {
        const comp = companionRef.current;
        /* Cauã jr bate do bloco vizinho do mob alvo (qualquer
           lado, virando para ele ao bater); ele se posiciona
           num bloco vizinho livre do alvo atual */
        const compInRange = settingsRef.current.gridMovement
          ? cardinalAdjacentTile(comp.x, comp.y, target.x, target.y, areaRef.current)
          : Math.hypot(comp.x - target.x, comp.y - target.y) <= 124;
        if (compInRange) {
          c.companionNextAt = now + COMPANION_ATTACK_MS;
          companionHitMonster(target);
        } else {
          c.companionNextAt = now + 300;
        }
      }
    }
    /* revide de cada mob encostado no herói, no intervalo dele;
       afastou, o relógio zera e voltar perto retoma com uma folga.
       Por bloco, mob morde com o herói em qualquer bloco vizinho
       cardinal dele (cima, baixo, esquerda ou direita), virando
       para ele ao morder; fora disso persegue/aproxima sem bater
       e na diagonal também não morde */
    for (const m of monstersRef.current) {
      /* em batalha de grupo, quem revida é o servidor */
      const pbNow = partyBattleRef.current;
      if (pbNow && pbNow.status === "active" && pbNow.monsterId === m.id
        && pbNow.area === m.area && partyNearby().length > 0) continue;
      if (m.area !== areaRef.current || !m.alive) continue;
      const d = Math.hypot(m.x - pos.x, m.y - pos.y);
      const grid = settingsRef.current.gridMovement;
      const range = monsterRangeFor(m);
      const canBite = grid
        ? cardinalAdjacentTile(m.x, m.y, pos.x, pos.y, areaRef.current)
        : d <= range;
      if (d > (grid ? tileSizeForArea(areaRef.current) * 2 + 32 : range + 30)) {
        m.nextAttackAt = 0;
        continue;
      }
      if (canBite && now > graceRef.current) {
        if (m.nextAttackAt === 0) {
          /* lobo pula e morde assim que entra no alcance (quadro
             seguinte), antes do primeiro golpe do herói matar ele */
          m.nextAttackAt = now + (isFlorestaWolf(m) ? 0 : 650);
        } else if (now >= m.nextAttackAt) {
          /* lobo morde de novo um pouco mais rápido que o resto */
          m.nextAttackAt = now + (isFlorestaWolf(m) ? 1150 : MONSTER_ATTACK_MS);
          monsterHitHero(m);
          if (areaRef.current !== m.area) return; // herói caiu e reviveu na vila
        }
      }
    }
    syncCombatUi();
  };
  const combatStepRef = useRef(combatStep);
  combatStepRef.current = combatStep;

  /* online: consulta o grupo (party) e a batalha conjunta a cada
     segundo; convite recebido abre a janelinha de aceitar */
  useEffect(() => {
    if (!ONLINE_ENABLED || screen !== "game") return;
    let alive = true;
    const tick = async () => {
      const self = partySelf();
      if (!self) return;
      const result = await partyState(self);
      if (!alive || !result) return;
      if (result.selfId) selfIdRef.current = result.selfId;
      /* resposta vazia pode ser falha passageira: só limpa
         grupo/convite depois de 20s sem ver de novo */
      if (result.party) { partySeenAtRef.current = Date.now(); setParty(result.party); }
      else if (Date.now() - partySeenAtRef.current > 20000) setParty(null);
      if (result.invite) { inviteSeenAtRef.current = Date.now(); setPartyInviteIn(result.invite); }
      else if (Date.now() - inviteSeenAtRef.current > 20000) setPartyInviteIn(null);
      if (result.invite) {
        const key = `${result.invite.fromId}-${result.invite.at}`;
        if (seenInviteRef.current !== key) {
          seenInviteRef.current = key;
          playSound(880, 0.12); buzz(60);
          showToast(`${result.invite.fromName} te convidou para o grupo!`);
        }
      }
      if (result.battle) syncPartyBattleRef.current(result.battle);
    };
    void tick();
    const id = window.setInterval(() => { void tick(); }, 1000);
    return () => { alive = false; window.clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const inviteToParty = async (target: RemotePlayer) => {
    const self = partySelf();
    if (!self) return;
    playSound(720);
    const result = await partyInvite(self, target.id);
    if (result?.party) setParty(result.party);
    if (!result || result.error) {
      showToast(result?.error === "full" ? "Grupo cheio: máximo de 3 jogadores."
        : result?.error === "already" ? `${target.name} já está no seu grupo.`
        : result?.error === "offline" ? `${target.name} saiu do jogo agora há pouco.`
        : "Não consegui mandar o convite agora. Tenta de novo.");
      return;
    }
    showToast(`Convite enviado para ${target.name}! Esperando ele aceitar...`);
  };

  const respondInvite = async (accept: boolean) => {
    const self = partySelf();
    if (!self) return;
    setPartyInviteIn(null);
    inviteSeenAtRef.current = 0;
    const result = await partyRespond(self, accept);
    if (result?.party) setParty(result.party);
    showToast(accept
      ? result?.party ? "Você entrou no grupo! Fiquem na mesma área para batalhar juntos." : "O grupo não existe mais ou já encheu."
      : "Convite recusado.");
  };

  const leaveParty = async () => {
    const self = partySelf();
    if (!self) return;
    setParty(null);
    partySeenAtRef.current = 0;
    await partyLeave(self);
    showToast("Você saiu do grupo.");
  };

  const kickFromParty = async (targetId: string, targetName: string) => {
    const self = partySelf();
    if (!self) return;
    const result = await partyKick(self, targetId);
    if (result) setParty(result.party);
    showToast(`${targetName} saiu do grupo.`);
  };

  /* ---------- interação / NPCs / missões ---------- */
  const openDialogue = (npc: NpcDef, lines: string[], effect?: () => void, questLabel?: string) => {
    dialogueEffectRef.current = effect ?? null;
    setDialogue({ name: npc.name, role: npc.role, lines, idx: 0, npc, questLabel });
  };

  /* Despedida! / X: encerra a conversa sem aceitar nem entregar
     missão nenhuma — o efeito guardado é descartado. Vale para
     quest principal e secundária: é só falar com o NPC de novo
     depois, o ? continua pulando na cabeça dele. */
  const closeDialogue = () => {
    dialogueEffectRef.current = null;
    setDialogue(null);
  };

  /* opção de aceitar/entregar: só aqui o efeito da quest roda */
  const confirmDialogueQuest = () => {
    const eff = dialogueEffectRef.current;
    dialogueEffectRef.current = null;
    setDialogue(null);
    eff?.();
  };

  /* onde a pilha de poções da recompensa mora: se já tem poção,
     junta na pilha que já está numa bag só; se não tem, item
     novo entra na bag de mão, ou na mochila se a mão estiver
     cheia; null = as duas cheias (a recompensa espera, sem
     perder a missão). freesCrystalSlot: entregar os últimos
     3 cristais libera o slot deles na mesma conversa. */
  const potionRewardPlace = (freesCrystalSlot = false): BagId | null => {
    const hNow = heroRef.current;
    if (!hNow) return null;
    if (hNow.potions > 0) return stackBagOf(hNow, "pocao");
    const place = placeForNewItem(hNow, progressRef.current);
    if (freesCrystalSlot && progressRef.current.crystals === 3 &&
      stackBagOf(hNow, "cristal") === "mao") return "mao";
    if (place) return place;
    if (freesCrystalSlot && progressRef.current.crystals === 3) {
      return stackBagOf(hNow, "cristal");
    }
    return null;
  };

  /* recompensa de equipamento da trilha: entra na bag de mão
     ou mochila; quem já tem recebe o valor em ouro; bags
     cheias = null e a entrega espera, sem perder a quest */
  const trailEquipReward = (id: string, _goldIfOwned: number): { place: BagId | null; owned: boolean } => {
    const hNow = heroRef.current;
    if (!hNow) return { place: null, owned: false };
    const owned = Object.values(hNow.equipped ?? {}).includes(id) || (hNow.bagEquip ?? []).includes(id);
    if (owned) return { place: "mao", owned: true };
    const place = placeForNewItem(hNow, progressRef.current);
    if (!place) return { place: null, owned: false };
    updateHero((cur) => ({ ...cur, ...withEquipAdded(cur, place, id) }));
    return { place, owned: false };
  };
  const bagsFullToast = () => showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot e volta aqui — sua recompensa fica guardada.`);

  /* baús da trilha: um por região, uma vez por personagem,
     recompensa de verdade na bag (ou ouro se já tiver) */
  const openTrailChest = (areaId: AreaId) => {
    const prog = progressRef.current;
    const flag = areaId === "oeste" ? prog.oesteChest : areaId === "aldeia" ? prog.aldeiaChest : prog.camposChest;
    const chestName = areaId === "oeste" ? "Baú da Trilha do Oeste" : areaId === "aldeia" ? "Baú da Aldeia do Rio" : "Baú dos Campos Dourados";
    if (flag) {
      dialogueEffectRef.current = null;
      setDialogue({ name: chestName, role: AREAS[areaId].name, lines: ["O baú já está aberto e vazio — você já pegou o tesouro dele."], idx: 0 });
      return;
    }
    const equipId = areaId === "oeste" ? "escudo-explorador" : areaId === "aldeia" ? "anel-forca" : "anel-gelo";
    const gold = areaId === "oeste" ? 80 : areaId === "aldeia" ? 180 : 250;
    const reward = trailEquipReward(equipId, gold);
    if (!reward.place) { bagsFullToast(); return; }
    const def = equipById(equipId);
    setProgress((q) => ({
      ...q,
      ...(areaId === "oeste" ? { oesteChest: true } : areaId === "aldeia" ? { aldeiaChest: true } : { camposChest: true }),
    }));
    gainRewards(0, gold + (reward.owned ? 120 : 0));
    playSound(880, 0.18); buzz(60);
    showToast(reward.owned
      ? `${chestName} aberto! Você já tinha ${def?.name}, então virou ouro: +${gold + 120} de ouro.`
      : `${chestName} aberto! ${def?.name} foi para a ${reward.place === "mao" ? "bag de mão" : "mochila"} e +${gold} de ouro. Toque nele para equipar!`);
    sayCompanion(areaId === "campos" && (prog.linoQuest ?? 0) === 1
      ? "Tesouro dos Campos na mão, cara! Agora entrega pro Lino!"
      : "Tesouro, cara! A trilha valeu a pena demais!", 3600);
  };

  const talkTo = (npc: NpcDef) => {
    const p = progressRef.current; const h = heroRef.current;
    if (!h) return;
    if (npc.id === "moca") {
      /* primeira quest do Vilarejo da Paz, separada da cadeia
         do Ancião: aceitar aqui, sair pelas passagens laterais
         e matar 20 slimes fora do cercado, voltar nela e
         entregar pela recompensa de XP e ouro. Etapa e
         contador ficam no save do personagem. */
      const stage = p.mocaQuest ?? 0;
      const kills = Math.min(p.mocaSlimes ?? 0, MOCA_SLIME_GOAL);
      if (stage === 0) {
        openDialogue(npc, [
          `Oi, ${h.name}! Que bom ver um herói por aqui. Eu moro aqui no Vilarejo da Paz.`,
          "Os slimes apareceram aqui fora, ao redor do Vilarejo da Paz! Eles ficam pulando do lado de fora do cercado e eu morro de medo de sair.",
          "Mate 20 slimes para mim? É só sair pelas passagens nas pontas do cercado e chegar perto deles que a luta começa sozinha no mapa.",
          `Quando matar os ${MOCA_SLIME_GOAL}, volta aqui que eu te dou ${MOCA_QUEST_XP} de experiência e ${MOCA_QUEST_GOLD} de ouro! Aí o portal ao sul libera e você pode ir para a Vila do Amanhecer.`,
        ], () => {
          setProgress((q) => ({ ...q, mocaQuest: 1, mocaSlimes: 0 }));
          showToast(`Nova quest: Mate ${MOCA_SLIME_GOAL} slimes fora do cercado (0/${MOCA_SLIME_GOAL}). Saia pelas passagens nas pontas!`);
          sayCompanion("Quest nova, cara! Bora sair pelas pontas e acabar com esses slimes!");
        }, `Sim — aceitar a quest: Mate ${MOCA_SLIME_GOAL} slimes`);
      } else if (stage === 1 && kills < MOCA_SLIME_GOAL) {
        openDialogue(npc, [
          `Você já matou ${kills} de ${MOCA_SLIME_GOAL} slimes. Faltam ${MOCA_SLIME_GOAL - kills}!`,
          "Eles estão lá fora, ao redor do cercado — sai pelas passagens nas pontas. Chega perto que a luta começa sozinha.",
        ]);
      } else if (stage === 1) {
        openDialogue(npc, [
          `Você matou os ${MOCA_SLIME_GOAL} slimes?! O vilarejo está seguro de novo, muito obrigada, ${h.name}!`,
          `Toma: ${MOCA_QUEST_XP} de experiência e ${MOCA_QUEST_GOLD} de ouro, como eu prometi. Você é o herói do Vilarejo da Paz!`,
        ], () => {
          setProgress((q) => ({ ...q, mocaQuest: 2, mocaSlimes: MOCA_SLIME_GOAL }));
          gainRewards(MOCA_QUEST_XP, MOCA_QUEST_GOLD);
          showToast(`Quest concluída: Mate ${MOCA_SLIME_GOAL} slimes! Recompensa: +${MOCA_QUEST_XP} de experiência e +${MOCA_QUEST_GOLD} de ouro. O portal para a Vila do Amanhecer está liberado!`);
          sayCompanion("A gente limpou os arredores do vilarejo, cara! Portal liberado, bora pra praça!");
        }, `Entregar a quest: Mate ${MOCA_SLIME_GOAL} slimes`);
      } else {
        /* segunda quest da Lume: catar 20 flores, 10 azuis e 10 amarelas,
           andando por cima delas no campo. Despedida! encerra
           sem aceitar, e o ? continua pulando nela. */
        const flowerStage = p.mocaFlowerQuest ?? 0;
        const blue = Math.min(p.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL);
        const yellow = Math.min(p.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL);
        if (flowerStage === 0) {
          openDialogue(npc, [
            `Oi de novo, ${h.name}! O Vilarejo da Paz está tranquilo graças a você.`,
            "Posso te pedir outra coisa? Quero enfeitar as casas com flores do campo: 20 flores no total, 10 azuis e 10 amarelas.",
            "Elas nascem espalhadas pela grama aqui do vilarejo, a maioria lá fora do cercado e algumas aqui dentro. É só andar por cima da flor que você cata ela, e depois ela volta a nascer no campo.",
            `Quando juntar as ${MOCA_FLOWER_GOAL} azuis e as ${MOCA_FLOWER_GOAL} amarelas, volta aqui que eu te dou ${MOCA_FLOWER_XP} de experiência e ${MOCA_FLOWER_GOLD} de ouro!`,
          ], () => {
            setProgress((q) => ({ ...q, mocaFlowerQuest: 1, mocaBlueFlowers: 0, mocaYellowFlowers: 0 }));
            showToast(`Nova quest: cate ${MOCA_FLOWER_GOAL} flores azuis e ${MOCA_FLOWER_GOAL} amarelas no campo do Vilarejo da Paz (azuis 0/${MOCA_FLOWER_GOAL}, amarelas 0/${MOCA_FLOWER_GOAL}). Anda por cima da flor para catar!`);
            sayCompanion("Quest nova, cara! Bora catar flor azul e amarela pelo campo!");
          }, `Sim — aceitar a quest: cate ${MOCA_FLOWER_GOAL} flores azuis e ${MOCA_FLOWER_GOAL} amarelas`);
        } else if (flowerStage === 1 && (blue < MOCA_FLOWER_GOAL || yellow < MOCA_FLOWER_GOAL)) {
          openDialogue(npc, [
            `Você já catou ${blue} de ${MOCA_FLOWER_GOAL} flores azuis e ${yellow} de ${MOCA_FLOWER_GOAL} amarelas.`,
            "As flores estão espalhadas pela grama do vilarejo, a maioria lá fora do cercado. Anda por cima delas para catar — as que faltam ficam com um anelzinho dourado no chão.",
          ]);
        } else if (flowerStage === 1) {
          openDialogue(npc, [
            `Você juntou as ${MOCA_FLOWER_GOAL} azuis e as ${MOCA_FLOWER_GOAL} amarelas?! Que lindas, ${h.name}! As casas vão ficar enfeitadas.`,
            `Toma: ${MOCA_FLOWER_XP} de experiência e ${MOCA_FLOWER_GOLD} de ouro, como eu prometi. Obrigada de novo!`,
          ], () => {
            setProgress((q) => ({ ...q, mocaFlowerQuest: 2, mocaBlueFlowers: MOCA_FLOWER_GOAL, mocaYellowFlowers: MOCA_FLOWER_GOAL }));
            gainRewards(MOCA_FLOWER_XP, MOCA_FLOWER_GOLD);
            showToast(`Quest concluída: cate ${MOCA_FLOWER_GOAL} flores azuis e ${MOCA_FLOWER_GOAL} amarelas! Recompensa: +${MOCA_FLOWER_XP} de experiência e +${MOCA_FLOWER_GOLD} de ouro.`);
            sayCompanion("Entregamos as flores, cara! O vilarejo ficou bonito demais!");
          }, `Entregar a quest: ${MOCA_FLOWER_GOAL} flores azuis e ${MOCA_FLOWER_GOAL} amarelas`);
        } else {
          openDialogue(npc, [
            "As flores que você catou enfeitaram as casas do Vilarejo da Paz. Ficou lindo, obrigada!",
            "Se sair pelas passagens de novo, cuidado com os slimes que voltarem a aparecer lá fora.",
          ]);
        }
      }
    } else if (npc.id === "pai") {
      /* quest do Pai na Floresta: pegar 20 peles dos lobos da
         floresta (cada lobo dropa 1 pele de verdade na bag) e
         entregar aqui. Despedida! encerra sem aceitar nem
         entregar, e o ?/! continua pulando nele. */
      const stage = p.paiQuest ?? 0;
      const pelts = p.paiPelts ?? 0;
      const shown = Math.min(pelts, PAI_PELT_GOAL);
      if (stage === 0) {
        openDialogue(npc, [
          `E aí, ${h.name}! Eu sou o Pai. Moro aqui na Floresta, do lado do Vilarejo da Paz.`,
          "Os lobos tomaram conta da floresta e estão espantando todo mundo que passa por aqui.",
          `Você me ajuda? Preciso de ${PAI_PELT_GOAL} peles de lobo. Cada lobo que você derrotar aqui na floresta deixa cair uma pele — é só chegar perto que a luta começa sozinha no mapa.`,
          pelts > 0
            ? `Olha só, você já tem ${shown} ${shown === 1 ? "pele" : "peles"} na bag — elas já contam! Quando juntar as ${PAI_PELT_GOAL}, volta aqui que eu te dou ${PAI_QUEST_XP} de experiência e ${PAI_QUEST_GOLD} de ouro!`
            : `Quando juntar as ${PAI_PELT_GOAL} peles, volta aqui que eu te dou ${PAI_QUEST_XP} de experiência e ${PAI_QUEST_GOLD} de ouro!`,
        ], () => {
          setProgress((q) => ({ ...q, paiQuest: 1 }));
          showToast(`Nova quest: pegue ${PAI_PELT_GOAL} peles de lobo na Floresta (${shown}/${PAI_PELT_GOAL}). Cada lobo dropa uma pele!`);
          sayCompanion("Quest nova, cara! Bora atrás dos lobos da floresta!");
        }, `Sim — aceitar a quest: pegue ${PAI_PELT_GOAL} peles de lobo`);
      } else if (stage === 1 && pelts < PAI_PELT_GOAL) {
        openDialogue(npc, [
          `Você já juntou ${shown} de ${PAI_PELT_GOAL} peles de lobo. Faltam ${PAI_PELT_GOAL - shown}!`,
          "Os lobos ficam espalhados pela floresta, entre as árvores. Chega perto que a luta começa sozinha, e cada um dropa uma pele.",
        ]);
      } else if (stage === 1) {
        openDialogue(npc, [
          `Você juntou as ${PAI_PELT_GOAL} peles de lobo?! Boa, ${h.name}! A floresta vai ficar bem mais tranquila agora.`,
          `Toma: ${PAI_QUEST_XP} de experiência e ${PAI_QUEST_GOLD} de ouro, como eu prometi. Obrigado pela ajuda!`,
        ], () => {
          setProgress((q) => ({ ...q, paiQuest: 2, paiPelts: Math.max(0, (q.paiPelts ?? 0) - PAI_PELT_GOAL) }));
          gainRewards(PAI_QUEST_XP, PAI_QUEST_GOLD);
          showToast(`Quest concluída: pegue ${PAI_PELT_GOAL} peles de lobo! As ${PAI_PELT_GOAL} peles saíram da sua bag. Recompensa: +${PAI_QUEST_XP} de experiência e +${PAI_QUEST_GOLD} de ouro.`);
          sayCompanion("Entregamos as peles, cara! O Pai ficou feliz demais!");
        }, `Entregar a quest: ${PAI_PELT_GOAL} peles de lobo`);
      } else {
        openDialogue(npc, [
          "A floresta está bem mais tranquila depois da sua ajuda. Obrigado de novo!",
          "Se voltar para o Vilarejo da Paz, é só andar até a borda direita do mapa, sem portal nenhum.",
        ]);
      }
    } else if (npc.id === "ravi") {
      const stage = p.raviQuest ?? 0;
      const done = (p.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (p.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (p.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL;
      if (stage === 0) {
        openDialogue(npc, [
          `E aí, ${h.name}! Sou o Ravi, explorador. Montei acampamento aqui na entrada da trilha.`,
          "A trilha tá tomada: slimes ao norte, lobos nos campos do sul e goblins guardando um baú no fim dela, a oeste.",
          `Limpa a trilha pra mim? ${RAVI_SLIME_GOAL} slimes, ${RAVI_WOLF_GOAL} lobos e ${RAVI_GOBLIN_GOAL} goblins. Chegar perto já começa a luta, e os slimes dropam clava, anel e poções!`,
          `Quando terminar, volta aqui: ${RAVI_QUEST_XP} de experiência, ${RAVI_QUEST_GOLD} de ouro e meu Colar do Explorador. E o baú a oeste é seu, abre ele!`,
        ], () => {
          setProgress((q) => ({ ...q, raviQuest: 1, raviSlimes: 0, raviWolves: 0, raviGoblins: 0 }));
          showToast(`Nova quest: Trilha do Explorador — slimes 0/${RAVI_SLIME_GOAL} · lobos 0/${RAVI_WOLF_GOAL} · goblins 0/${RAVI_GOBLIN_GOAL}. Segue as placas!`);
          sayCompanion("Quest nova, cara! Bora limpar essa trilha e abrir o baú!");
        }, "Sim — aceitar a quest: Trilha do Explorador");
      } else if (stage === 1 && !done) {
        openDialogue(npc, [
          `Progresso da trilha: slimes ${Math.min(p.raviSlimes ?? 0, RAVI_SLIME_GOAL)}/${RAVI_SLIME_GOAL}, lobos ${Math.min(p.raviWolves ?? 0, RAVI_WOLF_GOAL)}/${RAVI_WOLF_GOAL}, goblins ${Math.min(p.raviGoblins ?? 0, RAVI_GOBLIN_GOAL)}/${RAVI_GOBLIN_GOAL}.`,
          "Slimes ao norte, lobos ao sul, goblins e o baú no fim da trilha a oeste. As placas marcam cada trecho!",
        ]);
      } else if (stage === 1) {
        openDialogue(npc, [
          `Você limpou a trilha inteira, ${h.name}! Explorador de verdade!`,
          `Toma: ${RAVI_QUEST_XP} de experiência, ${RAVI_QUEST_GOLD} de ouro e o Colar do Explorador. Depois atravessa a borda esquerda e conhece a Aldeia do Rio — a Mira lá precisa de ajuda!`,
        ], () => {
          const reward = trailEquipReward("colar-explorador", 140);
          if (!reward.place) { bagsFullToast(); return; }
          setProgress((q) => ({ ...q, raviQuest: 2 }));
          gainRewards(RAVI_QUEST_XP, RAVI_QUEST_GOLD + (reward.owned ? 140 : 0));
          showToast(`Quest concluída: Trilha do Explorador! +${RAVI_QUEST_XP} de experiência, +${RAVI_QUEST_GOLD} de ouro${reward.owned ? " e +140 (você já tinha o colar)" : ` e o Colar do Explorador na ${reward.place === "mao" ? "bag de mão" : "mochila"}`}. Próxima parada: Aldeia do Rio, pela borda esquerda!`);
          sayCompanion("Trilha limpa, cara! Bora pra Aldeia do Rio conhecer a Mira!");
        }, "Entregar a quest: Trilha do Explorador");
      } else {
        openDialogue(npc, [
          "A trilha ficou segura graças a você. Meu acampamento é sua casa aqui no Oeste!",
          "A Aldeia do Rio fica pela borda esquerda e os Campos Dourados subindo pela ramificação norte. Boa exploração!",
        ]);
      }
    } else if (npc.id === "mira") {
      const stage = p.miraQuest ?? 0;
      const done = (p.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (p.miraSlimes ?? 0) >= MIRA_SLIME_GOAL;
      if (stage === 0) {
        openDialogue(npc, [
          `Oi, ${h.name}! Sou a Mira, guardo a Aldeia do Rio. O Ravi me contou de você!`,
          "Goblins e slimes estão rondando os arredores e assustando todo mundo. O baú da aldeia, a nordeste, tá guardado por goblins.",
          `Defende a aldeia pra mim? ${MIRA_GOBLIN_GOAL} goblins e ${MIRA_SLIME_GOAL} slimes aqui nos arredores (nos Campos Dourados também conta).`,
          `Recompensa: ${MIRA_QUEST_XP} de experiência, ${MIRA_QUEST_GOLD} de ouro e o Elmo do Explorador!`,
        ], () => {
          setProgress((q) => ({ ...q, miraQuest: 1, miraGoblins: 0, miraSlimes: 0 }));
          showToast(`Nova quest: Defenda a Aldeia do Rio — goblins 0/${MIRA_GOBLIN_GOAL} · slimes 0/${MIRA_SLIME_GOAL}.`);
          sayCompanion("Quest nova, cara! Bora defender a aldeia da Mira!");
        }, "Sim — aceitar a quest: Defenda a Aldeia do Rio");
      } else if (stage === 1 && !done) {
        openDialogue(npc, [
          `Progresso: goblins ${Math.min(p.miraGoblins ?? 0, MIRA_GOBLIN_GOAL)}/${MIRA_GOBLIN_GOAL}, slimes ${Math.min(p.miraSlimes ?? 0, MIRA_SLIME_GOAL)}/${MIRA_SLIME_GOAL}.`,
          "Eles ficam nos arredores, longe da praça. E não esquece do baú a nordeste!",
        ]);
      } else if (stage === 1) {
        openDialogue(npc, [
          `A aldeia está segura de novo, ${h.name}! Todo mundo aqui te deve essa.`,
          `Toma: ${MIRA_QUEST_XP} de experiência, ${MIRA_QUEST_GOLD} de ouro e o Elmo do Explorador. Agora sobe aos Campos Dourados e fala com o Sábio Lino — ele guarda o segredo do tesouro de lá!`,
        ], () => {
          const reward = trailEquipReward("elmo-explorador", 160);
          if (!reward.place) { bagsFullToast(); return; }
          setProgress((q) => ({ ...q, miraQuest: 2 }));
          gainRewards(MIRA_QUEST_XP, MIRA_QUEST_GOLD + (reward.owned ? 160 : 0));
          showToast(`Quest concluída: Defenda a Aldeia do Rio! +${MIRA_QUEST_XP} de experiência, +${MIRA_QUEST_GOLD} de ouro${reward.owned ? " e +160 (você já tinha o elmo)" : ` e o Elmo do Explorador na ${reward.place === "mao" ? "bag de mão" : "mochila"}`}. Próxima parada: Campos Dourados, pela borda de cima!`);
          sayCompanion("Aldeia salva, cara! Bora pros Campos Dourados falar com o Lino!");
        }, "Entregar a quest: Defenda a Aldeia do Rio");
      } else {
        openDialogue(npc, [
          "A Aldeia do Rio dorme tranquila graças a você. Obrigada de novo!",
          "Os Campos Dourados ficam pela borda de cima. O Lino te espera no acampamento dele!",
        ]);
      }
    } else if (npc.id === "lino") {
      const stage = p.linoQuest ?? 0;
      const done = (p.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL && !!p.camposChest;
      if (stage === 0) {
        openDialogue(npc, [
          `Ah, ${h.name}! O Ravi e a Mira falaram de você. Sou o Sábio Lino, guardo os Campos Dourados.`,
          "Esqueletos despertaram no trigo e guardam o baú de tesouro ao norte, no fim do caminho.",
          `Derrote ${LINO_SKELETON_GOAL} esqueletos e abra o baú dos Campos. Eles batem forte: leve poções e vista seu melhor equipamento!`,
          `Recompensa: ${LINO_QUEST_XP} de experiência, ${LINO_QUEST_GOLD} de ouro e a Armadura do Explorador.`,
        ], () => {
          setProgress((q) => ({ ...q, linoQuest: 1, linoSkeletons: 0 }));
          showToast(`Nova quest: O Tesouro dos Campos — esqueletos 0/${LINO_SKELETON_GOAL} e abrir o baú ao norte.`);
          sayCompanion("Quest final da trilha, cara! Bora enfrentar os esqueletos!");
        }, "Sim — aceitar a quest: O Tesouro dos Campos");
      } else if (stage === 1 && !done) {
        openDialogue(npc, [
          `Progresso: esqueletos ${Math.min(p.linoSkeletons ?? 0, LINO_SKELETON_GOAL)}/${LINO_SKELETON_GOAL}, baú ${p.camposChest ? "aberto ✓" : "ainda fechado, ao norte"}.`,
          "O baú fica no fim do caminho de terra, guardado pelos esqueletos. Cuidado, herói!",
        ]);
      } else if (stage === 1) {
        openDialogue(npc, [
          `Os Campos Dourados estão em paz e o tesouro é seu, ${h.name}! Você completou a trilha inteira!`,
          `Toma: ${LINO_QUEST_XP} de experiência, ${LINO_QUEST_GOLD} de ouro e a Armadura do Explorador. O Vale inteiro vai ouvir falar de você!`,
        ], () => {
          const reward = trailEquipReward("armadura-explorador", 220);
          if (!reward.place) { bagsFullToast(); return; }
          setProgress((q) => ({ ...q, linoQuest: 2 }));
          gainRewards(LINO_QUEST_XP, LINO_QUEST_GOLD + (reward.owned ? 220 : 0));
          showToast(`Quest concluída: O Tesouro dos Campos! +${LINO_QUEST_XP} de experiência, +${LINO_QUEST_GOLD} de ouro${reward.owned ? " e +220 (você já tinha a armadura)" : ` e a Armadura do Explorador na ${reward.place === "mao" ? "bag de mão" : "mochila"}`}. Trilha completa!`);
          sayCompanion("A gente completou a trilha inteira, cara! Oeste, aldeia e campos!");
        }, "Entregar a quest: O Tesouro dos Campos");
      } else {
        openDialogue(npc, [
          "Os Campos Dourados balançam em paz graças a você, herói da trilha.",
          "Volte quando quiser: meu acampamento sempre tem fogueira acesa pra você.",
        ]);
      }
    } else if (npc.id === "tobe") {
      if (!p.tobeGift) {
        openDialogue(npc, [
          `E aí, ${h.name}! Sou o Tobé, ferreiro da aldeia.`,
          "Quem defende a Aldeia do Rio merece ajuda: toma 2 poções de vida da minha forja, por conta da casa!",
        ], () => {
          const place = potionRewardPlace();
          if (!place) { bagsFullToast(); return; }
          setProgress((q) => ({ ...q, tobeGift: true }));
          setHero((cur) => (cur ? { ...cur, potions: cur.potions + 2, potionBag: place } : cur));
          showToast(`Tobé te deu 2 poções de vida! Foram para a ${place === "mao" ? "bag de mão" : "mochila"}.`);
        }, "Aceitar as 2 poções do Tobé");
      } else {
        openDialogue(npc, [
          "Minha forja tá sempre quente pra você, herói.",
          "A Mira fica na praça, perto do poço. E cuidado com os goblins do baú a nordeste!",
        ]);
      }
    } else if (npc.id === "nia") {
      openDialogue(npc, [
        "Oi, oi! Você é o herói da trilha? Que legal!",
        "Eu cuido das galinhas da praça. Elas ciscam o dia todo sem pressa nenhuma!",
        "O baú da aldeia fica a nordeste, mas os goblins de lá são bravos. Chama o Cauã jr pra ajudar!",
      ]);
    } else if (npc.id === "anciao") {
      if (p.quest === 0) {
        openDialogue(npc, [
          `Ah, ${h.name}! O Vale do Amanhecer precisava de um herói. Monstros apareceram na Floresta Verde.`,
          "Primeiro, colete 3 ervas douradas na floresta — atravesse a ponte a leste da vila. Elas brilham entre as árvores.",
          "Cuidado: chegar perto de um monstro já começa a luta no próprio mapa — você ataca sozinho e ele revida. Leve poções da loja da Lina!",
        ], () => { setProgress((q) => ({ ...q, quest: 1, welcome: 1 })); showToast("Nova missão: colete 3 ervas douradas na Floresta Verde."); sayCompanion("Missão nova! Bora pra floresta, cara!"); }, "Sim — aceitar a missão: colete 3 ervas douradas");
      } else if (p.quest === 1) {
        openDialogue(npc, [
          `As ervas douradas ficam na Floresta Verde, depois da ponte. Você tem ${Math.min(p.herbsQuest, 3)} de 3.`,
          "Elas brilham entre as árvores. Quando juntar as 3, volta aqui que eu recebo.",
        ]);
      } else if (p.quest === 2) {
        openDialogue(npc, [
          "Ervas douradas perfeitas! Com elas preparo remédios para a vila inteira.",
          "Agora o problema maior: os monstros da floresta estão atacando viajantes. Derrote 3 deles.",
          "Tome 30 de ouro pelo seu trabalho. Boa sorte, herói!",
        ], () => {
          setProgress((q) => ({ ...q, quest: 3, herbs: Math.max(0, q.herbs - 3) }));
          setHero((cur) => (cur ? { ...cur, gold: cur.gold + 30 } : cur));
          showToast(`Você entregou as 3 ervas — elas saíram da ${stackBagOf(h, "erva") === "mao" ? "bag de mão" : "mochila"}. Nova missão: derrote 3 monstros na Floresta Verde. +30 de ouro`);
          sayCompanion("Agora é com a gente: bora enfrentar os monstros!");
        }, "Entregar as 3 ervas e aceitar a próxima missão");
      } else if (p.quest === 3) {
        openDialogue(npc, [
          `Os viajantes contam com você. Monstros derrotados: ${Math.min(p.questKills, 3)} de 3.`,
          "Chega perto de um monstro na floresta que a luta começa sozinha no mapa. Cuidado!",
        ]);
      } else if (p.quest === 4) {
        openDialogue(npc, [
          "Você limpou a floresta! A vila respira aliviada.",
          "Mas sinto uma energia estranha vindo da Caverna do Cristal, ao norte da floresta. Traga-me 3 cristais de lá.",
          "Leve estas 2 poções e 40 de ouro. E suba de nível antes de encarar o fundo da caverna...",
        ], () => {
          const place = potionRewardPlace();
          if (!place) {
            showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot e fala com o Ancião de novo — sua recompensa fica guardada com ele.`);
            return;
          }
          setProgress((q) => ({ ...q, quest: 5 }));
          setHero((cur) => (cur ? { ...cur, gold: cur.gold + 40, potions: cur.potions + 2, potionBag: place } : cur));
          showToast(`Recompensa recebida: +2 poções na ${place === "mao" ? "bag de mão" : "mochila"} e +40 de ouro. Nova missão: colete 3 cristais na Caverna do Cristal.`);
          sayCompanion("Caverna do Cristal... tô contigo, rapaz!");
        }, "Entregar a missão e aceitar a próxima: cristais da caverna");
      } else if (p.quest === 5) {
        openDialogue(npc, [
          `Os cristais roxos brilham dentro da caverna, ao norte da Floresta Verde. Você tem ${Math.min(p.crystalsQuest, 3)} de 3.`,
          "Leva poções da Lina: lá dentro morcego e esqueleto não perdoam.",
        ]);
      } else if (p.quest === 6) {
        if (p.bossDefeated) {
          openDialogue(npc, ["O Golem caiu?! Incrível, herói!", "Conte-me tudo... e traga os cristais, que preparo sua recompensa."], () => setProgress((q) => ({ ...q, quest: 7 })), "Entregar a notícia: o Golem de Cristal caiu");
        } else {
          openDialogue(npc, [
            "Os cristais vibram... O Golem de Cristal despertou no fundo da caverna!",
            "Derrote-o e o Vale estará seguro. Descanse e compre poções antes da luta!",
          ]);
        }
      } else if (p.quest === 7) {
        openDialogue(npc, [
          "O Golem de Cristal foi derrotado! O Vale do Amanhecer está em paz graças a você.",
          `Aceite 150 de ouro e 3 poções, ${h.name}. Você é o herói do Amanhecer!`,
          "Continue explorando, subindo de nível e protegendo nosso vale.",
        ], () => {
          const place = potionRewardPlace(true);
          if (!place) {
            showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot e fala com o Ancião de novo — seus cristais e sua recompensa ficam guardados.`);
            return;
          }
          setProgress((q) => ({ ...q, quest: 8, crystals: Math.max(0, q.crystals - 3) }));
          setHero((cur) => (cur ? { ...cur, gold: cur.gold + 150, potions: cur.potions + 3, potionBag: place, hp: effectiveMaxHpOf(cur), mp: cur.maxMp } : cur));
          showToast(`Você entregou os 3 cristais — eles saíram da ${stackBagOf(h, "cristal") === "mao" ? "bag de mão" : "mochila"}. Missão final cumprida! +150 de ouro e +3 poções na ${place === "mao" ? "bag de mão" : "mochila"}.`);
          sayCompanion("A gente salvou o Vale, cara!");
        }, "Entregar os cristais e concluir a missão");
      } else {
        openDialogue(npc, [
          "O Vale dorme tranquilo graças a você, herói. Aproveite a praça!",
          "Se aparecer missão nova por aqui, você vai ver o sinal pulando na minha cabeça.",
        ]);
      }
    } else if (npc.id === "lina") {
      setShopOpen(true);
    } else if (npc.id === "tom") {
      openDialogue(npc, [
        "Oi! Sou o Tom. Essa casa de telhado azul com a placa de caneca aqui atrás de mim é a minha taverna!",
        "Pode entrar: é só andar em direção à porta que você entra sozinho, sem apertar nada!",
        "Lá dentro ainda tá vazio, tô preparando o salão devagarinho.",
        "Enquanto isso, a Lina vende armas e armaduras na loja dela, aqui na praça.",
      ]);
    } else {
      openDialogue(npc, [
        "Oi, oi! Você é o herói novo? Que legal!",
        "Eu vi um slime verde pulando na floresta. Ele é fofinho, mas morde!",
        "O Ancião Teobaldo fica bem no meio da praça, perto do portal.",
      ]);
    }
  };

  const collectNode = (id: string, kind: "erva" | "cristal") => {
    /* coleta nova entra na bag de mão, ou na mochila se a mão
       estiver cheia; já tendo a pilha, ela junta onde a pilha
       mora (um lugar só). As duas cheias: não coleta e o item
       de missão continua no mapa para pegar depois. */
    const carriedNow = kind === "erva" ? progressRef.current.herbs : progressRef.current.crystals;
    const place = carriedNow > 0
      ? stackBagOf(heroRef.current, kind)
      : placeForNewItem(heroRef.current, progressRef.current);
    if (!place) {
      showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot e volta aqui — o item fica no mapa te esperando.`);
      return;
    }
    playSound(880, 0.1); buzz(25);
    collectedRef.current.set(id, performance.now());
    if (carriedNow === 0) {
      setHero((cur) => (cur
        ? { ...cur, ...(kind === "erva" ? { herbBag: place } : { crystalBag: place }) }
        : cur));
    }
    setProgress((p) => {
      const np = { ...p };
      if (kind === "erva") {
        np.herbs = p.herbs + 1;
        if (p.quest === 1) {
          np.herbsQuest = p.herbsQuest + 1;
          if (np.herbsQuest >= 3) { np.quest = 2; window.setTimeout(() => showToast("Você juntou 3 ervas! Entregue ao Ancião Teobaldo."), 100); }
        }
      } else {
        np.crystals = p.crystals + 1;
        if (p.quest === 5) {
          np.crystalsQuest = p.crystalsQuest + 1;
          if (np.crystalsQuest >= 3) {
            np.quest = np.bossDefeated ? 7 : 6;
            window.setTimeout(() => showToast(np.bossDefeated ? "Cristais coletados! Volte ao Ancião." : "Cristais coletados! Algo enorme se mexe no fundo da caverna..."), 100);
          }
        }
      }
      return np;
    });
    const carried = (kind === "erva" ? progressRef.current.herbs : progressRef.current.crystals) + 1;
    showToast(kind === "erva"
      ? `+ Erva dourada (${carried})`
      : `+ Cristal roxo (${carried})`);
  };

  /* pedir para o Cauã jr esperar aqui ou voltar a seguir */
  const toggleCompanionWaiting = () => {
    if (!companionActiveRef.current) return;
    if (companionWaitingRef.current) {
      setCompanionWaiting(false);
      companionWaitingRef.current = false;
      // volta para perto do herói, mesmo se estava esperando em outra área
      const compSpawn = nearestFreePoint(posRef.current.x - 72, posRef.current.y + 28, areaRef.current);
      companionRef.current.x = compSpawn.x;
      companionRef.current.y = compSpawn.y;
      sayCompanion("Beleza, tô seguindo você de novo!");
      showToast(`${COMPANION_NAME} voltou a seguir você.`);
    } else {
      setCompanionWaiting(true);
      setCompanionWaitingArea(areaRef.current);
      companionWaitingRef.current = true;
      companionWaitingAreaRef.current = areaRef.current;
      companionRef.current.moving = false;
      sayCompanion("Pode deixar, espero aqui, cara.");
      showToast(`${COMPANION_NAME} vai esperar aqui em ${AREAS[areaRef.current].name}. Fale com ele ou use o OPTION do menu para chamar de volta.`);
    }
    playSound(640);
  };

  /* chamar / dispensar o companheiro (OPTION do menu) */
  const toggleCompanionActive = () => {
    if (companionActiveRef.current) {
      setCompanionActive(false);
      companionActiveRef.current = false;
      showToast(`${COMPANION_NAME} foi descansar. Chame ele de volta no OPTION do menu quando quiser jogar junto.`);
    } else {
      setCompanionActive(true);
      setCompanionWaiting(false);
      companionActiveRef.current = true;
      companionWaitingRef.current = false;
      const compSpawn = nearestFreePoint(posRef.current.x - 72, posRef.current.y + 28, areaRef.current);
      companionRef.current.x = compSpawn.x;
      companionRef.current.y = compSpawn.y;
      const h = heroRef.current;
      if (h && companionHpRef.current <= 0) setCompanionHp(companionMaxHp(h.level));
      window.setTimeout(() => sayCompanion("Voltei, cara! Bora jogar junto?"), 250);
      showToast(`${COMPANION_NAME} entrou para a party e está seguindo você.`);
    }
    playSound(700);
  };

  const talkToCompanion = () => {
    const h = heroRef.current; if (!h) return;
    dialogueEffectRef.current = null;
    const waiting = companionWaitingRef.current;
    setDialogue({
      name: COMPANION_NAME,
      role: `Parceiro de party · Nv.${h.level} · HP ${companionHpRef.current}/${companionMaxHp(h.level)}`,
      companion: true,
      idx: 0,
      lines: waiting
        ? [
            "Tô esperando aqui do jeitinho que você pediu, cara.",
            "Quer que eu volte a seguir você? É só apertar o botão aí embaixo.",
          ]
        : [
            `E aí, cara! Tô jogando junto com você, nível ${h.level} igualzinho.`,
            `Nossa missão agora: ${objective(progressRef.current)}`,
            "Na batalha eu lanço faísca do cajado todo turno. E se quiser, posso esperar aqui enquanto você explora.",
          ],
    });
  };

  /* ---------- chat global com o Cauã jr ---------- */
  const loadChangeRequests = async () => {
    setRequestsLoading(true);
    try {
      const { requests } = await api.listChangeRequests({});
      setChangeRequests(requests);
      setRequestsError("");
    } catch {
      setRequestsError("Não consegui carregar os pedidos agora. Fecha e abre o chat pra tentar de novo.");
    } finally {
      setRequestsLoading(false);
    }
  };
  const loadChangeRequestsRef = useRef(loadChangeRequests);
  loadChangeRequestsRef.current = loadChangeRequests;
  useEffect(() => {
    if (screen === "game") void loadChangeRequestsRef.current();
  }, [screen]);

  const deleteChangeRequest = async (id: number) => {
    try {
      const { ok } = await api.deleteChangeRequest({ id });
      if (ok) {
        setChangeRequests((prev) => prev.filter((r) => r.id !== id));
        showToast("Pedido apagado, cara.");
      } else {
        showToast("Esse pedido já foi feito, não dá pra apagar.");
        void loadChangeRequests();
      }
    } catch {
      showToast("Não consegui apagar o pedido agora. Tenta de novo.");
    }
  };

  const openChat = () => {
    playSound(720); setChatTab("conversa"); setChatOpen(true); setChatUnread(0);
    void loadChangeRequests();
  };
  const openPedidos = () => {
    playSound(720); setPedidoStatus(null); setPedidosOpen(true);
  };
  const saveLocalPedido = async (text: string) => {
    const h = heroRef.current;
    if (!h) return null;
    const { request } = await api.createChangeRequest({
      text,
      areaId: areaRef.current,
      areaName: AREAS[areaRef.current].name,
      posX: Math.round(posRef.current.x),
      posY: Math.round(posRef.current.y),
      questStage: progressRef.current.quest,
      objective: [objective(progressRef.current), paiObjective(progressRef.current)].filter(Boolean).join(" · "),
      heroName: h.name,
      heroLevel: h.level,
    });
    setChangeRequests((prev) => [request, ...prev.filter((r) => r.id !== request.id)]);
    return request;
  };
  const submitPedido = async () => {
    const h = heroRef.current;
    const text = pedidoInput.trim().slice(0, PEDIDO_MAX_LEN);
    if (!h || pedidoSending) return;
    if (text.length < 3) {
      setPedidoStatus({ kind: "erro", text: "Escreve um pedido um pouquinho maior, com pelo menos 3 letras." });
      return;
    }
    setPedidoSending(true);
    setPedidoStatus(null);
    const result = await sendPedido({
      text, name: h.name, level: h.level, vocation: h.vocation, area: areaRef.current,
    });
    setPedidoSending(false);
    if (result.ok) {
      void saveLocalPedido(text).catch(() => null);
      setPedidoInput("");
      setPedidoStatus({ kind: "ok", text: "Pedido enviado! O Cauã vai receber seu pedido com o lugar onde você tá. Uma cópia ficou na aba Pedidos do chat." });
      showToast("Pedido enviado! Obrigado, aventureiro.");
      playSound(880, 0.12);
      return;
    }
    setPedidoStatus({
      kind: "erro",
      text: result.reason === "spam"
        ? "Calma, aventureiro: espera um minutinho antes de mandar outro pedido."
        : result.reason === "daily-limit"
          ? "Você já mandou muitos pedidos hoje. Tenta de novo amanhã."
          : result.reason === "invalid"
            ? "Esse pedido não foi aceito. Escreve de outro jeito e tenta de novo."
            : "Sem conexão agora: o pedido não foi enviado. Tenta de novo daqui a pouco.",
    });
    playSound(330, 0.14);
  };
  const sendChat = async () => {
    const h = heroRef.current;
    const text = chatInput.trim().slice(0, CHAT_MAX_LEN);
    if (!h || !text) return;
    setChatInput("");
    const msgId = newMsgId();
    const msg: ChatMessage = {
      id: msgId, author: "hero", name: h.name, text, at: Date.now(),
    };
    /* conversa normal vai pros outros jogadores online; pedido de
       alteração fica só na fila de Pedidos, como antes */
    const slotNow = activeSlotRef.current;
    if (!isChangeRequest(text) && slotNow >= 0) {
      seenRemoteMsgRef.current.add(msgId);
      void sendRemoteChat({
        slot: slotNow, name: h.name, level: h.level,
        area: areaRef.current, text, msgId,
      });
    }
    setChatMessages((prev) => [...prev, msg].slice(-CHAT_KEEP));
    // balãozinho acima do herói, seguindo ele se andar
    heroSpeechRef.current = { text, until: performance.now() + Math.min(7000, 3800 + text.length * 45) };
    playSound(820, 0.07);

    // Pedido de alteração: salva na fila com o contexto de onde ele está.
    // O Cauã jr NÃO altera o jogo ao vivo — ele anota e altera depois,
    // quando Cauã chamar no Muse.
    let reply: string;
    const pedido = pedidoText(text);
    if (pedido !== null) {
      if (pedido.length < 3) {
        reply = "Escreve o pedido um pouquinho maior depois de pedido:, cara.";
      } else {
        const result = await sendPedido({
          text: pedido, name: h.name, level: h.level, vocation: h.vocation, area: areaRef.current,
        });
        if (result.ok) {
          void saveLocalPedido(pedido).catch(() => null);
          reply = REQUEST_SENT_REPLY;
        } else {
          reply = result.reason === "spam"
            ? "Calma, cara: espera um minutinho antes de mandar outro pedido."
            : result.reason === "daily-limit"
              ? "Você já mandou muitos pedidos hoje, cara. Tenta amanhã."
              : "Opa, cara, não consegui enviar esse pedido agora. Tenta pelo Menu > Suporte daqui a pouquinho?";
        }
      }
    } else if (isChangeRequest(text)) {
      try {
        await saveLocalPedido(text);
        reply = REQUEST_SAVED_REPLY;
      } catch {
        reply = "Opa, cara, não consegui salvar esse pedido agora. Manda de novo daqui a pouquinho?";
      }
    } else {
      reply = companionReply(text, {
        areaName: AREAS[areaRef.current].name,
        objective: [objective(progressRef.current), paiObjective(progressRef.current)].filter(Boolean).join(" · "),
        active: companionActiveRef.current,
        waiting: companionWaitingRef.current,
      });
    }
    /* com outro jogador online, o Cauã jr não responde por cima da
       conversa: ele só entra se estiverem só vocês dois ou se
       chamarem ele pelo nome */
    const mentionsCompanion = /caua\s*jr/i.test(text);
    if (!isChangeRequest(text) && othersOnlineRef.current > 0 && !mentionsCompanion) return;
    window.setTimeout(() => {
      const answer: ChatMessage = {
        id: `${Date.now()}-companion`, author: "companion", name: COMPANION_NAME, text: reply, at: Date.now(),
      };
      setChatMessages((prev) => [...prev, answer].slice(-CHAT_KEEP));
      sayCompanion(reply, Math.min(7000, 3600 + reply.length * 45));
      if (!chatOpenRef.current) setChatUnread((n) => n + 1);
      playSound(660, 0.07);
    }, rand(900, 1600));
  };
  useEffect(() => {
    if (!chatOpen || chatTab !== "conversa") return;
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatOpen, chatMessages, chatTab]);

  /* checkpoint do Cristal da Praça: tocar/clicar no cristal
     no meio da praça salva o ponto de renascimento deste
     personagem (fica no save dele, inclusive na conta) */
  const saveCheckpoint = () => {
    /* no começo, antes de entregar a primeira quest, o cristal
       não salva checkpoint: quem morre renasce no Vilarejo da
       Paz. Só depois de entregar e chegar à praça é que tocar
       no cristal salva o ponto de renascimento aqui. */
    if ((progressRef.current.mocaQuest ?? 0) < 2) {
      showToast("O Cristal da Praça ainda não salvou seu checkpoint. Entregue a primeira quest (Mate 20 slimes) para a Lume no Vilarejo da Paz; depois volte e toque no cristal para renascer aqui na praça.");
      playSound(330, 0.14);
      return;
    }
    const already = !!progressRef.current.checkpoint;
    if (!already) setProgress((q) => ({ ...q, checkpoint: true }));
    showToast(already
      ? "Checkpoint já salvo no Cristal da Praça! Se você cair, renasce aqui na praça, perto do cristal."
      : "Checkpoint salvo no Cristal da Praça! Se você cair, renasce aqui na praça, perto do cristal.");
    sayCompanion("Checkpoint salvo, cara! Se cair, a gente acorda aqui na praça!", 3600);
    playSound(880, 0.14);
    buzz(45);
  };
  const saveCheckpointRef = useRef(saveCheckpoint);
  saveCheckpointRef.current = saveCheckpoint;
  /* toque no cristal de longe: anda até perto dele e salva ao chegar */
  const pendingCheckpointRef = useRef(false);
  /* menu da pessoa > Conversar de longe: anda até o NPC e abre
     a conversa ao chegar perto (loop confere a distância) */
  const pendingTalkRef = useRef<{ npcId: string; area: AreaId; until: number } | null>(null);
  const talkToRef = useRef(talkTo);
  talkToRef.current = talkTo;

  const doInteract = () => {
    const it = interactRef.current;
    if (!it || pausedRef.current) return;
    if (it.kind === "companion") {
      talkToCompanion();
    } else if (it.kind === "npc") {
      const npc = NPCS.find((n) => n.id === it.id);
      if (npc) talkTo(npc);
    } else if (it.kind === "node") {
      const node = AREAS[areaRef.current].nodes.find((n) => n.id === it.id);
      if (node) collectNode(node.id, node.kind);
    } else if (it.kind === "chicken") {
      const chicken = chickensRef.current.find((c) => c.id === Number(it.id));
      if (chicken) {
        chicken.cluckUntil = performance.now() + 1700;
        chicken.dir = posRef.current.x >= chicken.x ? 1 : -1;
        chicken.moveDir = chicken.dir === 1 ? "right" : "left";
        if (chicken.state !== "flee") { chicken.state = "pause"; chicken.phase = 0; chicken.timer = 1.1; }
      }
    } else if (it.kind === "house") {
      const houseArea = areaRef.current;
      const house = (isTrailArea(houseArea)
        ? [...editedTrailHouses(houseArea), ...addedTrailHouses(houseArea)]
        : AREAS[houseArea].houses).find((h) => h.id === it.id);
      if (house?.kind === "loja") {
        setShopOpen(true);
      } else if (house?.kind === "taverna") {
        /* interior vai ser refeito do zero, devagar, com Cauã:
           por enquanto a porta só avisa que está sendo preparada */
        showToast("A taverna está sendo preparada...");
        playSound(392);
      } else if (house) {
        dialogueEffectRef.current = null;
        const lines =
          house.kind === "forja"
            ? ["Forja do Tom. Dá para ouvir o martelo batendo lá dentro.",
               "O Tom fica em frente à taverna dele, na casa de telhado azul com a placa de caneca. A Lina vende as armas e armaduras na loja dela."]
            : ["Uma casinha da vila, com as janelas acesas e cheiro de pão saindo da chaminé.",
               "As galinhas ciscam no quintal sem pressa nenhuma."];
        setDialogue({ name: house.name, role: AREAS[houseArea].name, lines, idx: 0 });
      }
    } else if (it.kind === "taverna-exit") {
      /* sair da taverna: volta para a frente dela, na praça */
      autoRef.current = null;
      posRef.current.x = TAVERN_EXIT_FRONT.x;
      posRef.current.y = TAVERN_EXIT_FRONT.y;
      posRef.current.dir = "down";
      if (companionActiveRef.current && !companionWaitingRef.current) {
        const compSpawn = nearestFreePoint(TAVERN_EXIT_FRONT.x - 72, TAVERN_EXIT_FRONT.y + 28, "vila");
        companionRef.current.x = compSpawn.x;
        companionRef.current.y = compSpawn.y;
        companionRef.current.moving = false;
        companionRef.current.stuckFor = 0;
      }
      setArea("vila");
      showToast("Vila do Amanhecer");
      playSound(520);
    } else if (it.kind === "chest") {
      openTrailChest(areaRef.current);
    } else if (it.kind === "sign") {
      const signArea = areaRef.current;
      const sign = isTrailArea(signArea)
        ? editedTrailSigns(signArea).find((sg) => sg.id === it.id)
          ?? (addedTrailObjects(signArea).some((o) => o.id === it.id && o.kind === "placa")
            ? { text: "Uma placa novinha, ainda sem nada escrito. Quem sabe um dia ela aponta para algum tesouro..." }
            : undefined)
        : AREAS[signArea].signs[Number(it.id)];
      if (sign) {
        dialogueEffectRef.current = null;
        setDialogue({ name: "Placa", role: AREAS[signArea].name, lines: [sign.text], idx: 0 });
      }
    } else if (it.kind === "portal-praca") {
      /* cristal do meio da praça é o checkpoint: interagir
         nele salva o ponto de renascimento deste personagem */
      saveCheckpoint();
    } else if (it.kind === "portal-praca-olhar") {
      dialogueEffectRef.current = null;
      setDialogue({
        name: "Cristal da Praça", role: "Praça da Vila do Amanhecer",
        lines: ["Um cristal azul flutua sobre a base circular de pedra, cercado de anéis de energia e geminhas brilhando.",
                "Toque nele para salvar seu checkpoint: se você cair, renasce aqui na praça, perto do cristal."],
        idx: 0,
      });
    } else if (it.kind === "gothic") {
      const spot = CAVE_INTERACTS.find((g) => g.id === it.id);
      if (spot) {
        dialogueEffectRef.current = null;
        setDialogue({ name: spot.name, role: "Salão Gótico · Caverna do Cristal", lines: spot.lines, idx: 0 });
      }
    }
  };
  const doInteractRef = useRef(doInteract);
  doInteractRef.current = doInteract;

  /* ---------- loja, bag de mão e mochila ---------- */
  const buyPotion = () => {
    const h = heroRef.current; if (!h) return;
    /* poção nova junta na pilha que já mora numa bag só; sem
       pilha, entra na bag de mão ou na mochila se a mão encher */
    const place = h.potions > 0
      ? stackBagOf(h, "pocao")
      : placeForNewItem(h, progressRef.current);
    if (!place) {
      showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot primeiro.`);
      return;
    }
    if (h.gold < 15) { showToast("Ouro insuficiente. Derrote monstros para ganhar ouro."); return; }
    setHero({ ...h, gold: h.gold - 15, potions: h.potions + 1, potionBag: place });
    showToast(`Você comprou uma poção de vida! Foi para a ${place === "mao" ? "bag de mão" : "mochila"} (agora você tem ${h.potions + 1} lá).`);
  };
  const rest = () => {
    const h = heroRef.current; if (!h) return;
    const compHurt = companionActiveRef.current && companionHpRef.current < companionMaxHp(h.level);
    if (h.hp >= effectiveMaxHpOf(h) && h.mp >= h.maxMp && !compHurt) { showToast("Vocês já estão totalmente descansados."); return; }
    if (h.gold < 10) { showToast("Ouro insuficiente para descansar (10 de ouro)."); return; }
    setHero({ ...h, gold: h.gold - 10, hp: effectiveMaxHpOf(h), mp: h.maxMp });
    if (companionActiveRef.current) setCompanionHp(companionMaxHp(h.level));
    showToast(companionActiveRef.current
      ? "Você e o Cauã jr descansaram e recuperaram vida e mana por completo."
      : "Você descansou e recuperou vida e mana por completo.");
  };
  const sell = (kind: "erva" | "cristal") => {
    const h = heroRef.current; const p = progressRef.current;
    if (!h) return;
    if (kind === "erva") {
      if (p.herbs <= 0) { showToast("Você não tem ervas para vender."); return; }
      // As 3 ervas da missão ficam reservadas até entregar ao Ancião;
      // só o excedente coletado pode ser vendido.
      if ((p.quest === 1 || p.quest === 2) && p.herbs <= 3) {
        showToast("Essas ervas são da missão do Ancião Teobaldo — entregue para ele. Só dá para vender ervas extras.");
        return;
      }
      setProgress({ ...p, herbs: p.herbs - 1 });
      setHero({ ...h, gold: h.gold + 6 });
      showToast(p.herbs - 1 > 0
        ? `Erva vendida por 6 de ouro. Restam ${p.herbs - 1} na ${stackBagOf(h, "erva") === "mao" ? "bag de mão" : "mochila"}.`
        : `Erva vendida por 6 de ouro. Não restou nenhuma na ${stackBagOf(h, "erva") === "mao" ? "bag de mão" : "mochila"}.`);
    } else {
      if (p.crystals <= 0) { showToast("Você não tem cristais para vender."); return; }
      if (p.quest >= 5 && p.quest <= 7 && p.crystals <= 3) {
        showToast("Esses cristais são da missão do Ancião Teobaldo — entregue para ele. Só dá para vender cristais extras.");
        return;
      }
      setProgress({ ...p, crystals: p.crystals - 1 });
      setHero({ ...h, gold: h.gold + 25 });
      showToast(p.crystals - 1 > 0
        ? `Cristal vendido por 25 de ouro. Restam ${p.crystals - 1} na ${stackBagOf(h, "cristal") === "mao" ? "bag de mão" : "mochila"}.`
        : `Cristal vendido por 25 de ouro. Não restou nenhum na ${stackBagOf(h, "cristal") === "mao" ? "bag de mão" : "mochila"}.`);
    }
  };
  /* usar poção vale dos dois lugares: a pilha mora numa bag só
     e usar diminui ela lá, sem aparecer na outra */
  const usePotionBag = () => {
    const h = heroRef.current; if (!h) return;
    setSelection(null);
    if (h.potions <= 0) { showToast("Sem poções na bag de mão nem na mochila."); return; }
    if (h.hp >= effectiveMaxHpOf(h)) { showToast("Sua vida já está cheia."); return; }
    const heal = Math.round(effectiveMaxHpOf(h) * 0.45);
    const where = stackBagOf(h, "pocao") === "mao" ? "bag de mão" : "mochila";
    setHero({ ...h, potions: h.potions - 1, hp: Math.min(effectiveMaxHpOf(h), h.hp + heal) });
    showToast(h.potions - 1 > 0
      ? `Poção usada: +${heal} de vida. Restam ${h.potions - 1} na ${where}.`
      : `Poção usada: +${heal} de vida. Era a última — saiu da ${where}.`);
  };

  const useManaPotionBag = () => {
    const h = heroRef.current; if (!h) return;
    setSelection(null);
    const count = h.manaPotions ?? 0;
    if (count <= 0) { showToast("Sem poções de mana na bag de mão nem na mochila."); return; }
    if (h.mp >= h.maxMp) { showToast("Sua mana já está cheia."); return; }
    const restore = Math.round(h.maxMp * 0.45);
    const where = stackBagOf(h, "pocao-mana") === "mao" ? "bag de mão" : "mochila";
    setHero({ ...h, manaPotions: count - 1, mp: Math.min(h.maxMp, h.mp + restore) });
    showToast(count - 1 > 0
      ? `Poção de mana usada: +${restore} de mana. Restam ${count - 1} na ${where}.`
      : `Poção de mana usada: +${restore} de mana. Era a última — saiu da ${where}.`);
  };

  /* mover entre as bags: a quantidade inteira vai junta e o
     item some da bag de origem, sem duplicar. Destino cheio
     avisa e nada se move. */
  const STACK_NAME: Record<StackKind, string> = {
    pocao: "Poções de vida", "pocao-mana": "Poções de mana",
    erva: "Ervas douradas", cristal: "Cristais roxos", "pele-lobo": "Peles de lobo",
  };
  const moveStack = (stack: StackKind, from: BagId) => {
    const h = heroRef.current; if (!h) return;
    const count = stack === "pocao" ? h.potions
      : stack === "pocao-mana" ? (h.manaPotions ?? 0)
      : stack === "erva" ? progressRef.current.herbs
      : stack === "pele-lobo" ? (progressRef.current.paiPelts ?? 0) : progressRef.current.crystals;
    setSelection(null);
    if (count <= 0 || stackBagOf(h, stack) !== from) return;
    const dest = otherBag(from);
    if (bagCount(h, progressRef.current, dest) >= BAG_CAPACITY[dest]) {
      showToast(`${BAG_LABEL[dest]} cheia (${BAG_CAPACITY[dest]}/${BAG_CAPACITY[dest]}), cara. Libera um slot lá primeiro — ${STACK_NAME[stack].toLowerCase()} continuam na ${from === "mao" ? "bag de mão" : "mochila"}.`);
      return;
    }
    setHero({
      ...h,
      ...(stack === "pocao" ? { potionBag: dest }
        : stack === "pocao-mana" ? { manaPotionBag: dest }
        : stack === "erva" ? { herbBag: dest }
        : stack === "pele-lobo" ? { peltBag: dest } : { crystalBag: dest }),
    });
    showToast(dest === "mochila"
      ? `${STACK_NAME[stack]} (${count}) guardadas na mochila — saíram da bag de mão.`
      : `${STACK_NAME[stack]} (${count}) pegas pra bag de mão — saíram da mochila.`);
  };
  const moveEquip = (from: BagId, index: number) => {
    const h = heroRef.current; if (!h) return;
    const id = equipListOf(h, from)[index];
    const def = equipById(id); if (!def) return;
    setSelection(null);
    const dest = otherBag(from);
    if (bagCount(h, progressRef.current, dest) >= BAG_CAPACITY[dest]) {
      showToast(`${BAG_LABEL[dest]} cheia (${BAG_CAPACITY[dest]}/${BAG_CAPACITY[dest]}), cara. Libera um slot lá primeiro — ${def.name} continua na ${from === "mao" ? "bag de mão" : "mochila"}.`);
      return;
    }
    setHero((cur) => {
      if (!cur) return cur;
      const hand = equipListOf(cur, "mao");
      const backpack = equipListOf(cur, "mochila");
      const origin = from === "mao" ? hand : backpack;
      /* pelo índice tocado, não pela primeira cópia igual:
         drop duplicado da mesma raridade pode existir */
      if (origin[index] !== def.id) return cur;
      origin.splice(index, 1);
      (dest === "mao" ? hand : backpack).push(def.id);
      return { ...cur, ...equipBagFields(hand, backpack) };
    });
    showToast(dest === "mochila"
      ? `${def.name} guardado na mochila — saiu da bag de mão.`
      : `${def.name} pego pra bag de mão — saiu da mochila.`);
  };

  /* ---------- equipamentos ---------- */
  const ownsEquip = (id: string) => {
    const h = heroRef.current;
    return !!h && (Object.values(h.equipped ?? {}).includes(id) || (h.bagEquip ?? []).includes(id));
  };
  const buyEquip = (def: Omit<EquipDef, "baseId">) => {
    const h = heroRef.current; if (!h) return;
    /* Espada de Gelo não se compra: só dropa dos Golems de Pedra
       da Masmorra do Mamaco, seção 3 (25% por jogador). */
    if (def.id === ESPADA_GELO_ID) {
      showToast("A Espada de Gelo não é vendida, cara — ela dropa dos Golems de Pedra da Masmorra do Mamaco, seção 3.");
      return;
    }
    if (def.id.endsWith("-explorador")) {
      showToast(`${def.name} não é vendido, cara — é recompensa da trilha do Oeste, da Aldeia do Rio e dos Campos Dourados.`);
      return;
    }
    if (def.id === CLAVA_ID || def.id === ANEL_ROXO_ID) {
      showToast(`${def.name} não é vendido, cara — dropa dos slimes de fora do cercado do Vilarejo da Paz.`);
      return;
    }
    if (ownsEquip(def.id)) { showToast(`Você já tem ${def.name}.`); return; }
    const place = placeForNewItem(h, progressRef.current);
    if (!place) {
      showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot primeiro.`);
      return;
    }
    if (h.gold < def.price) { showToast(`Ouro insuficiente para ${def.name} (${def.price} de ouro).`); return; }
    setHero((cur) => (cur
      ? { ...cur, gold: cur.gold - def.price, ...withEquipAdded(cur, place, def.id) }
      : cur));
    showToast(`Você comprou ${def.name}! Foi para a ${place === "mao" ? "bag de mão" : "mochila"} — toque nela lá para equipar.`);
  };
  /* equipar vale dos dois lugares; o item que estava vestido
     volta para a mesma bag de onde o novo saiu, no slot que
     ele liberou, sem duplicar nem estourar a capacidade */
  const equipFromBag = (bag: BagId, index: number) => {
    const h = heroRef.current; if (!h) return;
    const id = equipListOf(h, bag)[index];
    const def = equipById(id); if (!def) return;
    const previous = equipById(h.equipped?.[def.slot]);
    setHero((cur) => {
      if (!cur) return cur;
      const hand = equipListOf(cur, "mao");
      const backpack = equipListOf(cur, "mochila");
      const list = bag === "mao" ? hand : backpack;
      if (list[index] !== def.id) return cur;
      list.splice(index, 1);
      const prev = cur.equipped?.[def.slot];
      if (prev) list.push(prev);
      return {
        ...cur,
        ...equipBagFields(hand, backpack),
        equipped: { ...cur.equipped, [def.slot]: def.id },
      };
    });
    setSelection(null);
    showToast(previous
      ? `${def.name} equipado! ${previous.name} voltou para a ${bag === "mao" ? "bag de mão" : "mochila"}.`
      : `${def.name} equipado!`);
  };
  /* desequipar vai para a bag de mão; mão cheia, para a
     mochila; as duas cheias, continua equipado e avisa */
  const unequipSlot = (slot: EquipSlot) => {
    const h = heroRef.current; if (!h) return;
    const def = equipById(h.equipped?.[slot]); if (!def) return;
    setSelection(null);
    const place = placeForNewItem(h, progressRef.current);
    if (!place) {
      showToast(`Bag de mão (${HAND_CAPACITY}/${HAND_CAPACITY}) e mochila (${BACKPACK_CAPACITY}/${BACKPACK_CAPACITY}) cheias, cara. Libera um slot para guardar ${def.name} — ele continua equipado.`);
      return;
    }
    setHero((cur) => (cur ? {
      ...cur,
      ...withEquipAdded(cur, place, def.id),
      equipped: { ...cur.equipped, [slot]: null },
    } : cur));
    showToast(place === "mao"
      ? `${def.name} foi para a bag de mão.`
      : `Bag de mão cheia: ${def.name} foi para a mochila.`);
  };
  const sellEquipFromBag = (bag: BagId, index: number) => {
    const h = heroRef.current; if (!h) return;
    const def = equipById(equipListOf(h, bag)[index]); if (!def) return;
    const value = Math.max(5, Math.floor(def.price / 2));
    setHero((cur) => {
      if (!cur) return cur;
      const hand = equipListOf(cur, "mao");
      const backpack = equipListOf(cur, "mochila");
      const list = bag === "mao" ? hand : backpack;
      if (list[index] === def.id) list.splice(index, 1);
      return { ...cur, ...equipBagFields(hand, backpack), gold: cur.gold + value };
    });
    setSelection(null);
    showToast(`${def.name} vendido por ${value} de ouro. Saiu da ${bag === "mao" ? "bag de mão" : "mochila"}.`);
  };

  /* ---------- teclado ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      keysRef.current.add(k);
      if (KEY_DIR[k]) autoRef.current = null; // teclado assume e cancela o destino
      if (KEY_DIR[k] && !e.repeat) {
        movementKeysRef.current = [
          ...movementKeysRef.current.filter((key) => key !== k),
          k,
        ];
      }
      if (k === "e" || k === " " || k === "enter") {
        if (combatRef.current.targetId !== null) {
          useSkillRef.current();
        } else {
          doInteractRef.current();
        }
      }
      if (k === "b") setBagOpen((v) => !v);
      if (k === "i") { setInventoryMode("inventario"); setInventoryOpen((v) => !v); }
      if (k === "m") toggleMinimapRef.current();
      if (k === "q") setBagOpen((v) => !v);
      if (k === "c") setSidePanel((v) => (v === "personagem" ? null : "personagem"));
      if (k === "r" && !e.repeat) toggleMountRef.current();
      if (k === "j") setSidePanel((v) => (v === "missoes" ? null : "missoes"));
      if (k === "escape") {
        if (inventoryOpenRef.current) setInventoryOpen(false);
        else setSidePanel((v) => (v ? null : "menu"));
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      movementKeysRef.current = movementKeysRef.current.filter((key) => key !== k);
    };
    /* soltou fora da janela / trocou de app / tela apagou: zera
       teclado e joystick para o herói não ficar andando sozinho
       (termina o bloco atual e para alinhado, no Idle) */
    const resetInput = () => {
      keysRef.current.clear();
      movementKeysRef.current = [];
      joyRef.current = { x: 0, y: 0 };
      joyAxisRef.current = null;
      setKnob({ x: 0, y: 0 });
    };
    const onVisibility = () => { if (document.hidden) resetInput(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", resetInput);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", resetInput);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* ---------- loop do jogo + desenho do mapa ---------- */
  useEffect(() => {
    if (screen !== "game") return;
    let raf = 0;
    let last = performance.now();

    const collides = worldCollides;

    /* corpo sólido dos monstros: herói, Cauã jr e o clique para
       andar não atravessam o mob (deslizar ao longo dele pode);
       quem já estiver dentro do raio consegue sair andando para
       longe, nunca fica preso dentro do mob */
    const bodyBlockedFor = (ent: { x: number; y: number }, areaId: AreaId) =>
      (x: number, y: number) => monstersRef.current.some((m) => {
        if (m.area !== areaId || !m.alive) return false;
        const dn = Math.hypot(x - m.x, y - m.y);
        return dn < monsterBodyRadius(m) + 13
          && dn < Math.hypot(ent.x - m.x, ent.y - m.y) - 0.01;
      });
    /* e o mob também não atravessa herói, Cauã jr, NPC nem outro mob */
    const monsterMoveBlocked = (m: MonsterEnt, areaId: AreaId) =>
      (x: number, y: number) => {
        /* slimes do Vilarejo da Paz ficam fora do cercado:
           vagando ou perseguindo, não entram pelas passagens
           laterais para dentro do vilarejo */
        if (areaId === "vilarejo" && vilarejoInsideFence(x, y)) return true;
        const r = monsterBodyRadius(m);
        const closer = (ox: number, oy: number, rr: number) => {
          const dn = Math.hypot(x - ox, y - oy);
          return dn < rr && dn < Math.hypot(m.x - ox, m.y - oy) - 0.01;
        };
        if (closer(posRef.current.x, posRef.current.y, r + 13)) return true;
        if (companionHere()
          && closer(companionRef.current.x, companionRef.current.y, r + 12)) return true;
        for (const npc of npcsRef.current) {
          if (npc.area === areaId && closer(npc.x, npc.y, r + 12)) return true;
        }
        for (const other of monstersRef.current) {
          if (other.id === m.id || other.area !== areaId || !other.alive) continue;
          if (closer(other.x, other.y, r + monsterBodyRadius(other) - 8)) return true;
        }
        return false;
      };

    /* movimento por bloco: bloco ocupado por corpo sólido é o bloco
       atual e também o destino do passo em andamento — ninguém entra
       no bloco de monstro/herói/Cauã jr/NPC nem cruza com quem está
       saindo dele */
    const gridOn = () => settingsRef.current.gridMovement;
    const monsterTileBlocked = (areaId: AreaId, exceptId?: number) =>
      (x: number, y: number) => monstersRef.current.some((m) =>
        m.area === areaId && m.alive && m.id !== exceptId
        && (sameTile(x, y, m.x, m.y, areaId)
          || (m.step !== null && sameTile(x, y, m.step.toX, m.step.toY, areaId))));
    const heroTileBlocked = (x: number, y: number) =>
      sameTile(x, y, posRef.current.x, posRef.current.y, areaRef.current)
      || (heroStepRef.current !== null
        && sameTile(x, y, heroStepRef.current.toX, heroStepRef.current.toY, areaRef.current));
    const companionTileBlocked = (x: number, y: number) =>
      companionHere() && (sameTile(x, y, companionRef.current.x, companionRef.current.y, areaRef.current)
        || (companionRef.current.step !== null
          && sameTile(x, y, companionRef.current.step.toX, companionRef.current.step.toY, areaRef.current)));
    const npcTileBlocked = (areaId: AreaId) =>
      (x: number, y: number) => npcsRef.current.some((n) =>
        n.area === areaId && (sameTile(x, y, n.x, n.y, areaId)
          || (n.step !== null && sameTile(x, y, n.step.toX, n.step.toY, areaId))));
    /* realinha quem está parado fora da grade (spawn, portal, save
       antigo, ligar a opção no meio do jogo) no bloco livre mais
       perto, sem cair dentro de parede nem no bloco de um monstro */
    const snapEntityToTile = (
      ent: { x: number; y: number }, areaId: AreaId,
      extra?: (x: number, y: number) => boolean,
    ) => {
      if (isTileAligned(ent.x, ent.y, areaId) && tileCenterFree(ent.x, ent.y, areaId, extra)) return;
      const p = nearestTilePoint(ent.x, ent.y, areaId, extra);
      ent.x = p.x;
      ent.y = p.y;
    };

    const hash = (i: number, j: number) => {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const drawGround = (ctx: CanvasRenderingContext2D, areaId: AreaId, camX: number, camY: number, vw: number, vh: number, t: number) => {
      if (areaId === "taverna") {
        drawTavernRoom(ctx, t, settingsRef.current.reduceMotion);
        return;
      }
      if (areaId === "calabouco") {
        drawCalaboucoRoom(ctx);
        return;
      }
      if (isMasmorra(areaId)) {
        drawMasmorra(ctx, t, settingsRef.current.reduceMotion, areaId === "masmorra3");
        return;
      }
      const T = 40;
      const i0 = Math.max(0, Math.floor(camX / T)); const i1 = Math.min(MAP_W / T, Math.ceil((camX + vw) / T));
      const j0 = Math.max(0, Math.floor(camY / T)); const j1 = Math.min(MAP_H / T, Math.ceil((camY + vh) / T));
      /* máscara da pedra da vila: rua vertical, rua horizontal, praça
         ao redor do portal e a margem leste depois da ponte */
      const stoneAt = (px: number, py: number) =>
        (px > 700 && px < 900) || (py > 470 && py < 650 && px < 1270) ||
        (px > 630 && px < 970 && py > 420 && py < 700) ||
        (px >= 1430 && py > 500 && py < 620);
      /* caminhos de terra do vilarejo inicial (região separada):
         faixa de cima do T e descida para o portal */
      const vilarejoDirtAt = (px: number, py: number) =>
        (px > 340 && px < 1260 && py > 455 && py < 690) ||
        (px > 700 && px < 900 && py >= 690 && py < 1010);
      /* caminhos de terra da floresta */
      const dirtAt = (px: number, py: number) =>
        (py > 510 && py < 610) || (px > 710 && px < 850 && py < 610);
      for (let i = i0; i < i1; i++) {
        for (let j = j0; j < j1; j++) {
          const x = i * T; const y = j * T; const cx = x + T / 2; const cy = y + T / 2;
          const alt = (i + j) % 2 === 0;
          if (areaId === "caverna") {
            ctx.fillStyle = alt ? "#2c3044" : "#262a3c";
            ctx.fillRect(x, y, T, T);
            ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
            if (hash(i, j) > 0.86) { ctx.fillStyle = "rgba(155,93,229,0.5)"; ctx.fillRect(x + 8 + hash(j, i) * 22, y + 8 + hash(i * 2, j) * 22, 4, 6); }
            continue;
          }
          /* vila/praça e Floresta Verde usam o chão de folhas da
             textura de Cauã; as Regiões do Mamaco usam a grama
             verde viva recortada da imagem do cenário; o
             Vilarejo da Paz usa a grama nova da imagem dele, na
             mesma resolução nítida da terra e com a ondulação
             de vento mexendo pelo campo */
          if (areaId === "mamaco") drawMamacoGrassTile(ctx, x, y, T, i, j);
          else if (areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
            drawVilarejoGrassTile(ctx, x, y, T, i, j, t, settingsRef.current.reduceMotion);
          } else drawGrassTile(ctx, x, y, T, i, j);
          const h1 = hash(i, j);
          // ruas e praça de pedra da vila / caminhos de terra da floresta
          const stone = areaId === "vila" && stoneAt(cx, cy);
          const dirt = areaId === "floresta" && dirtAt(cx, cy);
          const vilarejoDirt = areaId === "vilarejo" && vilarejoDirtAt(cx, cy);
          /* trilha: aqui vale só o caminho original; a pintura
             do editor entra depois, bloco 64x64 inteiro (se ela
             entrasse nesta amostragem de 40, sobrava faixa de
             terra/grama fora do bloco pintado) */
          const oesteDirt = isTrailArea(areaId) && trailOriginalDirt(areaId, cx, cy);
          if (stone) {
            /* chão recortado da grade 3x3 de Cauã, autotile: centro
               no meio, bordas nas laterais e cantos nos cantos, com
               a moldura de tijolinhos fechando o contorno da pedra */
            drawStoneGroundTile(ctx, x, y, T, {
              north: stoneAt(cx, cy - T),
              south: stoneAt(cx, cy + T),
              west: stoneAt(cx - T, cy),
              east: stoneAt(cx + T, cy),
            });
          }
          if (dirt) {
            ctx.fillStyle = alt ? "#b98a54" : "#ad7f4c";
            ctx.fillRect(x, y, T, T);
            if (h1 > 0.6) { ctx.fillStyle = "rgba(90,58,26,0.4)"; ctx.fillRect(x + h1 * 26, y + hash(j, i) * 30, 6, 4); }
          }
          if (vilarejoDirt || oesteDirt) {
            /* terra da textura que Cauã mandou, repetindo sem
               costura e sem quadriculado pelo caminho */
            drawVilarejoDirtTile(ctx, x, y, T, i, j);
          }
        }
      }
      /* pintura de terreno do editor na trilha: cada bloco
         64x64 do movimento pintado inteiro, recortado no bloco
         (e no mapa) e com a textura na escala de sempre dos
         tiles de 40 por baixo do recorte, sem esticar */
      if (isTrailArea(areaId)) {
        for (const painted of trailPaintedTerrainBlocks(areaId)) {
          const bx = painted.x - TRAIL_TERRAIN_BLOCK / 2;
          const by = painted.y - TRAIL_TERRAIN_BLOCK / 2;
          if (bx + TRAIL_TERRAIN_BLOCK < camX || bx > camX + vw
            || by + TRAIL_TERRAIN_BLOCK < camY || by > camY + vh) continue;
          ctx.save();
          ctx.beginPath();
          ctx.rect(
            Math.max(0, bx), Math.max(0, by),
            Math.min(MAP_W, bx + TRAIL_TERRAIN_BLOCK) - Math.max(0, bx),
            Math.min(MAP_H, by + TRAIL_TERRAIN_BLOCK) - Math.max(0, by),
          );
          ctx.clip();
          const pi0 = Math.floor(bx / T);
          const pi1 = Math.floor((bx + TRAIL_TERRAIN_BLOCK - 1) / T);
          const pj0 = Math.floor(by / T);
          const pj1 = Math.floor((by + TRAIL_TERRAIN_BLOCK - 1) / T);
          for (let i = pi0; i <= pi1; i++) {
            for (let j = pj0; j <= pj1; j++) {
              if (painted.paint === "terra") {
                drawVilarejoDirtTile(ctx, i * T, j * T, T, i, j);
              } else {
                drawVilarejoGrassTile(ctx, i * T, j * T, T, i, j, t,
                  settingsRef.current.reduceMotion);
              }
            }
          }
          ctx.restore();
        }
      }
      /* caminho e manchas de terra marrom recortados da imagem do
         cenário, na camada do chão das Regiões do Mamaco */
      if (areaId === "mamaco") {
        for (const p of MAMACO_DIRT) drawMamacoProp(ctx, p);
      }
      /* matinhos e florzinhas balançando com o vento por cima da
         grama, em ondas com rajadas e fases por posição — só na
         Floresta Verde (a praça/vila ficou limpa, só chão; no
         Mamaco o capim é o recortado do cenário). Com "reduzir
         animações" eles ficam parados. */
      if (areaId === "floresta") {
        const calm = settingsRef.current.reduceMotion;
        for (let i = i0; i < i1; i++) {
          for (let j = j0; j < j1; j++) {
            const cx = i * T + T / 2; const cy = j * T + T / 2;
            if (dirtAt(cx, cy)) continue;
            const dx = (cx - 1180) / 172; const dy = (cy - 820) / 98;
            if (dx * dx + dy * dy < 1) continue; // lago
            if (Math.hypot(cx - 780, cy - 70) < 128) continue; // boca da caverna
            const hTuft = hash(i * 3 + 11, j * 5 + 7);
            const hFlower = hash(i * 7 + 3, j * 3 + 13);
            if (hTuft < 0.58 && hFlower < 0.88) continue;
            const px2 = i * T + 8 + hash(i, j * 3) * 24;
            const py2 = j * T + 16 + hash(i * 3, j) * 20;
            const gust = calm ? 0 : 0.55 + 0.45 * Math.sin(t * 0.7 - px2 * 0.004 + py2 * 0.002);
            const sway = calm ? 0
              : Math.sin(t * 2.2 + (px2 + py2) * 0.018 + hTuft * 2) * 2.1 * gust + gust * 1.1;
            if (hFlower >= 0.88) drawWindFlower(ctx, px2, py2, sway, 0.95);
            else drawWindTuft(ctx, px2, py2, sway, 0.9 + hTuft * 0.35);
          }
        }
      }
      if (areaId === "vila") {
        /* rio com a água azul-esverdeada recortada da folha de
           Cauã, descendo na correnteza sob a ponte de pedra */
        drawWaterRect(ctx, 1270, 0, 160, MAP_H, t, settingsRef.current.reduceMotion);
        ctx.fillStyle = "#e8d9a8";
        ctx.fillRect(1258, 0, 12, MAP_H); ctx.fillRect(1430, 0, 12, MAP_H);
        // ponte de pedra recortada da imagem de Cauã, sobre o rio:
        // camada do chão, o herói anda por cima do tabuleiro e os
        // arcos com sombra ficam sobre a água
        drawPontePedra(ctx);
      }
      if (areaId === "floresta") {
        ctx.fillStyle = "#e8d9a8";
        ctx.beginPath(); ctx.ellipse(1180, 820, 168, 94, 0, 0, Math.PI * 2); ctx.fill();
        /* lago da floresta com a mesma água recortada da folha */
        drawWaterEllipse(ctx, 1180, 820, 152, 80, t, settingsRef.current.reduceMotion);
        // boca da caverna ao norte
        ctx.fillStyle = "#4a4f63";
        ctx.beginPath(); ctx.ellipse(780, 66, 120, 74, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#14101e";
        ctx.beginPath(); ctx.ellipse(780, 78, 74, 58, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#9b5de5";
        ctx.fillRect(700, 8, 9, 26); ctx.fillRect(852, 14, 8, 20);
      }
      if (areaId === "caverna") {
        // paredes de pedra nas bordas
        ctx.fillStyle = "#1c1f2e";
        ctx.fillRect(0, 0, MAP_W, 34); ctx.fillRect(0, MAP_H - 30, MAP_W, 30);
        ctx.fillRect(0, 0, 30, MAP_H); ctx.fillRect(MAP_W - 30, 0, 30, MAP_H);
        /* parede norte do salão: faixa de pedra escura onde ficam
           vitrais, estandartes, cortina e o trono */
        ctx.fillStyle = "#22263a";
        ctx.fillRect(30, 34, MAP_W - 60, 92);
        ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 2;
        for (let x = 30; x < MAP_W - 30; x += 58) {
          ctx.beginPath(); ctx.moveTo(x, 34); ctx.lineTo(x, 126); ctx.stroke();
        }
        for (const wy of [64, 96]) {
          ctx.beginPath(); ctx.moveTo(30, wy); ctx.lineTo(MAP_W - 30, wy); ctx.stroke();
        }
        ctx.fillStyle = "#3d4256";
        ctx.fillRect(30, 122, MAP_W - 60, 7);
        ctx.fillStyle = "#565d75";
        ctx.fillRect(30, 122, MAP_W - 60, 2.6);
        ctx.fillStyle = "#3d4256";
        for (let x = 0; x < MAP_W; x += 46) {
          ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + 23, 6 + hash(x, 1) * 14); ctx.lineTo(x + 46, 40); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x, MAP_H - 36); ctx.lineTo(x + 23, MAP_H - 8 - hash(x, 2) * 12); ctx.lineTo(x + 46, MAP_H - 36); ctx.closePath(); ctx.fill();
        }
        /* tapete vermelho do corredor: da entrada ao círculo ritual e
           do círculo ao trono, guiando o caminho pelo salão */
        const carpet = (y1: number, y2: number) => {
          ctx.fillStyle = "#5d1220";
          ctx.fillRect(736, y1, 128, y2 - y1);
          ctx.fillStyle = "#7a1828";
          ctx.fillRect(748, y1, 104, y2 - y1);
          ctx.fillStyle = "#c98a2d";
          ctx.fillRect(736, y1, 5, y2 - y1); ctx.fillRect(859, y1, 5, y2 - y1);
          ctx.fillStyle = "rgba(242,209,107,0.5)";
          for (let y = y1 + 16; y < y2 - 8; y += 42) {
            ctx.save(); ctx.translate(800, y); ctx.rotate(Math.PI / 4);
            ctx.fillRect(-7, -7, 14, 14);
            ctx.restore();
          }
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          for (let y = y1 + 8; y < y2; y += 26) ctx.fillRect(748, y, 104, 3);
        };
        carpet(196, 452);
        carpet(748, 1072);
        /* lago de cristal no meio do círculo ritual: a água
           recortada da folha com um véu roxo do cristal por cima */
        ctx.fillStyle = "#3a2c6e";
        ctx.beginPath(); ctx.ellipse(800, 600, 142, 76, 0, 0, Math.PI * 2); ctx.fill();
        drawWaterEllipse(ctx, 800, 600, 128, 64, t, settingsRef.current.reduceMotion);
        ctx.fillStyle = "rgba(93,74,158,0.38)";
        ctx.beginPath(); ctx.ellipse(800, 600, 128, 64, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(199,125,255,0.7)";
        for (let k = 0; k < 6; k++) {
          const a = settingsRef.current.reduceMotion ? k * 1.05 : t * 0.9 + k * 1.05;
          ctx.beginPath(); ctx.ellipse(800 + Math.cos(a) * 70, 600 + Math.sin(a) * 32, 17, 4.4, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    };

    const speechBubble = (ctx: CanvasRenderingContext2D, text: string, x: number, bottomY: number, feetY: number, viewTop: number, viewLeft: number, viewW: number, zoom: number, scale = 1) => {
      const words = text.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let line = "";
      for (const w of words) {
        if ((line + " " + w).trim().length > 24 && line) { lines.push(line); line = w; }
        else line = (line + " " + w).trim();
        if (lines.length === 3) break;
      }
      if (line && lines.length < 3) lines.push(line);
      if (lines.length === 3 && words.join(" ").length > lines.join(" ").length) {
        lines[2] = (lines[2] ?? "").slice(0, 23) + "…";
      }
      if (!lines.length) return;
      ctx.font = `bold ${14 * scale}px 'Trebuchet MS', Verdana, sans-serif`;
      const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20 * scale;
      const h = lines.length * 18 * scale + 12 * scale;
      const bx = Math.max(viewLeft + 8, Math.min(viewLeft + viewW - w - 8, x - w / 2));
      // perto do topo da tela (painel de party/botões), o balão vai
      // para baixo do personagem em vez de ficar escondido atrás deles
      const flip = (bottomY - h - viewTop) * zoom < 252;
      const by = flip ? feetY + 18 * scale : bottomY - h;
      ctx.fillStyle = "rgba(255,252,242,0.97)";
      ctx.strokeStyle = "#7a4a00";
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath(); ctx.roundRect(bx, by, w, h, 10 * scale); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      if (flip) {
        ctx.moveTo(x - 7 * scale, by + 2 * scale); ctx.lineTo(x + 7 * scale, by + 2 * scale); ctx.lineTo(x, by - 9 * scale);
      } else {
        ctx.moveTo(x - 7 * scale, by + h - 2 * scale); ctx.lineTo(x + 7 * scale, by + h - 2 * scale); ctx.lineTo(x, by + h + 9 * scale);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2b1c10";
      ctx.textAlign = "center";
      lines.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + (21 + i * 18) * scale));
    };

    const label = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = "#fff7e0", scale = 1) => {
      ctx.font = `bold ${14 * scale}px 'Trebuchet MS', Verdana, sans-serif`;
      const w = ctx.measureText(text).width + 14 * scale;
      ctx.fillStyle = "rgba(30,20,10,0.72)";
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - 13 * scale, w, 20 * scale, 6 * scale); ctx.fill();
      ctx.fillStyle = color; ctx.textAlign = "center";
      ctx.fillText(text, x, y + 2 * scale);
    };

    /* casado: "Cônjuge de <nome>" em rosa, menorzinho, logo
       acima da plaquinha do nome (pedido de Cauã, sem coração) */
    const spouseLabel = (ctx: CanvasRenderingContext2D, spouseName: string, x: number, nameY: number) => {
      if (!spouseName) return;
      label(ctx, `Cônjuge de ${spouseName}`, x, nameY - 21, "#ffb3c8", 0.82);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const canvas = canvasRef.current; const wrap = wrapRef.current;
      if (!canvas || !wrap) return;
      const cw = wrap.clientWidth; const ch = wrap.clientHeight;
      if (cw === 0 || ch === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
        canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const areaId = areaRef.current;
      const pos = posRef.current;
      const t = now / 1000;

      /* batalha/diálogo/menu interrompem o andar até o toque:
         Idle virado para a última direção, sem empurrão fantasma
         disparando porta/portal com o menu aberto */
      if (pausedRef.current) {
        autoRef.current = null;
        pos.moving = false;
        pos.pushing = false;
        pos.state = "idle";
      }

      /* trocou de área (portal, porta, escada, borda): cancela o
         passo de bloco e o destino do clique — a chegada realinha
         na grade logo abaixo, sem continuar o passo na área nova */
      if (gridAreaRef.current !== areaId) {
        gridAreaRef.current = areaId;
        heroStepRef.current = null;
        companionRef.current.step = null;
        autoRef.current = null;
      }

      /* resgate anti-preso: se o herói estiver dentro de colisão
         ou fora dos limites (borda do mapa, platô sem saída, save
         antigo), volta na hora para o ponto seguro da área — na
         masmorra, perto do portão de baixo — sem apagar progresso.
         Com a parede invisível e os passinhos, nem deve acontecer;
         isto é a garantia de que ninguém fica preso sem sair. */
      if (heroRef.current && collides(pos.x, pos.y, areaId)) {
        /* por bloco: realinha no bloco livre mais perto (um passo
           pode raspar a quina de um tronco entre amostras; nunca
           teleporta para longe por causa disso) */
        const safe = gridOn()
          ? nearestTilePoint(pos.x, pos.y, areaId, monsterTileBlocked(areaId))
          : isMasmorra(areaId) || areaId === "taverna" || areaId === "calabouco"
            ? AREA_SAFE_SPAWN[areaId]
            : nearestFreePoint(pos.x, pos.y, areaId);
        pos.x = safe.x;
        pos.y = safe.y;
        heroStepRef.current = null;
        autoRef.current = null;
      }

      /* névoa do minimapa: revela ao redor do herói em tempo
         real conforme ele anda (e ao chegar numa área nova) */
      if (heroRef.current) revealExplored(exploredRef.current, areaId, pos.x, pos.y);

      /* movimento do herói: somente cima, baixo, esquerda ou direita */
      if (!pausedRef.current) {
        const keys = keysRef.current;
        const lastKey = movementKeysRef.current[movementKeysRef.current.length - 1];
        const keyDir = lastKey ? KEY_DIR[lastKey] : undefined;
        /* O joystick já chega travado num eixo; mesmo assim, o loop
           reduz qualquer vetor ao eixo dominante como garantia. */
        const joyLen = Math.hypot(joyRef.current.x, joyRef.current.y);
        const mounted = !!heroRef.current?.mounted;
        const transition = mountTransitionRef.current;
        if (transition && transition.startedAt === null) {
          transition.startedAt = now;
          transition.until = now + 700;
        }
        const transitioning = !!transition && now < transition.until;
        if (transition && !transitioning) mountTransitionRef.current = null;
        if (transitioning) autoRef.current = null;
        const heroDown = (heroRef.current?.hp ?? 1) <= 0;
        if (heroDown) autoRef.current = null;
        const manualDir = transitioning || heroDown ? null : keyDir
          ?? (joyLen > 0.15
            ? dominantDir(joyRef.current.x, joyRef.current.y,
              heroStepRef.current?.dir ?? pos.dir)
            : null);
        /* joystick ou teclado assume na hora e cancela o destino */
        if (manualDir) autoRef.current = null;
        /* parado de verdade (sem passo em curso): o próximo
           passo recomeça o ciclo alinhado no contato */
        const heroWasIdle = pos.state === "idle" && !heroStepRef.current;

        /* andar sozinho até o ponto tocado no mapa, seguindo o
           caminho nas 4 direções e desviando dos obstáculos */
        let autoDir: Dir | null = null;
        if (gridOn()) {
          /* ----- herói por bloco (teste TibiaME) -----
             Parado, ele fica alinhado no centro do bloco. Joystick/
             teclado/clique escolhem a direção do próximo bloco; o
             passo desliza suave até o centro vizinho e encadeia o
             próximo sem pausa enquanto segurar (ou até o destino do
             clique). Soltar no meio termina o bloco atual e para
             alinhado. Bloco com parede/água/cerca/monstro não entra:
             vira para lá e empurra (porta, escada, borda e portal
             continuam disparando pelo empurrão, como antes). */
          if (heroStepRef.current && !gridStepValid(pos, heroStepRef.current, areaId)) {
            heroStepRef.current = null;
          }
          if (!heroStepRef.current) {
            snapEntityToTile(pos, areaId, monsterTileBlocked(areaId));
          }
          /* a força do empurrão (joystick até o fim / Shift) só
             vale montado; a pé não acelera nada */
          const mag = manualDir
            ? (keyDir ? (keys.has("shift") ? 1 : 0.55) : Math.min(1, joyLen))
            : 0.55;
          if (!mounted) {
            pos.run = 0;
          } else if (manualDir) {
            const runTarget = Math.max(0, Math.min(1, (mag - 0.55) / 0.45));
            pos.run += (runTarget - pos.run) * Math.min(1, dt * 7);
          } else if (autoRef.current) {
            pos.run += (0.35 - pos.run) * Math.min(1, dt * 7);
          } else if (!heroStepRef.current) {
            pos.run += (0 - pos.run) * Math.min(1, dt * 9);
          }
          /* a pé, velocidade única e constante entre blocos, no
             joystick, no teclado e no clique; montado mantém a
             velocidade própria, mais rápida (clique a 205) */
          const manualSpeed = mounted
            ? (mag <= 0.6 ? 92 + 104 * mag : 154 + ((mag - 0.6) / 0.4) * 131)
            : HERO_WALK_SPEED;
          let remaining = dt;
          let intentDir: Dir | null = null;
          let stepping = false;
          let traveledThisTick = 0;
          let walkAligned = false;
          pos.pushing = false;
          while (remaining > 0.0001) {
            if (!heroStepRef.current) {
              let dir: Dir | null = manualDir;
              let speed = manualSpeed;
              if (!dir && autoRef.current) {
                const auto = autoRef.current;
                while (auto.path[0]
                  && sameTile(pos.x, pos.y, auto.path[0].x, auto.path[0].y, areaId)) {
                  auto.path.shift();
                }
                const wp = auto.path[0];
                if (!wp) { autoRef.current = null; break; }
                dir = dirFromVector(wp.x - pos.x, wp.y - pos.y);
                speed = mounted ? 205 : HERO_WALK_SPEED;
              }
              if (!dir) break;
              intentDir = dir;
              const [vx, vy] = DIR_VECTOR[dir];
              const stepSize = tileSizeForArea(areaId);
              const toX = pos.x + vx * stepSize;
              const toY = pos.y + vy * stepSize;
              if (!tileStepFree(pos.x, pos.y, toX, toY, areaId, monsterTileBlocked(areaId))) {
                /* parede/porta/escada/monstro no bloco vizinho:
                   só vira para lá e fica Idle virado — nada de
                   andar no lugar nem deslizar de lado. O empurrão
                   (pushing) é o que os gatilhos de porta, escada,
                   borda e portal leem para disparar. */
                pos.dir = dir;
                if (manualDir) {
                  pos.pushing = true;
                } else if (autoRef.current) {
                  /* monstro entrou no caminho: espera um pouco e
                     refaz o caminho na grade ao redor dele */
                  autoRef.current.stuckFor += remaining;
                  if (autoRef.current.stuckFor > 0.45) {
                    autoRef.current.stuckFor = 0;
                    autoRef.current.repaths += 1;
                    const again = autoRef.current.repaths <= 6
                      ? findTilePath(pos.x, pos.y, autoRef.current.dest.x, autoRef.current.dest.y, areaId, monsterTileBlocked(areaId))
                      : null;
                    if (again && again.length > 0) autoRef.current.path = again;
                    else autoRef.current = null;
                  }
                }
                break;
              }
              if (heroWasIdle && !walkAligned) {
                pos.walkDist = alignWalkDistance(pos.walkDist);
                walkAligned = true;
              }
              heroStepRef.current = { toX, toY, dir, speed };
              pos.dir = dir;
              if (autoRef.current) autoRef.current.stuckFor = 0;
            }
            const step = heroStepRef.current;
            if (!step) break;
            /* montado, a velocidade acompanha o empurrão no meio
               do bloco; a pé é a constante de sempre, empurre o
               joystick o quanto empurrar */
            if (manualDir) step.speed = manualSpeed;
            else if (autoRef.current) step.speed = mounted ? 205 : HERO_WALK_SPEED;
            pos.dir = step.dir;
            intentDir = step.dir;
            const beforeX = pos.x;
            const beforeY = pos.y;
            remaining = advanceGridStep(pos, step, remaining);
            /* quadros sincronizados com a distância realmente
               percorrida: mede o deslocamento real deste quadro
               (não velocidade x tempo) e acumula — 1 pose a cada
               16px, ciclo inteiro por bloco de 64, nas quatro
               direções, a pé ou montado, mesmo se o celular
               engasgar. Parou de deslizar, parou o ciclo. */
            const traveled = Math.hypot(pos.x - beforeX, pos.y - beforeY);
            traveledThisTick += traveled;
            pos.walkDist += traveled;
            if (pos.x === step.toX && pos.y === step.toY) {
              heroStepRef.current = null;
            }
          }
          /* Idle/Walk: Walk só enquanto desliza de verdade para
             o bloco vizinho (entrada travada até o centro);
             soltou, bateu na parede ou chegou = Idle virado
             para a última direção, sem voltar para a frente */
          /* Walk só se deslizou de verdade neste quadro ou ainda
             está no meio do bloco (soltou o joystick: termina o
             bloco e para alinhado no Idle, sem andar no lugar) */
          stepping = traveledThisTick > 0.0001 || heroStepRef.current !== null;
          pos.moving = stepping;
          pos.state = stepping ? "walk" : "idle";
          pos.frame = walkPhaseFromDistance(pos.walkDist);
          if (stepping) pos.pushing = false;
          autoDir = manualDir ? null : intentDir;
        } else {
          const freeStartX = pos.x;
          const freeStartY = pos.y;
          if (heroWasIdle && (manualDir || autoRef.current)) {
            pos.walkDist = alignWalkDistance(pos.walkDist);
          }
          const auto = autoRef.current;
          if (!manualDir && auto) {
            const wp = auto.path[0];
            if (!wp || Math.hypot(auto.dest.x - pos.x, auto.dest.y - pos.y) < 7) {
              autoRef.current = null; // chegou: para e some o marcador
            } else {
              const dx = wp.x - pos.x;
              const dy = wp.y - pos.y;
              if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
                auto.path.shift();
                auto.stuckFor = 0;
              } else {
                autoDir = Math.abs(dx) >= Math.abs(dy)
                  ? (dx > 0 ? "right" : "left")
                  : (dy > 0 ? "down" : "up");
                /* clique para andar a pé na mesma velocidade única
                   do joystick/teclado; montado, mais rápido */
                const sp = mounted ? 205 : HERO_WALK_SPEED;
                const step = sp * dt;
                const [autoStepX, autoStepY] = DIR_VECTOR[autoDir];
                const autoStep = Math.min(
                  step,
                  autoDir === "left" || autoDir === "right" ? Math.abs(dx) : Math.abs(dy),
                );
                /* desliza para o lado do destino se encostar em algo */
                const autoSlide = (-autoStepY * dx + autoStepX * dy) / Math.max(1, Math.hypot(dx, dy));
                if (moveEntity(pos, autoStepX * autoStep, autoStepY * autoStep, areaId, autoSlide, true, bodyBlockedFor(pos, areaId)) >= autoStep - 0.01) {
                  auto.stuckFor = 0;
                } else {
                  /* encostou em algo no caminho: tenta o outro eixo
                     uma vez e, se continuar preso, refaz o caminho */
                  const altDir: Dir = autoDir === "left" || autoDir === "right"
                    ? (dy >= 0 ? "down" : "up")
                    : (dx >= 0 ? "right" : "left");
                  const [ax, ay] = DIR_VECTOR[altDir];
                  if (Math.abs(autoDir === "left" || autoDir === "right" ? dy : dx) > 4
                    && moveEntity(pos, ax * step, ay * step, areaId, 0, true, bodyBlockedFor(pos, areaId)) > 0) {
                    autoDir = altDir;
                    auto.stuckFor = 0;
                  } else {
                    auto.stuckFor += dt;
                    if (auto.stuckFor > 0.45) {
                      auto.stuckFor = 0;
                      auto.repaths += 1;
                      const again = auto.repaths <= 3
                        ? findPath(pos.x, pos.y, auto.dest.x, auto.dest.y, areaId, bodyBlockedFor(pos, areaId))
                        : null;
                      if (again && again.length > 0) auto.path = again;
                      else autoRef.current = null;
                    }
                  }
                }
                if (autoRef.current) {
                  pos.dir = autoDir;
                  if (mounted) {
                    pos.run += (0.35 - pos.run) * Math.min(1, dt * 7);
                  } else {
                    pos.run = 0;
                  }
                }
              }
            }
          }
          const moveDir = manualDir;
          if (moveDir) {
            /* a pé, um ritmo só: joystick fraco ou até o fim,
               WASD/setas com ou sem Shift, tudo na mesma
               velocidade constante, sem corrida, poeira nem
               inclinação. A força do empurrão só vale montado
               na Raposa de Fogo, que mantém a velocidade própria
               (trote ~149 e corrida ~285 empurrando até o fim). */
            const mag = keyDir
              ? (keys.has("shift") ? 1 : 0.55)
              : Math.min(1, joyLen);
            if (mounted) {
              const runTarget = Math.max(0, Math.min(1, (mag - 0.55) / 0.45));
              pos.run += (runTarget - pos.run) * Math.min(1, dt * 7);
            } else {
              pos.run = 0;
            }
            const sp = mounted
              ? (mag <= 0.6 ? 92 + 104 * mag : 154 + ((mag - 0.6) / 0.4) * 131)
              : HERO_WALK_SPEED;
            const [stepX, stepY] = DIR_VECTOR[moveDir];
            /* empurrando na diagonal (joystick ou duas teclas), o
               componente de lado vira deslizamento ao longo da parede */
            const otherKey = movementKeysRef.current.find((key) => key !== lastKey);
            const otherVec = otherKey ? DIR_VECTOR[KEY_DIR[otherKey] ?? moveDir] : null;
            const slideHint = keyDir
              ? (otherVec ? -stepY * otherVec[0] + stepX * otherVec[1] : 0)
              : -stepY * joyRef.current.x + stepX * joyRef.current.y;
            /* passinhos com colisão conferida: bate na parede e
               desliza de lado, sem atravessar */
            moveEntity(pos, stepX * sp * dt, stepY * sp * dt, areaId, slideHint, true, bodyBlockedFor(pos, areaId));
            pos.dir = moveDir;
          } else if (!mounted) {
            pos.run = 0;
          } else if (!autoDir) {
            pos.run += (0 - pos.run) * Math.min(1, dt * 9);
          }
          /* andar livre/clique: a fase sai do deslocamento real
             deste quadro (colisão pode ter segurado ou deslizado
             de lado) — empurrando parede sem sair do lugar é
             Idle virado + pushing, nunca andar no lugar */
          const freeTraveled = Math.hypot(pos.x - freeStartX, pos.y - freeStartY);
          pos.walkDist += freeTraveled;
          pos.frame = walkPhaseFromDistance(pos.walkDist);
          pos.moving = freeTraveled > 0.0001;
          pos.pushing = !pos.moving && (moveDir !== null || autoDir !== null);
          pos.state = pos.moving ? "walk" : "idle";
        }
        /* Cauã jr seguindo o herói com atraso natural: anda somente
           nas quatro direções, contorna casas/árvores um eixo de cada
           vez e teleporta para perto se ficar muito longe ou preso.
           Ele nunca bloqueia NPC, porta ou missão (sem colisão com o
           herói). */
        if (companionActiveRef.current) {
          const comp = companionRef.current;
          const hNow = heroRef.current;
          // recuperação lenta fora de batalha
          if (hNow && companionHpRef.current < companionMaxHp(hNow.level) && now > comp.nextRegenAt) {
            comp.nextRegenAt = now + 3000;
            const healed = Math.min(companionMaxHp(hNow.level), companionHpRef.current + 2);
            companionHpRef.current = healed;
            setCompanionHp(healed);
          }
          if (gridOn() && !companionWaitingRef.current) {
            /* Cauã jr por bloco: segue bloco a bloco e para no bloco
               vizinho do herói (não entra no bloco dele nem de
               monstro); longe ou preso, teleporta para um bloco
               livre ao redor do herói */
            if (comp.step && !gridStepValid(comp, comp.step, areaId)) comp.step = null;
            if (!comp.step) snapEntityToTile(comp, areaId, monsterTileBlocked(areaId));
            const teleportNearTile = () => {
              const heroTile = tileOf(pos.x, pos.y, areaId);
              const candidates: { x: number; y: number; d: number }[] = [];
              for (let dj = -3; dj <= 3; dj++) {
                for (let di = -3; di <= 3; di++) {
                  if (di === 0 && dj === 0) continue;
                  const cx = heroTile.x + di * tileSizeForArea(areaId);
                  const cy = heroTile.y + dj * tileSizeForArea(areaId);
                  candidates.push({
                    x: cx, y: cy,
                    d: Math.hypot(cx - (pos.x - 80), cy - (pos.y + 40)),
                  });
                }
              }
              candidates.sort((a, b) => a.d - b.d);
              for (const c of candidates) {
                if (!tileCenterFree(c.x, c.y, areaId, monsterTileBlocked(areaId))) continue;
                if (heroTileBlocked(c.x, c.y)) continue;
                comp.x = c.x; comp.y = c.y;
                comp.step = null;
                comp.stuckFor = 0;
                return;
              }
            };
            /* em combate por bloco, Cauã jr não fica só atrás do
               herói: ele procura um bloco vizinho livre do mob
               alvo atual e para virado para ele, para bater do
               bloco vizinho igual ao herói */
            const combatMob = companionHpRef.current > 0
              ? monstersRef.current.find((m) =>
                m.id === combatRef.current.targetId && m.alive && m.area === areaId)
              : undefined;
            let goalX = pos.x; let goalY = pos.y; let goalIsMob = false;
            if (combatMob) {
              const mobTile = tileOf(combatMob.x, combatMob.y, areaId);
              const spots = (["up", "down", "left", "right"] as Dir[])
                .map((d) => {
                  const [vx, vy] = DIR_VECTOR[d];
                  return { x: mobTile.x + vx * tileSizeForArea(areaId), y: mobTile.y + vy * tileSizeForArea(areaId) };
                })
                .sort((a, b) =>
                  Math.hypot(a.x - comp.x, a.y - comp.y)
                  - Math.hypot(b.x - comp.x, b.y - comp.y));
              for (const spot of spots) {
                if (!tileCenterFree(spot.x, spot.y, areaId, monsterTileBlocked(areaId))) continue;
                if (heroTileBlocked(spot.x, spot.y)) continue;
                goalX = spot.x; goalY = spot.y; goalIsMob = true;
                break;
              }
            }
            let remaining = dt;
            comp.moving = false;
            const compWasIdle = !comp.step;
            let compWalkAligned = false;
            while (remaining > 0.0001) {
              const dx = goalX - comp.x; const dy = goalY - comp.y;
              const dist = Math.hypot(dx, dy);
              const heroDist = Math.hypot(pos.x - comp.x, pos.y - comp.y);
              if (!comp.step && heroDist > 560) {
                teleportNearTile();
                break;
              }
              if (!comp.step) {
                if (goalIsMob ? dist <= 8 : dist <= tileSizeForArea(areaId) + 8) {
                  comp.stuckFor = 0;
                  if (goalIsMob && combatMob) {
                    comp.dir = cardinalDirsToward(
                      combatMob.x - comp.x, combatMob.y - comp.y, comp.dir)[0] ?? comp.dir;
                  } else if (dist > 18) {
                    comp.dir = cardinalDirsToward(dx, dy, comp.dir)[0] ?? comp.dir;
                  }
                  break;
                }
                const speed = mounted
                  ? Math.max(190, Math.min(340, 182 + (dist - 60) * 1.15))
                  : Math.max(99, Math.min(178, 94 + (dist - 60) * 0.62));
                const toward = cardinalDirsToward(dx, dy, comp.dir);
                const primary = toward[0] ?? "down";
                const secondary = toward[1] ?? "down";
                const candidates: Dir[] = [
                  primary, secondary,
                  OPPOSITE_DIR[secondary], OPPOSITE_DIR[primary],
                ];
                let started = false;
                for (const [index, candidate] of candidates.entries()) {
                  const [vx, vy] = DIR_VECTOR[candidate];
                  const toX = comp.x + vx * tileSizeForArea(areaId);
                  const toY = comp.y + vy * tileSizeForArea(areaId);
                  const blocked = (x: number, y: number) =>
                    monsterTileBlocked(areaId)(x, y) || heroTileBlocked(x, y);
                  if (!tileStepFree(comp.x, comp.y, toX, toY, areaId, blocked)) continue;
                  if (compWasIdle && !compWalkAligned) {
                    comp.walkDist = alignWalkDistance(comp.walkDist);
                    compWalkAligned = true;
                  }
                  comp.step = { toX, toY, dir: candidate, speed };
                  comp.dir = candidate;
                  comp.stuckFor = index >= 2 ? comp.stuckFor + remaining : 0;
                  started = true;
                  break;
                }
                if (!started) {
                  comp.stuckFor += remaining;
                  if (comp.stuckFor > 1.3 && dist > 110) teleportNearTile();
                  break;
                }
                if (comp.stuckFor > 1.6 && dist > 110) {
                  teleportNearTile();
                  break;
                }
              }
              const step = comp.step;
              if (!step) break;
              const distNow = Math.hypot(pos.x - comp.x, pos.y - comp.y);
              step.speed = mounted
                ? Math.max(190, Math.min(340, 182 + (distNow - 60) * 1.15))
                : Math.max(99, Math.min(178, 94 + (distNow - 60) * 0.62));
              const compBeforeX = comp.x;
              const compBeforeY = comp.y;
              remaining = advanceGridStep(comp, step, remaining);
              const compTraveled = Math.hypot(
                comp.x - compBeforeX, comp.y - compBeforeY);
              comp.walkDist += compTraveled;
              comp.frame = walkPhaseFromDistance(comp.walkDist);
              if (compTraveled > 0.0001 || comp.step) comp.moving = true;
              if (comp.x === step.toX && comp.y === step.toY) comp.step = null;
            }
            if (pos.moving && now > comp.nextSpeechAt && now > comp.speechUntil) {
              sayCompanion(COMPANION_IDLE_LINES[Math.floor(Math.random() * COMPANION_IDLE_LINES.length)] ?? "Bora, cara!");
            }
          } else if (!companionWaitingRef.current) {
            const teleportNear = () => {
              const offsets: [number, number][] = [[-72, 28], [72, 28], [-72, -42], [72, -42], [0, 84], [0, -84], [-96, 0], [96, 0]];
              for (const [ox, oy] of offsets) {
                if (!collides(pos.x + ox, pos.y + oy, areaId)) {
                  comp.x = pos.x + ox; comp.y = pos.y + oy;
                  comp.stuckFor = 0;
                  return;
                }
              }
              const compSafe = nearestFreePoint(pos.x - 72, pos.y + 28, areaId);
              comp.x = compSafe.x; comp.y = compSafe.y; comp.stuckFor = 0;
            };
            const dx = pos.x - comp.x; const dy = pos.y - comp.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 560) {
              teleportNear();
              comp.moving = false;
            } else {
              const freeCompX = comp.x;
              const freeCompY = comp.y;
              if (!comp.moving) comp.walkDist = alignWalkDistance(comp.walkDist);
              const startAt = comp.moving ? 64 : 84;
              if (dist > startAt) {
                /* Cauã jr acompanha o ritmo novo do herói: a pé
                   ~20% mais devagar como ele; montado, acelera
                   para não ficar para trás da Raposa de Fogo */
                const speed = mounted
                  ? Math.max(190, Math.min(340, 182 + (dist - 60) * 1.15))
                  : Math.max(99, Math.min(178, 94 + (dist - 60) * 0.62));
                const toward = cardinalDirsToward(dx, dy, comp.dir);
                const primary = toward[0] ?? "down";
                const secondary = toward[1] ?? "down";
                /* Primeiro tenta aproximar pelo eixo travado/dominante,
                   depois pelo outro eixo; só então faz um desvio
                   cardinal. Um eixo só por quadro, nunca diagonal. */
                const candidates: Dir[] = [
                  primary,
                  secondary,
                  OPPOSITE_DIR[secondary],
                  OPPOSITE_DIR[primary],
                ];
                let moved = false;
                let detouring = false;
                for (const [index, candidate] of candidates.entries()) {
                  const [stepDirX, stepDirY] = DIR_VECTOR[candidate];
                  const axisDistance = stepDirX !== 0 ? Math.abs(dx) : Math.abs(dy);
                  const step = index < 2
                    ? Math.min(speed * dt, axisDistance)
                    : speed * dt;
                  if (step <= 0.01) continue;
                  if (moveEntity(comp, stepDirX * step, stepDirY * step, areaId, 0, false, bodyBlockedFor(comp, areaId)) <= 0) continue;
                  comp.dir = candidate;
                  moved = true;
                  detouring = index >= 2;
                  break;
                }
                comp.moving = moved;
                if (moved) {
                  /* fase pela distância real do passo (moveEntity
                     pode deslizar de lado na parede) */
                  comp.walkDist += Math.hypot(comp.x - freeCompX, comp.y - freeCompY);
                  comp.frame = walkPhaseFromDistance(comp.walkDist);
                  comp.stuckFor = detouring ? comp.stuckFor + dt : 0;
                  if (comp.stuckFor > 1.6 && dist > 110) teleportNear();
                } else {
                  comp.stuckFor += dt;
                  if (comp.stuckFor > 1.3 && dist > 110) teleportNear();
                }
              } else {
                comp.moving = false;
                comp.stuckFor = 0;
                if (dist > 18) {
                  comp.dir = cardinalDirsToward(dx, dy, comp.dir)[0] ?? comp.dir;
                }
              }
            }
            // falinha de vez em quando andando, sem poluir a tela
            if (pos.moving && now > comp.nextSpeechAt && now > comp.speechUntil) {
              sayCompanion(COMPANION_IDLE_LINES[Math.floor(Math.random() * COMPANION_IDLE_LINES.length)] ?? "Bora, cara!");
            }
          } else {
            /* esperando: termina o bloco atual e para alinhado */
            if (gridOn() && comp.step && gridStepValid(comp, comp.step)) {
              const waitX = comp.x;
              const waitY = comp.y;
              advanceGridStep(comp, comp.step, dt);
              comp.walkDist += Math.hypot(comp.x - waitX, comp.y - waitY);
              comp.frame = walkPhaseFromDistance(comp.walkDist);
              if (comp.x === comp.step.toX && comp.y === comp.step.toY) comp.step = null;
              comp.moving = comp.step !== null;
            } else {
              comp.step = null;
              companionRef.current.moving = false;
            }
          }
        }
        /* monstros vagando e perseguindo o herói perto */
        for (const m of monstersRef.current) {
          if (m.area !== areaId) continue;
          if (!m.alive) {
            if (now > m.respawnAt && !MONSTERS[m.type].boss) {
              m.alive = true; m.x = m.hx; m.y = m.hy;
              m.hp = m.maxHp; m.nextAttackAt = 0; m.attackUntil = 0; m.hurtUntil = 0; m.attackStartedAt = 0; m.diedAt = 0;
              m.vx = 0; m.vy = 0; m.chaseDir = null; m.step = null;
              m.dir = m.type === "guardiao" || m.type === "fantasma-oeste" || isVampiro(m) || isFlorestaWolf(m) ? "down" : "right"; m.moveDir = "down";
            }
            continue;
          }
          m.timer -= dt;
          if (m.timer <= 0) {
            m.timer = rand(1.2, 3);
            if (Math.random() < 0.35) { m.vx = 0; m.vy = 0; }
            else {
              const dirs: Dir[] = ["up", "down", "left", "right"];
              const wanderDir = dirs[irand(0, dirs.length - 1)] ?? "down";
              /* o golem da caverna é pesado: vaga devagar e não
                 persegue, como o chefão da caverna */
              const sp = m.type === "guardiao" ? 30
                : MONSTERS[m.type].boss || m.type === "golem-mamaco" ? 16
                : m.type === "golem-pedra" ? 22
                : m.type === "morcego-caverna" ? 52
                : m.type === "lobo-cristalino" ? 46
                : m.type === "aranha-pedras" ? 44
                : m.type === "fantasma-oeste" ? 46
                : isVampiro(m) ? 48
                : m.type === "lodo-cristalino" ? 38 : 42;
              const [wanderX, wanderY] = DIR_VECTOR[wanderDir];
              /* vagar é um eixo só por vez (vx ou vy, nunca os
                 dois): o lobo da Floresta só anda nas quatro
                 direções cardeais, com o sprite virado para a
                 direção do passo desde o primeiro quadro */
              m.vx = wanderX * sp;
              m.vy = wanderY * sp;
              m.moveDir = wanderDir;
              if (isFlorestaWolf(m)) m.dir = wanderDir;
            }
          }
          // persegue de leve se o herói estiver perto (chefão não),
          // só nas quatro direções: eixo dominante travado até
          // alinhar ou o outro passar com folga, sem diagonal
          // nem tremor perto dos 45°
          const distHero = Math.hypot(pos.x - m.x, pos.y - m.y);
          /* por bloco: mob só para de perseguir quando está num
             bloco vizinho cardinal do herói, qualquer lado (aí
             vira para ele, pronto para morder); na diagonal ou
             mais longe, continua aproximando sem bater.
             Chefão/golem que não persegue morde se o herói parar
             em qualquer bloco vizinho dele, virando para ele. */
          const cardinalAdj = gridOn() && cardinalAdjacentTile(m.x, m.y, pos.x, pos.y, areaId);
          /* lobo da Floresta fareja de longe (230) e vem atrás */
          const chasing = !MONSTERS[m.type].boss && m.type !== "golem-mamaco"
            && distHero < (m.type === "guardiao" ? 210 : isFlorestaWolf(m) ? 230 : 150)
            && (gridOn() ? !cardinalAdj : distHero > monsterRangeFor(m) - 4);
          if (gridOn() ? cardinalAdj : distHero <= monsterRangeFor(m)) {
            /* chegou no alcance da mordida: para de andar, vira
               para o herói (nas quatro direções quem tem quadro)
               e morde no intervalo dele — sem vagar para longe
               no meio da luta nem ficar só andando em volta.
               Parar antes do alcance deixaria o lobo plantado
               fora da mordida apanhando de graça. O lobo encara
               pelo eixo dominante puro, para o avanço da mordida
               sair só numa direção cardinal. */
            m.vx = 0; m.vy = 0; m.chaseDir = null;
            m.timer = Math.max(m.timer, 0.5);
            const faceDir = (isFlorestaWolf(m)
              ? dominantCardinalDirs(pos.x - m.x, pos.y - m.y)
              : cardinalDirsToward(pos.x - m.x, pos.y - m.y, m.moveDir))[0] ?? m.dir;
            m.moveDir = faceDir;
            if (faceDir === "left" || faceDir === "right" || monsterFacesAllDirs(m)) m.dir = faceDir;
          } else if (chasing) {
            /* lobo da Floresta: começa pelo eixo dominante e
               trava nele até alinhar com o herói (wolfChaseDirs),
               andando em L — uma direção cardinal por vez, sem
               diagonal e sem escadinha. Os outros mobs seguem
               com a trava curta de sempre. */
            const chaseDir = (isFlorestaWolf(m)
              ? wolfChaseDirs(pos.x - m.x, pos.y - m.y, m.chaseDir)
              : cardinalDirsToward(pos.x - m.x, pos.y - m.y, m.moveDir))[0] ?? "down";
            if (isFlorestaWolf(m)) { m.chaseDir = chaseDir; m.dir = chaseDir; }
            const [chaseX, chaseY] = DIR_VECTOR[chaseDir];
            /* Golem de Pedra é pesado: persegue de leve, devagar;
               morcego voa rápido atrás, lobo e aranha vêm logo
               atrás, lodo se arrasta */
            const chaseSp = m.type === "guardiao" ? 52
              : m.type === "golem-pedra" ? 38
              : m.type === "morcego-caverna" ? 72
              : m.type === "lobo-cristalino" ? 64
              : m.type === "aranha-pedras" ? 60
              : isFlorestaWolf(m) ? 84
              : m.type === "fantasma-oeste" ? 64
              : isVampiro(m) ? 66
              : m.type === "lodo-cristalino" ? 54 : 58;
            m.vx = chaseX * chaseSp;
            m.vy = chaseY * chaseSp;
            m.moveDir = chaseDir;
          } else if (isFlorestaWolf(m)) {
            /* saiu do faro: solta a
               trava para a próxima perseguição começar de novo
               pelo eixo dominante */
            m.chaseDir = null;
          }
          /* garantia do lobo da Floresta: velocidade num eixo só.
             Se algum caminho futuro somar vx e vy, fica só o
             componente dominante e o sprite acompanha esse eixo. */
          if (isFlorestaWolf(m) && m.vx !== 0 && m.vy !== 0) {
            if (Math.abs(m.vx) >= Math.abs(m.vy)) m.vy = 0;
            else m.vx = 0;
            m.moveDir = dirFromVector(m.vx, m.vy);
            m.dir = m.moveDir;
            if (chasing) m.chaseDir = m.moveDir;
          }
          const monsterSpeed = Math.hypot(m.vx, m.vy);
          if (gridOn()) {
            /* monstro por bloco: a decisão (vagar/perseguir/parar no
               alcance) é a mesma de cima; só o andar vira passo de
               bloco a bloco, sem entrar no bloco do herói, do Cauã
               jr, de NPC ou de outro monstro, e sem sair do
               território dele */
            if (m.step && !gridStepValid(m, m.step, areaId)) m.step = null;
            const tileBlocked = (x: number, y: number) =>
              monsterTileBlocked(areaId, m.id)(x, y)
              || heroTileBlocked(x, y)
              || companionTileBlocked(x, y)
              || npcTileBlocked(areaId)(x, y)
              || (areaId === "vilarejo" && vilarejoInsideFence(x, y));
            if (!m.step) snapEntityToTile(m, areaId, tileBlocked);
            let remaining = dt;
            while (remaining > 0.0001) {
              if (!m.step) {
                if (monsterSpeed <= 0) break;
                const attempts: Dir[] = [m.moveDir];
                if (chasing) {
                  const secondary = (isFlorestaWolf(m)
                    ? wolfChaseDirs(pos.x - m.x, pos.y - m.y, m.chaseDir)
                    : cardinalDirsToward(pos.x - m.x, pos.y - m.y, m.moveDir))[1];
                  if (secondary && secondary !== attempts[0]) attempts.push(secondary);
                }
                let started = false;
                for (const attempt of attempts) {
                  const [vx, vy] = DIR_VECTOR[attempt];
                  const toX = m.x + vx * tileSizeForArea(areaId);
                  const toY = m.y + vy * tileSizeForArea(areaId);
                  if (Math.hypot(toX - m.hx, toY - m.hy)
                    >= (m.type === "guardiao" ? 130 : isMasmorra(areaId) ? 100 : 190)) continue;
                  if (!tileStepFree(m.x, m.y, toX, toY, areaId, tileBlocked)) continue;
                  m.step = { toX, toY, dir: attempt, speed: monsterSpeed };
                  m.moveDir = attempt;
                  if (attempt === "left" || attempt === "right" || monsterFacesAllDirs(m)) m.dir = attempt;
                  if (isFlorestaWolf(m)) {
                    m.dir = attempt;
                    if (chasing) m.chaseDir = attempt;
                  }
                  started = true;
                  break;
                }
                if (!started) {
                  if (chasing) { m.vx = 0; m.vy = 0; }
                  else {
                    m.vx = -m.vx; m.vy = -m.vy;
                    m.moveDir = OPPOSITE_DIR[m.moveDir];
                    if (m.moveDir === "left" || m.moveDir === "right" || monsterFacesAllDirs(m)) m.dir = m.moveDir;
                  }
                  break;
                }
              }
              const step = m.step;
              if (!step) break;
              if (monsterSpeed > 0) step.speed = monsterSpeed;
              remaining = advanceGridStep(m, step, remaining);
              if (m.x === step.toX && m.y === step.toY) m.step = null;
            }
          } else if (monsterSpeed > 0) {
            const attempts: Dir[] = [m.moveDir];
            if (chasing) {
              /* segundo eixo só entra se o travado bater em algo
                 (árvore, corpo, limite do território); um eixo
                 por quadro, nunca os dois somados */
              const secondary = (isFlorestaWolf(m)
                ? wolfChaseDirs(pos.x - m.x, pos.y - m.y, m.chaseDir)
                : cardinalDirsToward(pos.x - m.x, pos.y - m.y, m.moveDir))[1];
              if (secondary && secondary !== attempts[0]) attempts.push(secondary);
            }
            let moved = false;
            for (const attempt of attempts) {
              const [stepDirX, stepDirY] = DIR_VECTOR[attempt];
              const axisDistance = stepDirX !== 0
                ? Math.abs(pos.x - m.x)
                : Math.abs(pos.y - m.y);
              const step = chasing
                ? Math.min(monsterSpeed * dt, axisDistance)
                : monsterSpeed * dt;
              if (step <= 0.01) continue;
              const nx = m.x + stepDirX * step;
              const ny = m.y + stepDirY * step;
              if (Math.hypot(nx - m.hx, ny - m.hy) >= (m.type === "guardiao" ? 130 : isMasmorra(areaId) ? 100 : 190)) continue;
              /* estrito em cruz: bater não desliza de lado */
              if (moveEntity(m, stepDirX * step, stepDirY * step, areaId, 0, false, monsterMoveBlocked(m, areaId)) <= 0) continue;
              m.moveDir = attempt;
              /* sprite olha para onde anda: quem tem quadros nas
                 quatro direções (masmorra, Guardião, lobo cinza da
                 Floresta) desce de frente e sobe de costas; os de
                 folha só de lado/frente viram no eixo horizontal e
                 mantêm o último lado subindo/descendo */
              if (attempt === "left" || attempt === "right" || monsterFacesAllDirs(m)) m.dir = attempt;
              /* lobo desviou pelo outro eixo: a trava passa para
                 ele e o sprite vira junto, sem alternar quadro a
                 quadro em volta do obstáculo */
              if (isFlorestaWolf(m)) {
                m.dir = attempt;
                if (chasing) m.chaseDir = attempt;
              }
              moved = true;
              break;
            }
            if (!moved) {
              if (chasing) { m.vx = 0; m.vy = 0; }
              else {
                m.vx = -m.vx; m.vy = -m.vy;
                m.moveDir = OPPOSITE_DIR[m.moveDir];
                if (m.moveDir === "left" || m.moveDir === "right" || monsterFacesAllDirs(m)) m.dir = m.moveDir;
              }
            }
          }
          /* encostar não abre tela nenhuma: a luta é automática no
             próprio mapa (combatStep, abaixo) e o corpo do mob é
             sólido, então ninguém atravessa ninguém */
        }
        /* galinhas ciscando na praça/quintais: bicam, pausam, andam
           alguns passinhos, viram de direção e fogem se o herói chegar
           perto — sempre dentro do quintal, sem atravessar casas/árvores */
        if (areaId === "vila" || areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
          if (chickensRef.current.length === 0) chickensRef.current = freshChickens();
          const chickenBlocked = (c: ChickenEnt, x: number, y: number) =>
            x < c.zone[0] || x > c.zone[2] || y < c.zone[1] || y > c.zone[3] ||
            collides(x, y, c.area);
          for (const c of chickensRef.current) {
            if (c.area !== areaId) continue;
            if (gridOn()) {
              if (c.step && !gridStepValid(c, c.step)) c.step = null;
              if (!c.step) {
                snapEntityToTile(c, areaId, (x, y) =>
                  x < c.zone[0] || x > c.zone[2] || y < c.zone[1] || y > c.zone[3]
                  || chickensRef.current.some((o) => o !== c && o.area === areaId
                    && (sameTile(x, y, o.x, o.y)
                      || (o.step !== null && sameTile(x, y, o.step.toX, o.step.toY)))));
              }
            }
            c.phase += dt;
            c.timer -= dt;
            c.fleeCd -= dt;
            /* um eixo só por quadro: andar/fugir e se afastar das
               outras nunca somam no mesmo quadro (era diagonal) */
            let movedThisFrame = false;
            const distHero = Math.hypot(pos.x - c.x, pos.y - c.y);
            if (distHero < (gridOn() ? TILE_SIZE + 8 : 44) && c.fleeCd <= 0 && c.state !== "flee") {
              c.state = "flee"; c.phase = 0; c.timer = rand(0.45, 0.7);
              c.cluckUntil = now + 900;
              const fleeDir = cardinalDirsToward(c.x - pos.x, c.y - pos.y, c.moveDir)[0] ?? "down";
              const [fleeX, fleeY] = DIR_VECTOR[fleeDir];
              c.tx = gridOn() ? tileSnap(c.x + fleeX * 120) : c.x + fleeX * 130;
              c.ty = gridOn() ? tileSnap(c.y + fleeY * 120) : c.y + fleeY * 130;
              c.moveDir = fleeDir;
            }
            if (c.state === "peck" && c.timer <= 0) {
              c.state = "pause"; c.phase = 0; c.timer = rand(0.7, 1.7);
              if (Math.random() < 0.45) {
                c.dir = c.dir === 1 ? -1 : 1;
                c.moveDir = c.dir === 1 ? "right" : "left";
              }
            } else if (c.state === "pause" && c.timer <= 0) {
              // escolhe um pontinho do quintal para andar até lá
              let found = false;
              for (let tries = 0; tries < 14 && !found; tries++) {
                const tx = rand(c.zone[0] + 16, c.zone[2] - 16);
                const ty = rand(c.zone[1] + 12, c.zone[3] - 8);
                const d = Math.hypot(tx - c.x, ty - c.y);
                if (d > 34 && d < 120 && !chickenBlocked(c, tx, ty)) {
                  c.tx = gridOn() ? tileSnap(tx) : tx;
                  c.ty = gridOn() ? tileSnap(ty) : ty;
                  found = true;
                }
              }
              if (found) { c.state = "walk"; c.phase = 0; c.timer = 6; }
              else { c.state = "peck"; c.phase = 0; c.timer = rand(1.4, 2.8); }
            } else if ((c.state === "walk" || c.state === "flee")) {
              const dx = c.tx - c.x; const dy = c.ty - c.y;
              const d = Math.hypot(dx, dy);
              const sp = c.state === "flee" ? 118 : 36;
              if (gridOn()) {
                /* galinha por bloco: desliza bloco a bloco dentro do
                   quintal, sem entrar no bloco de outra galinha */
                let remaining = dt;
                while (remaining > 0.0001) {
                  if (!c.step) {
                    if (sameTile(c.x, c.y, c.tx, c.ty) || c.timer <= 0) {
                      c.state = "peck"; c.phase = 0; c.timer = rand(1.5, 3);
                      c.fleeCd = Math.max(c.fleeCd, 0.35);
                      break;
                    }
                    let started = false;
                    for (const attempt of cardinalDirsToward(c.tx - c.x, c.ty - c.y, c.moveDir)) {
                      const [vx, vy] = DIR_VECTOR[attempt];
                      const toX = c.x + vx * TILE_SIZE;
                      const toY = c.y + vy * TILE_SIZE;
                      if (toX < c.zone[0] || toX > c.zone[2]
                        || toY < c.zone[1] || toY > c.zone[3]) continue;
                      const otherTile = (x: number, y: number) =>
                        chickensRef.current.some((o) => o !== c && o.area === areaId
                          && (sameTile(x, y, o.x, o.y)
                            || (o.step !== null && sameTile(x, y, o.step.toX, o.step.toY))));
                      if (!tileStepFree(c.x, c.y, toX, toY, areaId, otherTile)) continue;
                      c.step = { toX, toY, dir: attempt, speed: sp };
                      c.moveDir = attempt;
                      if (attempt === "left") c.dir = -1;
                      if (attempt === "right") c.dir = 1;
                      started = true;
                      break;
                    }
                    if (!started) {
                      c.state = "peck"; c.phase = 0; c.timer = rand(1.2, 2.4);
                      c.fleeCd = Math.max(c.fleeCd, 0.5);
                      break;
                    }
                  }
                  const step = c.step;
                  if (!step) break;
                  step.speed = sp;
                  movedThisFrame = true;
                  remaining = advanceGridStep(c, step, remaining);
                  if (c.x === step.toX && c.y === step.toY) c.step = null;
                }
              } else if (d < 7 || c.timer <= 0) {
                c.state = "peck"; c.phase = 0; c.timer = rand(1.5, 3);
                if (c.state === "peck") c.fleeCd = Math.max(c.fleeCd, 0.35);
              } else {
                let moved = false;
                for (const attempt of cardinalDirsToward(dx, dy, c.moveDir)) {
                  const [stepDirX, stepDirY] = DIR_VECTOR[attempt];
                  const axisDistance = stepDirX !== 0 ? Math.abs(dx) : Math.abs(dy);
                  const step = Math.min(sp * dt, axisDistance);
                  if (step <= 0.01) continue;
                  const nx = c.x + stepDirX * step;
                  const ny = c.y + stepDirY * step;
                  if (chickenBlocked(c, nx, ny)) continue;
                  c.x = nx;
                  c.y = ny;
                  c.moveDir = attempt;
                  if (attempt === "left") c.dir = -1;
                  if (attempt === "right") c.dir = 1;
                  moved = true;
                  movedThisFrame = true;
                  break;
                }
                if (!moved) {
                  // bateu em casa/árvore/borda do quintal: para e cisca
                  c.state = "peck"; c.phase = 0; c.timer = rand(1.2, 2.4);
                  c.fleeCd = Math.max(c.fleeCd, 0.5);
                }
              }
            }
            // não gruda nas outras galinhas: um passinho cardinal
            // só, e nunca somado ao andar/fugir do mesmo quadro
            if (!movedThisFrame && !gridOn()) {
              for (const other of chickensRef.current) {
                if (other.area !== c.area) continue;
                if (other === c) continue;
                const dx = c.x - other.x; const dy = c.y - other.y;
                const d = Math.hypot(dx, dy);
                if (d > 0.01 && d < 25) {
                  for (const attempt of cardinalDirsToward(dx, dy, c.moveDir)) {
                    const [stepDirX, stepDirY] = DIR_VECTOR[attempt];
                    const nx = c.x + stepDirX * 22 * dt;
                    const ny = c.y + stepDirY * 22 * dt;
                    if (chickenBlocked(c, nx, ny)) continue;
                    c.x = nx;
                    c.y = ny;
                    c.moveDir = attempt;
                    if (attempt === "left") c.dir = -1;
                    if (attempt === "right") c.dir = 1;
                    movedThisFrame = true;
                    break;
                  }
                  if (movedThisFrame) break;
                }
              }
            }
          }
        }
        /* NPCs passeando perto do lugar deles, com os quadros de
           andar da folha nas quatro direções; herói perto = para e
           olha para ele, acessível para conversar/loja/missão */
        if (areaId === "vila" || areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
          if (npcsRef.current.length === 0) npcsRef.current = freshNpcs();
          for (const npc of npcsRef.current) {
            if (npc.area !== areaId) continue;
            if (gridOn()) {
              if (npc.step && !gridStepValid(npc, npc.step)) npc.step = null;
              if (!npc.step) {
                snapEntityToTile(npc, areaId, (x, y) =>
                  x < npc.zone[0] || x > npc.zone[2]
                  || y < npc.zone[1] || y > npc.zone[3]
                  || monsterTileBlocked(areaId)(x, y));
              }
            }
            const distHero = Math.hypot(pos.x - npc.x, pos.y - npc.y);
            if (distHero < 98) {
              /* herói perto: termina o bloco atual, para alinhado e
                 olha para ele, acessível para conversar */
              if (gridOn() && npc.step) {
                const npcBeforeX = npc.x;
                const npcBeforeY = npc.y;
                advanceGridStep(npc, npc.step, dt);
                npc.walkDist += Math.hypot(npc.x - npcBeforeX, npc.y - npcBeforeY);
                npc.frame = walkPhaseFromDistance(npc.walkDist);
                if (npc.x === npc.step.toX && npc.y === npc.step.toY) npc.step = null;
                npc.moving = npc.step !== null;
              } else {
                npc.moving = false;
                if (distHero > 18) npc.dir = cardinalDirsToward(pos.x - npc.x, pos.y - npc.y, npc.dir)[0] ?? npc.dir;
              }
              continue;
            }
            npc.timer -= dt;
            if (!npc.moving) {
              if (npc.timer > 0) continue;
              let found = false;
              for (let tries = 0; tries < 14 && !found; tries++) {
                const tx = rand(npc.zone[0] + 14, npc.zone[2] - 14);
                const ty = rand(npc.zone[1] + 12, npc.zone[3] - 8);
                const d = Math.hypot(tx - npc.x, ty - npc.y);
                if (d > 42 && d < 125 && !collides(tx, ty, npc.area)) {
                  npc.tx = gridOn() ? tileSnap(tx) : tx;
                  npc.ty = gridOn() ? tileSnap(ty) : ty;
                  found = true;
                }
              }
              if (found) {
                npc.walkDist = alignWalkDistance(npc.walkDist);
                npc.moving = true; npc.timer = 7;
              }
              else npc.timer = rand(1.6, 3.2);
              continue;
            }
            const dx = npc.tx - npc.x; const dy = npc.ty - npc.y;
            if (gridOn()) {
              /* NPC por bloco: desliza bloco a bloco na zona dele,
                 sem entrar no bloco de monstro */
              let remaining = dt;
              while (remaining > 0.0001) {
                if (!npc.step) {
                  if (sameTile(npc.x, npc.y, npc.tx, npc.ty) || npc.timer <= 0) {
                    npc.moving = false;
                    npc.timer = rand(2.2, 4.6);
                    break;
                  }
                  let started = false;
                  for (const attempt of cardinalDirsToward(npc.tx - npc.x, npc.ty - npc.y, npc.dir)) {
                    const [vx, vy] = DIR_VECTOR[attempt];
                    const toX = npc.x + vx * TILE_SIZE;
                    const toY = npc.y + vy * TILE_SIZE;
                    if (toX < npc.zone[0] || toX > npc.zone[2]
                      || toY < npc.zone[1] || toY > npc.zone[3]) continue;
                    if (!tileStepFree(npc.x, npc.y, toX, toY, areaId, monsterTileBlocked(areaId))) continue;
                    npc.step = { toX, toY, dir: attempt, speed: npc.speed };
                    npc.dir = attempt;
                    started = true;
                    break;
                  }
                  if (!started) {
                    npc.moving = false;
                    npc.timer = rand(1.4, 2.8);
                    break;
                  }
                }
                const step = npc.step;
                if (!step) break;
                const npcBeforeX = npc.x;
                const npcBeforeY = npc.y;
                remaining = advanceGridStep(npc, step, remaining);
                npc.walkDist += Math.hypot(npc.x - npcBeforeX, npc.y - npcBeforeY);
                npc.frame = walkPhaseFromDistance(npc.walkDist);
                if (npc.x === step.toX && npc.y === step.toY) npc.step = null;
              }
              continue;
            }
            if (Math.hypot(dx, dy) < 7 || npc.timer <= 0) {
              npc.moving = false;
              npc.timer = rand(2.2, 4.6);
              continue;
            }
            let moved = false;
            const npcFreeX = npc.x;
            const npcFreeY = npc.y;
            /* eixo travado: anda em cruz até o pontinho, sprite
               sempre olhando para a direção do passo */
            for (const attempt of cardinalDirsToward(dx, dy, npc.dir)) {
              const [stepDirX, stepDirY] = DIR_VECTOR[attempt];
              const axisDistance = stepDirX !== 0 ? Math.abs(dx) : Math.abs(dy);
              const step = Math.min(npc.speed * dt, axisDistance);
              if (step <= 0.01) continue;
              const nx = npc.x + stepDirX * step;
              const ny = npc.y + stepDirY * step;
              if (nx < npc.zone[0] || nx > npc.zone[2] || ny < npc.zone[1] || ny > npc.zone[3]) continue;
              if (collides(nx, ny, npc.area)) continue;
              if (monstersRef.current.some((mm) => mm.alive && mm.area === npc.area
                && Math.hypot(nx - mm.x, ny - mm.y) < monsterBodyRadius(mm) + 12)) continue;
              npc.x = nx;
              npc.y = ny;
              npc.dir = attempt;
              moved = true;
              break;
            }
            if (moved) {
              npc.walkDist += Math.hypot(npc.x - npcFreeX, npc.y - npcFreeY);
              npc.frame = walkPhaseFromDistance(npc.walkDist);
            } else { npc.moving = false; npc.timer = rand(1.4, 2.8); }
          }
        }
        /* segunda quest da Lume: andar por cima da flor no campo
           do Vilarejo da Paz cata ela (só com a quest ativa e se
           ainda falta daquela cor); a flor some e volta a nascer
           no mesmo lugar depois de um tempo */
        if (areaId === "vilarejo" && (progressRef.current.mocaFlowerQuest ?? 0) === 1) {
          const blueNow = Math.min(progressRef.current.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL);
          const yellowNow = Math.min(progressRef.current.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL);
          for (const flower of VILAREJO_FLOWERS) {
            const have = flower.color === "azul" ? blueNow : yellowNow;
            if (have >= MOCA_FLOWER_GOAL) continue;
            const pickedAt = collectedRef.current.get(flower.id);
            if (pickedAt && now - pickedAt <= FLOWER_RESPAWN_MS) continue;
            if (Math.hypot(pos.x - flower.x, pos.y - (flower.y - 8)) > (gridOn() ? 42 : 30)) continue;
            collectedRef.current.set(flower.id, now);
            const blueNext = flower.color === "azul" ? blueNow + 1 : blueNow;
            const yellowNext = flower.color === "amarela" ? yellowNow + 1 : yellowNow;
            setProgress((q) => ({
              ...q,
              mocaBlueFlowers: Math.min(MOCA_FLOWER_GOAL, (q.mocaBlueFlowers ?? 0) + (flower.color === "azul" ? 1 : 0)),
              mocaYellowFlowers: Math.min(MOCA_FLOWER_GOAL, (q.mocaYellowFlowers ?? 0) + (flower.color === "amarela" ? 1 : 0)),
            }));
            playSound(980, 0.09); buzz(22);
            if (blueNext >= MOCA_FLOWER_GOAL && yellowNext >= MOCA_FLOWER_GOAL) {
              showToast(`Flores completas! Entrega pra Lume no Vilarejo da Paz`);
              sayCompanion("Juntamos todas as flores, cara! Bora entregar pra Lume!");
            } else {
              showToast(`+ Flor ${flower.color} · azuis ${blueNext}/${MOCA_FLOWER_GOAL} · amarelas ${yellowNext}/${MOCA_FLOWER_GOAL}`);
            }
            break;
          }
        }
        /* portais */
        if (now > portalCdRef.current) {
          for (const p of AREAS[areaId].portals) {
            if (p.art === "masmorra" || p.art === "portal-azul" || p.art === "portal-vermelho" || p.art === "escada") continue; // entrada/saída andando, portais da masmorra e escada do calabouço, abaixo
            if (Math.hypot(pos.x - p.x, pos.y - p.y) < (gridOn() ? tileSizeForArea(areaId) + 8 : 40)) {
              /* portal do Vilarejo da Paz para a praça bloqueado
                 até completar E entregar a primeira quest da
                 Lume (Mate 20 slimes): aviso claro por etapa,
                 sem teleportar; depois de entregar, libera */
              if (areaId === "vilarejo" && p.to === "vila"
                && (progressRef.current.mocaQuest ?? 0) < 2) {
                portalCdRef.current = now + 3200;
                autoRef.current = null;
                const stage = progressRef.current.mocaQuest ?? 0;
                const kills = Math.min(progressRef.current.mocaSlimes ?? 0, MOCA_SLIME_GOAL);
                showToast(stage === 0
                  ? "Portal bloqueado! Fale com a Lume no Vilarejo da Paz e pegue a primeira quest: Mate 20 slimes. Depois de entregar, o portal para a Vila do Amanhecer libera."
                  : kills >= MOCA_SLIME_GOAL
                    ? `Portal bloqueado! Você já matou os ${MOCA_SLIME_GOAL} slimes — volte à Lume e entregue a quest para liberar o portal para a Vila do Amanhecer.`
                    : `Portal bloqueado! Mate os ${MOCA_SLIME_GOAL} slimes fora do cercado (${kills}/${MOCA_SLIME_GOAL}) e entregue a quest para a Lume. Depois o portal para a Vila do Amanhecer libera.`);
                sayCompanion("Portal trancado, cara! Primeiro a quest da Lume: 20 slimes!", 3600);
                playSound(300);
                break;
              }
              portalCdRef.current = now + 1600;
              autoRef.current = null;
              pos.x = p.tx; pos.y = p.ty;
              setArea(p.to);
              showToast(AREAS[p.to].name);
              if (companionActiveRef.current && !companionWaitingRef.current) {
                const compSpawn = nearestFreePoint(p.tx - 72, p.ty + 28, p.to);
                companionRef.current.x = compSpawn.x;
                companionRef.current.y = compSpawn.y;
                companionRef.current.moving = false;
                companionRef.current.stuckFor = 0;
                window.setTimeout(() => sayCompanion(
                  p.to === "vilarejo" ? "Vilarejo da Paz, onde tudo começa, cara!"
                    : p.to === "vila" ? "De volta pra Vila do Amanhecer, cara!"
                    : p.to === "floresta" ? "Floresta Verde! Fica de olho nos monstros."
                    : p.to === "mamaco" ? "Regiões do Mamaco! Bora explorar, cara!"
                    : "Um salão gótico dentro da caverna... tô contigo, rapaz!",
                ), 450);
              }
              break;
            }
          }
        }
        /* Regiões sem portal (pedido de Cauã): andando até a
           borda esquerda do Vilarejo da Paz, fora do cercado,
           atravessa para a Floresta chegando pela borda
           direita dela, e andando até a borda direita da
           Floresta volta para o vilarejo pela borda esquerda.
           Igualzinho na Vila do Amanhecer (só fase teste):
           borda esquerda atravessa para a Região Oeste (nome
           provisório) chegando pela borda direita dela, e a
           borda direita da Região Oeste volta para a Vila.
           Chega na mesma altura em que saiu, longe da borda de
           volta para não ficar indo e voltando, com o Cauã jr
           junto. Montado continua montado: é campo aberto.
           Por bloco, o último centro de bloco da direita é
           x=1520 (grade de 64 a partir de 48): o gatilho da
           volta usa esse limite, senão empurrar a borda direita
           por bloco nunca atravessava; no andar livre continua
           encostando na borda (MAP_W - 48). */
        const rightEdgeX = gridOn() ? MAP_W - 80 : MAP_W - 48;
        const bottomEdgeY = gridOn() ? MAP_H - 80 : MAP_H - 48;
        /* mapa de bordas: Oeste <-> Aldeia (esquerda/direita),
           Oeste <-> Campos (cima/baixo, pela ramificação
           norte x 500..800) e Aldeia <-> Campos fechando o
           circuito, além das ligações antigas */
        const edgeDest: Partial<Record<AreaId, Partial<Record<Dir, AreaId>>>> = {
          vilarejo: { left: "floresta-paz" },
          "floresta-paz": { right: "vilarejo" },
          vila: { left: "oeste" },
          oeste: { right: "vila", left: "aldeia", up: "campos" },
          aldeia: { right: "oeste", up: "campos" },
          campos: { down: "oeste", left: "aldeia" },
        };
        const edgeTarget = (pos.moving || pos.pushing) && now > portalCdRef.current
          ? edgeDest[areaId]?.[pos.dir] : undefined;
        const atEdge = !!edgeTarget && (
          (pos.dir === "left" && pos.x <= 48)
          || (pos.dir === "right" && pos.x >= rightEdgeX)
          || (pos.dir === "up" && pos.y <= 64
            && (areaId !== "oeste" || (pos.x > 500 && pos.x < 800)))
          || (pos.dir === "down" && pos.y >= bottomEdgeY && pos.x > 500 && pos.x < 800));
        if (edgeTarget && atEdge) {
          const dest = edgeTarget;
          const arrivalX = pos.dir === "left" ? MAP_W - 96
            : pos.dir === "right" ? 96
            : Math.max(90, Math.min(MAP_W - 90, pos.x));
          const arrivalY = pos.dir === "up" ? MAP_H - 96
            : pos.dir === "down" ? 110
            : Math.max(90, Math.min(MAP_H - 90, pos.y));
          const arrival = nearestFreePoint(arrivalX, arrivalY, dest);
          autoRef.current = null;
          heroStepRef.current = null;
          portalCdRef.current = now + 1600;
          pos.x = arrival.x; pos.y = arrival.y;
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(
              arrival.x + (pos.dir === "left" ? -72 : pos.dir === "right" ? 72 : 0),
              arrival.y + (pos.dir === "up" ? -72 : 28), dest);
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.step = null;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion(
              dest === "floresta-paz"
                ? "Floresta, cara! Sem portal, só atravessando a borda. Cuidado com os lobos — e o Pai mora por aqui!"
                : dest === "oeste"
                  ? isTrailCleared()
                    ? "Região Oeste, cara! Limpa, só o chão — grama e caminho. Editor pra montar do teu jeito, ou Restaurar original pra trazer tudo."
                    : "Região Oeste, cara! O Ravi acampa na entrada — e a trilha segue pra Aldeia e pros Campos!"
                  : dest === "aldeia"
                    ? isTrailCleared()
                      ? "Aldeia do Rio, cara! Limpa, só o chão por aqui."
                      : "Aldeia do Rio, cara! Vila nova! A Mira fica na praça, perto do poço!"
                    : dest === "campos"
                      ? isTrailCleared()
                        ? "Campos Dourados, cara! Limpo, só o chão por aqui."
                        : "Campos Dourados, cara! Trigo, girassóis... e esqueletos guardando um baú ao norte!"
                      : dest === "vilarejo"
                        ? "De volta ao Vilarejo da Paz, cara!"
                        : "De volta pra Vila do Amanhecer, cara!",
            ), 450);
          }
          setArea(dest);
          showToast(AREAS[dest].name);
          playSound(520);
        }
        /* porta da taverna: entrar e sair só andando, sem botão.
           Empurrar para cima encostando na porta da casa de telhado azul
           entra; andar para baixo até a porta por dentro sai. */
        if (areaId === "vila" && (pos.moving || pos.pushing) && pos.dir === "up" &&
            Math.abs(pos.x - 495) < (gridOn() ? TILE_SIZE + 8 : 30) && pos.y > 262 && pos.y < 308) {
          autoRef.current = null;
          pos.x = TAVERN_ENTRY.x; pos.y = TAVERN_ENTRY.y; pos.dir = "up";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(TAVERN_ENTRY.x - 72, TAVERN_ENTRY.y + 24, "taverna");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
          }
          setArea("taverna");
          showToast("Taverna do Tom");
          playSound(520);
        } else if (areaId === "taverna" && (pos.moving || pos.pushing) && pos.dir === "down" &&
            Math.abs(pos.x - TAVERN_DOOR.x) < (gridOn() ? TILE_SIZE + 8 : 44) && pos.y > TAVERN_DOOR.y - 46) {
          autoRef.current = null;
          pos.x = TAVERN_EXIT_FRONT.x; pos.y = TAVERN_EXIT_FRONT.y; pos.dir = "down";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(TAVERN_EXIT_FRONT.x - 72, TAVERN_EXIT_FRONT.y + 28, "vila");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
          }
          setArea("vila");
          showToast("Vila do Amanhecer");
          playSound(520);
        }
        /* Calabouço: andar até a escada de pedra entre as casas
           do Vilarejo da Paz NÃO desce direto (pedido de Cauã):
           abre o primeiro aviso ("seu nível é muito baixo",
           Sim/Não); Sim abre o segundo (tesouro cobiçado e o
           guardião que defende, Sim/Não de novo) e só o segundo
           Sim libera a descida (enterCalabouco). Não cancela e
           fica no vilarejo. Toda tentativa pede os dois de
           novo: o aviso só rearma depois de sair da frente da
           escada. Dentro, andar para cima até a escada da
           parede norte sobe de volta sem aviso, saindo entre as
           casas no caminho de terra. Gatilho acompanha a escada
           proporcional ao jogador (48x48, base em y=440): pisar
           nela ou bem na frente dela avisa, sem disparar só de
           passar pelo caminho de terra ao sul. */
        const atCalaboucoStair = areaId === "vilarejo" &&
          Math.abs(pos.x - ESCADA_CALABOUCO.x) < 40 &&
          pos.y > ESCADA_CALABOUCO.y - 26 && pos.y < ESCADA_CALABOUCO.y + 40;
        if (!atCalaboucoStair) calaboucoPromptArmedRef.current = true;
        if (atCalaboucoStair && (pos.moving || pos.pushing) && calaboucoPromptArmedRef.current &&
            now > portalCdRef.current) {
          calaboucoPromptArmedRef.current = false;
          autoRef.current = null;
          pos.moving = false;
          pos.pushing = false;
          pos.state = "idle";
          pos.run = 0;
          setCalaboucoConfirm(1);
          playSound(440);
        } else if (areaId === "calabouco" && (pos.moving || pos.pushing) && pos.dir === "up" &&
            now > portalCdRef.current &&
            Math.abs(pos.x - CALABOUCO_ENTRY.x) < 52 && pos.y < CALABOUCO_ENTRY.y - 38) {
          autoRef.current = null;
          portalCdRef.current = now + 1600;
          pos.x = CALABOUCO_EXIT_FRONT.x; pos.y = CALABOUCO_EXIT_FRONT.y; pos.dir = "down";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(pos.x - 72, pos.y + 28, "vilarejo");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion("De volta ao Vilarejo da Paz, cara!"), 450);
          }
          setArea("vilarejo");
          showToast("Vilarejo da Paz");
          playSound(520);
        }
        /* Masmorra do Mamaco: entrar andando para cima em direção
           à boca da caverna nas Regiões do Mamaco, sem botão; sair
           andando para baixo pelo portão de madeira com duas
           tochas, de volta perto da caverna. A Raposa de Fogo
           desmonta na entrada (portão e ponte estreitos) e o
           Cauã jr acompanha entrando e saindo. */
        if (areaId === "mamaco" && (pos.moving || pos.pushing) && pos.dir === "up" &&
            Math.abs(pos.x - 185) < (gridOn() ? TILE_SIZE + 8 : 52) && pos.y > 200 && pos.y < 285) {
          autoRef.current = null;
          portalCdRef.current = now + 1600;
          pos.x = 796; pos.y = 761; pos.dir = "up";
          const wasMounted = !!heroRef.current?.mounted;
          if (wasMounted) {
            mountTransitionRef.current = null;
            if (heroRef.current) heroRef.current = { ...heroRef.current, mounted: false };
            setHero((cur) => (cur ? { ...cur, mounted: false } : cur));
          }
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(pos.x - 48, pos.y + 36, "masmorra");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion("Masmorra do Mamaco, primeira seção! Cuidado com as Aranhas das Pedras e os Lodos Cristalinos, cara!"), 450);
          }
          setArea("masmorra");
          showToast(wasMounted ? "Masmorra do Mamaco — Seção 1 · a Raposa de Fogo espera lá fora" : "Masmorra do Mamaco — Seção 1");
          playSound(520);
        } else if (areaId === "masmorra" && (pos.moving || pos.pushing) && pos.dir === "down" &&
            Math.abs(pos.x - 796) < 70 && pos.y > 782) {
          autoRef.current = null;
          portalCdRef.current = now + 1600;
          pos.x = 185; pos.y = 258; pos.dir = "down";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(pos.x - 72, pos.y + 28, "mamaco");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion("De volta às Regiões do Mamaco!"), 450);
          }
          setArea("mamaco");
          showToast("Regiões do Mamaco");
          playSound(520);
        } else if (areaId === "masmorra2" && (pos.moving || pos.pushing) && pos.dir === "down" &&
            Math.abs(pos.x - 796) < 70 && pos.y > 782) {
          /* portão de baixo da segunda seção: volta para a
             primeira, perto do portão de baixo dela, em chão
             aberto com caminho livre (nunca no platô do portal,
             cercado por rochas e água, onde Cauã ficava preso) */
          autoRef.current = null;
          portalCdRef.current = now + 1600;
          portalAzulSeladoRef.current = false;
          pos.x = MASMORRA_CHEGADA.x; pos.y = MASMORRA_CHEGADA.y; pos.dir = "up";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(pos.x - 48, pos.y + 30, "masmorra");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion("De volta pra primeira seção, cara!"), 450);
          }
          setArea("masmorra");
          showToast("Masmorra do Mamaco — Seção 1");
          playSound(520);
        } else if (areaId === "masmorra3" && (pos.moving || pos.pushing) && pos.dir === "down" &&
            Math.abs(pos.x - 796) < 70 && pos.y > 782) {
          /* portão de baixo da terceira seção: volta para a
             segunda, perto do portão de baixo dela, em chão
             aberto com caminho livre (nunca no platô do portal
             vermelho, onde Cauã ficava preso sem conseguir sair) */
          autoRef.current = null;
          portalCdRef.current = now + 1600;
          portalAzulSeladoRef.current = false;
          pos.x = MASMORRA_CHEGADA.x; pos.y = MASMORRA_CHEGADA.y; pos.dir = "up";
          if (companionActiveRef.current && !companionWaitingRef.current) {
            const compSpawn = nearestFreePoint(pos.x - 48, pos.y + 30, "masmorra2");
            companionRef.current.x = compSpawn.x;
            companionRef.current.y = compSpawn.y;
            companionRef.current.moving = false;
            companionRef.current.stuckFor = 0;
            window.setTimeout(() => sayCompanion("De volta pra segunda seção, cara!"), 450);
          }
          setArea("masmorra2");
          showToast("Masmorra do Mamaco — Seção 2");
          playSound(520);
        }
        /* Portal de cima da masmorra (círculo mágico): azul na
           primeira seção leva à segunda; VERMELHO na segunda leva
           à terceira — chegando perto do portão de baixo da
           próxima, com o Cauã jr junto e a Raposa de Fogo
           desmontada. Na terceira seção não tem mais portal lá
           em cima: acabou, o chão daquele canto fica normal. */
        if (isMasmorra(areaId)) {
          const distPortal = Math.hypot(pos.x - MASMORRA_PORTAL_AZUL.x, pos.y - MASMORRA_PORTAL_AZUL.y);
          if (distPortal > 58) portalAzulSeladoRef.current = false;
          /* pisar em qualquer parte do círculo (raio visual dele),
             não só bem no centro: os cristais dos lados apertam a
             passagem até o meio */
          if (distPortal < 72 && now > portalCdRef.current) {
            const proxima: AreaId | null =
              areaId === "masmorra" ? "masmorra2" : areaId === "masmorra2" ? "masmorra3" : null;
            if (proxima) {
              autoRef.current = null;
              portalCdRef.current = now + 1600;
              portalAzulSeladoRef.current = false;
              pos.x = 796; pos.y = 761; pos.dir = "up";
              if (heroRef.current?.mounted) {
                mountTransitionRef.current = null;
                heroRef.current = { ...heroRef.current, mounted: false };
                setHero((cur) => (cur ? { ...cur, mounted: false } : cur));
              }
              if (companionActiveRef.current && !companionWaitingRef.current) {
                const compSpawn = nearestFreePoint(pos.x - 48, pos.y + 36, proxima);
                companionRef.current.x = compSpawn.x;
                companionRef.current.y = compSpawn.y;
                companionRef.current.moving = false;
                companionRef.current.stuckFor = 0;
                window.setTimeout(() => sayCompanion(
                  proxima === "masmorra2"
                    ? "Segunda seção, cara! Tem Lobo Cristalino e Morcego da Caverna aqui — e o portal lá de cima ficou vermelho!"
                    : "Terceira seção, cara! A última... e tem Golem de Pedra aqui!",
                ), 450);
              }
              setArea(proxima);
              showToast(AREAS[proxima].name);
              playSound(760);
            }
          }
        }
        /* chegou perto do Cristal da Praça depois de tocar
           nele de longe: salva o checkpoint */
        if (pendingCheckpointRef.current && areaId === "vila"
          && Math.hypot(pos.x - 800, pos.y - 560) < 120) {
          pendingCheckpointRef.current = false;
          saveCheckpointRef.current();
        }
        /* chegou perto do NPC depois de tocar Conversar no
           menu da pessoa: abre a conversa (ou a loja da Lina) */
        const pendingTalk = pendingTalkRef.current;
        if (pendingTalk) {
          if (pendingTalk.area !== areaId || performance.now() > pendingTalk.until) {
            pendingTalkRef.current = null;
          } else {
            const npc = NPCS.find((n) => n.id === pendingTalk.npcId);
            const np = npc && !trailObjectRemoved(`npc-${npc.id}`)
              ? npcPos(npc.id) : null;
            if (npc && np && Math.hypot(pos.x - np.x, pos.y - np.y) < 72) {
              pendingTalkRef.current = null;
              autoRef.current = null;
              talkToRef.current(npc);
            }
          }
        }
        /* interação mais próxima */
        let best: { kind: string; id: string; label: string; d: number } | null = null;
        const consider = (kind: string, id: string, lbl: string, x: number, y: number, bias = 0, radius = 86) => {
          const d = Math.hypot(pos.x - x, pos.y - y);
          // bias = prioridade menor: o Cauã jr nunca rouba a interação
          // de um NPC, item coletável, casa ou placa por perto.
          // Personagens menores: alcance de conversa menor (75, na proporção dos 40%);
          // casas, placas, itens e galinhas mantêm o alcance de antes.
          if (d < radius && (!best || d + bias < best.d)) best = { kind, id, label: lbl, d: d + bias };
        };
        if (companionHere()) {
          consider("companion", "caua-jr", "Falar", companionRef.current.x, companionRef.current.y, 46, 75);
        }
        if (areaId === "vila" || areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
          for (const n of NPCS) {
            if ((n.area ?? "vila") !== areaId) continue;
            if (trailObjectRemoved(`npc-${n.id}`)) continue;
            const np = npcPos(n.id);
            consider("npc", n.id, n.id === "lina" ? "Loja" : "Falar", np.x, np.y, 0, 75);
          }
          for (const c of chickensRef.current) {
            if (c.area !== areaId) continue;
            consider("chicken", String(c.id), "Có có!", c.x, c.y, 0, 64);
          }
          if (areaId === "vila") {
            // cristal no meio da praça: checkpoint do personagem,
            // tocar nele salva o ponto de renascimento
            consider("portal-praca", "portal-praca", "Salvar checkpoint", 800, 560, 18, 112);
          }
          const interactHouses = isTrailArea(areaId)
            ? [...editedTrailHouses(areaId), ...addedTrailHouses(areaId)]
            : AREAS[areaId].houses;
          for (const h of interactHouses) {
            /* taverna entra automático andando pra porta, sem botão */
            if (h.kind === "taverna") continue;
            consider("house", h.id,
              h.kind === "loja" ? "Loja" : "Bater",
              h.x + h.w * h.door, h.y + h.h + 34);
          }
        }
        for (const n of AREAS[areaId].nodes) {
          const at = collectedRef.current.get(n.id);
          if (!at || now - at > 40000) consider("node", n.id, "Coletar", n.x, n.y);
        }
        if (isTrailArea(areaId)) {
          for (const s of editedTrailSigns(areaId)) consider("sign", s.id, "Ler", s.x, s.y, 0, 86);
          for (const obj of addedTrailObjects(areaId)) {
            if (obj.kind === "placa") consider("sign", obj.id, "Ler", obj.x, obj.y, 0, 86);
          }
        } else {
          AREAS[areaId].signs.forEach((s, i) => consider("sign", String(i), "Ler", s.x, s.y, 0, 86));
        }
        const trailChest = isTrailArea(areaId) ? editedTrailChest(areaId) : null;
        if (trailChest) consider("chest", areaId, "Abrir baú", trailChest.x, trailChest.y, 0, 92);
        if (areaId === "caverna") {
          // trono, órgão, caixão e círculo ritual: só frase de clima,
          // com prioridade menor que cristal/placa/Cauã jr
          for (const g of CAVE_INTERACTS) consider("gothic", g.id, "Olhar", g.x, g.y, 22, g.radius);
        }
        const found = best as { kind: string; id: string; label: string } | null;
        const prev = interactRef.current;
        if ((found?.id ?? "") !== (prev?.id ?? "") || (found?.kind ?? "") !== (prev?.kind ?? "")) {
          interactRef.current = found;
          setInteractLabel(found ? found.label : "");
        }
        /* batalha automática no mapa: ataque do herói, ajuda do
           Cauã jr e revide dos mobs, sem segunda tela */
        combatStepRef.current(now);
      }

      /* câmera: mais longe em todas as áreas (Cauã pediu afastar
         mais para ver mais mapa, no rumo da referência); nas
         Regiões do Mamaco/masmorra ela continua mais perto que
         nas outras, como ele aprovou antes */
      const baseZoom = (cw < 560 ? 0.94 : cw < 1000 ? 1.12 : 1.28) * CAMERA_ZOOM_OUT;
      const zoom = areaId === "mamaco" || isMasmorra(areaId)
        ? baseZoom * MAMACO_CAMERA_ZOOM
        : baseZoom;
      const vw = cw / zoom; const vh = ch / zoom;
      /* na masmorra (cenário em metade do tamanho, centrado no mapa)
         a câmera fica presa ao retângulo do cenário, centralizando
         quando a tela é maior que ele, sem sobrar vazio preto */
      /* com a câmera mais longe, numa tela grande a vista pode
         passar do mapa inteiro: aí o mapa fica centrado, sem
         sobrar vazio só de um lado (igual à masmorra) */
      const camX = isMasmorra(areaId)
        ? vw >= MASMORRA_RECT.w
          ? MASMORRA_RECT.x - (vw - MASMORRA_RECT.w) / 2
          : Math.max(MASMORRA_RECT.x, Math.min(MASMORRA_RECT.x + MASMORRA_RECT.w - vw, pos.x - vw / 2))
        : vw >= MAP_W
          ? -(vw - MAP_W) / 2
          : Math.max(0, Math.min(MAP_W - vw, pos.x - vw / 2));
      const camY = isMasmorra(areaId)
        ? vh >= MASMORRA_RECT.h
          ? MASMORRA_RECT.y - (vh - MASMORRA_RECT.h) / 2
          : Math.max(MASMORRA_RECT.y, Math.min(MASMORRA_RECT.y + MASMORRA_RECT.h - vh, pos.y - vh / 2))
        : vh >= MAP_H
          ? -(vh - MAP_H) / 2
          : Math.max(0, Math.min(MAP_H - vh, pos.y - vh / 2));
      camRef.current = { x: camX, y: camY, zoom };
      const def = AREAS[areaId];

      /* ===== Layers do mapa (teste reversível, ver layers.ts) =====
         1 Background: céu/sol/montanhas (ou fundo escuro fechado),
           só nas bordas onde o chão não cobre.
         2 Ground: grama/terra/caminhos/pisos/água/ponte + chão do
           salão gótico + marcador do destino, tudo por baixo.
         3 Environment + 4 Characters + 5 Foreground: fila única
           com Y-Sort pela base (passa atrás/na frente de árvore
           e casa conforme sobe/desce).
         6 Effects: golpe, dano subindo e vinheta, por cima.
         Sprites, colisão e andar nas 4 direções não mudam. */
      const layers = new LayerQueue();
      layers.background(() => drawBackgroundLayer(ctx, {
        indoor: areaId === "caverna" || areaId === "taverna"
          || areaId === "calabouco" || isMasmorra(areaId),
        camX, camY, viewW: cw, viewH: ch, dpr, t,
        calm: settingsRef.current.reduceMotion,
      }));
      layers.ground(() => {
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * dpr * zoom, -camY * dpr * zoom);
      ctx.imageSmoothingEnabled = false;

      drawGround(ctx, areaId, camX, camY, vw, vh, t);
      /* itens de chão do salão gótico (círculo ritual, ossos, teias):
         sobre o piso, o herói anda por cima */
      if (areaId === "caverna") {
        for (const p of CAVE_FLOOR) drawGothicProp(ctx, p, t);
      }
      /* marcadorzinho do destino tocado no mapa: anel dourado
         pulsante no chão com pontinha, some ao chegar */
      if (autoRef.current) {
        const dest = autoRef.current.dest;
        const calm = settingsRef.current.reduceMotion;
        const pulse = calm ? 0 : (Math.sin(t * 5) + 1) / 2;
        ctx.save();
        ctx.strokeStyle = `rgba(255,210,62,${0.75 + pulse * 0.25})`;
        ctx.lineWidth = 3;
        if (settingsRef.current.gridMovement) {
          /* destino é um bloco: contorno quadrado do bloco tocado */
          const destSize = tileSizeForArea(areaId);
          ctx.strokeRect(dest.x - destSize / 2 + 2, dest.y - destSize / 2 + 2,
            destSize - 4, destSize - 4);
        } else {
          ctx.beginPath();
          ctx.ellipse(dest.x, dest.y, 15 + pulse * 5, 7 + pulse * 2.4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#ffd23e";
        ctx.beginPath();
        ctx.ellipse(dest.x, dest.y, 4.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        const bob = calm ? 0 : Math.sin(t * 5) * 3;
        ctx.fillStyle = "#e8a33d";
        ctx.strokeStyle = "rgba(90,58,0,0.9)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dest.x, dest.y - 8 + bob);
        ctx.lineTo(dest.x - 7, dest.y - 22 + bob);
        ctx.lineTo(dest.x + 7, dest.y - 22 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      }); /* fim da camada Ground */

      /* Environment/Characters/Foreground: cada desenho entra na
         sua camada com a linha da base (y) e o flush ordena tudo
         junto pelo Y-Sort — mesma ordem da fila única antiga. */
      type LayeredDraw = { y: number; fn: () => void };
      const environment = (d: LayeredDraw) => layers.environment(d.y, d.fn);
      const characters = (d: LayeredDraw) => layers.characters(d.y, d.fn);
      const foreground = (d: LayeredDraw) => layers.foreground(d.y, d.fn);
      for (const p of def.portals) environment({ y: p.y - 2, fn: () => drawPortal(ctx, p, t, areaId === "caverna", settingsRef.current.reduceMotion) });
      /* portal de cristal no centro da praça: profundidade pelo
         centro da base — quem está atrás aparece atrás do cristal,
         quem está na frente aparece na frente da base, sem sumir
         embaixo da sprite (a barreira da base impede entrar) */
      if (areaId === "vila") {
        environment({ y: 562, fn: () => drawPortalDaPraca(ctx, 800, 560, t, settingsRef.current.reduceMotion) });
      }
      const drawHouses = isTrailArea(areaId)
        ? [...editedTrailHouses(areaId), ...addedTrailHouses(areaId)]
        : def.houses;
      for (const h of drawHouses) {
        environment({
          /* profundidade pela linha onde a casa pisa no chão
             (top-down: base de pedra/deck, acima dos degraus) */
          y: houseDepthY(h),
          fn: () => {
            // herói atrás da casa: telhado translúcido para não sumir
            const behind = pos.x > h.x + 6 && pos.x < h.x + h.w - 6 &&
              pos.y < houseDepthY(h) && pos.y > h.y + 34;
            if (behind) ctx.globalAlpha = 0.52;
            drawHouse(ctx, h, t, settingsRef.current.reduceMotion);
            ctx.globalAlpha = 1;
          },
        });
        /* plaquinha com o nome: camada própria para ler sempre.
           A da Taverna do Tom é média, ao lado da casa de telhado azul */
        if (h.kind !== "casa") {
          foreground({ y: h.y + h.h + 80, fn: () => drawHouseSign(ctx, h) });
        }
      }
      for (const d of def.decor) environment({ y: d.y, fn: () => drawDecor(ctx, d) });
      for (const tr of def.trees) foreground({ y: tr.y, fn: () => drawTree(ctx, tr, areaId === "floresta") });
      const drawRocks = isTrailArea(areaId) ? editedTrailRocks(areaId) : def.rocks;
      for (const rk of drawRocks) environment({ y: rk.y, fn: () => drawRock(ctx, rk.x, rk.y, rk.s, areaId === "caverna") });
      /* canteiros recortados nas laterais da praça/ruas, com a mesma
         profundidade pela base (passa atrás/na frente) */
      for (const p of def.nature) environment({ y: p.y, fn: () => drawNatureProp(ctx, p) });
      /* cenário recortado das Regiões do Mamaco, profundidade pela
         base: passa atrás da caverna/árvores e na frente delas */
      if (areaId === "mamaco") {
        for (const p of MAMACO_PROPS) {
          environment({ y: p.y, fn: () => drawMamacoProp(ctx, p, t, settingsRef.current.reduceMotion) });
        }
      }
      /* objetos altos da masmorra recortados da própria imagem,
         profundidade pela base: passa atrás e na frente deles */
      if (isMasmorra(areaId)) {
        for (const fg of MASMORRA_FOREGROUND) {
          foreground({ y: fg.baseY, fn: () => drawMasmorraForeground(ctx, fg) });
        }
      }
      const drawSigns = isTrailArea(areaId) ? editedTrailSigns(areaId) : def.signs;
      for (const s of drawSigns) environment({ y: s.y, fn: () => drawSign(ctx, s, areaId === "mamaco" ? 0.72 : 1) });
      /* Vilarejo da Paz: cercado de madeira recortado seguindo o
         contorno em T do desenho de Cauã, profundidade pela base
         de cada trecho, passagens laterais livres */
      if (areaId === "vilarejo") {
        for (const [fx1, fy1, fx2, fy2] of VILAREJO_FENCE_SEGMENTS) {
          if (fx1 === fx2) {
            const top = Math.min(fy1, fy2);
            const bottom = Math.max(fy1, fy2);
            for (let sy = top; sy < bottom; sy += 58) {
              const ey = Math.min(bottom, sy + 58);
              environment({
                y: ey,
                fn: () => drawVilarejoFence(ctx, fx1, sy, fx2, ey, top, bottom),
              });
            }
          } else {
            environment({
              y: fy1,
              fn: () => drawVilarejoFence(ctx, fx1, fy1, fx2, fy2),
            });
          }
        }
      }
      /* natureza recortada do Vilarejo da Paz, profundidade pela
         base: árvores fora do cercado (passa atrás e na frente
         da copa), matinhos balançando e flores azuis/amarelas
         do campo — a flor catada some e renasce depois; com a
         segunda quest ativa, as cores que faltam ganham o
         anelzinho dourado no chão */
      if (areaId === "vilarejo") {
        const calmNature = settingsRef.current.reduceMotion;
        for (const tuft of VILAREJO_TUFTS) {
          environment({ y: tuft.y, fn: () => drawVilarejoTuft(ctx, tuft, t, calmNature) });
        }
        const flowerQuestActive = (progressRef.current.mocaFlowerQuest ?? 0) === 1;
        const blueHave = Math.min(progressRef.current.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL);
        const yellowHave = Math.min(progressRef.current.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL);
        for (const flower of VILAREJO_FLOWERS) {
          const pickedAt = collectedRef.current.get(flower.id);
          if (pickedAt && now - pickedAt <= FLOWER_RESPAWN_MS) continue;
          const highlight = flowerQuestActive &&
            (flower.color === "azul" ? blueHave : yellowHave) < MOCA_FLOWER_GOAL;
          environment({
            y: flower.y,
            fn: () => drawVilarejoFlower(ctx, flower, t, calmNature, highlight),
          });
        }
        for (const tree of VILAREJO_TREES) {
          foreground({ y: tree.y, fn: () => drawVilarejoTree(ctx, tree, t, calmNature) });
        }
      }
      /* Floresta: natureza top-down do vilarejo nas layers —
         matinhos no Environment e copas no Foreground,
         profundidade pela base (Y-Sort). */
      if (areaId === "floresta-paz") {
        const calmNature = settingsRef.current.reduceMotion;
        for (const tuft of FLORESTA_PAZ_TUFTS) {
          environment({ y: tuft.y, fn: () => drawVilarejoTuft(ctx, tuft, t, calmNature) });
        }
        for (const tree of FLORESTA_PAZ_TREES) {
          foreground({ y: tree.y, fn: () => drawVilarejoTree(ctx, tree, t, calmNature) });
        }
      }
      /* Trilha (Oeste/Aldeia/Campos) valendo o editor completo:
         natureza/props/baú nas Layers com Y-Sort pela base, na
         posição editada (movido acompanha, apagado some) e os
         objetos adicionados pelo catálogo desenhados com a
         mesma arte. Compostos do Oeste idem. */
      if (areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
        const calmNature = settingsRef.current.reduceMotion;
        for (const tuft of editedTrailTufts(areaId)) {
          environment({ y: tuft.y, fn: () => drawVilarejoTuft(ctx, tuft, t, calmNature) });
        }
        for (const flower of editedTrailFlowers(areaId)) {
          environment({ y: flower.y, fn: () => drawVilarejoFlower(ctx, flower, t, calmNature, false) });
        }
        for (const prop of editedTrailProps(areaId)) {
          const draw = () => drawTrailProp(ctx, prop);
          if (prop.tall) foreground({ y: prop.y, fn: draw });
          else environment({ y: prop.y, fn: draw });
        }
        const chestPos = editedTrailChest(areaId);
        if (chestPos) {
          const opened = areaId === "oeste" ? !!progressRef.current.oesteChest
            : areaId === "aldeia" ? !!progressRef.current.aldeiaChest
            : !!progressRef.current.camposChest;
          environment({ y: chestPos.y, fn: () => drawOesteChest(ctx, chestPos.x, chestPos.y, opened, t, calmNature) });
        }
        /* áreas limpas: só o chão, sem vaga-lumes por cima */
        if (!isTrailCleared()) {
          layers.effects(() => drawOesteAmbient(ctx, t, calmNature));
        }
        for (const tree of editedTrailTrees(areaId)) {
          foreground({ y: tree.y, fn: () => drawVilarejoTree(ctx, tree, t, calmNature) });
        }
        /* objetos adicionados pelo catálogo (casa já entrou no
           desenho de casas; galinha/mob são entidades) */
        for (const obj of addedTrailObjects(areaId)) {
          const prop = trailCatalogProp(obj.kind, areaId, obj.x, obj.y);
          if (prop) {
            const draw = () => drawTrailProp(ctx, prop);
            if (prop.tall) foreground({ y: obj.y, fn: draw });
            else environment({ y: obj.y, fn: draw });
          } else if (obj.kind === "arvore") {
            foreground({
              y: obj.y,
              fn: () => drawVilarejoTree(ctx, { x: obj.x, y: obj.y, s: 1 }, t, calmNature),
            });
          } else if (obj.kind === "pedra") {
            environment({ y: obj.y, fn: () => drawRock(ctx, obj.x, obj.y, 0.95, false) });
          } else if (obj.kind === "flor-azul" || obj.kind === "flor-amarela") {
            environment({
              y: obj.y,
              fn: () => drawVilarejoFlower(ctx, {
                id: obj.id, color: obj.kind === "flor-azul" ? "azul" : "amarela",
                x: obj.x, y: obj.y, variant: 0, s: 1,
              }, t, calmNature, false),
            });
          } else if (obj.kind === "matinho") {
            environment({
              y: obj.y,
              fn: () => drawVilarejoTuft(ctx, {
                x: obj.x, y: obj.y, variant: 0, s: 1, phase: 0,
              }, t, calmNature),
            });
          } else if (obj.kind === "placa") {
            environment({
              y: obj.y,
              fn: () => drawSign(ctx, { x: obj.x, y: obj.y, text: "" }, 1),
            });
          } else if (obj.kind === "cerca") {
            environment({
              y: obj.y,
              fn: () => drawVilarejoFence(ctx, obj.x - 32, obj.y, obj.x + 32, obj.y),
            });
          }
        }
        /* objetos compostos na posição do editor (pedra ID 2660
           sempre; árvore só com o teste ligado no OPTION) */
        const compoundOn = settingsRef.current.compoundTreeTest;
        const placedTree = areaId === "oeste" && compoundOn ? placedCompoundObject("arvore") : null;
        if (placedTree) enqueueCompoundObject(layers, ctx, placedTree, t, calmNature);
        const placedRock = areaId === "oeste" ? placedCompoundObject("pedra") : null;
        if (placedRock) enqueueCompoundObject(layers, ctx, placedRock, t, calmNature);

        /* editor aberto: anel + nome no objeto selecionado e
           prévia fantasma translúcida no bloco tocado, com o
           bloco destacado no chão — confirmar vale de verdade */
        const editor = objectEditorRef.current;
        if (editor.open) {
          const selected = editor.selected;
          if (selected && editor.mode === "mover" && !selected.removed) {
            layers.ground(() => {
              ctx.save();
              ctx.strokeStyle = "rgba(255,210,62,0.95)";
              ctx.lineWidth = 3;
              ctx.setLineDash([8, 6]);
              ctx.beginPath();
              ctx.ellipse(selected.x, selected.y - 2,
                Math.max(30, selected.hitR), Math.max(12, selected.hitR * 0.34),
                0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            });
            layers.effects(() => {
              label(ctx, selected.label, selected.x,
                selected.y - selected.hitTop - 14, "#ffd23e");
            });
          }
          if (editor.preview) {
            const preview = editor.preview;
            /* prévia sempre no bloco 64x64 do movimento, também
               no terreno (antes era o quadradinho de 40) */
            const cell = TRAIL_TERRAIN_BLOCK;
            layers.ground(() => {
              ctx.save();
              ctx.fillStyle = editor.mode === "terreno"
                ? editor.paint === "terra"
                  ? "rgba(185,138,84,0.75)" : "rgba(90,180,70,0.65)"
                : "rgba(255,210,62,0.28)";
              ctx.fillRect(preview.x - cell / 2, preview.y - cell / 2, cell, cell);
              ctx.strokeStyle = "rgba(255,210,62,0.95)";
              ctx.lineWidth = 3;
              ctx.strokeRect(preview.x - cell / 2, preview.y - cell / 2, cell, cell);
              ctx.restore();
            });
            if (editor.mode !== "terreno") {
              const ghostKind = editor.mode === "adicionar"
                ? editor.catalogKind : selected?.kind ?? "";
              if (ghostKind === "composto-pedra" || ghostKind === "composto-arvore") {
                enqueueCompoundObject(
                  layers, ctx,
                  previewCompoundObject(
                    ghostKind === "composto-pedra" ? "pedra" : "arvore",
                    preview.x, preview.y),
                  t, calmNature, 0.55,
                );
              } else if (ghostKind) {
                const ghostProp = selected?.prop && editor.mode === "mover"
                  ? { ...selected.prop, x: preview.x, y: preview.y }
                  : trailCatalogProp(ghostKind as TrailCatalogKind, areaId, preview.x, preview.y);
                const ghostHouse = selected?.house && editor.mode === "mover"
                  ? {
                      ...selected.house,
                      x: preview.x - selected.house.w / 2,
                      y: preview.y - selected.house.h,
                    }
                  : ghostKind === "casa"
                    ? trailCatalogHouse("previa", preview.x, preview.y) : null;
                const drawGhost = () => {
                  ctx.save();
                  ctx.globalAlpha = 0.55;
                  if (ghostProp) drawTrailProp(ctx, ghostProp);
                  else if (ghostHouse) drawHouse(ctx, ghostHouse, t, calmNature);
                  else if (ghostKind === "arvore") {
                    drawVilarejoTree(ctx, { x: preview.x, y: preview.y, s: 1 }, t, calmNature);
                  } else if (ghostKind === "pedra") {
                    drawRock(ctx, preview.x, preview.y, 0.95, false);
                  } else if (ghostKind === "matinho") {
                    drawVilarejoTuft(ctx, { x: preview.x, y: preview.y, variant: 0, s: 1, phase: 0 }, t, calmNature);
                  } else if (ghostKind === "flor-azul" || ghostKind === "flor-amarela") {
                    drawVilarejoFlower(ctx, {
                      id: "previa", color: ghostKind === "flor-azul" ? "azul" : "amarela",
                      x: preview.x, y: preview.y, variant: 0, s: 1,
                    }, t, calmNature, false);
                  } else if (ghostKind === "placa") {
                    drawSign(ctx, { x: preview.x, y: preview.y, text: "" }, 1);
                  } else if (ghostKind === "cerca") {
                    drawVilarejoFence(ctx, preview.x - 32, preview.y, preview.x + 32, preview.y);
                  } else if (ghostKind === "bau") {
                    drawOesteChest(ctx, preview.x, preview.y, false, t, calmNature);
                  } else if (ghostKind === "npc" && selected) {
                    const npc = NPCS.find((n) => `npc-${n.id}` === selected.id);
                    if (npc) {
                      drawPerson(ctx, preview.x, preview.y,
                        charMapScale(areaId) * NPC_MAP_SCALE_FACTOR,
                        npc.appearance, "down", 0, false,
                        { beard: !!npc.beard, apron: !!npc.apron, small: !!npc.small, time: t });
                    }
                  } else if (ghostKind === "galinha") {
                    drawChicken(ctx, preview.x, preview.y, 1, "peck", t, 1);
                  } else {
                    const mobType: MonsterType | null =
                      ghostKind === "slime" ? "slime-paz"
                      : ghostKind === "lobo" ? "lobo"
                      : ghostKind === "goblin" ? "goblin"
                      : ghostKind === "esqueleto" ? "esqueleto"
                      : ghostKind === "fantasma" ? "fantasma-oeste"
                      : ghostKind === "vampiro" ? "vampiro-verde"
                      : ghostKind === "mob" && selected
                        ? SPAWNS[Number(selected.id.replace("mob-", ""))]?.type ?? null
                        : null;
                    if (mobType) {
                      drawMonster(ctx, preview.x, preview.y, MONSTER_MAP_SCALE,
                        mobType, t * 6, "down", "idle", false, areaId);
                    }
                  }
                  ctx.restore();
                };
                if (ghostKind === "arvore" || ghostHouse
                  || ghostProp?.tall) {
                  foreground({ y: preview.y, fn: drawGhost });
                } else {
                  environment({ y: preview.y, fn: drawGhost });
                }
              }
            }
          }
        }
      }
      for (const n of def.nodes) {
        const at = collectedRef.current.get(n.id);
        if (!at || now - at > 40000) environment({ y: n.y, fn: () => drawNode(ctx, n, t) });
      }
      if (areaId === "vila") {
        /* postes/lampiões removidos da praça por enquanto: Cauã vai
           mandar o modelo do jeito certo depois */
        /* caixas de madeira: as duas que ficavam junto à Casa do
           Ancião (392,330 e 660,300) saíram a pedido de Cauã;
           fica só a da praça. Elas não tinham colisão. */
        for (const [bx, by] of [[930, 700]] as [number, number][]) {
          environment({
            y: by + 24,
            fn: () => {
              ctx.fillStyle = "#a8743d"; ctx.fillRect(bx, by, 30, 30);
              ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 3; ctx.strokeRect(bx + 1, by + 1, 28, 28);
              ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 30, by + 30); ctx.moveTo(bx + 30, by); ctx.lineTo(bx, by + 30); ctx.stroke();
            },
          });
        }
      }
      if (areaId === "vila" || areaId === "vilarejo" || areaId === "floresta-paz" || areaId === "oeste" || areaId === "aldeia" || areaId === "campos") {
        for (const c of chickensRef.current) {
          if (c.area !== areaId) continue;
          characters({
            y: c.y,
            fn: () => {
              drawChicken(ctx, c.x, c.y, c.dir, c.state, c.phase, c.seed);
              if (now < c.cluckUntil) label(ctx, "Có có!", c.x, c.y - 25, "#fff3b0");
            },
          });
        }
        for (const npc of NPCS) {
          if ((npc.area ?? "vila") !== areaId) continue;
          if (trailObjectRemoved(`npc-${npc.id}`)) continue;
          const ent = npcsRef.current.find((n) => n.id === npc.id);
          const nx = ent?.x ?? npc.x;
          const ny = ent?.y ?? npc.y;
          characters({
            y: ny,
            fn: () => {
              if (npc.id === "ravi" || npc.id === "mira" || npc.id === "nia") {
                /* Ravi, Mira e Nia ainda não têm sprite própria:
                   desenhados pelo sistema de personagens do
                   jogo, nas quatro direções. Pai (guarda), Tobé
                   (ferreiro) e Sábio Lino (pesquisador) entraram
                   nas sprites revisadas do ZIP, via drawNpc */
                drawPerson(ctx, nx, ny,
                  charMapScale(areaId) * NPC_MAP_SCALE_FACTOR,
                  npc.appearance, ent?.dir ?? "down", ent?.frame ?? 0,
                  ent?.moving ?? false, {
                    beard: !!npc.beard, apron: !!npc.apron, small: !!npc.small, time: t,
                    walkPhase: ent ? walkPhaseFromDistance(ent.walkDist) : undefined,
                  });
              } else {
                drawNpc(ctx, npc.id as NpcArtId, nx, ny,
                  charMapScale(areaId) * NPC_MAP_SCALE_FACTOR,
                  ent?.dir ?? "down", ent?.frame ?? 0, ent?.moving ?? false,
                  t + npc.x * 0.01,
                  ent ? walkPhaseFromDistance(ent.walkDist) : undefined);
              }
              label(ctx, npc.name, nx, ny - 68);
              /* sinal de quest pulando na cabeça do NPC (pedido
                 de Cauã, fluxo do vídeo): ? dourado = tem quest
                 pra PEGAR; ! dourado = quest concluída pronta
                 pra ENTREGAR; quest em andamento sem completar
                 não mostra símbolo. Vale Lume do Vilarejo e
                 Ancião (cadeia dele: pegar na etapa 0, entregar
                 nas 2/4/7 e na 6 com o Golem já caído). */
              const q = progressRef.current.quest;
              const mocaStage = progressRef.current.mocaQuest ?? 0;
              const mocaKills = Math.min(progressRef.current.mocaSlimes ?? 0, MOCA_SLIME_GOAL);
              const flowerStage = progressRef.current.mocaFlowerQuest ?? 0;
              const flowersDone =
                Math.min(progressRef.current.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL) >= MOCA_FLOWER_GOAL &&
                Math.min(progressRef.current.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL) >= MOCA_FLOWER_GOAL;
              const paiStage = progressRef.current.paiQuest ?? 0;
              const paiPelts = progressRef.current.paiPelts ?? 0;
              const raviStage = progressRef.current.raviQuest ?? 0;
              const raviDone = (progressRef.current.raviSlimes ?? 0) >= RAVI_SLIME_GOAL && (progressRef.current.raviWolves ?? 0) >= RAVI_WOLF_GOAL && (progressRef.current.raviGoblins ?? 0) >= RAVI_GOBLIN_GOAL;
              const miraStage = progressRef.current.miraQuest ?? 0;
              const miraDone = (progressRef.current.miraGoblins ?? 0) >= MIRA_GOBLIN_GOAL && (progressRef.current.miraSlimes ?? 0) >= MIRA_SLIME_GOAL;
              const linoStage = progressRef.current.linoQuest ?? 0;
              const linoDone = (progressRef.current.linoSkeletons ?? 0) >= LINO_SKELETON_GOAL && !!progressRef.current.camposChest;
              const marker =
                npc.id === "ravi" && raviStage === 0 ? "?" :
                npc.id === "ravi" && raviStage === 1 && raviDone ? "!" :
                npc.id === "mira" && miraStage === 0 ? "?" :
                npc.id === "mira" && miraStage === 1 && miraDone ? "!" :
                npc.id === "lino" && linoStage === 0 ? "?" :
                npc.id === "lino" && linoStage === 1 && linoDone ? "!" :
                npc.id === "pai" && paiStage === 0 ? "?" :
                npc.id === "pai" && paiStage === 1 && paiPelts >= PAI_PELT_GOAL ? "!" :
                npc.id === "moca" && mocaStage === 0 ? "?" :
                npc.id === "moca" && mocaStage === 1 && mocaKills >= MOCA_SLIME_GOAL ? "!" :
                npc.id === "moca" && mocaStage >= 2 && flowerStage === 0 ? "?" :
                npc.id === "moca" && mocaStage >= 2 && flowerStage === 1 && flowersDone ? "!" :
                npc.id === "anciao" && q === 0 ? "?" :
                npc.id === "anciao" && ([2, 4, 7].includes(q) || (q === 6 && progressRef.current.bossDefeated)) ? "!" : "";
              if (marker) {
                const jump = Math.abs(Math.sin(t * 5.2 + npc.x * 0.01)) * 9;
                const my = ny - 86 - jump;
                ctx.save();
                ctx.font = "900 34px 'Trebuchet MS', Verdana, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.lineJoin = "round";
                ctx.strokeStyle = "#4a2c00";
                ctx.lineWidth = 6;
                ctx.strokeText(marker, nx, my);
                ctx.fillStyle = "#ffd23e";
                ctx.fillText(marker, nx, my);
                ctx.restore();
              }
            },
          });
        }
      }
      if (areaId === "caverna") {
        /* móveis e estátuas do salão gótico, profundidade pela base:
           o herói passa atrás e na frente deles */
        for (const p of CAVE_PROPS) {
          environment({ y: p.y + (p.dy ?? 0), fn: () => drawGothicProp(ctx, p, t) });
        }
      }
      for (const m of monstersRef.current) {
        /* slime de fora do cercado morto agora ainda aparece
           pulando (JUMP da folha) por um instante, o Guardião
           desaba, o Fantasma da Trilha se desfaz em layers
           subindo e o vampiro vira fumaça na folha dele; os
           outros mobs somem na hora, como antes */
        const dying = !m.alive && ((m.type === "slime-paz" && now - m.diedAt < 650)
          || (m.type === "fantasma-oeste" && now - m.diedAt < 750)
          || (isVampiro(m) && now - m.diedAt < 900)
          || (m.type === "guardiao" && now - m.diedAt < 900));
        if (m.area !== areaId || (!m.alive && !dying)) continue;
        characters({
          y: m.y,
          fn: () => {
            if (dying) {
              const dieMs = m.type === "guardiao" || isVampiro(m) ? 900 : m.type === "fantasma-oeste" ? 750 : 650;
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - (now - m.diedAt) / dieMs);
              drawMonster(ctx, m.x, m.y, m.type === "guardiao" ? BOSS_MAP_SCALE : MONSTER_MAP_SCALE, m.type, ((now - m.diedAt) / dieMs) * 8, m.dir, "die", false);
              ctx.restore();
              return;
            }
            const isTarget = combatRef.current.targetId === m.id;
            const damaged = m.hp < m.maxHp;
            /* anel dourado no chão marcando o mob alvo do ataque automático */
            if (isTarget) {
              ctx.save();
              ctx.strokeStyle = "rgba(255,210,62,0.95)";
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(m.x, m.y + 4, monsterBodyRadius(m) + 12, (monsterBodyRadius(m) + 12) * 0.38, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            const pose = now < m.attackUntil ? "attack" : now < m.hurtUntil ? "hurt" : "idle";
            /* tremor ao apanhar: no lobo da Floresta ele sai só
               no eixo para onde o sprite olha — tremor de lado
               andando/mordendo para cima ou para baixo somava
               um deslocamento diagonal na tela */
            const shake = now < m.hurtUntil ? Math.sin(now / 16) * 2.6 : 0;
            const wolfShakeVertical = isFlorestaWolf(m) && (m.dir === "up" || m.dir === "down");
            const shakeX = wolfShakeVertical ? 0 : shake;
            const shakeY = wolfShakeVertical ? shake : 0;
            /* vampiro atacando/apanhando: o frame é o progresso
               do golpe (12 quadros de magia em 720ms, 4 de dano
               em 320ms), contado do começo para a sequência
               tocar inteira; parado/andando é o relógio de
               sempre, igual aos outros mobs */
            const monsterFrame = isVampiro(m) && pose === "attack"
              ? ((now - m.attackStartedAt) / 720) * 12
              : isVampiro(m) && pose === "hurt"
                ? ((now - (m.hurtUntil - 320)) / 320) * 4
                : t * 6 + m.id;
            drawMonster(ctx, m.x + shakeX, m.y + shakeY, MONSTERS[m.type].boss || MONSTERS[m.type].guardian ? BOSS_MAP_SCALE : areaId === "mamaco" || isMasmorra(areaId) ? MAMACO_MONSTER_MAP_SCALE : MONSTER_MAP_SCALE, m.type, monsterFrame, m.dir, pose, Math.hypot(m.vx, m.vy) > 0, areaId);
            /* nome e barrinha de HP do mob alvo (e de quem já apanhou) */
            const nameY = m.y - (m.type === "guardiao" ? 132
              : isVampiro(m) ? 72
              : m.type === "orc" ? 78
              : MONSTERS[m.type].boss ? 104
              : m.type === "golem-pedra" ? 86
              : m.type === "golem-mamaco" ? 80 : 66);
            if (MONSTERS[m.type].boss || MONSTERS[m.type].guardian || m.type === "golem-mamaco" || m.type === "golem-pedra" || isTarget || damaged) {
              label(ctx, MONSTERS[m.type].name, m.x, nameY,
                MONSTERS[m.type].boss || MONSTERS[m.type].guardian ? "#e3c6ff" : isTarget ? "#ffd23e" : "#ffe9b8");
            }
            if (isTarget || damaged) {
              const bw = m.type === "guardiao" ? 112 : MONSTERS[m.type].boss ? 96 : 68;
              const bx = m.x - bw / 2;
              const by = nameY + 9;
              ctx.fillStyle = "rgba(20,8,6,0.85)";
              ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, 11, 5); ctx.fill();
              ctx.fillStyle = "#5a1610";
              ctx.beginPath(); ctx.roundRect(bx, by, bw, 7, 3.5); ctx.fill();
              const frac = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
              if (frac > 0) {
                ctx.fillStyle = frac > 0.35 ? "#e8452c" : "#ff2e2e";
                ctx.beginPath(); ctx.roundRect(bx, by, bw * frac, 7, 3.5); ctx.fill();
              }
              ctx.font = "bold 10px 'Trebuchet MS', Verdana, sans-serif";
              ctx.textAlign = "center";
              ctx.fillStyle = "#fff";
              ctx.fillText(`${Math.max(0, m.hp)}/${m.maxHp}`, m.x, by + 6.5);
            }
          },
        });
      }
      /* jogadores reais na mesma área: sprite/traje, montaria,
         nome, nível e balão de chat, com a mesma profundidade
         de todo mundo */
      for (const ent of remoteRef.current.values()) {
        if (ent.data.area !== areaId) continue;
        const dx = ent.data.x - ent.x;
        const dy = ent.data.y - ent.y;
        const dist = Math.hypot(dx, dy);
        let remoteTraveled = 0;
        if (dist > 340) {
          ent.x = ent.data.x; ent.y = ent.data.y;
          ent.walkDist = alignWalkDistance(ent.walkDist);
        } else if (dist > 1.5) {
          /* interpolação em cruz: um eixo de cada vez, sem cortar
             na diagonal entre posições da rede. A fase do andar
             acumula só os pixels que ele realmente deslizou
             nesta tela — chegou e parou, é Idle, mesmo se o
             último pacote ainda dizia "andando". */
          const step = Math.min(dist, Math.max(150, dist * 3.2) * dt);
          const dir = cardinalDirsToward(dx, dy, ent.data.dir)[0] ?? "down";
          const [sx, sy] = DIR_VECTOR[dir];
          const axisDist = sx !== 0 ? Math.abs(dx) : Math.abs(dy);
          const move = Math.min(step, axisDist);
          ent.x += sx * move;
          ent.y += sy * move;
          remoteTraveled = move;
          ent.walkDist += move;
          ent.frame = walkPhaseFromDistance(ent.walkDist);
        }
        const walking = remoteTraveled > 0.0001;
        const rx = ent.x; const ry = ent.y;
        const remote = ent.data;
        characters({
          y: ry,
          fn: () => {
            const u = charMapScale(areaId);
            const equipOpts = {
              armorId: remote.equipped?.armadura ?? undefined,
              helmetId: remote.equipped?.elmo ?? undefined,
              shieldId: remote.equipped?.escudo ?? undefined,
              bootsId: remote.equipped?.botas ?? undefined,
              time: t,
            };
            if (remote.mounted) {
              drawMount(ctx, rx, ry, u, remote.dir, ent.frame, walking, {
                time: t,
                run: remote.run,
                walkPhase: mountPhaseFromDistance(ent.walkDist),
                drawRider: (px, py, pu, pdir) =>
                  drawPerson(ctx, px, py, pu, playableAppearance(remote), pdir, 0, false, { ...equipOpts, hideShadow: true }),
              });
            } else {
              drawPerson(ctx, rx, ry, u, playableAppearance(remote), remote.dir, ent.frame, walking, {
                /* a pé ninguém corre: sem poeira/inclinação de
                   outro jogador, mesmo de versão antiga */
                run: 0,
                /* outro jogador: passos amarrados na distância
                   que a interpolação realmente deslizou, igual
                   ao herói local (ciclo por bloco de 64) */
                walkPhase: walkPhaseFromDistance(ent.walkDist),
                attack: remote.attacking ? (t * 1.4) % 1 : undefined,
                ...equipOpts,
              });
            }
            const labelDy = (remote.mounted
              ? (areaId === "mamaco" || isMasmorra(areaId) ? 90 : 106)
              : (areaId === "mamaco" || isMasmorra(areaId) ? 68 : 80))
             ;
            label(ctx, `${remote.name}  Nv.${remote.level}`, rx, ry - labelDy, "#bfe8ff");
            /* jogador casado: cônjuge acima do nome dele */
            spouseLabel(ctx, remote.spouseName ?? "", rx, ry - labelDy);
            if (ent.speech && now < ent.speechUntil) {
              speechBubble(ctx, ent.speech, rx,
                ry - labelDy - 20 - (remote.spouseName ? 22 : 0),
                ry, camY, camX, vw, zoom);
            }
          },
        });
      }
      const h = heroRef.current;
      if (h && companionHere()) {
        const comp = companionRef.current;
        characters({
          y: comp.y,
          fn: () => {
            const compAtk = combatRef.current;
            const compAtkProg = now < compAtk.companionAttackUntil
              ? Math.min(1, (now - compAtk.companionAttackStartedAt)
                / Math.max(1, compAtk.companionAttackUntil - compAtk.companionAttackStartedAt))
              : 0;
            drawPerson(ctx, comp.x, comp.y, charMapScale(areaId), COMPANION_APP, comp.dir, comp.frame, comp.moving, {
              identity: "caua-jr", time: t,
              walkPhase: walkPhaseFromDistance(comp.walkDist),
              attack: compAtkProg > 0 ? compAtkProg : undefined,
            });
            label(ctx, `${COMPANION_NAME}  Nv.${h.level}`, comp.x, comp.y - (areaId === "mamaco" || isMasmorra(areaId) ? 74 : 87), "#b8fff2");
            if (comp.speech && now < comp.speechUntil) speechBubble(ctx, comp.speech, comp.x, comp.y - (areaId === "mamaco" || isMasmorra(areaId) ? 94 : 111), comp.y, camY, camX, vw, zoom);
          },
        });
      }
      if (h) {
        characters({
          y: pos.y,
          fn: () => {
            const u = charMapScale(areaId);
            const transition = mountTransitionRef.current;
            const transitioning = !!transition && now < transition.until;
            const onMount = !!h.mounted || transitioning;
            const drawRider = (rx: number, ry: number, ru: number, rdir: Dir) =>
              drawPerson(ctx, rx, ry, ru, h, rdir, 0, false, {
                weaponId: h.equipped?.arma ?? undefined,
                armorId: h.equipped?.armadura ?? undefined,
                helmetId: h.equipped?.elmo ?? undefined,
                shieldId: h.equipped?.escudo ?? undefined,
                bootsId: h.equipped?.botas ?? undefined,
                time: t,
                hideShadow: true,
              });
            const cbtHero = combatRef.current;
            /* círculo de efeito nos pés (2026-12-17, pedido de
               Cauã): desenhado no chão, atrás do
               sprite/montaria, acompanhando o herói — qualquer
               buff de Ataque ativo = vermelho, qualquer buff de
               Defesa ativo = verde, os dois tipos juntos = verde
               (defesa tem prioridade), nenhum = sem círculo.
               Pixel art: anel elíptico no chão com brilho suave,
               risquinhos girando e quadradinhos de energia na
               borda; não muda velocidade, movimento nem colisão. */
            const buffUntilOf = (ids: WarriorSkillId[]) => Math.max(0,
              ...ids.map((bid) => cbtHero.warriorBuffs[bid]?.until ?? 0));
            const buffCircle = h.hp > 0 && h.vocation === "guerreiro"
              ? warriorBuffCircleColor(now,
                buffUntilOf(["golpe-poderoso", "corte-giratorio", "furia", "ataque-mortal"]),
                buffUntilOf(["escudo-reforcado", "bloqueio", "resistencia", "defesa-implacavel"]))
              : null;
            if (buffCircle) {
              /* novo modelo (2026-12-17, referência de Cauã):
                 círculo mágico de runas no chão —
                 anel duplo brilhante com núcleo quase branco,
                 quatro losangos nos pontos cardeais, runinhas
                 entre eles, faíscas subindo e brilho pulsante.
                 Vermelho = ataque, verde = defesa, MESMO tamanho,
                 formato e posição nas duas cores (só a paleta
                 muda); prioridade do verde continua na lógica
                 acima (warriorBuffCircleColor). */
              const green = buffCircle === "green";
              const calm = settingsRef.current.reduceMotion;
              const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.4);
              const rx = (onMount ? 34 : 25) + pulse * 1;
              const ry = rx * 0.36;
              const cy = pos.y + 2;
              const deep = green ? "#0d7a2e" : "#a80f06";
              const main = green ? "#22e85c" : "#ff2a18";
              const bright = green ? "#4dff6e" : "#ff7a52";
              const core = green ? "#b8ffc4" : "#ffd9c4";
              const glow = green ? "rgba(46,255,94,0.95)" : "rgba(255,60,36,0.95)";
              const baseAlpha = 1;
              ctx.save();
              /* halo de luz no chão */
              ctx.beginPath();
              ctx.ellipse(pos.x, cy, rx + 6, ry + 3, 0, 0, Math.PI * 2);
              ctx.fillStyle = green
                ? `rgba(46, 230, 90, ${0.10 + pulse * 0.08})`
                : `rgba(255, 48, 28, ${0.10 + pulse * 0.08})`;
              ctx.fill();
              /* tintura escura dentro do círculo */
              ctx.beginPath();
              ctx.ellipse(pos.x, cy, rx, ry, 0, 0, Math.PI * 2);
              ctx.fillStyle = green ? "rgba(8, 90, 34, 0.22)" : "rgba(110, 10, 4, 0.22)";
              ctx.fill();
              const ring = (rrx: number, rry: number, width: number, color: string, blur: number) => {
                ctx.beginPath();
                ctx.ellipse(pos.x, cy, rrx, rry, 0, 0, Math.PI * 2);
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.shadowColor = glow;
                ctx.shadowBlur = blur;
                ctx.stroke();
              };
              /* anel externo: base escura, corpo vivo, núcleo quente */
              ring(rx, ry, 5, deep, 11 + pulse * 6);
              ring(rx, ry, 2.8, main, 9 + pulse * 6);
              ring(rx, ry, 1.2, core, 5 + pulse * 3);
              /* anel interno fino */
              ring(rx * 0.8, ry * 0.8, 1.8, main, 6 + pulse * 4);
              ring(rx * 0.8, ry * 0.8, 1, bright, 4);
              /* arcos de energia girando devagar entre os anéis */
              ctx.beginPath();
              ctx.ellipse(pos.x, cy, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
              ctx.strokeStyle = bright;
              ctx.globalAlpha = baseAlpha * (0.55 + pulse * 0.35);
              ctx.lineWidth = 2;
              ctx.setLineDash([16, 22]);
              ctx.lineDashOffset = calm ? 0 : -t * 18;
              ctx.shadowColor = glow;
              ctx.shadowBlur = 7;
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.globalAlpha = baseAlpha;
              /* runinhas entre os losangos: risquinhos radiais com
                 brilho alternado, girando bem devagar */
              const runeSpin = calm ? 0 : t * 0.22;
              ctx.lineCap = "round";
              for (let i = 0; i < 12; i++) {
                const ang = (i / 12) * Math.PI * 2 + runeSpin;
                const inner = 0.86, outer = 0.97;
                const x1 = pos.x + Math.cos(ang) * rx * inner;
                const y1 = cy + Math.sin(ang) * ry * inner;
                const x2 = pos.x + Math.cos(ang) * rx * outer;
                const y2 = cy + Math.sin(ang) * ry * outer;
                const tw = calm ? 0.8 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7));
                ctx.globalAlpha = baseAlpha * tw;
                ctx.strokeStyle = bright;
                ctx.lineWidth = 2;
                ctx.shadowColor = glow;
                ctx.shadowBlur = 6;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                /* travessãozinho da runa */
                const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
                const tx = -Math.sin(ang) * 2.6, ty = Math.cos(ang) * 1.4;
                ctx.moveTo(mx - tx, my - ty);
                ctx.lineTo(mx + tx, my + ty);
                ctx.stroke();
              }
              ctx.globalAlpha = baseAlpha;
              /* quatro losangos cardeais (esq/dir deitados, cima/
                 baixo em pé), com miolo claro */
              const diamond = (dx: number, dy: number, w: number, hgt: number) => {
                ctx.beginPath();
                ctx.moveTo(dx, dy - hgt);
                ctx.lineTo(dx + w, dy);
                ctx.lineTo(dx, dy + hgt);
                ctx.lineTo(dx - w, dy);
                ctx.closePath();
                ctx.fillStyle = main;
                ctx.shadowColor = glow;
                ctx.shadowBlur = 12 + pulse * 7;
                ctx.fill();
                ctx.strokeStyle = core;
                ctx.lineWidth = 1.4;
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(dx, dy - hgt * 0.45);
                ctx.lineTo(dx + w * 0.45, dy);
                ctx.lineTo(dx, dy + hgt * 0.45);
                ctx.lineTo(dx - w * 0.45, dy);
                ctx.closePath();
                ctx.fillStyle = core;
                ctx.fill();
              };
              diamond(pos.x - rx, cy, 6.5, 3.8);
              diamond(pos.x + rx, cy, 6.5, 3.8);
              diamond(pos.x, cy - ry, 3.8, 5.5);
              diamond(pos.x, cy + ry, 3.8, 5.5);
              /* faíscas: pontinhos e estrelinhas de 4 pontas
                 subindo ao redor, nascendo e apagando */
              for (let i = 0; i < 14; i++) {
                const seed = i * 2.39996; /* ângulo dourado: espalha bem */
                const cyc = calm ? 0.5 : ((t * 0.55 + i * 0.37) % 1);
                const ang = seed + (calm ? 0 : t * 0.35);
                const rad = 0.72 + ((i * 37) % 45) / 100;
                const px = Math.round(pos.x + Math.cos(ang) * rx * rad);
                const py = Math.round(cy + Math.sin(ang) * ry * rad - 3 - cyc * 14);
                const fade = Math.sin(cyc * Math.PI);
                ctx.globalAlpha = baseAlpha * fade * (0.5 + pulse * 0.5);
                ctx.fillStyle = bright;
                ctx.shadowColor = glow;
                ctx.shadowBlur = 8;
                if (i % 3 === 0) {
                  const s = 3.2 + fade * 2.2;
                  ctx.beginPath();
                  ctx.moveTo(px, py - s);
                  ctx.lineTo(px + s * 0.32, py - s * 0.32);
                  ctx.lineTo(px + s, py);
                  ctx.lineTo(px + s * 0.32, py + s * 0.32);
                  ctx.lineTo(px, py + s);
                  ctx.lineTo(px - s * 0.32, py + s * 0.32);
                  ctx.lineTo(px - s, py);
                  ctx.lineTo(px - s * 0.32, py - s * 0.32);
                  ctx.closePath();
                  ctx.fill();
                } else {
                  ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
                }
              }
              ctx.restore();
            }
            const principalDown = usesPrincipalAnim(h.style) && h.hp <= 0
              && now < cbtHero.heroDeathUntil + 400;
            if (principalDown) {
              /* morte do Personagem Principal no mapa: quadros da
                 folha até cair deitado, antes de acordar */
              const deathProg = Math.min(1, Math.max(0,
                (now - cbtHero.heroDeathStartedAt)
                / Math.max(1, cbtHero.heroDeathUntil - cbtHero.heroDeathStartedAt)));
              drawPerson(ctx, pos.x, pos.y, u, h, pos.dir, 0, false, {
                time: t,
                principalAnim: "morrendo",
                principalProgress: deathProg,
              });
            } else if (transitioning && transition) {
              drawMountTransition(ctx, pos.x, pos.y, u, transition.kind,
                (now - (transition.startedAt ?? now)) / 700, t, drawRider);
            } else if (h.mounted) {
              drawMount(ctx, pos.x, pos.y, u, pos.dir, pos.frame, pos.moving, {
                time: t,
                run: pos.run,
                walkPhase: mountPhaseFromDistance(pos.walkDist),
                drawRider,
              });
            } else {
              /* ataque automático/habilidade no mapa: animação do
                 traje (soco/chute, corte, aura...) virado para o mob */
              const cbt = combatRef.current;
              const atkActive = now < cbt.heroAttackUntil;
              const atkProg = atkActive
                ? Math.min(1, (now - cbt.heroAttackStartedAt)
                  / Math.max(1, cbt.heroAttackUntil - cbt.heroAttackStartedAt))
                : 0;
              drawPerson(ctx, pos.x, pos.y, u, h, pos.dir, pos.frame, pos.moving, {
                run: 0,
                /* passos amarrados na distância realmente
                   percorrida acumulada (walkDist: 1 pose a cada
                   16px, ciclo inteiro por bloco de 64, contato
                   no centro do bloco, nas quatro direções e em
                   qualquer traje). Empurrando parede ou com o
                   joystick solto ele está parado: Idle virado
                   para a última direção, sem andar no lugar. */
                walkPhase: walkPhaseFromDistance(pos.walkDist),
                weaponId: h.equipped?.arma ?? undefined,
                armorId: h.equipped?.armadura ?? undefined,
                helmetId: h.equipped?.elmo ?? undefined,
                shieldId: h.equipped?.escudo ?? undefined,
                bootsId: h.equipped?.botas ?? undefined,
                time: t,
                attack: atkActive ? atkProg : undefined,
                goldenAnim: atkActive && h.style === "dourado"
                  ? (cbt.heroSkillFx
                    ? ((["tiro", "raio", "bola"] as const)[cbt.attackCount % 3] ?? "tiro")
                    : (cbt.attackCount % 2 === 0 ? "soco" : "chute"))
                  : undefined,
                goldenProgress: atkProg,
                coelhoAnim: atkActive && h.style === "coelho"
                  ? (cbt.heroSkillFx ? "asas" : "ataque") : undefined,
                coelhoProgress: atkProg,
                prateadoAnim: atkActive && h.style === "prateado"
                  ? (cbt.heroSkillFx ? "habilidade" : "ataque") : undefined,
                prateadoProgress: atkProg,
                criadorAnim: atkActive && h.style === "criador"
                  ? (cbt.heroSkillFx ? "habilidade" : "ataque") : undefined,
                criadorProgress: atkProg,
                sombrioAnim: atkActive && h.style === "sombrio"
                  ? (cbt.heroSkillFx ? "habilidade" : "ataque") : undefined,
                sombrioProgress: atkProg,
                /* Personagem Principal: ataque/habilidade sempre
                   com a espadinha azul da folha na direção que ele
                   olha, qualquer que seja a arma equipada (o dano
                   continua sendo o da arma de verdade); levando
                   dano mostra os quadros RECEBER DANO */
                principalAnim: usesPrincipalAnim(h.style)
                  ? (now < cbt.heroHurtUntil ? "dano"
                    : atkActive ? (cbt.heroSkillFx ? "habilidade" : "ataque")
                    : undefined)
                  : undefined,
                principalProgress: usesPrincipalAnim(h.style) && now < cbt.heroHurtUntil
                  ? Math.min(1, Math.max(0, (now - cbt.heroHurtStartedAt)
                    / Math.max(1, cbt.heroHurtUntil - cbt.heroHurtStartedAt)))
                  : atkProg,
              });
            }
            ctx.globalAlpha = 1;
            const heroNameY = pos.y - (onMount ? (areaId === "mamaco" || isMasmorra(areaId) ? 90 : 106) : (areaId === "mamaco" || isMasmorra(areaId) ? 68 : 80));
            label(ctx, `${h.name}  Nv.${h.level}`, pos.x, heroNameY,
              partyRef.current && partyRef.current.members.length >= 2 ? "#7dff8a" : "#ffe9b8");
            /* herói casado: cônjuge acima do nome dele */
            spouseLabel(ctx, h.spouse?.name ?? "", pos.x, heroNameY);
            const hs = heroSpeechRef.current;
            if (hs.text && now < hs.until) speechBubble(ctx, hs.text, pos.x,
              pos.y - (onMount ? (areaId === "mamaco" || isMasmorra(areaId) ? 110 : 126) : (areaId === "mamaco" || isMasmorra(areaId) ? 88 : 104))
                - (h.spouse?.name ? 22 : 0),
              pos.y, camY, camX, vw, zoom);
          },
        });
      }
      /* camada Effects: por cima de Environment/Characters/
         Foreground já ordenados pelo Y-Sort no flush */
      layers.effects(() => {
      /* efeitos de golpe e números de dano subindo no mapa */
      {
        const cbt = combatRef.current;
        cbt.bursts = cbt.bursts.filter((b) => now - b.startedAt < 420);
        for (const b of cbt.bursts) {
          const k = Math.max(0, Math.min(1, (now - b.startedAt) / 420));
          const radius = (b.big ? 26 : 16) + k * (b.big ? 58 : 38);
          ctx.save();
          ctx.globalAlpha = (1 - k) * 0.85;
          const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, radius);
          g.addColorStop(0, "#ffffff");
          g.addColorStop(0.35, b.color);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(b.x, b.y, radius, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        cbt.floaters = cbt.floaters.filter((f) => now - f.startedAt < 1150);
        for (const f of cbt.floaters) {
          const k = Math.max(0, Math.min(1, (now - f.startedAt) / 1150));
          const fy = f.y - k * 52;
          ctx.save();
          ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          ctx.font = "900 21px 'Trebuchet MS', Verdana, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "rgba(20,10,4,0.9)";
          ctx.strokeText(f.text, f.x, fy);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, fy);
          ctx.restore();
        }
      }

      // vinheta da caverna/masmorra/calabouço: bordas mais
      // escuras, centro (herói, Cauã jr e nomes) sempre legível
      if (areaId === "caverna" || areaId === "calabouco" || isMasmorra(areaId)) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.36, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
        g.addColorStop(0, "rgba(8,4,18,0)");
        g.addColorStop(0.62, "rgba(8,4,18,0.18)");
        g.addColorStop(1, "rgba(8,4,18,0.66)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);
      }
      }); /* fim da camada Effects */

      /* desenha o quadro nas camadas: Background -> Ground ->
         Environment+Characters+Foreground (Y-Sort) -> Effects */
      layers.flush();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  /* ---------- toque/clique no mapa: andar até o ponto ---------- */
  const mapPointer = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (screen !== "game" || pausedRef.current || !heroRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cam = camRef.current;
    /* com o jogo girado por conta própria (aparelho deitado,
       viewport em pé), o dedo vem na coordenada da tela e o
       mapa vive na coordenada local do palco: converter antes
       de mirar o bloco, senão o toque anda para o lado errado */
    const ponto = pontoLocalDoPalco(e.clientX, e.clientY, rect);
    const worldX = cam.x + ponto.x / cam.zoom;
    const worldY = cam.y + ponto.y / cam.zoom;
    const areaId = areaRef.current;
    /* editor completo aberto na trilha: o toque no mapa não
       anda. Mover: tocar num objeto seleciona ele (o menor por
       cima ganha), tocar no chão marca a prévia fantasma no
       centro do bloco (grade 64). Adicionar: marca onde o novo
       nasce. Terreno: marca o mesmo bloco 64x64 do movimento
       para pintar inteiro. Confirmar/cancelar/apagar ficam
       na barra. */
    if (objectEditorRef.current.open && isTrailArea(areaId)) {
      const editor = objectEditorRef.current;
      const block = tileOf(worldX, worldY, areaId);
      const clampPreview = (hitR: number, hitTop: number) => ({
        x: Math.max(Math.min(hitR, 140), Math.min(MAP_W - Math.min(hitR, 140), block.x)),
        y: Math.max(Math.min(hitTop, 240), Math.min(MAP_H - 32, block.y)),
      });
      if (editor.mode === "terreno") {
        /* mesmo bloco do movimento: centro 48+64k (tileOf),
           preso aos centros que cobrem o mapa */
        setEditorPreview({
          x: Math.max(TILE_OFFSET, Math.min(MAP_W - 16, block.x)),
          y: Math.max(TILE_OFFSET, Math.min(MAP_H + 16, block.y)),
        });
        setEditorMinimized(true);
        buzz(12);
        return;
      }
      if (editor.mode === "adicionar") {
        const big = editor.catalogKind === "casa";
        setEditorPreview(clampPreview(big ? 130 : 48, big ? 220 : 90));
        setEditorMinimized(true);
        buzz(12);
        return;
      }
      const hits = editorEditables(areaId).filter((obj) =>
        !obj.removed
        && Math.abs(worldX - obj.x) <= obj.hitR
        && worldY >= obj.y - obj.hitTop - 8 && worldY <= obj.y + 26);
      hits.sort((a, b) =>
        (a.hitR * a.hitTop) - (b.hitR * b.hitTop)
        || Math.hypot(worldX - a.x, worldY - a.y)
          - Math.hypot(worldX - b.x, worldY - b.y));
      const hit = hits[0];
      if (hit && hit.id !== editor.selectedId) {
        setEditorSelectedId(hit.id);
        setEditorPreview(null);
        setEditorListOpen(false);
        setEditorMinimized(true);
        playSound(620);
        buzz(15);
        return;
      }
      const selected = editor.selected;
      if (selected) {
        setEditorPreview(clampPreview(selected.hitR, selected.hitTop));
        setEditorMinimized(true);
        buzz(12);
      } else {
        showToast("Toca num objeto do mapa para selecionar ele, cara — árvore, casa, NPC, mob, qualquer um.");
        buzz(12);
      }
      return;
    }
    /* tocar em alguém (jogador online ou NPC) abre o menu da
       pessoa — Adicionar amigo e Ver perfil, e Casar só se for
       jogador online — em vez de
       andar até lá. A caixa é justa no corpo do boneco (nome
       fica acima, fora dela) para o clique de andar perto de
       gente continuar andando; quem estiver mais perto do
       toque ganha. Tocar em si mesmo ou no Cauã jr anda normal. */
    {
      let bestMenu: PersonMenu | null = null;
      let bestScore = Infinity;
      const considerPerson = (
        x: number, y: number, top: number, menu: PersonMenu,
      ) => {
        if (Math.abs(worldX - x) > 44) return;
        if (worldY < y - top || worldY > y + 28) return;
        const score = Math.hypot(worldX - x, worldY - (y - 36));
        if (score < bestScore) { bestScore = score; bestMenu = menu; }
      };
      for (const ent of remoteRef.current.values()) {
        if (ent.data.area !== areaId || ent.data.id === selfIdRef.current) continue;
        considerPerson(ent.x, ent.y, ent.data.mounted ? 124 : 104,
          { kind: "player", player: ent.data, view: "menu" });
      }
      for (const npc of NPCS) {
        if ((npc.area ?? "vila") !== areaId) continue;
        if (trailObjectRemoved(`npc-${npc.id}`)) continue;
        const np = npcPos(npc.id);
        considerPerson(np.x, np.y, npc.small ? 72 : 104,
          { kind: "npc", npc, view: "menu" });
      }
      if (bestMenu) {
        autoRef.current = null;
        pendingTalkRef.current = null;
        setPersonMenu(bestMenu);
        playSound(620); buzz(15);
        return;
      }
    }
    const pos = posRef.current;
    const grid = settingsRef.current.gridMovement;
    /* bloco com monstro não é destino do clique (anda até o lado) */
    const monsterTile = (x: number, y: number) => monstersRef.current.some((m) =>
      m.area === areaId && m.alive
      && (sameTile(x, y, m.x, m.y, areaId)
        || (m.step !== null && sameTile(x, y, m.step.toX, m.step.toY, areaId))));
    /* tocar/clicar no Cristal da Praça: perto, salva o
       checkpoint na hora; de longe, anda até perto dele e
       salva ao chegar (pendingCheckpointRef no loop) */
    if (areaId === "vila" && Math.abs(worldX - 800) < 78 && worldY > 424 && worldY < 604) {
      if (Math.hypot(pos.x - 800, pos.y - 560) < 130) {
        autoRef.current = null;
        saveCheckpoint();
        return;
      }
      const dest = grid
        ? nearestTilePoint(800, 648, areaId, monsterTile)
        : nearestFreePoint(800, 648, areaId);
      const path = grid
        ? findTilePath(pos.x, pos.y, dest.x, dest.y, areaId, monsterTile)
        : findPath(pos.x, pos.y, dest.x, dest.y, areaId);
      if (path && path.length > 0) {
        autoRef.current = { dest, path, stuckFor: 0, repaths: 0 };
        pendingCheckpointRef.current = true;
        buzz(18);
      }
      return;
    }
    const clickBlocked = (x: number, y: number) => monstersRef.current.some((m) =>
      m.area === areaId && m.alive
      && Math.hypot(x - m.x, y - m.y) < monsterBodyRadius(m) + 13);
    /* por bloco: o toque mira um bloco da grade e o caminho é
       calculado bloco a bloco; livre: ponto e caminho de antes */
    const dest = grid
      ? nearestTilePoint(worldX, worldY, areaId, monsterTile)
      : nearestFreePoint(worldX, worldY, areaId, clickBlocked);
    if (grid ? sameTile(dest.x, dest.y, pos.x, pos.y, areaId)
      : Math.hypot(dest.x - pos.x, dest.y - pos.y) < 10) {
      autoRef.current = null;
      return;
    }
    const path = grid
      ? findTilePath(pos.x, pos.y, dest.x, dest.y, areaId, monsterTile)
      : findPath(pos.x, pos.y, dest.x, dest.y, areaId, clickBlocked);
    if (!path || path.length === 0) return;
    pendingTalkRef.current = null;
    autoRef.current = { dest, path, stuckFor: 0, repaths: 0 };
    buzz(18);
  };

  /* ---------- joystick ---------- */
  const joyPointer = (e: ReactPointerEvent<HTMLDivElement>, end = false) => {
    const el = e.currentTarget;
    if (end) {
      joyRef.current = { x: 0, y: 0 };
      joyAxisRef.current = null;
      setKnob({ x: 0, y: 0 });
      return;
    }
    autoRef.current = null; // joystick assume e cancela o destino do toque
    pendingTalkRef.current = null;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    /* idem no joystick: empurrar para cima com o jogo deitado
       tem que andar para cima no mapa, não para o lado */
    const vetor = vetorLocalDoPalco(
      e.clientX - (rect.left + rect.width / 2),
      e.clientY - (rect.top + rect.height / 2),
    );
    const dx = vetor.x;
    const dy = vetor.y;
    const max = rect.width / 2 - 29;
    /* A força do empurrão só vale para a velocidade da montaria
       (a pé não acelera), e o botão trava no eixo dominante:
       empurrar no canto nunca
       anda na diagonal. A pequena folga evita tremedeira bem nos 45°. */
    const len = Math.min(max, Math.hypot(dx, dy));
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    let axis = joyAxisRef.current;
    if (!axis || len < 7) axis = absX >= absY ? "x" : "y";
    else if (axis === "x" && absY > absX * 1.15) axis = "y";
    else if (axis === "y" && absX > absY * 1.15) axis = "x";
    joyAxisRef.current = axis;
    const knobX = axis === "x" ? Math.sign(dx) * len : 0;
    const knobY = axis === "y" ? Math.sign(dy) * len : 0;
    joyRef.current = { x: knobX / max, y: knobY / max };
    setKnob({ x: knobX, y: knobY });
  };

  /* ================= telas ================= */

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#1d1408] px-6">
        <div className="rounded-2xl border-4 border-[#8a5a2b] bg-[#f3dfae] px-8 py-6 text-center shadow-2xl">
          <p className="text-xl font-black text-[#4a2c10]">Vale do Amanhecer</p>
          <p className="mt-1 text-sm font-semibold text-[#7a5a30]">Carregando seu herói...</p>
        </div>
      </div>
    );
  }

  /* fundo próprio do Vale para a seleção de personagem:
     amanhecer sobre a vila e a Taverna do Tom. Os slots visíveis
     são só do dono atual: boneco local sem login ou conta
     logada. Personagem de conta registrada sem login não
     aparece em lugar nenhum da seleção (nem sprite, nome, nível
     ou painel), mas também não bloqueia nada: slot vazio cria
     boneco local novo e só fica um aviso discreto para entrar
     na conta e ver os personagens salvos nela. */
  const hasCharacters = slots.some(Boolean);
  const hasHiddenAccountCharacters =
    !account && !!hiddenAccountUsername && hiddenAccountHasCharacters;
  const visibleSlots = slots;
  const selectedSave = slots[selectedSlot] ?? null;
  const deleteSave = deleteSlotIndex !== null
    ? slots[deleteSlotIndex] ?? null
    : null;
  /* janela da conta: pelo Menu, Salvar conta cria login e
     senha e guarda os personagens atuais (opcional, só para
     quem quiser); pela tela inicial, só Entrar na conta com
     login e senha, ou sair da conta já logado. Conta nova não
     nasce na tela inicial e JOGAR nunca exige conta. Dentro
     do jogo não tem Entrar/Minha conta */
  const accountModal = accountOpen && (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center"
      onClick={(e) => { if (e.target === e.currentTarget && !accountBusy) setAccountOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label="Conta do jogador"
        className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-black leading-tight">
              {account ? "Conta do jogador" : accountMode === "criar" ? "Salvar conta" : "Entrar na conta"}
            </p>
            <p className="text-xs font-bold uppercase tracking-wide text-[#7a5a30]">Vale do Amanhecer</p>
          </div>
          <button type="button" onClick={() => setAccountOpen(false)} aria-label="Fechar conta"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#8a5a2b] bg-[#fff8e2] text-lg font-black text-[#7a4a00] active:scale-95">✕</button>
        </div>
        {account ? (
          <div className="mt-3">
            <p className="rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 font-bold">
              Você está na conta <b>{account.username}</b>, sincronizado. Jogando logado, seus
              personagens salvam nela automaticamente e dá para continuar em outro aparelho
              entrando com o mesmo usuário e senha.
            </p>
            {accountNotice && (
              <p className="mt-2 rounded-2xl bg-[#dff3d8] p-3 text-sm font-bold text-[#1e5c2e]">{accountNotice}</p>
            )}
            <button type="button" disabled={accountBusy} onClick={() => void logoutAccount()}
              className="mt-3 w-full rounded-2xl border-b-8 border-[#7a1f16] bg-[#c0392b] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2 disabled:opacity-60">
              {accountBusy ? "Saindo..." : "Sair da conta"}
            </button>
            <p className="mt-2 text-center text-xs font-semibold text-[#7a5a30]">
              Sair volta à tela inicial, sem apagar nenhum personagem. Depois de sair, os personagens da conta ficam escondidos até entrar de novo aqui fora do jogo, e o boneco deste aparelho volta para a seleção.
            </p>
          </div>
        ) : (
          <form className="mt-3" onSubmit={(e) => { e.preventDefault(); void submitAccount(); }}>
            <p className="mt-3 text-sm font-semibold text-[#5a3d1a]">
              {accountMode === "criar"
                ? "Cria login e senha para salvar seus personagens atuais na conta e não perder eles. É opcional: sem salvar, você continua jogando normalmente neste aparelho. Depois de salvar, esta opção some do Menu e ele volta ao normal."
                : hasHiddenAccountCharacters
                  ? "Seus personagens salvos na conta só aparecem depois de entrar com login e senha. Sem entrar, você pode apertar JOGAR, criar um personagem novo e jogar normalmente neste aparelho."
                  : "Entra com login e senha para baixar seus personagens neste aparelho. Os personagens daqui ficam guardados e voltam ao sair da conta."}
            </p>
            <label className="mt-3 block font-black" htmlFor="account-username">Login</label>
            <input id="account-username" maxLength={40} value={accountUser}
              onChange={(e) => setAccountUser(e.target.value)}
              autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              placeholder="ex.: caua"
              className="mt-1 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-4 py-3 font-bold text-[#3a2410] outline-none focus:border-[#c98a2d]" />
            {accountMode === "criar" && (
              <p className="mt-1 text-xs font-semibold text-[#7a5a30]">Login novo é só letras, cara — sem nome vulgar, sem número e sem caractere especial.</p>
            )}
            <label className="mt-3 block font-black" htmlFor="account-password">Senha</label>
            <input id="account-password" maxLength={128} type="password" value={accountPassword}
              onChange={(e) => setAccountPassword(e.target.value)}
              autoComplete={accountMode === "criar" ? "new-password" : "current-password"}
              placeholder="mínimo 8 caracteres"
              className="mt-1 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-4 py-3 font-bold text-[#3a2410] outline-none focus:border-[#c98a2d]" />
            {accountMode === "criar" && (
              <>
                <label className="mt-3 block font-black" htmlFor="account-confirm">Confirmar senha</label>
                <input id="account-confirm" maxLength={128} type="password" value={accountConfirm}
                  onChange={(e) => setAccountConfirm(e.target.value)}
                  autoComplete="new-password" placeholder="digita a senha de novo"
                  className="mt-1 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-4 py-3 font-bold text-[#3a2410] outline-none focus:border-[#c98a2d]" />
              </>
            )}
            {accountError && (
              <p role="alert" className="mt-3 rounded-2xl bg-[#f8d7d2] p-3 text-sm font-black text-[#7a1f16]">{accountError}</p>
            )}
            {accountNotice && !accountError && (
              <p className="mt-3 rounded-2xl bg-[#dff3d8] p-3 text-sm font-bold text-[#1e5c2e]">{accountNotice}</p>
            )}
            <button type="submit" disabled={accountBusy}
              className="mt-4 w-full rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2 disabled:opacity-60">
              {accountBusy
                ? (accountMode === "criar" ? "Salvando conta..." : "Entrando...")
                : accountMode === "criar"
                  ? "Salvar conta"
                  : "Entrar na conta"}
            </button>
            <button type="button" disabled={accountBusy}
              onClick={() => {
                setAccountOpen(false);
                /* sem conta também joga: da tela inicial, vai
                   direto para a seleção criar o boneco, mesmo com
                   conta registrada escondida neste aparelho */
                if (accountOrigin === "title") {
                  playSound(700);
                  setSelectedSlot(activeSlot >= 0 && slots[activeSlot] ? activeSlot : Math.max(0, slots.findIndex(Boolean)));
                  setScreen("select");
                }
              }}
              className="mt-2 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-5 py-3 font-black text-[#7a4a00] active:scale-[0.99] disabled:opacity-60">
              {accountOrigin === "menu" ? "Agora não — jogar sem conta" : "Jogar sem conta"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
  const optionsModal = titleOptionsOpen && (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/55 p-3 pb-safe sm:items-center"
      onClick={(e) => { if (e.target === e.currentTarget) setTitleOptionsOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label="Opções do jogo"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-black leading-tight">Opções</p>
            <p className="text-xs font-bold uppercase tracking-wide text-[#7a5a30]">Vale do Amanhecer</p>
          </div>
          <button type="button" onClick={() => setTitleOptionsOpen(false)} aria-label="Fechar opções"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#8a5a2b] bg-[#fff8e2] text-lg font-black text-[#7a4a00] active:scale-95">✕</button>
        </div>
        <div className="mt-3 space-y-2">
          {([
            { key: "sound" as const, label: "Efeitos sonoros", desc: "Sons ao coletar, abrir painéis e levar dano.", value: settings.sound },
            { key: "vibration" as const, label: "Vibração", desc: "O celular vibra ao coletar item e levar dano.", value: settings.vibration },
            { key: "reduceMotion" as const, label: "Reduzir animações", desc: "Para o balanço do herói, avisos e transições.", value: settings.reduceMotion },
                    { key: "compoundTreeTest" as const, label: "Árvore composta (teste)", desc: "Primeiro teste de objeto composto: uma árvore completa na Região Oeste, perto da entrada, com tronco marrom, copa acima, sombra única e colisão só no pé do tronco (passa por baixo da copa). Desligue para voltar à árvore antiga no mesmo lugar.", value: settings.compoundTreeTest },
          ]).map((row) => (
            <button key={row.key} type="button" role="switch" aria-checked={row.value}
              aria-label={`${row.label}: ${row.value ? "ligado" : "desligado"}`}
              onClick={() => toggleSetting(row.key, row.value)}
              className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
              <span className="min-w-0 flex-1">
                <span className="block font-black">{row.label}</span>
                <span className="block text-xs font-semibold text-[#7a5a30]">{row.desc}</span>
              </span>
              <span aria-hidden="true" className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] transition-colors ${row.value ? "border-[#1e5c2e] bg-[#2ea86a]" : "border-[#a88a5a] bg-[#d8c28a]"}`}>
                <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${row.value ? "left-[26px]" : "left-[3px]"}`} />
              </span>
              <b className={`w-14 shrink-0 text-right text-sm ${row.value ? "text-[#1e7a3c]" : "text-[#7a5a30]"}`}>{row.value ? "Ligado" : "Desligado"}</b>
            </button>
          ))}
          <button type="button" role="switch" aria-checked={minimapOpen}
            aria-label={`Mini mapa: ${minimapOpen ? "mostrando" : "oculto"}`}
            onClick={toggleMinimap}
            className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
            <span className="min-w-0 flex-1">
              <span className="block font-black">Mini mapa</span>
              <span className="block text-xs font-semibold text-[#7a5a30]">Mostra o mapinha preto no canto, que vai abrindo conforme você explora.</span>
            </span>
            <span aria-hidden="true" className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] transition-colors ${minimapOpen ? "border-[#1e5c2e] bg-[#2ea86a]" : "border-[#a88a5a] bg-[#d8c28a]"}`}>
              <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${minimapOpen ? "left-[26px]" : "left-[3px]"}`} />
            </span>
            <b className={`w-14 shrink-0 text-right text-sm ${minimapOpen ? "text-[#1e7a3c]" : "text-[#7a5a30]"}`}>{minimapOpen ? "Ligado" : "Desligado"}</b>
          </button>
        </div>
        <button type="button" onClick={() => setTitleOptionsOpen(false)}
          className="mt-4 w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
          Fechar
        </button>
      </div>
    </div>
  );
  const deleteModal = deleteSave && deleteSlotIndex !== null && (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 pb-safe">
      <div role="dialog" aria-modal="true" aria-label={`Confirmar apagar o personagem ${deleteSave.hero.name}`}
        className="w-full max-w-sm rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-5 text-center text-[#3a2410] shadow-2xl">
        <div className="flex justify-center">
          <HeroPreviewBox width={120} height={deleteSave.hero.style === "principal" ? 122 : 110} size={280}><HeroSprite app={deleteSave.hero} size={280} equipped={deleteSave.hero.equipped} /></HeroPreviewBox>
        </div>
        <p className="text-lg font-black">Apagar {deleteSave.hero.name}?</p>
        <p className="mt-2 text-sm font-semibold text-[#7a5a30]">
          O personagem do slot {deleteSlotIndex + 1} (nível {deleteSave.hero.level}, {deleteSave.hero.gold} de ouro) e todo o progresso dele serão apagados para sempre. Os outros personagens ficam intactos.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setDeleteSlotIndex(null)}
            className="rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-4 py-3 font-black text-[#7a5a30]">
            Cancelar
          </button>
          <button type="button" onClick={() => deleteCharacter(deleteSlotIndex)}
            aria-label={`Apagar o personagem ${deleteSave.hero.name} para sempre`}
            className="rounded-2xl border-b-8 border-[#7a1410] bg-[#c93a26] px-4 py-3 font-black text-white active:translate-y-1 active:border-b-2">
            Apagar personagem
          </button>
        </div>
      </div>
    </div>
  );

  /* ---------- menu inicial (imagem de Cauã) ----------
     A imagem que Cauã mandou é o menu inicial do jogo: aparece ao
     abrir, ao sair pelo Logout e ao fechar e entrar de novo —
     nunca cai direto no mapa. Ela ocupa a tela sem deformar
     (palco na proporção 9:16 da imagem, com a mesma imagem
     borrada atrás preenchendo as sobras no celular e no
     desktop) e os botões de verdade ficam invisíveis por cima
     do MENU e do JOGAR desenhados nela, alinhados em qualquer
     tamanho de tela: JOGAR abre a seleção de personagem, MENU
     abre as opções. Conta é opcional: JOGAR entra direto na
     seleção, onde dá para criar o boneco e jogar normalmente
     sem conta nenhuma. Embaixo do JOGAR fica só Entrar na
     conta, para quem já tem conta baixar os personagens;
     logado, a barrinha mostra a conta e o sair. Conta nova
     nasce pelo Salvar conta do Menu, dentro do jogo. Sem
     login, personagem de conta registrada continua escondido
     à parte, sem bloquear JOGAR nem criar boneco local novo. */
  if (screen === "title") {
    return (
      <OneScreen maxWidth="100%" className={`relative overflow-hidden bg-[#2a1450] text-[#fff7e0] ${settings.reduceMotion ? "reduce-motion" : ""}`}>
        <img src={menuInicialUrl} alt="" aria-hidden="true" draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-70 blur-2xl" />
        <div className="absolute inset-0 bg-[#2a1450]/35" aria-hidden="true" />
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          <div className="relative aspect-[9/16] max-h-full max-w-full shadow-[0_0_60px_rgba(0,0,0,0.65)]"
            style={{ width: "min(100%, calc(100dvh * 9 / 16))" }}>
            <img src={menuInicialUrl} draggable={false}
              alt="Vale do Amanhecer — RPG 2D, explore a vila, a floresta e a caverna."
              className="absolute inset-0 h-full w-full select-none object-cover" />
            <button type="button" onClick={() => { playSound(520); setTitleOptionsOpen(true); }}
              aria-label="MENU — abrir opções do jogo"
              className="absolute left-[1%] top-[0.4%] h-[5.6%] w-[24%] rounded-[14%] bg-transparent transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#ffd23e] active:bg-white/20">
              <span className="sr-only">MENU</span>
            </button>
            <button type="button"
              onClick={() => {
                playSound(700);
                setSelectedSlot(activeSlot >= 0 && slots[activeSlot] ? activeSlot : Math.max(0, slots.findIndex(Boolean)));
                setScreen("select");
              }}
              aria-label={hasCharacters
                ? "JOGAR — selecionar personagem"
                : "JOGAR — criar seu personagem, sem precisar de conta"}
              className="absolute left-[8%] top-[81.2%] h-[9.4%] w-[84%] rounded-[999px] bg-transparent transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#ffd23e] active:bg-white/20">
              <span className="sr-only">JOGAR</span>
            </button>
            {/* conta fora do jogo, embaixo do JOGAR */}
            <div className="absolute inset-x-[4%] bottom-[0.9%] z-20 rounded-[999px] bg-[#2a1450]/40 p-1 shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-[2px]">
              {account ? (
                <button type="button" onClick={() => openAccount("entrar", "title")}
                  aria-label={`Conta ${account.username}, sincronizado. Ver a conta e sair`}
                  className="mx-auto flex min-h-12 w-[86%] items-center justify-center gap-2 rounded-full border-[3px] border-[#ffd23e] bg-[#2a1450]/90 px-4 py-2 text-base font-black text-[#ffe9b8] shadow-[0_8px_20px_rgba(0,0,0,0.55)] backdrop-blur-sm active:scale-[0.98] sm:text-lg">
                  <span className="min-w-0 truncate">Conta: {account.username}</span>
                  <span aria-hidden="true" className="shrink-0 rounded-full bg-[#2ea86a] px-2 py-0.5 text-xs font-black text-white">salva</span>
                </button>
              ) : (
                <button type="button" onClick={() => openAccount("entrar", "title")}
                  aria-label={hiddenAccountUsername
                    ? `Entrar como ${hiddenAccountUsername} com login e senha e baixar seus personagens`
                    : "Entrar na conta com login e senha e baixar seus personagens"}
                  className="mx-auto flex min-h-12 w-[86%] items-center justify-center rounded-full border-[3px] border-[#9fd8ff] bg-[#1d4e9e]/92 px-4 py-2 text-base font-black text-white shadow-[0_8px_20px_rgba(0,0,0,0.55)] backdrop-blur-sm [text-shadow:0_2px_0_rgba(0,0,0,0.45)] active:scale-[0.98] sm:text-lg">
                  <span className="min-w-0 truncate">
                    {hiddenAccountUsername ? `Entrar como ${hiddenAccountUsername}` : "Entrar na conta"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
        {toast && (
          <p role="status" className="toast-pop pointer-events-none absolute left-2 top-3 z-30 w-fit max-w-[72%] rounded-lg border border-[#c98a2d]/45 bg-[#1d1408]/78 px-2.5 py-1 text-left text-[12px] font-semibold leading-snug text-[#ffe9b8] shadow-md backdrop-blur-[2px]">
            {toast}
          </p>
        )}
        {optionsModal}
        {accountModal}
      </OneScreen>
    );
  }

  /* ---------- selecione o personagem (menu da imagem de Cauã) ----------
     Ao clicar JOGAR no menu inicial abre esta seleção igual ao
     print: fundo de pôr do sol roxo/rosa com casinha azul à
     esquerda e castelo flutuante à direita, placa de madeira
     "Vale do Amanhecer", faixa "Selecione seu Personagem", botão
     Voltar no canto superior esquerdo, três pedestais de pedra
     com círculo azul brilhante (selecionado com brilho dourado),
     plaquinha marrom com nome e nível, slot vazio com silhueta
     escura e +, painel marrom de informações com os dados reais
     do personagem selecionado (nível, classe, traje, montaria,
     local, ouro e missões), botão azul Criar Personagem embaixo
     à esquerda e botão verde grande JOGAR embaixo à direita.
     As peças (Voltar, logo, faixa, pedestais, slot novo, painel,
     Criar e JOGAR) são os recortes da folha que Cauã separou,
     usados como estão. Nada de texto fixo da imagem: sprite,
     nome, nível e painel são os de verdade de cada slot e
     atualizam ao trocar. Sem login na conta registrada, nenhum
     personagem dela aparece aqui, mas os slots são do boneco
     local: slot vazio cria personagem novo direto, sem login, e
     só um aviso discreto lembra de entrar na conta para ver os
     personagens salvos nela, sem apagar save nenhum. */
  if (screen === "select" || (screen === "game" && !hero)) {
    const doneCount = selectedSave
      ? QUESTS.filter((_, i) => questStatus(selectedSave.progress, i) === "concluida").length
        + ((selectedSave.progress.mocaQuest ?? 0) === 2 ? 1 : 0)
        + ((selectedSave.progress.mocaFlowerQuest ?? 0) === 2 ? 1 : 0)
      : 0;
    const firstEmptySlot = visibleSlots.findIndex((s) => !s);
    const createFromSelection = () => {
      if (!selectedSave) { startCreate(selectedSlot); return; }
      if (firstEmptySlot >= 0) { startCreate(firstEmptySlot); return; }
      playSound(330, 0.16);
      showToast("Os 3 slots estão ocupados, cara. Apague um personagem para criar outro.");
    };
    const playFromSelection = () => {
      if (selectedSave) { enterCharacter(selectedSlot); return; }
      playSound(330, 0.16);
      showToast("Esse slot está vazio, cara. Toque em Criar Personagem para começar nele.");
    };
    const infoIcon = (path: ReactNode) => (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 text-[#ffb84d]">
        {path}
      </svg>
    );
    const infoRows: { label: string; value: string; valueClass: string; wide?: boolean; icon: ReactNode }[] = selectedSave ? [
      {
        label: "Nível", value: String(selectedSave.hero.level), valueClass: "text-white",
        icon: infoIcon(<path d="M4 20V10M10 20V4M16 20v-8M22 20H2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />),
      },
      {
        label: "Classe", value: VOCATIONS[selectedSave.hero.vocation].label, valueClass: "text-white",
        icon: infoIcon(<path d="M4 4l11 11M20 4L9 15M14 3l7 7M3 14l7 7M17 14l3 3M7 14l-3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />),
      },
      {
        label: "Traje", value: styleLabel(selectedSave.hero), valueClass: "text-white",
        icon: infoIcon(<path d="M8 4L3 8l3 3 1-1v10h10V10l1 1 3-3-5-4a4 4 0 0 1-8 0z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />),
      },
      {
        label: "Montaria",
        value: selectedSave.hero.mounted ? "Raposa de Fogo · montado" : "Raposa de Fogo · a pé",
        valueClass: "text-white",
        icon: infoIcon(<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 8 13 5.5 12 3z" fill="currentColor" />),
      },
      {
        label: "Local", value: AREAS[selectedSave.area].name, valueClass: "text-[#7dff8a]", wide: true,
        icon: infoIcon(<><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="10" r="2.6" fill="currentColor" /></>),
      },
      {
        label: "Ouro", value: String(selectedSave.hero.gold), valueClass: "text-[#ffd23e]",
        icon: infoIcon(<><circle cx="9" cy="15" r="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="16" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" /></>),
      },
      {
        label: "Missões", value: `${doneCount}/${QUESTS.length + 1} concluídas`, valueClass: "text-white",
        icon: infoIcon(<path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7zM7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2M10 9h6M10 13h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />),
      },
    ] : [];
    return (
      <OneScreen maxWidth="100%" className={`relative overflow-hidden bg-[#241547] text-[#fff7e0] ${settings.reduceMotion ? "reduce-motion" : ""}`}>
        {/* cenário da imagem de Cauã: casinha azul, pôr do sol,
            montanhas e castelo flutuante recortados da referência,
            com o campo de grama e o caminho embaixo dos pedestais */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(#8fbf4d_40%,#67a344_60%,#477a34_82%,#35602a_100%)]" />
          <img src={selecaoFundoTopoUrl} alt="" draggable={false}
            className="absolute left-0 top-0 h-[47%] w-full select-none object-cover object-[50%_16%]" />
          <div className="absolute inset-x-0 top-[36%] h-[16%] bg-[linear-gradient(rgba(103,163,68,0),rgba(103,163,68,0.85)_72%,#67a344)]" />
          <div className="absolute bottom-0 left-1/2 h-[44%] w-60 -translate-x-1/2 bg-[linear-gradient(#d9b878,#b98d52)] opacity-75 [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)] sm:w-80" />
          <div className="absolute bottom-[6%] left-[4%] h-16 w-40 rounded-[50%] bg-[#2f6e2c]/35 blur-md" />
          <div className="absolute bottom-[10%] right-[3%] h-14 w-36 rounded-[50%] bg-[#2f6e2c]/30 blur-md" />
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col px-3 pb-safe pt-safe sm:px-5">
          {/* Voltar, logo e faixa recortados da folha de Cauã */}
          <header className="relative shrink-0 pt-2 sm:pt-3">
            <button type="button" onClick={() => { playSound(520); setScreen("title"); }}
              aria-label="Voltar ao menu inicial"
              className="absolute left-0 top-2 z-20 w-[88px] outline-none transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-[#ffd23e]/80 sm:top-3 sm:w-[128px]">
              <img src={selecaoBotaoVoltarUrl} alt="" draggable={false}
                className="w-full select-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]" />
            </button>
            <h1 className="mx-auto w-fit">
              <span className="sr-only">Vale do Amanhecer — Selecione seu Personagem</span>
              <img src={selecaoLogoUrl} alt="" draggable={false}
                className="w-[50vw] max-w-[300px] select-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.55)] sm:w-[360px] sm:max-w-none" />
            </h1>
            <img src={selecaoFaixaUrl} alt="" draggable={false} aria-hidden="true"
              className="mx-auto -mt-0.5 w-[86vw] max-w-[440px] select-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)] sm:w-[500px] sm:max-w-none" />
          </header>

          <OneScreen.Fill className="overflow-x-hidden overflow-y-auto">
            <div className="flex min-h-full flex-col justify-center gap-2.5 py-2.5 md:grid md:grid-cols-[minmax(0,1fr)_318px] md:items-center md:gap-5 lg:grid-cols-[minmax(0,1fr)_348px]">
              {/* três pedestais recortados com os personagens reais
                  do dono atual; sem login, são os locais e slot
                  vazio cria boneco novo sem conta */}
              <div className="grid w-full grid-cols-3 items-end gap-1.5 sm:gap-4" role="group" aria-label="Slots de personagem">
                {visibleSlots.map((save, i) => {
                  const selected = selectedSlot === i;
                  return (
                    <button key={i} type="button"
                      onClick={() => { playSound(selected ? 700 : 620); setSelectedSlot(i); }}
                      onDoubleClick={() => { if (save) enterCharacter(i); }}
                      aria-pressed={selected}
                      aria-label={save
                        ? `Selecionar personagem ${save.hero.name}, nível ${save.hero.level}, ${VOCATIONS[save.hero.vocation].label}, ${save.hero.gold} de ouro, em ${AREAS[save.area].name}, slot ${i + 1}`
                        : `Selecionar slot vazio ${i + 1} para criar um personagem novo`}
                      className="group relative flex min-w-0 flex-col items-center rounded-2xl px-0.5 pb-1 pt-2 outline-none transition-transform active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-[#ffd23e]/80">
                      {selected && (
                        <span aria-hidden="true" className="select-glow pointer-events-none absolute inset-x-0 bottom-10 top-0 rounded-2xl border-2 border-[#ffd23e] bg-[linear-gradient(rgba(255,210,62,0.30),rgba(255,170,40,0.08)_70%)] shadow-[0_0_26px_rgba(255,200,60,0.8),inset_0_0_26px_rgba(255,220,120,0.5)]" />
                      )}
                      {selected && (
                        <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 bottom-14 top-1">
                          <span className="select-sparkle absolute left-[12%] top-[16%] h-1.5 w-1.5 rounded-full bg-[#ffe98a] shadow-[0_0_8px_#ffd23e]" />
                          <span className="select-sparkle absolute right-[14%] top-[30%] h-1.5 w-1.5 rounded-full bg-[#ffe98a] shadow-[0_0_8px_#ffd23e]" style={{ animationDelay: "0.45s" }} />
                          <span className="select-sparkle absolute left-[22%] top-[52%] h-1 w-1 rounded-full bg-white shadow-[0_0_8px_#ffd23e]" style={{ animationDelay: "0.9s" }} />
                          <span className="select-sparkle absolute right-[24%] top-[8%] h-1 w-1 rounded-full bg-white shadow-[0_0_8px_#ffd23e]" style={{ animationDelay: "1.25s" }} />
                        </span>
                      )}
                      {save ? (
                        <>
                          <span className="relative block h-[104px] w-full overflow-visible sm:h-[130px] lg:h-[152px]">
                            {/* largura e altura fixas iguais às do canvas:
                                sem isso a caixa absoluta sem largura era
                                espremida pelo slot e o personagem ficava
                                fininho na vertical. O canvas é maior que
                                o slot (transparente nas bordas), o
                                personagem fica grande, na proporção
                                original, com os pés no círculo azul */}
                            <span className="pointer-events-none absolute bottom-0 left-1/2 block h-[340px] w-[340px] origin-bottom -translate-x-1/2 lg:scale-[1.32]">
                              <HeroSprite app={save.hero} size={340} equipped={save.hero.equipped} />
                            </span>
                          </span>
                          <img src={selecaoPedestalUrl} alt="" draggable={false} aria-hidden="true"
                            className="relative -mt-3 w-full max-w-[172px] select-none drop-shadow-[0_10px_16px_rgba(0,0,0,0.5)] lg:max-w-[212px]" />
                        </>
                      ) : (
                        <img src={selecaoSlotNovoUrl} alt="" draggable={false} aria-hidden="true"
                          className="relative h-[136px] w-full max-w-[172px] select-none object-contain object-bottom drop-shadow-[0_10px_16px_rgba(0,0,0,0.5)] sm:h-[168px] lg:h-[192px]" />
                      )}
                      <span className={`relative z-10 -mt-2.5 flex min-h-[46px] w-[94%] max-w-[152px] flex-col items-center justify-center rounded-lg border-2 px-1.5 py-1 text-center shadow-[0_8px_16px_rgba(0,0,0,0.6)] ${selected
                        ? "border-[#ffd23e] bg-[linear-gradient(#6b4218,#3d2410)]"
                        : "border-[#c98a2d]/90 bg-[linear-gradient(#54300f,#2e1a08)]"}`}>
                        {save ? (
                          <>
                            <span className="max-w-full truncate text-sm font-black leading-tight text-[#ffd98a] [text-shadow:0_2px_0_rgba(0,0,0,0.6)] sm:text-base">{save.hero.name}</span>
                            <span className="text-[11px] font-bold leading-tight text-white/90 sm:text-xs">Nv. {save.hero.level}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-sm font-black leading-tight text-[#ffd98a] [text-shadow:0_2px_0_rgba(0,0,0,0.6)] sm:text-base">Novo</span>
                            <span className="text-[11px] font-bold leading-tight text-white/90 sm:text-xs">Personagem</span>
                          </>
                        )}
                        <span aria-hidden="true" className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border border-[#ffd98a] bg-[#57c8ff] shadow-[0_0_8px_rgba(87,200,255,0.9)]" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* painel recortado com os dados reais do selecionado */}
              <aside aria-label={selectedSave ? `Informações de ${selectedSave.hero.name}` : "Slot vazio"}
                className="relative w-full">
                {/* moldura recortada em três fatias: topo e base na
                    proporção da peça, meio só estica o fundo marrom */}
                <span aria-hidden="true" className="absolute inset-0 flex select-none flex-col overflow-hidden rounded-[14px] border-2 border-[#c98a2d] shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
                  <img src={selecaoPainelTopoUrl} alt="" draggable={false} className="w-full shrink-0" />
                  <img src={selecaoPainelMeioUrl} alt="" draggable={false} className="min-h-0 w-full flex-1 object-fill" />
                  <img src={selecaoPainelBaseUrl} alt="" draggable={false} className="w-full shrink-0" />
                </span>
                <div className="relative px-5 pb-16 pt-4">
                  {selectedSave ? (
                    <>
                      <button type="button" onClick={() => { playSound(440); setDeleteSlotIndex(selectedSlot); }}
                        aria-label={`Apagar o personagem ${selectedSave.hero.name}`}
                        title="Apagar personagem"
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#8a5a2b] bg-black/40 text-[#ffb3a0] active:scale-95">
                        <svg width="16" height="18" viewBox="0 0 18 20" aria-hidden="true">
                          <path d="M2 4h14M7 4V2h4v2M4 4l1 14h8l1-14M7.5 8v6M10.5 8v6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <h2 className="px-10 text-center text-[22px] font-black leading-tight text-[#ffd98a] [text-shadow:0_2px_0_rgba(0,0,0,0.65)]">
                        {selectedSave.hero.name}
                      </h2>
                      <div aria-hidden="true" className="mx-auto mt-1.5 h-0.5 w-4/5 bg-gradient-to-r from-transparent via-[#c98a2d] to-transparent" />
                      <dl className="mt-2.5 grid grid-cols-1 gap-y-1.5 md:gap-y-2">
                        {infoRows.map((row) => (
                          <div key={row.label} className="flex min-w-0 items-center gap-2 text-[15px] leading-snug">
                            {row.icon}
                            <dt className="shrink-0 font-semibold text-white/85">{row.label}:</dt>
                            <dd className={`min-w-0 font-black ${row.valueClass}`}>{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-2.5 border-t border-white/15 pt-2 text-[13px] font-semibold leading-snug text-[#ffe9b8]">
                        Missão atual: {objective(selectedSave.progress)}
                      </p>
                      <p className="mt-1.5 text-center text-sm font-semibold text-white/85">
                        Sua jornada continua...
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-center text-[22px] font-black leading-tight text-[#ffd98a] [text-shadow:0_2px_0_rgba(0,0,0,0.65)]">
                        Novo Personagem
                      </h2>
                      <div aria-hidden="true" className="mx-auto mt-1.5 h-0.5 w-4/5 bg-gradient-to-r from-transparent via-[#c98a2d] to-transparent" />
                      <p className="mt-3 text-center text-[15px] font-semibold leading-snug text-white">
                        Slot {selectedSlot + 1} vazio. Crie um personagem novo aqui: ele começa no nível 1, no Vilarejo da Paz, só com o personagem base (masculino ou feminino), com progresso próprio e sem mexer nos outros.
                      </p>
                      <p className="mt-2.5 text-center text-sm font-semibold text-white/85">
                        Uma nova jornada te espera...
                      </p>
                    </>
                  )}
                </div>
              </aside>
            </div>
          </OneScreen.Fill>

          {hasHiddenAccountCharacters && (
            <div className="mx-auto mb-2 flex max-w-full shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-[#9fd8ff]/70 bg-[#241547]/85 px-3 py-1 text-center text-xs font-bold text-[#d9f2ff] shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
              <span>Personagens salvos na conta ficam escondidos até entrar.</span>
              <button type="button" onClick={() => openAccount("entrar", "title")}
                aria-label="Entrar na conta com login e senha para ver seus personagens salvos"
                className="rounded-full bg-[#1d4e9e] px-3 py-1 font-black text-white active:scale-[0.98]">
                Entrar na conta
              </button>
            </div>
          )}

          {toast && (
            <p role="status" className="toast-pop pointer-events-none mb-2 ml-2 w-fit max-w-[72%] shrink-0 self-start rounded-lg border border-[#c98a2d]/45 bg-[#1d1408]/78 px-2.5 py-1 text-left text-[12px] font-semibold leading-snug text-[#ffe9b8] shadow-md backdrop-blur-[2px]">
              {toast}
            </p>
          )}

          {/* botões recortados: Criar Personagem e JOGAR */}
          <div className="flex shrink-0 items-end justify-between gap-3 pb-2 pt-1 sm:pb-3">
            <button type="button" onClick={createFromSelection}
              aria-label={selectedSave
                ? firstEmptySlot >= 0
                  ? `Criar Personagem no slot vazio ${firstEmptySlot + 1}`
                  : "Criar Personagem — os 3 slots estão ocupados"
                : `Criar Personagem no slot vazio ${selectedSlot + 1}`}
              className="w-[44vw] max-w-[228px] outline-none transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-[#ffd23e]/80 sm:w-[262px] sm:max-w-none">
              <img src={selecaoBotaoCriarUrl} alt="" draggable={false}
                className="w-full select-none drop-shadow-[0_12px_22px_rgba(0,0,0,0.6)]" />
            </button>
            <button type="button" onClick={playFromSelection}
              aria-label={selectedSave ? `JOGAR com ${selectedSave.hero.name}` : "JOGAR — selecione um personagem ou crie um novo"}
              className="w-[44vw] max-w-[248px] outline-none transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-[#ffd23e]/80 sm:w-[292px] sm:max-w-none">
              <img src={selecaoBotaoJogarUrl} alt="" draggable={false}
                className="w-full select-none drop-shadow-[0_12px_22px_rgba(0,0,0,0.6)]" />
            </button>
          </div>
        </div>
        {deleteModal}
        {optionsModal}
        {accountModal}
      </OneScreen>
    );
  }

  /* ---------- telinhas de história (só teste) ----------
     Igual ao vídeo que Cauã mandou: cena grande em cima, texto
     embaixo no painel e botão Próximo; Pular em qualquer uma e
     Começar na última, aí o personagem novo nasce no Vilarejo
     da Paz. Os cinco quadros já são os definitivos (foto e
     texto que Cauã mandou), sem texto de exemplo; Começar fica
     só na quinta e última cena. Personagem existente entra
     direto no mapa, sem repetir as telinhas. */
  if (screen === "story") {
    const storyPages = [
      {
        img: historiaPrimeiroQuadroUrl, pos: "50% 50%", fit: "contain" as const,
        alt: "Reino de Artharian ao nascer do sol, com casinha de telhado azul, caminho de pedra, rio com ponte de madeira, vilarejo, montanhas e castelo flutuante com cristal azul",
        text: "Há muitos séculos, o Reino de Artharian vivia em paz e prosperidade. A luz do sol iluminava suas terras, os rios corriam tranquilos e seus povos viviam protegidos pela magia dos antigos cristais. Mas nem sempre foi assim....",
      },
      {
        img: historiaSegundoQuadroUrl, pos: "50% 50%", fit: "contain" as const,
        alt: "Grandes heróis enfrentando o rei das trevas sob um eclipse vermelho, com o cristal azul brilhando sobre a fortaleza",
        text: "Em uma era esquecida, um poderoso rei das trevas governava aquelas terras. Seu domínio era marcado pelo medo, pela destruição e pela escuridão eterna.\n\nAté que grandes heróis se uniram para derrotá-lo. Seu poder foi selado por uma antiga magia, sua coroa foi perdida e seu reino foi tomado pela luz.\n\nA paz finalmente havia retornado a Artharian.",
      },
      {
        img: historiaTerceiroQuadroUrl, pos: "50% 50%", fit: "contain" as const,
        alt: "Senhor das Trevas de capa vermelha e coroa escura, de costas, olhando o vilarejo e o castelo flutuante com cristal azul sob um pôr do sol laranja e roxo",
        text: "Séculos se passaram…\n\nO selo que mantinha o Senhor das Trevas aprisionado começou a enfraquecer. Nas sombras, uma antiga presença despertava novamente.\n\nSeu desejo permanecia intacto: recuperar o trono que lhe foi tomado e reconquistar o domínio sobre todas as terras.",
      },
      {
        img: historiaQuartoQuadroUrl, pos: "50% 50%", fit: "contain" as const,
        alt: "Senhor das Trevas de capa vermelha alcançando o Sol em chamas sobre Artharian, com castelo flutuante, cristal azul, vilarejo e estandartes vermelhos",
        text: "Desta vez, porém, ele não queria apenas conquistar o reino.\n\nSeu plano era roubar a própria luz do mundo.\n\nEle pretendia dominar o poder do Sol, apagar o último pôr do sol e mergulhar Artharian em uma noite sem fim.\n\nPois somente na escuridão eterna o Senhor das Trevas poderia voltar a reinar.",
      },
      {
        img: historiaQuintoQuadroUrl, pos: "50% 50%", fit: "contain" as const,
        alt: "Grandes heróis diante de um portão azul brilhante, com o Senhor das Trevas sob um eclipse vermelho, morcegos no céu, vilarejo e castelo flutuante com cristal azul",
        text: "Com o destino do reino de Artharian ameaçado, os antigos cristais começaram a despertar.\n\nUma nova jornada estava prestes a começar…\n\nE novos heróis seriam necessários para impedir que o mundo perdesse sua última luz.",
      },
    ];
    const pageIndex = Math.min(storyPage, storyPages.length - 1);
    const page = storyPages[pageIndex];
    if (!page) return null;
    const lastPage = pageIndex >= storyPages.length - 1;
    return (
      <div className={`h-dvh bg-[#241d16] text-white ${settings.reduceMotion ? "reduce-motion" : ""}`}>
        <div className="mx-auto flex h-full w-full max-w-xl flex-col px-3 pb-safe pt-3">
          <div className="flex min-h-0 flex-1 flex-col border-2 border-[#8a7a5a] bg-[#3a332a] p-2.5 shadow-2xl">
            <div key={pageIndex} className="story-page flex min-h-0 flex-1 flex-col">
              <div className="relative min-h-0 flex-[1.2] overflow-hidden border border-black/60 bg-[#2a0a3e]">
                {"fit" in page && page.fit === "contain" ? (
                  <>
                    {/* fundo borrado da mesma foto só pra preencher as
                        bordas; a foto em si vai inteira, sem corte */}
                    <img src={page.img} alt="" aria-hidden="true" draggable={false}
                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-md" />
                    <img src={page.img} alt={page.alt} draggable={false}
                      className="relative h-full w-full object-contain" style={{ objectPosition: page.pos }} />
                  </>
                ) : (
                  <img src={page.img} alt={page.alt} draggable={false}
                    className="h-full w-full object-cover" style={{ objectPosition: page.pos }} />
                )}
                <span className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-[#ffe9b8]">
                  História
                </span>
                {!lastPage && (
                  <button type="button" onClick={finishStory}
                    aria-label="Pular a história e nascer no Vilarejo da Paz"
                    className="absolute right-2.5 top-2.5 rounded-lg border border-[#c9a86a] bg-black/60 px-4 py-2 text-sm font-black text-white active:translate-y-0.5">
                    Pular
                  </button>
                )}
              </div>
              <div className="relative mt-2.5 flex min-h-0 flex-1 items-center justify-center bg-[#7d7466] px-6 pb-16 pt-8">
                <div className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-1.5" aria-hidden="true">
                  {storyPages.map((_, i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ${i === pageIndex ? "bg-[#ffe9b8]" : "bg-white/35"}`} />
                  ))}
                </div>
                <p className={`max-w-md whitespace-pre-line text-center font-serif font-semibold text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.45)] ${pageIndex >= 1 ? "text-[15px] leading-snug sm:text-lg sm:leading-relaxed" : "text-lg leading-relaxed sm:text-xl"}`}>
                  {page.text}
                </p>
                <button type="button"
                  onClick={() => { if (lastPage) finishStory(); else { playSound(620); setStoryPage(pageIndex + 1); } }}
                  aria-label={lastPage ? "Começar a aventura no Vilarejo da Paz" : `Próxima telinha da história, ${pageIndex + 2} de ${storyPages.length}`}
                  className="absolute bottom-4 left-1/2 min-w-40 -translate-x-1/2 rounded-md border-2 border-[#c9a86a] bg-[#3a332a] px-8 py-3 font-serif text-lg font-bold text-white shadow-lg active:translate-y-0.5">
                  {lastPage ? "Começar" : "Próximo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- criar personagem no slot vazio ---------- */
  if (screen === "create") {
    const preview: Appearance = { ...PRINCIPAL_LPC_LOOK, vocation: fVocation };
    return (
      <div className={`min-h-dvh bg-[#1d1408] pb-safe text-[#fff7e0] ${settings.reduceMotion ? "reduce-motion" : ""}`}>
        <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-5">
          <button type="button" onClick={() => { playSound(520); setCreatingSlot(null); setScreen("select"); }}
            aria-label="Voltar à seleção de personagem"
            className="mb-3 rounded-xl border-[3px] border-[#8a5a2b] bg-[#f3dfae] px-4 py-2.5 text-sm font-black text-[#7a4a00] active:translate-y-0.5">
            ← Voltar à seleção
          </button>
          <div className="overflow-hidden rounded-3xl border-4 border-[#8a5a2b] shadow-2xl">
            <div className="stone-bg relative flex flex-col items-center px-4 pb-4 pt-6">
              <h1 className="text-center text-3xl font-black tracking-wide text-[#ffe9b8] drop-shadow-[0_3px_0_rgba(0,0,0,0.65)] sm:text-4xl">
                Criar personagem
              </h1>
              <p className="mt-1 text-center text-sm font-bold text-white/90 drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">
                {creatingSlot !== null ? `Slot ${creatingSlot + 1} · ` : ""}Vale do Amanhecer — explore a vila, as Regiões do Mamaco, a floresta e a caverna
              </p>
              <div className="mt-2">
                <HeroPreviewBox width={170} height={158} size={380}><HeroSprite app={preview} size={380} dir="down" equipped={defaultEquipped(fVocation)} cycleDirections /></HeroPreviewBox>
              </div>
              <p className="rounded-full bg-black/55 px-4 py-1 text-sm font-black text-[#ffe9b8]">
                {fName.trim() && !problemaNome(fName.trim()) ? fName.normalize("NFC").trim().replace(/\s+/g, " ") : "Seu herói"} · {VOCATIONS[fVocation].label}
              </p>
            </div>
            <div className="bg-[#f3dfae] px-4 py-5 text-[#3a2410] sm:px-6">
              <label htmlFor="hero-name" className="text-sm font-black uppercase tracking-wide text-[#7a4a00]">Nome do herói</label>
              <input
                id="hero-name" value={fName} maxLength={16}
                onChange={(e) => { setFName(e.target.value); setNameError(""); }}
                className="mt-1 w-full rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-4 py-3 text-lg font-bold text-[#3a2410] outline-none focus:border-[#c98a2d]"
                placeholder="Escreva um nome"
              />
              {nameError
                ? <p role="alert" className="mt-1 text-sm font-bold text-[#b52a22]">{nameError}</p>
                : <p className="mt-1 text-xs font-semibold text-[#7a5a30]">Só letras, cara — sem nome vulgar, sem número e sem caractere especial.</p>}

              <p className="mt-5 text-sm font-black uppercase tracking-wide text-[#7a4a00]">Personagem</p>
              <p className="mt-2 text-sm font-semibold leading-snug text-[#7a5a30]">
                Você nasce como o personagem principal, de cabelo branco, roupa preta e espada na mão: parado e andando nas quatro direções, só andando — sem correr. Depois, na troca de traje do Status, ficam disponíveis também o Cabeça de Abóbora e o Musculoso, se quiser vestir. Você nasce no Vilarejo da Paz e pega a primeira quest com a Lume: Mate 20 slimes.
              </p>

              <p className="mt-5 text-sm font-black uppercase tracking-wide text-[#7a4a00]">Vocação</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(Object.keys(VOCATIONS) as Vocation[]).map((v) => (
                  <button key={v} type="button" onClick={() => setFVocation(v)} aria-pressed={fVocation === v}
                    className={`flex items-start gap-2 rounded-xl border-[3px] p-3 text-left ${fVocation === v ? "border-[#7a4a00] bg-[#ffd97a]" : "border-[#c9a86a] bg-[#fff8e2]"}`}>
                    <span className="shrink-0 rounded-lg bg-[#2b2118] p-1">
                      <ItemIcon kind={v === "guerreiro" ? "espada" : v === "arqueiro" ? "arco" : "cajado"} size={34} />
                    </span>
                    <span>
                      <span className="block font-black text-[#4a2c10]">{VOCATIONS[v].label}</span>
                      <span className="block text-xs font-semibold leading-snug text-[#7a5a30]">{VOCATIONS[v].desc}</span>
                      <span className="mt-0.5 block text-xs font-black text-[#7a4a00]">Habilidade: {VOCATIONS[v].skill}</span>
                    </span>
                  </button>
                ))}
              </div>

              <button type="button" onClick={startGame}
                aria-label={creatingSlot !== null ? `Criar personagem no slot ${creatingSlot + 1} e jogar` : "Criar personagem e jogar"}
                className="mt-6 w-full rounded-2xl border-b-8 border-[#14532a] bg-gradient-to-b from-[#3ecf72] to-[#1f9d55] px-6 py-4 text-xl font-black tracking-wide text-white shadow-lg active:translate-y-1 active:border-b-2">
                Criar e jogar
              </button>
              <p className="mt-3 text-center text-xs font-semibold text-[#7a5a30]">
                No celular: joystick e botão de ação — a pé é uma velocidade só, empurrar até o fim não acelera (só a Raposa de Fogo corre). No computador: WASD ou setas, E para interagir.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!hero) {
    /* inalcançável no fluxo normal (título/seleção/criação cuidam de
       quem está sem personagem); guarda para o mapa nunca abrir vazio */
    return (
      <div className="flex h-dvh items-center justify-center bg-[#241547] px-6">
        <button type="button" onClick={() => setScreen("title")}
          className="rounded-2xl border-b-8 border-[#14532a] bg-[#1f9d55] px-6 py-4 text-lg font-black text-white active:translate-y-1 active:border-b-2">
          Voltar à tela inicial
        </button>
      </div>
    );
  }

  const v = VOCATIONS[hero.vocation];
  /* com mob perto, o botão de ação vira a habilidade da vocação */
  const skillTarget = combatUi.targetId !== null;
  const skillCdLeft = Math.max(0, combatUi.skillReadyAt - combatNow);
  const skillReady = skillTarget && skillCdLeft <= 0 && hero.mp >= v.skillCost && !hero.mounted;
  const weaponDef = equipById(hero.equipped?.arma);
  const weaponKind = weaponDef?.icon ?? "espada";
  /* só uma setinha do joystick acende: cima, baixo, esquerda ou direita */
  const joyDir: Dir | "" = Math.hypot(knob.x, knob.y) < 7 ? "" : dirFromVector(knob.x, knob.y);
  const slotClass = "relative flex items-center justify-center rounded-md border-2 border-black bg-gradient-to-b from-[#4a4a48] to-[#2f2f2d] shadow-[inset_0_2px_6px_rgba(0,0,0,0.75),inset_0_-1px_0_rgba(255,255,255,0.14)] active:brightness-125";
  /* quadros do inventário de Cauã (parado/clicado): as imagens
     entram como variáveis CSS nos contêineres da janela da
     mochila e do painel inferior, e a classe .inventory-slot
     (theme.css) põe o parado de fundo e troca para o clicado
     enquanto o slot está apertado */
  const inventoryFrameVars = {
    "--inv-quadro-parado": `url("${new URL(inventarioQuadroParadoUrl, document.baseURI).href}")`,
    "--inv-quadro-clicado": `url("${new URL(inventarioQuadroClicadoUrl, document.baseURI).href}")`,
  } as CSSProperties;
  /* slots de armadura sem a arma (a lista do Status põe a arma na frente) */
  const armorSlots: EquipSlot[] = ["elmo", "armadura", "escudo", "botas", "colar", "anel"];
  /* Duas bags separadas, sem interligação: a bag de mão (9
     slots, grade 3x3 do painel inferior) só mostra o que está
     na mão, e a mochila (16 slots, janela escura) só mostra o
     que está guardado nela. Item com quantidade zero não
     aparece; equipamento vestido fica no painel de armaduras,
     sem duplicar em nenhuma das duas. Tocar num item abre as
     opções dele: Usar/Equipar e Guardar na mochila (na mão) ou
     Pegar pra mão (na mochila). */
  const handCount = bagCount(hero, progress, "mao");
  const backpackCount = bagCount(hero, progress, "mochila");
  interface BagEntry {
    key: string; name: string; icon: string; count: number | null; tag: string | null;
    rarity: Rarity | null;
    countClass: string; aria: string; onClick: () => void;
  }
  const bagEntries = (bag: BagId): BagEntry[] => {
    const where = bag === "mao" ? "bag de mão" : "mochila";
    return [
      ...(hero.potions > 0 && stackBagOf(hero, "pocao") === bag ? [{
        key: "pocao", name: "Poção de Vida", icon: "pocao", count: hero.potions, tag: null, rarity: null,
        countClass: "text-white",
        aria: `Poção de vida na ${where}, você tem ${hero.potions}. Toque para ver opções`,
        onClick: () => setSelection({
          kind: "item" as const, stack: "pocao" as const, bag,
          name: "Poção de Vida", icon: "pocao",
          desc: `Você tem ${hero.potions} na ${where}. Recupera 45% da vida ao usar. Mover leva as ${hero.potions} de uma vez para a outra bag.`,
        }),
      }] : []),
      ...((hero.manaPotions ?? 0) > 0 && stackBagOf(hero, "pocao-mana") === bag ? [{
        key: "pocao-mana", name: "Poção de Mana", icon: "pocao-mana", count: hero.manaPotions ?? 0, tag: null, rarity: null,
        countClass: "text-[#9fd8ff]",
        aria: `Poção de mana na ${where}, você tem ${hero.manaPotions ?? 0}. Toque para ver opções`,
        onClick: () => setSelection({
          kind: "item" as const, stack: "pocao-mana" as const, bag,
          name: "Poção de Mana", icon: "pocao-mana",
          desc: `Você tem ${hero.manaPotions ?? 0} na ${where}. Recupera 45% da mana ao usar. Drop dos slimes de fora do cercado do Vilarejo da Paz. Mover leva as ${hero.manaPotions ?? 0} de uma vez para a outra bag.`,
        }),
      }] : []),
      ...(progress.herbs > 0 && stackBagOf(hero, "erva") === bag ? [{
        key: "erva", name: "Erva Dourada", icon: "erva", count: progress.herbs, tag: null, rarity: null,
        countClass: "text-[#ffd23e]",
        aria: `Erva dourada na ${where}, você tem ${progress.herbs}. Toque para ver opções`,
        onClick: () => setSelection({
          kind: "item" as const, stack: "erva" as const, bag,
          name: "Erva Dourada", icon: "erva",
          desc: `Você carrega ${progress.herbs} na ${where}. Coletada na Floresta Verde${progress.quest === 1 || progress.quest === 2 ? "; entregue 3 ao Ancião Teobaldo para cumprir a missão" : "; a Lina compra as extras por 6 de ouro"}. Mover leva as ${progress.herbs} de uma vez para a outra bag.`,
        }),
      }] : []),
      ...(progress.crystals > 0 && stackBagOf(hero, "cristal") === bag ? [{
        key: "cristal", name: "Cristal Roxo", icon: "cristal", count: progress.crystals, tag: null, rarity: null,
        countClass: "text-[#e3c6ff]",
        aria: `Cristal roxo na ${where}, você tem ${progress.crystals}. Toque para ver opções`,
        onClick: () => setSelection({
          kind: "item" as const, stack: "cristal" as const, bag,
          name: "Cristal Roxo", icon: "cristal",
          desc: `Você carrega ${progress.crystals} na ${where}. Coletado na Caverna do Cristal${progress.quest >= 5 && progress.quest <= 7 ? "; entregue 3 ao Ancião Teobaldo para cumprir a missão" : "; a Lina compra os extras por 25 de ouro"}. Mover leva os ${progress.crystals} de uma vez para a outra bag.`,
        }),
      }] : []),
      ...((progress.paiPelts ?? 0) > 0 && stackBagOf(hero, "pele-lobo") === bag ? [{
        key: "pele-lobo", name: "Pele de Lobo", icon: "pele-lobo", count: progress.paiPelts ?? 0, tag: null, rarity: null,
        countClass: "text-[#dfe6f2]",
        aria: `Pele de lobo na ${where}, você tem ${progress.paiPelts ?? 0}. Toque para ver opções`,
        onClick: () => setSelection({
          kind: "item" as const, stack: "pele-lobo" as const, bag,
          name: "Pele de Lobo", icon: "pele-lobo",
          desc: `Você carrega ${progress.paiPelts ?? 0} na ${where}. Drop dos lobos da Floresta, a oeste do Vilarejo da Paz${(progress.paiQuest ?? 0) === 1 ? `; entregue ${PAI_PELT_GOAL} ao Pai para cumprir a quest (${Math.min(progress.paiPelts ?? 0, PAI_PELT_GOAL)}/${PAI_PELT_GOAL})` : (progress.paiQuest ?? 0) === 2 ? "; a quest do Pai já foi entregue" : `; o Pai, na Floresta, pede ${PAI_PELT_GOAL} delas`}. Mover leva as ${progress.paiPelts ?? 0} de uma vez para a outra bag.`,
        }),
      }] : []),
      ...equipListOf(hero, bag).flatMap((id, i) => {
        const def = equipById(id);
        if (!def) return [];
        return [{
          key: `${id}-${i}`, name: def.name, icon: def.icon, count: null,
          tag: rarityOf(def).label, rarity: def.rarity,
          countClass: "text-white",
          aria: `${def.name}, ${SLOT_LABEL[def.slot]} de raridade ${rarityOf(def).label}, na ${where}. Toque para ver opções`,
          onClick: () => setSelection({ kind: "equip-bag" as const, bag, index: i, equipId: id }),
        }];
      }),
    ];
  };
  const handEntries = bagEntries("mao");
  const backpackEntries = bagEntries("mochila");
  /* slot de equipamento ao redor do boneco na visão de armadura
     (estado "armadura" das setinhas circulares): só mostra
     equipamento realmente equipado; slot vazio fica com o desenho
     apagado do tipo de item, igual à interface antiga */
  const SLOT_GHOST_ICON: Record<EquipSlot, string> = {
    arma: "espada", elmo: "elmo", armadura: "armadura",
    escudo: "escudo", botas: "botas", colar: "amuleto", anel: "anel",
  };
  const renderEquipCell = (slot: EquipSlot) => {
    const def = equipById(hero.equipped?.[slot]);
    return (
      <button key={slot} type="button"
        className={`${slotClass} inventory-slot aspect-square w-full flex-col gap-0 px-0.5 py-0.5`}
        style={def ? { boxShadow: `inset 0 0 0 2px ${rarityOf(def).color}` } : undefined}
        aria-label={def ? `${SLOT_LABEL[slot]}: ${def.name}, raridade ${rarityOf(def).label}` : `${SLOT_LABEL[slot]}: vazio`}
        title={def ? `${def.name} (${rarityOf(def).label})` : SLOT_LABEL[slot]}
        onClick={() => def
          ? setSelection({ kind: "equip-slot", slot })
          : showToast(`Slot de ${SLOT_LABEL[slot].toLowerCase()} vazio, cara. Equipa um item da bag de mão ou da mochila, ou compra na loja.`)}>
        <span className={def ? "" : "opacity-25 grayscale"} aria-hidden="true">
          <ItemIcon kind={def ? def.icon : SLOT_GHOST_ICON[slot]} size={24} />
        </span>
        <span className={`text-center text-[7px] font-black uppercase leading-[8px] tracking-wide ${def ? "" : "text-white/40"}`}
          style={def ? { color: rarityOf(def).color } : undefined}>
          {SLOT_LABEL[slot]}
        </span>
      </button>
    );
  };
  /* slot de pedra escura da janela grande da mochila, igual
     ao exemplo: cinza escuro texturizado, borda preta e brilho
     interno; vazio fica só a pedra, sem cadeado */
  const stoneSlotClass = "relative flex items-center justify-center rounded-[3px] border-2 border-black bg-gradient-to-b from-[#3d4245] via-[#2e3234] to-[#222628] shadow-[inset_0_2px_0_rgba(255,255,255,0.16),inset_0_-6px_10px_rgba(0,0,0,0.55),inset_2px_0_6px_rgba(0,0,0,0.35)]";
  /* equipamento ao redor do boneco na visão de armadura da
     janela grande (setinhas de baixo), mesmo comportamento da
     grade compacta, só maior */
  const renderEquipCellBig = (slot: EquipSlot) => {
    const def = equipById(hero.equipped?.[slot]);
    return (
      <button key={slot} type="button"
        className={`${stoneSlotClass} inventory-slot inventory-slot-armor-big aspect-square flex-col gap-0.5 px-1 py-1`}
        style={def ? { boxShadow: `inset 0 0 0 2px ${rarityOf(def).color}` } : undefined}
        aria-label={def ? `${SLOT_LABEL[slot]}: ${def.name}, raridade ${rarityOf(def).label}` : `${SLOT_LABEL[slot]}: vazio`}
        title={def ? `${def.name} (${rarityOf(def).label})` : SLOT_LABEL[slot]}
        onClick={() => def
          ? setSelection({ kind: "equip-slot", slot })
          : showToast(`Slot de ${SLOT_LABEL[slot].toLowerCase()} vazio, cara. Equipa um item da bag de mão ou da mochila, ou compra na loja.`)}>
        <span className={def ? "" : "opacity-25 grayscale"} aria-hidden="true">
          <ItemIcon kind={def ? def.icon : SLOT_GHOST_ICON[slot]} size={48} />
        </span>
        <span className={`text-center text-[10px] font-black uppercase leading-tight tracking-wide ${def ? "text-[#ffe9b8]" : "text-white/40"}`}>
          {SLOT_LABEL[slot]}
        </span>
        {def && (
          <span className="text-center text-[9px] font-black uppercase leading-tight tracking-wide"
            style={{ color: rarityOf(def).color }}>
            {rarityOf(def).label}
          </span>
        )}
      </button>
    );
  };
  const questDone = QUESTS.filter((_, i) => questStatus(progress, i) === "concluida").length;
  const questActive = QUESTS.filter((_, i) => questStatus(progress, i) === "ativa").length;
  /* contagens do pergaminho e do Diário incluem as duas quests
     da Lume (slimes e flores); questDone sozinho continua sendo
     só a cadeia do Ancião, para as conquistas não mudarem */
  const mocaStageNow = progress.mocaQuest ?? 0;
  const flowerStageNow = progress.mocaFlowerQuest ?? 0;
  const paiStageNow = progress.paiQuest ?? 0;
  const raviStageNow = progress.raviQuest ?? 0;
  const miraStageNow = progress.miraQuest ?? 0;
  const linoStageNow = progress.linoQuest ?? 0;
  const totalQuests = QUESTS.length + 6;
  const questDoneTotal = questDone + (mocaStageNow === 2 ? 1 : 0) + (flowerStageNow === 2 ? 1 : 0) + (paiStageNow === 2 ? 1 : 0)
    + (raviStageNow === 2 ? 1 : 0) + (miraStageNow === 2 ? 1 : 0) + (linoStageNow === 2 ? 1 : 0);
  const questActiveTotal = questActive + (mocaStageNow === 1 ? 1 : 0) + (flowerStageNow === 1 ? 1 : 0) + (paiStageNow === 1 ? 1 : 0)
    + (raviStageNow === 1 ? 1 : 0) + (miraStageNow === 1 ? 1 : 0) + (linoStageNow === 1 ? 1 : 0);
  const questRemaining = totalQuests - questDoneTotal;
  /* Menu em tela cheia na pegada da página do Herói (vídeo de
     Cauã): barra superior escura com título "Menu" e X dourado,
     linhas marrons com ícone, texto e setinha dourada. Quem
     está jogando sem login vê Salvar conta como primeira opção,
     no lugar do Fórum, só para guardar os personagens locais
     atuais com login e senha, se quiser — mesmo que exista
     outra conta registrada escondida neste aparelho. Depois que
     salvou e está logado, Salvar conta some, Entrar/Minha conta
     não existem aqui e o Menu volta ao normal como estava:
     Premium e Platina (mostra o ouro e explica que é simulado),
     Info (abre o Status), Fórum (abre o chat do jogo), Suporte
     (abre os Pedidos), Logout (logado, sai da conta, volta à
     tela inicial, os personagens da conta ficam escondidos e o
     boneco local volta) e Opções embaixo. Logar é fora do jogo,
     na tela inicial. */
  const accountMenuIcon = (badge: ReactNode) => (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <circle cx="22" cy="15" r="8" fill="#fff8e2" stroke="#5a3a00" strokeWidth="2.6" />
      <path d="M6 42c1.8-8.5 8-12.5 16-12.5S36.2 33.5 38 42 Z" fill="#ffd97a" stroke="#5a3a00" strokeWidth="2.6" strokeLinejoin="round" />
      {badge}
    </svg>
  );
  const showSaveAccountInMenu = !account;
  const accountRows = showSaveAccountInMenu
    ? [
        {
          label: "Salvar conta",
          sub: "Criar login e senha (opcional)",
          aria: "Salvar conta: criar login e senha e salvar seus personagens atuais na conta para não perder eles",
          onClick: () => openAccount("criar", "menu"),
          icon: accountMenuIcon(
            <>
              <circle cx="37" cy="37" r="9" fill="#2ea86a" stroke="#5a3a00" strokeWidth="2.4" />
              <path d="M37 32 v10 M32 37 h10" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
            </>,
          ),
        },
      ]
    : [];
  const menuRows = [
    ...accountRows,
    {
      label: "Premium e Platina",
      sub: `Ouro: ${hero.gold} · simulado`,
      aria: `Premium e Platina: ver seu ouro atual, ${hero.gold}, e como funciona`,
      onClick: () => { playSound(700); setMenuPage("premium"); },
      icon: (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          <ellipse cx="24" cy="38" rx="15" ry="5.5" fill="#c98a2d" stroke="#5a3a00" strokeWidth="2.4" />
          <ellipse cx="24" cy="31" rx="15" ry="5.5" fill="#e8b34b" stroke="#5a3a00" strokeWidth="2.4" />
          <ellipse cx="24" cy="24" rx="15" ry="5.5" fill="#ffd23e" stroke="#5a3a00" strokeWidth="2.4" />
          <path d="M24 15 l2 4 4.4.6-3.2 3.1.8 4.4-4-2.1-4 2.1.8-4.4-3.2-3.1 4.4-.6 Z" fill="#fff3b0" stroke="#7a4a00" strokeWidth="1.6" strokeLinejoin="round" transform="translate(0 -6)" />
        </svg>
      ),
    },
    {
      label: "Info do personagem",
      sub: `${hero.name} · ${v.label} · Nv. ${hero.level}`,
      aria: `Info do personagem: abrir o Status de ${hero.name}`,
      onClick: () => { heroPageIntentRef.current = "status"; openSidePanel("personagem"); },
      icon: (
        <span className="relative block h-11 w-11 overflow-hidden rounded-lg border-2 border-[#8a8272] bg-gradient-to-b from-[#8d929c] to-[#5d6878]">
          {/* caixa fixa do tamanho do canvas: personagem grande,
              na proporção original, centralizado no ícone */}
          <span className="pointer-events-none absolute bottom-0 left-1/2 block h-[118px] w-[118px] -translate-x-1/2">
            <HeroSprite app={hero} size={118} equipped={hero.equipped} />
          </span>
        </span>
      ),
    },
    ...(!showSaveAccountInMenu ? [{
      label: "Fórum",
      sub: "Chat do jogo",
      aria: "Fórum: abrir o chat do jogo",
      onClick: () => { setSidePanel(null); openChat(); },
      icon: (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          <path d="M7 8 h28 a4 4 0 0 1 4 4 v17 a4 4 0 0 1-4 4 H20 L10 42 v-9 H7 a4 4 0 0 1-4-4 V12 a4 4 0 0 1 4-4 Z" fill="#fff8e2" stroke="#5a3a00" strokeWidth="2.6" strokeLinejoin="round" transform="translate(2 0)" />
          <circle cx="15" cy="20.5" r="2.6" fill="#c98a2d" />
          <circle cx="24" cy="20.5" r="2.6" fill="#c98a2d" />
          <circle cx="33" cy="20.5" r="2.6" fill="#c98a2d" />
        </svg>
      ),
    }] : []),
    {
      label: "Suporte",
      sub: "Pedido de alteração ou defeito",
      aria: "Suporte: abrir Pedidos para enviar pedido ou defeito",
      onClick: () => { setSidePanel(null); openPedidos(); },
      icon: (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#fff8e2" stroke="#5a3a00" strokeWidth="2.6" />
          <circle cx="24" cy="24" r="8" fill="none" stroke="#5a3a00" strokeWidth="2.4" />
          <path d="M12.5 12.5 a17 17 0 0 1 23 0 l-5.5 5.5 a8.5 8.5 0 0 0-12 0 Z" fill="#e8452c" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12.5 35.5 a17 17 0 0 0 23 0 l-5.5-5.5 a8.5 8.5 0 0 1-12 0 Z" fill="#e8452c" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      label: "Logout",
      sub: account
        ? accountBusy ? "Saindo da conta..." : "Sair da conta · tela inicial"
        : "Salvar e voltar à tela inicial",
      aria: account
        ? "Logout: sincronizar, sair da conta e voltar à tela inicial; seus personagens só aparecem de novo depois de entrar com login e senha"
        : "Logout: salvar e voltar à tela inicial e à seleção de personagem",
      onClick: logoutFromMenu,
      icon: (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          <path d="M28 6 h9 a3 3 0 0 1 3 3 v30 a3 3 0 0 1-3 3 h-9 Z" fill="#8a5a2b" stroke="#5a3a00" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M28 6 v36 M34 24 h.01" stroke="#5a3a00" strokeWidth="3" strokeLinecap="round" />
          <path d="M6 24 h16 M16 15 l-9 9 9 9" fill="none" stroke="#e8452c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];
  const attrs = heroAttributesOf(hero);
  const attrPointsRemaining = attributePointsRemaining(hero);
  const attrPointsSpent = attributePointsSpent(attrs);
  const defenseTotal = defenseTotalOf(hero);
  const attackTotal = attackTotalOf(hero);
  /* HP máximo de verdade na tela (base + árvore do Guerreiro) */
  const effMaxHp = effectiveMaxHpOf(hero);
  const warriorLevels = warriorSkillsOf(hero);
  const warriorPtsLeft = warriorPointsRemaining(warriorLevels, hero.level);
  const warriorTreeScreen = sidePanel === "personagem" && heroPage === "habilidades"
    && hero.vocation === "guerreiro" && warriorViewTab === "arvore";
  /* Habilidades equipadas nos lugares das antigas caixas ATQ/DEF
     do painel inferior (pedido de Cauã em 2026-12-17, print das
     caixas "ATQ 64" / "DEF 8"): em cima a de Ataque equipada, em
     baixo a de Defesa, utilizáveis ali mesmo pelo mesmo
     useWarriorSkill de antes — sem botão duplicado flutuando no
     mapa. Barra VERDE embaixo do ícone diminuindo enquanto o
     buff dura; quando a duração acaba, barra VERMELHA carregando
     até a recarga terminar (a recarga só começa depois do buff).
     Ramo sem habilidade comprada vira slot vazio que abre a tela
     de Habilidades. As outras vocações, que não têm a árvore,
     mantêm as caixas ATQ/DEF como estavam. */
  const renderWarriorSkillSlot = (branch: "ataque" | "defesa") => {
    const branchLabel = branch === "ataque" ? "Ataque" : "Defesa";
    const id = equippedWarriorSkillId(warriorLevels, warriorEquippedOf(hero), branch);
    if (!id) {
      return (
        <button key={branch} type="button"
          onClick={() => {
            setWarriorViewTab("arvore");
            setHeroPage("habilidades");
            openSidePanel("personagem");
          }}
          aria-label={`Slot de habilidade de ${branchLabel} vazio: nenhuma comprada ainda. Toque para abrir Habilidades`}
          title={`${branchLabel}: nenhuma habilidade comprada — toque para abrir Habilidades`}
          aria-haspopup="dialog"
          className="vale-skill-slot relative flex h-[53px] w-full flex-col items-center justify-center gap-0.5 rounded-md border-2 border-dashed border-[#8a8272]/70 bg-gradient-to-b from-[#3a3a38] to-[#262624] px-0.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] active:brightness-140">
          <span aria-hidden="true" className="text-base font-black leading-none text-[#ffe9b8]/60">+</span>
          <span aria-hidden="true" className="text-[8px] font-black uppercase leading-none tracking-wide text-[#ffe9b8]/70">{branchLabel}</span>
        </button>
      );
    }
    const def = warriorSkillDef(id);
    const buff = combatUi.warriorBuffs[id];
    /* limitado à duração cheia: o relógio pode estar um instante
       atrasado no clique e mostrar mais tempo do que o buff dura */
    const buffLeft = Math.min(buff?.durationMs ?? 0,
      Math.max(0, (buff?.until ?? 0) - combatNow));
    /* recarga de verdade só depois do buff: enquanto ele dura, o
       pronta-em ainda inclui o tempo restante do buff */
    const cdLeft = buffLeft > 0 ? 0
      : Math.max(0, (combatUi.warriorCd[id] ?? 0) - combatNow);
    const indicator = warriorSkillIndicator(
      def, combatNow, combatUi.warriorCd[id] ?? 0,
      buff?.until ?? 0, buff?.durationMs ?? 0);
    const noMana = hero.mp < def.mana;
    const ready = buffLeft <= 0 && cdLeft <= 0 && !noMana && !hero.mounted;
    return (
      <button key={branch} type="button"
        onClick={() => useWarriorSkill(id)}
        aria-label={`Usar habilidade de ${branchLabel} equipada: ${def.name} nível ${warriorLevels[id]} por ${warriorSkillDurationSec(def, warriorLevels[id] ?? 1)} segundos, custa ${def.mana} de mana, recarga de ${def.cooldownSec} segundos depois que acabar${buffLeft > 0 ? `, ativa por mais ${(buffLeft / 1000).toFixed(1)} segundos` : cdLeft > 0 ? `, recarregando por ${(cdLeft / 1000).toFixed(1)} segundos` : ""}${noMana && buffLeft <= 0 && cdLeft <= 0 ? ", mana insuficiente" : ""}`}
        title={`${branchLabel}: ${def.name} · Nv. ${warriorLevels[id]}`}
        /* sem o quadradão azul/vermelho atrás (pedido de Cauã em
           2026-12-17): só a moldura com o ícone dentro, direto
           sobre o painel; a barra verde/vermelha de duração e
           recarga continua embaixo do ícone */
        className="vale-skill-slot relative flex h-[53px] w-full items-center justify-center bg-transparent active:scale-95"
        style={{
          opacity: ready || buffLeft > 0 ? 1 : 0.88,
          filter: indicator.phase === "duration"
            ? "drop-shadow(0 0 7px rgba(77,255,94,0.9))"
            : undefined,
        }}>
        <WarriorSkillIcon id={id} size={44} />
        {/* barra verde da duração / vermelha da recarga, embaixo
            do ícone, no mesmo lugar nas duas fases */}
        {indicator.phase !== "ready" && (
          <span aria-hidden="true" className="warrior-skill-timer">
            <span
              className={`warrior-skill-timer-fill warrior-skill-timer-${indicator.phase}`}
              style={{ width: `${Math.round(indicator.fraction * 100)}%` }} />
          </span>
        )}
      </button>
    );
  };
  /* treinamento de combate nos valores mostrados: a faixa do
     básico leva o multiplicador do treino básico e a da
     habilidade o do treino de habilidade, igual ao dano real */
  const combatTraining = combatTrainingOf(hero);
  const basicTrainingGrade = trainingGradeOf(combatTraining.basicXp);
  const skillTrainingGrade = trainingGradeOf(combatTraining.skillXp);
  const basicMin = Math.max(3, Math.round(attackTotal * trainingMultiplierOf(combatTraining.basicXp)));
  const basicMax = Math.max(3, Math.round((attackTotal + 5) * trainingMultiplierOf(combatTraining.basicXp)));
  const skillMin = Math.max(3, Math.round(attackTotal * 1.85 * trainingMultiplierOf(combatTraining.skillXp)));
  const skillMax = Math.max(3, Math.round((attackTotal + 5) * 1.85 * trainingMultiplierOf(combatTraining.skillXp)));
  const trainingRows = [
    {
      label: "Golpe básico", xp: combatTraining.basicXp, grade: basicTrainingGrade,
      gain: "+1 XP de treino por golpe que acerta", barClass: "from-[#e8452c] to-[#ff8a70]",
    },
    {
      label: `Habilidade · ${v.skill}`, xp: combatTraining.skillXp, grade: skillTrainingGrade,
      gain: "+2 XP de treino por habilidade que acerta", barClass: "from-[#9b5de5] to-[#c77dff]",
    },
  ];
  /* linhas da tela de Atributos, igual ao print: HP, Mana, Ataque
     e Defesa com o nível de cada um e o bônus que ele dá */
  const attributeRows: { key: AttributeKey; label: string; level: number; sub: string }[] = [
    {
      key: "hp", label: "HP", level: attrs.hp,
      sub: `+${attrs.hp * ATTRIBUTE_BONUS.hp} de HP máximo · cada ponto +${ATTRIBUTE_BONUS.hp} · agora ${hero.hp}/${effMaxHp}`,
    },
    {
      key: "mana", label: "Mana", level: attrs.mana,
      sub: `+${attrs.mana * ATTRIBUTE_BONUS.mana} de MP máximo · cada ponto +${ATTRIBUTE_BONUS.mana} · agora ${hero.mp}/${hero.maxMp}`,
    },
    {
      key: "atk", label: "Ataque", level: attrs.atk,
      sub: `+${attrs.atk * ATTRIBUTE_BONUS.atk} de ataque · cada ponto +${ATTRIBUTE_BONUS.atk} · ataque total ${attackTotal}`,
    },
    {
      key: "def", label: "Defesa", level: attrs.def,
      sub: `+${attrs.def * ATTRIBUTE_BONUS.def} de defesa · cada ponto +${ATTRIBUTE_BONUS.def} · defesa total ${defenseTotal}`,
    },
  ];
  // Conquistas reais, lidas do progresso salvo — nada marcado sem ter feito.
  const heroAchievements = [
    { title: "O chamado do Ancião", desc: "Conclua a primeira missão com o Ancião Teobaldo.", done: questDone >= 1, progress: `${Math.min(questDone, 1)}/1 missão` },
    { title: "Ervas Douradas", desc: "Colete e entregue as 3 ervas douradas da floresta.", done: questDone >= 2, progress: `${Math.min(questDone, 2)}/2 missões` },
    { title: "Protetor da Floresta", desc: "Derrote os monstros da Floresta Verde e conte ao Ancião.", done: questDone >= 3, progress: `${Math.min(questDone, 3)}/3 missões` },
    { title: "Cristais da Caverna", desc: "Colete os 3 cristais roxos da Caverna do Cristal.", done: questDone >= 4, progress: `${Math.min(questDone, 4)}/4 missões` },
    { title: "Matador do Golem", desc: "Derrote o Golem de Cristal no fundo da caverna.", done: progress.bossDefeated, progress: progress.bossDefeated ? "Chefão derrotado" : "Chefão vivo" },
    { title: "Herói do Vale", desc: "Conclua todas as missões e traga a paz ao Vale do Amanhecer.", done: questDone >= QUESTS.length, progress: `${questDone}/${QUESTS.length} missões` },
    { title: "Caçador", desc: "Derrote 10 monstros no total.", done: progress.kills >= 10, progress: `${Math.min(progress.kills, 10)}/10 monstros` },
    { title: "Veterano de Batalha", desc: "Derrote 25 monstros no total.", done: progress.kills >= 25, progress: `${Math.min(progress.kills, 25)}/25 monstros` },
    { title: "Nível 5", desc: "Suba até o nível 5.", done: hero.level >= 5, progress: `Nível ${Math.min(hero.level, 5)}/5` },
    { title: "Nível 10", desc: "Suba até o nível 10.", done: hero.level >= 10, progress: `Nível ${Math.min(hero.level, 10)}/10` },
  ];
  const achievementsDone = heroAchievements.filter((a) => a.done).length;

  return (
    <OneScreen maxWidth="100%" className={`relative overflow-hidden bg-[#1d1408] text-[#fff7e0] ${settings.reduceMotion ? "reduce-motion" : ""}`}>
      {/* área do mapa: cresce e ocupa a maior parte da tela */}
      <OneScreen.Fill className="relative overflow-hidden">
        <div ref={wrapRef} className="relative h-full w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          role="application"
          className="block touch-none"
          aria-label={`Mapa de ${AREAS[area].name}. Toque num ponto para o herói andar até lá.`}
          onPointerDown={mapPointer}
        />

        {/* mini mapa com abinha para ocultar/mostrar */}
        <MiniMap
          area={area}
          progress={progress}
          open={minimapOpen}
          onToggle={toggleMinimap}
          posRef={posRef}
          monstersRef={monstersRef}
          collectedRef={collectedRef}
          companionRef={companionRef}
          companionVisible={companionActive && (!companionWaiting || companionWaitingArea === area)}
          npcsRef={npcsRef}
          exploredRef={exploredRef}
        />

        {/* Barra de HP/mana/XP/level: a foto inteira numa peça
            só, como Cauã mandou, sem recortar barra por barra.
            Bem menor e encostada no canto superior esquerdo,
            para não poluir a imagem do jogador. Por cima,
            alinhados dentro das barras da própria foto, só o
            preenchimento proporcional (cobrindo os números da
            foto), os números reais e o nível real sobre o "1"
            da plaquinha "Lv." */}
        <div className="vale-top-hud pointer-events-none absolute left-1 top-1 z-20 w-[min(11rem,45vw)] pt-safe sm:w-[12rem]"
          role="img"
          aria-label={`Vida ${hero.hp} de ${effMaxHp}, mana ${hero.mp} de ${hero.maxMp}, experiência ${hero.xp} de ${xpNext(hero.level)}, nível ${hero.level}`}>
          <div className="relative">
            <img src={hudInteiroUrl} alt="" draggable={false}
              className="block w-full select-none" />
            {([
              {
                cur: hero.hp, max: effMaxHp,
                box: { left: "38.3%", top: "17.9%", width: "59.8%", height: "12.7%" },
                fill: "linear-gradient(to bottom, #ff8a66 0%, #f0232e 42%, #c40f22 72%, #8f0a1c 100%)",
              },
              {
                cur: hero.mp, max: hero.maxMp,
                box: { left: "38.5%", top: "38.5%", width: "59.6%", height: "13.1%" },
                fill: "linear-gradient(to bottom, #7cc9ff 0%, #1a74e8 42%, #0d4fc4 72%, #08308f 100%)",
              },
              {
                cur: hero.xp, max: xpNext(hero.level),
                box: { left: "38.1%", top: "58.8%", width: "55.6%", height: "12%" },
                fill: "linear-gradient(to bottom, #d8a6ff 0%, #a855f7 45%, #7e22ce 78%, #581c87 100%)",
              },
            ] as const).map((bar, i) => (
              <div key={i} className="absolute overflow-hidden"
                style={{
                  ...bar.box,
                  background: "linear-gradient(to bottom, #3a2a24 0%, #211714 55%, #150e0c 100%)",
                  clipPath: "polygon(0 0, 95% 0, 100% 50%, 95% 100%, 0 100%)",
                }}>
                <div className="h-full transition-all duration-500"
                  style={{
                    width: `${Math.max(0, Math.min(100, (bar.cur / Math.max(1, bar.max)) * 100))}%`,
                    background: bar.fill,
                    boxShadow: "inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -2px 0 rgba(0,0,0,0.35)",
                  }} />
                <span className="absolute inset-0 flex items-center justify-center pr-[9%] text-[8px] font-black leading-none text-white sm:text-[9px]"
                  style={{ textShadow: "0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000, 0 -1px 0 #000, 0 2px 3px rgba(0,0,0,0.7)" }}>
                  {bar.cur} / {bar.max}
                </span>
              </div>
            ))}
            {/* nível real sobre a plaquinha, cobrindo o "1" da foto */}
            <span className="absolute flex items-center justify-center rounded-[2px] bg-[#261b1a] text-[9px] font-black leading-none text-white sm:text-[10px]"
              style={{ left: "18.2%", top: "82.8%", width: "9.5%", height: "14.5%" }}>
              {hero.level}
            </span>
          </div>
          {attrPointsRemaining > 0 && (
            <span className="ml-1 mt-0.5 inline-block rounded bg-[#ffd23e] px-1 text-[9px] font-black leading-tight text-[#5a3a00] shadow">
              +{attrPointsRemaining} pts
            </span>
          )}
        </div>

        {/* "Bem-vindo de volta": faixa fina e leve centralizada,
            só a largura do texto, como estava antes — Cauã
            pediu para manter este aviso assim (2026-12-17);
            só as outras notificações foram para a lateral */}
        {welcomeToast && (
          <div role="status" className="pointer-events-none absolute inset-x-0 top-32 z-[26] flex justify-center px-4">
            <p className="welcome-pop w-fit max-w-full rounded-xl border border-[#c98a2d]/70 bg-[#2b1c10]/78 px-3 py-1 text-center text-[13px] font-semibold leading-snug text-[#ffe9b8] shadow-md backdrop-blur-[2px]">{welcomeToast}</p>
          </div>
        )}

        {/* aviso: faixinha fina e pequena encostada na lateral
            esquerda, logo abaixo das barrinhas — longe do
            personagem no centro e do minimapa, sem tapar o
            mapa (pedido de Cauã em 2026-12-17). Um por vez,
            fila curta e repetido agrupado no showToast. Com
            party aberta, desce para não tapar o painel do
            grupo, que mora no mesmo canto. */}
        {toast && (
          <div role="status" className={`pointer-events-none absolute left-2 z-[25] max-w-[62%] sm:max-w-[46%] ${ONLINE_ENABLED && party && party.members.length >= 3 ? "top-[22rem]" : ONLINE_ENABLED && party && party.members.length >= 2 ? "top-[18.5rem]" : "top-[8.4rem]"}`}>
            <p className="toast-pop w-fit rounded-lg border border-[#c98a2d]/45 bg-[#1d1408]/72 px-2.5 py-1 text-left text-[12px] font-semibold leading-snug text-[#ffe9b8] shadow-md backdrop-blur-[2px]">{toast}</p>
          </div>
        )}

        {/* painel do grupo (multiplayer): membros, HP, sair/expulsar */}
        {ONLINE_ENABLED && party && party.members.length >= 2 && (
          <div
            className="absolute left-2 top-[8.25rem] z-20 w-[10.5rem] rounded-xl border-[3px] border-[#2ea86a] bg-[#10241a]/90 px-2 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.55)]"
            aria-label={`Grupo com ${party.members.length} jogadores`}
          >
            <p className="text-[11px] font-black uppercase tracking-wide text-[#7dff8a]">
              Grupo · {party.members.length}/3
            </p>
            {party.members.map((mb) => (
              <div key={mb.id} className="mt-1">
                <p className="flex items-center gap-1 text-[12px] font-black leading-tight text-white">
                  <span className="min-w-0 flex-1 truncate">
                    {mb.id === party.leaderId ? "👑 " : ""}{mb.name}
                    {mb.id === selfIdRef.current ? " (você)" : ""} <span className="text-[#ffe9b8]">Nv.{mb.level}</span>
                  </span>
                  {party.leaderId === selfIdRef.current && mb.id !== selfIdRef.current && (
                    <button type="button" onClick={() => void kickFromParty(mb.id, mb.name)}
                      aria-label={`Expulsar ${mb.name} do grupo`}
                      className="shrink-0 rounded-md border border-[#ff8a70] bg-[#5a1610] px-1.5 py-0.5 text-[10px] font-black text-[#ffb8a8] active:scale-95">
                      Expulsar
                    </button>
                  )}
                </p>
                <span className="mt-0.5 block h-2 overflow-hidden rounded-full border border-black/70 bg-[#3a0f0c]">
                  <span className="block h-full bg-gradient-to-r from-[#2ea86a] to-[#7dff8a] transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(100, (mb.hp / Math.max(1, mb.maxHp)) * 100))}%` }} />
                </span>
                <span className="block text-[10px] font-bold leading-tight text-white/85">
                  HP {mb.hp}/{mb.maxHp} · {AREAS[mb.area]?.name ?? mb.area}
                </span>
              </div>
            ))}
            <button type="button" onClick={() => void leaveParty()}
              aria-label="Sair do grupo"
              className="mt-1.5 w-full rounded-lg border-2 border-[#ff8a70] bg-[#5a1610]/80 px-2 py-1 text-[11px] font-black text-[#ffb8a8] active:scale-95">
              Sair do grupo
            </button>
          </div>
        )}

        {/* convite de grupo recebido */}
        {ONLINE_ENABLED && partyInviteIn && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Convite para o grupo">
            <div className="w-full max-w-sm rounded-3xl border-4 border-[#2ea86a] bg-[#f3dfae] p-5 text-center text-[#3a2410] shadow-2xl">
              <p className="text-4xl" aria-hidden="true">👥</p>
              <p className="mt-2 text-lg font-black leading-snug">
                {partyInviteIn.fromName} <span className="text-[#7a5a30]">Nv.{partyInviteIn.fromLevel}</span>
              </p>
              <p className="mt-1 text-[15px] font-semibold leading-snug">
                te convidou para o grupo! Vocês batalham juntos e dividem XP e ouro.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => void respondInvite(true)}
                  aria-label={`Aceitar convite de ${partyInviteIn.fromName} para o grupo`}
                  className="rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-4 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                  Aceitar
                </button>
                <button type="button" onClick={() => void respondInvite(false)}
                  aria-label="Recusar convite para o grupo"
                  className="rounded-2xl border-b-8 border-[#57452e] bg-[#8a6a45] px-4 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                  Recusar
                </button>
              </div>
            </div>
          </div>
        )}


        {/* editor completo da trilha (teste): barra no pé do
            mapa para o celular — Mover/Apagar tocando em qualquer
            objeto (ou pela lista), Adicionar pelo catálogo e
            Terreno para pintar caminho/grama, com prévia
            fantasma, confirmar/cancelar, desfazer e restaurar o
            original. Salva neste aparelho; quest/save intactos. */}
        {objectEditorOpen && isTrailArea(area) && (() => {
          const editables = editorEditables(area);
          const natureKinds = new Set([
            "arvore", "matinho", "flor-azul", "flor-amarela", "arbusto",
            "girassois", "trigo", "arvore-verde", "arvore-outono",
          ]);
          const peopleKinds = new Set([
            "npc", "mob", "galinha", "slime", "lobo", "goblin", "esqueleto", "fantasma", "vampiro",
          ]);
          const listItems = editables.filter((obj) =>
            editorListFilter === "tudo" ? true
            : editorListFilter === "apagados" ? obj.removed
            : editorListFilter === "natureza" ? natureKinds.has(obj.kind)
            : editorListFilter === "gente" ? peopleKinds.has(obj.kind)
            : !natureKinds.has(obj.kind) && !peopleKinds.has(obj.kind));
          const editTotal = trailEditCount(trailEdits)
            + (compoundPlacements.pedra.removed
              || compoundPlacements.pedra.x !== COMPOUND_DEFAULT_PLACEMENTS.pedra.x
              || compoundPlacements.pedra.y !== COMPOUND_DEFAULT_PLACEMENTS.pedra.y ? 1 : 0)
            + (compoundPlacements.arvore.removed
              || compoundPlacements.arvore.x !== COMPOUND_DEFAULT_PLACEMENTS.arvore.x
              || compoundPlacements.arvore.y !== COMPOUND_DEFAULT_PLACEMENTS.arvore.y ? 1 : 0);
          const chip = (active: boolean) =>
            `min-h-[40px] rounded-xl border-[3px] px-2 py-1.5 text-[13px] font-black active:scale-[0.98] ${active
              ? "border-[#ffd23e] bg-[#c98a2d] text-white"
              : "border-[#8a5a2b] bg-[#fff8e2] text-[#7a4a00]"}`;
          return (
          <div role="region"
            aria-label={`Editor da ${AREAS[area].name}: editar tudo, mover, apagar, adicionar e pintar o terreno`}
            className="absolute inset-x-2 bottom-2 z-30 flex max-h-[min(36rem,calc(100%_-_4.5rem))] flex-col overflow-hidden rounded-2xl border-[3px] border-[#c98a2d] bg-[#2b1c10]/95 p-2.5 pb-safe text-[#ffe9b8] shadow-2xl">
            {/* cabeçalho fixo: Fechar/Minimizar sempre visíveis,
                o resto rola por dentro sem levar os botões. A
                altura máxima é da área do mapa (100%), não da
                tela (dvh): o HUD ocupa o pé da tela, então 64dvh
                passava do mapa e o topo do painel — com Minimizar
                e o ✕ — saía da tela sem como voltar. */}
            <div className="z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[#c98a2d]/40 bg-[#2b1c10] pb-1.5">
              <p className="min-w-0 text-sm font-black leading-tight">
                Editor · {AREAS[area].name}
                <span className="ml-1.5 text-xs font-bold text-[#f3dfae]">
                  {trailEdits.cleared
                    ? trailEdits.added.length === 0
                      && Object.keys(trailEdits.overrides).length === 0
                      ? "só o chão (limpo)"
                      : "limpo + suas edições"
                    : editTotal === 0 ? "mapa original"
                    : `${editTotal} ${editTotal === 1 ? "edição" : "edições"}`}
                </span>
              </p>
              <div className="flex shrink-0 gap-1.5">
                <button type="button"
                  aria-label={editorMinimized ? "Expandir editor" : "Minimizar editor para tocar no mapa"}
                  aria-expanded={!editorMinimized}
                  onClick={() => { setEditorMinimized((v) => !v); playSound(520); }}
                  className="flex h-10 min-h-[40px] items-center justify-center rounded-full border-2 border-[#c98a2d] bg-[#fff8e2] px-2.5 text-xs font-black text-[#7a4a00] active:scale-95">
                  {editorMinimized ? "⌃ Abrir" : "⌄ Minimizar"}
                </button>
                <button type="button" aria-label="Fechar editor"
                  onClick={closeObjectEditor}
                  className="flex h-10 min-h-[40px] w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#c98a2d] bg-[#fff8e2] font-black text-[#7a4a00] active:scale-95">✕</button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 [touch-action:pan-y]">
            {editorMinimized ? (
              <div>
                <p role="status" className="mt-1.5 text-[12px] font-bold leading-snug text-[#f3dfae]">
                  {editorMode === "adicionar"
                    ? `Adicionando ${trailCatalogLabel(editorCatalogKind)}: toca no chão para a prévia e confirma.`
                    : editorMode === "terreno"
                      ? `Terreno (${editorPaint === "terra" ? "caminho de terra" : "grama"}): toca no chão para a prévia e confirma.`
                      : editorSelected
                        ? `${editorSelected.label}${editorSelected.removed ? " (apagado)" : ""} selecionado: toca no chão para mover, ou apaga aqui.`
                        : "Toca em qualquer coisa do mapa para selecionar."}
                </p>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  <button type="button" disabled={!editorPreview}
                    aria-label="Confirmar prévia do editor"
                    onClick={confirmEditorPreview}
                    className="min-h-[40px] rounded-xl border-[3px] border-[#1e5c2e] bg-[#2ea86a] px-1 py-1.5 text-[12px] font-black text-white active:scale-[0.98] disabled:opacity-40">
                    Confirmar
                  </button>
                  <button type="button" disabled={!editorPreview}
                    aria-label="Cancelar prévia"
                    onClick={() => setEditorPreview(null)}
                    className="min-h-[40px] rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-1 py-1.5 text-[12px] font-black text-[#7a4a00] active:scale-[0.98] disabled:opacity-40">
                    Cancelar
                  </button>
                  <button type="button"
                    disabled={editorMode !== "mover" || !editorSelected || editorSelected.removed}
                    aria-label={editorSelected ? `Apagar ${editorSelected.label} do mapa` : "Apagar objeto selecionado"}
                    onClick={removeEditorSelected}
                    className="min-h-[40px] rounded-xl border-[3px] border-[#c93a26] bg-white px-1 py-1.5 text-[12px] font-black text-[#b52a22] active:scale-[0.98] disabled:opacity-40">
                    Apagar
                  </button>
                  <button type="button" disabled={editorUndo.length === 0}
                    aria-label="Desfazer última edição"
                    onClick={undoEditorEdit}
                    className="min-h-[40px] rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-1 py-1.5 text-[12px] font-black text-[#7a4a00] active:scale-[0.98] disabled:opacity-40">
                    Desfazer
                  </button>
                </div>
              </div>
            ) : (<>
            <div className="sticky top-0 z-10 mt-2 grid grid-cols-3 gap-1.5 bg-[#2b1c10] pb-1.5 pt-1" role="group" aria-label="Modo do editor">
              {([
                { id: "mover" as const, label: "Mover / Apagar" },
                { id: "adicionar" as const, label: "Adicionar" },
                { id: "terreno" as const, label: "Terreno" },
              ]).map((opt) => (
                <button key={opt.id} type="button" aria-pressed={editorMode === opt.id}
                  aria-label={`Modo ${opt.label}`}
                  onClick={() => {
                    setEditorMode(opt.id); setEditorPreview(null);
                    setEditorConfirmRestore(false); setEditorConfirmClear(false); playSound(620);
                  }}
                  className={chip(editorMode === opt.id)}>
                  {opt.label}
                </button>
              ))}
            </div>

            {editorMode === "mover" && (
              <>
                <p role="status" className="mt-2 text-xs font-bold leading-snug text-[#f3dfae]">
                  {editorSelected
                    ? editorSelected.removed
                      ? `${editorSelected.label} está apagado. Toca num bloco do mapa e confirma para colocar de volta.`
                      : `${editorSelected.label} em X ${Math.round(editorSelected.x)} · Y ${Math.round(editorSelected.y)}. Toca num bloco do mapa para a prévia, ou em outro objeto para selecionar ele.`
                    : "Toca em qualquer coisa do mapa para selecionar: árvore, pedra, casa, placa, baú, poço, flor, matinho, NPC, mob ou galinha. Ou abre a lista aqui embaixo."}
                  {editorPreview && editorSelected
                    && ` Prévia em X ${editorPreview.x} · Y ${editorPreview.y} — confirma para ${editorSelected.removed ? "colocar de volta" : "mover"}.`}
                </p>
                <button type="button" aria-expanded={editorListOpen}
                  aria-label={editorListOpen ? "Fechar lista de objetos" : "Abrir lista de objetos desta região"}
                  onClick={() => { setEditorListOpen((v) => !v); playSound(620); }}
                  className="mt-2 min-h-[40px] w-full rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-2 py-1.5 text-[13px] font-black text-[#7a4a00] active:scale-[0.99]">
                  {editorListOpen ? "Fechar lista de objetos" : `Lista de objetos (${editables.length})`}
                </button>
                {editorListOpen && (
                  <>
                    <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Filtro da lista de objetos">
                      {([
                        { id: "tudo" as const, label: "Tudo" },
                        { id: "natureza" as const, label: "Natureza" },
                        { id: "objetos" as const, label: "Casas e objetos" },
                        { id: "gente" as const, label: "NPCs e mobs" },
                        { id: "apagados" as const, label: "Apagados" },
                      ]).map((f) => (
                        <button key={f.id} type="button" aria-pressed={editorListFilter === f.id}
                          aria-label={`Mostrar ${f.label} na lista`}
                          onClick={() => { setEditorListFilter(f.id); playSound(560); }}
                          className={chip(editorListFilter === f.id)}>
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5"
                      role="group" aria-label="Objetos desta região">
                      {listItems.map((obj) => (
                        <button key={obj.id} type="button"
                          aria-pressed={editorSelectedId === obj.id}
                          aria-label={`Selecionar ${obj.label}${obj.removed ? " (apagado)" : ""}`}
                          onClick={() => {
                            setEditorSelectedId(obj.id);
                            setEditorPreview(null);
                            setEditorMinimized(true);
                            playSound(620); buzz(12);
                          }}
                          className={`min-h-[38px] rounded-lg border-2 px-2 py-1 text-left text-xs font-black active:scale-[0.98] ${editorSelectedId === obj.id
                            ? "border-[#ffd23e] bg-[#c98a2d] text-white"
                            : obj.removed
                              ? "border-[#6b4a2a] bg-[#4a3520] text-[#c9a86a] line-through"
                              : "border-[#8a5a2b] bg-[#fff8e2] text-[#7a4a00]"}`}>
                          {obj.label}{obj.removed ? " (apagado)" : ""}
                        </button>
                      ))}
                      {listItems.length === 0 && (
                        <p className="col-span-2 py-2 text-center text-xs font-bold text-[#f3dfae]">
                          Nada aqui neste filtro, cara.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {editorMode === "adicionar" && (
              <>
                <div className="mt-2 grid grid-cols-3 gap-1.5"
                  role="group" aria-label="Catálogo para adicionar">
                  {TRAIL_CATALOG.map((item) => (
                    <button key={item.kind} type="button"
                      aria-pressed={editorCatalogKind === item.kind}
                      aria-label={`Adicionar ${item.label}`}
                      onClick={() => {
                        setEditorCatalogKind(item.kind);
                        setEditorPreview(null);
                        setEditorMinimized(true);
                        playSound(620);
                      }}
                      className={chip(editorCatalogKind === item.kind)}>
                      {item.label}
                    </button>
                  ))}
                </div>
                <p role="status" className="mt-2 text-xs font-bold leading-snug text-[#f3dfae]">
                  {editorPreview
                    ? `${trailCatalogLabel(editorCatalogKind)} na prévia em X ${editorPreview.x} · Y ${editorPreview.y} — confirma para adicionar.`
                    : `Escolhe no catálogo e toca num bloco do mapa para a prévia do ${trailCatalogLabel(editorCatalogKind)}. Mob novo conta para a quest igual aos outros.`}
                </p>
              </>
            )}

            {editorMode === "terreno" && (
              <>
                <div className="mt-2 grid grid-cols-2 gap-1.5" role="group" aria-label="Pintura do terreno">
                  <button type="button" aria-pressed={editorPaint === "terra"}
                    aria-label="Pintar caminho de terra"
                    onClick={() => { setEditorPaint("terra"); setEditorPreview(null); setEditorMinimized(true); playSound(620); }}
                    className={chip(editorPaint === "terra")}>
                    Caminho de terra
                  </button>
                  <button type="button" aria-pressed={editorPaint === "grama"}
                    aria-label="Pintar grama e apagar o caminho"
                    onClick={() => { setEditorPaint("grama"); setEditorPreview(null); setEditorMinimized(true); playSound(620); }}
                    className={chip(editorPaint === "grama")}>
                    Grama (apaga caminho)
                  </button>
                </div>
                <p role="status" className="mt-2 text-xs font-bold leading-snug text-[#f3dfae]">
                  {editorPreview
                    ? `Prévia do bloco 64×64 em X ${editorPreview.x} · Y ${editorPreview.y} — confirma para pintar ${editorPaint === "terra" ? "terra" : "grama"} no bloco inteiro.`
                    : "Toca num bloco do chão para a prévia 64×64, igual ao bloco de andar, e confirma para pintar o bloco inteiro. Dá para desenhar caminho novo ou apagar o que existe."}
                </p>
              </>
            )}

            {editorConfirmClear ? (
              <div className="mt-2 rounded-xl border-[3px] border-[#c93a26] bg-[#fff8e2] p-2 text-[#7a1f16]">
                <p className="text-xs font-black leading-snug">
                  Limpar Região Oeste, Aldeia do Rio e Campos Dourados e deixar só o chão? Some objeto, casa, NPC, mob e galinha das três — fica grama e caminho, e as travessias pelas bordas continuam. Quest e save não mudam; Desfazer ou Restaurar original traz tudo de volta.
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button type="button" aria-label="Confirmar limpar as três regiões e deixar só o chão"
                    onClick={clearEditorAreas}
                    className="min-h-[42px] rounded-xl border-[3px] border-[#7a1f16] bg-[#c0392b] px-1 py-2 text-[13px] font-black text-white active:scale-[0.98]">
                    Sim, limpar
                  </button>
                  <button type="button" aria-label="Cancelar limpar"
                    onClick={() => setEditorConfirmClear(false)}
                    className="min-h-[42px] rounded-xl border-[3px] border-[#8a5a2b] bg-white px-1 py-2 text-[13px] font-black text-[#7a4a00] active:scale-[0.98]">
                    Não
                  </button>
                </div>
              </div>
            ) : editorConfirmRestore ? (
              <div className="mt-2 rounded-xl border-[3px] border-[#c93a26] bg-[#fff8e2] p-2 text-[#7a1f16]">
                <p className="text-xs font-black leading-snug">
                  Restaurar o mapa original das três regiões? Volta tudo que foi limpo, movido ou apagado, e some o que você adicionou e pintou. Quest e save não mudam, e Desfazer volta as edições.
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button type="button" aria-label="Confirmar restaurar o mapa original"
                    onClick={restoreEditorOriginal}
                    className="min-h-[42px] rounded-xl border-[3px] border-[#7a1f16] bg-[#c0392b] px-1 py-2 text-[13px] font-black text-white active:scale-[0.98]">
                    Sim, restaurar
                  </button>
                  <button type="button" aria-label="Cancelar restaurar"
                    onClick={() => setEditorConfirmRestore(false)}
                    className="min-h-[42px] rounded-xl border-[3px] border-[#8a5a2b] bg-white px-1 py-2 text-[13px] font-black text-[#7a4a00] active:scale-[0.98]">
                    Não
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <button type="button" disabled={!editorPreview}
                  aria-label={editorMode === "adicionar"
                    ? `Confirmar adicionar ${trailCatalogLabel(editorCatalogKind)} na prévia`
                    : editorMode === "terreno"
                      ? `Confirmar pintar ${editorPaint === "terra" ? "terra" : "grama"} na prévia`
                      : editorSelected?.removed
                        ? `Confirmar colocar ${editorSelected.label} de volta na prévia`
                        : `Confirmar mover ${editorSelected?.label ?? "objeto"} para a prévia`}
                  onClick={confirmEditorPreview}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#1e5c2e] bg-[#2ea86a] px-1 py-2 text-[13px] font-black text-white active:scale-[0.98] disabled:opacity-40">
                  Confirmar
                </button>
                <button type="button" disabled={!editorPreview}
                  aria-label="Cancelar prévia"
                  onClick={() => setEditorPreview(null)}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-1 py-2 text-[13px] font-black text-[#7a4a00] active:scale-[0.98] disabled:opacity-40">
                  Cancelar
                </button>
                <button type="button"
                  disabled={editorMode !== "mover" || !editorSelected || editorSelected.removed}
                  aria-label={editorSelected
                    ? `Apagar ${editorSelected.label} do mapa` : "Apagar objeto selecionado"}
                  onClick={removeEditorSelected}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#c93a26] bg-white px-1 py-2 text-[13px] font-black text-[#b52a22] active:scale-[0.98] disabled:opacity-40">
                  Apagar
                </button>
                <button type="button" disabled={editorUndo.length === 0}
                  aria-label="Desfazer última edição"
                  onClick={undoEditorEdit}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-1 py-2 text-[13px] font-black text-[#7a4a00] active:scale-[0.98] disabled:opacity-40">
                  Desfazer
                </button>
                <button type="button"
                  disabled={trailEdits.cleared && trailEdits.added.length === 0
                    && Object.keys(trailEdits.overrides).length === 0}
                  aria-label="Limpar Região Oeste, Aldeia do Rio e Campos Dourados e deixar só o chão"
                  onClick={() => setEditorConfirmClear(true)}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#c93a26] bg-white px-1 py-2 text-[13px] font-black text-[#b52a22] active:scale-[0.98] disabled:opacity-40">
                  Limpar só chão
                </button>
                <button type="button" disabled={editTotal === 0}
                  aria-label="Restaurar o mapa original das três regiões"
                  onClick={() => setEditorConfirmRestore(true)}
                  className="min-h-[44px] rounded-xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-1 py-2 text-[13px] font-black text-[#7a4a00] active:scale-[0.98] disabled:opacity-40">
                  Restaurar original
                </button>
              </div>
            )}
            <p className="mt-1.5 text-center text-[11px] font-semibold leading-snug text-[#c9a86a]">
              Salva neste aparelho com área e X/Y. Colisão, camadas e minimapa acompanham. Limpar deixa as três regiões só com o chão; apagar NPC, mob ou baú não apaga quest nem save — Restaurar original traz tudo de volta. Ao escolher um item ele minimiza sozinho para tocar no mapa; Abrir volta ao catálogo e o ✕ fecha.
            </p>
            </>)}
            </div>
          </div>
          );
        })()}

        {/* contador de jogadores reais online (inclui você), sempre
            visível no mapa, sem precisar abrir o chat */}
        <p role="status" aria-label={`Online: ${onlineCount}`}
          className="vale-online-pill pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-full border-2 border-[#5a3a00] bg-[#2b1c10]/92 px-2.5 py-1 text-[11px] font-black leading-none text-[#ffe9b8] shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${onlineCount > 1 ? "bg-[#7dff8a]" : "bg-[#ffd23e]"}`} />
          Online: {onlineCount}
        </p>

        {/* Último Suspiro (passiva de Vitalidade) recarregando:
            aviso pequeno no mapa com a mesma barra vermelha. As
            habilidades de Ataque e Defesa equipadas não flutuam
            mais aqui: ficam utilizáveis no painel inferior, nos
            lugares das antigas caixas ATQ/DEF. */}
        {hero.vocation === "guerreiro"
          && (warriorLevels["ultimo-suspiro"] ?? 0) > 0
          && combatUi.ultimoReadyAt > combatNow && (
          <p role="status"
            aria-label={`Último Suspiro recarregando por ${Math.ceil((combatUi.ultimoReadyAt - combatNow) / 1000)} segundos`}
            className="absolute bottom-[5.6rem] right-3 z-20 flex w-12 flex-col items-center gap-1 rounded-sm border-2 border-black bg-[#0f3520]/92 px-1 py-1 text-[10px] font-black leading-none text-[#7dff8a] shadow-[0_4px_10px_rgba(0,0,0,0.55)]">
            <span>Suspiro {Math.ceil((combatUi.ultimoReadyAt - combatNow) / 1000)}s</span>
            <span aria-hidden="true" className="warrior-skill-timer warrior-skill-timer-inline">
              <span className="warrior-skill-timer-fill warrior-skill-timer-cooldown"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, 1 - (combatUi.ultimoReadyAt - combatNow) / 90_000)) * 100)}%` }} />
            </span>
          </p>
        )}

        {/* botão de ação: com mob perto vira a habilidade da vocação
            (mana + recarga); sem mob, é a interação de sempre */}
        <button type="button"
          onClick={skillTarget ? useSkill : doInteract}
          disabled={!skillTarget && !interactLabel}
          aria-label={skillTarget
            ? `Usar habilidade ${v.skill}, custa ${v.skillCost} de mana${skillCdLeft > 0 ? `, recarregando por ${(skillCdLeft / 1000).toFixed(1)} segundos` : ""}`
            : interactLabel ? `Ação: ${interactLabel}` : "Botão de ação"}
          className={`vale-action-button absolute bottom-3 right-3 z-20 flex h-[4.25rem] w-[4.25rem] flex-col items-center justify-center rounded-full border-4 shadow-2xl transition ${
            skillTarget
              ? skillReady
                ? "border-[#e9d5ff] bg-[#7d3fd1] text-white active:scale-95"
                : "border-[#e9d5ff]/60 bg-[#4a2a7a] text-white/85 active:scale-95"
              : interactLabel
                ? "border-[#ffe9b8] bg-[#c93a26] text-white active:scale-95"
                : "border-white/20 bg-black/35 text-white/50"
          }`}>
          {skillTarget ? (
            <>
              <span className="text-xl font-black leading-none" aria-hidden="true">★</span>
              <span className="mt-0.5 px-1 text-center text-[10px] font-black leading-tight">{v.skill}</span>
              <span className="text-[10px] font-bold leading-tight text-white/85">
                {skillCdLeft > 0 ? `${(skillCdLeft / 1000).toFixed(1)}s` : `${v.skillCost} MP`}
              </span>
            </>
          ) : (
            <>
              <span className="text-2xl font-black leading-none">A</span>
              <span className="mt-1 px-1 text-[11px] font-black leading-tight">{interactLabel || "Ação"}</span>
            </>
          )}
        </button>

        {/* janela grande da mochila (exemplo de Cauã): painel
            escuro sobre o mapa, barra superior com o título no
            centro e X dourado à direita, grade 4x4 de slots de
            pedra — 16 utilizáveis, todos abertos, sem cadeado,
            só o que está guardado na mochila (o que está na bag
            de mão NÃO aparece aqui, são bags separadas) — e
            setinhas douradas embaixo alternando com a armadura.
            O painel inferior continua visível embaixo dela. */}
        {inventoryOpen && (
          <div className="absolute inset-0 z-[24] flex justify-center p-2 pt-safe sm:p-3"
            style={inventoryFrameVars}
            onClick={(e) => { if (e.target === e.currentTarget) { playSound(520); setInventoryOpen(false); } }}>
            <div role="dialog" aria-modal="true"
              aria-label={inventoryMode === "inventario"
                ? `Mochila de ${hero.name}: ${backpackCount} de ${BACKPACK_CAPACITY} slots ocupados. Bag de mão separada: ${handCount} de ${HAND_CAPACITY}`
                : `Armadura de ${hero.name}: personagem no meio, equipamentos ao redor`}
              className="flex h-full w-full max-w-[27rem] flex-col overflow-hidden rounded-md border-[3px] border-black bg-[#121714] shadow-[0_18px_44px_rgba(0,0,0,0.75)] outline outline-1 outline-[#8a8272]/60">
              {/* barra superior igual ao exemplo */}
              <div className="relative shrink-0 border-b-[3px] border-black/80 bg-gradient-to-b from-[#333a3d] via-[#262c2f] to-[#1a1f22] px-12 py-2.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.16)]">
                <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-[3px] border border-white/15" />
                <span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-3 w-3 border-l-2 border-t-2 border-[#c9a86a]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 h-3 w-3 border-b-2 border-l-2 border-[#c9a86a]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2 border-[#c9a86a]" />
                <p className="truncate text-center text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
                  {inventoryMode === "inventario" ? "Mochila" : "Armadura"}
                </p>
                <button type="button"
                  onClick={() => { playSound(520); setInventoryOpen(false); }}
                  aria-label="Fechar mochila e voltar ao mapa"
                  title="Voltar ao mapa"
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                  <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.85))" }}>
                    <path d="M8 8 L32 32 M32 8 L8 32" stroke="#5a3a00" strokeWidth="10" strokeLinecap="round" />
                    <path d="M8 8 L32 32 M32 8 L8 32" stroke="#ffd23e" strokeWidth="6.5" strokeLinecap="round" />
                    <path d="M11 11 L20 20 M29 11 L20 20" stroke="#fff3b0" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {/* miolo escuro com a grade de quadros bem
                  quadrados (1:1, igual à foto de Cauã): o miolo
                  é o contêiner de medida e cada slot usa o menor
                  lado entre a largura da coluna e a altura da
                  fileira, para nunca virar retângulo nem estourar
                  a janela (ver .inventory-slot-* no theme.css) */}
              <div className="min-h-0 flex-1 p-2.5 [container-type:size]"
                style={{ background: "radial-gradient(ellipse 95% 80% at 50% 38%, #1d2822 0%, #121a15 55%, #0b100d 100%)" }}>
                {inventoryMode === "inventario" ? (
                  <div
                    className="grid h-full grid-cols-4 content-center justify-items-center gap-1.5"
                    aria-label={backpackCount === 0
                      ? `Grade da mochila: 16 slots vazios, nada guardado aqui. A bag de mão é separada e tem ${handCount} de ${HAND_CAPACITY} slots ocupados`
                      : `Grade da mochila: ${backpackCount} de ${BACKPACK_CAPACITY} slots ocupados. A bag de mão é separada e tem ${handCount} de ${HAND_CAPACITY}`}>
                    {backpackEntries.map((entry) => (
                      <button key={entry.key} type="button"
                        className={`${stoneSlotClass} inventory-slot inventory-slot-backpack aspect-square`}
                        style={entry.rarity ? { boxShadow: `inset 0 0 0 2px ${RARITY_BY_ID[entry.rarity].color}` } : undefined}
                        aria-label={entry.aria}
                        onClick={entry.onClick}>
                        <ItemIcon kind={entry.icon} size={54} />
                        {entry.tag && entry.rarity && (
                          <span className="absolute left-1 top-1 rounded px-1 text-[8px] font-black leading-tight text-[#241a10]"
                            style={{ backgroundColor: RARITY_BY_ID[entry.rarity].color }}>{entry.tag}</span>
                        )}
                        {entry.count !== null && (
                          <span className={`absolute bottom-1 right-1.5 rounded bg-black/75 px-1.5 text-sm font-black leading-tight ${entry.countClass}`}>{entry.count}</span>
                        )}
                      </button>
                    ))}
                    {Array.from({ length: Math.max(0, BACKPACK_CAPACITY - backpackEntries.length) }).map((_, i) => (
                      <button key={`vazio-${i}`} type="button"
                        className={`${stoneSlotClass} inventory-slot inventory-slot-backpack aspect-square`}
                        aria-label={`Slot vazio da mochila ${backpackEntries.length + i + 1} de ${BACKPACK_CAPACITY}`}
                        onClick={() => showToast("Slot vazio da mochila, cara. Toque num item da bag de mão e escolha Guardar na mochila para trazer ele pra cá.")} />
                    ))}
                  </div>
                ) : (
                  /* armadura: personagem no meio e os 7
                     equipamentos ao redor — elmo e colar em cima,
                     armadura e escudo dos lados, arma, botas e
                     anel embaixo. As contagens das bags ficam
                     discretas no rodapé da janela, sem ocupar
                     slot de equipamento */
                  <div className="grid h-full grid-cols-3 grid-rows-3 content-center justify-items-center gap-1.5"
                    aria-label={`Armadura de ${hero.name}: elmo e colar em cima, armadura e escudo dos lados, arma, botas e anel embaixo`}>
                    {renderEquipCellBig("elmo")}
                    <div className={`${stoneSlotClass} relative row-span-2 h-full w-full overflow-visible border-[#8a8272] bg-gradient-to-b from-[#5d6878] to-[#3d4452]`}
                      role="img" aria-label={`${hero.name}, ${v.label} nível ${hero.level}, vestindo os equipamentos ao redor`}>
                      <span className="pointer-events-none absolute bottom-0 left-1/2 block h-[310px] w-[310px] -translate-x-1/2" aria-hidden="true">
                        <HeroSprite app={hero} size={310} equipped={hero.equipped} />
                      </span>
                    </div>
                    {renderEquipCellBig("colar")}
                    {renderEquipCellBig("armadura")}
                    {renderEquipCellBig("escudo")}
                    {renderEquipCellBig("arma")}
                    {renderEquipCellBig("botas")}
                    {renderEquipCellBig("anel")}
                  </div>
                )}
              </div>

              {/* setinhas douradas com o nome no centro, igual ao
                  exemplo: alternam mochila e armadura */}
              <div className="flex shrink-0 items-center justify-between border-t border-black/70 bg-[#0d120f] px-2 py-1">
                <button type="button"
                  onClick={() => { playSound(640); setInventoryMode((m) => (m === "inventario" ? "armadura" : "inventario")); }}
                  aria-label={inventoryMode === "inventario" ? "Ver armadura" : "Ver mochila"}
                  title={inventoryMode === "inventario" ? "Ver armadura" : "Ver mochila"}
                  className="flex h-11 w-14 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                  <svg viewBox="0 0 40 48" className="h-9 w-8" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.85))" }}>
                    <path d="M30 6 L12 24 L30 42" fill="none" stroke="#5a3a00" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M30 6 L12 24 L30 42" fill="none" stroke="#ffd23e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <div className="min-w-0 text-center">
                  <p className="truncate text-lg font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
                    {inventoryMode === "inventario" ? "Mochila" : "Armadura"}
                  </p>
                  <p className="text-[11px] font-bold leading-tight text-white/60">
                    {inventoryMode === "inventario"
                      ? `Mochila ${backpackCount}/${BACKPACK_CAPACITY} · Mão ${handCount}/${HAND_CAPACITY} (separada)`
                      : `${hero.name} · Nv. ${hero.level} · Mochila ${backpackCount}/${BACKPACK_CAPACITY} · Mão ${handCount}/${HAND_CAPACITY}`}
                  </p>
                </div>
                <button type="button"
                  onClick={() => { playSound(640); setInventoryMode((m) => (m === "inventario" ? "armadura" : "inventario")); }}
                  aria-label={inventoryMode === "inventario" ? "Ver armadura" : "Ver mochila"}
                  title={inventoryMode === "inventario" ? "Ver armadura" : "Ver mochila"}
                  className="flex h-11 w-14 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                  <svg viewBox="0 0 40 48" className="h-9 w-8" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.85))" }}>
                    <path d="M10 6 L28 24 L10 42" fill="none" stroke="#5a3a00" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M10 6 L28 24 L10 42" fill="none" stroke="#ffd23e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </OneScreen.Fill>

      {/* painel inferior cinza escuro, igual ao estilo do print:
          Herói/Menu/livro de quest à esquerda, pergaminho da missão
          no centro, ouro/party/atalhos à direita; embaixo o
          joystick onde ficava a armadura ao redor do boneco e, à
          direita, as setinhas circulares alternando entre a bag
          de mão (9 slots, só o que está na mão) e a armadura */}
      <div className="vale-bottom-panel shrink-0 border-t-[3px] border-black bg-gradient-to-b from-[#5c5a55] via-[#4c4a46] to-[#373532] px-2 pt-1.5 pb-safe shadow-[inset_0_2px_0_rgba(255,255,255,0.14)]"
        style={inventoryFrameVars}>
        <div className="vale-bottom-inner mx-auto max-w-3xl pb-1">
          <div className="vale-bottom-row vale-bottom-row-main flex items-stretch gap-2">
            {/* coluna dourada: herói em cima, menu no meio, livro de quest embaixo */}
            <nav aria-label="Herói, menu e missões" className="vale-bottom-nav flex shrink-0 flex-col gap-1">
              {([
                {
                  panel: "personagem" as SidePanel, label: "Herói", short: "Herói", img: menuBotaoHeroiUrl,
                },
                {
                  panel: "menu" as SidePanel, label: "Menu do jogo", short: "Menu", img: menuBotaoMenuUrl,
                },
                {
                  panel: "missoes" as SidePanel, label: `Missões: ${questActiveTotal} ativa, ${questRemaining} faltam, ${questDoneTotal} concluídas`, short: "Missões", img: menuBotaoMissoesUrl,
                },
              ]).map((b) => (
                <button key={b.panel} type="button" onClick={() => openSidePanel(b.panel)}
                  aria-label={b.label} title={b.label} aria-haspopup="dialog"
                  className="relative flex h-[37px] w-[50px] items-center justify-center bg-transparent p-0 active:brightness-140">
                  <img src={b.img} alt="" draggable={false} className="pointer-events-none h-full w-full select-none object-contain [image-rendering:pixelated]" />
                  {b.panel === "missoes" && questActiveTotal > 0 && (
                    <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#5a3a00] bg-[#ffd23e] px-1 text-[11px] font-black text-[#5a3a00] shadow">!</span>
                  )}
                </button>
              ))}
            </nav>

            {/* pergaminho com a missão atual */}
            <div className="vale-quest-scroll flex min-w-0 flex-1 flex-col items-center justify-center rounded-md border-2 border-[#8a7a5a] bg-gradient-to-b from-[#e6d7b4] via-[#d8c9a8] to-[#c9b48c] px-2.5 py-1 text-center shadow-[inset_0_0_18px_rgba(122,90,43,0.35),0_4px_10px_rgba(0,0,0,0.45)]">
              <p className="max-w-full truncate text-[11px] font-black uppercase tracking-wide text-[#7a5a30]">
                {hero.name} · {v.label}
              </p>
              <p className="mt-0.5 line-clamp-3 text-[13px] font-bold leading-snug text-[#2b2118]" title={objective(progress)}>
                {objective(progress)}
              </p>
              {mocaObjective(progress) && (
                <p className="mt-0.5 line-clamp-2 text-[11px] font-black leading-snug text-[#7a4a00]" title={mocaObjective(progress) ?? undefined}>
                  {mocaObjective(progress)}
                </p>
              )}
              {trilhaObjective(progress) && (
                <p className="mt-0.5 line-clamp-2 text-[11px] font-black leading-snug text-[#0f766e]" title={trilhaObjective(progress) ?? undefined}>
                  {trilhaObjective(progress)}
                </p>
              )}
              {paiObjective(progress) && (
                <p className="mt-0.5 line-clamp-2 text-[11px] font-black leading-snug text-[#7a4a00]" title={paiObjective(progress) ?? undefined}>
                  {paiObjective(progress)}
                </p>
              )}
              <p className="mt-1 text-[10px] font-black text-[#7a5a30]">
                Missões {questDoneTotal}/{totalQuests} concluídas{savedAt ? ` · salvo às ${savedAt}` : ""}
              </p>
            </div>

            {/* ouro, party e atalhos que já existem */}
            <div className="vale-bottom-side flex w-[108px] shrink-0 flex-col gap-1 sm:w-[132px]">
              <div className="flex items-center justify-between gap-1 rounded-[3px] border-2 border-[#c98a2d] bg-[#24231f] px-1.5 py-0.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)]"
                aria-label={`Ouro: ${hero.gold}`}>
                <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#8a5a00] bg-gradient-to-b from-[#ffe27a] to-[#c98a2d] text-[9px] font-black text-[#5a3a00]">G</span>
                <span className="truncate text-sm font-black leading-none text-white">{hero.gold}</span>
              </div>
              <div className="rounded-[3px] border-2 border-[#8a8272]/70 bg-[#24231f] px-1.5 py-0.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)]"
                aria-label={companionActive
                  ? `Party: ${COMPANION_NAME}, nível ${hero.level}, vida ${companionHp} de ${companionMaxHp(hero.level)}, ${companionWaiting ? `esperando em ${AREAS[companionWaitingArea].name}` : "seguindo você"}`
                  : "Party: só você por enquanto"}>
                {companionActive ? (
                  <>
                    <p className="flex items-baseline justify-between gap-1 text-[10px] font-black leading-tight text-[#b8fff2]">
                      <span className="truncate">{COMPANION_NAME}</span>
                      <span className="shrink-0 text-white/85">{companionHp}/{companionMaxHp(hero.level)}</span>
                    </p>
                    <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full border border-black/80 bg-[#3a0f0c]">
                      <span className="block h-full bg-gradient-to-r from-[#2ea86a] to-[#7dff8a] transition-all duration-500"
                        style={{ width: `${Math.max(0, (companionHp / companionMaxHp(hero.level)) * 100)}%` }} />
                    </span>
                    <p className="truncate text-[9px] font-bold leading-tight text-white/70">
                      {companionWaiting ? `Esperando em ${AREAS[companionWaitingArea].name}` : "Seguindo você"}
                    </p>
                  </>
                ) : (
                  <p className="text-[10px] font-black leading-tight text-white/75">Party: só você</p>
                )}
              </div>
              <div className="grid grid-cols-[1fr_1fr_1.35fr] gap-1">
                <button type="button" onClick={openChat}
                  aria-label={chatUnread > 0 ? `Abrir chat global, ${chatUnread} mensagem nova do ${COMPANION_NAME}` : "Abrir chat global"}
                  title="Chat global"
                  className="relative flex h-[34px] flex-col items-center justify-center rounded-md border-2 border-[#c98a2d] bg-gradient-to-b from-[#57452e] to-[#2e2416] shadow-[0_4px_10px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,233,184,0.3)] outline outline-1 outline-black/80 active:brightness-140">
                  <svg viewBox="0 0 40 40" className="h-5 w-5" aria-hidden="true">
                    <path d="M7 6 H33 a3 3 0 0 1 3 3 V24 a3 3 0 0 1-3 3 H18 L9 35 V27 H7 a3 3 0 0 1-3-3 V9 a3 3 0 0 1 3-3 Z" fill="#f3dfae" stroke="#5a3a00" strokeWidth="2.4" strokeLinejoin="round" />
                    <circle cx="13" cy="16.5" r="2.2" fill="#7a4a00" />
                    <circle cx="20" cy="16.5" r="2.2" fill="#7a4a00" />
                    <circle cx="27" cy="16.5" r="2.2" fill="#7a4a00" />
                  </svg>
                  <span className="text-[8px] font-black leading-none text-[#ffe9b8]">Chat</span>
                  {chatUnread > 0 && (
                    <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#5a3a00] bg-[#ff4757] px-1 text-[11px] font-black text-white shadow">{chatUnread}</span>
                  )}
                </button>
                <button type="button" onClick={() => toggleMount()}
                  aria-label={hero.mounted ? "Desmontar da Raposa de Fogo" : "Montar na Raposa de Fogo"}
                  aria-pressed={!!hero.mounted}
                  title={hero.mounted ? "Desmontar (R)" : "Montar na Raposa de Fogo (R)"}
                  className={`relative flex h-[34px] flex-col items-center justify-center rounded-md border-2 shadow-[0_4px_10px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,233,184,0.3)] outline outline-1 outline-black/80 active:brightness-140 ${hero.mounted ? "border-[#ffd23e] bg-gradient-to-b from-[#8a3a16] to-[#4a1c0a]" : "border-[#c98a2d] bg-gradient-to-b from-[#57452e] to-[#2e2416]"}`}>
                  <MountIcon size={22} />
                  <span className="text-[8px] font-black leading-none text-[#ffe9b8]">{hero.mounted ? "Descer" : "Montar"}</span>
                </button>
                {/* mochila recortada no lugar dos Pedidos: abre a
                    mochila separada de 16 slots (o que está na bag
                    de mão não aparece lá); Pedidos continua em
                    Menu > Suporte */}
                <button type="button"
                  onClick={() => { playSound(720); setInventoryMode("inventario"); setInventoryOpen(true); }}
                  aria-label={`Abrir mochila: ${backpackCount} de ${BACKPACK_CAPACITY} slots ocupados. Bag de mão separada: ${handCount} de ${HAND_CAPACITY}`}
                  aria-haspopup="dialog"
                  title={`Mochila (${backpackCount}/${BACKPACK_CAPACITY}) · Mão (${handCount}/${HAND_CAPACITY})`}
                  className="relative flex h-[34px] flex-col items-center justify-center rounded-md border-2 border-[#c98a2d] bg-gradient-to-b from-[#57452e] to-[#2e2416] shadow-[0_4px_10px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,233,184,0.3)] outline outline-1 outline-black/80 active:brightness-140">
                  <img src={mochilaUrl} alt="" draggable={false}
                    className="h-[21px] w-auto select-none [image-rendering:pixelated]" />
                  <span className="text-[8px] font-black leading-none text-[#ffe9b8]">Mochila</span>
                </button>
              </div>
            </div>
          </div>

          {/* joystick à esquerda; as duas habilidades (Ataque em
              cima, Defesa embaixo) bem no meio do painel, na
              coluna central da grade; a bag de mão encostada na
              lateral direita, com as setinhas circulares
              alternando entre ela e a armadura (pedido de Cauã em
              2026-12-17). Em pé, o theme.css põe essa mesma ordem
              na faixa de baixo: ouro/party/atalhos à esquerda,
              habilidades no centro e bag na direita */}
          <div className="vale-bottom-row vale-bottom-row-controls mt-1.5 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            <div className="vale-joystick-wrap shrink-0 justify-self-start">
              <p className="vale-joystick-label mb-1 flex h-8 items-center text-[10px] font-black uppercase tracking-wider text-[#e6ddc4]">Joystick</p>
              {/* joystick da folha de Cauã: a arte recortada entra
                  como está e a seta da direção empurrada acende em
                  vermelho (os cinco estados ficam empilhados para
                  trocar sem piscar); o toque é o mesmo de antes */}
              <div
                role="application" aria-label="Joystick para andar: arraste ou toque nas setas"
                className="vale-joystick relative mt-1 h-[102px] w-[102px] shrink-0 touch-none select-none"
                onPointerDown={(e) => joyPointer(e)}
                onPointerMove={(e) => { if (e.buttons > 0) joyPointer(e); }}
                onPointerUp={(e) => joyPointer(e, true)}
                onPointerCancel={(e) => joyPointer(e, true)}
                onLostPointerCapture={(e) => joyPointer(e, true)}
                onPointerLeave={(e) => { if (e.buttons === 0) joyPointer(e, true); }}
              >
                {([
                  { dir: "", url: joystickNeutroUrl },
                  { dir: "up", url: joystickCimaUrl },
                  { dir: "down", url: joystickBaixoUrl },
                  { dir: "left", url: joystickEsquerdaUrl },
                  { dir: "right", url: joystickDireitaUrl },
                ] as const).map((estado) => (
                  <img key={estado.dir || "neutro"} src={estado.url} alt="" draggable={false} aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 h-full w-full select-none object-contain drop-shadow-[0_5px_8px_rgba(0,0,0,0.55)] transition-opacity duration-75 ${joyDir === estado.dir ? "opacity-100" : "opacity-0"}`} />
                ))}
              </div>
            </div>

            {/* Guerreiro: as habilidades equipadas de Ataque (em
                cima) e Defesa (embaixo) utilizáveis nos lugares
                das antigas caixas ATQ/DEF, com a barra verde da
                duração e a vermelha da recarga embaixo do ícone.
                Outras vocações mantêm as caixas de ataque/defesa. */}
            <div className="vale-bottom-stats flex w-[46px] shrink-0 flex-col gap-1.5 justify-self-center pt-9 sm:w-14"
              role={hero.vocation === "guerreiro" ? "group" : undefined}
              aria-label={hero.vocation === "guerreiro"
                ? "Habilidades equipadas do Guerreiro: Ataque em cima, Defesa embaixo"
                : undefined}>
              {hero.vocation === "guerreiro" ? (
                <>
                  {renderWarriorSkillSlot("ataque")}
                  {renderWarriorSkillSlot("defesa")}
                </>
              ) : (
                <>
                  <div className={`${slotClass} h-[53px] flex-col px-0.5`} aria-label={`Ataque total ${attackTotal}`}>
                    <span className="text-[9px] font-black uppercase tracking-wide text-[#ffe9b8]/70">Ataque</span>
                    <span className="text-lg font-black leading-none text-[#ff8a70]">{attackTotal}</span>
                    <span className="text-[9px] font-bold leading-tight text-[#ffe9b8]/80">ATQ</span>
                  </div>
                  <div className={`${slotClass} h-[53px] flex-col px-0.5`} aria-label={`Defesa total ${defenseTotal}, reduz o dano recebido em ${Math.floor(defenseTotal / 2)}`}>
                    <span className="text-[9px] font-black uppercase tracking-wide text-[#ffe9b8]/70">Defesa</span>
                    <span className="text-lg font-black leading-none text-[#7ac2ff]">{defenseTotal}</span>
                    <span className="text-[9px] font-bold leading-tight text-[#ffe9b8]/80">-{Math.floor(defenseTotal / 2)} dano</span>
                  </div>
                </>
              )}
            </div>

            <div className="vale-bottom-bag w-[152px] shrink-0 justify-self-end">
              <div className="vale-bag-header mb-1 flex h-8 items-center justify-between gap-1">
                <p className="flex min-w-0 flex-col justify-center">
                  <span className="truncate text-[10px] font-black uppercase leading-tight tracking-wider text-[#e6ddc4]">
                    {bagPanelMode === "armadura"
                      ? "Armadura"
                      : handCount === 0 ? "Bag de mão vazia" : `Bag de mão · ${handCount}/${HAND_CAPACITY}`}
                  </span>
                  {bagPanelMode === "armadura" && (
                    <span className="truncate text-[8px] font-bold uppercase leading-tight tracking-wide text-white/55">
                      Mão {handCount}/{HAND_CAPACITY} · Mochila {backpackCount}/{BACKPACK_CAPACITY}
                    </span>
                  )}
                </p>
                {/* setinhas circulares da interface antiga: alternam
                    o painel entre bag de mão e armadura */}
                <button type="button"
                  onClick={() => { playSound(640); setBagPanelMode((m) => (m === "inventario" ? "armadura" : "inventario")); }}
                  aria-label={bagPanelMode === "inventario" ? "Alternar para armadura" : "Alternar para bag de mão"}
                  aria-pressed={bagPanelMode === "armadura"}
                  title={bagPanelMode === "inventario" ? "Ver armadura" : "Ver bag de mão"}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px] border-[#171008] bg-gradient-to-b from-[#57452e] via-[#453723] to-[#2e2416] shadow-[0_4px_10px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,233,184,0.35)] outline outline-1 outline-[#c98a2d]/80 active:brightness-140">
                  <svg viewBox="0 0 40 40" aria-hidden="true"
                    className="h-6 w-6 transition-transform duration-300"
                    style={{ transform: bagPanelMode === "armadura" ? "rotate(180deg)" : "rotate(0deg)", filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.7))" }}>
                    <path d="M31 13 A12.5 12.5 0 0 0 9.5 10.5" fill="none" stroke="#ffe9b8" strokeWidth="4" strokeLinecap="round" />
                    <path d="M32.5 5.5 L31.5 14 L23.5 11.5 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M9 27 A12.5 12.5 0 0 0 30.5 29.5" fill="none" stroke="#ffe9b8" strokeWidth="4" strokeLinecap="round" />
                    <path d="M7.5 34.5 L8.5 26 L16.5 28.5 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              {bagPanelMode === "armadura" ? (
                /* visão de armadura: o personagem no meio e os
                   7 equipamentos ao redor dele — elmo e colar em
                   cima, armadura e escudo dos lados, arma, botas
                   e anel embaixo, só equipamento real equipado.
                   Contagens mão/mochila ficam discretas no
                   título do painel, sem ocupar slot */
                <div className="vale-armor-grid mx-auto grid w-full max-w-[152px] grid-cols-3 gap-1"
                  aria-label={`Armadura de ${hero.name}: personagem no meio, com elmo, colar, armadura, escudo, arma, botas e anel ao redor`}>
                  {renderEquipCell("elmo")}
                  <div className={`${slotClass} relative row-span-2 h-full w-full overflow-visible border-[#8a8272] bg-gradient-to-b from-[#5d6878] to-[#3d4452]`}
                    role="img" aria-label={`${hero.name}, ${v.label} nível ${hero.level}, vestindo os equipamentos ao redor`}>
                    {/* largura e altura fixas iguais às do canvas,
                        igual à seleção: sem isso a caixa absoluta
                        sem largura era espremida pela caixinha
                        estreita e o personagem ficava fininho na
                        vertical. O canvas transborda transparente
                        dos lados, o personagem fica grande, na
                        proporção original, centralizado no meio */}
                    <span className="pointer-events-none absolute bottom-0 left-1/2 block h-[196px] w-[196px] -translate-x-1/2" aria-hidden="true">
                      <HeroSprite app={hero} size={196} equipped={hero.equipped} />
                    </span>
                  </div>
                  {renderEquipCell("colar")}
                  {renderEquipCell("armadura")}
                  {renderEquipCell("escudo")}
                  {renderEquipCell("arma")}
                  {renderEquipCell("botas")}
                  {renderEquipCell("anel")}
                </div>
              ) : (
              /* bag de mão 3x3 de slots bem quadrados e iguais
                 (1:1, referência MMORPG de Cauã): grade de até
                 152px centralizada, espaçamento uniforme, moldura
                 metálica escura medieval com fundo interno escuro
                 texturizado (.hand-bag-slot no theme.css, só aqui —
                 mochila e armadura não mudam), item centralizado
                 sem deformar, 9 slots só com o que está na mão
                 (a mochila é separada e não aparece aqui) */
              <div className="vale-bag-grid mx-auto grid w-full max-w-[152px] grid-cols-3 gap-1"
                aria-label={handCount === 0
                  ? `Grade da bag de mão: 9 slots vazios. A mochila é separada e tem ${backpackCount} de ${BACKPACK_CAPACITY} slots ocupados`
                  : `Grade da bag de mão: ${handCount} de ${HAND_CAPACITY} slots ocupados. A mochila é separada e tem ${backpackCount} de ${BACKPACK_CAPACITY}`}>
                {handEntries.map((entry) => (
                  <button key={entry.key} type="button" className={`${slotClass} inventory-slot hand-bag-slot aspect-square w-full`}
                    style={entry.rarity ? { "--hand-rarity": RARITY_BY_ID[entry.rarity].color } as CSSProperties : undefined}
                    aria-label={entry.aria}
                    onClick={entry.onClick}>
                    <ItemIcon kind={entry.icon} size={32} />
                    {entry.tag && entry.rarity && (
                      <span className="absolute left-0.5 top-0.5 rounded px-0.5 text-[7px] font-black leading-tight text-[#241a10]"
                        style={{ backgroundColor: RARITY_BY_ID[entry.rarity].color }}>{entry.tag}</span>
                    )}
                    {entry.count !== null && (
                      <span className={`absolute bottom-0.5 right-1 rounded bg-black/75 px-1 text-[11px] font-black leading-tight ${entry.countClass}`}>{entry.count}</span>
                    )}
                  </button>
                ))}
                {Array.from({ length: Math.max(0, HAND_CAPACITY - handEntries.length) }).map((_, i) => (
                  <span key={`vazio-${i}`} aria-hidden="true" className={`${slotClass} inventory-slot hand-bag-slot aspect-square w-full`} />
                ))}
              </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------- menu do herói em tela cheia (Status, Atributos, Habilidades, Montaria, Conquistas) ---------- */}
      {sidePanel === "personagem" && (
        <div className="absolute inset-0 z-30 bg-black/60 p-2 pb-safe pt-safe sm:p-4">
          <div role="dialog" aria-modal="true" aria-label={`Menu do herói ${hero.name}`}
            className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[3px] border-[#17130d] bg-[#575343] shadow-2xl outline outline-1 outline-[#c98a2d]/70">
            {/* barra superior: seta dupla de voltar, nome do herói, X para o jogo
                (a árvore do Guerreiro tem cabeçalho próprio, sem esta barra) */}
            {!warriorTreeScreen && (
            <div className="relative flex shrink-0 items-center gap-1 border-b-[3px] border-black/70 bg-gradient-to-b from-[#4b4b4b] via-[#333333] to-[#202020] px-1.5 py-1 shadow-[inset_0_2px_0_rgba(255,255,255,0.18)]">
              <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-lg border border-[#8a8272]/50" />
              <button type="button"
                onClick={() => { playSound(520); if (heroPage === "lista") setSidePanel(null); else setHeroPage("lista"); }}
                aria-label={heroPage === "lista" ? "Voltar ao jogo" : "Voltar à lista do menu do herói"}
                title={heroPage === "lista" ? "Voltar ao jogo" : "Voltar"}
                className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                <svg viewBox="0 0 48 40" className="h-10 w-12" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.8))" }}>
                  <path d="M24 4 L8 20 L24 36 L24 27 L15 20 L24 13 Z" fill="#e8b93e" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M42 4 L26 20 L42 36 L42 27 L33 20 L42 13 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </button>
              {heroPage === "atributos" ? (
                <p className="min-w-0 flex-1 select-none truncate py-3 text-center text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]">
                  Atributos
                </p>
              ) : (
                <button type="button" onClick={tapHeroNameForCreatorCode} aria-label={hero.name}
                  className="min-w-0 flex-1 cursor-default select-none truncate border-0 bg-transparent py-3 text-center text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.8)] [touch-action:manipulation]">
                  {hero.name}
                </button>
              )}
              <button type="button"
                onClick={() => { playSound(520); setSidePanel(null); }}
                aria-label="Fechar menu do herói e voltar ao jogo"
                title="Voltar ao jogo"
                className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                <svg viewBox="0 0 40 40" className="h-11 w-11" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.8))" }}>
                  <path d="M8 8 L32 32 M32 8 L8 32" stroke="#5a3a00" strokeWidth="10" strokeLinecap="round" />
                  <path d="M8 8 L32 32 M32 8 L8 32" stroke="#ffd23e" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M11 11 L20 20 M29 11 L20 20" stroke="#fff3b0" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            )}

            <div className={warriorTreeScreen ? "min-h-0 flex-1 overflow-hidden" : "min-h-0 flex-1 overflow-y-auto"}>
              {heroPage === "lista" && (
                <>
                  <div className="flex items-center gap-3 border-b border-black/40 bg-[#4a463c] px-4 py-2">
                    <span className="shrink-0 overflow-hidden rounded-xl border-2 border-[#8a8272] bg-gradient-to-b from-[#8d929c] to-[#5d6878] px-1">
                      <HeroPreviewBox width={84} height={96} size={240}><HeroSprite app={hero} size={240} equipped={hero.equipped} /></HeroPreviewBox>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-black leading-tight text-white">{hero.name} <span className="text-sm font-bold text-[#e6ddc4]">· {v.label} · Nv. {hero.level}</span></p>
                      <div className="mt-1.5 space-y-1 text-[11px] font-black text-white">
                        <div className="flex items-center gap-2">
                          <span className="w-7 shrink-0 text-red-200">HP</span>
                          <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full border border-black/60 bg-[#5a1610]"><span className="block h-full bg-gradient-to-r from-[#e8452c] to-[#ff8a70]" style={{ width: `${Math.max(0, (hero.hp / effMaxHp) * 100)}%` }} /></span>
                          <span className="shrink-0">{hero.hp}/{effMaxHp}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-7 shrink-0 text-blue-200">MP</span>
                          <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full border border-black/60 bg-[#0c1e3a]"><span className="block h-full bg-gradient-to-r from-[#2e7ad8] to-[#7ac2ff]" style={{ width: `${Math.max(0, (hero.mp / hero.maxMp) * 100)}%` }} /></span>
                          <span className="shrink-0">{hero.mp}/{hero.maxMp}</span>
                        </div>
                      </div>
                    </div>
                    <div className="hidden shrink-0 text-right text-xs font-black leading-relaxed text-[#e6ddc4] min-[420px]:block">
                      <p>ATQ <span className="text-base text-[#ffd23e]">{attackTotal}</span></p>
                      <p>DEF <span className="text-base text-[#7ac2ff]">{defenseTotal}</span></p>
                      <p>Ouro <span className="text-base text-[#ffd23e]">{hero.gold}</span></p>
                    </div>
                  </div>
                  <nav aria-label="Opções do menu do herói">
                    {([
                      {
                        page: "status" as HeroPage, label: "Status",
                        sub: `${v.label} · Nv. ${hero.level} · HP ${hero.hp}/${effMaxHp}`,
                        icon: (
                          <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
                            <path d="M14 5 H34 a4 4 0 0 1 4 4 V39 a4 4 0 0 1-4 4 H14 a4 4 0 0 1-4-4 V9 a4 4 0 0 1 4-4 Z" fill="#f3dfae" stroke="#5a3a00" strokeWidth="2.6" />
                            <path d="M17 15 H31 M17 22 H31 M17 29 H25" stroke="#7a4a00" strokeWidth="3.2" strokeLinecap="round" />
                            <path d="M31 31 l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="1.8" strokeLinejoin="round" transform="translate(-3 -5) scale(0.92)" />
                          </svg>
                        ),
                      },
                      {
                        page: "atributos" as HeroPage, label: "Atributos",
                        sub: attrPointsRemaining > 0
                          ? `${attrPointsRemaining} ponto(s) para distribuir!`
                          : `HP ${attrs.hp} · Mana ${attrs.mana} · Ataque ${attrs.atk} · Defesa ${attrs.def}`,
                        icon: (
                          <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
                            <path d="M8 42 H42" stroke="#5a3a00" strokeWidth="3" strokeLinecap="round" />
                            <rect x="10" y="27" width="7" height="14" rx="1.5" fill="#7ac2ff" stroke="#5a3a00" strokeWidth="2.2" />
                            <rect x="20.5" y="19" width="7" height="22" rx="1.5" fill="#7dff8a" stroke="#5a3a00" strokeWidth="2.2" />
                            <rect x="31" y="11" width="7" height="30" rx="1.5" fill="#ffd23e" stroke="#5a3a00" strokeWidth="2.2" />
                            <path d="M38 4 v10 M33 9 h10" stroke="#fff3b0" strokeWidth="4" strokeLinecap="round" />
                          </svg>
                        ),
                      },
                      {
                        page: "habilidades" as HeroPage, label: "Habilidades",
                        sub: hero.vocation === "guerreiro" && warriorPtsLeft > 0
                          ? `${warriorPtsLeft} ponto(s) de habilidade para gastar!`
                          : `${v.skill} · ${v.skillCost} MP`,
                        icon: (
                          <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
                            <path d="M34 5 L43 14 L22 35 L13 26 Z" fill="#e8eef7" stroke="#5a3a00" strokeWidth="2.4" strokeLinejoin="round" />
                            <path d="M13 26 L8 36 L12 40 L22 35" fill="#c98a2d" stroke="#5a3a00" strokeWidth="2.4" strokeLinejoin="round" />
                            <path d="M8 42 l-2.5 2.5 M13 37 l-5 5" stroke="#5a3a00" strokeWidth="3.4" strokeLinecap="round" />
                            <path d="M14 6 l1.8 4.2 L20 12 l-4.2 1.8 L14 18 l-1.8-4.2 L8 12 l4.2-1.8 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="1.8" strokeLinejoin="round" />
                            <path d="M40 27 l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3 Z" fill="#c77dff" stroke="#5a3a00" strokeWidth="1.6" strokeLinejoin="round" />
                          </svg>
                        ),
                      },
                      {
                        page: "montaria" as HeroPage, label: "Montaria",
                        sub: hero.mounted ? "Raposa de Fogo · você está montado" : "Raposa de Fogo · a pé",
                        icon: <MountIcon size={46} />,
                      },
                      {
                        page: "conquistas" as HeroPage, label: "Conquistas",
                        sub: `${achievementsDone} de ${heroAchievements.length} conquistadas`,
                        icon: (
                          <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
                            <path d="M14 6 H34 V18 a10 10 0 0 1-20 0 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="2.6" strokeLinejoin="round" />
                            <path d="M14 10 H7 a7 7 0 0 0 8 7 M34 10 h7 a7 7 0 0 1-8 7" fill="none" stroke="#e8b93e" strokeWidth="4" strokeLinecap="round" />
                            <path d="M24 28 v6 M15 42 h18 M18 34 h12 l2 8 H16 Z" fill="#c98a2d" stroke="#5a3a00" strokeWidth="2.4" strokeLinejoin="round" />
                            <path d="M24 10 l2 4 4.4.6-3.2 3.1.8 4.4-4-2.1-4 2.1.8-4.4-3.2-3.1 4.4-.6 Z" fill="#fff3b0" stroke="#5a3a00" strokeWidth="1.6" strokeLinejoin="round" />
                          </svg>
                        ),
                      },
                    ]).map((item, i) => (
                      <button key={item.page} type="button"
                        onClick={() => {
                          playSound(700);
                          /* Habilidades sempre abre na lista; o
                             Treino é pelo botão do rodapé dela */
                          if (item.page === "habilidades") setWarriorViewTab("arvore");
                          setHeroPage(item.page);
                        }}
                        aria-label={`${item.label}: ${item.sub}`}
                        className={`flex min-h-[98px] w-full items-center gap-4 border-b border-[#97907c]/70 px-4 py-3 text-left active:brightness-125 ${i % 2 === 0 ? "bg-[#5d594c]" : "bg-[#555145]"}`}>
                        <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[#3a2c10] bg-gradient-to-b from-[#6e5a3a] to-[#45351f] shadow-[inset_0_2px_4px_rgba(255,233,184,0.4),0_4px_10px_rgba(0,0,0,0.45)]">
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">{item.label}</span>
                          <span className="mt-0.5 block truncate text-sm font-semibold text-[#e6ddc4]">{item.sub}</span>
                        </span>
                        <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" aria-hidden="true">
                          <path d="M8 4 L17 12 L8 20" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    ))}
                  </nav>
                  <p className="px-6 py-5 text-center text-sm font-semibold text-[#cfc7ae]">
                    Toque em uma opção para ver os detalhes do seu herói. A seta volta e o X dourado retorna direto ao jogo.
                  </p>
                </>
              )}

              {heroPage === "status" && (
                <div className="px-4 py-4">
                  <h2 className="text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Status</h2>
                  <div className="mt-3 flex gap-3 rounded-2xl border-2 border-[#97907c]/70 bg-[#4a463c] p-3">
                    <div className="flex shrink-0 flex-col items-center rounded-xl border-2 border-[#8a8272] bg-gradient-to-b from-[#8d929c] to-[#5d6878] px-2 pb-2 pt-1">
                      <HeroPreviewBox width={128} height={150} size={360}><div className="hero-bob"><HeroSprite app={hero} size={360} equipped={hero.equipped} goldenAnim={goldenTransformAt ? "transformacao" : undefined} goldenAnimAt={goldenTransformAt || undefined} coelhoAnim={coelhoTransformAt ? "asas" : undefined} coelhoAnimAt={coelhoTransformAt || undefined} prateadoAnim={prateadoTransformAt ? "habilidade" : undefined} prateadoAnimAt={prateadoTransformAt || undefined} criadorAnim={criadorTransformAt ? "habilidade" : undefined} criadorAnimAt={criadorTransformAt || undefined} sombrioAnim={sombrioTransformAt ? "habilidade" : undefined} sombrioAnimAt={sombrioTransformAt || undefined} principalAnim={principalTransformAt ? "ataque" : undefined} principalAnimAt={principalTransformAt || undefined} cycleDirections={usesPrincipalAnim(hero.style) || hero.style === "base" || hero.style === "coelho" || hero.style === "prateado" || hero.style === "criador" || hero.style === "sombrio"} /></div></HeroPreviewBox>
                      <p className="rounded-full bg-black/55 px-3 py-0.5 text-xs font-black text-[#ffe9b8]">Nv. {hero.level}</p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5 text-sm font-bold text-white">
                      <div className="flex items-center gap-2">
                        {hero.style === "coelho" && (
                          <span className="shrink-0 overflow-hidden rounded-lg border-2 border-[#171008] bg-[#241a10]">
                            <CoelhoPortrait size={40} />
                          </span>
                        )}
                        <p className="min-w-0 truncate text-lg font-black leading-tight">{hero.name}</p>
                      </div>
                      <p className="text-[#e6ddc4]">{v.label} · {v.desc}</p>
                      <div>
                        <div className="flex justify-between text-xs"><span>HP</span><span>{hero.hp}/{effMaxHp}</span></div>
                        <div className="h-3 overflow-hidden rounded-full border border-black/60 bg-[#5a1610]"><div className="h-full bg-gradient-to-r from-[#e8452c] to-[#ff8a70]" style={{ width: `${Math.max(0, (hero.hp / effMaxHp) * 100)}%` }} /></div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs"><span>MP</span><span>{hero.mp}/{hero.maxMp}</span></div>
                        <div className="h-3 overflow-hidden rounded-full border border-black/60 bg-[#0c1e3a]"><div className="h-full bg-gradient-to-r from-[#2e7ad8] to-[#7ac2ff]" style={{ width: `${Math.max(0, (hero.mp / hero.maxMp) * 100)}%` }} /></div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs"><span>Experiência</span><span>{hero.xp}/{xpNext(hero.level)}</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full border border-black/60 bg-[#3d3428]"><div className="h-full bg-gradient-to-r from-[#c98a2d] to-[#ffd23e]" style={{ width: `${Math.min(100, (hero.xp / xpNext(hero.level)) * 100)}%` }} /></div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Ataque", value: String(attackTotal), sub: `atrib. +${attrs.atk * ATTRIBUTE_BONUS.atk}` },
                      { label: "Defesa", value: String(defenseTotal), sub: `-${Math.floor(defenseTotal / 2)} dano` },
                      { label: "Ouro", value: String(hero.gold), sub: "gold" },
                      { label: "Vitórias", value: String(progress.kills), sub: "monstros" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-2xl border-2 border-[#97907c]/70 bg-[#4a463c] px-1 py-2">
                        <p className="text-[10px] font-black uppercase tracking-wide text-[#cfc7ae]">{s.label}</p>
                        <p className="text-xl font-black leading-tight text-[#ffd23e]">{s.value}</p>
                        <p className="text-[10px] font-bold text-[#cfc7ae]">{s.sub}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#ffd23e]">Casamento</p>
                  <div className="mt-1.5 rounded-2xl border-2 border-[#a4133c]/70 bg-[#4a463c] p-3">
                    {hero.spouse ? (
                      <>
                        <p className="text-base font-black leading-tight text-white">
                          Cônjuge: {hero.spouse.name}
                          <span className="ml-2 text-xs font-bold text-[#ffb3c8]">
                            jogador online
                            {hero.spouse.since > 0
                              ? ` · desde ${new Date(hero.spouse.since).toLocaleDateString("pt-BR")}`
                              : ""}
                          </span>
                        </p>
                        <p className="mt-1 text-sm font-semibold leading-snug text-[#e6ddc4]">
                          Inventário compartilhado: {hero.gold} de ouro · bag de mão {handCount}/{HAND_CAPACITY} · mochila {backpackCount}/{BACKPACK_CAPACITY}. O que um ganha, compra, vende ou usa vale para os dois. Equipamento vestido continua de cada um.
                        </p>
                        <button type="button" disabled={marriageBusy}
                          onClick={() => setDivorceConfirm(true)}
                          aria-label={`Divorciar de ${hero.spouse.name}: só o gold compartilhado será dividido meio a meio`}
                          className="mt-2.5 min-h-11 rounded-xl border-[3px] border-[#a4133c] bg-[#ffe5ec] px-4 text-sm font-black text-[#a4133c] active:scale-95 disabled:opacity-50">
                          Divorciar de {hero.spouse.name}
                        </button>
                      </>
                    ) : (
                      <p className="text-sm font-semibold leading-snug text-[#e6ddc4]">
                        Solteiro. Para casar: pede um <b className="text-white">jogador online</b> tocando nele no mapa ou no Chat Global — NPC não tem opção de casar. Casando, só o gold dos dois vira um saldo único sincronizado, somando ao casar; o inventário continua separado, de cada um.
                      </p>
                    )}
                  </div>
                  <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#ffd23e]">Traje</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {([
                      /* Jogador Principal novo é o
                         personagem principal/padrão (nasce
                         com ele); só o Cabeça de Abóbora e
                         o Musculoso ficam disponíveis aqui
                         como trajes opcionais — os outros
                         trajes foram retirados da lista. O
                         Traje do Criador só entra para quem
                         já desbloqueou com o código; para
                         os outros ele nem existe aqui. */
                      { look: PRINCIPAL_LPC_LOOK, name: "Personagem Principal", sub: "Jogador principal: cabelo branco, roupa preta e espada na mão, parado e andando nas 4 direções, corte de espada na luta" },
                      { look: ABOBORA_LOOK, name: "Cabeça de Abóbora", sub: "Traje opcional: cabeça de abóbora e cardigã azul, parado e caminhando nas 4 direções" },
                      { look: MUSCULOSO_LOOK, name: "Musculoso", sub: "Traje opcional: careca musculoso de barba cinza, parado e caminhando nas 4 direções, machado na mão ao andar" },
                      { look: CACHECOL_LOOK, name: "Guerreiro do Cachecol Vermelho", sub: "Traje opcional: cabelo castanho, cachecol vermelho e espada na mão, parado e caminhando nas 4 direções, corte de espada na luta" },
                      ...(hero.criadorUnlocked
                        ? [{ look: CRIADOR_LOOK, name: "Traje do Criador", sub: "Exclusivo do criador: manto de chamas e vórtice azul" }]
                        : []),
                    ]).map((opt) => {
                      const active = hero.style === opt.look.style;
                      return (
                        <button key={opt.look.style} type="button" aria-pressed={active}
                          aria-label={`Vestir ${opt.name}`}
                          onClick={() => {
                            if (active) return;
                            playSound(760);
                            if (opt.look.style === "criador") setCriadorTransformAt(Date.now());
                            if (usesPrincipalAnim(opt.look.style)) setPrincipalTransformAt(Date.now());
                            setHero((cur) => (cur ? { ...cur, ...opt.look, gender: cur.gender, outfitChosen: true, goldenChosen: true, rabbitChosen: true, prateadoChosen: true, criadorChosen: true, principalChosen: true, cavaleiroChosen: true, principalLpcChosen: true } : cur));
                            showToast(`${opt.name} equipado!`);
                          }}
                          className={`flex flex-col items-center rounded-2xl border-[3px] px-1.5 pb-2.5 pt-1 text-center active:brightness-125 ${active ? "border-[#ffd23e] bg-[#5d4a22]" : "border-[#97907c]/70 bg-[#4a463c]"}`}>
                          <HeroPreviewBox width={140} height={92} size={240}><HeroSprite app={{ ...hero, ...opt.look, gender: hero.gender }} size={240} equipped={hero.equipped} cycleDirections /></HeroPreviewBox>
                          <span className="text-[13px] font-black leading-tight text-white">{opt.name}</span>
                          <span className="mt-0.5 text-[11px] font-semibold leading-snug text-[#e6ddc4]">{opt.sub}</span>
                          <span className={`mt-1.5 rounded-full px-3 py-0.5 text-[11px] font-black ${active ? "bg-[#ffd23e] text-[#5a3a00]" : "bg-black/45 text-[#ffe9b8]"}`}>
                            {active ? "Vestindo" : "Vestir"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#ffd23e]">Equipamentos vestidos</p>
                  <div className="mt-1.5 overflow-hidden rounded-2xl border-2 border-[#97907c]/70">
                    {(["arma", ...armorSlots] as EquipSlot[]).map((slot, i) => {
                      const def = equipById(hero.equipped?.[slot]);
                      return (
                        <div key={slot} className={`flex items-center gap-3 px-3 py-2 ${i % 2 === 0 ? "bg-[#4a463c]" : "bg-[#454136]"} ${i > 0 ? "border-t border-[#97907c]/50" : ""}`}>
                          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#171008] bg-gradient-to-b from-[#5a4f3d] to-[#3d3428]"
                            style={def ? { borderColor: rarityOf(def).color } : undefined}>
                            {def ? <ItemIcon kind={def.icon} size={32} /> : <span className="text-[9px] font-black uppercase text-[#ffe9b8]/60">Vazio</span>}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wide text-[#ffd23e]">{SLOT_LABEL[slot]}</span>
                              {def && <RarityBadge rarity={def.rarity} />}
                            </span>
                            <span className="block font-black leading-tight"
                              style={{ color: def ? rarityOf(def).color : "#ffffff" }}>{def ? def.name : "Nada equipado"}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-center text-sm font-semibold text-[#e6ddc4]">Poções de vida: {hero.potions > 0 ? `${hero.potions} na ${stackBagOf(hero, "pocao") === "mao" ? "bag de mão" : "mochila"}` : "nenhuma"} · Poções de mana: {(hero.manaPotions ?? 0) > 0 ? `${hero.manaPotions} na ${stackBagOf(hero, "pocao-mana") === "mao" ? "bag de mão" : "mochila"}` : "nenhuma"} · Bag de mão {handCount}/{HAND_CAPACITY} · Mochila {backpackCount}/{BACKPACK_CAPACITY}</p>
                </div>
              )}

              {heroPage === "atributos" && (
                /* tela igual ao print de Cauã: faixa marrom
                   Atributo/Nível, linhas HP/Mana/Ataque/Defesa com
                   o nível à direita, faixa marrom com os pontos
                   que restam e o botão Resetar (sem trocar/comprar
                   pontos por enquanto) */
                <div className="flex min-h-full flex-col">
                  <div className="flex items-center justify-between gap-3 border-b-[3px] border-black/60 bg-gradient-to-b from-[#c8a468] via-[#a67c44] to-[#7a5527] px-4 py-3 shadow-[inset_0_2px_0_rgba(255,233,184,0.45)]">
                    <p className="text-xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Atributo</p>
                    <p className="text-xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Nível</p>
                  </div>
                  <div>
                    {attributeRows.map((row, i) => (
                      <button key={row.key} type="button"
                        onClick={() => spendAttributePoint(row.key)}
                        aria-label={attrPointsRemaining > 0
                          ? `Distribuir 1 ponto em ${row.label}, nível atual ${row.level}. ${row.sub}`
                          : `${row.label}, nível ${row.level}. ${row.sub}. Sem pontos para distribuir`}
                        className={`flex min-h-[72px] w-full items-center gap-3 px-4 py-2.5 text-left active:brightness-125 ${i % 2 === 0 ? "bg-[#625d4e]" : "bg-[#5a5546]"} ${i > 0 ? "border-t-2 border-[#97907c]/60" : ""}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">{row.label}</span>
                          <span className="mt-0.5 block text-[13px] font-semibold leading-snug text-[#e6ddc4]">{row.sub}</span>
                        </span>
                        <span className={`shrink-0 text-2xl font-black leading-none ${attrPointsRemaining > 0 ? "text-[#ffd23e]" : "text-white"}`}>
                          {row.level}
                        </span>
                        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
                          <path d="M8 4 L17 12 L8 20" fill="none" stroke={attrPointsRemaining > 0 ? "#ffd23e" : "#a89f88"} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    ))}
                  </div>
                  <div className="flex min-h-[76px] flex-1 items-center justify-center bg-black/25 px-6 py-4">
                    <p role="status" className="text-center text-sm font-bold leading-snug text-[#e6ddc4]">
                      {attributeNotice || (attrPointsRemaining > 0
                        ? "Toque num atributo para gastar 1 ponto nele, do seu jeito."
                        : "Todo jogador começa com 0 de atributo. Suba de nível para ganhar +3 pontos e distribuir como quiser.")}
                    </p>
                  </div>
                  <div className="border-y-[3px] border-black/60 bg-gradient-to-b from-[#c8a468] via-[#a67c44] to-[#7a5527] px-4 py-3 text-center shadow-[inset_0_2px_0_rgba(255,233,184,0.45)]">
                    <p className="text-xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">
                      {attrPointsRemaining} ponto(s) restam
                    </p>
                  </div>
                  {confirmAttributeReset ? (
                    <div className="bg-[#4a463c] px-4 py-3">
                      <p className="text-center text-base font-black leading-snug text-white">
                        Resetar todos os atributos?
                      </p>
                      <p className="mt-1 text-center text-sm font-semibold leading-snug text-[#e6ddc4]">
                        Os {attrPointsSpent} ponto(s) distribuídos voltam para você distribuir de novo, de graça.
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setConfirmAttributeReset(false)}
                          aria-label="Cancelar o resetar atributos"
                          className="rounded-xl border-2 border-[#97907c] bg-[#5a5546] px-4 py-3 text-base font-black text-white active:brightness-125">
                          Cancelar
                        </button>
                        <button type="button" onClick={resetAttributes}
                          aria-label="Confirmar resetar atributos e devolver os pontos"
                          className="rounded-xl border-b-4 border-[#7a1410] bg-[#c93a26] px-4 py-3 text-base font-black text-white active:translate-y-0.5 active:border-b-2">
                          Resetar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button type="button"
                      onClick={() => {
                        if (attrPointsSpent <= 0) {
                          playSound(220, 0.12);
                          setAttributeNotice("Nenhum ponto distribuído ainda.");
                          return;
                        }
                        playSound(520);
                        setAttributeNotice("");
                        setConfirmAttributeReset(true);
                      }}
                      aria-label="Resetar atributos e devolver os pontos distribuídos"
                      className="relative flex min-h-[68px] w-full items-center justify-center bg-[#625d4e] px-4 py-3 active:brightness-125">
                      <span className="text-[22px] font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Resetar</span>
                      <svg viewBox="0 0 24 24" className="absolute right-4 h-6 w-6" aria-hidden="true">
                        <path d="M8 4 L17 12 L8 20" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              {heroPage === "habilidades" && (
                <div className={warriorTreeScreen ? "h-full p-1.5 sm:p-2" : "px-4 py-4"}>
                  {!warriorTreeScreen && (
                    <>
                      <h2 className="text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Habilidades</h2>
                      <p className="mt-1 text-sm font-semibold text-[#e6ddc4]">O que {hero.name} já sabe fazer em batalha, como {v.label} nível {hero.level}.</p>
                      {hero.vocation === "guerreiro" && warriorViewTab === "treino" && (
                        <button type="button" onClick={() => { playSound(640); setWarriorViewTab("arvore"); }}
                          aria-label="Voltar à Árvore de Habilidades do Guerreiro"
                          className="mt-3 min-h-11 rounded-xl border-[3px] border-[#171008] bg-gradient-to-b from-[#4a3418] to-[#241708] px-4 text-sm font-black text-[#ffd95e] shadow-[inset_0_0_0_2px_#c98a2d] active:scale-95">
                          ‹ Árvore de Habilidades
                        </button>
                      )}
                    </>
                  )}
                  {hero.vocation === "guerreiro" && warriorViewTab === "arvore" && (() => {
                    const selDef = warriorSkillDef(selectedWarriorSkill);
                    const selLvl = warriorLevels[selectedWarriorSkill] ?? 0;
                    const selBranch = WARRIOR_BRANCHES.find((b) => b.id === selDef.branch) ?? WARRIOR_BRANCHES[0]!;
                    const buyCheck = canBuyWarriorSkill(warriorLevels, selectedWarriorSkill, hero.level);
                    return (
                      <div className="warrior-tree warrior-tree-screen"
                        style={{ "--warrior-backdrop": `url("${new URL(backdropHabilidadesUrl, document.baseURI).href}")` } as CSSProperties}>
                        {/* tela de habilidades enxuta (2026-12-17,
                            pedido de Cauã): só placa de título com
                            voltar/fechar, a lista e o rodapé — sem
                            retrato, nível/pontos ou bônus no topo
                            (pontos e o botão Treino ficam no rodapé) */}
                        <div className="warrior-title-row">
                          <button type="button" className="warrior-nav-btn"
                            onClick={() => { playSound(520); setWarriorDetailOpen(false); setWarriorDetailInfoOpen(false); setHeroPage("lista"); }}
                            aria-label="Voltar à lista do menu do herói" title="Voltar">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3 L6 12 L15 21" fill="none" stroke="#ffd23e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </button>
                          <div className="warrior-title-plaque">
                            <h3>Habilidades</h3>
                          </div>
                          <button type="button" className="warrior-nav-btn warrior-close-btn"
                            onClick={() => { playSound(520); setSidePanel(null); }}
                            aria-label="Fechar a árvore e voltar ao jogo" title="Voltar ao jogo">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" /></svg>
                          </button>
                        </div>
                        {/* lista vertical rolável (2026-12-17, pedido de
                            Cauã): três seções empilhadas, 4 linhas em cada,
                            ícone + nome + 5 estrelas + nível. Só organização
                            visual — sistema, efeitos, pré-requisitos, pontos,
                            save e reset são os mesmos de antes. */}
                        <div className="warrior-list" aria-label="Habilidades em lista">
                          {WARRIOR_BRANCHES.map((branch) => {
                            const branchSkills = WARRIOR_SKILLS.filter((sk) => sk.branch === branch.id);
                            const branchPts = branchSkills.reduce((sum, sk) => sum + (warriorLevels[sk.id] ?? 0), 0);
                            return (
                            <section key={branch.id} className={`warrior-section warrior-section-${branch.id}`}
                              aria-label={`Seção ${branch.label}`}>
                              <p className="warrior-section-title"
                                style={{ background: `linear-gradient(180deg, ${branch.color}, ${branch.dark} 82%)` }}>
                                {branch.id === "ataque" ? (
                                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3 L17 16 L15.4 17.6 L3 6 Z" fill="#e8eef7" /><path d="M20 3 L7 16 L8.6 17.6 L21 6 Z" fill="#c7d2e0" /><rect x="3" y="16" width="5" height="3" transform="rotate(-45 5.5 17.5)" fill="#ffd23e" /><rect x="16" y="16" width="5" height="3" transform="rotate(45 18.5 17.5)" fill="#ffd23e" /></svg>
                                ) : branch.id === "defesa" ? (
                                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 5 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V5 Z" fill="#7ac2ff" stroke="#0d2c66" strokeWidth="1.6" /><path d="M12 5 L17 7 V12 C17 15 15 17 12 18.6 C9 17 7 15 7 12 V7 Z" fill="#3d8bff" /></svg>
                                ) : (
                                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="18" fill="#4dff5e" stroke="#073a17" strokeWidth="1.6" /><rect x="3" y="9" width="18" height="6" fill="#4dff5e" stroke="#073a17" strokeWidth="1.6" /></svg>
                                )}
                                <span>{branch.label}</span>
                                <span className="warrior-section-pts">{branchPts} ponto{branchPts === 1 ? "" : "s"}</span>
                              </p>
                              {branchSkills.map((sk) => {
                                const lvl = warriorLevels[sk.id] ?? 0;
                                const locked = !!sk.prereq && (warriorLevels[sk.prereq.id] ?? 0) < sk.prereq.level;
                                const selected = selectedWarriorSkill === sk.id;
                                const canEvolve = !locked && lvl < 5 && warriorPtsLeft > 0;
                                return (
                                  <button key={sk.id} type="button"
                                    onClick={() => { playSound(640); setSelectedWarriorSkill(sk.id); setWarriorNotice(""); setWarriorDetailInfoOpen(false); setWarriorDetailOpen(true); }}
                                    aria-label={`${sk.name}, seção ${branch.label}, nível ${lvl} de 5, ${lvl} de 5 estrelas${locked && sk.prereq ? `, bloqueada: precisa de ${warriorSkillDef(sk.prereq.id).name} nível ${sk.prereq.level}` : lvl >= 5 ? ", nível máximo" : ", disponível"}. Toque para abrir a tela da habilidade`}
                                    aria-pressed={selected}
                                    className={`warrior-row warrior-row-${branch.id} ${locked ? "warrior-row-locked" : ""} ${selected ? "warrior-row-selected" : ""}`}>
                                    <span aria-hidden="true" className={`warrior-row-icon warrior-frame ${canEvolve ? "warrior-row-icon-ready" : ""}`}>
                                      <img className="warrior-frame-img" src={molduraHabilidadeUrl} alt="" />
                                      <img className="warrior-frame-skill" src={WARRIOR_SKILL_ICON_URLS[sk.id]} alt="" />
                                      {locked && (
                                        <span className="warrior-lock">
                                          <svg viewBox="0 0 24 24" className="h-4 w-4"><path d="M7 11 V8 a5 5 0 0 1 10 0 v3" fill="none" stroke="#171008" strokeWidth="3" /><rect x="5" y="11" width="14" height="9" fill="#171008" /><circle cx="12" cy="15.5" r="2" fill="#ffd23e" /></svg>
                                        </span>
                                      )}
                                    </span>
                                    <span className="warrior-row-main" aria-hidden="true">
                                      <span className="warrior-row-name">{sk.name}</span>
                                      <span className="warrior-stars">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <svg key={star} viewBox="0 0 24 24" className={star <= lvl ? "warrior-star-on" : "warrior-star-off"}>
                                            <path d="M12 2 L14.7 8.6 L21.8 9.3 L16.4 13.9 L18.1 20.8 L12 17 L5.9 20.8 L7.6 13.9 L2.2 9.3 L9.3 8.6 Z" />
                                          </svg>
                                        ))}
                                      </span>
                                      {locked && sk.prereq && (
                                        <span className="warrior-row-prereq">
                                          Precisa de {warriorSkillDef(sk.prereq.id).name} nível {sk.prereq.level}
                                        </span>
                                      )}
                                    </span>
                                    <span className="warrior-row-side" aria-hidden="true">
                                      <span className={`warrior-row-level ${lvl >= 5 ? "warrior-row-level-max" : ""}`}>Nv. {lvl}/5</span>
                                      <span className="warrior-row-status">
                                        {locked ? "Bloqueada ›"
                                          : sk.kind === "buff" && sk.branch !== "vitalidade"
                                            && equippedWarriorSkillId(warriorLevels, warriorEquippedOf(hero), sk.branch) === sk.id
                                            ? "No mapa ›"
                                            : lvl >= 5 ? "Máximo ›" : canEvolve ? "Aumentar ›" : "Abrir ›"}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </section>
                            );
                          })}
                        </div>
                        {/* rodapé da lista: pontos restantes, botão
                            Treino (abre o treinamento de combate que
                            saiu do topo) e reset gratuito (evoluir
                            agora é na tela da habilidade) */}
                        <div className="warrior-footer warrior-footer-list">
                          <p className="warrior-footer-total"
                            aria-label={`Pontos restantes: ${warriorPtsLeft} de ${warriorPointsTotal(hero.level)}`}>
                            <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true"><path d="M12 2 L14.7 8.6 L21.8 9.3 L16.4 13.9 L18.1 20.8 L12 17 L5.9 20.8 L7.6 13.9 L2.2 9.3 L9.3 8.6 Z" fill="#3d8bff" stroke="#0d2c66" strokeWidth="1.4" /></svg>
                            <span>Pontos restantes: <b>{warriorPtsLeft}</b></span>
                          </p>
                          <button type="button" className="warrior-training-footer-btn"
                            onClick={() => {
                              playSound(640);
                              setWarriorDetailOpen(false);
                              setWarriorDetailInfoOpen(false);
                              setConfirmWarriorReset(false);
                              setWarriorNotice("");
                              setWarriorViewTab("treino");
                            }}
                            aria-label="Treino: ver o treinamento de combate do Guerreiro">
                            <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true"><path d="M4 3 L17 16 L15.4 17.6 L3 6 Z" fill="#e8eef7" /><path d="M20 3 L7 16 L8.6 17.6 L21 6 Z" fill="#c7d2e0" /><rect x="3" y="16" width="5" height="3" transform="rotate(-45 5.5 17.5)" fill="#ffd23e" /><rect x="16" y="16" width="5" height="3" transform="rotate(45 18.5 17.5)" fill="#ffd23e" /></svg>
                            Treino
                          </button>
                          <button type="button" className="warrior-reset-btn"
                            onClick={() => {
                              if (warriorPointsSpent(warriorLevels) <= 0) {
                                setWarriorNotice("Nenhum ponto gasto ainda na árvore.");
                                return;
                              }
                              playSound(520);
                              setConfirmWarriorReset(true);
                            }}
                            aria-label="Redefinir árvore do Guerreiro de graça e devolver todos os pontos">
                            <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true"><path d="M20 12 a8 8 0 1 1-2.3-5.6" fill="none" stroke="#ffd23e" strokeWidth="2.8" strokeLinecap="round" /><path d="M20.5 2.8 L20.4 8 L15.4 6.6 Z" fill="#ffd23e" /></svg>
                            Redefinir
                          </button>
                        </div>
                        {warriorNotice && !warriorDetailOpen && (
                          <p role="status" className="warrior-status-line">{warriorNotice}</p>
                        )}
                        {/* tela de detalhe da habilidade (organização
                            do vídeo): descrição, estrelas e pontos
                            restantes; abaixo de 5 estrelas Aumentar /
                            Maximizar / Detalhes, com 5 estrelas só
                            Escolher / Detalhes. Arte e números são os
                            nossos, do sistema real. */}
                        {warriorDetailOpen && (() => {
                          const maximizeCount = buyCheck.ok
                            ? Math.min(5 - selLvl, warriorPtsLeft) : 0;
                          const maximizeTarget = selLvl + maximizeCount;
                          const kindLabel = selDef.kind === "buff" ? "Buff por tempo" : "Passiva";
                          return (
                          <div className="warrior-skill-screen" role="dialog" aria-modal="true"
                            aria-label={`Tela da habilidade ${selDef.name}, nível ${selLvl} de 5`}>
                            <div className="warrior-title-row">
                              <button type="button" className="warrior-nav-btn"
                                onClick={() => { playSound(520); setWarriorDetailOpen(false); setWarriorDetailInfoOpen(false); }}
                                aria-label="Voltar à lista de habilidades" title="Voltar">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3 L6 12 L15 21" fill="none" stroke="#ffd23e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                              </button>
                              <div className="warrior-title-plaque">
                                <h3>{selDef.name}</h3>
                              </div>
                              <button type="button" className="warrior-nav-btn warrior-close-btn"
                                onClick={() => { playSound(520); setWarriorDetailOpen(false); setWarriorDetailInfoOpen(false); }}
                                aria-label={`Fechar a tela de ${selDef.name} e voltar à lista`} title="Fechar">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" /></svg>
                              </button>
                            </div>
                            <div className="warrior-skill-scroll">
                              <div className={`warrior-skill-hero warrior-skill-hero-${selDef.branch}`}>
                                <span className="warrior-skill-icon warrior-frame" aria-hidden="true">
                                  <img className="warrior-frame-img" src={molduraHabilidadeUrl} alt="" />
                                  <img className="warrior-frame-skill" src={WARRIOR_SKILL_ICON_URLS[selDef.id]} alt="" />
                                  <span className="warrior-detail-badge">{selLvl}/5</span>
                                </span>
                                <span className="warrior-stars warrior-skill-stars" role="img"
                                  aria-label={`${selLvl} de 5 estrelas`}>
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <svg key={star} viewBox="0 0 24 24" aria-hidden="true" className={star <= selLvl ? "warrior-star-on" : "warrior-star-off"}>
                                      <path d="M12 2 L14.7 8.6 L21.8 9.3 L16.4 13.9 L18.1 20.8 L12 17 L5.9 20.8 L7.6 13.9 L2.2 9.3 L9.3 8.6 Z" />
                                    </svg>
                                  ))}
                                </span>
                                <p className="warrior-skill-level">
                                  Nível {selLvl}/5 · {selBranch.label} · {kindLabel}
                                </p>
                              </div>
                              <p className="warrior-skill-desc">{selDef.desc}</p>
                              <p className="warrior-skill-effect">
                                <span className="warrior-effect-label">{selLvl > 0 ? "Agora: " : "Nível 1: "}</span>
                                {selLvl > 0 ? selDef.effectText(selLvl) : selDef.effectText(1)}
                                {selLvl > 0 && selLvl < 5 && (
                                  <span className="warrior-effect-next"> · Próximo ({selLvl + 1}/5): {selDef.effectText(selLvl + 1)}</span>
                                )}
                                {selLvl >= 5 && <span className="warrior-effect-next"> · Domínio completo.</span>}
                              </p>
                              <p className="warrior-skill-points"
                                aria-label={`Pontos restantes: ${warriorPtsLeft} de ${warriorPointsTotal(hero.level)}${selLvl < 5 ? `. Faltam ${5 - selLvl} estrela(s) para o máximo` : ". Habilidade no nível máximo"}`}>
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L14.7 8.6 L21.8 9.3 L16.4 13.9 L18.1 20.8 L12 17 L5.9 20.8 L7.6 13.9 L2.2 9.3 L9.3 8.6 Z" fill="#3d8bff" stroke="#0d2c66" strokeWidth="1.4" /></svg>
                                <span aria-hidden="true">Pontos restantes: <b>{warriorPtsLeft}</b>
                                  {selLvl < 5
                                    ? <span className="warrior-skill-points-sub"> · faltam {5 - selLvl} estrela{5 - selLvl === 1 ? "" : "s"} p/ o máximo</span>
                                    : <span className="warrior-skill-points-sub"> · nível máximo</span>}
                                </span>
                              </p>
                              {warriorNotice && (
                                <p role="status" className="warrior-skill-notice">{warriorNotice}</p>
                              )}
                              {!buyCheck.ok && selLvl < 5 && (
                                <p role="status" className="warrior-skill-blocked">{buyCheck.reason}</p>
                              )}
                              {warriorDetailInfoOpen && (
                                <div className="warrior-skill-info" aria-label={`Informações completas de ${selDef.name}`}>
                                  <p className="warrior-skill-info-title">Detalhes da habilidade</p>
                                  <p className="warrior-meta-line">
                                    Pré-requisito: {selDef.prereq
                                      ? `${warriorSkillDef(selDef.prereq.id).name} nível ${selDef.prereq.level} (está no ${warriorLevels[selDef.prereq.id] ?? 0})`
                                      : "nenhum"}
                                    {" · "}{kindLabel}
                                    {selDef.mana > 0 ? ` · Custo: ${selDef.mana} MP` : ""}
                                    {selDef.kind === "buff"
                                      ? ` · Dura ${warriorSkillDurationSec(selDef, Math.max(1, selLvl))}s · Recarga: ${selDef.cooldownSec}s depois que acabar`
                                      : selDef.cooldownSec > 0
                                        ? ` · Recarga: ${selDef.cooldownSec} segundos`
                                        : " · Sempre ligada"}
                                  </p>
                                  <ul className="warrior-skill-levels">
                                    {[1, 2, 3, 4, 5].map((lvl) => (
                                      <li key={lvl}
                                        className={`${lvl === selLvl ? "warrior-skill-level-row-now" : ""} ${lvl === selLvl + 1 ? "warrior-skill-level-row-next" : ""}`}>
                                        <span className="warrior-skill-level-num" aria-hidden="true">
                                          <svg viewBox="0 0 24 24" className={lvl <= selLvl ? "warrior-star-on" : "warrior-star-off"}>
                                            <path d="M12 2 L14.7 8.6 L21.8 9.3 L16.4 13.9 L18.1 20.8 L12 17 L5.9 20.8 L7.6 13.9 L2.2 9.3 L9.3 8.6 Z" />
                                          </svg>
                                          {lvl}/5
                                        </span>
                                        <span>
                                          {selDef.effectText(lvl)}
                                          {lvl === selLvl ? " (atual)" : lvl === selLvl + 1 ? " (próximo)" : ""}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                            {selDef.kind === "buff" && selLvl > 0 && selLvl < 5 && (() => {
                              const branch = selDef.branch === "defesa" ? "defesa" : "ataque";
                              const isEquipped = equippedWarriorSkillId(
                                warriorLevels, warriorEquippedOf(hero), branch) === selDef.id;
                              return (
                                <button type="button"
                                  className={`warrior-skill-btn warrior-equip-btn ${isEquipped ? "warrior-skill-btn-info" : "warrior-skill-btn-choose"}`}
                                  disabled={isEquipped}
                                  onClick={() => chooseWarriorSkill(selDef.id)}
                                  aria-label={isEquipped
                                    ? `${selDef.name} já é a habilidade de ${branch === "ataque" ? "Ataque" : "Defesa"} equipada no botão do mapa`
                                    : `Escolher ${selDef.name} como a habilidade de ${branch === "ataque" ? "Ataque" : "Defesa"} do botão do mapa`}>
                                  <span className="warrior-skill-btn-main">
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 L9.5 18 L20 6" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    {isEquipped ? "Equipada no mapa" : "Escolher p/ o mapa"}
                                  </span>
                                  <span className="warrior-skill-btn-sub">
                                    {isEquipped
                                      ? `Botão de ${branch === "ataque" ? "Ataque" : "Defesa"}`
                                      : `Vira o botão de ${branch === "ataque" ? "Ataque" : "Defesa"}`}
                                  </span>
                                </button>
                              );
                            })()}
                            <div className={`warrior-skill-actions ${selLvl >= 5 ? "warrior-skill-actions-max" : ""}`}>
                              {selLvl >= 5 ? (
                                <button type="button" className="warrior-skill-btn warrior-skill-btn-choose"
                                  onClick={() => {
                                    setWarriorDetailOpen(false);
                                    setWarriorDetailInfoOpen(false);
                                    if (selDef.kind === "buff") {
                                      chooseWarriorSkill(selDef.id);
                                    } else {
                                      playSound(760);
                                      setWarriorNotice(`${selDef.name} escolhida — nível máximo (5/5), já vale no combate.`);
                                    }
                                  }}
                                  aria-label={selDef.kind === "buff"
                                    ? `Escolher ${selDef.name}, nível máximo 5 de 5, como a habilidade equipada no botão do mapa e voltar à lista`
                                    : `Escolher ${selDef.name}, nível máximo 5 de 5, e voltar à lista de habilidades`}>
                                  <span className="warrior-skill-btn-main">
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 L9.5 18 L20 6" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                    Escolher
                                  </span>
                                  <span className="warrior-skill-btn-sub">Nível máximo · 5/5</span>
                                </button>
                              ) : (
                                <>
                                  <button type="button" className="warrior-skill-btn warrior-skill-btn-up"
                                    onClick={() => buyWarriorSkill(selectedWarriorSkill)}
                                    disabled={!buyCheck.ok}
                                    aria-label={`Aumentar ${selDef.name} para o nível ${selLvl + 1} de 5 por 1 ponto de habilidade${buyCheck.ok ? `. Restam ${warriorPtsLeft} ponto(s)` : `. ${buyCheck.reason}`}`}>
                                    <span className="warrior-skill-btn-main">
                                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L20 12 H15 V21 H9 V12 H4 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="1.4" /></svg>
                                      Aumentar
                                    </span>
                                    <span className="warrior-skill-btn-sub">+1 estrela · 1 ponto</span>
                                  </button>
                                  <button type="button" className="warrior-skill-btn warrior-skill-btn-max"
                                    onClick={() => maximizeWarriorSkill(selectedWarriorSkill)}
                                    disabled={!buyCheck.ok || maximizeCount < 1}
                                    aria-label={`Maximizar ${selDef.name}${maximizeCount > 0 ? ` até o nível ${maximizeTarget} de 5 usando ${maximizeCount} ponto(s)` : ""}${buyCheck.ok ? `. Restam ${warriorPtsLeft} ponto(s)` : `. ${buyCheck.reason}`}`}>
                                    <span className="warrior-skill-btn-main">
                                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 14 L12 6 L19 14" fill="none" stroke="#ffd23e" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 20 L12 12 L19 20" fill="none" stroke="#ffd23e" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                      Maximizar
                                    </span>
                                    <span className="warrior-skill-btn-sub">
                                      {maximizeCount > 0
                                        ? `Até Nv. ${maximizeTarget}/5 · ${maximizeCount} ponto${maximizeCount === 1 ? "" : "s"}`
                                        : "Até 5 estrelas"}
                                    </span>
                                  </button>
                                </>
                              )}
                              <button type="button" className="warrior-skill-btn warrior-skill-btn-info"
                                onClick={() => { playSound(640); setWarriorDetailInfoOpen((open) => !open); }}
                                aria-expanded={warriorDetailInfoOpen}
                                aria-label={`${warriorDetailInfoOpen ? "Ocultar" : "Ver"} detalhes de ${selDef.name}: efeito em cada nível, pré-requisito, custo e recarga`}>
                                <span className="warrior-skill-btn-main">
                                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffd23e" strokeWidth="2.6" /><rect x="10.8" y="10.5" width="2.4" height="6.5" fill="#ffd23e" /><circle cx="12" cy="7.2" r="1.7" fill="#ffd23e" /></svg>
                                  Detalhes
                                </span>
                                <span className="warrior-skill-btn-sub">{warriorDetailInfoOpen ? "Ocultar informações" : "Mais informações"}</span>
                              </button>
                            </div>
                          </div>
                          );
                        })()}
                        {confirmWarriorReset && (
                          <div className="warrior-reset-confirm" role="alertdialog" aria-label="Confirmar redefinir a árvore">
                            <p className="text-center text-[13px] font-black leading-snug text-white">
                              Redefinir a árvore de graça? Todos os {warriorPointsSpent(warriorLevels)} ponto(s) voltam, os bônus saem na hora e seu HP fica no mínimo 1.
                            </p>
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              <button type="button" onClick={resetWarriorSkills}
                                aria-label="Confirmar reset gratuito da árvore do Guerreiro"
                                className="min-h-[52px] rounded-md border-[3px] border-black bg-[#c93a26] px-3 py-2.5 text-[15px] font-black text-white active:scale-95">
                                Sim, redefinir
                              </button>
                              <button type="button" onClick={() => setConfirmWarriorReset(false)}
                                aria-label="Cancelar reset da árvore"
                                className="min-h-[52px] rounded-md border-[3px] border-black bg-[#4a463c] px-3 py-2.5 text-[15px] font-black text-white active:scale-95">
                                Cancelar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {(hero.vocation !== "guerreiro" || warriorViewTab === "treino") && (
                  <>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-3 rounded-2xl border-2 border-[#97907c]/70 bg-[#4a463c] p-3">
                      <span className="shrink-0 rounded-xl border-2 border-[#171008] bg-[#2b2118] p-1.5"><ItemIcon kind={weaponKind} size={44} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-black text-white">Ataque básico</p>
                        <p className="text-sm font-semibold text-[#e6ddc4]">Golpe com {weaponDef?.name ?? "sua arma"}. Sem custo de mana, com 12% de chance de acerto crítico.</p>
                      </div>
                      <b className="shrink-0 text-right text-[#ff8a70]">{basicMin}–{basicMax}<span className="block text-[10px] font-bold text-[#cfc7ae]">de dano</span></b>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border-2 border-[#9b5de5] bg-[#3d3350] p-3">
                      <span className="shrink-0 rounded-xl border-2 border-[#171008] bg-[#2b2118] p-1.5">
                        <ItemIcon kind={hero.vocation === "mago" ? "cristal" : hero.vocation === "sacerdote" ? "anel" : weaponKind} size={44} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-black text-white">{v.skill} <span className="whitespace-nowrap text-sm font-bold text-[#c77dff]">· {v.skillCost} MP</span></p>
                        <p className="text-sm font-semibold text-[#e6ddc4]">
                          {v.skillDesc}. {hero.vocation === "sacerdote"
                            ? `Também cura ${Math.round(effMaxHp * 0.18)} de vida (18% do HP máximo).`
                            : "Dano bem maior que o ataque básico."}
                        </p>
                        <p className="mt-1 text-sm font-black text-[#c77dff]">
                          {hero.mp >= v.skillCost ? `Pronta para usar — você tem ${hero.mp} MP.` : `Mana insuficiente agora: ${hero.mp}/${v.skillCost} MP. Descanse na loja da Lina.`}
                        </p>
                      </div>
                      <b className="shrink-0 text-right text-[#c77dff]">{skillMin}–{skillMax}<span className="block text-[10px] font-bold text-[#cfc7ae]">de dano</span></b>
                    </div>
                  </div>
                  <h3 className="mt-5 text-xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Treinamento de combate</h3>
                  <p className="mt-1 text-sm font-semibold text-[#e6ddc4]">Bater treina: a cada {TRAINING_XP_PER_GRADE} XP de treino o grau sobe 1, até o grau {TRAINING_MAX_GRADE}. Cada grau dá +1% de dano daquele golpe, no máximo +10%.</p>
                  <div className="mt-3 space-y-2">
                    {trainingRows.map((row) => {
                      const maxed = row.grade >= TRAINING_MAX_GRADE;
                      const inGrade = maxed ? TRAINING_XP_PER_GRADE : row.xp % TRAINING_XP_PER_GRADE;
                      return (
                        <div key={row.label} className="rounded-2xl border-2 border-[#97907c]/70 bg-[#4a463c] p-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="min-w-0 text-base font-black text-white">{row.label}</p>
                            <p className="shrink-0 text-sm font-black text-[#ffd23e]">Grau {row.grade}/{TRAINING_MAX_GRADE} · +{row.grade}% de dano</p>
                          </div>
                          <div className="mt-2 h-3 overflow-hidden rounded-full border border-black/60 bg-[#3d3428]" role="progressbar" aria-label={`Treinamento de ${row.label}: grau ${row.grade} de ${TRAINING_MAX_GRADE}, ${maxed ? "domínio máximo" : `${inGrade} de ${TRAINING_XP_PER_GRADE} XP para o próximo grau`}`} aria-valuemin={0} aria-valuemax={TRAINING_XP_PER_GRADE} aria-valuenow={inGrade}>
                            <div className={`h-full bg-gradient-to-r ${row.barClass} transition-all duration-500`} style={{ width: `${(inGrade / TRAINING_XP_PER_GRADE) * 100}%` }} />
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-[#e6ddc4]">
                            {maxed
                              ? `Domínio máximo · ${row.xp} XP de treino`
                              : `${inGrade}/${TRAINING_XP_PER_GRADE} XP para o grau ${row.grade + 1} · faltam ${TRAINING_XP_PER_GRADE - inGrade} XP`}
                            <span className="block text-xs font-bold text-[#cfc7ae]">{row.gain}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-center text-sm font-semibold text-[#e6ddc4]">Chegue perto de um monstro que você ataca sozinho, no mapa mesmo. Com mob perto, o botão de ação vira sua habilidade: toque nele para usar (gasta mana e tem recarga).</p>
                  </>
                  )}
                </div>
              )}

              {heroPage === "montaria" && (
                <div className="px-4 py-4">
                  <h2 className="text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Montaria</h2>
                  <div className="mt-3 overflow-hidden rounded-2xl border-2 border-[#c98a2d] bg-gradient-to-b from-[#7ec8e8] via-[#b8e4c8] to-[#4fae43]">
                    <div className="flex justify-center px-2 pt-2">
                      <MountPreview hero={hero} />
                    </div>
                    <p className="bg-black/45 px-4 py-2 text-center text-lg font-black text-[#ffe9b8]">
                      Raposa de Fogo
                      <span className="ml-2 rounded-full bg-[#c93a26] px-2.5 py-0.5 align-middle text-[11px] font-black uppercase tracking-wide text-white">
                        {hero.mounted ? "Montado" : "A pé"}
                      </span>
                    </p>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-[#e6ddc4]">
                    A raposa de caudas de fogo com sela anda nas quatro direções e corre bem mais rápido que a pé:
                    empurre o joystick até o fim (ou segure Shift) para ela correr. Na batalha você desmonta sozinho para lutar.
                  </p>
                  <button type="button" onClick={() => toggleMount(true)}
                    aria-label={hero.mounted ? "Desmontar da Raposa de Fogo e voltar ao jogo" : "Montar na Raposa de Fogo e voltar ao jogo"}
                    className={`mt-4 w-full rounded-2xl border-b-8 px-5 py-4 text-xl font-black tracking-wide text-white shadow-[0_10px_24px_rgba(0,0,0,0.5)] [text-shadow:0_2px_0_rgba(0,0,0,0.4)] active:translate-y-1 active:border-b-2 ${hero.mounted ? "border-[#7a1410] bg-gradient-to-b from-[#e8452c] to-[#c93a26]" : "border-[#7a2a00] bg-gradient-to-b from-[#ff8a3c] to-[#e85d16]"}`}>
                    {hero.mounted ? "Desmontar" : "Montar"}
                  </button>
                  <p className="mt-3 text-center text-sm font-semibold text-[#cfc7ae]">
                    No mapa, o botão Montar/Descer acima do chat (ou a tecla R) faz o mesmo sem abrir o menu.
                  </p>
                </div>
              )}

              {heroPage === "conquistas" && (
                <div className="px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Conquistas</h2>
                    <p className="shrink-0 rounded-full border-2 border-[#c98a2d] bg-[#45351f] px-3 py-1 text-sm font-black text-[#ffd23e]">
                      {achievementsDone}/{heroAchievements.length} conquistadas
                    </p>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full border border-black/60 bg-[#3d3428]" aria-hidden="true">
                    <div className="h-full bg-gradient-to-r from-[#c98a2d] to-[#ffd23e] transition-all duration-500" style={{ width: `${(achievementsDone / heroAchievements.length) * 100}%` }} />
                  </div>
                  <div className="mt-3 space-y-2">
                    {heroAchievements.map((a) => (
                      <div key={a.title}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${a.done ? "border-[#c98a2d] bg-[#4a463c]" : "border-[#97907c]/50 bg-[#454136]"}`}>
                        <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] text-lg font-black ${a.done ? "border-[#5a3a00] bg-[#ffd23e] text-[#5a3a00]" : "border-[#6b6656] bg-[#3d3a30] text-[#a89f88]"}`}>
                          {a.done ? "✓" : "🔒"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block font-black leading-tight ${a.done ? "text-white" : "text-[#e6ddc4]"}`}>{a.title}</span>
                          <span className="mt-0.5 block text-sm font-semibold leading-snug text-[#cfc7ae]">{a.desc}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className={`block rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${a.done ? "bg-[#2ea86a] text-white" : "bg-[#6b6656] text-white"}`}>
                            {a.done ? "Conquistada" : "Falta"}
                          </span>
                          <span className="mt-1 block text-xs font-bold text-[#e6ddc4]">{a.progress}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* prompt discreto: só existe depois dos 5 toques no nome */}
          {creatorCodePromptOpen && !hero.criadorUnlocked && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
              onClick={(e) => { if (e.target === e.currentTarget) closeCreatorCodePrompt(); }}>
              <form role="dialog" aria-modal="true" aria-label="Código"
                className="toast-pop w-full max-w-xs rounded-2xl border-[3px] border-[#17130d] bg-[#454136] p-4 shadow-2xl outline outline-1 outline-[#c98a2d]/70"
                onSubmit={(e) => { e.preventDefault(); void submitCreatorCode(); }}>
                <label htmlFor="codigo-secreto" className="block text-sm font-black text-white">
                  Código:
                </label>
                <input id="codigo-secreto" type="text" value={creatorCode} autoFocus
                  autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
                  aria-label="Código"
                  onChange={(e) => { setCreatorCode(e.target.value); setCreatorCodeError(""); }}
                  className="mt-2 w-full rounded-xl border-2 border-[#97907c]/70 bg-[#33302a] px-3 py-2.5 text-base font-bold text-white outline-none focus:border-[#ffd23e]" />
                {creatorCodeError && (
                  <p role="alert" className="mt-1.5 text-xs font-bold text-[#ffb3a3]">{creatorCodeError}</p>
                )}
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={closeCreatorCodePrompt}
                    className="flex-1 rounded-xl border-2 border-[#97907c]/70 bg-[#33302a] px-3 py-2.5 text-sm font-black text-[#e6ddc4] active:brightness-125">
                    Cancelar
                  </button>
                  <button type="submit" disabled={creatorCodeBusy}
                    className="flex-1 rounded-xl border-b-4 border-[#7a4a00] bg-gradient-to-b from-[#ffd23e] to-[#e8a81c] px-3 py-2.5 text-sm font-black text-[#5a3a00] active:translate-y-0.5 active:border-b-2 disabled:opacity-60">
                    Confirmar
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ---------- Menu em tela cheia: Salvar conta primeiro só
          para quem ainda não salvou a conta; depois Premium e
          Platina, Info, Fórum, Suporte, Logout e Opções, na
          pegada do Herói ---------- */}
      {sidePanel === "menu" && (
        <div className="absolute inset-0 z-30 bg-black/60 p-2 pb-safe pt-safe sm:p-4">
          <div role="dialog" aria-modal="true" aria-label="Menu"
            className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[3px] border-[#17130d] bg-[#4c4a44] shadow-2xl outline outline-1 outline-[#c98a2d]/70">
            {/* barra superior escura: seta dupla de voltar, título
                no centro e X dourado à direita */}
            <div className="relative flex shrink-0 items-center gap-1 border-b-[3px] border-black/70 bg-gradient-to-b from-[#4b4b4b] via-[#333333] to-[#202020] px-1.5 py-1 shadow-[inset_0_2px_0_rgba(255,255,255,0.18)]">
              <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-lg border border-[#8a8272]/50" />
              <button type="button"
                onClick={() => { playSound(520); if (menuPage === "lista") setSidePanel(null); else setMenuPage("lista"); }}
                aria-label={menuPage === "lista" ? "Voltar ao mapa" : "Voltar à lista do Menu"}
                title={menuPage === "lista" ? "Voltar ao mapa" : "Voltar"}
                className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                <svg viewBox="0 0 48 40" className="h-10 w-12" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.8))" }}>
                  <path d="M24 4 L8 20 L24 36 L24 27 L15 20 L24 13 Z" fill="#e8b93e" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M42 4 L26 20 L42 36 L42 27 L33 20 L42 13 Z" fill="#ffd23e" stroke="#5a3a00" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </button>
              <p className="min-w-0 flex-1 select-none truncate py-3 text-center text-[22px] font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]">
                {menuPage === "premium" ? "Premium e Platina" : "Menu"}
              </p>
              <button type="button"
                onClick={() => { playSound(520); setSidePanel(null); }}
                aria-label="Fechar Menu e voltar ao mapa"
                title="Voltar ao mapa"
                className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-lg active:scale-95 active:bg-white/10">
                <svg viewBox="0 0 40 40" className="h-11 w-11" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.8))" }}>
                  <path d="M8 8 L32 32 M32 8 L8 32" stroke="#5a3a00" strokeWidth="10" strokeLinecap="round" />
                  <path d="M8 8 L32 32 M32 8 L8 32" stroke="#ffd23e" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M11 11 L20 20 M29 11 L20 20" stroke="#fff3b0" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {menuPage === "lista" && (
                <>
                  <nav aria-label="Opções do Menu">
                    {menuRows.map((row, i) => (
                      <button key={row.label} type="button" onClick={row.onClick}
                        aria-label={row.aria}
                        className={`flex min-h-[72px] w-full items-center gap-3 border-b border-[#97907c]/70 px-4 py-2.5 text-left active:brightness-125 ${i % 2 === 0 ? "bg-[#5d594c]" : "bg-[#555145]"}`}>
                        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#3a2c10] bg-gradient-to-b from-[#6e5a3a] to-[#45351f] shadow-[inset_0_2px_4px_rgba(255,233,184,0.4),0_4px_10px_rgba(0,0,0,0.45)]">
                          {row.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xl font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">{row.label}</span>
                          <span className="mt-0.5 block truncate text-sm font-semibold text-[#e6ddc4]">{row.sub}</span>
                        </span>
                        <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" aria-hidden="true">
                          <path d="M8 4 L17 12 L8 20" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    ))}
                  </nav>
                  {/* OPTION continua acessível daqui: som, vibração,
                      minimapa e party */}
                  <div className="px-4 py-4">
                    <button type="button" onClick={() => openSidePanel("config")}
                      aria-label="Opções: som, vibração, reduzir animações, mini mapa e party"
                      className="flex min-h-[60px] w-full items-center gap-3 rounded-xl border-2 border-[#3a2c10] bg-gradient-to-b from-[#6e5a3a] to-[#45351f] px-4 py-2.5 text-left shadow-[inset_0_2px_4px_rgba(255,233,184,0.4),0_4px_10px_rgba(0,0,0,0.45)] active:brightness-125">
                      <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0" aria-hidden="true">
                        <path d="M24 6 a5 5 0 0 1 5 5 l3.5-2 a5 5 0 0 1 6.8 1.8 l2 3.5 a5 5 0 0 1-1.8 6.8 L38 24.6 a5 5 0 0 1 1.5 3.4 l-1.5 3.5 a5 5 0 0 1-6.8 1.8 L27.7 31 a5 5 0 0 1-7.4 0 l-3.5 2.3 a5 5 0 0 1-6.8-1.8 L8.5 28 a5 5 0 0 1 1.5-3.4 L8.5 21.1 A5 5 0 0 1 6.7 14.3 l2-3.5 A5 5 0 0 1 15.5 9 L19 11 a5 5 0 0 1 5-5 Z" fill="#c9a86a" stroke="#5a3a00" strokeWidth="2.4" strokeLinejoin="round" transform="translate(0 2) scale(0.96)" />
                        <circle cx="24" cy="24" r="7" fill="#4c4a44" stroke="#5a3a00" strokeWidth="2.4" />
                      </svg>
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-black leading-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">Opções</span>
                        <span className="mt-0.5 block truncate text-sm font-semibold text-[#e6ddc4]">Som, vibração, mapa e party</span>
                      </span>
                      <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" aria-hidden="true">
                        <path d="M8 4 L17 12 L8 20" fill="none" stroke="#ffd23e" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <p className="mt-3 text-center text-sm font-semibold text-[#cfc7ae]">
                      Seu progresso salva sozinho. O X dourado volta direto ao mapa.
                    </p>
                  </div>
                </>
              )}

              {menuPage === "premium" && (
                <div className="px-4 py-4">
                  <div className="rounded-2xl border-2 border-[#3a2c10] bg-gradient-to-b from-[#6e5a3a] to-[#45351f] px-4 py-4 text-center shadow-[inset_0_2px_4px_rgba(255,233,184,0.4),0_4px_10px_rgba(0,0,0,0.45)]">
                    <p className="text-sm font-black uppercase tracking-wide text-[#e6ddc4]">Seu ouro atual</p>
                    <p className="mt-1 text-4xl font-black leading-none text-[#ffd23e] drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">{hero.gold}</p>
                    <p className="mt-2 text-sm font-semibold text-[#e6ddc4]">Ouro de verdade do jogo: você ganha vencendo monstros e missões, e gasta na loja da Lina.</p>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-3 rounded-xl border border-[#97907c]/70 bg-[#5d594c] px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-black leading-tight text-white">Premium</span>
                        <span className="block text-sm font-semibold text-[#e6ddc4]">Simulado por enquanto — não muda nada no jogo.</span>
                      </span>
                      <b className="shrink-0 text-[#ffd23e]">Simulado</b>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-[#97907c]/70 bg-[#555145] px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-black leading-tight text-white">Platina</span>
                        <span className="block text-sm font-semibold text-[#e6ddc4]">Moeda simulada, só de enfeite por enquanto.</span>
                      </span>
                      <b className="shrink-0 text-[#ffd23e]">0</b>
                    </div>
                  </div>
                  <p className="mt-4 rounded-2xl border-2 border-[#9fd8ae] bg-[#eaf7ec] p-3 text-center text-sm font-black text-[#1e7a3c]">
                    Sem compra e sem cobrança real, cara: premium e platina são só simulados neste jogo. Nada aqui cobra dinheiro de verdade.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- configurações / missões ---------- */}
      {(sidePanel === "config" || sidePanel === "missoes") && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 p-3 pb-safe sm:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) setSidePanel(null); }}>
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl"
            role="dialog" aria-modal="true"
            aria-label={sidePanel === "missoes" ? "Diário de missões" : "Configurações"}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-black leading-tight">
                  {sidePanel === "missoes" ? "Diário de Missões" : "Configurações"}
                </p>
                <p className="text-xs font-bold uppercase tracking-wide text-[#7a5a30]">
                  Vale do Amanhecer
                </p>
              </div>
              <button type="button" onClick={() => setSidePanel(null)} aria-label="Fechar painel"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#8a5a2b] bg-[#fff8e2] text-lg font-black text-[#7a4a00] active:scale-95">✕</button>
            </div>

            {sidePanel === "config" && (
              <>
                <div className="mt-3 space-y-2">
                  {([
                    { key: "sound" as const, label: "Efeitos sonoros", desc: "Sons ao coletar, abrir painéis e levar dano.", value: settings.sound },
                    { key: "vibration" as const, label: "Vibração", desc: "O celular vibra ao coletar item e levar dano.", value: settings.vibration },
                    { key: "reduceMotion" as const, label: "Reduzir animações", desc: "Para o balanço do herói, avisos e transições.", value: settings.reduceMotion },
                    { key: "compoundTreeTest" as const, label: "Árvore composta (teste)", desc: "Primeiro teste de objeto composto: uma árvore completa na Região Oeste, perto da entrada, com tronco marrom, copa acima, sombra única e colisão só no pé do tronco (passa por baixo da copa). Desligue para voltar à árvore antiga no mesmo lugar.", value: settings.compoundTreeTest },
                  ]).map((row) => (
                    <button key={row.key} type="button" role="switch" aria-checked={row.value}
                      aria-label={`${row.label}: ${row.value ? "ligado" : "desligado"}`}
                      onClick={() => toggleSetting(row.key, row.value)}
                      className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                      <span className="min-w-0 flex-1">
                        <span className="block font-black">{row.label}</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">{row.desc}</span>
                      </span>
                      <span aria-hidden="true" className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] transition-colors ${row.value ? "border-[#1e5c2e] bg-[#2ea86a]" : "border-[#a88a5a] bg-[#d8c28a]"}`}>
                        <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${row.value ? "left-[26px]" : "left-[3px]"}`} />
                      </span>
                      <b className={`w-14 shrink-0 text-right text-sm ${row.value ? "text-[#1e7a3c]" : "text-[#7a5a30]"}`}>{row.value ? "Ligado" : "Desligado"}</b>
                    </button>
                  ))}
                  <button type="button" role="switch" aria-checked={minimapOpen}
                    aria-label={`Mini mapa: ${minimapOpen ? "mostrando" : "oculto"}`}
                    onClick={toggleMinimap}
                    className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                    <span className="min-w-0 flex-1">
                      <span className="block font-black">Mini mapa</span>
                      <span className="block text-xs font-semibold text-[#7a5a30]">Mostra o mapinha preto no canto, que vai abrindo conforme você explora. A abinha dourada também liga e desliga.</span>
                    </span>
                    <span aria-hidden="true" className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] transition-colors ${minimapOpen ? "border-[#1e5c2e] bg-[#2ea86a]" : "border-[#a88a5a] bg-[#d8c28a]"}`}>
                      <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${minimapOpen ? "left-[26px]" : "left-[3px]"}`} />
                    </span>
                    <b className={`w-14 shrink-0 text-right text-sm ${minimapOpen ? "text-[#1e7a3c]" : "text-[#7a5a30]"}`}>{minimapOpen ? "Ligado" : "Desligado"}</b>
                  </button>
                </div>
                <button type="button" onClick={openObjectEditor}
                  aria-label="Abrir editor completo da trilha: editar tudo na Região Oeste, Aldeia do Rio e Campos Dourados"
                  className="mt-3 flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#7ac9b8] bg-[#eafaf5] p-3 text-left active:scale-[0.99]">
                  <span className="min-w-0 flex-1">
                    <span className="block font-black text-[#14453c]">Editor da trilha (teste) — editar tudo</span>
                    <span className="block text-xs font-semibold text-[#3d6b60]">Região Oeste, Aldeia do Rio e Campos Dourados estão limpas, só com o chão (grama/caminho). No editor: adicionar pelo catálogo, pintar caminho/terreno, colocar de volta um a um pela lista, limpar de novo, desfazer e restaurar o original com tudo. Salva área e X/Y neste aparelho; colisão, Layers, Y-Sort e minimapa acompanham.</span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-xl font-black text-[#148f8f]">›</span>
                </button>
                <p className="mt-2 text-center text-xs font-semibold text-[#7a5a30]">As configurações ficam salvas neste aparelho.</p>
                <div className="mt-3">
                  <DropChancesPanel />
                </div>
                {/* controles da party que ficavam no menu antigo */}
                <div className="mt-3 rounded-2xl border-[3px] border-[#7ac9b8] bg-[#eafaf5] p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0 overflow-hidden rounded-xl border-2 border-[#7a4a00] bg-[#3d5a52]">
                      <HeroPreviewBox width={56} height={64} size={160}><HeroSprite app={COMPANION_APP} size={160} identity="caua-jr" /></HeroPreviewBox>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-black text-[#14453c]">{COMPANION_NAME} · parceiro de party</span>
                      <span className="block text-xs font-semibold text-[#3d6b60]">
                        {companionActive
                          ? `Nv.${hero.level} · HP ${companionHp}/${companionMaxHp(hero.level)} · ${companionWaiting ? `esperando em ${AREAS[companionWaitingArea].name}` : "seguindo você e ajudando nas batalhas"}`
                          : "Descansando fora da party. Chame para jogar junto de novo."}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {companionActive && (
                      <button type="button" onClick={toggleCompanionWaiting}
                        aria-label={companionWaiting ? `Pedir para ${COMPANION_NAME} seguir você` : `Pedir para ${COMPANION_NAME} esperar aqui`}
                        className="rounded-xl border-[3px] border-[#148f8f] bg-white px-3 py-2.5 text-sm font-black text-[#0f5f5f] active:scale-[0.98]">
                        {companionWaiting ? "Seguir você" : "Esperar aqui"}
                      </button>
                    )}
                    <button type="button" onClick={toggleCompanionActive}
                      aria-label={companionActive ? `Dispensar ${COMPANION_NAME}` : `Chamar ${COMPANION_NAME} para a party`}
                      className={`rounded-xl border-[3px] px-3 py-2.5 text-sm font-black active:scale-[0.98] ${companionActive ? "border-[#c9a86a] bg-[#fff8e2] text-[#7a4a00]" : "col-span-2 border-[#1e5c2e] bg-[#2ea86a] text-white"}`}>
                      {companionActive ? `Dispensar ${COMPANION_NAME}` : `Chamar ${COMPANION_NAME}`}
                    </button>
                  </div>
                </div>
                <button type="button" onClick={() => openSidePanel("menu")}
                  className="mt-3 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-5 py-3 font-black text-[#7a4a00]">
                  Voltar ao menu
                </button>
                <div className="mt-4 rounded-2xl border-2 border-[#e0b3a8] bg-[#fdf0ec] p-3">
                  <p className="text-sm font-black text-[#b52a22]">Apagar personagem</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#7a5a30]">Isto apaga só {hero.name} (nível {hero.level}) e o progresso dele, liberando o slot. Os outros personagens ficam intactos. Não é o mesmo que sair do jogo.</p>
                  <button type="button" onClick={() => { setSidePanel(null); setConfirmReset(true); }}
                    className="mt-2 w-full rounded-2xl border-[3px] border-[#c93a26] bg-white px-5 py-2.5 text-sm font-black text-[#b52a22]">
                    Apagar este personagem
                  </button>
                </div>
              </>
            )}

            {sidePanel === "missoes" && (
              <>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center" aria-label={`Missões: ${questActiveTotal} ativa, ${questRemaining} faltam completar, ${questDoneTotal} concluídas de ${totalQuests}`}>
                  <div className="rounded-2xl border-[3px] border-[#c98a2d] bg-[#ffd97a] px-1 py-2.5">
                    <p className="text-3xl font-black leading-none text-[#7a4a00]">{questActiveTotal}</p>
                    <p className="mt-1 text-[11px] font-black uppercase tracking-wide text-[#7a4a00]">Ativa agora</p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#c9a86a] bg-[#fff8e2] px-1 py-2.5">
                    <p className="text-3xl font-black leading-none text-[#4a2c10]">{questRemaining}</p>
                    <p className="mt-1 text-[11px] font-black uppercase tracking-wide text-[#7a5a30]">Faltam completar</p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#9fd8ae] bg-[#eaf7ec] px-1 py-2.5">
                    <p className="text-3xl font-black leading-none text-[#1e7a3c]">{questDoneTotal}<span className="text-base text-[#7a5a30]">/{totalQuests}</span></p>
                    <p className="mt-1 text-[11px] font-black uppercase tracking-wide text-[#1e7a3c]">Concluídas</p>
                  </div>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full border border-[#8a5a2b] bg-[#d8c28a]" aria-hidden="true">
                  <div className="h-full bg-gradient-to-r from-[#2ea86a] to-[#7dff8a] transition-all duration-500" style={{ width: `${(questDoneTotal / totalQuests) * 100}%` }} />
                </div>
                {questDoneTotal >= totalQuests && (
                  <p className="mt-3 rounded-2xl border-2 border-[#9fd8ae] bg-[#eaf7ec] p-3 text-center text-sm font-black text-[#1e7a3c]">
                    Todas as missões concluídas! O Vale do Amanhecer está em paz. Continue explorando e subindo de nível.
                  </p>
                )}
                <div className="mt-3 space-y-2">
                  {/* primeira quest do Vilarejo da Paz, da Lume:
                      separada da cadeia do Ancião abaixo */}
                  <div className={`rounded-2xl border-[3px] p-3 ${mocaStageNow === 1 ? "border-[#c98a2d] bg-[#fff3cf] shadow-[0_4px_14px_rgba(201,138,45,0.35)]" : mocaStageNow === 2 ? "border-[#9fd8ae] bg-[#eaf7ec]" : "border-[#d8c28a] bg-[#fff8e2]"}`}>
                    <div className="flex items-start gap-2.5">
                      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-black ${mocaStageNow === 2 ? "border-[#1e7a3c] bg-[#2ea86a] text-white" : "border-[#7a4a00] bg-[#ffd23e] text-[#5a3a00]"}`}>
                        {mocaStageNow === 2 ? "✓" : "!"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-black leading-tight">
                          Mate {MOCA_SLIME_GOAL} slimes
                          <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wide ${mocaStageNow === 1 ? "bg-[#c98a2d] text-white" : mocaStageNow === 2 ? "bg-[#2ea86a] text-white" : "bg-[#a88a5a] text-white"}`}>
                            {mocaStageNow === 1 ? "Ativa" : mocaStageNow === 2 ? "Concluída" : "Disponível"}
                          </span>
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a5a30]">Lume · Vilarejo da Paz</p>
                        <p className="mt-1 text-sm font-semibold leading-snug">
                          {mocaStageNow === 0
                            ? "Fale com a Lume no caminho do Vilarejo da Paz, perto das casas, para aceitar a quest."
                            : mocaStageNow === 2
                              ? "Você espantou os slimes de fora do cercado e entregou a quest para a Lume. O Vilarejo da Paz está tranquilo!"
                              : (progress.mocaSlimes ?? 0) >= MOCA_SLIME_GOAL
                                ? "Slimes derrotados! Volte à Lume no Vilarejo da Paz para entregar."
                                : "Saia pelas passagens nas pontas do cercado e derrote os slimes lá fora. Chegar perto já começa a luta no mapa."}
                        </p>
                        {mocaStageNow === 1 && (
                          <p className="mt-1 text-sm font-black text-[#7a4a00]">
                            Progresso: Slimes mortos: {Math.min(progress.mocaSlimes ?? 0, MOCA_SLIME_GOAL)}/{MOCA_SLIME_GOAL}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs font-bold text-[#7a5a30]">Recompensa: +{MOCA_QUEST_XP} de experiência e +{MOCA_QUEST_GOLD} de ouro</p>
                      </div>
                    </div>
                  </div>
                  {/* segunda quest da Lume: catar flores, só depois
                      de entregar a dos slimes */}
                  <div className={`rounded-2xl border-[3px] p-3 ${flowerStageNow === 1 ? "border-[#c98a2d] bg-[#fff3cf] shadow-[0_4px_14px_rgba(201,138,45,0.35)]" : flowerStageNow === 2 ? "border-[#9fd8ae] bg-[#eaf7ec]" : mocaStageNow === 2 ? "border-[#d8c28a] bg-[#fff8e2]" : "border-[#d8c28a] bg-[#efe3c2] opacity-75"}`}>
                    <div className="flex items-start gap-2.5">
                      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-black ${flowerStageNow === 2 ? "border-[#1e7a3c] bg-[#2ea86a] text-white" : flowerStageNow === 1 || mocaStageNow === 2 ? "border-[#7a4a00] bg-[#ffd23e] text-[#5a3a00]" : "border-[#a88a5a] bg-[#d8c28a] text-[#7a5a30]"}`}>
                        {flowerStageNow === 2 ? "✓" : flowerStageNow === 1 || mocaStageNow === 2 ? "!" : "🔒"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-black leading-tight">
                          Cate {MOCA_FLOWER_GOAL} flores azuis e {MOCA_FLOWER_GOAL} amarelas
                          <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wide ${flowerStageNow === 1 ? "bg-[#c98a2d] text-white" : flowerStageNow === 2 ? "bg-[#2ea86a] text-white" : mocaStageNow === 2 ? "bg-[#a88a5a] text-white" : "bg-[#a88a5a] text-white"}`}>
                            {flowerStageNow === 1 ? "Ativa" : flowerStageNow === 2 ? "Concluída" : mocaStageNow === 2 ? "Disponível" : "Bloqueada"}
                          </span>
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a5a30]">Lume · Vilarejo da Paz</p>
                        <p className="mt-1 text-sm font-semibold leading-snug">
                          {mocaStageNow < 2
                            ? "Complete e entregue a quest dos slimes para a Lume liberar esta."
                            : flowerStageNow === 0
                              ? "Fale com a Lume no Vilarejo da Paz para aceitar a quest das flores."
                              : flowerStageNow === 2
                                ? "Você catou as flores azuis e amarelas e entregou para a Lume. As casas do vilarejo ficaram enfeitadas!"
                                : Math.min(progress.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL) >= MOCA_FLOWER_GOAL && Math.min(progress.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL) >= MOCA_FLOWER_GOAL
                                  ? "Flores completas! Volte à Lume no Vilarejo da Paz para entregar."
                                  : "Cate flores andando por cima delas na grama do vilarejo, a maioria lá fora do cercado. A flor catada volta a nascer depois."}
                        </p>
                        {flowerStageNow === 1 && (
                          <p className="mt-1 text-sm font-black text-[#7a4a00]">
                            Progresso: Flores azuis: {Math.min(progress.mocaBlueFlowers ?? 0, MOCA_FLOWER_GOAL)}/{MOCA_FLOWER_GOAL} · Flores amarelas: {Math.min(progress.mocaYellowFlowers ?? 0, MOCA_FLOWER_GOAL)}/{MOCA_FLOWER_GOAL}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs font-bold text-[#7a5a30]">Recompensa: +{MOCA_FLOWER_XP} de experiência e +{MOCA_FLOWER_GOLD} de ouro</p>
                      </div>
                    </div>
                  </div>
                  {/* quest do Pai na Floresta, separada das outras */}
                  <div className={`rounded-2xl border-[3px] p-3 ${paiStageNow === 1 ? "border-[#c98a2d] bg-[#fff3cf] shadow-[0_4px_14px_rgba(201,138,45,0.35)]" : paiStageNow === 2 ? "border-[#9fd8ae] bg-[#eaf7ec]" : "border-[#d8c28a] bg-[#fff8e2]"}`}>
                    <div className="flex items-start gap-2.5">
                      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-black ${paiStageNow === 2 ? "border-[#1e7a3c] bg-[#2ea86a] text-white" : "border-[#7a4a00] bg-[#ffd23e] text-[#5a3a00]"}`}>
                        {paiStageNow === 2 ? "✓" : "!"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-black leading-tight">
                          Pegue {PAI_PELT_GOAL} peles de lobo
                          <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wide ${paiStageNow === 1 ? "bg-[#c98a2d] text-white" : paiStageNow === 2 ? "bg-[#2ea86a] text-white" : "bg-[#a88a5a] text-white"}`}>
                            {paiStageNow === 1 ? "Ativa" : paiStageNow === 2 ? "Concluída" : "Disponível"}
                          </span>
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a5a30]">Pai · Floresta</p>
                        <p className="mt-1 text-sm font-semibold leading-snug">
                          {paiStageNow === 0
                            ? "Ande até a borda esquerda do Vilarejo da Paz, fora do cercado, para atravessar sem portal para a Floresta e fale com o Pai."
                            : paiStageNow === 2
                              ? "Você juntou as peles de lobo e entregou para o Pai. A Floresta está mais tranquila!"
                              : (progress.paiPelts ?? 0) >= PAI_PELT_GOAL
                                ? "Peles completas! Volte ao Pai na Floresta para entregar."
                                : "Derrote os lobos espalhados pela Floresta: cada um dropa uma Pele de Lobo de verdade na sua bag. Chegar perto já começa a luta no mapa."}
                        </p>
                        {paiStageNow === 1 && (
                          <p className="mt-1 text-sm font-black text-[#7a4a00]">
                            Progresso: Peles de lobo: {Math.min(progress.paiPelts ?? 0, PAI_PELT_GOAL)}/{PAI_PELT_GOAL}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs font-bold text-[#7a5a30]">Recompensa: +{PAI_QUEST_XP} de experiência e +{PAI_QUEST_GOLD} de ouro</p>
                      </div>
                    </div>
                  </div>
                  {[
                    { title: "Trilha do Explorador", giver: "Ravi · Região Oeste", stage: raviStageNow,
                      desc: raviStageNow === 0 ? "Saia pela borda esquerda da Vila até a Região Oeste e fale com o Ravi no acampamento da entrada."
                        : raviStageNow === 2 ? "Trilha limpa e baú aberto! A Aldeia do Rio espera pela borda esquerda."
                        : "Slimes ao norte, lobos ao sul, goblins e o baú no fim da trilha a oeste. Siga as placas!",
                      prog: raviStageNow === 1 ? `Slimes: ${Math.min(progress.raviSlimes ?? 0, RAVI_SLIME_GOAL)}/${RAVI_SLIME_GOAL} · Lobos: ${Math.min(progress.raviWolves ?? 0, RAVI_WOLF_GOAL)}/${RAVI_WOLF_GOAL} · Goblins: ${Math.min(progress.raviGoblins ?? 0, RAVI_GOBLIN_GOAL)}/${RAVI_GOBLIN_GOAL} · Baú: ${progress.oesteChest ? "aberto ✓" : "fechado"}` : null,
                      reward: `+${RAVI_QUEST_XP} de experiência, +${RAVI_QUEST_GOLD} de ouro e o Colar do Explorador` },
                    { title: "Defenda a Aldeia do Rio", giver: "Mira · Aldeia do Rio", stage: miraStageNow,
                      desc: miraStageNow === 0 ? "Atravesse a borda esquerda do Oeste até a Aldeia do Rio e fale com a Mira na praça, perto do poço."
                        : miraStageNow === 2 ? "Aldeia segura! Os Campos Dourados esperam pela borda de cima."
                        : "Goblins e slimes nos arredores da aldeia (nos Campos também conta). Não esqueça o baú a nordeste!",
                      prog: miraStageNow === 1 ? `Goblins: ${Math.min(progress.miraGoblins ?? 0, MIRA_GOBLIN_GOAL)}/${MIRA_GOBLIN_GOAL} · Slimes: ${Math.min(progress.miraSlimes ?? 0, MIRA_SLIME_GOAL)}/${MIRA_SLIME_GOAL} · Baú: ${progress.aldeiaChest ? "aberto ✓" : "fechado"}` : null,
                      reward: `+${MIRA_QUEST_XP} de experiência, +${MIRA_QUEST_GOLD} de ouro e o Elmo do Explorador` },
                    { title: "O Tesouro dos Campos", giver: "Sábio Lino · Campos Dourados", stage: linoStageNow,
                      desc: linoStageNow === 0 ? "Suba aos Campos Dourados (borda de cima do Oeste ou da Aldeia) e fale com o Sábio Lino no acampamento."
                        : linoStageNow === 2 ? "Trilha completa: Oeste, Aldeia do Rio e Campos Dourados em paz!"
                        : "Esqueletos no trigo guardam o baú ao norte. Leve poções e seu melhor equipamento!",
                      prog: linoStageNow === 1 ? `Esqueletos: ${Math.min(progress.linoSkeletons ?? 0, LINO_SKELETON_GOAL)}/${LINO_SKELETON_GOAL} · Baú: ${progress.camposChest ? "aberto ✓" : "fechado"}` : null,
                      reward: `+${LINO_QUEST_XP} de experiência, +${LINO_QUEST_GOLD} de ouro e a Armadura do Explorador` },
                  ].map((q) => (
                    <div key={q.title} className={`rounded-2xl border-[3px] p-3 ${q.stage === 1 ? "border-[#0f766e] bg-[#e6f4f1] shadow-[0_4px_14px_rgba(15,118,110,0.3)]" : q.stage === 2 ? "border-[#9fd8ae] bg-[#eaf7ec]" : "border-[#d8c28a] bg-[#fff8e2]"}`}>
                      <div className="flex items-start gap-2.5">
                        <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-black ${q.stage === 2 ? "border-[#1e7a3c] bg-[#2ea86a] text-white" : "border-[#0f766e] bg-[#99e5d8] text-[#083f3a]"}`}>
                          {q.stage === 2 ? "✓" : "!"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-black leading-tight">{q.title}
                            <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wide ${q.stage === 1 ? "bg-[#0f766e] text-white" : q.stage === 2 ? "bg-[#2ea86a] text-white" : "bg-[#a88a5a] text-white"}`}>
                              {q.stage === 1 ? "Ativa" : q.stage === 2 ? "Concluída" : "Disponível"}
                            </span>
                          </p>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a5a30]">{q.giver}</p>
                          <p className="mt-1 text-sm font-semibold leading-snug">{q.desc}</p>
                          {q.prog && <p className="mt-1 text-sm font-black text-[#0f766e]">Progresso: {q.prog}</p>}
                          <p className="mt-0.5 text-xs font-bold text-[#7a5a30]">Recompensa: {q.reward}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {QUESTS.map((q, i) => {
                    const status = questStatus(progress, i);
                    const prog = status === "ativa" ? q.progressText(progress) : null;
                    return (
                      <div key={q.title}
                        className={`rounded-2xl border-[3px] p-3 ${status === "ativa" ? "border-[#c98a2d] bg-[#fff3cf] shadow-[0_4px_14px_rgba(201,138,45,0.35)]" : status === "concluida" ? "border-[#9fd8ae] bg-[#eaf7ec]" : "border-[#d8c28a] bg-[#efe3c2] opacity-75"}`}>
                        <div className="flex items-start gap-2.5">
                          <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-black ${status === "ativa" ? "border-[#7a4a00] bg-[#ffd23e] text-[#5a3a00]" : status === "concluida" ? "border-[#1e7a3c] bg-[#2ea86a] text-white" : "border-[#a88a5a] bg-[#d8c28a] text-[#7a5a30]"}`}>
                            {status === "ativa" ? "!" : status === "concluida" ? "✓" : "🔒"}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-black leading-tight">
                              {i + 1}. {q.title}
                              <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wide ${status === "ativa" ? "bg-[#c98a2d] text-white" : status === "concluida" ? "bg-[#2ea86a] text-white" : "bg-[#a88a5a] text-white"}`}>
                                {status === "ativa" ? "Ativa" : status === "concluida" ? "Concluída" : "Bloqueada"}
                              </span>
                            </p>
                            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a5a30]">{q.giver}</p>
                            <p className="mt-1 text-sm font-semibold leading-snug">
                              {status === "bloqueada" ? "Complete a missão anterior para liberar esta." : q.describe(progress)}
                            </p>
                            {prog && <p className="mt-1 text-sm font-black text-[#7a4a00]">Progresso: {prog}</p>}
                            <p className="mt-0.5 text-xs font-bold text-[#7a5a30]">Recompensa: {q.reward}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-center text-xs font-semibold text-[#7a5a30]">
                  Monstros derrotados no total: {progress.kills}{progress.bossDefeated ? " · Golem de Cristal derrotado ✓" : ""}
                </p>
              </>
            )}

            <button type="button" onClick={() => setSidePanel(null)}
              className="mt-4 w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
              Fechar e voltar ao mapa
            </button>
          </div>
        </div>
      )}

      {/* ---------- painel de pedidos (Menu > Suporte) ---------- */}
      {pedidosOpen && hero && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setPedidosOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Pedidos: pedir uma alteração no jogo"
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-4 border-b-0 border-[#0f5f5f] bg-[#f3dfae] text-[#3a2410] shadow-2xl sm:rounded-3xl sm:border-b-4">
            <div className="flex shrink-0 items-center gap-2.5 border-b-2 border-[#7ac9b8] bg-[#eafaf5] px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black leading-tight text-[#0f5f5f]">Pedidos</p>
                <p className="truncate text-xs font-bold text-[#3d7a6a]">
                  {hero.name} · Nv.{hero.level} · {AREAS[area].name}
                </p>
              </div>
              <button type="button" onClick={() => setPedidosOpen(false)} aria-label="Fechar Pedidos e voltar ao jogo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#0f5f5f] bg-[#fff8e2] text-lg font-black text-[#0f5f5f] active:scale-95">✕</button>
            </div>
            <div className="space-y-3 px-4 py-3">
              <p className="text-sm font-semibold leading-snug">
                Quer que alguma coisa mude no jogo, ou achou um defeito? Escreve aqui que o pedido chega pro Cauã com seu personagem e o lugar onde você tá.
              </p>
              <label className="sr-only" htmlFor="pedido-input">Escreva seu pedido de alteração</label>
              <textarea
                id="pedido-input"
                value={pedidoInput}
                onChange={(e) => { setPedidoInput(e.target.value.slice(0, PEDIDO_MAX_LEN)); setPedidoStatus(null); }}
                onKeyDown={(e) => { if (e.key === "Escape") setPedidosOpen(false); }}
                maxLength={PEDIDO_MAX_LEN}
                rows={4}
                placeholder="Ex.: coloca um monstro novo na floresta..."
                autoComplete="off"
                className="w-full resize-none rounded-2xl border-[3px] border-[#0f5f5f] bg-[#fff8e2] px-3.5 py-3 text-base font-semibold text-[#3a2410] outline-none placeholder:text-[#a88a5a] focus:border-[#148f8f]"
              />
              {pedidoStatus && (
                <p role="status" className={`rounded-2xl border-2 p-3 text-sm font-black leading-snug ${
                  pedidoStatus.kind === "ok"
                    ? "border-[#7ac9b8] bg-[#eafaf5] text-[#0f5f5f]"
                    : "border-[#e8a09a] bg-[#fff0ec] text-[#8a2a1e]"
                }`}>
                  {pedidoStatus.text}
                </p>
              )}
              <div className="flex items-center gap-2 pb-safe">
                <span className="text-[11px] font-bold text-[#7a5a30]">{pedidoInput.length}/{PEDIDO_MAX_LEN}</span>
                <button type="button" onClick={() => void submitPedido()}
                  disabled={pedidoSending || pedidoInput.trim().length < 3}
                  aria-label="Enviar pedido"
                  className="min-h-12 flex-1 rounded-2xl border-b-8 border-[#0f5f5f] bg-[#148f8f] px-5 text-base font-black text-white shadow active:translate-y-1 active:border-b-2 disabled:opacity-45">
                  {pedidoSending ? "Enviando..." : "Enviar pedido"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- chat global ---------- */}
      {chatOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setChatOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Chat Global"
            className="flex h-[min(74dvh,34rem)] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-4 border-b-0 border-[#8a5a2b] bg-[#f3dfae] text-[#3a2410] shadow-2xl sm:rounded-3xl sm:border-b-4">
            <div className="flex shrink-0 items-center gap-2.5 border-b-2 border-[#c9a86a] bg-[#e8d29a] px-4 py-2.5">
              <span className="shrink-0 overflow-hidden rounded-xl border-2 border-[#148f8f] bg-[#3d5a52]">
                <HeroPreviewBox width={56} height={64} size={160}><HeroSprite app={COMPANION_APP} size={160} identity="caua-jr" /></HeroPreviewBox>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black leading-tight">Chat Global</p>
                <p className="truncate text-xs font-bold text-[#7a5a30]">
                  Online: {onlineCount}
                  {onlineCount > 1
                    ? " jogadores no Vale agora"
                    : ` — só você por enquanto, e o ${COMPANION_NAME} de parceiro`}
                </p>
              </div>
              <button type="button" onClick={() => setChatOpen(false)} aria-label="Fechar chat global e voltar ao jogo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#8a5a2b] bg-[#fff8e2] text-lg font-black text-[#7a4a00] active:scale-95">✕</button>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b-2 border-[#c9a86a] bg-[#f3dfae] px-3 py-2" aria-label="Jogadores online">
              <span className="text-[11px] font-black uppercase tracking-wide text-[#7a5a30]">Online: {onlineCount}</span>
              {onlinePlayers.length === 0 && hero && (
                <span className="rounded-full border-2 border-[#7a4a00] bg-[#fff3cf] px-2 py-0.5 text-xs font-black text-[#7a4a00]">
                  ● {hero.name} Nv.{hero.level} · {AREAS[area].name} (você)
                </span>
              )}
              {onlinePlayers.map((pl) => (
                <span key={pl.id} className={`inline-flex items-center gap-1.5 rounded-full border-2 py-0.5 pl-2 pr-1 text-xs font-black ${
                  pl.id === selfIdRef.current
                    ? "border-[#7a4a00] bg-[#fff3cf] text-[#7a4a00]"
                    : "border-[#2e6fd8] bg-[#e3f0ff] text-[#1d4e89]"
                }`}>
                  {pl.id === selfIdRef.current ? (
                    <span>● {pl.name} Nv.{pl.level} · {AREAS[pl.area]?.name ?? pl.area} (você)</span>
                  ) : (
                    <button type="button"
                      onClick={() => setPersonMenu({ kind: "player", player: pl, view: "menu" })}
                      aria-label={`Abrir menu de ${pl.name}: adicionar amigo, ver perfil e casar`}
                      className="min-h-8 rounded-full px-1 text-xs font-black text-[#1d4e89] active:scale-95">
                      ● {pl.name} Nv.{pl.level} · {AREAS[pl.area]?.name ?? pl.area}
                    </button>
                  )}
                  {pl.spouseName ? ` · casado com ${pl.spouseName}` : ""}
                  {pl.id !== selfIdRef.current && (party?.members.some((mb) => mb.id === pl.id) ? (
                    <span className="rounded-full bg-[#2ea86a] px-2 py-0.5 text-[10px] font-black text-white">Grupo</span>
                  ) : (
                    <button type="button" onClick={() => void inviteToParty(pl)}
                      aria-label={`Convidar ${pl.name} para o grupo`}
                      className="min-h-8 rounded-full border-2 border-[#1e5c2e] bg-[#2ea86a] px-2.5 text-xs font-black text-white active:scale-95">
                      Convidar
                    </button>
                  ))}
                  {pl.id !== selfIdRef.current && !hero.spouse && !pl.spouseName && !outgoingProposal && (
                    <button type="button" disabled={marriageBusy}
                      onClick={() => void proposeToPlayer(pl)}
                      aria-label={`Pedir ${pl.name} em casamento: se aceitar, só o gold de vocês vira um saldo único`}
                      className="min-h-8 rounded-full border-2 border-[#a4133c] bg-[#ff8fab] px-2.5 text-xs font-black text-[#590d22] active:scale-95 disabled:opacity-50">
                      Pedir em casamento
                    </button>
                  )}
                </span>
              ))}
              {hero.spouse && (
                <span className="rounded-full border-2 border-[#a4133c] bg-[#ffe5ec] px-2 py-0.5 text-xs font-black text-[#a4133c]">
                  Cônjuge: {hero.spouse.name} · ouro e bags compartilhados
                </span>
              )}
              {outgoingProposal && (
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#a4133c] bg-[#ffe5ec] py-0.5 pl-2 pr-1 text-xs font-black text-[#a4133c]">
                  Pedido de casamento enviado, esperando resposta...
                  <button type="button" disabled={marriageBusy}
                    onClick={() => void cancelOutgoingProposal()}
                    aria-label="Cancelar pedido de casamento enviado"
                    className="min-h-8 rounded-full border-2 border-[#a4133c] bg-white px-2.5 text-xs font-black text-[#a4133c] active:scale-95 disabled:opacity-50">
                    Cancelar pedido
                  </button>
                </span>
              )}
            </div>

            <div className="flex shrink-0 gap-2 border-b-2 border-[#c9a86a] bg-[#e8d29a] px-3 pb-2.5" role="tablist" aria-label="Abas do chat global">
              <button type="button" role="tab" aria-selected={chatTab === "conversa"}
                onClick={() => setChatTab("conversa")}
                className={`min-h-11 flex-1 rounded-2xl border-[3px] px-3 text-base font-black active:scale-[0.98] ${
                  chatTab === "conversa"
                    ? "border-[#7a4a00] bg-[#c98a2d] text-white"
                    : "border-[#c9a86a] bg-[#fff8e2] text-[#7a4a00]"
                }`}>
                Conversa
              </button>
              <button type="button" role="tab" aria-selected={chatTab === "amigos"}
                aria-label={incomingFriendRequests.length > 0
                  ? `Amigos, ${incomingFriendRequests.length} pedido${incomingFriendRequests.length > 1 ? "s" : ""} de amizade esperando`
                  : "Amigos"}
                onClick={() => setChatTab("amigos")}
                className={`relative min-h-11 flex-1 rounded-2xl border-[3px] px-3 text-base font-black active:scale-[0.98] ${
                  chatTab === "amigos"
                    ? "border-[#1d4e89] bg-[#2e6fd8] text-white"
                    : "border-[#9ecbff] bg-[#e3f0ff] text-[#1d4e89]"
                }`}>
                Amigos
                {incomingFriendRequests.length > 0 && (
                  <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#5a3a00] bg-[#ff4757] px-1 text-[11px] font-black text-white shadow">{incomingFriendRequests.length}</span>
                )}
              </button>
              <button type="button" role="tab" aria-selected={chatTab === "pedidos"}
                aria-label={pendingRequests > 0 ? `Pedidos, ${pendingRequests} pendente${pendingRequests > 1 ? "s" : ""}` : "Pedidos"}
                onClick={() => { setChatTab("pedidos"); void loadChangeRequests(); }}
                className={`relative min-h-11 flex-1 rounded-2xl border-[3px] px-3 text-base font-black active:scale-[0.98] ${
                  chatTab === "pedidos"
                    ? "border-[#0f5f5f] bg-[#148f8f] text-white"
                    : "border-[#7ac9b8] bg-[#eafaf5] text-[#0f5f5f]"
                }`}>
                Pedidos
                {pendingRequests > 0 && (
                  <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#5a3a00] bg-[#ff4757] px-1 text-[11px] font-black text-white shadow">{pendingRequests}</span>
                )}
              </button>
            </div>

            {chatTab === "pedidos" ? (
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-label="Pedidos de alteração" aria-live="polite">
                <p className="rounded-2xl border-2 border-[#7ac9b8] bg-[#eafaf5] p-3 text-sm font-semibold leading-snug text-[#0f5f5f]">
                  Pra pedir uma alteração de dentro do jogo, usa o <b>Menu &gt; Suporte</b> ou escreve na conversa começando com <b>“pedido:”</b> — por exemplo: <b>pedido: remova tal coisa</b>. O {COMPANION_NAME} anota aqui com o lugar onde você estava, e altera o jogo quando você chamar ele no Muse.
                </p>
                {requestsLoading && changeRequests.length === 0 ? (
                  <p className="p-4 text-center text-sm font-bold text-[#7a5a30]">Carregando pedidos...</p>
                ) : requestsError ? (
                  <p className="rounded-2xl border-2 border-dashed border-[#c0392b] bg-[#fff0ec] p-4 text-center text-sm font-semibold text-[#8a2a1e]">{requestsError}</p>
                ) : changeRequests.length === 0 ? (
                  <p className="rounded-2xl border-2 border-dashed border-[#c9a86a] bg-[#fff8e2] p-4 text-center text-sm font-semibold text-[#7a5a30]">
                  Nenhum pedido ainda neste aparelho. Manda pelo Menu &gt; Suporte ou escreve pedido: na conversa!
                  </p>
                ) : changeRequests.map((r) => (
                  <article key={r.id} className={`rounded-2xl border-2 p-3 shadow-sm ${
                    r.status === "pendente" ? "border-[#c98a2d] bg-[#fff8e2]" : "border-[#7ac9b8] bg-[#eafaf5]"
                  }`}>
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 break-words text-[15px] font-bold leading-snug">{r.text}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-white ${
                        r.status === "pendente" ? "bg-[#c98a2d]" : "bg-[#148f8f]"
                      }`}>
                        {r.status === "pendente" ? "Pendente" : "Concluído"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#7a5a30]">
                      {formatRequestDate(r.createdAt)} · {r.areaName} · posição aprox. ({r.posX}, {r.posY}) · {r.heroName} Nv.{r.heroLevel}
                      <br />Missão: {r.objective}
                      {r.status === "concluido" && r.completedAt ? <><br />Feito em {formatRequestDate(r.completedAt)}</> : null}
                    </p>
                    {r.status === "pendente" && (
                      <button type="button" onClick={() => void deleteChangeRequest(r.id)}
                        aria-label={`Apagar pedido: ${r.text}`}
                        className="mt-2 min-h-10 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95">
                        Apagar pedido
                      </button>
                    )}
                  </article>
                ))}
              </div>
            ) : chatTab === "amigos" ? (
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-label="Lista de amigos" aria-live="polite">
                {incomingFriendRequests.map((req) => (
                  <div key={req.id} className="flex items-center gap-2 rounded-2xl border-2 border-[#2e6fd8] bg-[#e3f0ff] p-3">
                    <p className="min-w-0 flex-1 text-[15px] font-bold leading-snug">
                      <b>{req.fromName}</b> quer ser seu amigo
                    </p>
                    <button type="button" disabled={friendBusy}
                      onClick={() => void respondFriend(req, false)}
                      aria-label={`Recusar pedido de amizade de ${req.fromName}`}
                      className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                      Recusar
                    </button>
                    <button type="button" disabled={friendBusy}
                      onClick={() => void respondFriend(req, true)}
                      aria-label={`Aceitar pedido de amizade de ${req.fromName}`}
                      className="min-h-11 shrink-0 rounded-xl border-b-4 border-[#1e5c2e] bg-[#2ea86a] px-3 text-sm font-black text-white active:translate-y-0.5 disabled:opacity-50">
                      Aceitar
                    </button>
                  </div>
                ))}
                {outgoingFriendRequests.map((req) => (
                  <div key={req.id} className="flex items-center gap-2 rounded-2xl border-2 border-[#c9a86a] bg-[#fff3cf] p-3">
                    <p className="min-w-0 flex-1 text-[15px] font-bold leading-snug">
                      Pedido enviado para <b>{req.toName}</b>, esperando resposta
                    </p>
                    <button type="button" disabled={friendBusy}
                      onClick={() => void cancelFriend(req)}
                      aria-label={`Cancelar pedido de amizade para ${req.toName}`}
                      className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                      Cancelar
                    </button>
                  </div>
                ))}
                {friends.map((friend) => {
                  const online = onlinePlayers.find((p) => p.id === friend.playerId);
                  return (
                    <div key={friend.id} className="flex items-center gap-2 rounded-2xl border-2 border-[#9fd8ae] bg-[#eaf7ec] p-3">
                      <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border-2 border-[#1e5c2e] ${friend.online ? "bg-[#2ea86a]" : "bg-[#c9c9c9]"}`} />
                      <p className="min-w-0 flex-1 leading-snug">
                        <span className="block truncate text-[15px] font-black">{friend.name}</span>
                        <span className="block truncate text-xs font-bold text-[#7a5a30]">
                          {friend.online
                            ? `Online · Nv.${friend.level ?? "?"}${friend.vocation ? ` · ${VOCATIONS[friend.vocation as Vocation]?.label ?? friend.vocation}` : ""}${friend.area ? ` · ${AREAS[friend.area as AreaId]?.name ?? friend.area}` : ""}`
                            : "Offline agora"}
                          {friend.spouseName ? ` · casado com ${friend.spouseName}` : ""}
                        </span>
                      </p>
                      {online && (
                        <button type="button"
                          onClick={() => setPersonMenu({ kind: "player", player: online, view: "perfil" })}
                          aria-label={`Ver perfil de ${friend.name}`}
                          className="min-h-11 shrink-0 rounded-xl border-2 border-[#2e6fd8] bg-white px-3 text-sm font-black text-[#1d4e89] active:scale-95">
                          Perfil
                        </button>
                      )}
                      <button type="button" disabled={friendBusy}
                        onClick={() => void unfriendPlayer(friend)}
                        aria-label={`Desfazer amizade com ${friend.name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                        Desfazer
                      </button>
                    </div>
                  );
                })}
                {(hero.npcFriends ?? []).map((npcId) => {
                  const npc = NPCS.find((n) => n.id === npcId);
                  if (!npc) return null;
                  return (
                    <div key={npcId} className="flex items-center gap-2 rounded-2xl border-2 border-[#9fd8ae] bg-[#eaf7ec] p-3">
                      <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full border-2 border-[#1e5c2e] bg-[#2ea86a]" />
                      <p className="min-w-0 flex-1 leading-snug">
                        <span className="block truncate text-[15px] font-black">{npc.name}</span>
                        <span className="block truncate text-xs font-bold text-[#7a5a30]">
                          {npc.role} · {AREAS[npc.area ?? "vila"].name}
                        </span>
                      </p>
                      <button type="button"
                        onClick={() => setPersonMenu({ kind: "npc", npc, view: "perfil" })}
                        aria-label={`Ver perfil de ${npc.name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#2e6fd8] bg-white px-3 text-sm font-black text-[#1d4e89] active:scale-95">
                        Perfil
                      </button>
                      <button type="button"
                        onClick={() => toggleNpcFriend(npc)}
                        aria-label={`Desfazer amizade com ${npc.name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95">
                        Desfazer
                      </button>
                    </div>
                  );
                })}
                {friends.length === 0 && (hero.npcFriends ?? []).length === 0 &&
                  incomingFriendRequests.length === 0 && outgoingFriendRequests.length === 0 && (
                  <p className="rounded-2xl border-2 border-dashed border-[#c9a86a] bg-[#fff8e2] p-4 text-center text-sm font-semibold text-[#7a5a30]">
                    Nenhum amigo ainda, cara. Toca em cima de um jogador online ou de um NPC no mapa e escolhe <b>Adicionar amigo</b> no menu que abre!
                  </p>
                )}
              </div>
            ) : (
            <>
            <div ref={chatScrollRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-label="Histórico do chat global" aria-live="polite">
              {chatMessages.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-[#c9a86a] bg-[#fff8e2] p-4 text-center text-sm font-semibold text-[#7a5a30]">
                  Nenhuma mensagem ainda. Manda um oi pro {COMPANION_NAME} — sua mensagem aparece num balãozinho acima do seu herói no mapa! E pra pedir uma alteração, escreve <b>“pedido: remova tal coisa”</b> que ele anota na aba Pedidos.
                </p>
              ) : chatMessages.map((m) => (
                <div key={m.id} className={`flex ${m.author === "hero" ? "justify-end" : "justify-start"}`}>
                  <p className={`max-w-[86%] break-words rounded-2xl border-2 px-3 py-2 text-[15px] font-semibold leading-snug shadow-sm ${
                    m.author === "hero"
                      ? "border-[#c98a2d] bg-[#fff3cf]"
                      : m.author === "player"
                        ? "border-[#2e6fd8] bg-[#e3f0ff]"
                        : "border-[#7ac9b8] bg-[#eafaf5]"
                  }`}>
                    <b className={m.author === "hero" ? "text-[#7a4a00]" : m.author === "player" ? "text-[#1d4e89]" : "text-[#0f5f5f]"}>{m.name}: </b>
                    {m.text}
                  </p>
                </div>
              ))}
            </div>

            <form
              className="flex shrink-0 items-end gap-2 border-t-2 border-[#c9a86a] bg-[#e8d29a] px-3 py-2.5 pb-safe"
              onSubmit={(e) => { e.preventDefault(); sendChat(); }}
            >
              <label className="sr-only" htmlFor="chat-global-input">Escreva sua mensagem no chat global</label>
              <input
                id="chat-global-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value.slice(0, CHAT_MAX_LEN))}
                onKeyDown={(e) => { if (e.key === "Escape") setChatOpen(false); }}
                maxLength={CHAT_MAX_LEN}
                placeholder={onlinePlayers.length > 1 ? "Fala com quem tá online..." : `Fala com o ${COMPANION_NAME}...`}
                autoComplete="off"
                enterKeyHint="send"
                className="min-h-12 min-w-0 flex-1 rounded-2xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-3.5 text-base font-semibold text-[#3a2410] outline-none placeholder:text-[#a88a5a] focus:border-[#c98a2d]"
              />
              <button type="submit" disabled={!chatInput.trim()}
                aria-label="Enviar mensagem"
                className="min-h-12 shrink-0 rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-5 text-base font-black text-white shadow active:translate-y-1 active:border-b-2 disabled:opacity-45">
                Enviar
              </button>
            </form>
            <p className="shrink-0 bg-[#e8d29a] px-3 pb-2 text-[11px] font-bold text-[#7a5a30]">
              Pra pedir alteração: <b>pedido: remova tal coisa</b>
              <span className="float-right">{chatInput.length}/{CHAT_MAX_LEN}</span>
            </p>
            </>
            )}
          </div>
        </div>
      )}

      {/* ---------- avisos antes de descer ao Calabouço ----------
          Dois em sequência, com Sim/Não (pedido de Cauã): o
          primeiro avisa do nível baixo, o segundo do tesouro
          cobiçado e do guardião que defende. Não cancela em
          qualquer um dos dois; só o segundo Sim desce. Toda
          tentativa nova na escada pede os dois de novo. */}
      {calaboucoConfirm > 0 && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center">
          <div role="dialog" aria-modal="true" aria-label="Aviso antes de entrar no calabouço"
            className="w-full max-w-md rounded-3xl border-4 border-[#5b2a86] bg-[#1d1428] p-5 text-center text-[#f3e8ff] shadow-2xl">
            <p className="text-lg font-black tracking-wide text-[#c77dff]">Calabouço</p>
            <p className="mt-3 rounded-2xl border-2 border-[#5b2a86] bg-[#120b1c] p-4 text-[15px] font-semibold leading-relaxed">
              {calaboucoConfirm === 1
                ? "Você deseja entrar no calabouço? Seu nível é muito baixo."
                : "Se você entrar nesse calabouço, tem um tesouro muito cobiçado pelos aventureiros, porém tem um guardião que defende esse tesouro. Você deseja entrar no calabouço?"}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button"
                aria-label="Não, não entrar no calabouço"
                onClick={() => setCalaboucoConfirm(0)}
                className="rounded-2xl border-[3px] border-[#5b2a86] bg-[#2b1b40] px-4 py-3.5 text-base font-black text-[#e3c6ff] active:translate-y-1">
                Não
              </button>
              <button type="button"
                aria-label="Sim, entrar no calabouço"
                onClick={() => {
                  if (calaboucoConfirm === 1) {
                    setCalaboucoConfirm(2);
                    playSound(520);
                  } else {
                    setCalaboucoConfirm(0);
                    enterCalabouco();
                  }
                }}
                className="rounded-2xl border-b-8 border-[#3b1470] bg-[#7b2dbe] px-4 py-3.5 text-base font-black text-white active:translate-y-1 active:border-b-2">
                Sim
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- menu ao tocar em alguém: amigo e perfil ----------
          Folha embaixo no celular (fecha no X, tocando fora ou no
          Fechar), cartão no meio em tela maior. Perfil mostra só
          dado real: jogador vem da presença (nível, classe, área,
          vida, cônjuge, equipamentos vestidos); NPC vem da
          definição dele (papel, região, classe). Casar só aparece
          para jogador online; NPC não tem essa opção. Sem
          coração, como Cauã pediu. */}
      {personMenu && (() => {
        const menu = personMenu;
        const player = menu.kind === "player"
          ? onlinePlayers.find((p) => p.id === menu.player.id) ?? menu.player
          : null;
        const npc = menu.kind === "npc" ? menu.npc : null;
        const name = player?.name ?? npc?.name ?? "";
        const vocationLabel = player
          ? VOCATIONS[player.vocation]?.label ?? player.vocation
          : npc ? VOCATIONS[npc.appearance.vocation].label : "";
        const friend = player
          ? friends.find((f) => f.playerId === player.id)
          : undefined;
        const npcIsFriend = npc
          ? (hero.npcFriends ?? []).includes(npc.id)
          : false;
        const isFriend = !!friend || npcIsFriend;
        const incomingFrom = player
          ? incomingFriendRequests.find((r) => r.fromId === player.id)
          : undefined;
        const outgoingTo = player
          ? outgoingFriendRequests.find((r) => r.toId === player.id)
          : undefined;
        const isSpouse = !!player && hero.spouse?.kind === "player" &&
          hero.spouse.partnerId === player.id;
        const subtitle = player
          ? `Nv.${player.level} · ${vocationLabel} · ${AREAS[player.area]?.name ?? player.area}`
          : npc?.role ?? "";
        const spouseLine = isSpouse
          ? `Cônjuge de ${hero.name}`
          : player?.spouseName
            ? `Cônjuge de ${player.spouseName}`
            : "";
        const profileRows: [string, string][] = player
          ? [
              ["Nível", String(player.level)],
              ["Classe", vocationLabel],
              ["Onde está", AREAS[player.area]?.name ?? player.area],
              ...(player.hp != null && player.maxHp != null
                ? [["Vida", `${player.hp}/${player.maxHp}`] as [string, string]]
                : []),
              ["Cônjuge", player.spouseName || "Solteiro"],
              ["Amizade", friend
                ? "Amigos"
                : incomingFrom
                  ? "Pedido de amizade recebido"
                  : outgoingTo
                    ? "Pedido de amizade enviado"
                    : "Não são amigos ainda"],
              ...(player.mounted
                ? [["Montaria", "Raposa de Fogo"] as [string, string]]
                : []),
            ]
          : npc
            ? [
                ["Papel", npc.role],
                ["Onde mora", AREAS[npc.area ?? "vila"].name],
                ["Classe", vocationLabel],
                ["Amizade", npcIsFriend ? "Amigos" : "Não são amigos ainda"],
              ]
            : [];
        const equippedRows = player
          ? (Object.keys(SLOT_LABEL) as EquipSlot[]).map((slot) => ({
              slot,
              def: equipById(player.equipped?.[slot]),
            }))
          : [];
        const optionClass = "flex min-h-14 w-full items-center gap-3 rounded-2xl border-[3px] px-4 py-2.5 text-left active:scale-[0.99] disabled:opacity-60";
        return (
          <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/45 p-3 pb-safe sm:items-center"
            /* fecha tocando fora no pointerdown, não no click: o
               menu abre no pointerdown do toque na pessoa e o
               click desse mesmo toque cairia neste fundo e
               fecharia o menu na hora */
            onPointerDown={(e) => { if (e.target === e.currentTarget) setPersonMenu(null); }}>
            <div role="dialog" aria-modal="true"
              aria-label={menu.view === "perfil" ? `Perfil de ${name}` : `Menu de ${name}`}
              className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] text-[#3a2410] shadow-2xl">
              <div className="flex items-center gap-3 border-b-2 border-[#c9a86a] bg-[#e8d29a] px-4 py-3">
                <span className="shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#8a5a2b] bg-[#8d929c]">
                  {player ? (
                    <HeroPreviewBox width={56} height={64} size={160}>
                      <HeroSprite app={playableAppearance(player)} size={160}
                        equipped={player.equipped as Record<EquipSlot, string | null>} />
                    </HeroPreviewBox>
                  ) : npc && ["lina", "tom", "mika", "anciao", "moca", "pai", "tobe", "lino"].includes(npc.id) ? (
                    <NpcPortrait id={npc.id as NpcArtId} size={64} />
                  ) : npc ? (
                    <HeroPreviewBox width={56} height={64} size={160}>
                      <HeroSprite app={npc.appearance} size={160}
                        beard={!!npc.beard} apron={!!npc.apron} small={!!npc.small} />
                    </HeroPreviewBox>
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xl font-black leading-tight">{name}</p>
                  <p className="truncate text-sm font-bold text-[#7a5a30]">{subtitle}</p>
                  {spouseLine && (
                    <p className="truncate text-sm font-black text-[#a4133c]">{spouseLine}</p>
                  )}
                  {isFriend && !isSpouse && (
                    <p className="text-sm font-black text-[#1e7a3c]">Seu amigo</p>
                  )}
                </div>
                <button type="button" onClick={() => setPersonMenu(null)}
                  aria-label={`Fechar menu de ${name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] border-[#8a5a2b] bg-[#fff8e2] text-lg font-black text-[#7a4a00] active:scale-95">✕</button>
              </div>

              {menu.view === "perfil" ? (
                <div className="px-4 py-3">
                  <dl className="space-y-1.5">
                    {profileRows.map(([label, value]) => (
                      <div key={label} className="flex items-baseline justify-between gap-3 rounded-xl bg-[#fff8e2] px-3 py-2">
                        <dt className="shrink-0 text-xs font-black uppercase tracking-wide text-[#7a5a30]">{label}</dt>
                        <dd className="min-w-0 truncate text-right font-black">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {player && (
                    <>
                      <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#7a4a00]">
                        Equipamentos vestidos
                      </p>
                      <ul className="mt-1.5 space-y-1.5">
                        {equippedRows.map(({ slot, def }) => (
                          <li key={slot} className="flex items-center gap-2.5 rounded-xl bg-[#fff8e2] px-3 py-1.5">
                            {def
                              ? <span className="rounded-lg border-2 bg-[#2b2118] p-1" style={{ borderColor: rarityOf(def).color }}><ItemIcon kind={def.icon} size={28} /></span>
                              : <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8d29a] font-black text-[#a88a5a]">—</span>}
                            <span className="min-w-0 flex-1 truncate font-bold"
                              style={def ? { color: rarityOf(def).text } : undefined}>{def?.name ?? "Nada equipado"}</span>
                            {def && <RarityBadge rarity={def.rarity} />}
                            <span className="shrink-0 text-xs font-black uppercase tracking-wide text-[#7a5a30]">{SLOT_LABEL[slot]}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-3 pb-1">
                    <button type="button"
                      onClick={() => setPersonMenu({ ...menu, view: "menu" })}
                      aria-label={`Voltar às opções de ${name}`}
                      className="min-h-12 rounded-2xl border-[3px] border-[#8a5a2b] bg-[#fff8e2] px-4 text-base font-black text-[#7a4a00] active:scale-[0.98]">
                      Voltar
                    </button>
                    <button type="button" onClick={() => setPersonMenu(null)}
                      aria-label={`Fechar perfil de ${name} e voltar ao mapa`}
                      className="min-h-12 rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-4 text-base font-black text-white active:translate-y-1 active:border-b-2">
                      Fechar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 px-4 py-3">
                  {npc && (
                    <button type="button" onClick={() => talkToNpcFromMenu(npc)}
                      aria-label={npc.id === "lina" ? "Abrir a loja da Lina" : `Conversar com ${npc.name}`}
                      className={`${optionClass} border-[#c9a86a] bg-[#fff8e2]`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-black">{npc.id === "lina" ? "Loja" : "Conversar"}</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">
                          {npc.id === "lina" ? "Poção, descanso, armas e armaduras" : "Falar com ele aqui no mapa"}
                        </span>
                      </span>
                    </button>
                  )}

                  {friend ? (
                    <div className={`${optionClass} border-[#9fd8ae] bg-[#eaf7ec]`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-black text-[#1e7a3c]">Amigos</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">Vocês já são amigos</span>
                      </span>
                      <button type="button" disabled={friendBusy}
                        onClick={() => void unfriendPlayer(friend)}
                        aria-label={`Desfazer amizade com ${name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                        Desfazer
                      </button>
                    </div>
                  ) : incomingFrom ? (
                    <div className={`${optionClass} border-[#2e6fd8] bg-[#e3f0ff]`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-black text-[#1d4e89]">Pedido de amizade</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">{name} quer ser seu amigo</span>
                      </span>
                      <button type="button" disabled={friendBusy}
                        onClick={() => void respondFriend(incomingFrom, false)}
                        aria-label={`Recusar pedido de amizade de ${name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                        Recusar
                      </button>
                      <button type="button" disabled={friendBusy}
                        onClick={() => void respondFriend(incomingFrom, true)}
                        aria-label={`Aceitar pedido de amizade de ${name}`}
                        className="min-h-11 shrink-0 rounded-xl border-b-4 border-[#1e5c2e] bg-[#2ea86a] px-3 text-sm font-black text-white active:translate-y-0.5 disabled:opacity-50">
                        Aceitar
                      </button>
                    </div>
                  ) : outgoingTo ? (
                    <div className={`${optionClass} border-[#c9a86a] bg-[#fff3cf]`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-black">Pedido enviado</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">Esperando {name} aceitar</span>
                      </span>
                      <button type="button" disabled={friendBusy}
                        onClick={() => void cancelFriend(outgoingTo)}
                        aria-label={`Cancelar pedido de amizade para ${name}`}
                        className="min-h-11 shrink-0 rounded-xl border-2 border-[#c0392b] bg-[#fff0ec] px-3 text-sm font-black text-[#8a2a1e] active:scale-95 disabled:opacity-50">
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button type="button" disabled={friendBusy}
                      onClick={() => {
                        if (player) void addFriendPlayer(player);
                        else if (npc) toggleNpcFriend(npc);
                      }}
                      aria-label={npcIsFriend
                        ? `Desfazer amizade com ${name}`
                        : `Adicionar ${name} como amigo`}
                      className={`${optionClass} ${npcIsFriend
                        ? "border-[#9fd8ae] bg-[#eaf7ec]"
                        : "border-[#2e6fd8] bg-[#e3f0ff]"}`}>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-base font-black ${npcIsFriend ? "text-[#1e7a3c]" : "text-[#1d4e89]"}`}>
                          {npcIsFriend ? "Amigos" : "Adicionar amigo"}
                        </span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">
                          {npcIsFriend
                            ? "Vocês já são amigos — tocar desfaz a amizade"
                            : player
                              ? "Manda um pedido; a pessoa precisa aceitar"
                              : "Vocês viram amigos na hora"}
                        </span>
                      </span>
                    </button>
                  )}

                  <button type="button"
                    onClick={() => setPersonMenu({ ...menu, view: "perfil" })}
                    aria-label={`Ver perfil de ${name}`}
                    className={`${optionClass} border-[#c9a86a] bg-[#fff8e2]`}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-black">Ver perfil</span>
                      <span className="block text-xs font-semibold text-[#7a5a30]">
                        {player ? "Nível, classe, onde está e equipamentos" : "Papel, região e classe"}
                      </span>
                    </span>
                  </button>

                  {isSpouse ? (
                    <div className={`${optionClass} border-[#a4133c] bg-[#ffe5ec]`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-black text-[#a4133c]">Cônjuge</span>
                        <span className="block text-xs font-semibold text-[#7a5a30]">
                          Vocês dividem o ouro e as bags. Divórcio em Herói &gt; Status.
                        </span>
                      </span>
                    </div>
                  ) : player && (
                    hero.spouse ? (
                      <div className={`${optionClass} border-[#c9a86a] bg-[#efe3c2] opacity-75`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black">Casar</span>
                          <span className="block text-xs font-semibold text-[#7a5a30]">
                            Você já é casado com {hero.spouse.name}. Para casar de novo, primeiro se divorcia em Herói &gt; Status.
                          </span>
                        </span>
                      </div>
                    ) : player.spouseName ? (
                      <div className={`${optionClass} border-[#c9a86a] bg-[#efe3c2] opacity-75`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black">Casar</span>
                          <span className="block text-xs font-semibold text-[#7a5a30]">
                            {name} já é casado com {player.spouseName}.
                          </span>
                        </span>
                      </div>
                    ) : outgoingProposal ? (
                      <div className={`${optionClass} border-[#a4133c] bg-[#ffe5ec]`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black text-[#a4133c]">Pedido de casamento enviado</span>
                          <span className="block text-xs font-semibold text-[#7a5a30]">Esperando resposta</span>
                        </span>
                        <button type="button" disabled={marriageBusy}
                          onClick={() => void cancelOutgoingProposal()}
                          aria-label="Cancelar pedido de casamento enviado"
                          className="min-h-11 shrink-0 rounded-xl border-2 border-[#a4133c] bg-white px-3 text-sm font-black text-[#a4133c] active:scale-95 disabled:opacity-50">
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button type="button" disabled={marriageBusy}
                        onClick={() => {
                          setPersonMenu(null);
                          setChatOpen(false);
                          void proposeToPlayer(player);
                        }}
                        aria-label={`Casar com ${name}: pedir em casamento, só o gold de vocês vira um saldo único`}
                        className={`${optionClass} border-[#a4133c] bg-[#ffe5ec]`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black text-[#a4133c]">Casar</span>
                          <span className="block text-xs font-semibold text-[#7a5a30]">
                            Pedir em casamento: só o gold vira um saldo único
                          </span>
                        </span>
                      </button>
                    )
                  )}

                  <button type="button" onClick={() => setPersonMenu(null)}
                    aria-label={`Fechar menu de ${name} e voltar ao mapa`}
                    className="min-h-12 w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-4 text-base font-black text-white active:translate-y-1 active:border-b-2">
                    Fechar
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ---------- amizade: pedido recebido de jogador online ---------- */}
      {friendModalRequest && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center">
          <div role="dialog" aria-modal="true" aria-label={`Pedido de amizade de ${friendModalRequest.fromName}`}
            className="w-full max-w-md rounded-3xl border-4 border-[#2e6fd8] bg-[#0d2138] p-5 text-center text-[#e3f0ff] shadow-2xl">
            <p className="text-lg font-black tracking-wide text-[#9ecbff]">Pedido de amizade</p>
            <p className="mt-3 rounded-2xl border-2 border-[#2e6fd8] bg-[#081627] p-4 text-[15px] font-semibold leading-relaxed">
              <b>{friendModalRequest.fromName}</b> quer ser seu amigo!
              <br /><br />
              Aceitando, vocês aparecem na lista de amigos um do outro (Chat Global &gt; Amigos), com quem está online e onde está.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <button type="button" disabled={friendBusy}
                aria-label={`Recusar pedido de amizade de ${friendModalRequest.fromName}`}
                onClick={() => void respondFriend(friendModalRequest, false)}
                className="min-h-12 rounded-2xl border-[3px] border-[#2e6fd8] bg-[#12315c] px-2 text-base font-black text-[#9ecbff] active:translate-y-1 disabled:opacity-50">
                Recusar
              </button>
              <button type="button"
                aria-label="Responder o pedido de amizade depois, em Chat Global, Amigos"
                onClick={() => setDismissedFriendRequestIds((ids) => [...ids, friendModalRequest.id])}
                className="min-h-12 rounded-2xl border-[3px] border-[#2e6fd8] bg-[#12315c] px-2 text-base font-black text-[#9ecbff] active:translate-y-1">
                Agora não
              </button>
              <button type="button" disabled={friendBusy}
                aria-label={`Aceitar pedido de amizade de ${friendModalRequest.fromName}`}
                onClick={() => void respondFriend(friendModalRequest, true)}
                className="min-h-12 rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-2 text-base font-black text-white active:translate-y-1 active:border-b-2 disabled:opacity-50">
                Aceitar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- casamento: pedido recebido de jogador online ---------- */}
      {incomingProposal && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center">
          <div role="dialog" aria-modal="true" aria-label={`Pedido de casamento de ${incomingProposal.fromName}`}
            className="w-full max-w-md rounded-3xl border-4 border-[#a4133c] bg-[#2b0a16] p-5 text-center text-[#ffe5ec] shadow-2xl">
            <p className="text-lg font-black tracking-wide text-[#ffb3c8]">Pedido de casamento</p>
            <p className="mt-3 rounded-2xl border-2 border-[#a4133c] bg-[#1d060f] p-4 text-[15px] font-semibold leading-relaxed">
              <b>{incomingProposal.fromName}</b> pediu você em casamento!
              <br /><br />
              Se aceitar, só o gold de vocês dois vira <b>um saldo único</b>, somando tudo sem perder nada. O que um ganhar ou gastar de gold vale para os dois. O inventário continua separado, de cada um. Se um dia divorciar, só o gold divide meio a meio.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" disabled={marriageBusy}
                aria-label={`Recusar pedido de casamento de ${incomingProposal.fromName}`}
                onClick={() => void respondToProposal(false)}
                className="min-h-12 rounded-2xl border-[3px] border-[#a4133c] bg-[#3d0f20] px-4 text-base font-black text-[#ffb3c8] active:translate-y-1 disabled:opacity-50">
                Recusar
              </button>
              <button type="button" disabled={marriageBusy}
                aria-label={`Aceitar pedido de casamento de ${incomingProposal.fromName} e juntar só o gold dos dois`}
                onClick={() => void respondToProposal(true)}
                className="min-h-12 rounded-2xl border-b-8 border-[#590d22] bg-[#c9184a] px-4 text-base font-black text-white active:translate-y-1 active:border-b-2 disabled:opacity-50">
                Aceitar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- casamento: juntando os inventários dos dois ---------- */}
      {pendingMerge && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center">
          <div role="dialog" aria-modal="true" aria-label={`Casando com ${pendingMerge.partnerName}`}
            className="w-full max-w-md rounded-3xl border-4 border-[#a4133c] bg-[#2b0a16] p-5 text-center text-[#ffe5ec] shadow-2xl">
            <p className="text-lg font-black tracking-wide text-[#ffb3c8]">Casando com {pendingMerge.partnerName}...</p>
            <p className="mt-3 rounded-2xl border-2 border-[#a4133c] bg-[#1d060f] p-4 text-[15px] font-semibold leading-relaxed">
              Juntando o gold dos dois num saldo único. Espera o outro aparelho responder — não fecha o jogo agora.
            </p>
            <button type="button"
              aria-label="Cancelar casamento antes de juntar os inventários"
              onClick={() => {
                const identity = marriageIdentityNow();
                if (!identity) return;
                void divorceMarriage({ ...identity, marriageId: pendingMerge.id })
                  .then((state) => adoptMarriageState(state));
              }}
              className="mt-4 min-h-12 w-full rounded-2xl border-[3px] border-[#a4133c] bg-[#3d0f20] px-4 text-base font-black text-[#ffb3c8] active:translate-y-1">
              Cancelar casamento
            </button>
          </div>
        </div>
      )}

      {/* ---------- casamento: confirmar divórcio ---------- */}
      {divorceConfirm && hero.spouse && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 p-3 pb-safe sm:items-center">
          <div role="dialog" aria-modal="true" aria-label={`Confirmar divórcio de ${hero.spouse.name}`}
            className="w-full max-w-md rounded-3xl border-4 border-[#a4133c] bg-[#2b0a16] p-5 text-center text-[#ffe5ec] shadow-2xl">
            <p className="text-lg font-black tracking-wide text-[#ffb3c8]">Divorciar de {hero.spouse.name}?</p>
            <p className="mt-3 rounded-2xl border-2 border-[#a4133c] bg-[#1d060f] p-4 text-[15px] font-semibold leading-relaxed">
              Só o gold compartilhado ({hero.gold} de ouro no saldo) será dividido <b>meio a meio</b>: cada um fica com a sua metade, sem duplicar nada. Se sobrar 1 de ouro, fica com {hero.spouse.name}. O inventário sempre foi de cada um e não muda.
              {` A parte de ${hero.spouse.name} fica guardada e chega quando abrir o jogo, mesmo se estiver offline agora.`}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" disabled={marriageBusy}
                aria-label="Não divorciar, continuar casado"
                onClick={() => setDivorceConfirm(false)}
                className="min-h-12 rounded-2xl border-[3px] border-[#a4133c] bg-[#3d0f20] px-4 text-base font-black text-[#ffb3c8] active:translate-y-1 disabled:opacity-50">
                Continuar casado
              </button>
              <button type="button" disabled={marriageBusy}
                aria-label={`Confirmar divórcio de ${hero.spouse.name} e dividir só o gold meio a meio`}
                onClick={() => void confirmDivorce()}
                className="min-h-12 rounded-2xl border-b-8 border-[#590d22] bg-[#c9184a] px-4 text-base font-black text-white active:translate-y-1 active:border-b-2 disabled:opacity-50">
                Divorciar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- diálogo ----------
          Janela grande no fluxo do vídeo de referência (sem
          copiar nomes/textos): nome no topo, X dourado, texto
          no centro e opções em lista embaixo. Conversar avança
          a conversa; a opção da quest (Sim/entregar) só aparece
          na última fala e só ela aceita/entrega; Despedida! e
          o X encerram a qualquer momento sem aceitar missão. */}
      {dialogue && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-3 pb-safe">
          <div className="flex h-[min(84dvh,700px)] w-full max-w-lg flex-col overflow-hidden rounded-lg border-2 border-[#8a6d3b] bg-[#2e2a22] text-[#f5efe0] shadow-2xl">
            <div className="relative flex shrink-0 items-center gap-2 border-b-2 border-[#8a6d3b] bg-[#1f1d1a] px-3 py-2.5">
              {dialogue.npc && (
                <span className="shrink-0 overflow-hidden rounded-md border border-[#8a6d3b] bg-[#8d929c]">
                  {["lina", "tom", "mika", "anciao", "moca", "pai", "tobe", "lino"].includes(dialogue.npc.id)
                    ? <NpcPortrait id={dialogue.npc.id as NpcArtId} size={44} />
                    : <HeroPreviewBox width={40} height={44} size={130}><HeroSprite app={dialogue.npc.appearance} size={130} beard={!!dialogue.npc.beard} apron={!!dialogue.npc.apron} small={!!dialogue.npc.small} /></HeroPreviewBox>}
                </span>
              )}
              {dialogue.companion && (
                <span className="shrink-0 overflow-hidden rounded-md border border-[#148f8f] bg-[#3d5a52]">
                  <HeroPreviewBox width={40} height={44} size={130}><HeroSprite app={COMPANION_APP} size={130} identity="caua-jr" /></HeroPreviewBox>
                </span>
              )}
              <div className="min-w-0 flex-1 text-center">
                <p className="truncate text-lg font-black leading-tight">{dialogue.name}</p>
                <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#c9b98a]">{dialogue.role}</p>
              </div>
              <button type="button"
                onClick={closeDialogue}
                aria-label="Encerrar diálogo sem aceitar missão"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-3xl font-black leading-none text-[#ffd23e] [text-shadow:2px_2px_0_#4a2c00] active:bg-[#3a352a]">
                ×
              </button>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-y-auto bg-[#3a352a] px-6 py-6">
              <p className="max-w-md text-center text-[17px] font-semibold leading-relaxed">
                {dialogue.lines[dialogue.idx]}
              </p>
              {dialogue.lines.length > 1 && (
                <span className="absolute bottom-2 right-3 text-xs font-bold text-[#c9b98a]">
                  {dialogue.idx + 1}/{dialogue.lines.length}
                </span>
              )}
            </div>
            <div className="shrink-0 border-t-2 border-[#8a6d3b] bg-[#241f18]">
              {dialogue.idx < dialogue.lines.length - 1 && (
                <button type="button"
                  onClick={() => setDialogue({ ...dialogue, idx: dialogue.idx + 1 })}
                  className="block w-full border-b border-[#8a6d3b]/60 bg-[#4a4438] px-4 py-3.5 text-left text-base font-bold text-white active:bg-[#5a5344]">
                  Conversar
                </button>
              )}
              {dialogue.idx === dialogue.lines.length - 1 && dialogue.questLabel && (
                <button type="button"
                  onClick={confirmDialogueQuest}
                  className="block w-full border-b border-[#8a6d3b]/60 bg-[#4a4438] px-4 py-3.5 text-left text-base font-black text-[#ffd23e] active:bg-[#5a5344]">
                  {dialogue.questLabel}
                </button>
              )}
              {dialogue.companion && dialogue.idx === dialogue.lines.length - 1 && (
                <button type="button"
                  onClick={() => { closeDialogue(); toggleCompanionWaiting(); }}
                  aria-label={companionWaiting ? `Pedir para ${COMPANION_NAME} seguir você` : `Pedir para ${COMPANION_NAME} esperar aqui`}
                  className="block w-full border-b border-[#8a6d3b]/60 bg-[#4a4438] px-4 py-3.5 text-left text-base font-bold text-white active:bg-[#5a5344]">
                  {companionWaiting ? `Pedir para ${COMPANION_NAME} seguir você` : `Pedir para ${COMPANION_NAME} esperar aqui`}
                </button>
              )}
              <button type="button"
                onClick={closeDialogue}
                aria-label="Despedida, encerrar diálogo sem aceitar missão"
                className="block w-full bg-[#4a4438] px-4 py-3.5 text-left text-base font-bold text-white active:bg-[#5a5344]">
                Despedida!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- loja da Lina ---------- */}
      {shopOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 p-3 pb-safe sm:items-center">
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#8a5a2b] bg-[#8d929c]">
                <NpcPortrait id="lina" size={76} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black leading-tight">Loja da Lina</p>
                <p className="text-sm font-semibold text-[#7a5a30]">“Poção, descanso, armas e armaduras!”</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#2b2118] px-3 py-1.5 text-sm font-black text-[#ffd23e]">Gold {hero.gold}</span>
            </div>
            <div className="mt-4 space-y-2">
              <button type="button" onClick={buyPotion} className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                <span className="rounded-xl bg-[#2b2118] p-1.5"><ItemIcon kind="pocao" size={40} /></span>
                <span className="flex-1">
                  <span className="block font-black">Comprar poção de vida</span>
                  <span className="block text-xs font-semibold text-[#7a5a30]">Recupera 45% da vida · {hero.potions > 0 ? `você tem ${hero.potions} na ${stackBagOf(hero, "pocao") === "mao" ? "bag de mão" : "mochila"}` : "nenhuma ainda — a nova entra na bag de mão"}</span>
                </span>
                <b className="text-[#a87400]">15 gold</b>
              </button>
              <button type="button" onClick={rest} className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                <span className="rounded-xl bg-[#2b2118] p-1.5"><ItemIcon kind="anel" size={40} /></span>
                <span className="flex-1">
                  <span className="block font-black">Descansar na pousada</span>
                  <span className="block text-xs font-semibold text-[#7a5a30]">Vida e mana cheias · HP {hero.hp}/{effMaxHp} · MP {hero.mp}/{hero.maxMp}</span>
                </span>
                <b className="text-[#a87400]">10 gold</b>
              </button>
              {progress.herbs > 0 && (
              <button type="button" onClick={() => sell("erva")} className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                <span className="rounded-xl bg-[#2b2118] p-1.5"><ItemIcon kind="erva" size={40} /></span>
                <span className="flex-1">
                  <span className="block font-black">Vender erva dourada</span>
                  <span className="block text-xs font-semibold text-[#7a5a30]">Você tem {progress.herbs} na {stackBagOf(hero, "erva") === "mao" ? "bag de mão" : "mochila"}</span>
                </span>
                <b className="text-[#2e7a3c]">+6 gold</b>
              </button>
              )}
              {progress.crystals > 0 && (
              <button type="button" onClick={() => sell("cristal")} className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] p-3 text-left active:scale-[0.99]">
                <span className="rounded-xl bg-[#2b2118] p-1.5"><ItemIcon kind="cristal" size={40} /></span>
                <span className="flex-1">
                  <span className="block font-black">Vender cristal</span>
                  <span className="block text-xs font-semibold text-[#7a5a30]">Você tem {progress.crystals} na {stackBagOf(hero, "cristal") === "mao" ? "bag de mão" : "mochila"}</span>
                </span>
                <b className="text-[#2e7a3c]">+25 gold</b>
              </button>
              )}
            </div>
            <p className="mt-5 text-xs font-black uppercase tracking-wider text-[#7a4a00]">Armas e armaduras</p>
            <div className="mt-1.5 space-y-2">
              {/* Espada de Gelo, clava e anel roxo fora da loja:
                  só drop (Golems de Pedra da seção 3 e slimes do
                  Vilarejo da Paz) */}
              {EQUIPMENT.filter((d) => d.price > 0 && d.id !== ESPADA_GELO_ID && d.id !== CLAVA_ID && d.id !== ANEL_ROXO_ID).map((def) => {
                const owned = Object.values(hero.equipped ?? {}).includes(def.id) || (hero.bagEquip ?? []).includes(def.id);
                const equippedNow = hero.equipped?.[def.slot] === def.id;
                return (
                  <button key={def.id} type="button" disabled={owned} onClick={() => buyEquip(def)}
                    aria-label={owned ? `${def.name}, raridade ${rarityOf(def).label}: você já tem` : `Comprar ${def.name}, raridade ${rarityOf(def).label}, por ${def.price} de ouro`}
                    className={`flex w-full items-center gap-3 rounded-2xl border-[3px] p-3 text-left ${owned ? "border-[#d8c28a] bg-[#e8d9ae] opacity-70" : "border-[#c9a86a] bg-[#fff8e2] active:scale-[0.99]"}`}>
                    <span className="rounded-xl border-2 bg-[#2b2118] p-1.5" style={{ borderColor: rarityOf(def).color }}><ItemIcon kind={def.icon} size={40} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-black">
                        <span>{def.name}</span>
                        <RarityBadge rarity={def.rarity} />
                        <span className="text-xs font-bold text-[#7a5a30]">{SLOT_LABEL[def.slot]}</span>
                      </span>
                      <span className="block text-xs font-semibold text-[#7a5a30]">{def.desc} A loja vende a versão Comum; raridades maiores dropam de monstros.</span>
                    </span>
                    <b className={owned ? "text-[#2e7a3c]" : "text-[#a87400]"}>{equippedNow ? "Equipada" : owned ? (equipListOf(hero, "mao").includes(def.id) ? "Na bag de mão" : "Na mochila") : `${def.price} gold`}</b>
                  </button>
                );
              })}
            </div>
            <div className="mt-4">
              <DropChancesPanel />
            </div>
            <button type="button" onClick={() => setShopOpen(false)}
              className="mt-4 w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
              Voltar para a vila
            </button>
          </div>
        </div>
      )}

      {/* ---------- menu antigo (tecla B): equipado + as duas bags separadas ---------- */}
      {bagOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 p-3 pb-safe sm:items-center">
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-black leading-tight">Menu de {hero.name}</p>
                <p className="text-xs font-bold uppercase tracking-wide text-[#7a5a30]">{v.label} · Level {hero.level} · Exp {hero.xp}/{xpNext(hero.level)} · Gold {hero.gold}</p>
              </div>
              <span className="shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#8a5a2b] bg-[#8d929c]">
                <HeroPreviewBox width={72} height={88} size={220}><HeroSprite app={hero} size={220} equipped={hero.equipped} /></HeroPreviewBox>
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#7a5a30]">
              HP {hero.hp}/{effMaxHp} · MP {hero.mp}/{hero.maxMp} · Ataque {attackTotal} (atributo +{attrs.atk * ATTRIBUTE_BONUS.atk}) · Defesa {defenseTotal} (-{Math.floor(defenseTotal / 2)} de dano) · Habilidade: {v.skill} ({v.skillCost} MP)
            </p>

            <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#7a4a00]">Equipado no momento</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(["arma", "elmo", "armadura", "escudo", "botas", "colar", "anel"] as EquipSlot[]).map((slot) => {
                const def = equipById(hero.equipped?.[slot]);
                return (
                  <button key={slot} type="button" disabled={!def}
                    onClick={() => { setBagOpen(false); setSelection({ kind: "equip-slot", slot }); }}
                    aria-label={def ? `${SLOT_LABEL[slot]}: ${def.name}, raridade ${rarityOf(def).label}` : `${SLOT_LABEL[slot]} vazio`}
                    className="flex flex-col items-center rounded-xl border-[3px] border-[#c98a2d] bg-[#241a10] px-1 py-2 text-center shadow-inner active:scale-95 disabled:opacity-60"
                    style={def ? { borderColor: rarityOf(def).color } : undefined}>
                    {def ? <ItemIcon kind={def.icon} size={42} /> : <span className="flex h-[42px] items-center text-[10px] font-black uppercase text-[#ffe9b8]/50">{SLOT_LABEL[slot]}</span>}
                    <span className="mt-1 text-[10px] font-bold leading-tight text-[#ffe9b8]"
                      style={def ? { color: rarityOf(def).color } : undefined}>{def ? def.name : "Vazio"}</span>
                    {def && <span className="text-[9px] font-black uppercase leading-tight" style={{ color: rarityOf(def).color }}>{rarityOf(def).label}</span>}
                  </button>
                );
              })}
            </div>
            {/* duas bags separadas, sem interligação: cada seção
                só mostra o que está naquela bag; tocar num item
                abre Usar/Equipar e Guardar/Pegar */}
            {([
              { bag: "mao" as BagId, title: `Bag de mão · ${handCount}/${HAND_CAPACITY}`, entries: handEntries, cols: "grid-cols-3", empty: "Bag de mão vazia. Item novo entra aqui primeiro." },
              { bag: "mochila" as BagId, title: `Mochila · ${backpackCount}/${BACKPACK_CAPACITY}`, entries: backpackEntries, cols: "grid-cols-4", empty: "Mochila vazia. O que está na bag de mão fica lá — guarde aqui só o que você mover pra cá." },
            ]).map((section) => (
              <div key={section.bag}>
                <p className="mt-4 text-xs font-black uppercase tracking-wider text-[#7a4a00]">{section.title}</p>
                {section.entries.length === 0 ? (
                  <p className="mt-1.5 rounded-2xl border-2 border-[#c9a86a] bg-[#fff8e2] p-3 text-sm font-semibold text-[#7a5a30]">
                    {section.empty}
                  </p>
                ) : (
                  <div className={`mt-1.5 grid ${section.cols} gap-2`}>
                    {section.entries.map((entry) => (
                      <button key={entry.key} type="button"
                        onClick={() => { setBagOpen(false); entry.onClick(); }}
                        aria-label={entry.aria}
                        className="relative flex flex-col items-center rounded-xl border-[3px] border-[#57452e] bg-[#241a10] px-1 py-2 text-center shadow-inner active:scale-95"
                        style={entry.rarity ? { borderColor: RARITY_BY_ID[entry.rarity].color } : undefined}>
                        <ItemIcon kind={entry.icon} size={42} />
                        {entry.count !== null && (
                          <span className="absolute right-1 top-1 rounded-full bg-[#c93a26] px-1.5 text-[11px] font-black text-white">{entry.count}</span>
                        )}
                        <span className="mt-1 text-[10px] font-bold leading-tight text-[#ffe9b8]"
                          style={entry.rarity ? { color: RARITY_BY_ID[entry.rarity].color } : undefined}>{entry.name}</span>
                        {entry.tag && entry.rarity && (
                          <span className="text-[9px] font-black uppercase leading-tight"
                            style={{ color: RARITY_BY_ID[entry.rarity].color }}>{entry.tag}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <p className="mt-4 rounded-2xl border-2 border-[#c9a86a] bg-[#fff8e2] p-3 text-sm font-semibold">
              <b>Missão atual:</b> {objective(progress)}
              <span className="mt-1 block text-xs text-[#7a5a30]">Monstros derrotados: {progress.kills}{progress.bossDefeated ? " · Golem de Cristal derrotado" : ""}</span>
            </p>
            <button type="button" onClick={() => setBagOpen(false)}
              className="mt-4 w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
              Fechar menu
            </button>
            <button type="button" onClick={() => { setBagOpen(false); setConfirmReset(true); }}
              className="mt-2 w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-5 py-2.5 text-sm font-black text-[#b52a22]">
              Apagar este personagem
            </button>
          </div>
        </div>
      )}

      {/* ---------- confirmar apagar personagem ---------- */}
      {confirmReset && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-5 text-center text-[#3a2410] shadow-2xl">
            <p className="text-lg font-black">Apagar {hero.name}?</p>
            <p className="mt-2 text-sm font-semibold text-[#7a5a30]">
              O personagem {hero.name} (nível {hero.level}) e todo o progresso dele serão apagados para sempre, liberando o slot. Os outros personagens ficam intactos.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmReset(false)}
                className="rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-4 py-3 font-black text-[#7a5a30]">
                Cancelar
              </button>
              <button type="button" onClick={resetGame}
                className="rounded-2xl border-b-8 border-[#7a1410] bg-[#c93a26] px-4 py-3 font-black text-white active:translate-y-1 active:border-b-2">
                Apagar personagem
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- detalhe do item / equipamento ---------- */}
      {selection && (() => {
        const def = selection.kind === "equip-bag" ? equipById(selection.equipId)
          : selection.kind === "equip-slot" ? equipById(hero.equipped?.[selection.slot]) : null;
        const title = selection.kind === "item" ? selection.name : def?.name ?? "Item";
        const icon = selection.kind === "item" ? selection.icon : def?.icon ?? "livro";
        const desc = selection.kind === "item" ? selection.desc : def?.desc ?? "";
        const currentInSlot = def && selection.kind === "equip-bag" ? equipById(hero.equipped?.[def.slot]) : null;
        const whereLabel = selection.kind === "equip-slot"
          ? "Equipado no momento"
          : selection.bag === "mao" ? "Na bag de mão" : "Na mochila";
        const moveLabel = selection.kind !== "equip-slot" && selection.bag === "mao"
          ? "Guardar na mochila" : "Pegar pra mão";
        const unequipPlace = placeForNewItem(hero, progress);
        return (
          <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/50 p-3 pb-safe sm:items-center">
            <div className="w-full max-w-sm rounded-3xl border-4 border-[#8a5a2b] bg-[#f3dfae] p-4 text-[#3a2410] shadow-2xl" role="dialog" aria-label={title}>
              <div className="flex items-center gap-3">
                <span className="shrink-0 rounded-2xl border-[3px] border-[#57452e] bg-[#241a10] p-2"
                  style={def ? { borderColor: rarityOf(def).color, boxShadow: def.rarity === "epica" || def.rarity === "lendaria" || def.rarity === "mitica" ? `0 0 16px ${rarityOf(def).color}99` : undefined } : undefined}>
                  <ItemIcon kind={icon} size={56} />
                </span>
                <div className="min-w-0">
                  <p className="text-lg font-black leading-tight"
                    style={def ? { color: rarityOf(def).text } : undefined}>{title}</p>
                  {def && (
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-black text-[#7a4a00]">
                      <RarityBadge rarity={def.rarity} />
                      <span>
                        {SLOT_LABEL[def.slot]}
                        {def.atk > 0 ? ` · Dano básico: ${def.atk}` : ""}
                        {def.def > 0 ? ` · Defesa: ${def.def}` : ""}
                      </span>
                    </p>
                  )}
                  <p className="text-xs font-black uppercase tracking-wide text-[#7a5a30]">{whereLabel}</p>
                </div>
              </div>
              <p className="mt-3 rounded-2xl border-2 border-[#c9a86a] bg-[#fff8e2] p-3 text-sm font-semibold leading-relaxed">{desc}</p>
              {def && selection.kind === "equip-bag" && currentInSlot && (
                <p className="mt-2 text-xs font-bold text-[#7a5a30]">
                  Equipar troca com {currentInSlot.name}, que volta para a {selection.bag === "mao" ? "bag de mão" : "mochila"}.
                </p>
              )}
              <div className="mt-3 space-y-2">
                {selection.kind === "item" && selection.stack === "pocao-mana" && (
                  <button type="button" onClick={useManaPotionBag}
                    aria-label={`Usar poção de mana da ${selection.bag === "mao" ? "bag de mão" : "mochila"}, você tem ${hero.manaPotions ?? 0}`}
                    className="w-full rounded-2xl border-b-8 border-[#1d4e9e] bg-[#2e7ad8] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                    Usar poção de mana ({hero.manaPotions ?? 0})
                  </button>
                )}
                {selection.kind === "item" && selection.stack === "pocao" && (
                  <button type="button" onClick={usePotionBag}
                    aria-label={`Usar poção de vida da ${selection.bag === "mao" ? "bag de mão" : "mochila"}, você tem ${hero.potions}`}
                    className="w-full rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                    Usar poção ({hero.potions})
                  </button>
                )}
                {def && selection.kind === "equip-bag" && (
                  <button type="button" onClick={() => equipFromBag(selection.bag, selection.index)}
                    className="w-full rounded-2xl border-b-8 border-[#1e5c2e] bg-[#2ea86a] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                    Equipar {def.name}
                  </button>
                )}
                {selection.kind === "item" && (
                  <button type="button" onClick={() => moveStack(selection.stack, selection.bag)}
                    aria-label={`${moveLabel}: ${title}, quantidade inteira`}
                    className="w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                    {moveLabel}
                  </button>
                )}
                {def && selection.kind === "equip-bag" && (
                  <>
                    <button type="button" onClick={() => moveEquip(selection.bag, selection.index)}
                      aria-label={`${moveLabel}: ${def.name}`}
                      className="w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                      {moveLabel}
                    </button>
                    <button type="button" onClick={() => sellEquipFromBag(selection.bag, selection.index)}
                      className="w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-5 py-2.5 text-sm font-black text-[#7a4a00]">
                      Vender por {Math.max(5, Math.floor(def.price / 2))} de ouro
                    </button>
                  </>
                )}
                {def && selection.kind === "equip-slot" && (
                  <button type="button" onClick={() => unequipSlot(selection.slot)}
                    className="w-full rounded-2xl border-b-8 border-[#7a4a00] bg-[#c98a2d] px-5 py-3.5 font-black text-white active:translate-y-1 active:border-b-2">
                    {unequipPlace === "mao"
                      ? "Desequipar para a bag de mão"
                      : unequipPlace === "mochila"
                        ? "Desequipar para a mochila (mão cheia)"
                        : "Desequipar (bags cheias)"}
                  </button>
                )}
                <button type="button" onClick={() => setSelection(null)}
                  className="w-full rounded-2xl border-[3px] border-[#c9a86a] bg-[#fff8e2] px-5 py-3 font-black text-[#7a5a30]">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* janela de Salvar conta aberta pelo Menu, por cima do
          mapa e do Menu; ao salvar, ela fecha e o Menu atrás já
          está normal, sem a opção de conta e com o Fórum */}
      {accountModal}
    </OneScreen>
  );
}
