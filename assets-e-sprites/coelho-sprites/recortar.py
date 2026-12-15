from PIL import Image
import numpy as np,json,os
from scipy import ndimage
p='workspace/user/files/5A3A3C21-C61A-4CA9-830A-7294565E86C3-photo-89F8996A-4B38-4B15-B63A-8B188FCA3FFC.jpg'
im=Image.open(p).convert('RGB');a=np.array(im).astype(np.float32)
mx=a.max(axis=2);mn=a.min(axis=2);sat=mx-mn
cand=(mx>185)&(sat<32)
lab,n=ndimage.label(cand)
border=set(np.unique(np.concatenate([lab[0,:],lab[-1,:],lab[:,0],lab[:,-1]])))-{0}
bg=np.isin(lab,list(border))
alpha=np.where(bg,0,255).astype(np.float32)
# soften edge: pixels adjacent to bg with checker-like color partial
near=ndimage.binary_dilation(bg,iterations=1)&~bg
alpha[near & cand]=90
sheet=Image.fromarray(np.dstack([a,alpha]).astype(np.uint8),'RGBA')
mask=(sat>28)|(mx<185);mask=ndimage.binary_dilation(mask,iterations=2)
lab2,n2=ndimage.label(mask);objs=[]
for i,sl in enumerate(ndimage.find_objects(lab2),1):
 area=int((lab2[sl]==i).sum());y,x=sl;w=x.stop-x.start;h=y.stop-y.start
 if area>=150 and w>=15 and h>=15:objs.append((x.start,y.start,x.stop,y.stop))
objs=sorted(objs,key=lambda o:(o[1]//60,o[0]))
groups={'baixo':list(range(0,7)),'esquerda':list(range(7,14)),'cima':list(range(14,21)),'direita':list(range(21,28)),'mini':list(range(31,38)),'retratos':[28,29,38],'asas':[30]}
W=1024;x=y=rowh=0;manifest={'frames':{},'groups':groups};sprites={}
for idx,box in enumerate(objs):
 sp=sheet.crop(box);bb=sp.getchannel('A').getbbox()
 if bb:sp=sp.crop(bb)
 name=f'coelho_{idx:02d}';sprites[name]=sp;w,h=sp.size
 if x+w>W:x=0;y+=rowh+2;rowh=0
 manifest['frames'][name]={'x':x,'y':y,'w':w,'h':h,'index':idx};x+=w+2;rowh=max(rowh,h)
atlas=Image.new('RGBA',(W,y+rowh),(0,0,0,0))
for name,sp in sprites.items():
 m=manifest['frames'][name];atlas.paste(sp,(m['x'],m['y']))
atlas.save('workspace/coelho-sprites/atlas-coelho.png',optimize=True)
atlas.quantize(colors=256,method=Image.FASTOCTREE).save('workspace/coelho-sprites/atlas-coelho-256.png',optimize=True)
json.dump(manifest,open('workspace/coelho-sprites/atlas-coelho.json','w'),ensure_ascii=False,indent=1)
bgim=Image.new('RGBA',atlas.size,(70,90,70,255));bgim.alpha_composite(atlas);bgim.convert('RGB').save('workspace/coelho-sprites/atlas-preview.jpg',quality=92)
print(len(objs),atlas.size,os.path.getsize('workspace/coelho-sprites/atlas-coelho-256.png'))
