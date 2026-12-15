"""Recorta Lobo Cristalino e Morcego da Caverna das folhas de Cauã.

Os recortes preparados antes (workspace/lobo-cristalino/atlas.png e
workspace/morcego-caverna/atlas.png) cortavam os quadros no meio e
traziam etiquetas/molduras junto, então os quadros são recortados de
novo direto das folhas originais, sem redesenhar nada:

- Lobo: corpos por componentes ligados em cada fileira (etiquetas à
  esquerda e caixa de informações fora); arcos de corte do ataque e
  marquinhas vermelhas do dano entram no quadro do corpo mais perto.
- Morcego: cada quadro sai da sua célula do painel, com margem para
  dentro das molduras; componentes finos encostados na borda da
  célula (linhas da moldura) são apagados, e crescentes do ataque /
  marquinhas do dano ficam.

Fundo: só o preto ligado à borda da folha vira transparente (rampa
suave), então contornos escuros de dentro do desenho ficam opacos.

Ordem dos quadros nos dois atlas (igual ao Golem de Pedra):
andar frente/trás/esquerda/direita (0-15), ataque, dano, morte.
Lobo: ataque 16-20, dano 21-22, morte 23-27 (28 quadros).
Morcego: ataque 16-19, dano 20-21, morte 22-25 (26 quadros).
"""
from PIL import Image
import numpy as np, json, os
from scipy import ndimage

HOME = os.path.expanduser('~')


