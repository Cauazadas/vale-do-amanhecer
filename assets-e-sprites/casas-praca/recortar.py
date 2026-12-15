"""Recorta as 3 casas da folha enviada por Cauã (fundo preto) para PNGs
transparentes, sem redesenhar nada:

  casa-vermelha.png  - casa de cima, telhado vermelho, chaminé de pedra
                       com fumaça, bandeira vermelha, lanternas e flores
  casa-taverna.png   - casa de baixo à esquerda, telhado azul, placa de
                       caneca, toldo vermelho/branco e barris
  casa-forja.png     - casa de baixo à direita, forja com escudo de
                       martelos cruzados, fornalha, bigorna e espadas

Fundo: só o preto ligado à borda da folha some (rampa suave), então
contornos escuros e sombras de dentro do desenho continuam opacos.
Cada casa é um componente ligado do desenho; o recorte de uma casa
apaga qualquer pedaço das outras que caia no mesmo retângulo.
"""
from PIL import Image
import numpy as np, os
from scipy import ndimage

SRC = 'workspace/user/media_library/image/30/306d6a9395798c030591cf2b3872eacc9ef814bf307f29cf923aff92536a0f7b.jpg'
OUT = 'workspace/casas-praca'

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
mx = a.max(axis=2)

# alpha global: preto ligado à borda (fundo) some com rampa suave;
# preto de dentro do desenho fica opaco
dark = mx <= 35
dlab, _ = ndimage.label(dark)
border = set(np.unique(np.concatenate(
    [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
bg = np.isin(dlab, list(border))
alpha = np.where(bg, np.clip((mx - 6) / 26, 0, 1), 1.0) * 255

# as 3 casas são os 3 maiores componentes do desenho
mask = mx > 16
lab, _ = ndimage.label(mask)
sizes = np.bincount(lab.ravel())
sizes[0] = 0
idx = np.argsort(sizes)[::-1][:3]
assert len(idx) == 3 and sizes[idx[-1]] > 100000, sizes[idx]

houses = {}
for i in idx:
    ys, xs = np.where(lab == i)
    cx, cy = xs.mean(), ys.mean()
    name = 'casa-vermelha' if cy < 300 else (
        'casa-taverna' if cx < im.width / 2 else 'casa-forja')
    houses[name] = i
assert set(houses) == {'casa-vermelha', 'casa-taverna', 'casa-forja'}, houses

os.makedirs(OUT, exist_ok=True)
previews = []
for name, i in houses.items():
    comp = lab == i
    # silhueta cheia (buracos internos são sombra/contorno do desenho),
    # dilatada 3px para pegar a franja suave da borda
    gate = ndimage.binary_dilation(
        ndimage.binary_fill_holes(comp), iterations=3)
    # nunca inclui pedaço de outra casa
    for other_name, j in houses.items():
        if j != i:
            gate &= ~(lab == j)
    house_alpha = np.where(gate, alpha, 0)
    rgba = np.dstack([a, house_alpha]).astype(np.uint8)
    sprite = Image.fromarray(rgba, 'RGBA')
    bb = sprite.getchannel('A').getbbox()
    sprite = sprite.crop(bb)
    sprite.save(f'{OUT}/{name}.png', optimize=True)
    print(name, sprite.size, 'bbox folha', bb,
          os.path.getsize(f'{OUT}/{name}.png'))
    previews.append((name, sprite))

# prévia sobre verde (grama da praça) e sobre xadrez
W = max(s.width for _, s in previews)
H = sum(s.height for _, s in previews) + 20 * len(previews)
for tag, base in [('verde', (94, 122, 26, 255)), ('xadrez', None)]:
    if base:
        canvas = Image.new('RGBA', (W, H), base)
    else:
        canvas = Image.new('RGBA', (W, H), (200, 200, 200, 255))
        px = canvas.load()
        for yy in range(H):
            for xx in range(W):
                if (xx // 16 + yy // 16) % 2:
                    px[xx, yy] = (140, 140, 140, 255)
    y = 0
    for _, s in previews:
        canvas.alpha_composite(s, ((W - s.width) // 2, y))
        y += s.height + 20
    canvas.convert('RGB').save(f'{OUT}/preview-{tag}.jpg', quality=92)
print('previews ok')
