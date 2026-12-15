from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy import ndimage
import json, os

SRC = '/home/hatch/workspace/user/media_library/image/e3/e33b30e6d51b73b7583939dccd960e8f9196e93920874b05c04205a0322f8ff5.jpg'
OUT = '/home/hatch/workspace/mamaco-cenario'
ASSETS = '/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets'

# nome, caixa na imagem enviada (x0,y0,x1,y1)
CROPS = [
    ('caverna',       (0,    0,  405,  196)),
    ('arvore-a',      (448,  0,  618,  182)),
    ('arvore-b',      (8,  362,  178,  538)),
    ('arbusto-a',     (1092,742, 1188, 818)),
    ('arbusto-b',     (758,1042, 858, 1132)),
    ('capim-grande-a',(868,  34,  982,  108)),
    ('capim-grande-b',(8,   598,  134,  678)),
    ('capim-grande-c',(688, 808,  786,  878)),
    ('capim-a',       (378, 204,  458,  268)),
    ('capim-b',       (752, 252,  834,  314)),
    ('capim-c',       (422, 382,  502,  442)),
    ('flores-mistas', (668,  34,  802,  128)),
    ('flores-brancas-a',(108,518,  202,  592)),
    ('flores-brancas-b',(1022,722,1114,  788)),
    ('flores-rosas-a',(1102,558, 1198,  628)),
    ('flores-rosas-b',(452,1038,  548, 1108)),
    ('flores-amarelas',(1082,928,1182,  998)),
    ('rochas-a',      (998,  42, 1188,  148)),
    ('rochas-b',      (952, 602, 1088,  702)),
    ('rochas-c',      (8,  1138,  180, 1290)),
    ('rochas-d',      (1062,1172,1199,1298)),
    ('pedra-a',       (988, 362, 1082,  432)),
    ('pedra-b',       (372,1004,  452, 1096)),
    ('pedra-c',       (858,1092,  932, 1158)),
    ('terra-caverna', (72,  172,  414,  424)),
    ('terra-a',       (612, 362,  762,  512)),
    ('terra-b',       (358, 672,  492,  802)),
    ('terra-c',       (672, 788,  858,  928)),
    ('terra-d',       (542,1168,  708, 1288)),
    ('terra-e',       (410, 296,  474,  348)),
]

im = Image.open(SRC).convert('RGB')
arr = np.asarray(im).astype(np.int16)

def cutout(box, mode='normal'):
    x0,y0,x1,y1 = box
    crop = arr[y0:y1, x0:x1]
    r,g,b = crop[:,:,0], crop[:,:,1], crop[:,:,2]
    # Grama viva do fundo (e a sombra esverdeada sob árvores/rochas):
    # verde bem dominante. Só some o que está ligado à borda do recorte,
    # então copas cercadas pelo contorno escuro ficam inteiras.
    candidate = (g > 92) & (g > r + 34) & (g > b + 52) & (r > 26)
    if mode == 'terra':
        # só a terra marrom do caminho/mancha: mato, tocha e arbusto
        # que encostam no recorte ficam de fora
        dirt = (r > 80) & (r > g + 10) & (g > b + 6) & (b < 175)
        dirt = ndimage.binary_closing(dirt, iterations=2)
        dirt = ndimage.binary_fill_holes(dirt)
        labels, n = ndimage.label(dirt)
        keep = np.zeros_like(dirt)
        for i in range(1, n+1):
            comp = labels == i
            if comp.sum() >= 220:
                keep |= comp
        fg = ndimage.binary_dilation(keep, iterations=1)
        alpha = np.where(fg, 255, 0).astype(np.uint8)
        alpha_img = Image.fromarray(alpha, 'L').filter(ImageFilter.GaussianBlur(0.8))
    elif mode == 'vegetacao':
        # arbustos/flores/capim: o miolo verde-claro vazava pelo
        # contorno. Fecha o contorno (closing), preenche o miolo e
        # descarta pontinhos/fragmentos encostados na borda do recorte.
        it = 4 if box[2]-box[0] <= 100 and box[3]-box[1] <= 92 else 2
        core = ndimage.binary_closing(~candidate, iterations=it)
        filled = ndimage.binary_fill_holes(core)
        labels, n = ndimage.label(filled)
        keep = np.zeros_like(filled)
        for i in range(1, n+1):
            comp = labels == i
            touches = comp[0].any() or comp[-1].any() or comp[:,0].any() or comp[:,-1].any()
            if comp.sum() >= 180 and not touches:
                keep |= comp
        if not keep.any() and n:
            sizes = [(labels == i).sum() for i in range(1, n+1)]
            keep = labels == (1 + int(np.argmax(sizes)))
        alpha = np.where(keep, 255, 0).astype(np.uint8)
        alpha_img = Image.fromarray(alpha, 'L').filter(ImageFilter.GaussianBlur(0.55))
    else:
        labels, _ = ndimage.label(candidate, structure=np.array([[0,1,0],[1,1,1],[0,1,0]]))
        border = np.unique(np.concatenate([labels[0,:], labels[-1,:], labels[:,0], labels[:,-1]]))
        border = border[border != 0]
        bg = np.isin(labels, border)
        alpha = np.where(bg, 0, 255).astype(np.uint8)
        # tira 1px da franja clara do JPG e suaviza só a borda do alfa
        alpha_img = Image.fromarray(alpha, 'L').filter(ImageFilter.MinFilter(3))
        alpha_img = alpha_img.filter(ImageFilter.GaussianBlur(0.65))
    out = Image.fromarray(crop.astype(np.uint8), 'RGB').convert('RGBA')
    out.putalpha(alpha_img)
    # apara transparência das bordas, mantendo 2px de respiro
    bbox = out.getchannel('A').getbbox()
    if bbox:
        pad = 2
        bbox = (max(0,bbox[0]-pad), max(0,bbox[1]-pad),
                min(out.width,bbox[2]+pad), min(out.height,bbox[3]+pad))
        out = out.crop(bbox)
    return out

