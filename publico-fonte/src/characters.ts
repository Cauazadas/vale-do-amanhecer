/* Personagens grandes e detalhados em pixel art, no padrão visual que
   Cauã escolheu a partir dos pacotes GegX: sprite alto e bem legível no
   celular, pixels grossos, contorno escuro quente, sombreamento em
   camadas e andar/parado nas quatro direções. Arte original desenhada por
   código — nenhum sprite de pacote é copiado ou carregado.

   A grade do desenho tem cerca de 66 pixels de altura. Herói, Cauã jr e
   NPCs usam exatamente a mesma escala-base, Mika inclusive; quem chama
   decide o tamanho final pela unidade `u`.
   (cx, feetY) é o centro dos pés: colisão e profundidade continuam nos
   pés, mesmo com o corpo bem maior. */

import { isHeroPackStyle, shade, type Appearance, type Dir } from "./game";
import { drawGolden, type GoldenAnim } from "./golden";
import { drawCoelho, type CoelhoAnim } from "./coelho";
import { drawPrateado, type PrateadoAnim } from "./prateado";
import { drawCriador, type CriadorAnim } from "./criador";
import { drawSombrio, type SombrioAnim } from "./sombrio";
import { drawBase } from "./base";
import { drawPrincipal, type PrincipalAnim } from "./principal";
import { drawCavaleiro } from "./cavaleiro";
import { drawCapaVermelha } from "./capa-vermelha";
import { drawPreto } from "./preto";
import { drawCapaAzul } from "./capa-azul";
import { drawCavaleiroPreto } from "./cavaleiro-preto";
import { drawHeroPack } from "./hero-pack";
import { drawLeon } from "./leon";
import { drawAbobora } from "./abobora";
import { drawMusculoso } from "./musculoso";
import { drawGato } from "./gato";
import { drawPrincipalLpc } from "./principal-lpc";
import { drawCachecol } from "./cachecol";

export interface PersonOpts {
  beard?: boolean;
  apron?: boolean;
  small?: boolean;
  weaponId?: string;
  armorId?: string;
  helmetId?: string;
  shieldId?: string;
  bootsId?: string;
  /** identidade visual: "heroi" | "caua-jr" | id do NPC ("anciao", "lina", "tom", "mika") */
  identity?: string;
  /** segundos, para a respiração parado */
  time?: number;
  /** 0..1 progresso do golpe (batalha) */
  attack?: number;
  /** 0..1 intensidade da corrida do ninja: 0 = trote, 1 = corrida completa */
  run?: number;
  /** animação forçada do Guerreiro Dourado (batalha/menu) */
  goldenAnim?: GoldenAnim;
  /** 0..1 progresso da animação forçada do Guerreiro Dourado */
  goldenProgress?: number;
  /** animação forçada do Coelho Sombrio (batalha/menu) */
  coelhoAnim?: CoelhoAnim;
  /** 0..1 progresso da animação forçada do Coelho Sombrio */
  coelhoProgress?: number;
  /** animação forçada do Casaco Prateado (batalha/menu) */
  prateadoAnim?: PrateadoAnim;
  /** 0..1 progresso da animação forçada do Casaco Prateado */
  prateadoProgress?: number;
  /** animação forçada do Traje do Criador (batalha/menu) */
  criadorAnim?: CriadorAnim;
  /** 0..1 progresso da animação forçada do Traje do Criador */
  criadorProgress?: number;
  /** animação forçada do Manto Sombrio (batalha/menu) */
  sombrioAnim?: SombrioAnim;
  /** 0..1 progresso da animação forçada do Manto Sombrio */
  sombrioProgress?: number;
  /** animação forçada do Personagem Principal (ataque/dano/morte) */
  principalAnim?: PrincipalAnim;
  /** 0..1 progresso da animação forçada do Personagem Principal */
  principalProgress?: number;
  /** sem a sombra dos pés (herói sentado na montaria) */
  hideShadow?: boolean;
  /** fase do andar amarrada na distância realmente
      percorrida no mapa (1 unidade = 1 pose, ciclo de 4
      poses a cada 64px): TODOS os trajes e o personagem
      genérico leem a mesma fase, então nenhum desliza.
      Sem ela (prévia/batalha) vale o relógio `frame` */
  walkPhase?: number;
}

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];

const OUTLINE = "#2b1a12";

