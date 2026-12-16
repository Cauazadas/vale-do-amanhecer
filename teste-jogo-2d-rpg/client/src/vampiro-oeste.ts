/* Vampiros do Oeste (teste): folhas originais do ZIP que Cauã
   mandou (free-vampire-4-direction-pixel-character-sprite-pack),
   copiadas como estão para assets/vampiro{1,2,3}-*.png, sem
   redesenhar nenhum pixel. São os três vampiros do pack — capa
   verde (1), capa azul (2) e capa vermelha (3) — cada um com
   idle (4 quadros), andar (6), ataque com magia de sangue (12),
   dano (4) e morte virando fumaça (11), nas quatro direções.
   Grade 64x64: linha 0 frente/baixo, 1 costas/cima, 2 esquerda,
   3 direita. A sombra já vem desenhada na folha, embaixo dos
   pés (base do corpo em y=47 do quadro), então aqui não entra
   sombra extra — só a âncora dos pés no chão e a escala
   uniforme pela altura do corpo, um fio acima do herói. */
import vampiro1IdleUrl from "./assets/vampiro1-idle.png";
import vampiro1WalkUrl from "./assets/vampiro1-walk.png";
import vampiro1AttackUrl from "./assets/vampiro1-attack.png";
import vampiro1HurtUrl from "./assets/vampiro1-hurt.png";
import vampiro1DeathUrl from "./assets/vampiro1-death.png";
import vampiro2IdleUrl from "./assets/vampiro2-idle.png";
import vampiro2WalkUrl from "./assets/vampiro2-walk.png";
import vampiro2AttackUrl from "./assets/vampiro2-attack.png";
import vampiro2HurtUrl from "./assets/vampiro2-hurt.png";
import vampiro2DeathUrl from "./assets/vampiro2-death.png";
import vampiro3IdleUrl from "./assets/vampiro3-idle.png";
import vampiro3WalkUrl from "./assets/vampiro3-walk.png";
import vampiro3AttackUrl from "./assets/vampiro3-attack.png";
import vampiro3HurtUrl from "./assets/vampiro3-hurt.png";
import vampiro3DeathUrl from "./assets/vampiro3-death.png";

export type VampiroVariant = 1 | 2 | 3;
export type VampiroDir = "down" | "up" | "left" | "right";
export type VampiroPose = "idle" | "attack" | "hurt" | "die";

/* altura do corpo no quadro 64x64 (topo da cabeça até a base
   y=47, medido no idle de cada um) para os três ficarem do
   mesmo tamanho no mapa, mesmo com capas diferentes */
const VAMPIRO_SHEETS: Record<VampiroVariant, {
  refH: number;
  idle: string; walk: string; attack: string; hurt: string; death: string;
}> = {
  1: {
    refH: 29,
    idle: vampiro1IdleUrl, walk: vampiro1WalkUrl,
    attack: vampiro1AttackUrl, hurt: vampiro1HurtUrl, death: vampiro1DeathUrl,
  },
  2: {
    refH: 31,
    idle: vampiro2IdleUrl, walk: vampiro2WalkUrl,
    attack: vampiro2AttackUrl, hurt: vampiro2HurtUrl, death: vampiro2DeathUrl,
  },
  3: {
    refH: 30,
    idle: vampiro3IdleUrl, walk: vampiro3WalkUrl,
    attack: vampiro3AttackUrl, hurt: vampiro3HurtUrl, death: vampiro3DeathUrl,
  },
};

const vampiroImages = new Map<string, HTMLImageElement>();
function vampiroImage(url: string): HTMLImageElement {
  let img = vampiroImages.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    vampiroImages.set(url, img);
  }
  return img;
}

/** Desenha um vampiro com os pés em (cx, feetY).
    frame: parado/andando é o relógio de sempre (t*6); atacando
    é o progresso do golpe em quadros (0..12, a sequência
    inteira da magia), apanhando 0..4 e morrendo 0..8, como os
    outros mobs — quem chama (App.tsx) conta do começo do golpe
    para a animação não começar no meio. */
export function drawVampiroOeste(
  ctx: CanvasRenderingContext2D, cx: number, feetY: number, u: number,
  variant: VampiroVariant, frame: number, dir: VampiroDir,
  pose: VampiroPose, moving: boolean,
) {
  const sheets = VAMPIRO_SHEETS[variant];
  const row = dir === "down" ? 0 : dir === "up" ? 1 : dir === "left" ? 2 : 3;
  const url = pose === "attack" ? sheets.attack
    : pose === "hurt" ? sheets.hurt
    : pose === "die" ? sheets.death
    : moving ? sheets.walk : sheets.idle;
  const col = pose === "attack" ? Math.min(11, Math.max(0, Math.floor(frame)))
    : pose === "hurt" ? Math.min(3, Math.max(0, Math.floor(frame)))
    : pose === "die" ? Math.min(10, Math.max(0, Math.floor((frame / 8) * 11)))
    : moving ? Math.abs(Math.floor(frame)) % 6
    : Math.abs(Math.floor(frame * 0.65)) % 4;
  /* corpo de 16,5 unidades u (herói ~16): vampiro um fio mais
     alto que o herói, sem engolir a tela; a magia do ataque
     cresce para os lados na mesma escala, sem deformar */
  let scale = (u * 16.5) / sheets.refH;
  scale = Math.min(scale, (ctx.canvas.width - 6) / 64, (ctx.canvas.height - 16) / 64);
  const dw = 64 * scale;
  const img = vampiroImage(url);
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  /* âncora: centro do quadro em cx e base do corpo (y=47, com
     a sombra da folha logo embaixo) assentada em feetY */
  ctx.drawImage(img, col * 64, row * 64, 64, 64, cx - dw / 2, feetY - 47 * scale, dw, dw);
  ctx.restore();
}