frames = []
for name, box in CROPS:
    mode = 'terra' if name.startswith('terra') else 'vegetacao' if name.startswith(('arbusto','capim','flores')) else 'normal'
    img = cutout(box, mode)
    img.save(os.path.join(OUT, name + '.png'))
    frames.append((name, img))
    print(name, img.size)

# atlas em prateleiras, largura máxima 1024
MAXW = 1024
PAD = 3
x = y = 0
row_h = 0
placed = []
for name, img in frames:
    if x + img.width > MAXW:
        x = 0; y += row_h + PAD; row_h = 0
    placed.append((name, img, x, y))
    x += img.width + PAD
    row_h = max(row_h, img.height)
atlas = Image.new('RGBA', (MAXW, y + row_h), (0,0,0,0))
manifest = {}
for name, img, px, py in placed:
    atlas.alpha_composite(img, (px, py))
    manifest[name] = [px, py, img.width, img.height]
atlas.save(os.path.join(ASSETS, 'atlas-cenario-mamaco.png'))
with open(os.path.join(OUT, 'atlas-cenario-mamaco.json'), 'w') as f:
    json.dump({'size': atlas.size, 'frames': manifest}, f, indent=1)
print('atlas', atlas.size)
print(json.dumps(manifest))

# chão: trecho limpo da grama viva da própria imagem, fechado sem
# costura por mistura suave nas bordas (offset + crossfade)
grass = im.crop((208, 432, 464, 688)).convert('RGB')  # 256x256
# limpa os fiapos de objeto nas bordas do trecho (terra encostando e
# fragmentos escuros cortados pela borda) por difusão da grama vizinha,
# mantendo os matinhos inteiros do próprio chão
_ga = np.asarray(grass).astype(np.int16)
_dark = np.max(_ga, axis=2) < 95
_lab, _n = ndimage.label(_dark)
_edge = np.zeros_like(_dark)
for _i in range(1, _n+1):
    _comp = _lab == _i
    if _comp[0].any() or _comp[-1].any() or _comp[:,0].any() or _comp[:,-1].any():
        _edge |= _comp
_bad = ndimage.binary_dilation((_ga[:,:,0] > _ga[:,:,1] - 18) | _edge, iterations=3)
_src = np.array(grass).astype(np.float32)
for _ in range(90):
    _avg = (_src[1:-1,:-2] + _src[1:-1,2:] + _src[:-2,1:-1] + _src[2:,1:-1]) / 4
    _inner = _bad[1:-1,1:-1]
    _src[1:-1,1:-1][_inner] = _avg[_inner]
grass = Image.fromarray(np.clip(_src,0,255).astype(np.uint8), 'RGB')
g = np.asarray(grass).astype(np.float32)
h, w, _ = g.shape
rolled = np.roll(np.roll(g, h//2, axis=0), w//2, axis=1)
yy, xx = np.mgrid[0:h, 0:w]
fade = 42.0
dx = np.minimum(xx, w-1-xx) / fade
dy = np.minimum(yy, h-1-yy) / fade
mask = np.clip(np.minimum(dx, dy), 0, 1)
mask = mask*mask*(3-2*mask)
# no centro vale a original (contínua); nas bordas vale a rolada,
# cujas bordas opostas combinam — sem costura no meio nem na emenda
blended = g * mask[:,:,None] + rolled * (1-mask[:,:,None])
# força as bordas opostas idênticas para repetir sem linha
blended[:, -1] = blended[:, 0]
blended[-1, :] = blended[0, :]
tile = Image.fromarray(np.clip(blended,0,255).astype(np.uint8), 'RGB')
tile.save(os.path.join(ASSETS, 'grama-mamaco-tile.png'))
tile.save(os.path.join(OUT, 'grama-mamaco-tile.png'))
print('tile', tile.size)

# folha de conferência sobre grama e sobre magenta
for bgname, bg in [('grama', (105,205,45,255)), ('magenta', (255,0,255,255))]:
    sheet = Image.new('RGBA', atlas.size, bg)
    sheet.alpha_composite(atlas)
    d = ImageDraw.Draw(sheet)
    for name, img, px, py in placed:
        d.rectangle([px,py,px+img.width-1,py+img.height-1], outline=(255,255,255,255))
        d.text((px+3,py+3), name, fill=(255,255,255,255), stroke_width=2, stroke_fill=(0,0,0,255))
    sheet.convert('RGB').save(os.path.join(OUT, f'conferencia-{bgname}.jpg'), quality=90)
# tile repetido 3x3
rep = Image.new('RGB', (768,768))
for i in range(3):
    for j in range(3):
        rep.paste(tile, (i*256,j*256))
rep.save(os.path.join(OUT, 'conferencia-tile.jpg'), quality=92)
