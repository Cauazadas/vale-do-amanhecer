#!/usr/bin/env python3
"""Gera ~/workspace/vale-deploy a partir de public/ + api/.

O deploy pela ferramenta da Vercel tem limite de payload por arquivo,
então: imagens são otimizadas (quantizadas) e as grandes são cortadas
em fatias verticais remontadas pelo loader; o JS é dividido em partes
de ~70 KB. Todos os nomes levam versão/hash para o cache imutável de
/assets/ nunca prender o celular numa versão antiga.
"""
import hashlib
import io
import json
import math
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SRC_PUBLIC = ROOT / "public"
OUT = ROOT.parent / "vale-deploy"
MAX_FILE = 75_000


def optimized_png(img: Image.Image) -> bytes:
    img = img.convert("RGBA")
    # quantiza preservando alfa; sprites pixel art aguentam bem
    q = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
    buf = io.BytesIO()
    q.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    if len(data) > MAX_FILE:
        q = img.quantize(colors=128, method=Image.Quantize.FASTOCTREE)
        buf = io.BytesIO()
        q.save(buf, format="PNG", optimize=True)
        data = buf.getvalue()
    return data


def optimized_jpg(img: Image.Image) -> bytes:
    img = img.convert("RGB")
    for max_w, quality in [(1100, 82), (1000, 78), (900, 74), (800, 70), (720, 68), (640, 64), (560, 60), (500, 56), (440, 52), (400, 48)]:
        work = img
        if work.width > max_w:
            work = work.resize((max_w, round(work.height * max_w / work.width)), Image.LANCZOS)
        buf = io.BytesIO()
        work.save(buf, format="JPEG", quality=quality, optimize=True, progressive=True)
        data = buf.getvalue()
        if len(data) <= MAX_FILE:
            return data
    return data


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "public" / "assets").mkdir(parents=True)
    (OUT / "api").mkdir(parents=True)

    for api_file in sorted((ROOT / "api").glob("*.js")):
        shutil.copy2(api_file, OUT / "api" / api_file.name)
    shutil.copy2(ROOT / "vercel.json", OUT / "vercel.json")
    (OUT / "package.json").write_text(json.dumps({
        "name": "reino-de-prisma", "private": True, "type": "module",
        "version": "1.0.0", "dependencies": {"@vercel/blob": "^2.9.0"},
    }, indent=2) + "\n")
    for name in ["favicon.png", "manifest.webmanifest", "apple-touch-icon.png",
                 "icon-192.png", "icon-512.png", "icon-maskable-512.png"]:
        shutil.copy2(SRC_PUBLIC / name, OUT / "public" / name)

    assets = sorted((SRC_PUBLIC / "assets").iterdir())
    js_path = next(p for p in assets if p.suffix == ".js")
    css_path = next(p for p in assets if p.suffix == ".css")
    # CSS grande (árvore do Guerreiro, 2026-12-17) estoura o
    # limite de argumento do upload arquivo a arquivo: corta em
    # partes em fronteira de regra (profundidade de chaves zero)
    # e o index linka as partes na ordem, mesmo efeito.
    css_names = [css_path.name]
    css_data = css_path.read_bytes()
    if len(css_data) > MAX_FILE:
        text = css_data.decode("utf-8")
        parts_count = math.ceil(len(css_data) / 62_000)
        bounds = []
        depth = 0
        in_str = None
        esc = False
        for i, ch in enumerate(text):
            if in_str:
                if esc:
                    esc = False
                elif ch == "\\":
                    esc = True
                elif ch == in_str:
                    in_str = None
                continue
            if ch in "\"'":
                in_str = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    bounds.append(i + 1)
        # corte guloso: cada parte fecha na última fronteira de
        # regra que ainda cabe no limite (o @layer utilities do
        # Tailwind é uma regra única de ~75 KB; juntar ele com o
        # começo do arquivo estourava o limite de upload)
        cuts = []
        start = 0
        for bound in bounds:
            if bound - start > 70_000 and cuts != [bound]:
                prev = max((b for b in bounds if start < b < bound),
                           default=None)
                if prev is not None:
                    cuts.append(prev)
                    start = prev
        cuts = sorted(set(cuts))
        pieces = []
        start = 0
        for cut in sorted(set(cuts)):
            pieces.append(text[start:cut])
            start = cut
        pieces.append(text[start:])
        css_names = []
        for i, piece in enumerate(pieces):
            name = f"{css_path.stem}-part{i}.css"
            (OUT / "public" / "assets" / name).write_text(piece, encoding="utf-8")
            css_names.append(name)
    else:
        shutil.copy2(css_path, OUT / "public" / "assets" / css_path.name)

    for jpg in [p for p in assets if p.suffix in (".jpg", ".jpeg")]:
        data = optimized_jpg(Image.open(jpg))
        (OUT / "public" / "assets" / jpg.name).write_bytes(data)

    splits: dict[str, int] = {}
    for png in [p for p in assets if p.suffix == ".png"]:
        img = Image.open(png)
        data = optimized_png(img)
        if len(data) <= MAX_FILE:
            (OUT / "public" / "assets" / png.name).write_bytes(data)
            continue
        # fatias verticais remontadas lado a lado pelo loader
        parts = math.ceil(len(data) / 62_000)
        while True:
            width = math.ceil(img.width / parts)
            slices = []
            ok = True
            for i in range(parts):
                piece = img.crop((i * width, 0, min(img.width, (i + 1) * width), img.height))
                piece_data = optimized_png(piece)
                if len(piece_data) > MAX_FILE:
                    ok = False
                slices.append(piece_data)
            if ok:
                break
            parts += 1
        base = png.stem
        splits[base] = parts
        for i, piece_data in enumerate(slices):
            (OUT / "public" / "assets" / f"{base}-part{i}.png").write_bytes(piece_data)

    js = js_path.read_text(encoding="utf-8")
    for base in splits:
        js = js.replace(
            f'"./assets/{base}.png"',
            f'(window.__valeAssets&&window.__valeAssets["{base}"]||"./assets/{base}-part0.png")',
        )
    version = hashlib.sha256(js.encode()).hexdigest()[:10]
    part_size = 70_000
    chunks = [js[i:i + part_size] for i in range(0, len(js), part_size)]
    for i, chunk in enumerate(chunks):
        (OUT / "public" / "assets" / f"game-part{i}-{version}.txt").write_text(chunk, encoding="utf-8")

    loader = f"""const splits={json.dumps(splits)};
window.__valeAssets={{}};
async function loadImg(src){{return new Promise((res,rej)=>{{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src}})}}
for(const [name,count] of Object.entries(splits)){{
 const imgs=[];for(let i=0;i<count;i++)imgs.push(await loadImg(`./assets/${{name}}-part${{i}}.png`));
 const c=document.createElement('canvas');c.width=imgs.reduce((a,i)=>a+i.naturalWidth,0);c.height=Math.max(...imgs.map(i=>i.naturalHeight));
 const x=c.getContext('2d');let dx=0;for(const img of imgs){{x.drawImage(img,dx,0);dx+=img.naturalWidth}}
 window.__valeAssets[name]=await new Promise(r=>c.toBlob(b=>r(URL.createObjectURL(b)),'image/png'));
}}
const texts=[];for(let i=0;i<{len(chunks)};i++){{texts.push(await (await fetch(`./assets/game-part${{i}}-{version}.txt`)).text())}}
const url=URL.createObjectURL(new Blob([texts.join('')],{{type:'text/javascript'}}));
await import(url);
"""
    (OUT / "public" / "assets" / f"loader-{version}.js").write_text(loader, encoding="utf-8")

    index = (SRC_PUBLIC / "index.html").read_text(encoding="utf-8")
    index = index.replace(f"./assets/{js_path.name}", f"./assets/loader-{version}.js")
    if css_names != [css_path.name]:
        links = "\n    ".join(
            f'<link rel="stylesheet" href="./assets/{name}" />' for name in css_names
        )
        index = index.replace(
            f'<link rel="stylesheet" href="./assets/{css_path.name}" />', links,
        )
    (OUT / "public" / "index.html").write_text(index, encoding="utf-8")

    files = sorted(p for p in OUT.rglob("*") if p.is_file())
    total = sum(p.stat().st_size for p in files)
    biggest = max(files, key=lambda p: p.stat().st_size)
    print(f"{len(files)} arquivos, {total / 1024:.0f} KB, versão {version}")
    print(f"maior: {biggest.relative_to(OUT)} {biggest.stat().st_size / 1024:.0f} KB")
    for p in files:
        print(f"  {p.relative_to(OUT)}  {p.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
