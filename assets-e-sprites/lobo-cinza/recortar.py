# Recorta o lobo cinza (colunas 9-11, fileiras 4-7) da primeira
# folha que Caua escolheu (workspace/sprites-lobo/lobo1.png,
# 384x256, grade 12x8 de celulas 32x32 sobre fundo verde
# #78c380): frente / esquerda / direita / costas, 3 quadros
# cada, sem redesenhar. Fundo verde exato vira transparente.
from PIL import Image

im = Image.open("workspace/sprites-lobo/lobo1.png").convert("RGBA")
bg = (120, 195, 128, 255)
crop = im.crop((9 * 32, 4 * 32, 12 * 32, 8 * 32))
px = crop.load()
for y in range(crop.height):
    for x in range(crop.width):
        if px[x, y] == bg:
            px[x, y] = (0, 0, 0, 0)
crop.save("workspace/lobo-cinza/atlas-lobo-cinza.png")
crop.save("workspace/ts-spaces/jogo-2d-rpg/client/src/assets/atlas-lobo-cinza.png")
print(crop.size)