export function drawPerson(
  ctx: Ctx, cx: number, feetY: number, u: number,
  app: Appearance, dir: Dir, frame: number, moving: boolean,
  opts: PersonOpts = {},
) {
  /* Personagem Principal: só recortes reais da folha de Cauã,
     nas quatro direções, com a espadinha azul sempre na mão no
     ataque — folha masculina ou feminina conforme o sexo
     escolhido na criação. Arma, armadura, elmo, escudo e botas
     equipados NÃO entram no desenho — a imagem nunca muda com
     o equipamento (só os números mudam); ver principal.ts */
  if (app.style === "principal") {
    drawPrincipal(ctx, cx, feetY, u, dir, frame, moving, {
      gender: app.gender,
      time: opts.time,
      run: opts.run,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      /* ataque 0 é "não está atacando" nas prévias (HeroSprite
         sempre passa o progresso, 0 parado): sem isso o
         Principal ficava travado no primeiro quadro de ataque
         na seleção/Status e nunca mostrava o parado/andando */
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Cavaleiro das sprites revisadas do ZIP de Cauã:
     4 direções retas e ataque de frente/lado (ver
     cavaleiro.ts); usa o mesmo canal de animação do Principal */
  if (app.style === "cavaleiro") {
    drawCavaleiro(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Cavaleiro da Capa Vermelha: Knight do pacote Top-Down
     Heroes que Cauã mandou, 4 direções retas, sem as linhas
     de correr — só anda (ver capa-vermelha.ts); usa o mesmo
     canal de animação do Principal, igual ao Cavaleiro */
  if (app.style === "capa-vermelha") {
    drawCapaVermelha(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Guerreiro de Preto: parado do PixelLab nas 4 direções
     retas, andar balançando no bloco, sem correr (ver
     preto.ts); usa o mesmo canal de animação do Principal,
     igual aos cavaleiros */
  if (app.style === "preto") {
    drawPreto(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Guerreiro da Capa Azul: recortes da folha 3x3 de Cauã,
     4 direções retas, ataque/dano/morte da folha, sem
     correr (ver capa-azul.ts); traje opcional do Status —
     o Cavaleiro segue o principal/padrão. Usa o mesmo
     canal de animação do Principal, igual aos cavaleiros */
  if (app.style === "capa-azul") {
    drawCapaAzul(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Cavaleiro Preto: recortes das duas folhas de
     protótipo de Cauã, 4 direções retas, ataque/dano/
     morte das folhas, sem correr (ver cavaleiro-preto.ts);
     traje opcional do Status no teste — o Cavaleiro segue
     o principal/padrão. Usa o mesmo canal de animação do
     Principal, igual aos cavaleiros */
  if (app.style === "cavaleiro-preto") {
    drawCavaleiroPreto(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Leon: recortes da folha gerada de Cauã, caminhando
     nas 4 direções com 8 quadros por direção, sem correr
     (ver leon.ts); traje opcional do Status no teste — o
     Cavaleiro segue o principal/padrão. Usa o mesmo canal
     de animação do Principal, igual aos cavaleiros */
  if (app.style === "leon") {
    drawLeon(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Jogador Principal novo: folhas LPC do ZIP de Cauã —
     parado (idle) e caminhando (walk, espada na mão) nas
     4 direções retas, sem correr, corte de espada da folha
     na luta, dano/morte da folha hurt e sentado da folha
     sit (ver principal-lpc.ts); é o personagem principal/
     padrão agora. Usa o mesmo canal de animação do
     Principal, igual aos cavaleiros */
  if (app.style === "principal-lpc") {
    drawPrincipalLpc(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Guerreiro do Cachecol Vermelho: recortes das folhas
     que Cauã mandou — parado (idle) e caminhando (walk,
     espada na mão) nas 4 direções retas, sem correr, e o
     corte de espada com arco azul da folha na luta (ver
     cachecol.ts); traje opcional do Status no teste — o
     Personagem Principal segue o principal/padrão. Usa o
     mesmo canal de animação do Principal, igual aos
     cavaleiros */
  if (app.style === "cachecol-vermelho") {
    drawCachecol(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Cabeça de Abóbora: folhas LPC do ZIP de Cauã, só o
     básico por enquanto — parado (idle) e caminhando
     (walk) nas 4 direções retas, sem correr e sem emote
     (ver abobora.ts); traje opcional do Status no teste —
     o Cavaleiro segue o principal/padrão. Usa o mesmo
     canal de animação do Principal, igual aos cavaleiros */
  if (app.style === "abobora") {
    drawAbobora(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Musculoso: folhas LPC do ZIP de Cauã, só o básico —
     parado (idle) e caminhando (walk, machado na mão) nas
     4 direções retas, sem correr (ver musculoso.ts); traje
     opcional do Status no teste — o Cavaleiro segue o
     principal/padrão. Usa o mesmo canal de animação do
     Principal, igual aos cavaleiros */
  if (app.style === "musculoso") {
    drawMusculoso(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Orelha de Gato: recorte da folha que Cauã mandou —
     parado (idle) e caminhando (walk) nas 4 direções
     retas, sem correr, e o corte de katana da folha na
     luta (ver gato.ts); traje
     opcional do Status no teste — o Cavaleiro segue o
     principal/padrão. Usa o mesmo canal de animação do
     Principal, igual aos cavaleiros */
  if (app.style === "gato") {
    drawGato(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Trajes do 64x64 Hero Pack: os 16 heróis do ZIP de Cauã,
     uma pose de frente 64x64 cada, sem redesenho (ver
     hero-pack.ts); trajes opcionais do Status no teste — o
     Cavaleiro segue o principal/padrão. Usa o mesmo canal de
     animação do Principal, igual aos cavaleiros */
  if (isHeroPackStyle(app.style)) {
    drawHeroPack(ctx, app.style, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      anim: opts.principalAnim,
      animProgress: opts.principalProgress,
      attack: opts.attack !== undefined && opts.attack > 0 ? opts.attack : undefined,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Personagem base (começo do jogo): só recortes reais da folha
     de Cauã, masculino ou feminino conforme o sexo escolhido na
     criação, nas quatro direções (ver base.ts) */
  if (app.style === "base") {
    drawBase(ctx, cx, feetY, u, app.gender, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      attack: opts.attack,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Traje do Criador: só recortes reais da folha de Cauã, nas
     quatro direções, correndo e com vórtice azul (ver criador.ts) */
  if (app.style === "criador") {
    drawCriador(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      anim: opts.criadorAnim,
      animProgress: opts.criadorProgress,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Manto Sombrio: só recortes reais da folha de Cauã, nas
     quatro direções e com chama roxa (ver sombrio.ts) */
  if (app.style === "sombrio") {
    drawSombrio(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      anim: opts.sombrioAnim,
      animProgress: opts.sombrioProgress,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Casaco Prateado: só recortes reais da folha de Cauã, nas
     quatro direções, correndo e com aura azul (ver prateado.ts) */
  if (app.style === "prateado") {
    drawPrateado(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      anim: opts.prateadoAnim,
      animProgress: opts.prateadoProgress,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Coelho Sombrio: só recortes reais da folha top-down de Cauã,
     nas quatro direções, sem redesenho por código (ver coelho.ts) */
  if (app.style === "coelho") {
    drawCoelho(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      anim: opts.coelhoAnim,
      animProgress: opts.coelhoProgress,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  /* Guerreiro Dourado: só recortes reais da folha de Cauã, sem
     redesenho por código (ver golden.ts) */
  if (app.style === "dourado") {
    drawGolden(ctx, cx, feetY, u, dir, frame, moving, {
      time: opts.time,
      run: opts.run,
      anim: opts.goldenAnim,
      animProgress: opts.goldenProgress,
      hideShadow: opts.hideShadow,
      walkPhase: opts.walkPhase,
    });
    return;
  }
  const ninja = app.style === "ninja";
  const coat = app.style === "casaco";
  const heroLook = ninja || coat;
  const identity = opts.identity
    ?? (heroLook ? "heroi" : opts.beard ? "anciao" : opts.apron ? "lina" : opts.small ? "mika" : "aldeao");
  const elder = identity === "anciao" || !!opts.beard;
  const lina = identity === "lina" || !!opts.apron;
  const tom = identity === "tom";
  const mika = identity === "mika" || !!opts.small;
  const companion = identity === "caua-jr";
  const female = app.gender === "feminino" && !elder;

  const p = u; // 1 pixel do sprite — mesma escala-base para todos, Mika inclusive
  const side = dir === "left" || dir === "right";
  const back = dir === "up";
  const flip = dir === "left" ? -1 : 1;
  const time = opts.time ?? 0;
  const atk = Math.max(0, Math.min(1, opts.attack ?? 0));
  const atkSwing = Math.sin(atk * Math.PI);

  /* ciclo de andar suave: frame avança ~9/s no mapa. O herói ninja
     corre: frame avança mais rápido no mapa e o corpo balança mais,
     inclinado para a frente, como na folha de sprites de Cauã. */
  const runAmt = ninja && moving ? Math.max(0, Math.min(1, opts.run ?? 1)) : 0;
  const run = runAmt > 0.02;
  /* com walkPhase, a passada vem da distância percorrida
     (1 unidade = quarto de ciclo, igual aos trajes recortados);
     sem ela, o relógio `frame` das prévias */
  const phase = !moving ? 0
    : opts.walkPhase !== undefined ? opts.walkPhase * (Math.PI / 2)
    : frame * (Math.PI / 2);
  const swing = moving ? Math.sin(phase) : 0;
  const swingCos = moving ? Math.cos(phase) : 0;
  const bob = moving ? -Math.abs(swingCos) * (0.9 + runAmt * 1.3) : Math.sin(time * 2.4) * 0.35;
  const breath = moving ? 0 : Math.sin(time * 2.4) * 0.3;

  /* ---------- paleta quente em camadas ---------- */
  const skin = "#f3bd8d";
  const skinL = "#ffd8ab";
  const skinD = "#cf8656";
  const hairBase = ninja ? "#f2c230" : coat ? "#e8edf7" : elder ? "#eceaf2" : app.hair.startsWith("#") ? app.hair : "#3a2410";
  const hairL = ninja ? "#ffe45e" : coat || elder ? "#ffffff" : shade(hairBase, 40);
  const hairD = ninja ? "#d99a16" : coat ? "#aebbd2" : elder ? "#c3c0d4" : shade(hairBase, -42);
  const hairDD = ninja ? "#b57a0e" : coat ? "#7f8fab" : elder ? "#9793ad" : shade(hairBase, -78);
  const clothBase = ninja ? "#ef7d1a" : coat ? "#f8f1de" : app.outfit.startsWith("#") ? app.outfit : "#2e6fd8";
  const clothL = ninja ? "#ff9a3c" : coat ? "#fffdf6" : shade(clothBase, 36);
  const clothD = ninja ? "#d95f0e" : coat ? "#ddd2b8" : shade(clothBase, -40);
  const clothDD = ninja ? "#b34a08" : coat ? "#b7a982" : shade(clothBase, -74);
  /* trim: azul-marinho no ninja (bandana/ombros/sandálias),
     marrom-dourado nos debruns do casaco branco */
  const trim = ninja ? "#1d3557" : coat ? "#a66a2c" : companion || elder ? "#e0a83c" : lina ? "#e56a4e" : tom ? "#c98a2d" : mika ? "#e56aa0" : "#e8b34b";
  const trimD = ninja ? "#12233c" : coat ? "#6f451a" : shade(trim, -52);
  const pants = ninja ? "#e06a12" : coat ? "#6f7687"
    : companion ? "#274156"
    : elder ? "#453a6e"
    : lina ? "#2f8f5b"
    : tom ? "#4a3a2c"
    : mika ? "#f2d16b"
    : female ? "#5a4a6e" : "#3c3f52";
  const pantsD = shade(pants, -38);
  const boot = ninja ? "#1d3557" : coat || tom ? "#6b3f1d" : mika ? "#a84a3a" : elder ? "#4a3220" : "#5a3a1e";
  const bootD = shade(boot, -34);
  const eyeColor = ninja ? "#1e6fd9" : coat ? "#1f9e57" : companion ? "#5a3a1a" : elder ? "#5a6a8a" : lina ? "#2e7a3c" : mika ? "#8a3a5e" : "#3a2410";

  const robe = elder || companion || (!heroLook && !lina && !tom && !mika &&
    (app.vocation === "mago" || app.vocation === "sacerdote"));
  const dress = lina || mika || (female && !robe && !heroLook);
  const mageHat = (companion || (!heroLook && app.vocation === "mago")) && !elder && !lina && !tom && !mika && !opts.helmetId;

  /* ---------- primitivas em grade de pixels ---------- */
  const R = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx + x * p, feetY + y * p, w * p + 0.7, h * p + 0.7);
  };
  const B = (x: number, y: number, w: number, h: number, color: string) => {
    R(x - 0.8, y - 0.8, w + 1.6, h + 1.6, OUTLINE);
    R(x, y, w, h, color);
  };

  /* rasteriza um polígono em células da grade e desenha com contorno
     grosso seguindo a silhueta — é isso que dá o pixel art de verdade,
     sem diagonal suave de vetor. */
  const raster = (pts: Pt[]): Map<number, [number, number][]> => {
    const rows = new Map<number, [number, number][]>();
    const ys = pts.map((pt) => pt[1]);
    const y0 = Math.floor(Math.min(...ys));
    const y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y < y1; y++) {
      const yc = y + 0.5;
      const hits: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i] as Pt;
        const b = pts[(i + 1) % pts.length] as Pt;
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          hits.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      hits.sort((m, n) => m - n);
      const spans: [number, number][] = [];
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const xa = Math.ceil((hits[i] as number) - 0.5);
        const xb = Math.floor((hits[i + 1] as number) - 0.5);
        if (xb >= xa) spans.push([xa, xb]);
      }
      if (spans.length) rows.set(y, spans);
    }
    return rows;
  };
  const drawRows = (rows: Map<number, [number, number][]>, color: string, outline: boolean) => {
    if (outline) {
      const filled = new Set<string>();
      for (const [y, spans] of rows) {
        for (const [xa, xb] of spans) for (let x = xa; x <= xb; x++) filled.add(`${x},${y}`);
      }
      const edge = new Map<number, number[]>();
      for (const key of filled) {
        const [xs, ys] = key.split(",");
        const x = Number(xs); const y = Number(ys);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!filled.has(`${x + dx},${y + dy}`)) {
              const list = edge.get(y + dy) ?? [];
              list.push(x + dx);
              edge.set(y + dy, list);
            }
          }
        }
      }
      ctx.fillStyle = OUTLINE;
      for (const [y, xs] of edge) {
        const uniq = [...new Set(xs)].sort((m, n) => m - n);
        let start = uniq[0] as number;
        let prev = start;
        for (let i = 1; i <= uniq.length; i++) {
          const x = uniq[i];
          if (x === undefined || x > prev + 1) {
            ctx.fillRect(cx + start * p, feetY + y * p, (prev - start + 1) * p + 0.7, p + 0.7);
            if (x !== undefined) start = x;
          }
          if (x !== undefined) prev = x;
        }
      }
    }
    ctx.fillStyle = color;
    for (const [y, spans] of rows) {
      for (const [xa, xb] of spans) {
        ctx.fillRect(cx + xa * p, feetY + y * p, (xb - xa + 1) * p + 0.7, p + 0.7);
      }
    }
  };
  const S = (pts: Pt[], color: string, outline = true) => drawRows(raster(pts), color, outline);
  const E = (ex: number, ey: number, rx: number, ry: number, color: string, outline = true) => {
    const pts: Pt[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      pts.push([ex + Math.cos(a) * rx, ey + Math.sin(a) * ry]);
    }
    S(pts, color, outline);
  };
  /* linha grossa em pixels (membros, arma, mechas) */
  const L = (x1: number, y1: number, x2: number, y2: number, width: number, color: string, outline = true) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2));
    const stamp = (w: number, c: string) => {
      ctx.fillStyle = c;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        ctx.fillRect(cx + (x - w / 2) * p, feetY + (y - w / 2) * p, w * p + 0.7, w * p + 0.7);
      }
    };
    if (outline) stamp(width + 1.7, OUTLINE);
    stamp(width, color);
  };
  const limb = (pts: Pt[], width: number, color: string) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i] as Pt; const b = pts[i + 1] as Pt;
      L(a[0], a[1], b[0], b[1], width, color);
    }
  };

  /* ---------- geometria do corpo ---------- */
  /* correndo, o ninja inclina o tronco para a frente: cabeça e ombros
     avançam na direção do movimento (de frente/costas, abaixa um pouco) */
  const leanX = run && side ? flip * (1.4 + runAmt * 2.2) : 0;
  const leanY = run ? (!side ? 0.9 + runAmt * 1.5 : 0.5 + runAmt * 0.8) : 0;
  const bodyX = moving && side ? flip * 0.7 : moving ? swing * 0.4 : 0;
  const headX = bodyX + leanX + (side ? flip * 2.4 : 0);
  const headY = -47 + bob + leanY;
  const headRx = side ? 10.5 : 13;
  const headRy = 11;
  const shoulderY = -35.5 + bob + breath * 0.4 + leanY;
  const shoulderW = side ? 8 : 12.5;
  const waistY = -21 + bob * 0.4 + leanY * 0.4;
  const hipY = -19.5 + bob * 0.3;
  /* jaqueta do ninja termina no quadril: pernas livres para correr */
  const hemY = coat ? -6.3 : ninja ? waistY + 2.8 : robe ? -8.5 : dress ? -10.5 : waistY + 1.5;
  const hemW = ninja ? (side ? 8.6 : 12.4) : side ? 9.5 : 14.5;

  /* sombra oval nos pés (alarga na corrida, com poeira atrás) */
  if (!opts.hideShadow) {
    ctx.fillStyle = "rgba(20,12,6,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx + bodyX * p, feetY + 0.9 * p, (13.5 + runAmt * 3.4) * p, 2.9 * p, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (runAmt > 0.45) {
    const dustDir = side ? -flip : 0;
    for (let i = 0; i < 3; i++) {
      const tDust = ((phase / (Math.PI * 2) + i / 3) % 1 + 1) % 1;
      const dxDust = dustDir * (9 + tDust * 13) + (dustDir === 0 ? (i - 1) * 7 : 0);
      ctx.fillStyle = `rgba(216,196,160,${(0.34 * (1 - tDust) * runAmt).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(cx + (bodyX + dxDust) * p, feetY + (0.4 - tDust * 2.2) * p,
        (2.6 + tDust * 3.4) * p, (1.5 + tDust * 1.7) * p, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- equipamento ---------- */
  /* versão de raridade dropada ("base@raridade") usa o mesmo
     visual do item base: só o id antes do "@" importa aqui */
  const baseEquipId = (id: string | undefined) => (id ?? "").split("@")[0] ?? "";
  const weaponId = baseEquipId(opts.weaponId);
  const helmetId = baseEquipId(opts.helmetId);
  const bootsId = baseEquipId(opts.bootsId);
  /* Regra de Cauã: arma equipada do jogador NÃO aparece na mão do
     personagem — nem no mapa, nem na batalha, nem nas prévias.
     Ela fica só nos equipamentos (bags/armadura) e o dano dela
     continua contando normalmente nos números. Vale para espada,
     arco, cajado e qualquer arma, equipada ou a inicial da
     vocação. Só os acessórios dos NPCs/Cauã jr continuam na mão
     deles (martelo do Tom, flor da Mika, cesta da Lina e cajado
     do Ancião/Cauã jr), e os efeitos de ataque dos trajes
     recortados seguem como estavam. */
  const weaponKind: string = tom ? "hammer"
    : mika ? "flower"
    : lina ? "basket"
    : elder || companion ? "staff"
    : "none";
  const armorId = baseEquipId(opts.armorId);
  const armor = !heroLook && armorId
    ? armorId === "armadura-cristal" ? { main: "#8a5fd0", light: "#c77dff", dark: "#5d3a9e", trim: "#e3c6ff" }
      : armorId === "armadura-malha" ? { main: "#9aa4b5", light: "#c7d0de", dark: "#6e7889", trim: "#e8edf5" }
      : { main: "#a8743d", light: "#c98f4e", dark: "#7a4a22", trim: "#f2d16b" }
    : !heroLook && app.vocation === "guerreiro" && !lina && !tom && !mika
      ? { main: "#9aa4b5", light: "#c7d0de", dark: "#6e7889", trim: "#f2d16b" }
      : null;
  const shieldId = heroLook ? "" : (baseEquipId(opts.shieldId) || undefined)
    ?? (app.vocation === "guerreiro" && !lina && !tom && !mika ? "escudo-carvalho" : "");
  const shieldColors = shieldId === "escudo-gelo" ? { main: "#8fdcff", dark: "#2e7ad8", gem: "#ffffff" }
    : shieldId === "escudo-ferro" ? { main: "#9aa4b5", dark: "#5d6878", gem: "#f2d16b" }
    : { main: "#a8743d", dark: "#6b4423", gem: "#f2d16b" };

  /* ---------- cabelo comprido / caudas atrás do corpo ---------- */
  const ninjaSway = heroLook ? (moving ? Math.sin(phase - 0.9) * 1.7 : Math.sin(time * 2.4) * 0.4)
    + (side ? -flip * 1.6 : 0) : 0;
  if (female && !mika && !back) {
    /* massa de cabelo atrás dos ombros */
    const hx = headX + (side ? -flip * 3 : 0);
    S([
      [hx - headRx - 1, headY - 4], [hx + headRx + 1, headY - 4],
      [hx + headRx + 0.5, -25 + bob], [hx + headRx - 3.5, -27.5 + bob],
      [hx, -25.5 + bob], [hx - headRx + 3.5, -27.5 + bob],
      [hx - headRx - 0.5, -25 + bob],
    ], hairD);
  }
  if (coat) {
    /* barra traseira do casaco balançando atrás das pernas */
    const tx = bodyX + ninjaSway;
    const tw = back ? hemW : side ? 8.5 : hemW - 1;
    S([
      [tx - shoulderW + 1, shoulderY + 6], [tx + shoulderW - 1, shoulderY + 6],
      [tx + tw, hemY - 1], [tx + tw * 0.55, hemY + 1.6], [tx, hemY - 0.4],
      [tx - tw * 0.55, hemY + 1.6], [tx - tw, hemY - 1],
    ], clothD);
    R(tx - tw + 1.5, hemY - 2.6, tw * 2 - 3, 1.4, trimD);
    if (back) {
      for (const off of [-0.55, 0, 0.55]) {
        L(bodyX + off * shoulderW, shoulderY + 7, tx + off * tw, hemY - 1.5, 1.3, off === 0 ? trimD : trim, false);
      }
    }
  }
  if (ninja) {
    /* caudas da bandana voando atrás da cabeça — correndo, esticam
       para trás e ondulam com a passada, como na folha de sprites */
    const tailDir = side ? -flip : back ? 0 : -1;
    const knotX = headX + (side ? -flip * (headRx - 1.5) : back ? 0 : -headRx + 1.5);
    const knotY = headY - 4.6;
    const tailLen = 11 + runAmt * 7.5;
    const wave = run ? Math.sin(phase - 0.7) * 2.8 : Math.sin(time * 3) * 0.8;
    for (const spread of [-2.2, 1.9]) {
      const tipX = knotX + tailDir * tailLen + (back ? spread * 1.7 : 0);
      const tipY = knotY + (run ? -0.6 : 5.2) + spread + wave * (spread > 0 ? 1 : 0.55);
      const midX = knotX + tailDir * tailLen * 0.55 + (back ? spread : 0);
      const midY = knotY + (run ? -2.2 : 2) + spread * 0.6 + wave * 0.5;
      S([
        [knotX, knotY - 1.1], [midX, midY - 1.25], [tipX, tipY],
        [midX, midY + 1.35], [knotX, knotY + 1.2],
      ], spread > 0 ? trimD : trim);
    }
    E(knotX, knotY, 2, 2, trimD);
    /* bolsinha cinza-esverdeada atrás do quadril */
    const pouchX = bodyX + (side ? -flip * (hemW - 0.5) : back ? 6.4 : -hemW + 0.5);
    const pouchY = waistY + 2.2 + (run ? Math.abs(swingCos) * 0.9 : 0);
    S([
      [pouchX - 3.9, pouchY], [pouchX + 3.9, pouchY],
      [pouchX + 3.4, pouchY + 6.6], [pouchX - 3.4, pouchY + 6.6],
    ], "#8a927f");
    R(pouchX - 3.9, pouchY, 7.8, 2, "#6e7763");
    E(pouchX, pouchY + 3.4, 1.3, 1.3, "#565f4c", false);
  }
  if (!heroLook && app.vocation === "arqueiro" && !lina && (back || side)) {
    /* aljava nas costas com flechas */
    const qx = bodyX + (side ? -flip * 7.5 : 7);
    S([[qx - 3.4, shoulderY + 2], [qx + 3.4, shoulderY + 2], [qx + 2.6, waistY + 3], [qx - 2.6, waistY + 3]], "#7a4a22");
    R(qx - 3.4, shoulderY + 2, 6.8, 1.8, "#96602f");
    for (const off of [-1.8, 0, 1.8]) {
      L(qx + off, shoulderY + 2.5, qx + off * 1.5, shoulderY - 4.5, 1.1, "#c98a2d", false);
      S([[qx + off * 1.5 - 1.5, shoulderY - 6], [qx + off * 1.5 + 1.5, shoulderY - 6], [qx + off * 1.5, shoulderY - 3.6]], "#e8452c", false);
    }
  }

  /* ---------- pernas e botas ---------- */
  interface Foot { x: number; lift: number; depth: number }
  let footNear: Foot;
  let footFar: Foot;
  if (side) {
    /* passada larga de corrida: um pé bem à frente, outro bem atrás */
    const stride = 7.5 + runAmt * 5.2;
    const liftMax = 2.6 + runAmt * 3.1;
    footNear = { x: bodyX + flip * (3.5 + swing * stride), lift: moving ? Math.max(0, swingCos) * liftMax : 0, depth: 0 };
    footFar = { x: bodyX + flip * (-2.5 - swing * stride), lift: moving ? Math.max(0, -swingCos) * liftMax : 0, depth: 0 };
  } else {
    const liftMax = 2.6 + runAmt * 3;
    const spread = 0.8 + runAmt * 0.9;
    footNear = { x: bodyX + 6 + (moving ? swing * spread : 0), lift: moving ? Math.max(0, -swing) * liftMax : 0, depth: run ? Math.max(0, swing) * 1.6 - Math.max(0, -swing) * 1.2 : 0 };
    footFar = { x: bodyX - 6 + (moving ? swing * spread : 0), lift: moving ? Math.max(0, swing) * liftMax : 0, depth: run ? Math.max(0, -swing) * 1.6 - Math.max(0, swing) * 1.2 : 0 };
  }
  const drawLeg = (hipX: number, foot: Foot, dark: boolean) => {
    /* correndo, o joelho dobra mais e sobe junto com o pé levantado */
    const kneeX = hipX + (foot.x - hipX) * 0.5 + (side ? flip * (run ? 2.4 : 1.2) : 0);
    const kneeY = -11 + bob * 0.3 - foot.lift * (run ? 0.62 : 0.35) + foot.depth * 0.4;
    const ankleY = -4.6 - foot.lift + foot.depth;
    limb([[hipX, hipY], [kneeX, kneeY], [foot.x, ankleY]], 5.6, dark ? pantsD : pants);
    L(hipX - 1.2, hipY + 1, kneeX - 1.2, kneeY, 1.4, dark ? pants : shade(pants, 30), false);
    if (ninja && !dark) {
      /* faixa branca enrolada na coxa com coldre escuro por cima */
      const wrapX = hipX + (kneeX - hipX) * 0.42;
      const wrapY = hipY + (kneeY - hipY) * 0.42;
      L(wrapX - 2.6, wrapY - 1.8, wrapX + 2.6, wrapY + 1.8, 3.4, "#f4f1e8", false);
      const holsterDir = side ? flip : 1;
      S([
        [wrapX + holsterDir * 1.4, wrapY - 3.4], [wrapX + holsterDir * 5.2, wrapY - 2.6],
        [wrapX + holsterDir * 4.6, wrapY + 3.6], [wrapX + holsterDir * 1.2, wrapY + 3],
      ], trimD);
      R(wrapX + holsterDir * 2.2 - 0.7, wrapY - 1.6, 1.5, 1.5, "#c7d0de");
    }
    const toeDir = side ? flip : foot.x >= bodyX ? 1 : -1;
    const by = -5.4 - foot.lift + foot.depth;
    if (ninja) {
      /* sandália azul-marinho de dedos de fora, com tira no tornozelo.
         Botas equipadas valem nos números e não são desenhadas, para
         não apagar o traje. */
      B(foot.x - 3, by + 0.8, 6, 3.8, dark ? bootD : boot);
      R(foot.x - 3, by + 0.8, 6, 1.2, trimD);
      S([
        [foot.x - 3.4, by + 3.6], [foot.x + 3.4, by + 3.6],
        [foot.x + 3.4 + toeDir * 2.8, by + 4.8], [foot.x + 3.4 + toeDir * 2.8, by + 6],
        [foot.x - 3.4, by + 6],
      ], dark ? bootD : boot);
      /* dedos aparecendo na frente da sandália */
      R(foot.x + toeDir * 3.4 - (toeDir > 0 ? 0 : 2.4), by + 4.1, 2.4, 1.5, dark ? skinD : skin);
      R(Math.min(foot.x - 3.4, foot.x + 3.4 + toeDir * 2.8), by + 5.2,
        Math.abs(6.8 + toeDir * 2.8), 1, trimD);
      return;
    }
    /* bota de cano alto com sola e biqueira */
    B(foot.x - 3.1, by, 6.2, 4.6, dark ? bootD : boot);
    R(foot.x - 3.1, by, 6.2, 1.3, trimD);
    S([
      [foot.x - 3.4, by + 3.4], [foot.x + 3.4, by + 3.4],
      [foot.x + 3.4 + toeDir * 2.6, by + 4.6], [foot.x + 3.4 + toeDir * 2.6, by + 6],
      [foot.x - 3.4, by + 6],
    ], dark ? bootD : boot);
    R(Math.min(foot.x - 3.4, foot.x + 3.4 + toeDir * 2.6), by + 5.1,
      Math.abs(6.8 + toeDir * 2.6), 1, "#2e1c0c");
    if (bootsId === "botas-reforcadas") {
      R(foot.x + toeDir * 3.4 - 1, by + 3.6, 2.6, 1.8, "#c7d0de");
    }
    if (bootsId === "botas-vento") {
      S([[foot.x - toeDir * 3, by + 0.6], [foot.x - toeDir * 7, by - 1.6],
        [foot.x - toeDir * 5.6, by + 1.8], [foot.x - toeDir * 7.4, by + 2.2],
        [foot.x - toeDir * 3.2, by + 3.4]], "#bfe8ff");
    }
  };
  const hipNearX = bodyX + (side ? flip * 1.5 : 4.2);
  const hipFarX = bodyX + (side ? -flip * 1.5 : -4.2);
  drawLeg(hipFarX, footFar, true);
  drawLeg(hipNearX, footNear, false);

  /* ---------- braços (posições) ---------- */
  const armSwing = moving ? swing * 3.4 : Math.sin(time * 2.4) * 0.35;
  let handNear: Pt;
  let handFar: Pt;
  if (run) {
    /* punhos fechados bombeando na altura do peito, ao contrário das
       pernas: braço da frente sobe quando a perna de trás avança */
    const pump = swing * (3.6 + runAmt * 3);
    if (side) {
      handNear = [bodyX + leanX + flip * (7.5 - pump), -24.5 + bob + Math.abs(pump) * 0.28];
      handFar = [bodyX + leanX - flip * (3.5 + pump), -24 + bob + Math.abs(pump) * 0.2];
    } else {
      handNear = [bodyX + shoulderW + 1.8, -24.5 + bob + pump * 0.72];
      handFar = [bodyX - shoulderW - 1.8, -24.5 + bob - pump * 0.72];
    }
  } else if (side) {
    handNear = [bodyX + flip * (8.5 - armSwing * 1.15), -20.5 + bob + Math.abs(armSwing) * 0.22];
    handFar = [bodyX - flip * (5.5 - armSwing * 1.15), -20.5 + bob];
  } else {
    handNear = [bodyX + shoulderW + 2.8, -20.5 + bob + armSwing * 0.55];
    handFar = [bodyX - shoulderW - 2.8, -20.5 + bob - armSwing * 0.55];
  }
  if (atkSwing > 0) {
    handNear = [handNear[0] + (side ? flip : 1) * atkSwing * 2.4, handNear[1] - atkSwing * 4.5];
  }
  const sleeveW = robe ? 7.2 : heroLook ? 6.2 : 5.6;
  const drawArm = (dirS: number, hand: Pt, dark: boolean) => {
    const shX = bodyX + leanX * 0.72 + dirS * (shoulderW - 1.6);
    /* correndo, o cotovelo dobra para baixo e o antebraço sobe até o punho */
    const elbow: Pt = run
      ? [(shX + hand[0]) / 2 + dirS * 2.6, Math.max(shoulderY + 8.5, hand[1] + 5.4)]
      : [(shX + hand[0]) / 2 + dirS * 1.6, (shoulderY + hand[1]) / 2 + 1.2];
    const shortSleeve = lina || tom || mika;
    limb([[shX, shoulderY + 2.2], elbow], sleeveW, dark ? clothD : clothBase);
    if (ninja) {
      /* ombro azul-marinho da jaqueta sobre o começo da manga */
      E(shX, shoulderY + 2.6, 4.3, 3.9, dark ? trimD : trim);
      E(shX - dirS * 1.2, shoulderY + 1.2, 2.1, 1.6, "#2c4a73", false);
    }
    if (shortSleeve) {
      limb([elbow, hand], 4.4, dark ? skinD : skin);
      L(elbow[0] - dirS * 1.8, elbow[1] - 1.4, elbow[0] + dirS * 1.8, elbow[1] + 1.4, 2.2, dark ? clothDD : clothD, false);
    } else {
      limb([elbow, hand], sleeveW - 0.7, dark ? clothD : clothBase);
      /* punho com debrum */
      const cuff: Pt = [elbow[0] + (hand[0] - elbow[0]) * 0.76, elbow[1] + (hand[1] - elbow[1]) * 0.76];
      L(cuff[0], cuff[1], hand[0], hand[1], sleeveW - 0.2, dark ? trimD : trim, false);
      if (robe) {
        /* manga larga caindo em ponta */
        S([[elbow[0] - 3.4, elbow[1] + 1], [elbow[0] + 3.4, elbow[1] + 1],
          [hand[0] + dirS * 1.5, hand[1] + 3.4], [hand[0] - dirS * 2.5, hand[1] + 1]], dark ? clothDD : clothD);
      }
    }
    E(hand[0], hand[1], 2.7, 3, dark ? skinD : skin);
  };
  const nearDir = side ? flip : 1;
  /* braço de trás primeiro (atrás do tronco) */
  drawArm(-nearDir, handFar, true);

  /* ---------- tronco e roupa ---------- */
  const torsoTop = shoulderY;
  const torsoTopX = bodyX + leanX * 0.72;
  const torsoBot = heroLook || robe || dress ? hemY : waistY + 2;
  const torsoBotW = heroLook || robe || dress ? hemW : shoulderW - 1.6;
  S([
    [torsoTopX - shoulderW, torsoTop + 2.4], [torsoTopX - shoulderW * 0.68, torsoTop - 0.6],
    [torsoTopX + shoulderW * 0.68, torsoTop - 0.6], [torsoTopX + shoulderW, torsoTop + 2.4],
    [bodyX + torsoBotW, torsoBot], [bodyX - torsoBotW, torsoBot],
  ], clothBase);
  /* luz à esquerda, sombra à direita */
  S([
    [torsoTopX - shoulderW, torsoTop + 2.4], [torsoTopX - shoulderW * 0.68, torsoTop - 0.6],
    [torsoTopX - shoulderW * 0.18, torsoTop - 0.6], [bodyX - torsoBotW * 0.3, torsoBot],
    [bodyX - torsoBotW, torsoBot],
  ], clothL, false);
  S([
    [torsoTopX + shoulderW * 0.42, torsoTop - 0.6], [torsoTopX + shoulderW, torsoTop + 2.4],
    [bodyX + torsoBotW, torsoBot], [bodyX + torsoBotW * 0.38, torsoBot],
  ], clothD, false);

  if (coat) {
    if (back) {
      for (const off of [-0.58, 0, 0.58]) {
        L(bodyX + off * shoulderW, torsoTop + 1.5, bodyX + off * hemW + ninjaSway * 0.5, hemY - 1.6,
          1.5, off === 0 ? trimD : trim, false);
      }
      R(bodyX - 5, torsoTop - 2.2, 10, 2.6, clothD); // gola alta
      R(bodyX - 5, torsoTop + 0.1, 10, 1.2, trim);
    } else {
      /* camisa clara no meio do casaco aberto */
      const openCx = bodyX + (side ? flip * 2.8 : 0);
      const openW = side ? 3.4 : 5;
      S([
        [openCx - openW, torsoTop - 0.4], [openCx + openW, torsoTop - 0.4],
        [openCx + openW * 0.86, waistY + 2.4], [openCx - openW * 0.86, waistY + 2.4],
      ], "#ddd6c6");
      S([[openCx + openW * 0.35, torsoTop - 0.4], [openCx + openW, torsoTop - 0.4],
        [openCx + openW * 0.86, waistY + 2.4], [openCx + openW * 0.3, waistY + 2.4]], "#b3aa93", false);
      L(openCx, torsoTop + 2.6, openCx, waistY + 1.6, 1.1, "#a89e83", false);
      for (const by of [5.2, 8.4, 11.6]) R(openCx + 1.5, torsoTop + by, 1.5, 1.5, trimD);
      /* cinto sobre a camisa */
      R(openCx - openW, waistY + 0.4, openW * 2, 2.6, trimD);
      B(openCx - 1.7, waistY + 0.6, 3.4, 2.2, "#e8b34b");
      /* calça cinza aparecendo na abertura do casaco, da cintura até
         as botas, entre as abas longas das laterais */
      const pantsW = side ? 3.6 : 5.2;
      S([
        [openCx - pantsW, waistY + 2.2], [openCx + pantsW, waistY + 2.2],
        [openCx + pantsW + 1.9, hemY + 0.5], [openCx + 1.3, hemY + 0.5],
        [openCx, hemY - 3.2], [openCx - 1.3, hemY + 0.5],
        [openCx - pantsW - 1.9, hemY + 0.5],
      ], pants);
      S([[openCx + pantsW * 0.3, waistY + 2.2], [openCx + pantsW, waistY + 2.2],
        [openCx + pantsW + 1.9, hemY + 0.5], [openCx + 1.3, hemY + 0.5],
        [openCx + pantsW * 0.24, hemY - 2.6]], pantsD, false);
      L(openCx, waistY + 3, openCx, hemY - 3.4, 1.1, pantsD, false);
      /* abas brancas com debrum ao longo da abertura e listra paralela */
      const panel = (dirS: number, widthScale: number, light: boolean) => {
        const inner = openCx + dirS * openW;
        const outerTop = bodyX + dirS * shoulderW * widthScale;
        const outerHem = bodyX + dirS * hemW * widthScale + ninjaSway * 0.55;
        S([
          [inner, torsoTop - 0.4], [outerTop, torsoTop + 2],
          [outerHem, hemY], [inner + dirS * 3.4, hemY],
        ], light ? clothL : clothBase, false);
        L(inner, torsoTop + 0.4, inner + dirS * 3.4, hemY - 0.8, 1.7, trim, false);
        L(inner + dirS * 3.2, torsoTop + 1.8, inner + dirS * 6.2, hemY - 2.2, 1.25, trim, false);
      };
      if (side) { panel(-flip, 0.92, false); panel(flip, 1.02, true); }
      else { panel(-1, 1, false); panel(1, 1, true); }
      R(bodyX - hemW + 1, hemY - 2.4, hemW * 2 - 2, 1.5, trim);
      /* lapelas */
      S([[openCx - openW - 2.2, torsoTop - 1], [openCx - 0.6, torsoTop - 1.4],
        [openCx - openW + 0.6, torsoTop + 5.4]], clothL);
      S([[openCx + openW + 2.2, torsoTop - 1], [openCx + 0.6, torsoTop - 1.4],
        [openCx + openW - 0.6, torsoTop + 5.4]], clothD);
      L(openCx - openW - 1.6, torsoTop - 0.6, openCx - openW + 0.4, torsoTop + 5, 1.3, trim, false);
      L(openCx + openW + 1.6, torsoTop - 0.6, openCx + openW - 0.4, torsoTop + 5, 1.3, trim, false);
      /* armadura/elmo/escudo equipados valem nos números e não são
         desenhados sobre o casaco: o visual da foto manda */
    }
  } else if (ninja) {
    /* jaqueta laranja do traje ninja: ombros azul-marinhos, gola branca
       alta, zíper no meio e barra azul-marinho no quadril. Armadura,
       elmo, escudo e botas equipados valem nos números e não são
       desenhados sobre o traje: o visual da foto manda. */
    const cxT = torsoTopX + (side ? flip * 1.8 : 0);
    /* faixa azul-marinho dos ombros, descendo em diagonal no peito */
    S([
      [torsoTopX - shoulderW, torsoTop + 2.4], [torsoTopX - shoulderW * 0.68, torsoTop - 0.6],
      [torsoTopX + shoulderW * 0.68, torsoTop - 0.6], [torsoTopX + shoulderW, torsoTop + 2.4],
      [torsoTopX + shoulderW * 0.82, torsoTop + 7.6], [cxT + shoulderW * 0.3, torsoTop + 5.4],
      [cxT - shoulderW * 0.3, torsoTop + 5.4], [torsoTopX - shoulderW * 0.82, torsoTop + 7.6],
    ], trim, false);
    S([
      [torsoTopX + shoulderW * 0.34, torsoTop - 0.6], [torsoTopX + shoulderW * 0.68, torsoTop - 0.6],
      [torsoTopX + shoulderW, torsoTop + 2.4], [torsoTopX + shoulderW * 0.82, torsoTop + 7.6],
      [cxT + shoulderW * 0.3, torsoTop + 5.4], [torsoTopX + shoulderW * 0.34, torsoTop + 5],
    ], trimD, false);
    if (back) {
      /* costas: gola branca alta e costura no meio da jaqueta */
      R(cxT - 5.4, torsoTop - 2.6, 10.8, 3.2, "#f4f1e8");
      R(cxT - 5.4, torsoTop + 0.2, 10.8, 1.1, "#cfc9b8");
      L(cxT, torsoTop + 5.6, bodyX, hemY - 2.2, 1.3, clothDD, false);
      for (const off of [-0.55, 0.55]) {
        L(cxT + off * shoulderW, torsoTop + 6.4, bodyX + off * hemW, hemY - 2.4, 1.2, clothD, false);
      }
    } else {
      /* gola branca alta aberta em V sobre o peito */
      S([[cxT - 6.2, torsoTop - 2.4], [cxT - 1.2, torsoTop - 2.8],
        [cxT - 2.6, torsoTop + 4.6], [cxT - 6.6, torsoTop + 2.2]], "#f4f1e8");
      S([[cxT + 6.2, torsoTop - 2.4], [cxT + 1.2, torsoTop - 2.8],
        [cxT + 2.6, torsoTop + 4.6], [cxT + 6.6, torsoTop + 2.2]], "#ddd8c8");
      S([[cxT - 2.4, torsoTop - 1.6], [cxT + 2.4, torsoTop - 1.6], [cxT, torsoTop + 3.4]], skinD, false);
      /* zíper fechado no meio da jaqueta */
      L(cxT, torsoTop + 3.6, bodyX + (cxT - torsoTopX) * 0.5, hemY - 1.8, 1.5, trimD, false);
      for (const zy of [6.4, 9.6, 12.8]) {
        R(cxT - 0.75, torsoTop + zy, 1.5, 1.1, "#c7d0de");
      }
      /* bolsinhos laterais da jaqueta */
      if (!side) {
        for (const dirS of [-1, 1]) {
          const px2 = bodyX + dirS * (hemW - 4.4);
          S([[px2 - 2.8, waistY - 2.6], [px2 + 2.8, waistY - 2.6],
            [px2 + 2.4, waistY + 1.4], [px2 - 2.4, waistY + 1.4]], clothD, false);
          R(px2 - 2.8, waistY - 2.6, 5.6, 1.2, trimD);
        }
      }
    }
    /* barra azul-marinho da jaqueta sobre o quadril */
    R(bodyX - hemW + 0.6, hemY - 2.5, hemW * 2 - 1.2, 2.5, trim);
    R(bodyX - hemW + 0.6, hemY - 2.5, hemW * 2 - 1.2, 0.9, "#2c4a73");
  } else if (robe) {
    /* manto com faixa, debrum na barra e runas/estrelas */
    if (!back) {
      S([[bodyX - 4.6, torsoTop - 0.4], [bodyX + 4.6, torsoTop - 0.4], [bodyX, torsoTop + 5.6]],
        companion ? "#f3dfae" : elder ? "#e8e2f2" : clothL);
      L(bodyX - shoulderW * 0.7, torsoTop + 2, bodyX + shoulderW * 0.55, waistY + 1, 2.6, trimD, false);
      E(bodyX + shoulderW * 0.2, torsoTop + 7.6, 1.9, 1.9, trim);
    }
    R(bodyX - hemW + 1, hemY - 2.6, hemW * 2 - 2, 1.7, trim);
    R(bodyX - hemW + 1, hemY - 4.4, hemW * 2 - 2, 1, trimD);
    for (const [ox, oy] of [[-7, -14], [6.5, -16.5], [-3, -11.5], [8, -12]] as Pt[]) {
      if (!side || ox * flip > 0) {
        R(bodyX + ox - 0.7, oy + bob * 0.4, 1.4, 1.4, trim);
        R(bodyX + ox - 1.6, oy + 0.35 + bob * 0.4, 3.2, 0.8, trim);
      }
    }
    if (companion && !back) {
      /* cachecol dourado do Cauã jr */
      S([[bodyX - 6.4, torsoTop - 1.6], [bodyX + 6.4, torsoTop - 1.6],
        [bodyX + 5.2, torsoTop + 2.6], [bodyX - 5.2, torsoTop + 2.6]], "#e0a83c");
      S([[bodyX + 3.4, torsoTop + 2], [bodyX + 6.6, torsoTop + 2],
        [bodyX + 7.4, torsoTop + 9.5], [bodyX + 4.4, torsoTop + 9.5]], "#c98a2d");
      R(bodyX + 4.4, torsoTop + 8.6, 3, 1.1, "#8a5a1a");
    }
    if (elder && !back) {
      /* livro de magias preso no cinto */
      B(bodyX + shoulderW - 1.5, waistY - 1, 5.6, 7, "#7a2e2e");
      R(bodyX + shoulderW - 0.6, waistY - 0.2, 3.8, 5.4, "#f3dfae");
      R(bodyX + shoulderW + 0.6, waistY + 1.6, 1.6, 1.6, "#e0a83c");
    }
  } else if (dress) {
    /* vestido com gola, cintura marcada e barra com renda */
    if (!back) {
      S([[bodyX - 4.2, torsoTop - 0.4], [bodyX + 4.2, torsoTop - 0.4], [bodyX, torsoTop + 4.6]], "#fff8e8");
      for (const by of [6.4, 9.2]) R(bodyX - 0.8, torsoTop + by, 1.6, 1.6, trim);
    }
    R(bodyX - shoulderW + 1, waistY - 1.6, (shoulderW - 1) * 2, 2.4, trimD);
    E(bodyX + (back ? 0 : shoulderW - 2.4), waistY - 0.4, 2.1, 1.7, trim);
    for (let i = -3; i <= 3; i++) {
      R(bodyX + i * (hemW / 3.4) - 1.1, hemY - 2, 2.2, 2, "#fff8e8");
    }
    if (lina && !back) {
      /* avental creme com bolso e alças — a lojista */
      const ax = bodyX + (side ? flip * 2 : 0);
      S([[ax - 6.6, torsoTop + 4.6], [ax + 6.6, torsoTop + 4.6],
        [ax + 7.6, hemY - 1.4], [ax - 7.6, hemY - 1.4]], "#f7f1de");
      S([[ax + 2.6, torsoTop + 4.6], [ax + 6.6, torsoTop + 4.6],
        [ax + 7.6, hemY - 1.4], [ax + 3.4, hemY - 1.4]], "#e2d5b8", false);
      L(ax - 5.4, torsoTop + 4.8, bodyX - 3.4, torsoTop - 0.2, 1.7, "#e2d5b8", false);
      L(ax + 5.4, torsoTop + 4.8, bodyX + 3.4, torsoTop - 0.2, 1.7, "#e2d5b8", false);
      B(ax - 3.2, waistY + 3.4, 6.4, 4.8, "#efe3c6");
      R(ax - 3.2, waistY + 3.4, 6.4, 1.3, trim);
      E(ax + 5.6, waistY + 5.4, 1.7, 1.7, "#e8b34b"); // moeda no bolso
    }
    if (mika && back) {
      /* laço grande nas costas */
      S([[bodyX, waistY - 1], [bodyX - 6.4, waistY - 4.4], [bodyX - 6.4, waistY + 2.6]], "#e56aa0");
      S([[bodyX, waistY - 1], [bodyX + 6.4, waistY - 4.4], [bodyX + 6.4, waistY + 2.6]], "#e56aa0");
      E(bodyX, waistY - 0.8, 2, 2, "#c94a82");
    }
  } else {
    /* túnica/roupa comum com gola, cinto e bolsinha */
    if (!back) {
      S([[bodyX - 4.4, torsoTop - 0.4], [bodyX + 4.4, torsoTop - 0.4], [bodyX, torsoTop + 4.8]],
        app.vocation === "sacerdote" ? "#f5efe0" : clothD);
      if (app.vocation === "sacerdote") {
        R(bodyX - 0.9, torsoTop + 5.6, 1.8, 7.4, "#f2d16b");
        R(bodyX - 2.9, torsoTop + 7.8, 5.8, 1.8, "#f2d16b");
      }
      if (app.vocation === "arqueiro") {
        L(bodyX - shoulderW * 0.72, torsoTop + 2.2, bodyX + shoulderW * 0.72, waistY + 0.6, 2.8, "#7a4a22", false);
      }
    }
    if (tom) {
      /* colete de couro do ferreiro sobre camisa clara, com fivelas */
      if (!back) {
        S([[bodyX - shoulderW + 0.6, torsoTop + 1.4], [bodyX - 3.2, torsoTop + 0.4],
          [bodyX - 3.8, waistY + 2], [bodyX - shoulderW + 1.4, waistY + 2]], "#6b4423", false);
        S([[bodyX + shoulderW - 0.6, torsoTop + 1.4], [bodyX + 3.2, torsoTop + 0.4],
          [bodyX + 3.8, waistY + 2], [bodyX + shoulderW - 1.4, waistY + 2]], "#5a3a1e", false);
        S([[bodyX - 3.2, torsoTop + 0.4], [bodyX + 3.2, torsoTop + 0.4],
          [bodyX + 3.8, waistY + 2], [bodyX - 3.8, waistY + 2]], "#c9a06a", false);
        for (const by of [4.6, 8, 11.4]) {
          R(bodyX - 4.6, torsoTop + by, 2.2, 1.5, "#e8b34b");
          R(bodyX + 2.4, torsoTop + by, 2.2, 1.5, "#e8b34b");
        }
      } else {
        R(bodyX - shoulderW + 2, torsoTop + 5, (shoulderW - 2) * 2, 1.6, "#4a2e14");
        E(bodyX, torsoTop + 8.6, 2.6, 2.6, "#8a5a2b");
        R(bodyX - 0.8, torsoTop + 7.2, 1.6, 2.8, "#c7d0de");
      }
    }
    R(bodyX - shoulderW + 0.8, waistY + 0.2, (shoulderW - 0.8) * 2, 2.7, "#5a3a1a");
    if (!back) B(bodyX - 1.8, waistY + 0.45, 3.6, 2.2, "#f2d16b");
    if (!side) {
      S([[bodyX + shoulderW - 2.4, waistY + 3], [bodyX + shoulderW + 1.6, waistY + 3],
        [bodyX + shoulderW + 1, waistY + 7.6], [bodyX + shoulderW - 1.8, waistY + 7.6]], "#8a5a2b");
      R(bodyX + shoulderW - 2.4, waistY + 3, 4, 1.4, "#6b4423");
    }
  }

  /* armadura no peito (quem não usa traje do herói) */
  if (armor) {
    S([
      [bodyX - shoulderW * 0.94, torsoTop + 1.2], [bodyX + shoulderW * 0.94, torsoTop + 1.2],
      [bodyX + (shoulderW - 1.8), waistY + 2.2], [bodyX - (shoulderW - 1.8), waistY + 2.2],
    ], armor.main);
    S([[bodyX - shoulderW * 0.94, torsoTop + 1.2], [bodyX - shoulderW * 0.16, torsoTop + 1.2],
      [bodyX - shoulderW * 0.24, waistY + 2.2], [bodyX - (shoulderW - 1.8), waistY + 2.2]], armor.light, false);
    L(bodyX, torsoTop + 1.6, bodyX, waistY + 1.8, 1.2, armor.dark, false);
    for (const ry of [5.6, 9, 12.4]) {
      L(bodyX - shoulderW * 0.76, torsoTop + ry, bodyX + shoulderW * 0.76, torsoTop + ry, 1, armor.dark, false);
    }
    E(bodyX, torsoTop + 4.2, 2.1, 2.1, armor.trim);
    E(bodyX - shoulderW - 0.4, torsoTop + 2.6, 3.6, 3.1, armor.main);
    E(bodyX + shoulderW + 0.4, torsoTop + 2.6, 3.6, 3.1, armor.dark);
    E(bodyX - shoulderW - 0.4, torsoTop + 2.6, 1.4, 1.2, armor.trim, false);
  }

  /* braço da frente por cima do tronco */
  drawArm(nearDir, handNear, false);

  /* escudo no braço de trás */
  if (shieldId) {
    const sx = handFar[0] - nearDir * 1.6;
    const sy = handFar[1] - 2.4;
    S([[sx - 5.4, sy - 7], [sx + 5.4, sy - 7], [sx + 5.8, sy + 1.5], [sx, sy + 8.6], [sx - 5.8, sy + 1.5]],
      shieldColors.main);
    S([[sx - 3.8, sy - 5.4], [sx + 3.8, sy - 5.4], [sx + 4, sy + 1], [sx, sy + 6.2], [sx - 4, sy + 1]],
      shieldColors.dark, false);
    L(sx, sy - 5.2, sx, sy + 5.8, 1.4, shieldColors.main, false);
    E(sx, sy - 0.6, 2.2, 2.2, shieldColors.gem);
    E(sx - 0.7, sy - 1.3, 0.8, 0.8, "#ffffff", false);
  }

  /* ---------- cabeça e rosto ---------- */
  R(headX - 3.2, headY + headRy - 2.6, 6.4, 4.6, skinD); // pescoço
  if (!side) {
    E(headX - headRx - 0.4, headY + 1.6, 2.3, 3.1, skin);
    E(headX + headRx + 0.4, headY + 1.6, 2.3, 3.1, skin);
    E(headX - headRx - 0.4, headY + 1.6, 1, 1.6, skinD, false);
    E(headX + headRx + 0.4, headY + 1.6, 1, 1.6, skinD, false);
  } else {
    E(headX - flip * 1.6, headY + 1.6, 2.2, 3, skin);
  }
  /* rosto oval com queixo afunilado */
  S([
    [headX - headRx + 2.4, headY - headRy], [headX + headRx - 2.4, headY - headRy],
    [headX + headRx, headY - headRy + 4.4], [headX + headRx - 1.2, headY + 5.4],
    [headX + headRx * 0.42, headY + headRy], [headX - headRx * 0.42, headY + headRy],
    [headX - headRx + 1.2, headY + 5.4], [headX - headRx, headY - headRy + 4.4],
  ], skin);
  S([
    [headX + headRx * 0.38, headY - headRy], [headX + headRx - 2.4, headY - headRy],
    [headX + headRx, headY - headRy + 4.4], [headX + headRx - 1.2, headY + 5.4],
    [headX + headRx * 0.42, headY + headRy], [headX + headRx * 0.3, headY + headRy],
  ], skinD, false);
  E(headX - headRx * 0.44, headY - headRy * 0.42, headRx * 0.42, headRy * 0.4, skinL, false);

  const drawEye = (ex: number, wEye: number) => {
    const ey = headY + 1.6;
    R(ex - wEye / 2 - 0.5, ey - 3.4, wEye + 1, 1.3, OUTLINE); // cílio
    B(ex - wEye / 2, ey - 2.2, wEye, 4.6, "#ffffff");
    R(ex - wEye / 2 + 0.5, ey - 1.4, wEye - 1, 3.8, eyeColor);
    R(ex - 0.65, ey - 0.5, 1.3, 2.6, "#14263f");
    R(ex - wEye / 2 + 0.55, ey - 1.7, 1.1, 1.1, "#ffffff");
    R(ex + wEye / 2 - 1.4, ey + 1.1, 0.9, 0.9, "#ffffff");
  };
  const brow = (ex: number, wBrow: number) => {
    L(ex - wBrow / 2, headY - 4.6, ex + wBrow / 2, headY - 5.1, 1.5, elder ? hairD : hairDD, false);
  };
  if (!back) {
    if (side) {
      const ex = headX + flip * 4.6;
      drawEye(ex, 3.4);
      brow(ex, 4.4);
      S([[headX + flip * (headRx - 1.6), headY + 2.6], [headX + flip * (headRx + 1.9), headY + 4.6],
        [headX + flip * (headRx - 2), headY + 5.6]], skin);
      L(headX + flip * 4.4, headY + 7.8, headX + flip * 7.4, headY + 7.4, 1.3, "#a85b3a", false);
      E(headX + flip * 1.6, headY + 6.2, 2.7, 1.7, "rgba(240,140,140,0.55)", false);
    } else {
      drawEye(headX - 4.7, 3.9);
      drawEye(headX + 4.7, 3.9);
      brow(headX - 4.7, 4.9);
      brow(headX + 4.7, 4.9);
      L(headX + 0.8, headY + 4.4, headX - 0.4, headY + 6.1, 1.2, skinD, false);
      L(headX - 2.1, headY + 8.2, headX + 2.1, headY + 7.8, 1.4, "#a85b3a", false);
      E(headX - 8.2, headY + 6.2, 2.8, 1.8, "rgba(240,140,140,0.5)", false);
      E(headX + 8.2, headY + 6.2, 2.8, 1.8, "rgba(240,140,140,0.5)", false);
    }
    if (female) {
      /* cílios levantados */
      const lash = (ex: number, dirS: number) =>
        L(ex + dirS * 2, headY - 1.8, ex + dirS * 3.6, headY - 3.2, 1.15, OUTLINE, false);
      if (side) lash(headX + flip * 4.6, flip);
      else { lash(headX - 4.7, -1); lash(headX + 4.7, 1); }
    }
    if (ninja) {
      /* marquinhas nas bochechas do ninja */
      const whisker = (wx: number, dirS: number) => {
        for (let i = 0; i < 3; i++) {
          L(wx, headY + 4.8 + i * 1.55, wx + dirS * 3, headY + 4.4 + i * 1.65, 0.8, "rgba(110,66,38,0.5)", false);
        }
      };
      if (side) whisker(headX + flip * 3.4, flip);
      else { whisker(headX - 8.6, 1); whisker(headX + 8.6, -1); }
    }
    if (tom) {
      /* barba rala do ferreiro */
      for (const [ox, oy] of [[-6, 6.8], [-3.4, 8.6], [0, 9.4], [3.4, 8.6], [6, 6.8], [-4.8, 5.2], [4.8, 5.2]] as Pt[]) {
        if (!side || ox * flip > -2) R(headX + ox - 0.6, headY + oy, 1.2, 1.2, "rgba(58,36,16,0.55)");
      }
    }
  }

  /* ---------- cabelo ---------- */
  const hairShift = side ? -flip * 1.8 : 0;
  const hx = headX + hairShift;
  if (heroLook) {
    /* cabelo espetado bem volumoso: massa larga com pontas integradas,
       franja em dentes sobre a testa e mechas laterais junto ao rosto.
       Loiro no Traje Ninja Laranja, prateado no Casaco Branco. */
    const W = headRx + 3.4;
    const top = headY - headRy;
    if (back) {
      S([
        [hx - W, headY + 3], [hx - W - 1.8, headY - 3.2], [hx - W + 1.2, top - 1.6],
        [hx - 12.6, top - 9.4], [hx - 8.2, top - 3], [hx - 5.2, top - 11.6],
        [hx - 0.8, top - 3.8], [hx + 2.8, top - 12], [hx + 6.8, top - 3.4],
        [hx + 11.2, top - 10], [hx + W - 0.8, top - 2.2], [hx + W + 1.8, headY - 2.8],
        [hx + W - 0.6, headY + 6.4], [hx + 10.5, headY + 12.4], [hx + 6.4, headY + 8.2],
        [hx + 2.6, headY + 13.2], [hx - 1.4, headY + 8.6], [hx - 5.4, headY + 12.8],
        [hx - 9.4, headY + 8.4], [hx - W + 0.8, headY + 11.8],
      ], hairBase);
      S([[hx + 4.5, top - 4], [hx + W - 1.6, top - 3.8], [hx + W + 0.6, headY - 3.4],
        [hx + W - 0.6, headY + 6.4], [hx + 10.5, headY + 11.6], [hx + 6.4, headY + 8.2],
        [hx + 4.8, headY + 4]], hairD, false);
      for (const off of [-9, -5, -1, 3, 7.5]) {
        L(hx + off, top - 3.4, hx + off * 1.08, headY + 7.5, 1.35, hairD, false);
      }
      E(hx - 5.6, top - 2.6, 5.4, 2.8, hairL, false);
    } else {
      const fringe: Pt[] = side
        ? [
          [hx + flip * (W - 1.4), headY - 2.6], [hx + flip * (W - 4.4), headY - 5.4],
          [hx + flip * 5.2, headY - 2.8], [hx + flip * 2.2, headY - 6],
          [hx - flip * 1.6, headY - 3.4], [hx - flip * 5.2, headY - 6.4],
          [hx - flip * (W - 2.2), headY - 1.8],
        ]
        : [
          [hx + W - 1.4, headY + 4.2], [hx + W - 4.2, headY - 2.2],
          [hx + 8.6, headY - 5.8], [hx + 6.4, headY - 0.4],
          [hx + 3.6, headY - 6.2], [hx + 1.2, headY - 0.7],
          [hx - 1.4, headY - 6.6], [hx - 4, headY - 0.9],
          [hx - 6.8, headY - 6.1], [hx - 9.2, headY - 0.5],
          [hx - W + 3.8, headY - 1.8], [hx - W + 1.4, headY + 4.6],
        ];
      S([
        [hx - W + 0.4, headY + 2.4],
        [hx - W - 2, headY - 4.6], [hx - W + 1.4, top - 1.2],
        [hx - 12.8, top - 9.2], [hx - 8.4, top - 2.8],
        [hx - 5.4, top - 11.8], [hx - 1, top - 3.6],
        [hx + 2.6, top - 12.2], [hx + 6.6, top - 3.2],
        [hx + 11, top - 10.2], [hx + W - 1, top - 2],
        [hx + W + 2, headY - 3.8], [hx + W - 0.4, headY + 2.2],
        ...fringe,
      ], hairBase);
      /* sombra à direita e luz no topo-esquerda, dentro da massa */
      S([[hx + 5.2, top - 4.6], [hx + 10, top - 8.6], [hx + W - 2.2, top - 3.2],
        [hx + W + 0.8, headY - 4.6], [hx + W - 0.4, headY + 2.2], [hx + W - 1.6, headY + 3.4],
        [hx + 8.2, headY - 4.9]], hairD, false);
      E(hx - 5.8, top - 2.2, 5.6, 2.9, hairL, false);
      for (const off of [-9.5, -5.6, -1.6, 2.6, 6.8]) {
        L(hx + off, top - 2.8, hx + off * 1.1, headY - 4.6, 1.3, hairD, false);
      }
      /* mechas laterais afunilando junto ao rosto (mais curtas no ninja) */
      const lockLen = ninja ? 7.4 : 10.8;
      if (!side) {
        S([[hx - W + 0.4, headY - 0.8], [hx - W + 4.6, headY - 2.2],
          [hx - W + 3.4, headY + lockLen], [hx - W + 0.2, headY + 6.8]], hairD);
        S([[hx + W - 0.4, headY - 0.8], [hx + W - 4.6, headY - 2.2],
          [hx + W - 3.4, headY + lockLen], [hx + W - 0.2, headY + 6.8]], hairDD);
      } else {
        S([[hx - flip * (W - 0.4), headY - 0.8], [hx - flip * (W - 4.6), headY - 2.2],
          [hx - flip * (W - 3.4), headY + lockLen], [hx - flip * (W - 0.2), headY + 6.8]], hairD);
      }
    }
  } else if (mika) {
    /* Mika: cabelo rosa com duas maria-chiquinhas e laços */
    const puff = (dirS: number) => {
      const px2 = headX + dirS * (headRx + 2.6);
      E(px2, headY - 2.4, 5.6, 6.4, hairBase);
      E(px2 - dirS * 1.4, headY - 5, 2.8, 2.6, hairL, false);
      S([[px2 - 3.4, headY - 9.6], [px2 + 3.4, headY - 9.6], [px2, headY - 6.4]], "#e56aa0");
      E(px2, headY - 8.2, 1.6, 1.6, "#c94a82");
    };
    if (side) puff(-flip);
    else { puff(-1); puff(1); }
    S([
      [hx - headRx - 0.8, headY + 2.6], [hx - headRx - 0.4, headY - 6.4],
      [hx - 6, headY - headRy - 1.6], [hx + 6, headY - headRy - 1.6],
      [hx + headRx + 0.4, headY - 6.4], [hx + headRx + 0.8, headY + 2.6],
      [hx + 8.4, headY - 2.6], [hx + 5, headY + 0.4], [hx + 1.6, headY - 3],
      [hx - 1.8, headY + 0.4], [hx - 5.2, headY - 2.8], [hx - 8.6, headY + 0.2],
    ], hairBase);
    E(hx - 4.6, headY - headRy + 1.6, 4.6, 2.4, hairL, false);
    if (back) {
      S([[hx - headRx, headY], [hx + headRx, headY], [hx + headRx - 2, headY + 12.6],
        [hx + 4, headY + 9.6], [hx, headY + 13], [hx - 4, headY + 9.6], [hx - headRx + 2, headY + 12.6]], hairD);
    }
  } else if (elder) {
    /* Ancião: cabelo branco varrido para trás, laterais cheias */
    S([
      [hx - headRx - 0.6, headY + 3.4], [hx - headRx + 0.6, headY - 7.4],
      [hx - 5, headY - headRy - 1.2], [hx + 5.6, headY - headRy - 1.2],
      [hx + headRx - 0.4, headY - 7], [hx + headRx + 0.6, headY + 3.4],
      [hx + 9.4, headY - 3.6], [hx + 4.6, headY - 5.6], [hx, headY - 4.4],
      [hx - 4.8, headY - 5.8], [hx - 9.6, headY - 3.4],
    ], hairBase);
    for (const off of [-7.5, -3.6, 0.4, 4.4, 8]) {
      L(hx + off, headY - headRy + 0.6, hx + off * 1.14, headY - 4.2, 1.25, hairD, false);
    }
    E(hx - 4.8, headY - headRy + 1.8, 4.8, 2.4, hairL, false);
    if (back) {
      S([[hx - headRx, headY - 1], [hx + headRx, headY - 1], [hx + headRx - 2.4, headY + 13.4],
        [hx + 4.4, headY + 10.4], [hx, headY + 14], [hx - 4.4, headY + 10.4], [hx - headRx + 2.4, headY + 13.4]], hairD);
    }
  } else if (lina) {
    /* Lina: cabelo ruivo preso em coque, franja e trança no ombro */
    const bunX = headX + (side ? -flip * 8.6 : 8.8);
    E(bunX, headY - headRy + 1.4, 5.2, 4.8, hairBase);
    E(bunX - 1.6, headY - headRy - 0.4, 2.6, 2.2, hairL, false);
    S([[bunX - 3.2, headY - headRy - 3.4], [bunX + 3.2, headY - headRy - 3.4], [bunX, headY - headRy - 0.6]], "#e56a4e");
    S([
      [hx - headRx - 0.8, headY + 4.4], [hx - headRx - 0.4, headY - 6.6],
      [hx - 6, headY - headRy - 1.4], [hx + 6, headY - headRy - 1.4],
      [hx + headRx + 0.4, headY - 6.6], [hx + headRx + 0.8, headY + 4.4],
      [hx + 9, headY - 1.8], [hx + 5.4, headY + 0.8], [hx + 1.8, headY - 2.8],
      [hx - 1.8, headY + 0.8], [hx - 5.6, headY - 2.6], [hx - 9.2, headY + 0.6],
    ], hairBase);
    E(hx - 4.8, headY - headRy + 1.8, 4.8, 2.5, hairL, false);
    for (const off of [-7.6, -3.8, 0.2, 4.2, 8]) {
      L(hx + off, headY - headRy + 0.8, hx + off * 1.1, headY - 2.6, 1.25, hairD, false);
    }
    if (!back) {
      /* trança descendo pelo ombro */
      const braidX = headX + (side ? flip * 8.6 : 11.6);
      for (let i = 0; i < 4; i++) {
        const by = headY + 5.4 + i * 4.4;
        E(braidX + (i % 2 ? 1.1 : -1.1), by, 3.4 - i * 0.28, 3.1, i % 2 ? hairD : hairBase);
      }
      S([[braidX - 2.6, headY + 21.6], [braidX + 2.6, headY + 21.6], [braidX, headY + 25.4]], "#e56a4e");
    } else {
      S([[hx - headRx, headY - 1], [hx + headRx, headY - 1], [hx + headRx - 2.4, headY + 14.4],
        [hx + 4.4, headY + 11.2], [hx, headY + 15], [hx - 4.4, headY + 11.2], [hx - headRx + 2.4, headY + 14.4]], hairD);
    }
  } else if (tom) {
    /* Tom: cabelo curto escuro + bandana de ferreiro */
    S([
      [hx - headRx - 0.4, headY + 1.6], [hx - headRx + 0.4, headY - 7.6],
      [hx - 5.4, headY - headRy - 1], [hx + 5.6, headY - headRy - 1],
      [hx + headRx - 0.4, headY - 7.6], [hx + headRx + 0.4, headY + 1.6],
      [hx + 8.6, headY - 3.8], [hx + 4.4, headY - 5.4], [hx, headY - 4.2],
      [hx - 4.6, headY - 5.6], [hx - 8.8, headY - 3.6],
    ], hairBase);
    E(hx - 4.6, headY - headRy + 1.8, 4.4, 2.3, hairL, false);
    /* bandana */
    S([[hx - headRx - 0.9, headY - 6.8], [hx + headRx + 0.9, headY - 6.8],
      [hx + headRx + 0.5, headY - 3.2], [hx - headRx - 0.5, headY - 3.2]], "#b84a2e");
    R(hx - headRx - 0.5, headY - 6.8, headRx * 2 + 1, 1.3, "#d96a44");
    if (!back) E(hx + (side ? flip * 6.4 : 0), headY - 5, 1.9, 1.9, "#e8b34b");
    const tailX = side ? hx - flip * (headRx + 0.4) : hx + headRx + 0.2;
    const wave = moving ? swing * 1.1 : Math.sin(time * 3) * 0.5;
    S([[tailX, headY - 6.2], [tailX + (side ? -flip : 1) * 4.6, headY - 3.4 + wave],
      [tailX + (side ? -flip : 1) * 1.4, headY + 0.4 + wave]], "#b84a2e");
  } else {
    /* aldeão / Cauã jr: cabelo com franja em pontas e mechas laterais */
    const sideLen = female ? 9.5 : 5.4;
    if (back) {
      S([
        [hx - headRx - 0.6, headY + sideLen], [hx - headRx - 0.4, headY - 6.6],
        [hx - 6, headY - headRy - 1.4], [hx + 6, headY - headRy - 1.4],
        [hx + headRx + 0.4, headY - 6.6], [hx + headRx + 0.6, headY + sideLen],
        [hx + 7.6, headY + sideLen - 3], [hx + 3.8, headY + sideLen + 0.8],
        [hx, headY + sideLen - 2.4], [hx - 3.8, headY + sideLen + 0.8],
        [hx - 7.6, headY + sideLen - 3],
      ], hairBase);
      for (const off of [-7.6, -3.8, 0.2, 4.2, 8]) {
        L(hx + off, headY - headRy + 1, hx + off * 1.08, headY + sideLen - 3.4, 1.25, hairD, false);
      }
    } else {
      S([
        [hx - headRx - 0.8, headY + sideLen - 2.4], [hx - headRx - 0.4, headY - 6.6],
        [hx - 6, headY - headRy - 1.6], [hx + 6, headY - headRy - 1.6],
        [hx + headRx + 0.4, headY - 6.6], [hx + headRx + 0.8, headY + sideLen - 2.4],
        [hx + headRx - 2.6, headY + sideLen - 5], [hx + headRx - 3, headY - 1.6],
        [hx + 7.8, headY - 4.4], [hx + 4.6, headY - 1.8], [hx + 1.2, headY - 4.8],
        [hx - 2.2, headY - 2], [hx - 5.6, headY - 4.6], [hx - headRx + 3, headY - 1.8],
        [hx - headRx + 2.6, headY + sideLen - 5],
      ], hairBase);
      E(hx - 4.8, headY - headRy + 1.7, 4.8, 2.5, hairL, false);
      for (const off of [-7.6, -3.8, 0.2, 4.2, 8]) {
        L(hx + off, headY - headRy + 0.8, hx + off * 1.1, headY - 3, 1.25, hairD, false);
      }
      /* fiozinho levantado */
      L(hx + 1.4, headY - headRy - 1, hx + 3.6, headY - headRy - 4, 1.7, hairBase);
    }
  }

  /* bandana azul-marinho do ninja, com plaquinha de metal na testa.
     As pontas voando atrás são desenhadas antes do corpo. */
  if (ninja) {
    const bandY = headY - 5.6;
    S([
      [hx - headRx - 1.6, bandY], [hx + headRx + 1.6, bandY],
      [hx + headRx + 1.1, bandY + 4.6], [hx - headRx - 1.1, bandY + 4.6],
    ], trim);
    R(hx - headRx - 1.2, bandY + 0.4, headRx * 2 + 2.4, 1.1, "#2c4a73");
    R(hx - headRx - 1.1, bandY + 3.7, headRx * 2 + 2.2, 0.9, trimD);
    if (!back) {
      const plateCx = hx + (side ? flip * 4.4 : 0);
      const plateW = side ? 7.6 : 11;
      B(plateCx - plateW / 2, bandY + 0.7, plateW, 3.4, "#c7d0de");
      R(plateCx - plateW / 2, bandY + 0.7, plateW, 1, "#eef3fa");
      /* espiral gravada na plaquinha */
      ctx.strokeStyle = "#5d6878";
      ctx.lineWidth = 0.85 * p;
      ctx.beginPath();
      ctx.arc(cx + plateCx * p, feetY + (bandY + 2.4) * p, 1.35 * p, 0.4, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + plateCx * p, feetY + (bandY + 2.4) * p, 0.55 * p, Math.PI * 0.9, Math.PI * 2.4);
      ctx.stroke();
      for (const rivet of [-plateW / 2 + 1.1, plateW / 2 - 1.1]) {
        E(plateCx + rivet, bandY + 2.4, 0.62, 0.62, "#8a95a8", false);
      }
    }
  }

  /* faixa do arqueiro / bandana do guerreiro (genéricos) */
  if (!heroLook && !opts.helmetId && !lina && !tom && !mika && !elder && !mageHat && !companion) {
    if (app.vocation === "arqueiro") {
      S([[hx - headRx - 0.7, headY - 6.4], [hx + headRx + 0.7, headY - 6.4],
        [hx + headRx + 0.3, headY - 3.4], [hx - headRx - 0.3, headY - 3.4]], "#2e7a3c");
      if (!back) E(hx, headY - 4.9, 1.8, 1.8, "#f2d16b");
    } else if (app.vocation === "guerreiro") {
      S([[hx - headRx - 0.7, headY - 6.4], [hx + headRx + 0.7, headY - 6.4],
        [hx + headRx + 0.3, headY - 3.4], [hx - headRx - 0.3, headY - 3.4]], "#b03a2e");
      const tailX = side ? hx - flip * (headRx + 0.2) : hx + headRx + 0.1;
      const wave = moving ? swing * 1.1 : Math.sin(time * 3) * 0.5;
      S([[tailX, headY - 6], [tailX + (side ? -flip : 1) * 4.4, headY - 3.2 + wave],
        [tailX + (side ? -flip : 1) * 1.3, headY + 0.6 + wave]], "#b03a2e");
    }
  }

  /* chapéu de mago pontudo e torto (Cauã jr e magos) */
  if (mageHat) {
    const hatBase = companion ? "#245b73" : "#46579e";
    const hatL = companion ? "#2f7a94" : "#5a6db5";
    const hatD = companion ? "#173d4d" : "#333f78";
    const swayHat = moving ? swing * 1.1 : Math.sin(time * 2.4) * 0.5;
    const tipX = headX + (side ? -flip * 2 : 3.4) + swayHat;
    S([
      [headX - 8.6, headY - 6.4], [headX - 4.6, headY - 19.6],
      [tipX, headY - 25.4], [tipX + 6.4, headY - 20.4],
      [headX + 8.8, headY - 6.4],
    ], hatBase);
    S([[headX - 8.6, headY - 6.4], [headX - 4.6, headY - 19.6],
      [headX - 0.6, headY - 20.4], [headX - 2.4, headY - 6.4]], hatL, false);
    S([[headX + 3.4, headY - 6.4], [headX + 8.8, headY - 6.4],
      [tipX + 6.4, headY - 20.4], [headX + 4.6, headY - 14]], hatD, false);
    E(headX, headY - 5.6, headRx + 4.6, 3.1, hatD); // aba larga
    E(headX - 2, headY - 6.6, headRx + 2.4, 1.7, hatBase, false);
    R(headX - 8.4, headY - 9.6, 16.8, 2.7, trim);
    if (!back) {
      E(headX + (side ? flip * 3.4 : 1.6), headY - 8.2, 2, 2, companion ? "#57c8ff" : "#57c8ff");
      R(headX - 5.6, headY - 16.4, 1.6, 1.6, "#ffe27a");
      R(headX - 6.4, headY - 15.9, 3.2, 0.8, "#ffe27a");
    }
  }

  /* elmo equipado: capacete sobre o cabelo. Nos trajes do herói ele
     não é desenhado (vale nos números), para não virar faixa na testa
     nem apagar o cabelo espetado nem a bandana. */
  if (helmetId && !heroLook) {
    const helm = helmetId === "elmo-cristal" ? { main: "#8a5fd0", light: "#c77dff", dark: "#5d3a9e" }
      : helmetId === "elmo-ferro" ? { main: "#9aa4b5", light: "#c7d0de", dark: "#6e7889" }
      : { main: "#a8743d", light: "#c98f4e", dark: "#7a4a22" };
    S([
      [headX - headRx - 1.4, headY - 2.6], [headX - headRx + 0.6, headY - headRy - 1.8],
      [headX + headRx - 0.6, headY - headRy - 1.8], [headX + headRx + 1.4, headY - 2.6],
      [headX + headRx * 0.5, headY - 5.2], [headX, headY - 4.2], [headX - headRx * 0.5, headY - 5.2],
    ], helm.main);
    E(headX - 4.8, headY - headRy + 1.6, 4.8, 2.5, helm.light, false);
    R(headX - headRx - 1, headY - 4.6, headRx * 2 + 2, 2, helm.dark);
    if (helmetId === "elmo-ferro") {
      for (let i = 0; i < 5; i++) {
        const gx = headX - 7.6 + i * 3.8;
        S([[gx - 1.7, headY - headRy - 0.6], [gx, headY - headRy - 5], [gx + 1.7, headY - headRy - 0.6]], "#c93a26");
      }
    }
    if (helmetId === "elmo-cristal") {
      S([[headX, headY - headRy - 6.4], [headX + 3, headY - headRy - 0.4],
        [headX, headY - headRy + 2.6], [headX - 3, headY - headRy - 0.4]], "#e3c6ff");
    }
  }

  /* barba branca do Ancião descendo pelo peito */
  if (elder && !back) {
    const beardCx = headX + (side ? flip * 2.6 : 0);
    const beardW = side ? 8.6 : 10.6;
    S([
      [beardCx - beardW, headY + 2.6], [beardCx - beardW + 1.6, headY + 13.6],
      [beardCx - 3.8, headY + 21.6], [beardCx, headY + 24.4],
      [beardCx + 3.8, headY + 21.6], [beardCx + beardW - 1.6, headY + 13.6],
      [beardCx + beardW, headY + 2.6],
      [beardCx + 5, headY + 7.6], [beardCx, headY + 9.6], [beardCx - 5, headY + 7.6],
    ], "#f0edf5");
    S([[beardCx + 3.4, headY + 8.6], [beardCx + beardW, headY + 2.6],
      [beardCx + beardW - 1.6, headY + 13.6], [beardCx + 3.8, headY + 21.6],
      [beardCx + 1.6, headY + 13]], "#c9c4da", false);
    for (const off of [-5.8, -1.9, 1.9, 5.8]) {
      L(beardCx + off, headY + 9.8, beardCx + off * 0.62, headY + 20.4, 1.3, "#c9c4da", false);
    }
    /* bigode sobre a boca */
    E(beardCx - 3.1, headY + 8.2, 3.6, 1.9, "#f8f6fc");
    E(beardCx + 3.1, headY + 8.2, 3.6, 1.9, "#f8f6fc");
  }

  /* ---------- arma / acessório na mão ---------- */
  const [hx2, hy2] = handNear;
  const wDir = side ? flip : 1;
  if (weaponKind === "sword") {
    const ice = weaponId === "espada-gelo";
    const blade = ice ? "#a8e6ff" : "#e6ecf6";
    const bladeD = ice ? "#5db9e8" : "#9fb0c6";
    const tip: Pt = [hx2 + wDir * (13.5 + atkSwing * 4.5), hy2 - 19 + atkSwing * 13];
    const base: Pt = [hx2 + wDir * 2.2, hy2 - 3.2 + atkSwing * 2.4];
    const pxn = -(tip[1] - base[1]);
    const pyn = tip[0] - base[0];
    const plen = Math.hypot(pxn, pyn) || 1;
    const ux = (pxn / plen) * 1.9;
    const uy = (pyn / plen) * 1.9;
    S([
      [base[0] + ux, base[1] + uy],
      [tip[0] - wDir * 3.4 + ux * 0.55, tip[1] + 3 + uy * 0.55],
      tip,
      [tip[0] - wDir * 3.4 - ux * 0.55, tip[1] + 3 - uy * 0.55],
      [base[0] - ux, base[1] - uy],
    ], blade);
    L(base[0], base[1], tip[0] - wDir * 3, tip[1] + 2.8, 1.15, bladeD, false);
    if (ice) {
      S([[base[0] + wDir * 4.6, base[1] - 6.4], [base[0] + wDir * 8.2, base[1] - 8.4],
        [base[0] + wDir * 5.4, base[1] - 3.8]], "#c9f2ff");
      S([[base[0] + wDir * 7.6, base[1] - 11], [base[0] + wDir * 11, base[1] - 12.4],
        [base[0] + wDir * 8.2, base[1] - 8.6]], "#c9f2ff");
    }
    L(base[0] + ux * 1.5, base[1] + uy * 1.5, base[0] - ux * 1.5, base[1] - uy * 1.5, 2.3,
      ice ? "#2e7ad8" : "#c98a2d");
    L(hx2 - wDir * 1.6, hy2 + 2.6, base[0], base[1], 2.5, ice ? "#164a7a" : "#5a3a1a");
    E(hx2 - wDir * 2.4, hy2 + 3.6, 1.9, 1.9, ice ? "#8fdcff" : "#e8b34b");
    if (atkSwing > 0.25) {
      ctx.globalAlpha = (atkSwing - 0.25) * 0.8;
      ctx.strokeStyle = ice ? "#bfe8ff" : "#ffffff";
      ctx.lineWidth = 2.6 * p;
      ctx.lineCap = "round";
      ctx.beginPath();
      const r = 21 * p;
      const a0 = wDir < 0 ? Math.PI * 0.92 : -Math.PI * 0.08;
      ctx.arc(cx + hx2 * p, feetY + hy2 * p, r, a0, a0 + wDir * atkSwing * 1.75, wDir < 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (weaponKind === "staff") {
    const topX = hx2 + wDir * (4.6 + atkSwing * 3.4);
    const topY = hy2 - 31 - atkSwing * 3;
    L(hx2 - wDir * 2.2, hy2 + 13.5, topX, topY + 3.4, 3, "#6b4423");
    L(hx2 - wDir * 2.2, hy2 + 13.5, hx2 + wDir * 0.6, hy2 - 8, 1.15, "#96602f", false);
    const orb = weaponId === "cajado-sagrado" || app.vocation === "sacerdote" && !elder && !companion ? "#ffe27a"
      : weaponId === "cajado-arcano" ? "#c77dff" : "#57c8ff";
    /* garras segurando o orbe */
    for (const off of [-1, 0, 1]) {
      L(topX + off * 2.8, topY + 4.6, topX + off * 1.5, topY - 1.6, 1.9, "#8a5a2b");
    }
    const glow = 0.22 + atkSwing * 0.5 + (moving ? 0 : Math.sin(time * 3) * 0.07);
    ctx.fillStyle = orb;
    ctx.globalAlpha = Math.max(0.1, glow);
    ctx.beginPath();
    ctx.ellipse(cx + topX * p, feetY + (topY - 1.6) * p, (6.4 + atkSwing * 2.6) * p, (6.4 + atkSwing * 2.6) * p, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    E(topX, topY - 1.6, 4.3, 4.3, orb);
    E(topX - 1.4, topY - 3.2, 1.5, 1.5, "#ffffff", false);
    R(topX - 4.3, topY + 1.4, 8.6, 1.5, shade(orb, -58));
  } else if (weaponKind === "bow") {
    const bowX = hx2 + wDir * 4.4;
    const pts: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([bowX + wDir * Math.sin(t * Math.PI) * 5.6, hy2 - 17 + t * 34]);
    }
    limb(pts, 3, weaponId === "arco-longo" ? "#6b4423" : "#8a5a2b");
    L(bowX, hy2 - 17, bowX, hy2 + 17, 0.95, "#f5efe0", false);
    E(bowX, hy2 - 17, 1.7, 1.7, "#c98a2d");
    E(bowX, hy2 + 17, 1.7, 1.7, "#c98a2d");
    if (atkSwing > 0.1) {
      L(bowX - wDir * 3, hy2, bowX + wDir * 13, hy2 - 1.4, 1.4, "#c98a2d", false);
      S([[bowX + wDir * 13, hy2 - 3], [bowX + wDir * 17.4, hy2 - 1.2], [bowX + wDir * 13, hy2 + 0.6]], "#e6ecf6", false);
    }
  } else if (weaponKind === "hammer") {
    /* martelo de ferreiro do Tom */
    const topX = hx2 + wDir * (7.5 + atkSwing * 3);
    const topY = hy2 - 17 + atkSwing * 8;
    L(hx2 - wDir * 2, hy2 + 5.4, topX, topY + 3.4, 3.1, "#7a4a22");
    S([
      [topX - wDir * 6.4, topY - 4.6], [topX + wDir * 6.8, topY - 4.6],
      [topX + wDir * 7.6, topY + 1.8], [topX + wDir * 3.4, topY + 4.6],
      [topX - wDir * 3.6, topY + 4.6], [topX - wDir * 7.2, topY + 1.4],
    ], "#9aa4b5");
    R(Math.min(topX - wDir * 6.4, topX + wDir * 6.8), topY - 4.6, 13.2, 2.2, "#c7d0de");
    R(topX - 1.5, topY - 1.4, 3, 4.6, "#6e7889");
    E(topX + wDir * 5.2, topY - 0.8, 1.5, 1.5, "#e8b34b", false);
  } else if (weaponKind === "flower") {
    /* varinha de flor da Mika */
    const topX = hx2 + wDir * 5.4;
    const topY = hy2 - 19 - atkSwing * 3;
    L(hx2 - wDir * 1.4, hy2 + 5, topX, topY + 3, 2.2, "#2e7a3c");
    S([[topX - 3.6, topY + 3.4], [topX - 7.4, topY + 0.6], [topX - 3, topY - 0.6]], "#35b558");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.6;
      E(topX + Math.cos(a) * 3.6, topY - 1.6 + Math.sin(a) * 3.6, 2.7, 2.7, "#f8a8c8");
    }
    E(topX, topY - 1.6, 2.7, 2.7, "#ffd23e");
    E(topX - 0.8, topY - 2.6, 0.95, 0.95, "#fff3b0", false);
  } else if (weaponKind === "basket") {
    /* cesta da Lina na mão, com pão e poção */
    const bx = hx2 + wDir * 3.4;
    const by = hy2 + 3.4;
    L(hx2, hy2 - 1, bx - 5.4, by + 1.4, 1.9, "#8a5a2b");
    L(hx2, hy2 - 1, bx + 5.4, by + 1.4, 1.9, "#8a5a2b");
    E(bx - 3, by + 0.6, 3.4, 2.6, "#e8b34b"); // pão
    B(bx + 1.6, by - 3.4, 3.6, 5.4, "#e8452c"); // poção
    R(bx + 2.6, by - 5.2, 1.6, 2, "#c98a2d");
    S([[bx - 7, by + 1.6], [bx + 7, by + 1.6], [bx + 5.4, by + 9.6], [bx - 5.4, by + 9.6]], "#a8743d");
    R(bx - 7, by + 1.6, 14, 2, "#c98f4e");
    for (const off of [-4.2, 0, 4.2]) L(bx + off, by + 3.6, bx + off * 0.78, by + 9.2, 1.2, "#7a4a22", false);
    R(bx - 6.2, by + 6.2, 12.4, 1.3, "#7a4a22");
  }
  /* mão por cima do cabo */
  E(hx2, hy2, 2.7, 3, skin);
  R(hx2 - 1.9, hy2 + 0.6, 3.8, 0.95, skinD);
}
