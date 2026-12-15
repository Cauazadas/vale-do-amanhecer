"""Recorta os monstros da folha enviada por Cauã (fundo preto, etiquetas
à esquerda) para um atlas transparente, sem redesenhar nada.

Folha: 9 fileiras x 10 quadros
  Goblin (Guerreiro), Esqueleto, Slime (Verde), Slime (Azul), Aranha,
  Morcego, Lobo, Javali, Golem.
Cada fileira: os 10 maiores componentes são os corpos; componentes
menores (corte da espada, gotas do slime, poeira do javali, pedrinhas
do golem) entram no quadro do corpo mais perto.
Fundo: só o preto ligado à borda do recorte vira transparente (rampa
suave), então olhos pretos e contornos escuros de dentro do desenho
continuam opacos.
"""
from PIL import Image
import numpy as np, json, os
from scipy import ndimage

SRC = 'workspace/user/media_library/image/0a/0a61663c1aded3e8a2f50ec6cb886dd327ac144b4704ffd5bfe7f10dfaabb7c2.jpg'
OUT = 'workspace/mamaco-monstros'
ROWS = ['goblin-guerreiro', 'esqueleto-mamaco', 'slime-verde', 'slime-azul',
        'aranha', 'morcego-mamaco', 'lobo-mamaco', 'javali', 'golem-mamaco']
ROW_CY = [70, 188, 304, 405, 505, 597, 706, 814, 935]

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
mx = a.max(axis=2)

# componentes do desenho (fora das etiquetas de texto, x < 145)
mask = mx > 35
mask[:, :145] = False
mask = ndimage.binary_dilation(mask, iterations=1)
lab, _ = ndimage.label(mask)
comps = []
for i, sl in enumerate(ndimage.find_objects(lab), 1):
    area = int((lab[sl] == i).sum())
    y, x = sl
    w, h = x.stop - x.start, y.stop - y.start
    if area >= 40 and w >= 6 and h >= 6:
        comps.append([x.start, y.start, x.stop, y.stop, area])

# alpha: preto ligado à borda da folha inteira (fundo) some com rampa;
# preto de dentro do desenho (olhos, boca) fica opaco
dark = mx <= 35
dlab, _ = ndimage.label(dark)
border = set(np.unique(np.concatenate(
    [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
bg = np.isin(dlab, list(border))
alpha = np.where(bg, np.clip((mx - 6) / 26, 0, 1), 1.0) * 255
sheet = Image.fromarray(np.dstack([a, alpha]).astype(np.uint8), 'RGBA')

def gap(b1, b2):
    dx = max(b2[0] - b1[2], b1[0] - b2[2], 0)
    dy = max(b2[1] - b1[3], b1[1] - b2[3], 0)
    return dx * dx + dy * dy

frames = {}   # nome -> imagem recortada
order = []
for r, name in enumerate(ROWS):
    row = [c for c in comps
           if min(range(9), key=lambda k: abs((c[1] + c[3]) / 2 - ROW_CY[k])) == r]
    bodies = sorted(sorted(row, key=lambda c: -c[4])[:10],
                    key=lambda c: (c[0] + c[2]) / 2)
    assert len(bodies) == 10, (name, len(bodies))
    boxes = [list(b[:4]) for b in bodies]
    for c in row:
        if c in bodies:
            continue
        j = min(range(10), key=lambda k: gap(c, bodies[k]))
        boxes[j][0] = min(boxes[j][0], c[0]); boxes[j][1] = min(boxes[j][1], c[1])
        boxes[j][2] = max(boxes[j][2], c[2]); boxes[j][3] = max(boxes[j][3], c[3])
    for j, b in enumerate(boxes):
        pad = 2
        box = (max(145, b[0] - pad), max(0, b[1] - pad),
               min(im.width, b[2] + pad), min(im.height, b[3] + pad))
        sp = sheet.crop(box)
        bb = sp.getchannel('A').getbbox()
        if bb:
            sp = sp.crop(bb)
        fname = f'{name}_{j}'
        frames[fname] = sp
        order.append(fname)
        print(fname, sp.size)

# atlas em prateleiras, largura 1024, na ordem das fileiras
W = 1024
x = y = rowh = 0
manifest = {'frames': {}, 'rows': ROWS}
for fname in order:
    w, h = frames[fname].size
    if x + w > W:
        x = 0; y += rowh + 2; rowh = 0
    manifest['frames'][fname] = {'x': x, 'y': y, 'w': w, 'h': h}
    x += w + 2; rowh = max(rowh, h)
atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
for fname in order:
    m = manifest['frames'][fname]
    atlas.paste(frames[fname], (m['x'], m['y']))
os.makedirs(OUT, exist_ok=True)
atlas.save(f'{OUT}/atlas-monstros-mamaco.png', optimize=True)
atlas.quantize(colors=256, method=Image.FASTOCTREE).save(
    f'{OUT}/atlas-monstros-mamaco-256.png', optimize=True)
json.dump(manifest, open(f'{OUT}/atlas-monstros-mamaco.json', 'w'),
          ensure_ascii=False, indent=1)
# prévia sobre verde-folha (chão do Mamaco) e sobre xadrez
for tag, base in [('verde', (94, 122, 26, 255)), ('xadrez', None)]:
    if base:
        bgim = Image.new('RGBA', atlas.size, base)
    else:
        bgim = Image.new('RGBA', atlas.size, (200, 200, 200, 255))
        px = bgim.load()
        for yy in range(atlas.height):
            for xx in range(atlas.width):
                if (xx // 16 + yy // 16) % 2:
                    px[xx, yy] = (140, 140, 140, 255)
    bgim.alpha_composite(atlas)
    bgim.convert('RGB').save(f'{OUT}/atlas-preview-{tag}.jpg', quality=92)
print('atlas', atlas.size,
      os.path.getsize(f'{OUT}/atlas-monstros-mamaco-256.png'))
