"""Recorta os NPCs da folha enviada por Cauã (fundo preto, etiquetas de
texto) para um atlas transparente, sem redesenhar nada.

Folha: 4 fileiras (Lina, Tom, Mika, Ancião Teobaldo), cada uma com
retrato emoldurado à esquerda (com plaquinha de nome embaixo, que
sai), 4 quadros parado (frente, direita, costas, esquerda) e 12
quadros andando (frente x3, direita x3, costas x3, esquerda x3).
As etiquetas marrons de texto ("Parado (4 direções)" etc.) saem.

Fundo: só o preto ligado à borda da folha some (rampa suave), então
contornos escuros de dentro do desenho continuam opacos.
"""
from PIL import Image
import numpy as np, json, os
from scipy import ndimage

SRC = 'workspace/user/media_library/image/5c/5c94ee9f650fb9b09d8e36e62baa2dfa5688e04aeb5c1e92053c72e78456f461.jpg'
OUT = 'workspace/npcs-sprites'
ROWS = ['lina', 'tom', 'mika', 'anciao']
# fim do retrato emoldurado (começo da plaquinha com o nome), por fileira
PORTRAIT_BOTTOM = {'lina': 229, 'tom': 472, 'mika': 702, 'anciao': 923}
IDLE_DIRS = ['down', 'right', 'up', 'left']
WALK_DIRS = ['down', 'right', 'up', 'left']

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
mx = a.max(axis=2)

dark = mx <= 35
dlab, _ = ndimage.label(dark)
border = set(np.unique(np.concatenate(
    [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
bg = np.isin(dlab, list(border))
alpha = np.where(bg, np.clip((mx - 6) / 26, 0, 1), 1.0) * 255

mask = mx > 16
lab, _ = ndimage.label(mask)
sizes = np.bincount(lab.ravel())
sizes[0] = 0

def row_of(cy):
    return 'lina' if cy < 290 else 'tom' if cy < 530 else \
        'mika' if cy < 760 else 'anciao'

portraits = {}
frames_by_row = {r: [] for r in ROWS}
for i in range(1, len(sizes)):
    if sizes[i] <= 200:
        continue
    ys, xs = np.where(lab == i)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    w, h = x1 - x0 + 1, y1 - y0 + 1
    row = row_of(ys.mean())
    if x1 < 195:
        portraits[row] = i
    elif h <= 45 and w > 150:
        pass  # etiqueta de texto
    else:
        frames_by_row[row].append((x0, i))

assert set(portraits) == set(ROWS), portraits.keys()
for r in ROWS:
    frames_by_row[r].sort()
    assert len(frames_by_row[r]) == 16, (r, len(frames_by_row[r]))

def cutout(i, bottom=None):
    comp = lab == i
    gate = ndimage.binary_dilation(
        ndimage.binary_fill_holes(comp), iterations=3)
    # nunca inclui pedaço de outro componente
    gate &= ~((lab != 0) & (lab != i))
    if bottom is not None:
        gate[bottom:, :] = False
    rgba = np.dstack([a, np.where(gate, alpha, 0)]).astype(np.uint8)
    sprite = Image.fromarray(rgba, 'RGBA')
    bb = sprite.getchannel('A').getbbox()
    return sprite.crop(bb)

sprites = {}
order = []
for r in ROWS:
    name = f'{r}_retrato'
    sprites[name] = cutout(portraits[r], bottom=PORTRAIT_BOTTOM[r])
    order.append(name)
    ids = [i for _, i in frames_by_row[r]]
    for d, i in zip(IDLE_DIRS, ids[:4]):
        name = f'{r}_parado_{d}'
        sprites[name] = cutout(i)
        order.append(name)
    walk = ids[4:]
    for gi, d in enumerate(WALK_DIRS):
        for j in range(3):
            name = f'{r}_andando_{d}_{j}'
            sprites[name] = cutout(walk[gi * 3 + j])
            order.append(name)

# atlas em prateleiras, largura 1024
W = 1024
x = y = rowh = 0
manifest = {'frames': {}}
for name in order:
    w, h = sprites[name].size
    if x + w > W:
        x = 0
        y += rowh + 2
        rowh = 0
    manifest['frames'][name] = {'x': x, 'y': y, 'w': w, 'h': h}
    x += w + 2
    rowh = max(rowh, h)
atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
for name in order:
    m = manifest['frames'][name]
    atlas.paste(sprites[name], (m['x'], m['y']))

os.makedirs(OUT, exist_ok=True)
atlas.save(f'{OUT}/atlas-npcs.png', optimize=True)
atlas.quantize(colors=256, method=Image.FASTOCTREE).save(
    f'{OUT}/atlas-npcs-256.png', optimize=True)
json.dump(manifest, open(f'{OUT}/atlas-npcs.json', 'w'),
          ensure_ascii=False, indent=1)
for name in order:
    print(name, sprites[name].size)
print('atlas', atlas.size,
      os.path.getsize(f'{OUT}/atlas-npcs.png'),
      os.path.getsize(f'{OUT}/atlas-npcs-256.png'))

# prévia sobre verde (grama da praça)
canvas = Image.new('RGBA', atlas.size, (94, 122, 26, 255))
canvas.alpha_composite(atlas)
canvas.convert('RGB').save(f'{OUT}/preview-verde.jpg', quality=92)
