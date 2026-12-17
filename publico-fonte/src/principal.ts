/* Personagem Principal com escudo roxo (2026-12-15, só fase
   teste): recorte do protótipo completo corrigido que Cauã
   aprovou (workspace/prototipo-completo-corrigido.png) — mesmo
   boneco de frente, de costas e de lado, com escudo roxo
   maiorzinho, espadinha azul fixa na mão e capa azul atrás.
   Nada redesenhado: fundo branco e sombra suave do protótipo
   removidos, poses encaixadas nas células de sempre
   (assets/atlas-principal-escudo.png e
   assets/atlas-principal-feminina-escudo.png, 2400x1232, 70
   quadros; montagem em workspace/principal-escudo-roxo/).
   Os atlas anteriores continuam na pasta para voltar atrás.

   - células iguais de 240x176, eixo do corpo sempre em x=120 e
     sola das botas sempre na linha dos pés y=148 (só a ponta da
     espadinha pode passar dela de frente);
   - corpo normalizado para a mesma altura (132px) por escala
     UNIFORME em todas as direções — trocar de frente para lado
     ou costas não muda o boneco, não pula, não flutua e não
     estica; a capa fica sempre atrás e o escudo roxo acompanha
     parado, andando, atacando, apanhando e caindo;
   - parado de lado é a correção de baixo do protótipo aprovado
     (quadros 18/19): perfil parado, pés juntos e alinhados,
     capa atrás e espadinha azul na mão; o direito é o
     espelhado do esquerdo, na mesma célula, altura e linha
     dos pés. Parar andando para a esquerda/direita mantém ele
     de lado, sem virar para a frente;
   - montagem por camadas CANCELADA por Cauã em 2026-12-15
     ("cancela e vamos recomeçar... sem colocar no teste
     ainda"): o Principal voltou ao recorte inteiro aprovado
     (atlas-principal-escudo / -feminina-escudo) em todas as
     poses. A ideia nova é fazer imagem por imagem fora do
     teste e só juntar depois de aprovada; nenhuma folha nova
     entra aqui antes disso;
   - andar de lado usa a passada do protótipo alternando com o
     parado de perfil; andar de frente/costas usa os 4+4
     quadros do protótipo andando aprovado por Cauã em
     2026-12-15 (principal-escudo-roxo/prototipo-andando-
     frente-costas.png), mesmo boneco com escudo roxo,
     espadinha azul e capa, tocados em ordem alternada
     passo/pés-juntos e com a fase amarrada na distância
     deslizada no bloco de 64 (ver WALK_CYCLE e
     principalWalkPhase) para não dar o primeiro passo e
     depois deslizar arrastado;
   - ataque é a pose da direção com o corte azul da espadinha,
     dano é recuo encarando o mesmo lado e morte é a queda do
     próprio recorte seguindo a direção.
   Feminino no mesmo padrão: mesma base aprovada (escudo roxo,
   espadinha azul e capa) com o rabo de cavalo recortado da
   folha feminina anterior atrás da cabeça.

   Regra do Cauã para este boneco: ele é o principal e a
   espadinha azul (e o escudo roxo) ficam sempre com ele,
   qualquer que seja a arma equipada — trocar de arma muda só
   o dano (conta da arma de verdade), nunca a imagem. Armadura,
   elmo, escudo e botas equipados também não alteram a imagem
   dele: por isso drawPrincipal nem recebe equipamento.
   Masculino e feminino usam a mesma grade, âncora, escala e
   ordem de quadros — trocar de sexo não muda tamanho nem pés.

   Frente nova imagem por imagem (2026-12-15, só teste): Cauã
   aprovou duas fotos soltas do boneco novo (sem capa, roupa
   preta, cabelo espetado novo, escudo roxo e espadinha azul) —
   parado de frente e um passo reto de frente — e mandou pôr no
   teste para ver se funciona. Só essas duas entram
   (assets/principal-frente-parado.png e
   assets/principal-frente-passo.png, recorte do fundo branco e
   da sombra, mesma transformação nas duas: corpo de 132px na
   célula 240x176 de sempre, em 2x, eixo x=120 e sola y=148).
   Valem só olhando para baixo, parado e andando (alternando
   passo/parado na fase do bloco), masculino e feminino — de
   frente o feminino fica sem o rabo de cavalo por enquanto,
   porque só essas duas fotos foram aprovadas; a foto diagonal
   da outra perna NÃO entrou. Costas, esquerda, direita,
   ataque, dano e morte continuam no atlas atual de cada sexo,
   sem mudança. Andando de frente não é só a perna: corpo
   sobe/desce leve, inclinação mínima alternando o lado e
   escudo/espada balançando em sentidos opostos na fase do
   bloco (ver drawFrenteAprovada). */

