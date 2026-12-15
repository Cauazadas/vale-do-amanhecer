#!/usr/bin/env python3
"""Monta os atlas do Personagem Principal com escudo roxo maiorzinho
a partir do protótipo aprovado por Cauã
(workspace/prototipo-completo-corrigido.png).

Recorte de verdade, sem redesenhar o boneco: fundo branco e a
sombra suave do protótipo saem por flood fill, cada pose é
escalada uniformemente para o corpo ter 132px na célula
240x176, com o eixo do corpo em x=120 e a sola das botas em
y=148 (mesma célula/âncora dos atlas anteriores).

Poses do protótipo usadas:
- frente parado (linha 1, coluna 1)
- costas parado (linha 1, coluna 2)
- esquerda andando (linha 4, coluna 1)
- direita andando (linha 4, coluna 2)
- esquerda parado (linha 5, coluna 1 — a correção de baixo)
- direita parado (linha 5, coluna 2 — espelhado da correção)

Andar de frente/costas: protótipo próprio aprovado por Cauã
em 2026-12-15 (workspace/principal-escudo-roxo/
prototipo-andando-frente-costas.png, cópia de
workspace/imagine_media/media-generation-prototipo-andando-
frente-costa-0-ec269e2f-2c6c-418c-a9b2-fc0f9e68a25a.png,
2256x1104): linha de cima andando de frente (4 quadros),
linha de baixo andando de costas (4 quadros), mesmo boneco
com escudo roxo, espadinha azul e capa azul. Os 8 quadros
entram na ordem do protótipo nos quadros 0-3 (baixo) e 4-7
(cima) do atlas, normalizados como as outras poses (corpo
132px, eixo x=120, sola y=148). A bota levantada do recorte
parado continua só como pose de passo do ataque de frente/
costas. Ataque usa a pose de passo/
andar com o corte azul; dano é recuo com marquinhas; morte é a
queda do próprio recorte. Feminina: mesma base aprovada com o
rabo de cavalo recortado da folha feminina anterior atrás da
cabeça, no mesmo padrão de escudo/espadinha/capa.
"""
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = "/home/hatch/workspace/prototipo-completo-corrigido.png"
WALK_SRC = (
    "/home/hatch/workspace/principal-escudo-roxo/"
    "prototipo-andando-frente-costas.png"
)
FEM_SRC = (
    "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/"
    "atlas-principal-feminina-nova.png"
)
OUT_M = (
    "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/"
    "atlas-principal-escudo.png"
)
OUT_F = (
    "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/"
    "atlas-principal-feminina-escudo.png"
)

CELL_W, CELL_H, COLS = 240, 176, 10
ANCHOR_X, GROUND_Y = 120, 148
BODY_H = 132  # altura do corpo (topo da cabeça -> sola) na célula


