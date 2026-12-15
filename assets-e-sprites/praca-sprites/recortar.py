from PIL import Image
import numpy as np,json,os
from scipy import ndimage
p='workspace/user/files/C2904A02-D426-4F09-BFA8-77D3A3BBA6A9-photo-EE62C8A5-98F7-455D-9EB0-06050D4885A5.jpg'
im=Image.open(p).convert('RGB');a=np.array(im).astype(np.float32)
mask=(255-a.min(axis=2)>28);mask=ndimage.binary_dilation(mask,iterations=1)
lab,n=ndimage.label(mask);objs=[]
for i,sl in enumerate(ndimage.find_objects(lab),1):
 area=int((lab[sl]==i).sum());y,x=sl;w=x.stop-x.start;h=y.stop-y.start
 if area>=80 and w>=10 and h>=8:objs.append((x.start,y.start,x.stop,y.stop))
objs=sorted(objs,key=lambda o:(o[1]//45,o[0]))[:58]  # exclui losangos isométricos
alpha=np.clip((255-a.min(axis=2)-10)/35,0,1)
rgb=np.clip((a-(1-alpha[...,None])*255)/np.maximum(alpha[...,None],0.05),0,255)
sheet=Image.fromarray(np.dstack([rgb,alpha*255]).astype(np.uint8),'RGBA')
groups={'arvores':list(range(0,12)),'arbustos':list(range(12,21)),'flores':list(range(21,30)),'pedras':[34,35,30,31,36,32,33],'troncos':[37,38,39,40,42,43,44,45],'detalhes':[49,50,51,52,53,54,55,56]}
W=1024;x=y=rowh=0;manifest={'frames':{},'groups':groups};sprites={}
for idx,box in enumerate(objs):
 sp=sheet.crop(box);bb=sp.getchannel('A').getbbox()
 if bb:sp=sp.crop(bb)
 name=f'natureza_{idx:02d}';sprites[name]=sp;w,h=sp.size
 if x+w>W:x=0;y+=rowh+2;rowh=0
 manifest['frames'][name]={'x':x,'y':y,'w':w,'h':h,'index':idx};x+=w+2;rowh=max(rowh,h)
atlas=Image.new('RGBA',(W,y+rowh),(0,0,0,0))
for name,sp in sprites.items():
 m=manifest['frames'][name];atlas.paste(sp,(m['x'],m['y']))
atlas.save('workspace/praca-sprites/atlas-praca.png',optimize=True)
atlas.quantize(colors=256,method=Image.FASTOCTREE).save('workspace/praca-sprites/atlas-praca-256.png',optimize=True)
json.dump(manifest,open('workspace/praca-sprites/atlas-praca.json','w'),ensure_ascii=False,indent=1)
bg=Image.new('RGBA',atlas.size,(92,150,74,255));bg.alpha_composite(atlas);bg.convert('RGB').save('workspace/praca-sprites/atlas-preview.jpg',quality=92)
print(len(objs),atlas.size,os.path.getsize('workspace/praca-sprites/atlas-praca-256.png'))