import atlasPrincipalUrl from "./assets/atlas-principal-escudo.png";
import atlasPrincipalFemininaUrl from "./assets/atlas-principal-feminina-escudo.png";
import frenteParadoUrl from "./assets/principal-frente-parado.png";
import frentePassoUrl from "./assets/principal-frente-passo.png";
import frenteParadoCorpoUrl from "./assets/principal-frente-parado-corpo.png";
import frenteParadoEscudoUrl from "./assets/principal-frente-parado-escudo.png";
import frenteParadoEspadaUrl from "./assets/principal-frente-parado-espada.png";
import frentePassoCorpoUrl from "./assets/principal-frente-passo-corpo.png";
import frentePassoEscudoUrl from "./assets/principal-frente-passo-escudo.png";
import frentePassoEspadaUrl from "./assets/principal-frente-passo-espada.png";
import type { Dir, Gender } from "./game";

type Ctx = CanvasRenderingContext2D;

/* célula única de todos os quadros no atlas (10 colunas x 7
   linhas): andar baixo/cima/esquerda/direita (4 cada), parado
   (4), ataque baixo/cima/esquerda/direita (4 cada), dano
   baixo/cima/esquerda/direita (3 cada), morte
   baixo/cima/esquerda/direita (5 cada), sentado e vitória.
   Dentro da célula, o eixo do corpo fica em CELL_ANCHOR_X e
   a linha dos pés em CELL_GROUND_Y. */
const CELL_W = 240;
const CELL_H = 176;
const CELL_COLS = 10;
const CELL_ANCHOR_X = 120;
const CELL_GROUND_Y = 148;
const FRAME_COUNT = 70;

export const PRINCIPAL_GROUPS = {
  andar_baixo: [0, 1, 2, 3],
  andar_cima: [4, 5, 6, 7],
  andar_esquerda: [8, 9, 10, 11],
  andar_direita: [12, 13, 14, 15],
  parado_baixo: 16,
  parado_cima: 17,
  parado_esquerda: 18,
  parado_direita: 19,
  ataque_baixo: [20, 21, 22, 23],
  ataque_cima: [24, 25, 26, 27],
  ataque_esquerda: [28, 29, 30, 31],
  ataque_direita: [32, 33, 34, 35],
  dano_baixo: [36, 37, 38],
  dano_cima: [39, 40, 41],
  dano_esquerda: [42, 43, 44],
  dano_direita: [45, 46, 47],
  morte_baixo: [48, 49, 50, 51, 52],
  morte_cima: [53, 54, 55, 56, 57],
  morte_esquerda: [58, 59, 60, 61, 62],
  morte_direita: [63, 64, 65, 66, 67],
  sentado: 68,
  vitoria: 69,
} as const;

/* andar: 4 poses por direção alternando passo -> pés juntos
   -> outro passo -> pés juntos, sem dois pés-juntos seguidos.
   A ordem crua do protótipo andando de frente/costas tinha
   os pés juntos agrupados (frente: juntos, passo, passo,
   juntos — na volta do ciclo eram dois juntos seguidos;
   costas: um passo e três juntos), então ele dava o primeiro
   passo e depois deslizava o resto do bloco com os pés
   parados, parecendo flutuar/ser arrastado (reclamação de
   Cauã em 2026-12-15). Frente reordena os mesmos 4 quadros
   (1 passo, 3 juntos, 2 outro passo, 0 juntos); costas só
   tem um quadro de passo de verdade (4), então ele entra
   duas vezes por ciclo alternando com os juntos (5 e 6) —
   igual ao andar de lado, onde a passada já se repete
   (8 = 10, 12 = 14). Nenhum quadro redesenhado. */
