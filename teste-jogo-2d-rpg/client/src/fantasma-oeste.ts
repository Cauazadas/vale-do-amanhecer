/* Fantasma da Trilha — mob original da Região Oeste (teste),
   desenhado do zero para o Vale do Amanhecer, sem usar arte de
   outro jogo. Ele é montado em layers separados, na mesma grade
   e com a mesma âncora nos pés nas quatro direções:

   1. sombra no chão
   2. aura (faíscas espectrais atrás do corpo)
   3. cauda de névoa (três pontas ondulando)
   4. braço de trás
   5. manto/corpo
   6. capuz e cabeça
   7. rosto (frente: dois olhos; lado: um olho; costas: nenhum)
   8. faixa e gema do peito (só frente/lado)
   9. braço da frente e garras
  10. faíscas da frente

   Trocar uma peça depois (capuz, gema, braços) é mexer só no
   layer dela, sem redesenhar o mob inteiro. */

export type FantasmaDir = "down" | "up" | "left" | "right";
export type FantasmaPose = "idle" | "attack" | "hurt" | "die";

type Ctx = CanvasRenderingContext2D;

interface Palette {
  outline: string;
  hood: string;
  hoodDark: string;
  hoodLight: string;
  body: string;
  bodyShade: string;
  bodyDeep: string;
  face: string;
  eye: string;
  gem: string;
  gemDark: string;
}

const NORMAL: Palette = {
  outline: "#173b4a",
  hood: "#5b4a8a",
  hoodDark: "#3d3266",
  hoodLight: "#7a68b0",
  body: "#dff7f2",
  bodyShade: "#a8ddd8",
  bodyDeep: "#6fb8bd",
  face: "#eefcf8",
  eye: "#1b7f8c",
  gem: "#b388ff",
  gemDark: "#7c4dff",
};

/* apanhando: o corpo inteiro clareia num flash rosado */
const HURT: Palette = {
  ...NORMAL,
  hood: "#8a6ab0",
  hoodLight: "#b39ddb",
  body: "#ffffff",
  bodyShade: "#ffd3e2",
  bodyDeep: "#f2a7c3",
  face: "#ffffff",
  eye: "#a4133c",
};

