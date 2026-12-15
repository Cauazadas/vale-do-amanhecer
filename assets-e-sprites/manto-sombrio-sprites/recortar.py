"""Recorta os quadros da folha do Manto Sombrio que Caua mandou
(workspace/user/files/18792A35-...jpg): cabelo branco espetado,
roupa/manto preto, olhos vendados e efeitos roxos.

Processo (mesmo dos outros trajes recortados): remove so o fundo
branco conectado as bordas da folha (o cabelo branco, cercado pelo
contorno escuro, fica opaco), limpa a franja clara do JPEG nas
bordas e separa cada quadro como componente conectado, sem
redesenhar nada. Etiquetas da esquerda (x<95) ficam fora.
Gera atlas transparente + manifesto com grupos."""
from PIL import Image
import numpy as np
from scipy import ndimage
import json, pathlib

SRC = "/home/hatch/workspace/user/files/18792A35-AAF8-4D91-9983-3FEA584B5253-photo-D6CAF6C0-5FE6-42C0-8E20-48F5859C79EA.jpg"
OUT = pathlib.Path.home() / "workspace/manto-sombrio-sprites"
ATLAS = pathlib.Path.home() / "workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-manto-sombrio.png"

im = np.array(Image.open(SRC).convert("RGB")).astype(int)
mn, mx = im.min(axis=2), im.max(axis=2)
sat = mx - mn
cand = (mn >= 240) & (sat <= 16)
lab_bg, _ = ndimage.label(cand, structure=np.ones((3, 3), int))
border = set(np.unique(np.concatenate([lab_bg[0, :], lab_bg[-1, :], lab_bg[:, 0], lab_bg[:, -1]]))) - {0}
bg = np.isin(lab_bg, list(border))
for _ in range(2):  # franja clara do JPEG ao redor do contorno
    dil = ndimage.binary_dilation(bg, structure=np.ones((3, 3), bool))
    bg = bg | (dil & ~bg & (mn >= 205) & (sat <= 30))
mask = ~bg
mask[:, :95] = False  # etiquetas das linhas

lab, _ = ndimage.label(mask, structure=np.ones((3, 3), int))
objs = ndimage.find_objects(lab)
comps = []
for i, s in enumerate(objs, 1):
    area = int((lab[s] == i).sum())
    if area >= 60:
        comps.append({"id": i, "y0": s[0].start, "y1": s[0].stop,
                      "x0": s[1].start, "x1": s[1].stop, "area": area,
                      "cy": (s[0].start + s[0].stop) / 2, "cx": (s[1].start + s[1].stop) / 2})
print("componentes:", len(comps))

def row(cy0, cy1, x_max=10000):
    return sorted([c for c in comps if cy0 <= c["cy"] < cy1 and c["cx"] < x_max],
                  key=lambda c: c["x0"])

def merge_overlapping(cs):
    """Junta componentes cujos intervalos x se sobrepoem (efeito
    roxo solto do mesmo quadro, ex.: crescente do ataque de frente)."""
    frames = []
    for c in cs:
        # So junta efeito solto pequeno; dois personagens cujos
        # efeitos se cruzam em x continuam quadros separados.
        if (frames and c["x0"] < max(o["x1"] for o in frames[-1])
                and min(c["area"], sum(o["area"] for o in frames[-1])) < 700):
            frames[-1].append(c)
        else:
            frames.append([c])
    return frames

