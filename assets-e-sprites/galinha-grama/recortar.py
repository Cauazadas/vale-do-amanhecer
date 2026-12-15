from PIL import Image
import numpy as np,json,os
from scipy import ndimage
p='workspace/user/files/0B7D6FB1-F0AF-4354-97BF-F43DF66B2227-Imagem GIF.gif'
im=Image.open(p);frames=[]
for i in range(im.n_frames):
 im.seek(i);frames.append(im.convert('RGBA'))
a=np.array(frames[0]);mask=a[:,:,3]>20
lab,n=ndimage.label(mask);cells=[]
for i,sl in enumerate(ndimage.find_objects(lab),1):
 area=int((lab[sl]==i).sum());y,x=sl
 if area>100:cells.append((x.start-4,y.start-4,x.stop+4,y.stop+4))
cells=sorted(cells,key=lambda o:(o[1]//60,o[0]))
W=max(c[2]-c[0] for c in cells);H=max(c[3]-c[1] for c in cells)
atlas=Image.new('RGBA',(W*8,H*len(cells)),(0,0,0,0));manifest={'frames':{},'groups':{},'cell_w':W,'cell_h':H,'duracao_ms':150}
for ci,cell in enumerate(cells):
 manifest['groups'][f'galinha_{ci}']=[]
 for fi,fr in enumerate(frames):
  sp=fr.crop(cell);atlas.paste(sp,(fi*W,ci*H))
  name=f'galinha_{ci}_{fi}';manifest['frames'][name]={'x':fi*W,'y':ci*H,'w':W,'h':H};manifest['groups'][f'galinha_{ci}'].append(name)
atlas.save('workspace/galinha-grama/atlas-galinha.png',optimize=True)
json.dump(manifest,open('workspace/galinha-grama/atlas-galinha.json','w'),indent=1)
bg=Image.new('RGBA',atlas.size,(110,180,80,255));bg.alpha_composite(atlas);bg.convert('RGB').save('workspace/galinha-grama/preview-galinha.jpg',quality=92)
print(len(cells),W,H,atlas.size,os.path.getsize('workspace/galinha-grama/atlas-galinha.png'))