const WALK_CYCLE: Record<Dir, readonly number[]> = {
  down: [1, 3, 2, 0],
  up: [4, 5, 4, 6],
  left: PRINCIPAL_GROUPS.andar_esquerda,
  right: PRINCIPAL_GROUPS.andar_direita,
};

/* Sincronia do andar com o deslize por bloco (64px): a fase
   do ciclo vem da POSIÇÃO no mapa, não do relógio — uma pose
   a cada 16px deslizados, ou seja, o ciclo inteiro de 4
   poses (dois passos, um de cada perna) dentro de cada
   bloco, com os passos espalhados pelo bloco todo. A
   velocidade da animação é proporcional à do deslize por
   construção: deslizou mais rápido, os passos acompanham;
   parou no meio, a pose congela onde está; empurrando
   parede (sem deslizar) quem chama não passa a fase e vale
   o relógio de sempre. O +8 (meia pose) põe o centro do
   bloco no meio da pose de passo, então saindo do centro
   para qualquer direção ele já está no passo e o padrão
   passo/juntos se repete simétrico nas quatro direções
   (para cima/esquerda a fase anda para trás, o que num
   ciclo alternado é o mesmo padrão). */
export const PRINCIPAL_WALK_PX_PER_POSE = 16;
export function principalWalkPhase(worldX: number, worldY: number): number {
  return (worldX + worldY + PRINCIPAL_WALK_PX_PER_POSE / 2)
    / PRINCIPAL_WALK_PX_PER_POSE;
}

/* ataque sempre com a espadinha azul da folha, na direção que
   ele está olhando — a arma equipada não muda o desenho */
const ATTACK_GROUP: Record<Dir, readonly number[]> = {
  down: PRINCIPAL_GROUPS.ataque_baixo,
  up: PRINCIPAL_GROUPS.ataque_cima,
  left: PRINCIPAL_GROUPS.ataque_esquerda,
  right: PRINCIPAL_GROUPS.ataque_direita,
};

/* parado: quadro dedicado de cada direção; esquerda/direita
   são a correção de baixo do protótipo aprovado (perfil
   parado, pés juntos, escudo roxo na frente, capa atrás e
   espadinha azul na mão), direita espelhada da esquerda */
const IDLE_FRAME: Record<Dir, number> = {
  down: PRINCIPAL_GROUPS.parado_baixo,
  up: PRINCIPAL_GROUPS.parado_cima,
  left: PRINCIPAL_GROUPS.parado_esquerda,
  right: PRINCIPAL_GROUPS.parado_direita,
};

/* dano e morte seguem a direção que ele está olhando (antes o
   dano misturava frente/lado e a morte era sempre de frente) */
const HURT_GROUP: Record<Dir, readonly number[]> = {
  down: PRINCIPAL_GROUPS.dano_baixo,
  up: PRINCIPAL_GROUPS.dano_cima,
  left: PRINCIPAL_GROUPS.dano_esquerda,
  right: PRINCIPAL_GROUPS.dano_direita,
};
const DEATH_GROUP: Record<Dir, readonly number[]> = {
  down: PRINCIPAL_GROUPS.morte_baixo,
  up: PRINCIPAL_GROUPS.morte_cima,
  left: PRINCIPAL_GROUPS.morte_esquerda,
  right: PRINCIPAL_GROUPS.morte_direita,
};

/** animações forçadas fora do andar do mapa (ataque no mapa,
    dano, morte, prévia do Status) */
export type PrincipalAnim =
  | "ataque" | "habilidade" | "dano" | "morrendo" | "vitoria" | "sentado";

/** duração (s) de cada animação, para o progresso */
export const PRINCIPAL_ANIM_SECONDS: Record<PrincipalAnim, number> = {
  ataque: 0.46,
  habilidade: 0.68,
  dano: 0.48,
  morrendo: 1.2,
  vitoria: 0.9,
  sentado: 1.0,
};

const atlases: Partial<Record<Gender, HTMLImageElement>> = {};
function atlasImage(gender: Gender): HTMLImageElement {
  let img = atlases[gender];
  if (!img) {
    img = new Image();
    img.src = gender === "feminino" ? atlasPrincipalFemininaUrl : atlasPrincipalUrl;
    atlases[gender] = img;
  }
  return img;
}

