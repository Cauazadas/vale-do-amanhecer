from PIL import Image
import numpy as np,json,os
from scipy import ndimage
p='workspace/user/files/C5427AF5-7A0E-4658-B1A8-9C2A9C70C185-photo-AA75941C-AC97-4A7C-B42E-03C662E4C6D6.jpg'
im=Image.open(p).convert('RGB'); a=np.array(im).astype(np.float32)
mask=a.max(axis=2)>35; mask[:75,:]=False
mask=ndimage.binary_dilation(mask,iterations=1)
lab,n=ndimage.label(mask); objs=[]
for i,sl in enumerate(ndimage.find_objects(lab),1):
    area=int((lab[sl]==i).sum()); y,x=sl; w=x.stop-x.start; h=y.stop-y.start
    if area>=60 and w>=8 and h>=8: objs.append((x.start,y.start,x.stop,y.stop))
objs=sorted(objs,key=lambda o:(o[1]//35,o[0]))
alpha=np.clip((a.max(axis=2)-8)/22,0,1)*255
sheet=Image.fromarray(np.dstack([a,alpha]).astype(np.uint8),'RGBA')
groups={'transformacao':[1,2,3,0,4,5,6],'parado':[7,8,9],'andar':[11,12,13,15,17,19],'dash':[10,14,65],
'soco':list(range(21,32)),'chute':list(range(32,41)),'aura':[43,44,45],'tiro_energia':[51,52,53,54,55,56],
'raio':[59,60,57,61,58],'bola_energia':[64,66,62,63],'queda':[46,47,48,49,50]}
W=1024;x=y=rowh=0;manifest={'frames':{},'groups':groups}
sprites={}
for idx,box in enumerate(objs):
    sp=sheet.crop(box); bb=sp.getchannel('A').getbbox()
    if bb: sp=sp.crop(bb)
    name=f'frame_{idx:02d}';sprites[name]=sp;w,h=sp.size
    if x+w>W:x=0;y+=rowh+2;rowh=0
    manifest['frames'][name]={'x':x,'y':y,'w':w,'h':h,'index':idx}
    x+=w+2;rowh=max(rowh,h)
atlas=Image.new('RGBA',(W,y+rowh),(0,0,0,0))
for name,sp in sprites.items():
    m=manifest['frames'][name];atlas.paste(sp,(m['x'],m['y']))
atlas.save('workspace/personagem-sprites/atlas-personagem.png',optimize=True)
atlas.quantize(colors=256,method=Image.FASTOCTREE).save('workspace/personagem-sprites/atlas-personagem-256.png',optimize=True)
json.dump(manifest,open('workspace/personagem-sprites/atlas-personagem.json','w'),ensure_ascii=False,indent=1)
bg=Image.new('RGBA',atlas.size,(35,42,35,255));bg.alpha_composite(atlas);bg.convert('RGB').save('workspace/personagem-sprites/atlas-preview.jpg',quality=92)
print(len(objs),atlas.size,os.path.getsize('workspace/personagem-sprites/atlas-personagem-256.png'))
