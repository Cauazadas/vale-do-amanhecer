"""Atlas das paredes do Calabouco a partir das 6 fotos 83x83
que Caua mandou, sem redesenhar. Analisando as molduras claras:
1 = ponta esquerda do painel horizontal, 2 = meio horizontal,
3 = ponta direita horizontal, 4 = ponta de cima do painel
vertical, 5 = meio vertical, 6 = ponta de baixo vertical.
A sala monta cada parede como um painel inteiro no tamanho
nativo (83): norte/sul com 1-2-...-3 entre as laterais e
oeste/leste com 4-5-...-6 de ponta a ponta, molduras
alinhadas nos cantos, sem esticar nem embaçar."""
from PIL import Image

BASE = "/home/hatch/workspace/user/files/"
FILES = [
    "FD3B9661-FAA4-4532-9D63-92A133AB1BB5-photo-F512007E-5051-46F9-A344-8B77D3E5EBEA.jpg",  # 1 ponta esquerda horiz.
    "18EB4514-93D7-44AC-BEB6-394DCFD3007D-photo-2438B1BB-80B3-4D6C-AA13-4BDF2E7B9B0F.jpg",  # 2 meio horiz.
    "AC137D43-B4E5-43F5-9B6E-D78B7FD66EA5-photo-0D4196D1-1C76-4BBF-982A-3E229F6FA003.jpg",  # 3 ponta direita horiz.
    "52113980-554F-4C4E-A597-F7ADAC30D2CA-photo-5730979B-DBAA-45EB-B2AA-39161C063B57.jpg",  # 4 ponta de cima vert.
    "1D1116AE-6C63-495F-B73D-0E64AD41AC5D-photo-7F5F5DBA-FE64-4249-83E9-6DCA8625D224.jpg",  # 5 meio vert.
    "687940D6-09E7-42BA-A690-45C0D6485D0F-photo-EF79A7ED-8F2A-4727-BD34-B23C02D2131F.jpg",  # 6 ponta de baixo vert.
]
OUT = "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/paredes-calabouco.png"

tiles = [Image.open(BASE + f).convert("RGB") for f in FILES]
assert all(t.size == (83, 83) for t in tiles), [t.size for t in tiles]
atlas = Image.new("RGB", (83 * 6, 83))
for i, t in enumerate(tiles):
    atlas.paste(t, (i * 83, 0))
atlas.save(OUT)
print("atlas", atlas.size, OUT)