def cutout(box, src=SRC):
    """Recorta a pose da caixa removendo fundo branco + sombra suave."""
    im = Image.open(src).convert("RGB").crop(box)
    arr = np.asarray(im).astype(int)
    mx, mn = arr.max(2), arr.min(2)
    # candidato a fundo: claro e quase sem cor (branco/cinza da sombra);
    # pele, cabelo, escudo, capa e espada têm saturação maior e ficam
    cand = (mx > 150) & ((mx - mn) < 40)
    h, w = cand.shape
    bg = np.zeros_like(cand)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if cand[y, x] and not bg[y, x]:
                bg[y, x] = True
                dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if cand[y, x] and not bg[y, x]:
                bg[y, x] = True
                dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                dq.append((ny, nx))
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # resto da sombra suave entre as botas (cinza claro sem cor,
    # na parte de baixo): o jogo já desenha a sombra dele
    lower = np.zeros_like(bg)
    lower[int(h * 0.55):, :] = True
    shadow = lower & ((mx - mn) < 32) & (mx > 115)
    alpha = np.where(shadow, 0, alpha).astype(np.uint8)
    rgba = np.dstack([np.asarray(im), alpha])
    # preenche o RGB transparente com a cor vizinha para a redução
    # não criar halo branco nem preto nas bordas
    known = alpha > 0
    rgb = rgba[:, :, :3].astype(float)
    for _ in range(24):
        if known.all():
            break
        acc = np.zeros_like(rgb)
        cnt = np.zeros(known.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh_k = np.roll(known, (dy, dx), (0, 1))
            sh_c = np.roll(rgb, (dy, dx), (0, 1))
            acc += sh_c * sh_k[:, :, None]
            cnt += sh_k
        fill = (~known) & (cnt > 0)
        rgb[fill] = acc[fill] / cnt[fill][:, None]
        known = known | fill
    rgba[:, :, :3] = rgb.astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def lift_boot(pose, box, boot_rect, dy=17):
    """Levanta uma bota magenta do próprio recorte (passo de frente/
    costas). Só os pixels da bota (com o contorno) se movem."""
    img = pose.copy()
    arr = np.asarray(img).astype(int)
    x0, y0, x1, y1 = [boot_rect[0] - box[0], boot_rect[1] - box[1],
                      boot_rect[2] - box[0], boot_rect[3] - box[1]]
    sub = arr[y0:y1, x0:x1]
    r, g, b, a = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2], sub[:, :, 3]
    mask = (a > 0) & (r > 80) & (r < 220) & (g < 105) & (b > 60) & (b < 210) & (r > g + 42)
    # dilata 3px para levar o contorno escuro da bota junto
    m = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    mask = np.asarray(m) > 0
    boot = np.zeros_like(sub)
    boot[mask] = sub[mask]
    sub[mask] = 0
    arr[y0:y1, x0:x1] = sub
    img = Image.fromarray(arr.astype(np.uint8), "RGBA")
    boot_img = Image.fromarray(boot.astype(np.uint8), "RGBA")
    img.alpha_composite(boot_img, (x0, y0 - dy))
    return img


def to_cell(pose, box, axis_x, top_y, sole_y):
    """Escala uniforme p/ corpo de BODY_H e encaixa na célula com
    eixo em ANCHOR_X e sola em GROUND_Y."""
    scale = BODY_H / (sole_y - top_y)
    w = max(1, round(pose.width * scale))
    h = max(1, round(pose.height * scale))
    small = pose.resize((w, h), Image.LANCZOS)
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    px = round(ANCHOR_X - (axis_x - box[0]) * scale)
    py = round(GROUND_Y - (sole_y - box[1]) * scale)
    cell.alpha_composite(small, (px, py))
    return cell


# nome: (caixa no protótipo, eixo do corpo x, topo da cabeça y, sola y)
POSES = {
    "front": ((55, 45, 435, 460), 245, 73, 438),
    "back": ((485, 35, 900, 450), 690, 61, 425),
    "left_walk": ((40, 1360, 455, 1780), 252, 1388, 1752),
    "right_walk": ((490, 1360, 885, 1780), 688, 1381, 1752),
    "left_idle": ((35, 1835, 430, 2260), 237, 1859, 2232),
    "right_idle": ((505, 1835, 900, 2260), 697, 1859, 2232),
}
# andar de frente/costas do protótipo aprovado (2256x1104):
# linha de cima de frente, linha de baixo de costas, na ordem
# esquerda -> direita. Eixo pelo centro do corpo (rosto/tronco
# de frente, capa/cabelo de costas), topo da cabeça e sola da
# bota plantada medidos no recorte — a ponta da espadinha pode
# passar um pouquinho da sola, como no parado de frente.
WALK_POSES = {
    "front_walk1": ((30, 30, 558, 576), 275, 65, 538),
    "front_walk2": ((558, 30, 1125, 576), 832, 65, 538),
    "front_walk3": ((1125, 30, 1686, 576), 1425, 65, 538),
    "front_walk4": ((1686, 30, 2256, 576), 1980, 66, 538),
    "back_walk1": ((30, 576, 558, 1104), 282, 621, 1079),
    "back_walk2": ((558, 576, 1125, 1104), 848, 615, 1068),
    "back_walk3": ((1125, 576, 1686, 1104), 1420, 615, 1067),
    "back_walk4": ((1686, 576, 2256, 1104), 1980, 614, 1066),
}
# botas p/ o passo do ataque de frente/costas: (x0, y0, x1, y1)
BOOTS = {
    "front_l": ("front", (176, 358, 240, 442)),
    "front_r": ("front", (238, 358, 318, 442)),
    "back_l": ("back", (618, 350, 688, 430)),
    "back_r": ("back", (688, 350, 758, 430)),
}