def alpha_sheet(im):
    a = np.asarray(im).astype(np.float32)
    mx = a.max(axis=2)
    dark = mx <= 35
    dlab, _ = ndimage.label(dark)
    border = set(np.unique(np.concatenate(
        [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
    bg = np.isin(dlab, list(border))
    alpha = np.where(bg, np.clip((mx - 6) / 26, 0, 1), 1.0) * 255
    return Image.fromarray(np.dstack([a, alpha]).astype(np.uint8), 'RGBA'), mx


def components(mx, thresh=35):
    mask = ndimage.binary_dilation(mx > thresh, iterations=1)
    lab, _ = ndimage.label(mask)
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        area = int((lab[sl] == i).sum())
        y, x = sl
        if area >= 40 and x.stop - x.start >= 6 and y.stop - y.start >= 6:
            comps.append([x.start, y.start, x.stop, y.stop, area])
    return comps


def gap(b1, b2):
    dx = max(b2[0] - b1[2], b1[0] - b2[2], 0)
    dy = max(b2[1] - b1[3], b1[1] - b2[3], 0)
    return dx * dx + dy * dy


def trim(sp):
    # ignora o brilho quase transparente ao redor do desenho
    mask = Image.fromarray((np.asarray(sp.getchannel('A')) > 24).astype(np.uint8) * 255)
    bb = mask.getbbox()
    return sp.crop(bb) if bb else sp


def crop_alpha(crop, cmx):
    """Alpha do recorte: só o preto ligado à borda do recorte some
    (rampa suave). O preto de dentro dos painéis da folha do morcego
    não liga com a borda da folha, mas liga com a borda da célula;
    o preto de dentro do desenho (olhos, boca) continua opaco."""
    dark = cmx <= 35
    dlab, _ = ndimage.label(dark)
    border = set(np.unique(np.concatenate(
        [dlab[0, :], dlab[-1, :], dlab[:, 0], dlab[:, -1]]))) - {0}
    bg = np.isin(dlab, list(border))
    alpha = np.where(bg, np.clip((cmx - 6) / 26, 0, 1), 1.0) * 255
    crop.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return crop


# ---------------- Lobo Cristalino ----------------
def cut_lobo():
    src = f'{HOME}/workspace/user/files/4D2177BC-7289-41D9-B190-9D8B215D3ABE-photo-E28C7A2C-E6BD-43DE-B832-ED149312E9A2.jpg'
    im = Image.open(src).convert('RGB')
    sheet, mx = alpha_sheet(im)
    comps = [c for c in components(mx) if (c[0] + c[2]) / 2 > 160]
    # (nome, quantos, y_min, y_max) por fileira da folha
    rows = [
        ('andar_frente', 4, 0, 130),
        ('andar_tras', 4, 130, 242),
        ('andar_esquerda', 4, 242, 340),
        ('andar_direita', 4, 340, 430),
        ('ataque', 5, 430, 535),
        ('dano', 2, 535, 635),
        ('morte', 5, 635, 786),
    ]
    frames, order = {}, []
    for name, count, ymin, ymax in rows:
        row = [c for c in comps if ymin <= (c[1] + c[3]) / 2 < ymax
               and (ymax > 242 or (c[0] + c[2]) / 2 < 760)]  # fora a caixa de informações
        bodies = sorted(sorted(row, key=lambda c: -c[4])[:count],
                        key=lambda c: (c[0] + c[2]) / 2)
        assert len(bodies) == count, (name, len(bodies))
        boxes = [list(b[:4]) for b in bodies]
        for c in row:
            if c in bodies:
                continue
            j = min(range(count), key=lambda k: gap(c, bodies[k]))
            boxes[j][0] = min(boxes[j][0], c[0]); boxes[j][1] = min(boxes[j][1], c[1])
            boxes[j][2] = max(boxes[j][2], c[2]); boxes[j][3] = max(boxes[j][3], c[3])
        for j, b in enumerate(boxes):
            pad = 2
            box = (max(160, b[0] - pad), max(0, b[1] - pad),
                   min(im.width, b[2] + pad), min(im.height, b[3] + pad))
            fname = f'{name}_{j}'
            frames[fname] = trim(crop_alpha(sheet.crop(box), mx[box[1]:box[3], box[0]:box[2]]))
            order.append(fname)
    return frames, order


# ---------------- Morcego da Caverna ----------------
def cut_morcego():
    src = f'{HOME}/workspace/user/files/02600B35-B06C-4031-A10D-6A500F6D044B-photo-0E279186-0C26-40BA-A757-EE13038F9067.jpg'
    im = Image.open(src).convert('RGB')
    sheet, mx = alpha_sheet(im)
    voo_cols = [(405, 590), (590, 772), (772, 958), (958, 1162)]
    cells = []
    for name, (ymin, ymax) in [
        ('voo_frente', (45, 125)), ('voo_tras', (125, 202)),
        ('voo_esquerda', (202, 278)), ('voo_direita', (278, 362)),
    ]:
        for j, (xmin, xmax) in enumerate(voo_cols):
            cells.append((f'{name}_{j}', xmin, ymin, xmax, ymax))
    for j, (xmin, xmax) in enumerate([(268, 505), (505, 725), (725, 945), (945, 1162)]):
        cells.append((f'ataque_{j}', xmin, 400, xmax, 502))
    for j, (xmin, xmax) in enumerate([(268, 560), (560, 860)]):
        cells.append((f'dano_{j}', xmin, 525, xmax, 618))
    for j, (xmin, xmax) in enumerate([(268, 500), (500, 710), (710, 920), (920, 1162)]):
        cells.append((f'morte_{j}', xmin, 640, xmax, 755))

    frames, order = {}, []
    for fname, xmin, ymin, xmax, ymax in cells:
        # margem para dentro: as linhas da moldura ficam fora da célula
        inset = 5
        box = (xmin + inset, ymin + inset, xmax - inset, ymax - inset)
        cmx = mx[box[1]:box[3], box[0]:box[2]]
        crop = crop_alpha(sheet.crop(box), cmx)
        alpha = np.asarray(crop.getchannel('A')).copy()
        # apaga componentes finos encostados na borda (restos de moldura)
        mask = ndimage.binary_dilation(cmx > 35, iterations=1)
        lab, _ = ndimage.label(mask)
        h, w = mask.shape
        keep = []
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            y, x = sl
            cw, ch = x.stop - x.start, y.stop - y.start
            touches = x.start <= 1 or y.start <= 1 or x.stop >= w - 1 or y.stop >= h - 1
            if cw <= 5 or ch <= 5 or (touches and ch <= 20 and cw > 60):
                alpha[lab == i] = 0
            elif int((lab[sl] == i).sum()) >= 30:
                keep.append((x.start, y.start, x.stop, y.stop))
        crop.putalpha(Image.fromarray(alpha))
        if keep:
            # recorta na caixa dos componentes que ficaram (corpo,
            # crescentes, marquinhas), sem o halo das linhas apagadas
            kx0 = max(0, min(k[0] for k in keep) - 3)
            ky0 = max(0, min(k[1] for k in keep) - 3)
            kx1 = min(w, max(k[2] for k in keep) + 3)
            ky1 = min(h, max(k[3] for k in keep) + 3)
            crop = crop.crop((kx0, ky0, kx1, ky1))
        frames[fname] = trim(crop)
        order.append(fname)
    return frames, order


def save_atlas(frames, order, out_dir, asset_name):
    W = 1024
    x = y = rowh = 0
    manifest = {}
    for fname in order:
        w, h = frames[fname].size
        if x + w > W:
            x = 0; y += rowh + 2; rowh = 0
        manifest[fname] = {'x': x, 'y': y, 'w': w, 'h': h}
        x += w + 2; rowh = max(rowh, h)
    atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
    for fname in order:
        m = manifest[fname]
        atlas.paste(frames[fname], (m['x'], m['y']))
    os.makedirs(out_dir, exist_ok=True)
    # paleta de 256 cores: mesmo desenho, arquivo bem menor
    atlas.quantize(colors=256, method=Image.FASTOCTREE).save(
        f'{out_dir}/atlas.png', optimize=True)
    json.dump(manifest, open(f'{out_dir}/atlas.json', 'w'),
              ensure_ascii=False, indent=1)
    # prévia sobre o roxo escuro da masmorra
    bgim = Image.new('RGBA', atlas.size, (36, 26, 51, 255))
    bgim.alpha_composite(atlas)
    bgim.convert('RGB').save(f'{out_dir}/preview.jpg', quality=92)
    asset = f'{HOME}/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/{asset_name}'
    atlas.quantize(colors=256, method=Image.FASTOCTREE).save(asset, optimize=True)
    print(out_dir, atlas.size, os.path.getsize(asset))
    for fname in order:
        m = manifest[fname]
        print(f"  {fname}: [{m['x']},{m['y']},{m['w']},{m['h']}]")
    return manifest


if __name__ == '__main__':
    frames, order = cut_lobo()
    save_atlas(frames, order, f'{HOME}/workspace/lobo-cristalino',
               'atlas-lobo-cristalino.png')
    frames, order = cut_morcego()
    save_atlas(frames, order, f'{HOME}/workspace/morcego-caverna',
               'atlas-morcego-caverna.png')
