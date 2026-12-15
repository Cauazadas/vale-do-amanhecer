"""Recorta o portal de mudança de região da imagem enviada por Cauã
(fundo preto): arco de pedra com runas, vórtice azul em espiral,
chamas azuis, cristais em pedestais e escada de pedra. Sem redesenhar.

Fundo: só o preto ligado à borda some (rampa suave), então o azul
escuro de dentro do vórtice continua opaco. O recorte final é metade
do tamanho da folha (ainda bem maior que o desenho no mapa) e em
paleta de 256 cores, para o jogo carregar leve sem mudar o desenho.
"""
from PIL import Image
import numpy as np, os
from scipy import ndimage

SRC = 'workspace/user/media_library/image/b9/b92b561fba36f5880f07e6239dc6d1654a520104830dfd17bb112be638f170d2.jpg'
OUT = 'workspace/portal-regiao'

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
mx = a.max(axis=2)

dark = mx <= 35
dlab, _ = ndimage.label(dark)
border = set(np.unique(np.concatenate(
    [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
bg = np.isin(dlab, list(border))
alpha = np.where(bg, np.clip((mx - 6) / 26, 0, 1), 1.0) * 255

sprite = Image.fromarray(np.dstack([a, alpha]).astype(np.uint8), 'RGBA')
bb = sprite.getchannel('A').getbbox()
sprite = sprite.crop(bb)
print('recorte', sprite.size, 'bbox folha', bb)

os.makedirs(OUT, exist_ok=True)
sprite.save(f'{OUT}/portal-regiao.png', optimize=True)
half = sprite.resize((sprite.width // 2, sprite.height // 2),
                     Image.LANCZOS)
half.quantize(colors=256, method=Image.FASTOCTREE).save(
    f'{OUT}/portal-regiao-256.png', optimize=True)
print('final', half.size,
      os.path.getsize(f'{OUT}/portal-regiao.png'),
      os.path.getsize(f'{OUT}/portal-regiao-256.png'))

canvas = Image.new('RGBA', sprite.size, (94, 122, 26, 255))
canvas.alpha_composite(sprite)
canvas.convert('RGB').save(f'{OUT}/preview-verde.jpg', quality=92)