def build_pose_cells():
    raw = {name: cutout(box) for name, (box, *_rest) in POSES.items()}
    cells = {}
    for name, (box, axis, top, sole) in POSES.items():
        cells[name] = to_cell(raw[name], box, axis, top, sole)
    for step, (base, rect) in BOOTS.items():
        box, axis, top, sole = POSES[base]
        cells[step] = to_cell(lift_boot(raw[base], box, rect), box, axis, top, sole)
    for name, (box, axis, top, sole) in WALK_POSES.items():
        cells[name] = to_cell(cutout(box, WALK_SRC), box, axis, top, sole)
    return cells


def ponytail(frame, crop_box, scale):
    """Rabo de cavalo recortado da folha feminina anterior,
    clareado para casar com o cabelo do protótipo aprovado."""
    atlas = Image.open(FEM_SRC).convert("RGBA")
    cell = atlas.crop(((frame % 10) * CELL_W, (frame // 10) * CELL_H,
                       (frame % 10 + 1) * CELL_W, (frame // 10 + 1) * CELL_H))
    piece = cell.crop(crop_box)
    arr = np.asarray(piece).astype(float)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    brown = (r > g) & (r < 205) & (arr[:, :, 3] > 0)
    # a capa azul da folha feminina que entra no recorte sai,
    # para não virar um borrão atrás da cabeça; o cabelo fica
    cape_blue = (b > r + 18) & (b > g + 12)
    arr[:, :, 3] = np.where(cape_blue, 0, arr[:, :, 3])
    # mantém só o maior pedaço (o rabo); pontinhos soltos do
    # contorno da capa removida saem
    solid = arr[:, :, 3] > 0
    seen = np.zeros_like(solid)
    best = []
    hh, ww = solid.shape
    for sy in range(hh):
        for sx in range(ww):
            if solid[sy, sx] and not seen[sy, sx]:
                comp = []
                dq = deque([(sy, sx)])
                seen[sy, sx] = True
                while dq:
                    y, x = dq.popleft()
                    comp.append((y, x))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < hh and 0 <= nx < ww and solid[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            dq.append((ny, nx))
                if len(comp) > len(best):
                    best = comp
    keep = np.zeros_like(solid)
    for y, x in best:
        keep[y, x] = True
    arr[:, :, 3] = np.where(keep, arr[:, :, 3], 0)
    # esquenta o castanho arroxeado da folha antiga para casar
    # com o cabelo castanho do protótipo aprovado
    for ch, factor in enumerate((1.18, 1.02, 0.78)):
        arr[:, :, ch] = np.where(brown, np.minimum(255, arr[:, :, ch] * factor), arr[:, :, ch])
    piece = Image.fromarray(arr.astype(np.uint8), "RGBA")
    return piece.resize((round(piece.width * scale), round(piece.height * scale)),
                        Image.LANCZOS)


def female_cells(male):
    """Mesma base aprovada (escudo roxo, espadinha azul, capa) com
    o rabo de cavalo atrás da cabeça em cada direção."""
    tails = {
        # direção: (quadro parado feminino, recorte, escala, posição na célula)
        "front": (16, (128, 46, 162, 108), 1.55, (148, 8)),
        "back": (17, (92, 46, 148, 112), 1.5, (78, 6)),
        "left": (18, (124, 46, 162, 108), 1.55, (132, 8)),
        "right": (19, (78, 46, 116, 108), 1.55, (58, 8)),
    }
    pose_dir = {
        "front": "front", "front_l": "front", "front_r": "front",
        "front_walk1": "front", "front_walk2": "front",
        "front_walk3": "front", "front_walk4": "front",
        "back": "back", "back_l": "back", "back_r": "back",
        "back_walk1": "back", "back_walk2": "back",
        "back_walk3": "back", "back_walk4": "back",
        "left_walk": "left", "left_idle": "left",
        "right_walk": "right", "right_idle": "right",
    }
    cells = {}
    for name, cell in male.items():
        frame, crop_box, scale, pos = tails[pose_dir[name]]
        out = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
        out.alpha_composite(ponytail(frame, crop_box, scale), pos)
        out.alpha_composite(cell, (0, 0))
        cells[name] = out
    return cells


def shifted(cell, dx=0, dy=0):
    out = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    out.alpha_composite(cell, (dx, dy))
    return out


def squash(cell, factor):
    h = round(CELL_H * factor)
    small = cell.resize((CELL_W, h), Image.LANCZOS)
    out = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    out.alpha_composite(small, (0, GROUND_Y - round(GROUND_Y * factor)))
    return out


def fallen(cell, angle, dx=0, dy=0):
    """Queda: gira o recorte em torno dos pés. O dy levanta o
    corpo deitado para a largura do escudo/espada não sair
    por baixo da célula."""
    rot = cell.rotate(angle, resample=Image.BICUBIC, center=(ANCHOR_X, GROUND_Y))
    return shifted(rot, dx=dx, dy=dy)


def slash(cell, direction):
    """Corte azul da espadinha sobre a pose de ataque."""
    out = cell.copy()
    d = ImageDraw.Draw(out, "RGBA")
    cx, cy = ANCHOR_X, 92
    boxes = {
        "right": (cx - 6, cy - 62, cx + 92, cy + 62),
        "left": (cx - 92, cy - 62, cx + 6, cy + 62),
        "down": (cx - 78, cy - 34, cx + 78, cy + 74),
        "up": (cx - 78, cy - 78, cx + 78, cy + 30),
    }
    angles = {"right": (-72, 72), "left": (108, 252), "down": (18, 162), "up": (198, 342)}
    box = boxes[direction]
    a0, a1 = angles[direction]
    d.arc(box, a0, a1, fill=(40, 150, 255, 235), width=13)
    inner = (box[0] + 7, box[1] + 7, box[2] - 7, box[3] - 7)
    d.arc(inner, a0, a1, fill=(190, 240, 255, 245), width=5)
    return out


def hurt_marks(cell, side=1):
    out = cell.copy()
    d = ImageDraw.Draw(out, "RGBA")
    x = ANCHOR_X + side * 52
    for i, dy in enumerate((-6, 8, 22)):
        d.line([(x, 34 + dy), (x + side * 9, 24 + dy)], fill=(232, 60, 50, 255), width=4)
    return out


def sparkles(cell):
    out = cell.copy()
    d = ImageDraw.Draw(out, "RGBA")
    for x, y in ((58, 30), (182, 24), (196, 66), (44, 74)):
        d.line([(x - 7, y), (x + 7, y)], fill=(120, 220, 255, 255), width=3)
        d.line([(x, y - 7), (x, y + 7)], fill=(255, 240, 170, 255), width=3)
    return out


def build_frames(c):
    f = [None] * 70
    # andar de frente/costas: os 4 quadros do protótipo aprovado,
    # na ordem dele; de lado alterna a passada com o parado
    f[0:4] = [c["front_walk1"], c["front_walk2"],
              c["front_walk3"], c["front_walk4"]]
    f[4:8] = [c["back_walk1"], c["back_walk2"],
              c["back_walk3"], c["back_walk4"]]
    f[8:12] = [c["left_walk"], c["left_idle"], c["left_walk"], c["left_idle"]]
    f[12:16] = [c["right_walk"], c["right_idle"], c["right_walk"], c["right_idle"]]
    # parado nas 4 direções (de lado: a correção de baixo do protótipo)
    f[16], f[17], f[18], f[19] = c["front"], c["back"], c["left_idle"], c["right_idle"]
    # ataque com a espadinha azul, escudo roxo sempre junto
    f[20:24] = [c["front"], shifted(c["front_r"], dy=4),
                slash(shifted(c["front"], dy=4), "down"), c["front"]]
    f[24:28] = [c["back"], shifted(c["back_r"], dy=-4),
                slash(shifted(c["back"], dy=-4), "up"), c["back"]]
    f[28:32] = [c["left_idle"], shifted(c["left_walk"], dx=-5),
                slash(shifted(c["left_walk"], dx=-5), "left"), c["left_idle"]]
    f[32:36] = [c["right_idle"], shifted(c["right_walk"], dx=5),
                slash(shifted(c["right_walk"], dx=5), "right"), c["right_idle"]]
    # dano: recuo encarando o mesmo lado
    f[36:39] = [c["front"], hurt_marks(shifted(c["front"], dy=-6), 1), c["front"]]
    f[39:42] = [c["back"], hurt_marks(shifted(c["back"], dy=5), 1), c["back"]]
    f[42:45] = [c["left_idle"], hurt_marks(shifted(c["left_idle"], dx=7), -1), c["left_idle"]]
    f[45:48] = [c["right_idle"], hurt_marks(shifted(c["right_idle"], dx=-7), 1), c["right_idle"]]
    # morte: cambaleia e cai, seguindo a direção
    def death(cell, sign):
        # sign +1 cai para a direita, -1 para a esquerda (o rotate
        # do PIL é anti-horário, daí o sinal invertido no ângulo);
        # o dx puxa o corpo de volta para a cabeça não sair da célula
        return [cell, fallen(squash(cell, 0.92), -sign * 9),
                fallen(squash(cell, 0.85), -sign * 30, dx=-sign * 6, dy=-8),
                fallen(cell, -sign * 62, dx=-sign * 22, dy=-24),
                fallen(cell, -sign * 86, dx=-sign * 34, dy=-40)]
    f[48:53] = death(c["front"], 1)
    f[53:58] = death(c["back"], -1)
    f[58:63] = death(c["left_idle"], -1)
    f[63:68] = death(c["right_idle"], 1)
    f[68] = squash(c["front"], 0.8)          # sentado (poção)
    f[69] = sparkles(slash(c["front"], "up"))  # vitória
    return f


def save_atlas(frames, path):
    atlas = Image.new("RGBA", (CELL_W * COLS, CELL_H * 7), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        atlas.alpha_composite(frame, ((i % COLS) * CELL_W, (i // COLS) * CELL_H))
    atlas.save(path, optimize=True)
    print(path, atlas.size)


def contact(frames, path, picks):
    out = Image.new("RGBA", (CELL_W * len(picks), CELL_H), (58, 140, 62, 255))
    for i, idx in enumerate(picks):
        out.alpha_composite(frames[idx], (i * CELL_W, 0))
    out.save(path)
    print(path, out.size)


if __name__ == "__main__":
    male = build_pose_cells()
    female = female_cells(male)
    frames_m = build_frames(male)
    frames_f = build_frames(female)
    save_atlas(frames_m, OUT_M)
    save_atlas(frames_f, OUT_F)
    picks = [16, 0, 1, 2, 3, 17, 4, 5, 6, 7, 18, 8, 19, 12]
    contact(frames_m, "/home/hatch/workspace/principal-escudo-roxo/contato-masculino.png", picks)
    contact(frames_f, "/home/hatch/workspace/principal-escudo-roxo/contato-feminino.png", picks)
