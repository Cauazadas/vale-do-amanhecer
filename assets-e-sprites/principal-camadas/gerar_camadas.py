#!/usr/bin/env python3
"""Separa o Personagem Principal aprovado em camadas corpo/escudo/
espada, sem redesenhar o boneco: escudo roxo e espadinha azul sao
recortados por cor dos atlas atuais (atlas-principal-escudo*.png) e
o corpo e o mesmo recorte sem os dois. Onde o escudo cobria o tronco
(de lado ele cobre quase tudo), o tronco que aparece quando o escudo
vai para tras e montado com a textura da armadura do proprio quadro
de frente aprovado, recortada na silhueta do tronco de perfil — nao
e desenho novo, e o mesmo ouro/capa/magenta dele. Assim o jogo monta
a profundidade por direcao com as maos fixas (escudo sempre na mesma
mao, espada sempre na outra, nunca trocam):
- esquerda: espada na frente, escudo atras (so a borda interna
  aparece atras da capa);
- direita: escudo na frente, espada atras;
- frente: os dois na frente do corpo;
- costas: os dois atras da capa, aparecendo so pelas bordas."""
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE = "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/"
SOURCES = {
    "masculino": ("atlas-principal-escudo.png", "principal-camadas"),
    "feminino": ("atlas-principal-feminina-escudo.png", "principal-feminina-camadas"),
}
CELL_W, CELL_H, COLS = 240, 176, 10
# quadros montados por camadas: andar (0-15), parado (16-19), ataque
# (20-35, o corte azul vai na camada da espada) e dano (36-47).
# Morte/vitoria/sentado continuam o recorte inteiro aprovado.
LAYER_FRAMES = list(range(20)) + list(range(20, 36)) + list(range(36, 48))


def frame_dir(i):
    if i in (16,) or 0 <= i <= 3 or 20 <= i <= 23 or 36 <= i <= 38: return "down"
    if i in (17,) or 4 <= i <= 7 or 24 <= i <= 27 or 39 <= i <= 41: return "up"
    if i in (18,) or 8 <= i <= 11 or 28 <= i <= 31 or 42 <= i <= 44: return "left"
    return "right"


def components(mask):
    h, w = mask.shape
    seen = np.zeros_like(mask)
    comps = []
    for sy in range(h):
        for sx in range(w):
            if mask[sy, sx] and not seen[sy, sx]:
                comp = []
                dq = deque([(sy, sx)]); seen[sy, sx] = True
                while dq:
                    y, x = dq.popleft(); comp.append((y, x))
                    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        ny, nx = y+dy, x+dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; dq.append((ny, nx))
                comps.append(comp)
    return comps


