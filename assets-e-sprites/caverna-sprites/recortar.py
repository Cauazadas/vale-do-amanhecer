from PIL import Image
import numpy as np, json, os
src='workspace/user/files/A8FBD99C-F560-43C6-9584-F6A3338CE794-photo-FBFE93B3-DBCF-4936-9DBA-74B15182CE48.jpg'
im=Image.open(src).convert('RGB'); a=np.array(im).astype(np.float32)
mx=a.max(axis=2)
alpha=np.clip((mx-8)/22,0,1)*255
rgba=np.dstack([a,alpha]).astype(np.uint8)
sheet=Image.fromarray(rgba,'RGBA')
boxes={
'estante':(0,0,92,92),'estatua_demonio':(92,0,138,92),'estatua_caveira':(138,0,184,92),
'pilar':(184,0,230,118),'pilar_rachado':(230,0,276,118),'obelisco':(322,8,368,140),
'trono':(368,0,460,92),'orgao':(506,0,644,92),'cadeira_vermelha':(368,92,414,184),
'mesa_redonda':(414,92,460,140),'banco':(460,92,552,140),'banquinho':(598,92,644,140),
'gargula_pedestal':(0,92,46,184),'estatua_pedestal':(46,92,92,184),'porta_gotica':(92,92,184,184),
'grade_janela':(184,138,230,184),'grade_janela2':(230,138,276,184),
'estandarte':(276,138,322,230),'estandarte2':(322,138,368,230),
'mesa_livros':(460,138,552,184),'cerca_ferro':(552,138,736,184),
'barril':(460,184,506,230),'caixa':(506,184,552,230),
'dragao':(552,184,644,276),'dragao2':(644,184,736,276),
'candelabro':(92,184,138,276),'cavaleiro':(138,230,184,322),'cavaleiro2':(184,230,230,322),
'busto_gargula':(230,230,276,322),'cortina':(276,184,322,276),'cortina2':(322,184,368,276),'cortina3':(368,184,414,276),
'caixas_madeira':(414,230,506,322),'grade_cela':(552,276,736,368),
'caixao_lateral':(0,276,92,322),'caixao':(0,322,46,414),'caixao2':(46,322,92,414),
'espelho':(92,322,138,414),'circulo_ritual':(138,322,276,460),'cortina_rasgada':(276,322,460,414),
'caixao_deitado':(0,414,92,460),'sarcofago':(0,460,92,506),'lapide_grande':(92,414,138,506),
'monte_terra':(138,460,184,506),'buraco':(184,460,230,506),'vitral_quadrado':(230,460,276,506),
'lareira':(506,414,644,506),'armas':(644,414,690,460),'barril_pequeno':(690,368,736,414),
'arvore_seca':(0,598,92,736),'arvore_seca2':(92,598,184,736),'espinhos':(184,598,230,736),'vinha':(230,552,276,690),
'vitral':(276,506,322,598),'vitral2':(322,506,368,598),'vitral3':(276,598,322,690),
'pote':(414,506,460,552),'cadeiras_vermelhas':(460,506,552,552),
'esqueleto':(644,506,690,552),'caveira_ossos':(644,552,690,598),'pergaminho':(506,552,552,598),
'livro_aberto':(368,598,414,644),'mancha':(460,598,506,644),'poco':(368,644,414,690),
'balanca':(414,644,460,690),'tesouro':(276,690,322,736),'caldeirao':(322,690,368,736),
'cruz':(598,598,644,690),'lapide':(644,690,690,736),'cruz_pedra':(598,690,644,736),'escudo':(690,552,736,598),
'placa':(690,506,736,552),'caveira':(690,552,736,598),
}
# pack shelves width 1024
W=1024; x=y=0; rowh=0; manifest={}
sprites={}
for name,box in boxes.items():
    sp=sheet.crop(box)
    # trim transparent borders
    bbox=sp.getchannel('A').getbbox()
    if bbox: sp=sp.crop(bbox)
    sprites[name]=sp
    w,h=sp.size
    if x+w>W: x=0; y+=rowh+2; rowh=0
    manifest[name]={'x':x,'y':y,'w':w,'h':h}
    x+=w+2; rowh=max(rowh,h)
H=y+rowh
atlas=Image.new('RGBA',(W,H),(0,0,0,0))
for name,sp in sprites.items():
    m=manifest[name]; atlas.paste(sp,(m['x'],m['y']))
os.makedirs('workspace/caverna-sprites',exist_ok=True)
atlas.save('workspace/caverna-sprites/atlas-caverna.png',optimize=True)
json.dump(manifest,open('workspace/caverna-sprites/atlas-caverna.json','w'),ensure_ascii=False,indent=1)
print('sprites',len(manifest),'atlas',atlas.size,'bytes',os.path.getsize('workspace/caverna-sprites/atlas-caverna.png'))
