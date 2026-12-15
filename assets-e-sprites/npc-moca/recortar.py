from PIL import Image
import collections

src = Image.open("/home/hatch/workspace/user/files/CC2ADE1D-7B59-460E-B0C1-FCD86127AADC-photo-B5CD7FB1-FE20-4069-B67D-68380026A4A4.jpg").convert("RGB")
W,H = src.size
print("folha", W, H, "canto", src.getpixel((2,2)), src.getpixel((W//2,2)))
px = src.load()
# fundo: cor do canto; máscara de fundo por flood fill das bordas com tolerância
bg = src.getpixel((2,2))
def is_bg(c):
    return sum(abs(c[i]-bg[i]) for i in range(3)) < 90
visited = [[False]*W for _ in range(H)]
q = collections.deque()
for x in range(W):
    for y in (0,H-1):
        if is_bg(px[x,y]) and not visited[y][x]:
            visited[y][x]=True; q.append((x,y))
for y in range(H):
    for x in (0,W-1):
        if is_bg(px[x,y]) and not visited[y][x]:
            visited[y][x]=True; q.append((x,y))
while q:
    x,y = q.popleft()
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
        nx,ny = x+dx,y+dy
        if 0<=nx<W and 0<=ny<H and not visited[ny][nx] and is_bg(px[nx,ny]):
            visited[ny][nx]=True; q.append((nx,ny))
# componentes do que sobrou (sprites)
seen = [[False]*W for _ in range(H)]
comps=[]
for y in range(H):
    for x in range(W):
        if visited[y][x] or seen[y][x]: continue
        q=collections.deque([(x,y)]); seen[y][x]=True
        minx=maxx=x; miny=maxy=y; n=0
        while q:
            cx,cy=q.popleft(); n+=1
            minx=min(minx,cx); maxx=max(maxx,cx); miny=min(miny,cy); maxy=max(maxy,cy)
            for dx in (-1,0,1):
                for dy in (-1,0,1):
                    nx,ny=cx+dx,cy+dy
                    if 0<=nx<W and 0<=ny<H and not visited[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx]=True; q.append((nx,ny))
        if n>200: comps.append((minx,miny,maxx,maxy,n))
comps.sort(key=lambda c:(c[1],c[0]))
for c in comps: print("comp", c, "w", c[2]-c[0]+1, "h", c[3]-c[1]+1)

# atlas final: parado nas 4 direções + retrato (frente), fundo transparente
frames = {
    "down": (305,255,429,399),
    "up": (295,70,419,214),
    "left": (150,255,229,399),
    "right": (490,255,569,399),
    "retrato": (305,255,429,399),
}
order = ["retrato","down","up","left","right"]
pad=2
width = sum(frames[k][2]-frames[k][0]+1+pad for k in order)
height = max(frames[k][3]-frames[k][1]+1 for k in order)
atlas = Image.new("RGBA",(width,height),(0,0,0,0))
xoff=0
for k in order:
    x0,y0,x1,y1 = frames[k]
    w,h = x1-x0+1, y1-y0+1
    crop = Image.new("RGBA",(w,h),(0,0,0,0))
    cp = crop.load()
    for yy in range(h):
        for xx in range(w):
            sx,sy = x0+xx, y0+yy
            if visited[sy][sx]: continue
            c = px[sx,sy]
            d = sum(abs(c[i]-bg[i]) for i in range(3))
            a = 255 if d>=90 else max(0,int(255*d/90))
            cp[xx,yy] = (c[0],c[1],c[2],a)
    atlas.paste(crop,(xoff,0))
    print(k, [xoff,0,w,h])
    xoff += w+pad
atlas = atlas.quantize(colors=256, method=Image.FASTOCTREE).convert("RGBA")
atlas.save("/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-npc-moca.png")
print("atlas", atlas.size)