/** Desenha a célula inteira do quadro com o eixo do corpo em
    cx e a linha dos pés em feetY, na escala dada, sem nenhum
    deslocamento: como todas as células da folha nova têm o
    mesmo tamanho e a mesma âncora, trocar de quadro nunca
    desloca, levanta ou deforma o corpo. */
export function drawPrincipalFrame(
  ctx: Ctx, frameIndex: number, cx: number, feetY: number,
  scale: number, gender: Gender = "masculino",
) {
  if (frameIndex < 0 || frameIndex >= FRAME_COUNT) return;
  const img = atlasImage(gender);
  if (!img.complete || img.naturalWidth === 0) return;
  const sx = (frameIndex % CELL_COLS) * CELL_W;
  const sy = Math.floor(frameIndex / CELL_COLS) * CELL_H;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img, sx, sy, CELL_W, CELL_H,
    cx - CELL_ANCHOR_X * scale,
    feetY - CELL_GROUND_Y * scale,
    CELL_W * scale, CELL_H * scale,
  );
  ctx.restore();
}

/* Frente aprovada imagem por imagem: duas fotos soltas em
   480x352 (a célula 240x176 em 2x, mesma âncora), desenhadas no
   mesmo retângulo de um quadro do atlas — trocar parado/passo
   não desloca eixo nem pés. Andando, não é só a perna: o corpo
   sobe/desce leve, inclina o mínimo alternando o lado (sem
   virar diagonal) e os braços balançam em sentidos opostos —
   escudo roxo e espada azul+mão foram separados das próprias
   fotos aprovadas (assets/principal-frente-*-corpo/escudo/
   espada.png; atrás do escudo fica o preto da roupa) e sobem/
   descem alternando a cada pose da fase do bloco. Parado usa a
   foto inteira, cravada na âncora. */
const frenteImages: Partial<Record<string, HTMLImageElement>> = {};
function frenteImage(key: string, url: string): HTMLImageElement {
  let img = frenteImages[key];
  if (!img) {
    img = new Image();
    img.src = url;
    frenteImages[key] = img;
  }
  return img;
}

export interface FrenteSwing {
  /** sobe/desce do corpo, em px de célula (negativo = sobe) */
  bob: number;
  /** inclinação mínima do corpo, em radianos */
  tilt: number;
  /** balanço dos braços -1..1: escudo desce/espada sobe ou o
      contrário, sempre em sentidos opostos */
  arm: number;
}

function drawFrenteAprovada(
  ctx: Ctx, passo: boolean, cx: number, feetY: number, scale: number,
  swing?: FrenteSwing,
) {
  const x = cx - CELL_ANCHOR_X * scale;
  const y = feetY - CELL_GROUND_Y * scale;
  const w = CELL_W * scale;
  const h = CELL_H * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (!swing) {
    const img = frenteImage(
      passo ? "passo" : "parado",
      passo ? frentePassoUrl : frenteParadoUrl,
    );
    if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, x, y, w, h);
    ctx.restore();
    return;
  }
  /* balanço do andar: gira o mínimo em volta do meio do corpo,
     sobe/desce leve e desloca escudo/espada em sentidos
     opostos — tudo amarrado na mesma fase dos passos */
  const pivotY = feetY - 70 * scale;
  ctx.translate(cx, pivotY);
  ctx.rotate(swing.tilt);
  ctx.translate(-cx, -pivotY + swing.bob * scale);
  const layers: Array<[string, string, number]> = passo
    ? [
      ["passo-corpo", frentePassoCorpoUrl, 0],
      ["passo-escudo", frentePassoEscudoUrl, swing.arm * 3.2],
      ["passo-espada", frentePassoEspadaUrl, -swing.arm * 3.2],
    ]
    : [
      ["parado-corpo", frenteParadoCorpoUrl, 0],
      ["parado-escudo", frenteParadoEscudoUrl, swing.arm * 3.2],
      ["parado-espada", frenteParadoEspadaUrl, -swing.arm * 3.2],
    ];
  for (const [key, url, dy] of layers) {
    const img = frenteImage(key, url);
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x, y + dy * scale, w, h);
    }
  }
  ctx.restore();
}

