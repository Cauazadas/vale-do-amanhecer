"""Recorta o Cavaleiro da Capa Vermelha da folha de Cauã
(workspace/user/files/F11C4F62-...jpg, 1179x1179, fundo branco
com etiquetas à esquerda) para o atlas do jogo.

- fundo branco ligado às bordas removido (o branco de dentro do
  desenho fica); etiquetas nunca entram; a linha "Correr" fica
  fora de propósito (o personagem só anda);
- cada quadro é normalizado por escala UNIFORME para o corpo
  de 132px na célula 280x176 (eixo x=140, sola dos pés y=148),
  mesma altura/âncora do Personagem Principal; ferido e morte
  usam escala única da sequência para o corpo abaixar/cair de
  verdade em vez de esticar até a altura em pé;
- eixo do corpo = centro do cabelo (pixels escuros da parte de
  cima), para a capa/espada não deslocarem o boneco ao virar.
Nada redesenhado: são os pixels da folha, com 1px de borda
erodido para tirar o halo do JPEG.
"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os

SRC = os.path.expanduser(
    "~/workspace/user/files/F11C4F62-5848-4187-B236-3B90752AFB09-photo-0B63996C-7DA8-496E-A9E1-5C342805A285.jpg")
OUT = os.path.expanduser(
    "~/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-capa-vermelha.png")

im = np.array(Image.open(SRC).convert("RGB")).astype(int)
near = (im.min(axis=2) > 235) & ((im.max(axis=2) - im.min(axis=2)) < 18)
lab, _ = ndimage.label(near)
border = set(np.unique(np.concatenate([lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
fg = ~bg
lab2, _ = ndimage.label(fg, structure=np.ones((3, 3)))
objs = ndimage.find_objects(lab2)
comps = []
for i, sl in enumerate(objs, 1):
    area = int((lab2[sl] == i).sum())
    if area < 80:
        continue
    comps.append({"id": i, "x0": sl[1].start, "x1": sl[1].stop,
                  "y0": sl[0].start, "y1": sl[0].stop, "area": area})
# etiquetas ficam em x<145
chars = [c for c in comps if c["x0"] >= 145]

BANDS = {  # linhas da folha por faixa de y do topo do quadro
    "baixo": (0, 155), "esquerda": (155, 276), "direita": (276, 397),
    "cima": (397, 528), "idle": (528, 644), "andar": (644, 760),
    "correr": (760, 874), "ataque": (874, 989), "ferido": (989, 1084),
    "morte": (1084, 1179),
}
rows = {}
for name, (ya, yb) in BANDS.items():
    rows[name] = sorted([c for c in chars if ya <= c["y0"] < yb], key=lambda c: c["x0"])
    print(name, len(rows[name]), [(c["x0"], c["y0"], c["x1"] - c["x0"], c["y1"] - c["y0"]) for c in rows[name]])
assert [len(rows[k]) for k in BANDS] == [5, 6, 6, 6, 6, 6, 6, 7, 6, 6]

def axis_x(c):
    """centro do cabelo: pixels escuros nos 45% de cima do quadro"""
    x0, x1, y0, y1 = c["x0"], c["x1"], c["y0"], c["y1"]
    top = im[y0:y0 + int((y1 - y0) * 0.45), x0:x1]
    dark = (top[:, :, 0] < 95) & (top[:, :, 1] < 75) & (top[:, :, 2] < 75)
    dark &= lab2[y0:y0 + int((y1 - y0) * 0.45), x0:x1] == c["id"]
    xs = np.where(dark.any(axis=0))[0]
    if len(xs) == 0:
        return (x0 + x1) / 2
    # mediana ponderada das colunas escuras
    w = dark.sum(axis=0).astype(float)
    return x0 + float((np.arange(len(w)) * w).sum() / w.sum())

# ordem dos quadros no atlas (ver capa-vermelha.ts)
# (componente, modo) modo: "pe" normaliza altura p/ 132;
# "seq" escala única da sequência (ferido/morte)
SEQ_SCALE = 132 / 115
frames = []
frames += [(c, "pe") for c in rows["baixo"]]          # 0-4 andar baixo
frames += [(c, "pe") for c in rows["esquerda"]]       # 5-10 andar esquerda
frames += [(c, "pe") for c in rows["direita"]]        # 11-16 andar direita
frames += [(c, "pe") for c in rows["cima"]]           # 17-22 andar cima
frames += [(rows["idle"][i], "pe") for i in (0, 1, 2, 3, 5)]  # 23-27 idle frente
frames += [(rows["idle"][4], "pe")]                   # 28 idle costas
frames += [(rows["andar"][2], "pe")]                  # 29 idle esquerda (pés juntos da linha Andar)
frames += [(rows["direita"][1], "pe")]                # 30 idle direita (pés juntos)
frames += [(c, "pe") for c in rows["ataque"]]         # 31-37 ataque
frames += [(c, "seq") for c in rows["ferido"]]        # 38-43 ferido
frames += [(c, "seq") for c in rows["morte"]]         # 44-49 morte
# a linha "correr" NÃO entra: o personagem só anda

CELL_W, CELL_H, ANCHOR_X, GROUND_Y, COLS = 280, 176, 140, 148, 10
atlas = Image.new("RGBA", (COLS * CELL_W, 5 * CELL_H), (0, 0, 0, 0))

# alfa: fg erodido 1px = opaco; anel de 1px ao redor = meio
eroded = ndimage.binary_erosion(fg)
alpha = np.where(eroded, 255, np.where(fg, 110, 0)).astype(np.uint8)
rgba = np.dstack([im.astype(np.uint8), alpha])

for idx, (c, mode) in enumerate(frames):
    # recorte com folga p/ pedacinhos soltos (brilho da espada),
    # sem pegar quadro vizinho (componente grande de outro id sai)
    pad = 8
    x0, x1 = max(0, c["x0"] - pad), min(im.shape[1], c["x1"] + pad)
    y0, y1 = max(0, c["y0"] - pad), min(im.shape[0], c["y1"] + pad)
    crop = rgba[y0:y1, x0:x1].copy()
    ids = lab2[y0:y1, x0:x1]
    big_ids = {o["id"] for o in chars if o["id"] != c["id"]}
    crop[np.isin(ids, list(big_ids)), 3] = 0
    # pedacinho solto só entra se encostar no quadro (brilho da
    # espada); resto de quadro vizinho fora da caixa sai
    keep = np.zeros_like(fg[y0:y1, x0:x1])
    keep[c["y0"] - y0:c["y1"] - y0, c["x0"] - x0:c["x1"] - x0] = True
    keep = ndimage.binary_dilation(keep, iterations=6)
    crop[~keep, 3] = 0
    crop[:, :max(0, 145 - x0), 3] = 0  # coluna das etiquetas nunca entra
    # bbox real do que sobrou
    ys, xs = np.where(crop[:, :, 3] > 0)
    bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = crop[by0:by1, bx0:bx1]
    src_x0, src_y1 = x0 + bx0, y0 + by1  # origem no original / sola
    h = c["y1"] - c["y0"]
    scale = (132 / h) if mode == "pe" else SEQ_SCALE
    ax = axis_x(c) if idx < 44 else (c["x0"] + c["x1"]) / 2
    nw, nh = max(1, round(crop.shape[1] * scale)), max(1, round(crop.shape[0] * scale))
    img = Image.fromarray(crop).resize((nw, nh), Image.LANCZOS)
    # posição: eixo do corpo em ANCHOR_X, sola dos pés em GROUND_Y
    dx = round(ANCHOR_X - (ax - src_x0) * scale)
    dy = round(GROUND_Y - (src_y1 - (y0 + by0)) * scale)
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    cell.alpha_composite(img, (dx, dy))
    # confere que nada foi cortado pela célula
    a = np.array(cell)[:, :, 3]
    edge = a[0, :].max() or a[-1, :].max() or a[:, 0].max() or a[:, -1].max()
    print(idx, "h", h, "scale", round(scale, 3), "axis", round(ax - c["x0"], 1),
          "cell bbox", Image.fromarray(a).getbbox(), "edge", int(edge))
    atlas.alpha_composite(cell, ((idx % COLS) * CELL_W, (idx // COLS) * CELL_H))

atlas.save(OUT)
print("saved", OUT, atlas.size)
