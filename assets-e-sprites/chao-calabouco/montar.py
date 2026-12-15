"""Monta o quadrado do chão do Calabouço a partir das 8 fotos
83x83 que Cauã mandou, sem redesenhar. Analisando as molduras
claras de cada foto, elas são as peças de um quadrado 3x3:
cantos, bordas e centro (moldura dupla por fora e desenho em
H com quadradinhos nos cantos por dentro). Na ordem enviada:
1=borda de cima, 2=canto superior direito, 3=borda esquerda,
4=centro, 5=borda direita, 6=canto inferior esquerdo,
7=borda de baixo, 8=canto inferior direito. Falta só o canto
superior esquerdo: ele entra espelhado do canto superior
direito (foto 2), que é a peça que encaixa nas bordas vizinhas
sem costura. O quadrado montado tem 249x249 e repete como
chão do Calabouço."""
from PIL import Image

BASE = "/home/hatch/workspace/user/files/"
FILES = [
    "A604F808-2AEC-444B-B4D0-5B1328F52BC1-photo-D2BB0E99-F23D-4281-88EB-5C8A2C4944AC.jpg",  # 1 cima
    "8ADCB62C-F66D-4B38-A316-076031DBC175-photo-E7EC19D4-58BE-4BA1-BE2F-98DC5D4019B5.jpg",  # 2 canto sup. direito
    "D610F100-79EF-42E1-B6DE-3546589080A8-photo-0E58CCA5-CA5B-496F-B1AF-505638D78EB4.jpg",  # 3 esquerda
    "9857E4F1-DE9A-4550-92BF-0C0A632F69D5-photo-106D8345-9C59-47CA-B894-39F5F802A3CB.jpg",  # 4 centro
    "CCB3D836-E844-45C3-9419-78A26C1A5F71-photo-08AA380A-C7AE-42B8-AE4D-F827403F34FB.jpg",  # 5 direita
    "761EF4F7-E63E-4E87-BBDF-6E176285D2BF-photo-F26F2CB2-C83E-4C34-810C-4AAE03ACB39F.jpg",  # 6 canto inf. esquerdo
    "1665AB16-36DA-47ED-BCA6-A1656DA91EB0-photo-AE88BD1F-15AA-4D31-8634-25DE0A44D483.jpg",  # 7 baixo
    "9497B497-51C7-42DE-88B2-67B07B4A46F0-photo-FCBCF92B-319A-4481-AFD5-9C98F07CF640.jpg",  # 8 canto inf. direito
]
OUT = "/home/hatch/workspace/ts-spaces/jogo-2d-rpg/client/src/assets/chao-calabouco.png"

tiles = [Image.open(BASE + f).convert("RGB") for f in FILES]
assert all(t.size == (83, 83) for t in tiles), [t.size for t in tiles]

# canto superior esquerdo que faltava: foto 2 espelhada
canto_sup_esq = tiles[1].transpose(Image.FLIP_LEFT_RIGHT)
grid = [
    [canto_sup_esq, tiles[0], tiles[1]],
    [tiles[2], tiles[3], tiles[4]],
    [tiles[5], tiles[6], tiles[7]],
]
square = Image.new("RGB", (249, 249))
for r in range(3):
    for c in range(3):
        square.paste(grid[r][c], (c * 83, r * 83))
square.save(OUT)
print("quadrado", square.size, OUT)
