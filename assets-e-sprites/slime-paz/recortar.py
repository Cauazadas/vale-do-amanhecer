"""Recorta a folha de slime verde que Cauã mandou (IDLE/WALK/RUN/
RUN+ATTACK/JUMP sobre fundo cinza) para o atlas dos slimes de
fora do cercado do Vilarejo da Paz, sem redesenhar: só as
fileiras IDLE, WALK, RUN+ATTACK e JUMP (8 quadros cada), fundo
cinza removido com descontaminação da borda. Cada quadro guarda
a base da fileira (baseline), para os quadros no ar do ataque e
do pulo continuarem acima do chão ao desenhar."""
from PIL import Image
import collections

SRC = "/home/hatch/workspace/user/files/E6F5732F-4DE7-4EAF-BDB9-E46DCD9B5D4A-photo-BACA52BC-22EF-4A34-B568-4173ADF065AF.jpg"
OUT = "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-slime-paz.png"

src = Image.open(SRC).convert("RGB")
W, H = src.size
px = src.load()
bg = src.getpixel((2, 2))
print("folha", W, H, "fundo", bg)


def is_bg(c):
    return sum(abs(c[i] - bg[i]) for i in range(3)) < 90


# fundo por flood fill das bordas
visited = [[False] * W for _ in range(H)]
q = collections.deque()
for x in range(W):
    for y in (0, H - 1):
        if is_bg(px[x, y]) and not visited[y][x]:
            visited[y][x] = True
            q.append((x, y))
for y in range(H):
    for x in (0, W - 1):
        if is_bg(px[x, y]) and not visited[y][x]:
            visited[y][x] = True
            q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and not visited[ny][nx] and is_bg(px[nx, ny]):
            visited[ny][nx] = True
            q.append((nx, ny))

# componentes dos sprites (à direita das etiquetas)
seen = [[False] * W for _ in range(H)]
comps = []
for y in range(H):
    for x in range(140, W):
        if visited[y][x] or seen[y][x]:
            continue
        q = collections.deque([(x, y)])
        seen[y][x] = True
        minx = maxx = x
        miny = maxy = y
        n = 0
        while q:
            cx, cy = q.popleft()
            n += 1
            minx = min(minx, cx)
            maxx = max(maxx, cx)
            miny = min(miny, cy)
            maxy = max(maxy, cy)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    nx, ny = cx + dx, cy + dy
                    if 140 <= nx < W and 0 <= ny < H and not visited[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        q.append((nx, ny))
        if n > 100:
            comps.append((minx, miny, maxx, maxy))

# fileiras da folha pela faixa de y: IDLE, WALK, RUN (fora),
# RUN+ATTACK, JUMP
ROWS = [("idle", 0, 180), ("walk", 180, 330), ("attack", 460, 600), ("jump", 600, H)]
rows = []
for name, y0, y1 in ROWS:
    frames = sorted([c for c in comps if y0 <= c[1] < y1], key=lambda c: c[0])
    assert len(frames) == 8, (name, len(frames), frames)
    baseline = max(c[3] for c in frames)
    rows.append((name, frames, baseline))
    print(name, "baseline", baseline, frames)

PAD = 2
# atlas: uma fileira por pose, quadros lado a lado com 2px de respiro
row_h = []
for name, frames, baseline in rows:
    row_h.append(max(baseline - (c[1] - PAD) + 1 for c in frames))
width = max(
    sum((c[2] - c[0] + 1 + 2 * PAD) + 2 for c in frames) - 2
    for _, frames, _ in rows
)
height = sum(h + 2 for h in row_h) - 2
atlas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
ap = atlas.load()
out_frames = []
yoff = 0
for (name, frames, baseline), rh in zip(rows, row_h):
    xoff = 0
    for (x0, y0, x1, y1) in frames:
        # recorte com respiro nas laterais/topo, base na baseline
        cx0, cy0, cx1, cy1 = x0 - PAD, y0 - PAD, x1 + PAD, baseline
        w, h = cx1 - cx0 + 1, cy1 - cy0 + 1
        for yy in range(h):
            for xx in range(w):
                c = px[cx0 + xx, cy0 + yy]
                # alfa pelo "verde" do pixel (fundo cinza tem r=g=b;
                # o miolo escuro do slime ainda é bem verde) e cor
                # descontaminada do cinza da borda
                green = c[1] - max(c[0], c[2])
                a = max(0.0, min(1.0, green / 25.0))
                if a <= 0:
                    continue
                rgb = tuple(
                    max(0, min(255, round((c[i] - (1 - a) * bg[i]) / a)))
                    for i in range(3)
                )
                ap[xoff + xx, yoff + yy] = (*rgb, round(a * 255))
        out_frames.append((xoff, yoff, w, h))
        xoff += w + 2
    yoff += rh + 2

atlas.save(OUT)
print("atlas", atlas.size, OUT)
for i in range(0, 32, 4):
    print("  " + ", ".join(str(list(f)) for f in out_frames[i:i + 4]) + ",")