export function drawFantasmaOeste(
  ctx: Ctx,
  cx: number,
  feetY: number,
  u: number,
  frame: number,
  dir: FantasmaDir,
  pose: FantasmaPose = "idle",
  moving = true,
) {
  const pal = pose === "hurt" ? HURT : NORMAL;
  const side = dir === "left" || dir === "right";
  const flip = dir === "left" ? -1 : 1;
  /* morrendo: os layers se separam subindo (frame vai de 0 a 8) */
  const dieT = pose === "die" ? Math.max(0, Math.min(1, frame / 8)) : 0;
  const floatAmp = moving ? 0.55 : 0.38;
  const bob = Math.sin(frame * (moving ? 1.15 : 0.7)) * floatAmp - dieT * 2.4;
  /* ataque: o corpo avança um pouco na direção que encara */
  const lunge = pose === "attack" ? 1 : 0;
  const leanX = side ? flip * lunge * 1.1 : 0;
  const leanY = dir === "down" ? lunge * 0.9 : dir === "up" ? -lunge * 0.9 : 0;
  const armSwing = moving ? Math.sin(frame * 1.15) * 0.7 : Math.sin(frame * 0.7) * 0.35;
  const tailWave = (phase: number) =>
    Math.sin(frame * (moving ? 1.5 : 0.9) + phase) * (moving ? 0.85 : 0.5);

  /* retângulo pixel na grade do mob: gx/gy em unidades u a partir
     do centro (x) e dos pés (y, para cima é negativo). No lado
     esquerdo o desenho de perfil espelha inteiro. */
  const P = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    const x = side && flip < 0 ? cx - (gx + gw) * u : cx + gx * u;
    ctx.fillRect(Math.round(x), Math.round(feetY + gy * u), Math.ceil(gw * u), Math.ceil(gh * u));
  };
  /* fileira centrada em centerX */
  const row = (centerX: number, gy: number, gw: number, gh: number, color: string) =>
    P(centerX - gw / 2, gy, gw, gh, color);

  ctx.save();
  if (dieT > 0) ctx.globalAlpha = Math.max(0, 1 - dieT * 0.85);

  /* layer 1 — sombra: fica no chão, encolhe quando ele sobe */
  ctx.fillStyle = "rgba(10,30,34,0.30)";
  ctx.beginPath();
  ctx.ellipse(cx, feetY + u * 0.35, u * (4.7 - bob * 0.35), u * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  const bx = leanX;              // centro do corpo
  const by = bob + leanY;        // flutuação + avanço do ataque
  const spread = dieT * 1.6;     // layers se afastando ao morrer

  /* layer 2 — aura atrás: faíscas espectrais orbitando devagar */
  const auraSpots: [number, number, number][] = [
    [-6.4, -15.5, 0], [6.2, -13.8, 1.7], [-6.8, -8.6, 3.1],
    [6.6, -6.4, 4.4], [-5.4, -3.4, 5.6], [5.6, -17.2, 2.5],
  ];
  for (const [ax, ay, phase] of auraSpots) {
    const wob = Math.sin(frame * 0.9 + phase) * 0.55;
    const out = dieT * 2.2;
    P(bx + ax + Math.sign(ax) * out - 0.45, by + ay + wob - dieT * 1.4, 0.9, 0.9,
      phase % 2 < 1 ? pal.bodyDeep : pal.gem);
  }

  /* layer 3 — cauda de névoa: três pontas ondulando embaixo do
     manto (no perfil, a cauda arrasta para trás) */
  const tailBaseY = by - 3.1 - spread * 0.4;
  if (side) {
    row(bx - 1.6 + tailWave(0) * 0.5, tailBaseY, 5.6, 1.5, pal.bodyShade);
    row(bx - 2.6 + tailWave(1.4) * 0.6, tailBaseY + 1.4, 4.2, 1.4, pal.bodyDeep);
    row(bx - 3.8 + tailWave(2.8) * 0.7, tailBaseY + 2.7, 2.6, 1.3, pal.bodyShade);
    row(bx + 0.8 + tailWave(0.7) * 0.4, tailBaseY + 1.2, 2.2, 1.5, pal.body);
  } else {
    row(bx - 3.1 + tailWave(0), tailBaseY, 3.1, 2.5, pal.bodyShade);
    row(bx + tailWave(1.5), tailBaseY + 0.5, 3.3, 2.9, pal.body);
    row(bx + 3.1 + tailWave(3), tailBaseY, 3.1, 2.5, pal.bodyShade);
    row(bx - 3.1 + tailWave(0), tailBaseY + 2.2, 1.7, 1.1, pal.bodyDeep);
    row(bx + tailWave(1.5), tailBaseY + 3.1, 1.9, 1.1, pal.bodyShade);
    row(bx + 3.1 + tailWave(3), tailBaseY + 2.2, 1.7, 1.1, pal.bodyDeep);
  }

  /* layer 4 — braço de trás (manga do capuz + mão pálida) */
  const drawArm = (shoulderX: number, shoulderY: number, reachX: number, reachY: number, sleeve: string) => {
    /* manga em degraus até a mão, depois a mão com três garrinhas */
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      row(shoulderX + (reachX - shoulderX) * t, shoulderY + (reachY - shoulderY) * t,
        2.5 - t * 0.5, 1.7, sleeve);
    }
    row(reachX, reachY, 2.1, 1.9, pal.body);
    row(reachX, reachY + 0.55, 2.1, 0.55, pal.bodyShade);
    const clawDir = side ? 1 : Math.sign(reachX - bx) || 1;
    for (let c = -1; c <= 1; c++) {
      P(reachX + clawDir * 0.95 - 0.28, reachY + 0.35 + c * 0.62, 0.85, 0.42, pal.outline);
    }
  };

  if (side) {
    /* perfil: braço de trás arrasta atrás do manto */
    drawArm(bx - 1.8, by - 9.6, bx - 4.6 - armSwing * 0.5, by - 6.4 + armSwing * 0.4, pal.hoodDark);
  } else if (dir === "down") {
    /* frente: braço esquerdo; no ataque os dois vêm para a frente */
    drawArm(bx - 4.3, by - 9.8,
      bx - (lunge ? 4.7 : 6.5), by - (lunge ? 4.3 : 6.6) + (lunge ? 0 : armSwing * 0.5),
      pal.hoodDark);
  } else {
    /* costas: braços meio escondidos atrás do manto */
    drawArm(bx - 4.1, by - 9.8,
      bx - (lunge ? 6.4 : 5.7), by - (lunge ? 12.6 : 6.8) + (lunge ? 0 : armSwing * 0.5),
      pal.hoodDark);
  }

  /* layer 5 — manto/corpo */
  const bodyY = by - spread * 0.25;
  if (side) {
    /* perfil mais estreito, barriga para a frente, costas retas */
    row(bx - 0.4, bodyY - 10.6, 6.4, 1.6, pal.body);
    row(bx - 0.2, bodyY - 9.2, 7.2, 2.2, pal.body);
    row(bx - 0.5, bodyY - 7.2, 7.6, 2.2, pal.bodyShade);
    row(bx - 0.9, bodyY - 5.2, 7.4, 2.2, pal.bodyShade);
    row(bx - 1.3, bodyY - 3.4, 6.8, 1.4, pal.bodyDeep);
    /* sombra da parte de trás do manto */
    P(bx - 4.1, bodyY - 10.4, 1.5, 7.2, pal.bodyDeep);
  } else if (dir === "down") {
    row(bx, bodyY - 10.8, 8.6, 1.7, pal.body);
    row(bx, bodyY - 9.3, 9.8, 2.3, pal.body);
    row(bx, bodyY - 7.2, 10.6, 2.3, pal.bodyShade);
    row(bx, bodyY - 5.1, 11.2, 2.1, pal.bodyShade);
    row(bx, bodyY - 3.4, 10.4, 1.3, pal.bodyDeep);
    /* luz no meio e sombra nas bordas */
    P(bx - 1.6, bodyY - 10.6, 3.2, 6.4, pal.face);
    P(bx - 5.1, bodyY - 7.4, 1.1, 4.2, pal.bodyDeep);
    P(bx + 4.0, bodyY - 7.4, 1.1, 4.2, pal.bodyDeep);
  } else {
    /* costas: manto fechado violeta com barra clara embaixo */
    row(bx, bodyY - 10.8, 8.8, 1.7, pal.hood);
    row(bx, bodyY - 9.3, 10.0, 2.3, pal.hood);
    row(bx, bodyY - 7.2, 10.8, 2.3, pal.hoodDark);
    row(bx, bodyY - 5.1, 11.4, 2.1, pal.hoodDark);
    row(bx, bodyY - 3.4, 10.6, 1.3, pal.bodyDeep);
    /* costura central e remendo espectral nas costas */
    P(bx - 0.35, bodyY - 10.6, 0.7, 7.0, pal.hoodDark);
    P(bx + 1.7, bodyY - 6.8, 2.3, 2.0, pal.hoodLight);
    P(bx + 2.15, bodyY - 6.35, 1.4, 0.45, pal.hoodDark);
    P(bx + 2.65, bodyY - 6.8, 0.45, 2.0, pal.hoodDark);
  }

  /* layer 6 — capuz e cabeça */
  const headY = by - spread;
  if (side) {
    /* perfil: ponta do capuz caindo para trás */
    P(bx - 5.6, headY - 16.4, 2.6, 1.5, pal.hoodDark);
    P(bx - 4.6, headY - 17.6, 3.4, 1.6, pal.hood);
    row(bx - 0.2, headY - 18.6, 7.6, 1.7, pal.hood);
    row(bx + 0.1, headY - 17.1, 8.6, 2.0, pal.hood);
    row(bx + 0.2, headY - 15.3, 8.8, 2.2, pal.hood);
    row(bx - 0.5, headY - 13.3, 7.4, 2.2, pal.hoodDark);
    row(bx - 0.8, headY - 11.3, 6.6, 1.7, pal.hoodDark);
    /* rosto de perfil encostado na frente do capuz */
    P(bx + 1.2, headY - 16.2, 3.1, 4.6, pal.face);
    P(bx + 3.6, headY - 14.9, 1.0, 2.2, pal.face);
    P(bx + 1.2, headY - 12.0, 2.7, 0.9, pal.bodyShade);
    /* luz no topo do capuz */
    P(bx - 2.4, headY - 18.4, 3.4, 0.8, pal.hoodLight);
  } else if (dir === "down") {
    row(bx, headY - 19.0, 6.2, 1.6, pal.hood);
    row(bx, headY - 17.6, 9.4, 1.9, pal.hood);
    row(bx, headY - 15.9, 11.0, 2.2, pal.hood);
    row(bx, headY - 13.9, 11.4, 2.4, pal.hood);
    row(bx, headY - 11.7, 10.6, 2.0, pal.hoodDark);
    row(bx, headY - 10.0, 9.2, 1.5, pal.hoodDark);
    /* rosto pálido dentro do capuz */
    row(bx, headY - 16.7, 6.8, 1.6, pal.face);
    row(bx, headY - 15.3, 7.8, 2.6, pal.face);
    row(bx, headY - 12.9, 7.0, 1.8, pal.face);
    row(bx, headY - 11.3, 5.2, 1.1, pal.bodyShade);
    /* sombra do capuz sobre a testa e luz no topo */
    P(bx - 3.4, headY - 16.9, 6.8, 0.8, pal.bodyShade);
    P(bx - 2.6, headY - 18.8, 3.6, 0.8, pal.hoodLight);
    /* pontinhas do capuz caindo dos lados */
    P(bx - 6.1, headY - 13.6, 1.3, 3.4, pal.hoodDark);
    P(bx + 4.8, headY - 13.6, 1.3, 3.4, pal.hoodDark);
  } else {
    /* costas: capuz fechado, sem rosto — só costura e nó */
    row(bx, headY - 19.0, 6.2, 1.6, pal.hood);
    row(bx, headY - 17.6, 9.4, 1.9, pal.hood);
    row(bx, headY - 15.9, 11.0, 2.2, pal.hood);
    row(bx, headY - 13.9, 11.4, 2.4, pal.hoodDark);
    row(bx, headY - 11.7, 10.6, 2.0, pal.hoodDark);
    row(bx, headY - 10.0, 9.2, 1.5, pal.hoodDark);
    P(bx - 2.6, headY - 18.8, 3.6, 0.8, pal.hoodLight);
    P(bx - 0.35, headY - 18.4, 0.7, 7.6, pal.hoodDark);
    /* nó do capuz atrás, com as duas pontinhas da fita */
    row(bx, headY - 12.6, 2.4, 1.7, pal.gemDark);
    P(bx - 1.9, headY - 11.2, 1.1, 2.4, pal.gem);
    P(bx + 0.8, headY - 11.2, 1.1, 2.4, pal.gem);
    P(bx - 6.1, headY - 13.6, 1.3, 3.4, pal.hoodDark);
    P(bx + 4.8, headY - 13.6, 1.3, 3.4, pal.hoodDark);
  }

  /* layer 7 — rosto */
  if (dir === "down") {
    if (pose === "hurt") {
      /* olhos apertados de dor */
      P(bx - 2.7, headY - 14.3, 1.7, 0.65, pal.eye);
      P(bx + 1.0, headY - 14.3, 1.7, 0.65, pal.eye);
    } else {
      const blink = Math.floor(frame / 9) % 7 === 6 && pose === "idle";
      if (blink) {
        P(bx - 2.7, headY - 13.9, 1.7, 0.55, pal.eye);
        P(bx + 1.0, headY - 13.9, 1.7, 0.55, pal.eye);
      } else {
        P(bx - 2.7, headY - 14.8, 1.6, 2.1, pal.outline);
        P(bx + 1.1, headY - 14.8, 1.6, 2.1, pal.outline);
        P(bx - 2.35, headY - 14.25, 0.9, 1.1, pal.eye);
        P(bx + 1.45, headY - 14.25, 0.9, 1.1, pal.eye);
        P(bx - 2.5, headY - 14.7, 0.45, 0.45, "#ffffff");
        P(bx + 1.3, headY - 14.7, 0.45, 0.45, "#ffffff");
      }
    }
    /* boquinha redonda de fantasma, maior no ataque */
    if (pose === "attack") {
      row(bx, headY - 12.2, 2.2, 1.9, pal.outline);
      row(bx, headY - 11.15, 1.3, 0.6, "#8c2b4a");
    } else {
      row(bx, headY - 12.0, 1.3, 1.2, pal.outline);
    }
    /* bochechas frias */
    P(bx - 3.5, headY - 12.5, 1.2, 0.7, "#bfe8e2");
    P(bx + 2.3, headY - 12.5, 1.2, 0.7, "#bfe8e2");
  } else if (side) {
    if (pose === "hurt") {
      P(bx + 2.2, headY - 14.2, 1.6, 0.65, pal.eye);
    } else {
      P(bx + 2.3, headY - 14.8, 1.5, 2.1, pal.outline);
      P(bx + 2.65, headY - 14.25, 0.85, 1.1, pal.eye);
      P(bx + 2.45, headY - 14.7, 0.45, 0.45, "#ffffff");
    }
    if (pose === "attack") {
      P(bx + 3.3, headY - 12.3, 1.4, 1.8, pal.outline);
    } else {
      P(bx + 3.55, headY - 12.1, 1.0, 1.1, pal.outline);
    }
  }

  /* layer 8 — faixa e gema do peito (costas não têm) */
  if (dir === "down") {
    for (let i = 0; i < 5; i++) {
      P(bx - 4.4 + i * 1.75, bodyY - 9.5 + i * 0.85, 1.9, 1.15, pal.hood);
    }
    row(bx, bodyY - 8.6, 2.5, 2.5, pal.gemDark);
    row(bx, bodyY - 8.25, 1.7, 1.7, pal.gem);
    P(bx - 0.55, bodyY - 8.1, 0.6, 0.6, "#ffffff");
  } else if (side) {
    for (let i = 0; i < 3; i++) {
      P(bx - 2.9 + i * 1.7, bodyY - 9.3 + i * 0.8, 1.8, 1.1, pal.hood);
    }
    row(bx + 1.9, bodyY - 8.5, 2.2, 2.2, pal.gemDark);
    row(bx + 1.9, bodyY - 8.2, 1.4, 1.4, pal.gem);
    P(bx + 1.45, bodyY - 8.05, 0.55, 0.55, "#ffffff");
  }

  /* layer 9 — braço da frente */
  if (side) {
    /* perfil: alcança para a frente, bem mais longe no ataque */
    drawArm(bx + 2.2, by - 9.4,
      bx + (lunge ? 8.3 : 5.6), by - (lunge ? 8.6 : 6.9) - (lunge ? 0 : armSwing * 0.45),
      pal.hood);
  } else if (dir === "down") {
    drawArm(bx + 4.3, by - 9.8,
      bx + (lunge ? 4.7 : 6.5), by - (lunge ? 4.3 : 6.6) - (lunge ? 0 : armSwing * 0.5),
      pal.hood);
  } else {
    drawArm(bx + 4.1, by - 9.8,
      bx + (lunge ? 6.4 : 5.7), by - (lunge ? 12.6 : 6.8) - (lunge ? 0 : armSwing * 0.5),
      pal.hood);
  }

  /* layer 10 — faíscas da frente, menores */
  const frontSpots: [number, number, number][] = [
    [-5.8, -11.8, 0.8], [5.9, -9.8, 2.9], [4.9, -4.6, 5.1],
  ];
  for (const [ax, ay, phase] of frontSpots) {
    const wob = Math.cos(frame * 1.05 + phase) * 0.45;
    P(bx + ax + Math.sign(ax) * dieT * 1.8 - 0.35, by + ay + wob - dieT * 2.0,
      0.7, 0.7, pal.bodyDeep);
  }

  ctx.restore();
}