export interface PrincipalOpts {
  /** sexo escolhido na criação: feminino usa a folha feminina
      (rabo de cavalo), masculino a de sempre; mesma escala */
  gender?: Gender;
  /** segundos, para a poeira da corrida */
  time?: number;
  /** 0..1 intensidade da corrida: a folha não tem corrida, então
      empurrando até o fim o ciclo de andar acelera */
  run?: number;
  /** animação forçada (ataque/dano/morte no mapa, prévia) */
  anim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada */
  animProgress?: number;
  /** 0..1 progresso do golpe genérico (jogador remoto atacando):
      vira o ataque de espadinha azul na direção que ele olha */
  attack?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância deslizada acumulada
      (walkDist/16 do herói; principalWalkPhase para outro
      jogador no mapa): 1 unidade = 1 pose, 4 poses = um bloco
      de 64, sempre avançando. Sem ela (prévia) o ciclo roda
      pelo relógio `frame`; empurrando parede ele nem entra
      aqui — parado é Idle na última direção. */
  walkPhase?: number;
}

/** Desenha o Personagem Principal com a mesma unidade `u` dos
    outros personagens: o corpo de 132px de altura do recorte
    aprovado vira exatamente as mesmas ~66 unidades de grade do
    personagem base, dos outros trajes e da referência dos
    NPCs (que desenham 15% menores no mapa). É a proporção
    top-down do gráfico do jogo: cabeça grande, corpo curto
    assentado no bloco de 64px e sombra oval larga nos pés,
    sem ficar menor nem mais fino que o resto do elenco.
    A escala é UNIFORME — largura e altura pelo mesmo fator,
    sem esticar nem espremer o recorte, e o pixel continua
    nítido (imageSmoothing desligado no drawPrincipalFrame).
    A âncora não muda: eixo do corpo em cx e linha dos pés
    em feetY, então pés, colisão/profundidade, nome acima da
    cabeça e as prévias de seleção/Status (que chamam o
    mesmo desenho) ficam assentados no mesmo lugar.
    Andando usa o ciclo suave
    de 4 quadros da direção; correndo acelera o mesmo ciclo;
    parado usa o quadro dedicado da direção (de lado, a
    correção aprovada de perfil, sem virar para a frente),
    cravado na âncora. Equipamento não entra
    aqui: arma e armadura equipadas não mudam a imagem dele
    (só os números). */