def fill_holes(mask):
    h, w = mask.shape
    outside = np.zeros_like(mask)
    dq = deque()
    for x in range(w):
        for y in (0, h-1):
            if not mask[y, x] and not outside[y, x]:
                outside[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w-1):
            if not mask[y, x] and not outside[y, x]:
                outside[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y+dy, x+dx
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True; dq.append((ny, nx))
    return mask | ~outside


def grow(mask, allowed, steps=2):
    """Cresce a mascara pelo contorno escuro vizinho (a borda preta
    da peca vai junto com ela, nao fica no corpo)."""
    m = mask.copy()
    for _ in range(steps):
        dil = np.asarray(Image.fromarray((m*255).astype(np.uint8))
                         .filter(ImageFilter.MaxFilter(3))) > 0
        m = m | (dil & allowed)
    return m


def torso_patch(front_cell, direction):
    """Tronco de perfil com a textura da armadura do quadro de
    frente aprovado (ouro no peito, capa azul atras, magenta no
    quadril), recortado numa silhueta de tronco mais estreita que
    o escudo — e o que aparece quando o escudo vai para tras."""
    # textura: peito/quadriil do quadro de frente (sem escudo/espada
    # nas bordas: x 104..140 e o centro da armadura)
    tex = front_cell.crop((104, 74, 140, 142))
    if direction == "right":
        tex = tex.transpose(Image.FLIP_LEFT_RIGHT)
    box = (96, 76, 146, 144) if direction == "left" else (94, 76, 144, 144)
    tex = tex.resize((box[2]-box[0], box[3]-box[1]), Image.LANCZOS)
    mask = Image.new("L", (CELL_W, CELL_H), 0)
    d = ImageDraw.Draw(mask)
    if direction == "left":
        poly = [(104,78),(128,76),(142,88),(144,112),(138,138),(124,144),(106,140),(98,122),(98,96)]
    else:
        poly = [(136,78),(112,76),(98,88),(96,112),(102,138),(116,144),(134,140),(142,122),(142,96)]
    d.polygon(poly, fill=255)
    patch = Image.new("RGBA", (CELL_W, CELL_H), (0,0,0,0))
    patch.paste(tex, (box[0], box[1]))
    # capa azul na metade de tras do tronco de perfil
    cape = Image.new("RGBA", (CELL_W, CELL_H), (0,0,0,0))
    cd = ImageDraw.Draw(cape)
    if direction == "left":
        cd.polygon([(132,80),(142,88),(144,112),(138,138),(130,144),(128,110)], fill=(34,64,110,255))
    else:
        cd.polygon([(108,80),(98,88),(96,112),(102,138),(110,144),(112,110)], fill=(34,64,110,255))
    patch.alpha_composite(cape)
    arr = np.asarray(patch).copy()
    arr[:,:,3] = np.asarray(mask)
    # contorno escuro na borda do tronco
    edge = np.asarray(mask.filter(ImageFilter.MaxFilter(5))) > 0
    inner = np.asarray(mask.filter(ImageFilter.MinFilter(5))) > 0
    arr[edge & ~inner] = (24, 16, 20, 255)
    return Image.fromarray(arr, "RGBA")


def arm_patch(direction, grip):
    """Braco da espada (manga dourada + maozinha) do ombro ate o
    cabo, nas cores do proprio sprite, para a espada da frente nao
    ficar flutuando quando o escudo sai da frente do tronco."""
    img = Image.new("RGBA", (CELL_W, CELL_H), (0,0,0,0))
    d = ImageDraw.Draw(img)
    shoulder = (118, 92) if direction == "left" else (122, 92)
    if direction == "down":
        shoulder, grip = (104, 90), (94, 110)   # braco do escudo
    if direction == "up":
        shoulder, grip = (100, 90), (86, 114)   # manga atras da capa
    d.line([shoulder, grip], fill=(24,16,20,255), width=17)
    d.line([shoulder, grip], fill=(198,130,25,255), width=12)
    d.line([shoulder, grip], fill=(232,170,60,255), width=5)
    gx, gy = grip
    d.ellipse([gx-8, gy-8, gx+8, gy+8], fill=(24,16,20,255))
    d.ellipse([gx-6, gy-6, gx+6, gy+6], fill=(240,196,168,255))
    return img


def split_cell(cell, front_cell, direction):
    arr = np.asarray(cell).astype(int)
    r, g, b, a = arr[:,:,0], arr[:,:,1], arr[:,:,2], arr[:,:,3]
    opaque = a > 10
    dark = arr[:,:,:3].max(2) < 82
    # espadinha azul primeiro: azul bem alto e bem acima do
    # vermelho; a capa azul e mais escura (azul <= ~174) e fica
    sword_seed = opaque & (b > 168) & (b > r+64) & (g > 72) & (r < 130)
    sword = np.zeros_like(opaque)
    comps = [c for c in components(sword_seed)
             if len(c) >= 6 and np.mean([b[y, x] for y, x in c]) > 188]
    if comps:
        main = max(comps, key=len)
        mys = [p[0] for p in main]; mxs = [p[1] for p in main]
        for comp in comps:
            ys = [p[0] for p in comp]; xs = [p[1] for p in comp]
            # pedacinho solto longe da lamina (ponta da guarda sobre
            # o escudo) nao vai: flutuaria quando o escudo sai
            near = (min(xs) <= max(mxs)+6 and max(xs) >= min(mxs)-6
                    and min(ys) <= max(mys)+6 and max(ys) >= min(mys)-6)
            if comp is main or (len(comp) >= 18 and near):
                for y, x in comp:
                    sword[y, x] = True
    # cresce pelo contorno escuro e pela bordinha clara/azul da
    # lamina, para nao ficar o fantasma da espada no corpo
    sword = grow(sword, opaque & (dark | (b > r+18) | (arr[:,:,:3].max(2) > 205)), steps=2) & opaque
    # escudo roxo: vermelho e azul acima do verde, verde baixo e
    # vermelho nao muito acima do verde (a bota magenta, mais
    # vermelha, fica no corpo; o emblema magenta do escudo entra
    # pelo preenchimento interno). Cabelo (azul < verde), capa
    # (azul >> vermelho) e pele/ouro (verde alto) ficam fora.
    shield_seed = (opaque & ~sword & (r > g+14) & (b > g+14)
                   & (g < 82) & (r-g < 58) & (r < 180) & (np.abs(r-b) < 52))
    shield = np.zeros_like(opaque)
    best = None
    for comp in components(shield_seed):
        ys = [p[0] for p in comp]
        if len(comp) < 120 or sum(ys)/len(ys) > 126:
            continue
        if best is None or len(comp) > len(best):
            best = comp
    if best:
        for y, x in best:
            shield[y, x] = True
    shield = fill_holes(grow(shield, opaque & dark & ~sword)) & opaque & ~sword
    # a bota magenta encosta embaixo do escudo de perfil e entrava
    # junto na mascara: corta na altura da ponta do escudo
    clip_y = 138 if direction in ("left", "right") else 143
    shield[clip_y:, :] = False
    # corpo: o recorte sem escudo/espada. O buraco nao vira um
    # borrao da silhueta do escudo: de lado entra o tronco de
    # perfil (textura da armadura de frente) e o braco da espada;
    # de frente/costas entra so o braco/manga atras da peca, para
    # o balanco das camadas nao abrir buraco transparente.
    body_arr = arr.copy()
    hole = (shield | sword) & opaque
    body_arr[hole] = 0
    body = Image.fromarray(body_arr.astype(np.uint8), "RGBA")
    if direction in ("left", "right"):
        ys, xs = np.where(sword)
        grip = (int(xs.max()), int(ys[xs.argmax()])) if direction == "left" \
            else (int(xs.min()), int(ys[xs.argmin()]))
        under = torso_patch(front_cell, direction)
        under.alpha_composite(arm_patch(direction, grip))
        # tronco/braco so onde o escudo/espada cobriam (ou logo ao
        # lado, dentro da silhueta original): nao alarga o boneco
        sil = np.asarray(Image.fromarray((opaque*255).astype(np.uint8))
                         .filter(ImageFilter.MaxFilter(7))) > 0
        u = np.asarray(under).copy()
        keep = sil & (np.asarray(body)[:,:,3] <= 10)
        u[:,:,3] = np.where(keep, u[:,:,3], 0)
        under = Image.fromarray(u.astype(np.uint8), "RGBA")
        merged = Image.new("RGBA", (CELL_W, CELL_H), (0,0,0,0))
        merged.alpha_composite(under)
        merged.alpha_composite(body)
        body = merged
    else:
        under = arm_patch(direction, (0, 0))
        u = np.asarray(under).copy()
        keep = opaque & (np.asarray(body)[:,:,3] <= 10)
        u[:,:,3] = np.where(keep, u[:,:,3], 0)
        merged = Image.new("RGBA", (CELL_W, CELL_H), (0,0,0,0))
        merged.alpha_composite(Image.fromarray(u.astype(np.uint8), "RGBA"))
        merged.alpha_composite(body)
        body = merged
    def layer(mask):
        out = np.zeros_like(arr)
        out[mask] = arr[mask]
        out[:,:,3] = np.where(mask, 255, 0)
        return Image.fromarray(out.astype(np.uint8), "RGBA")
    return body, layer(shield), layer(sword), int(shield.sum()), int(sword.sum())


def build(src_name, out_prefix):
    atlas = Image.open(BASE + src_name).convert("RGBA")
    front = atlas.crop((6*CELL_W, 1*CELL_H, 7*CELL_W, 2*CELL_H))  # quadro 16
    layers = [Image.new("RGBA", atlas.size, (0,0,0,0)) for _ in range(3)]
    for i in LAYER_FRAMES:
        x, y = (i % COLS)*CELL_W, (i // COLS)*CELL_H
        cell = atlas.crop((x, y, x+CELL_W, y+CELL_H))
        body, shield, sword, ns, nw = split_cell(cell, front, frame_dir(i))
        print(out_prefix, i, frame_dir(i), "escudo", ns, "espada", nw)
        for img, lay in zip(layers, (body, shield, sword)):
            img.alpha_composite(lay, (x, y))
    for img, suffix in zip(layers, ("corpo", "escudo", "espada")):
        path = BASE + f"{out_prefix}-{suffix}.png"
        img.save(path, optimize=True)
        print(path, img.size)
    return layers


if __name__ == "__main__":
    for src, prefix in SOURCES.values():
        build(src, prefix)
