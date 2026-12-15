"""Recorta Aranha das Pedras e Lodo Cristalino das folhas de Cauã.

Os recortes preparados antes (workspace/aranha-pedras/atlas.png e
workspace/lodo-cristalino/atlas.png) cortavam os quadros no meio e
traziam etiquetas/molduras junto, então os quadros são recortados de
novo direto das folhas originais, sem redesenhar nada — mesmo
processo do Lobo Cristalino e do Morcego da Caverna
(workspace/secao2-mobs/recortar.py):

- corpos por componentes ligados em cada fileira (etiquetas,
  painéis e molduras fora); marquinhas de dano, arcos de corte do
  ataque, diamante do lodo e gotas da morte entram no quadro do
  corpo mais perto;
- a primeira aranha de "Baixo" encosta nas linhas do painel, então
  ela sai de uma célula própria com os restos de moldura apagados;
- a sombrinha desenhada embaixo do lodo fica fora (o jogo desenha
  a sombra no chão), assim como as gotinhas soltas do andar.

Fundo: só o preto ligado à borda do recorte vira transparente
(rampa suave), então contornos escuros de dentro do desenho ficam
opacos.

Ordem dos quadros nos dois atlas (igual aos outros mobs da
masmorra): andar frente/trás/esquerda/direita (0-15), ataque, dano,
morte. Aranha: ataque 16-19, dano 20-21, morte 22-25 (26 quadros).
Lodo: ataque 16-20, dano 21-24, morte 25-29 (30 quadros).
"""
from PIL import Image
import numpy as np, json, os, sys
from scipy import ndimage

HOME = os.path.expanduser('~')
sys.path.insert(0, f'{HOME}/workspace/secao2-mobs')
from recortar import alpha_sheet, components, gap, trim, crop_alpha, save_atlas


def cut_rows(src, rows, xmin_center, keep_small):
    """rows: (nome, quantos, y_min, y_max, x_min, x_max).
    keep_small(nome, comp) decide se um componente que não é corpo
    (marquinha, gota, diamante) entra no quadro mais perto."""
    im = Image.open(src).convert('RGB')
    sheet, mx = alpha_sheet(im)
    comps = [c for c in components(mx)
             if (c[0] + c[2]) / 2 > xmin_center and c[4] <= 10000
             and c[2] - c[0] <= 250 and c[3] - c[1] <= 130]
    frames, order = {}, []
    for name, count, ymin, ymax, xmin, xmax in rows:
        row = [c for c in comps
               if ymin <= (c[1] + c[3]) / 2 < ymax
               and xmin <= (c[0] + c[2]) / 2 < xmax]
        bodies = sorted(sorted(row, key=lambda c: -c[4])[:count],
                        key=lambda c: (c[0] + c[2]) / 2)
        assert len(bodies) == count, (name, len(bodies), bodies)
        boxes = [list(b[:4]) for b in bodies]
        for c in row:
            if c in bodies or not keep_small(name, c):
                continue
            j = min(range(count), key=lambda k: gap(c, bodies[k]))
            boxes[j][0] = min(boxes[j][0], c[0]); boxes[j][1] = min(boxes[j][1], c[1])
            boxes[j][2] = max(boxes[j][2], c[2]); boxes[j][3] = max(boxes[j][3], c[3])
        for j, b in enumerate(boxes):
            pad = 2
            box = (max(0, b[0] - pad), max(0, b[1] - pad),
                   min(im.width, b[2] + pad), min(im.height, b[3] + pad))
            fname = f'{name}_{j}'
            frames[fname] = trim(crop_alpha(sheet.crop(box), mx[box[1]:box[3], box[0]:box[2]]))
            order.append(fname)
    return frames, order


# ---------------- Aranha das Pedras ----------------
def cut_aranha():
    src = f'{HOME}/workspace/user/files/8FE25D6B-3300-4E37-B2B3-BFCE6D9E0A22-photo-C136D629-2ED8-4C94-9CAD-F20B0120F5C0.jpg'
    # andar_baixo só tem 3 corpos soltos: o primeiro encosta nas
    # linhas do painel e é recortado à parte, abaixo
    rows = [
        ('andar_baixo', 3, 0, 140, 540, 1179),
        ('andar_cima', 4, 140, 235, 340, 1179),
        ('andar_esquerda', 4, 235, 330, 340, 1179),
        ('andar_direita', 4, 330, 435, 340, 1179),
        ('ataque', 4, 435, 595, 240, 1179),
        ('dano', 2, 595, 786, 240, 550),
        ('morte', 4, 595, 786, 550, 1179),
    ]
    frames, order = cut_rows(src, rows, 240, lambda name, c: True)
    # renomeia andar_baixo_0..2 -> _1.._3 e recorta o _0 da célula
    for j in (2, 1, 0):
        frames[f'andar_baixo_{j + 1}'] = frames.pop(f'andar_baixo_{j}')
    order = ['andar_baixo_0', 'andar_baixo_1', 'andar_baixo_2', 'andar_baixo_3'] + \
            [n for n in order if not n.startswith('andar_baixo')]
    im = Image.open(src).convert('RGB')
    sheet, mx = alpha_sheet(im)
    box = (358, 44, 512, 134)
    cmx = mx[box[1]:box[3], box[0]:box[2]]
    crop = crop_alpha(sheet.crop(box), cmx)
    alpha = np.asarray(crop.getchannel('A')).copy()
    # apaga componentes finos encostados na borda (linhas do painel)
    mask = ndimage.binary_dilation(cmx > 35, iterations=1)
    lab, _ = ndimage.label(mask)
    h, w = mask.shape
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        y, x = sl
        cw, ch = x.stop - x.start, y.stop - y.start
        touches = x.start <= 1 or y.start <= 1 or x.stop >= w - 1 or y.stop >= h - 1
        if cw <= 5 or ch <= 5 or (touches and (ch <= 20 or cw <= 20)):
            alpha[lab == i] = 0
    crop.putalpha(Image.fromarray(alpha))
    frames['andar_baixo_0'] = trim(crop)
    return frames, order


# ---------------- Lodo Cristalino ----------------
def cut_lodo():
    src = f'{HOME}/workspace/user/files/FFDE269F-00B9-44D8-8161-EC7C432D9B04-photo-AA3FC544-34A9-46F9-B3DB-BDC7238ADBE0.jpg'
    rows = [
        ('andar_frente', 4, 0, 155, 240, 1179),
        ('andar_tras', 4, 155, 255, 240, 1179),
        ('andar_esquerda', 4, 255, 355, 240, 1179),
        ('andar_direita', 4, 355, 450, 240, 1179),
        ('ataque', 5, 450, 555, 240, 1179),
        ('dano', 4, 555, 655, 240, 1179),
        ('morte', 5, 655, 786, 240, 1179),
    ]

    def keep_small(name, c):
        w, h = c[2] - c[0], c[3] - c[1]
        if h <= 12 and w >= 40:
            return False  # sombrinha desenhada embaixo do lodo
        if name.startswith('andar'):
            return False  # gotinhas soltas do andar
        if name == 'ataque':
            return c[4] >= 250  # só o diamante que ele cospe
        return True  # marquinhas do dano e gotas da morte

    return cut_rows(src, rows, 240, keep_small)


if __name__ == '__main__':
    frames, order = cut_aranha()
    save_atlas(frames, order, f'{HOME}/workspace/aranha-pedras',
               'atlas-aranha-pedras.png')
    frames, order = cut_lodo()
    save_atlas(frames, order, f'{HOME}/workspace/lodo-cristalino',
               'atlas-lodo-cristalino.png')