export function drawPrincipal(
  ctx: Ctx, cx: number, feetY: number, u: number,
  dir: Dir, frame: number, moving: boolean, opts: PrincipalOpts = {},
) {
  const gender = opts.gender ?? "masculino";
  /* mesma âncora de escala de todo o elenco top-down: corpo
     de 132px do recorte = 66 unidades de grade */
  const scale = u * (66 / 132);
  const time = opts.time ?? 0;
  const run = moving ? Math.max(0, Math.min(1, opts.run ?? 0)) : 0;
  const progress = Math.max(0, Math.min(1, opts.animProgress ?? 0));

  /* sombra oval nos pés: mesma pegada top-down do personagem
     base e dos NPCs (13,5 x 2,9 unidades), assentando o
     boneco no bloco sem flutuar */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 0.9 * u, 13.5 * u, 2.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* poeira atrás na corrida */
  if (!opts.anim && moving && run > 0.35) {
    const back = dir === "left" ? 1 : dir === "right" ? -1 : 0;
    const backY = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((time * 2.6 + i / 3) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(150,130,100,${(0.3 * (1 - tDust) * run).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        cx + back * (9 + tDust * 14) * u,
        feetY + backY * (2 + tDust * 6) * u + (0.2 - tDust * 2.2) * u,
        (2.4 + tDust * 3.2) * u, (1.4 + tDust * 1.6) * u,
        0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  }

  const anim = opts.anim ?? (opts.attack !== undefined ? "ataque" : undefined);
  const animProgress = opts.anim ? progress
    : Math.max(0, Math.min(1, opts.attack ?? 0));

  if (anim === "ataque" || anim === "habilidade") {
    /* golpe (e habilidade) sempre com a espadinha azul da folha
       na direção que ele olha */
    const group = ATTACK_GROUP[dir];
    const idx = group[Math.min(group.length - 1, Math.floor(animProgress * group.length))] ?? group[0] ?? 20;
    /* sem avanço do corpo: o golpe é só o quadro da folha, com
       eixo e pés cravados na âncora (antes o corpo andava para
       a frente e voltava, parecendo pular) */
    drawPrincipalFrame(ctx, idx, cx, feetY, scale, gender);
    return;
  }

  if (anim === "dano") {
    const group = HURT_GROUP[dir];
    const idx = group[Math.min(group.length - 1, Math.floor(animProgress * group.length))] ?? group[0] ?? 36;
    drawPrincipalFrame(ctx, idx, cx, feetY, scale, gender);
    return;
  }

  if (anim === "morrendo") {
    /* morte da folha inteira: cambaleia, ajoelha e cai deitado,
       ficando no último quadro */
    const group = DEATH_GROUP[dir];
    const idx = group[Math.min(group.length - 1, Math.floor(animProgress * group.length))] ?? group[0] ?? 48;
    drawPrincipalFrame(ctx, idx, cx, feetY, scale, gender);
    return;
  }

  if (anim === "vitoria") {
    /* vitória: espadinha levantada, pés cravados na âncora */
    drawPrincipalFrame(ctx, PRINCIPAL_GROUPS.vitoria, cx, feetY, scale, gender);
    return;
  }

  if (anim === "sentado") {
    /* sentado (poção): ajoelhado de cabeça baixa, da linha MORTE */
    drawPrincipalFrame(ctx, PRINCIPAL_GROUPS.sentado, cx, feetY, scale, gender);
    return;
  }

  if (moving) {
    const group = WALK_CYCLE[dir];
    /* com walkPhase, a pose vem da distância já deslizada no
       bloco (16px por pose, ciclo inteiro por bloco de 64):
       passos contínuos durante o bloco todo, na velocidade
       do deslize, sem primeiro passo e depois arrastar.
       Sem walkPhase (prévia), ritmo pelo relógio como sempre:
       andando troca ~3,7
       quadros/s (igual ao personagem base) e correndo acelera
       suave até ~7,9/s. */
    const step = opts.walkPhase !== undefined
      ? ((Math.floor(opts.walkPhase) % group.length) + group.length) % group.length
      : Math.floor(frame * (0.72 + run * 0.5)) % group.length;
    if (dir === "down") {
      /* frente nova aprovada: só tem parado e um passo reto,
         então alterna passo/parado a cada pose da fase (16px
         do bloco com walkPhase; relógio nas prévias) — passo,
         parado, passo, parado dentro do bloco de 64, sem a
         foto diagonal da outra perna. Não é só a perna: na
         mesma fase contínua o corpo sobe/desce leve, inclina o
         mínimo alternando o lado e escudo/espada balançam em
         sentidos opostos, trocando de sentido a cada pose —
         sensação de andar sem virar diagonal. A onda zera na
         troca de pose e chega no máximo no meio dela, então
         nada pula ao trocar passo/parado. */
      const phase = opts.walkPhase !== undefined
        ? opts.walkPhase
        : frame * (0.72 + run * 0.5);
      const frac = phase - Math.floor(phase);
      const wave = Math.sin(Math.PI * frac);
      const passo = step % 2 === 0;
      const side = passo ? 1 : -1;
      drawFrenteAprovada(ctx, passo, cx, feetY, scale, {
        bob: -wave * 2.4,
        tilt: side * wave * 0.018,
        arm: side * wave,
      });
      return;
    }
    const idx = group[step] ?? group[0] ?? 0;
    drawPrincipalFrame(ctx, idx, cx, feetY, scale, gender);
  } else if (dir === "down") {
    /* parado de frente: a foto aprovada do boneco novo */
    drawFrenteAprovada(ctx, false, cx, feetY, scale);
  } else {
    /* parado cravado na âncora, sem respiração levantando o
       sprite (era um dos pulinhos que Cauã via) */
    drawPrincipalFrame(ctx, IDLE_FRAME[dir], cx, feetY, scale, gender);
  }
}