groups = {}
groups["frente"] = merge_overlapping(row(0, 89))
groups["costas"] = merge_overlapping(row(89, 174))
groups["esquerda"] = merge_overlapping(row(174, 258))
groups["direita"] = merge_overlapping(row(258, 338))
groups["ataque_frente"] = merge_overlapping(row(338, 414))
groups["ataque_costas"] = merge_overlapping(row(414, 489))
groups["ataque_esquerda"] = merge_overlapping(row(489, 559))
groups["ataque_direita"] = merge_overlapping(row(559, 633))
# Levando dano: 10 personagens + estrela roxa (x<870); as chamas
# grandes da direita sao efeitos soltos (grupo chamas).
groups["dano"] = merge_overlapping(row(633, 705, x_max=870))
# Morte: 9 personagens (x<800); depois vem a chama pequena.
groups["morte"] = merge_overlapping(row(705, 900, x_max=800))
# Chamas/efeitos soltos do canto inferior direito, um por coluna:
# chama pequena, chama grande, chama fina, chama alta, crescente.
# Componentes pequenos dentro da coluna entram no mesmo quadro.
bottom = [c for c in comps if c["cy"] >= 700 and c["cx"] >= 800]
columns = [(800, 870), (870, 960), (960, 1045), (1045, 1115), (1115, 1200)]
groups["chamas"] = []
for x0, x1 in columns:
    cs = [c for c in bottom if x0 <= c["cx"] < x1]
    if cs:
        groups["chamas"].append(sorted(cs, key=lambda c: c["x0"]))

for name, frames in groups.items():
    print(name, len(frames), [f"{min(c['x0'] for c in f)}-{max(c['x1'] for c in f)}" for f in frames])

# Extrai cada quadro: so os pixels dos componentes dele (quadros
# vizinhos que invadem a caixa nao entram), fundo transparente.
rgba = np.dstack([im.astype(np.uint8), np.where(mask, 255, 0).astype(np.uint8)])
frame_imgs = []  # (grupo, imagem PIL)
for name, frames in groups.items():
    for f in frames:
        x0 = min(c["x0"] for c in f); x1 = max(c["x1"] for c in f)
        y0 = min(c["y0"] for c in f); y1 = max(c["y1"] for c in f)
        crop = rgba[y0:y1, x0:x1].copy()
        ids = [c["id"] for c in f]
        keep = np.isin(lab[y0:y1, x0:x1], ids)
        crop[~keep, 3] = 0
        frame_imgs.append((name, Image.fromarray(crop, "RGBA")))

# Empacota em prateleiras num atlas de 1024 de largura.
W, PAD = 1024, 2
x = y = shelf_h = 0
placed = []
for name, img in frame_imgs:
    if x + img.width > W:
        x = 0; y += shelf_h + PAD; shelf_h = 0
    placed.append({"grupo": name, "x": x, "y": y, "w": img.width, "h": img.height})
    x += img.width + PAD
    shelf_h = max(shelf_h, img.height)
H = y + shelf_h
atlas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
for (_, img), p in zip(frame_imgs, placed):
    atlas.alpha_composite(img, (p["x"], p["y"]))
# Quantiza p/ 256 cores (pixel art): atlas leve como os outros
# trajes, sem mudar desenho nem transparencia.
atlas_q = atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
atlas_q.save(ATLAS, optimize=True)
atlas_q.save(OUT / "atlas-manto-sombrio.png", optimize=True)
manifest = {"atlas": [W, H], "frames": placed}
(OUT / "atlas-manto-sombrio.json").write_text(json.dumps(manifest, indent=1))
print("atlas", W, H, "quadros", len(placed), "->", ATLAS)

# Folha de contato para conferir sobre verde e escuro.
for bgname, color in {"verde": (70, 170, 60, 255), "escuro": (25, 20, 40, 255)}.items():
    base = Image.new("RGBA", (W, H), color)
    base.alpha_composite(atlas)
    base.convert("RGB").save(OUT / f"contato-{bgname}.png")
# Trecho do TS com os quadros e grupos.
lines = []
for i in range(0, len(placed), 6):
    chunk = placed[i:i + 6]
    lines.append("  " + " ".join(f"[{p['x']}, {p['y']}, {p['w']}, {p['h']}]," for p in chunk))
(OUT / "frames.ts.txt").write_text("\n".join(lines) + "\n")
idx = 0
glines = []
for name, frames in groups.items():
    glines.append(f"  {name}: {list(range(idx, idx + len(frames)))},")
    idx += len(frames)
(OUT / "grupos.ts.txt").write_text("\n".join(glines) + "\n")
print("\n".join(glines))
