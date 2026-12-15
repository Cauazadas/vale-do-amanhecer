"""Recorta a folha do guardiao de chamas roxas que Caua mandou
(ANDANDO baixo/cima/esquerda/direita, PARADO, ATAQUE, LEVANDO DANO,
EFEITOS/AURA e EFEITOS EXTRAS sobre fundo preto, etiquetas roxas)
para o atlas do unico guardiao do Calabouco, sem redesenhar.
Fundo preto removido: flood fill do exterior da caixa de cada
quadro (barreira = pixel claro/roxo dilatada), interior escuro do
corpo preservado opaco, borda com alfa pela claridade do pixel.
Cada quadro guarda a base da fileira (pes na baseline) e a ancora
horizontal do centro do corpo (o quadro do corte da chama e mais
largo e o corpo fica a esquerda do centro da caixa)."""
from PIL import Image
import numpy as np
from scipy import ndimage

SRC = "/home/hatch/workspace/user/files/C1247C80-08CD-4985-A46E-D79FECAD0A7A-photo-C4918764-CFA3-44D8-A71E-D43778766F72.jpg"
OUT = "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-guardiao.png"

src = np.asarray(Image.open(SRC).convert("RGB")).astype(int)
mx = src.max(axis=2)

# (nome, baseline, [(x0, y0, x1, y1, ancora_x_ou_None), ...])
# caixas pelos componentes da folha; y0 abaixo das etiquetas
GROUPS = [
    ("baixo", 190, [(21,38,102,189,None),(113,38,191,186,None),(204,38,278,186,None),(294,38,366,189,None)]),
    ("cima", 190, [(400,38,483,190,None),(494,38,573,188,None),(585,38,659,185,None),(671,38,750,186,None)]),
    ("esquerda", 380, [(22,234,100,373,None),(111,234,189,379,None),(203,234,275,377,None),(293,234,364,372,None)]),
    ("direita", 380, [(416,234,485,377,None),(504,234,572,379,None),(590,234,652,380,None),(674,234,736,377,None)]),
    ("parado", 182, [(789,38,872,181,None),(887,38,963,179,None),(977,38,1058,181,None),(1068,38,1152,180,None)]),
    ("ataque", 380, [(773,234,869,379,None),(881,234,1012,375,915),(1016,234,1086,375,1045),(1086,234,1168,379,None)]),
    ("dano", 585, [(21,440,121,579,None),(134,440,228,581,None),(243,440,326,577,None),(339,440,427,582,None),(439,440,541,584,None)]),
    ("aura", 596, [(576,440,689,595,None),(700,440,811,595,None),(818,440,933,594,None),(938,440,1048,593,None),(1055,440,1165,593,None)]),
    ("efeitos", None, [(17,634,150,760,None),(164,634,315,759,None),(333,634,423,762,None),(440,634,549,755,None),
                       (565,634,640,750,None),(655,634,712,752,None),(734,634,915,768,None),(946,664,997,747,None),
                       (1029,634,1076,761,None),(1103,671,1152,748,None)]),
]

PAD = 3

def cut(x0, y0, x1, y1, baseline, top_clip):
    cx0, cy0 = x0 - PAD, max(y0 - PAD, top_clip)
    cx1 = x1 + PAD
    cy1 = (baseline if baseline is not None else y1) + PAD
    crop = src[cy0:cy1 + 1, cx0:cx1 + 1]
    m = mx[cy0:cy1 + 1, cx0:cx1 + 1]
    barrier = ndimage.binary_dilation(m > 18, iterations=1)
    # exterior: flood fill das bordas sem atravessar a barreira
    free = ~barrier
    lab, _ = ndimage.label(free)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    exterior = np.isin(lab, list(border))
    alpha = np.clip((m - 6) / 22.0, 0, 1)
    alpha[~exterior] = 1.0          # interior do corpo, mesmo preto
    alpha[exterior & (m <= 18)] = 0.0
    rgba = np.dstack([crop, (alpha * 255).round()]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA"), cx0

rows = []
for name, baseline, frames in GROUPS:
    imgs = []
    top_clip = min(f[1] for f in frames)
    for (x0, y0, x1, y1, anchor) in frames:
        img, cx0 = cut(x0, y0, x1, y1, baseline, top_clip)
        ax = (anchor if anchor is not None else (x0 + x1) / 2) - cx0
        imgs.append((img, round(ax)))
    rows.append((name, imgs))
    print(name, [(im.size, ax) for im, ax in imgs])

width = max(sum(im.width + 2 for im, _ in imgs) - 2 for _, imgs in rows)
height = sum(max(im.height for im, _ in imgs) + 2 for _, imgs in rows) - 2
atlas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
out = []
yoff = 0
for name, imgs in rows:
    rh = max(im.height for im, _ in imgs)
    xoff = 0
    for im, ax in imgs:
        # pes alinhados na base da fileira do atlas
        atlas.paste(im, (xoff, yoff + rh - im.height))
        out.append((xoff, yoff + rh - im.height, im.width, im.height, ax))
        xoff += im.width + 2
    yoff += rh + 2

atlas.save(OUT)
print("atlas", atlas.size, OUT)
for i in range(0, len(out), 4):
    print("  " + ", ".join(str(list(f)) for f in out[i:i + 4]) + ",")

# folha de conferencia sobre fundo escuro de pedra
sheet = Image.new("RGB", atlas.size, (38, 36, 48))
sheet.paste(atlas, (0, 0), atlas)
sheet.save("/home/hatch/workspace/guardiao-calabouco/conferencia.png")
