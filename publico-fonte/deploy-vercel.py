#!/usr/bin/env python3
"""Publica ~/workspace/vale-deploy na Vercel (produção), arquivo a
arquivo, porque o payload inteiro estoura o limite da ferramenta.
Para na hora se a Vercel limitar (429)."""
import base64, hashlib, json, subprocess, sys
from pathlib import Path

ROOT = Path.home() / "workspace" / "vale-deploy"
SLUG = "muse-e-caua"

def call(name, args):
    r = subprocess.run(
        ["/opt/hatch/bin/vercel", "call-tool", "--name", name,
         "--arguments-json", json.dumps(args)],
        capture_output=True, text=True)
    out = (r.stdout or "") + (r.stderr or "")
    if "429" in out or "api-deployments-flood" in out:
        print("RATE LIMIT 429:", out[:500]); sys.exit(42)
    try:
        return json.loads(json.loads(r.stdout)["content"][0]["text"])
    except Exception:
        print(f"{name} resposta inesperada:", out[:800])
        return None

entries = []
for p in sorted((ROOT / "public").rglob("*")):
    if p.is_file():
        entries.append((p, str(p.relative_to(ROOT / "public"))))
for p in sorted((ROOT / "api").glob("*.js")):
    entries.append((p, f"api/{p.name}"))
entries.append((ROOT / "package.json", "package.json"))
entries.append((ROOT / "vercel.json", "vercel.json"))

files = []
for path, rel in entries:
    data = path.read_bytes()
    sha = hashlib.sha1(data).hexdigest()
    res = call("upload_file", {
        "slug": SLUG, "xVercelDigest": sha, "contentLength": len(data),
        "requestBody": base64.b64encode(data).decode(),
    })
    print("upload", rel, len(data), "ok" if res is not None else "FALHOU")
    files.append({"file": rel, "sha": sha, "size": len(data)})

res = call("create_deployment", {
    "slug": SLUG,
    "requestBody": {
        "name": "reino-de-prisma",
        "project": "reino-de-prisma",
        "target": "production",
        "files": files,
    },
})
print(json.dumps(res, indent=1)[:3000] if res else "sem resposta")
