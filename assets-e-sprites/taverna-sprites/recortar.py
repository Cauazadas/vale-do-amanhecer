from PIL import Image
import numpy as np,json,os
p='workspace/user/files/EE78EE01-DB41-405A-B152-FF5AEF01BD5B-photo-5852DBC0-2F7B-48FA-A641-64B19A6FA382.jpg'
im=Image.open(p).convert('RGB');a=np.array(im).astype(np.float32);mn=a.min(axis=2)
alpha=np.clip((250-mn)/24,0,1);rgb=np.clip((a-(1-alpha[...,None])*255)/np.maximum(alpha[...,None],0.05),0,255)
sheet=Image.fromarray(np.dstack([rgb,alpha*255]).astype(np.uint8),'RGBA')
boxes={
'mesa_1':(0,0,62,70),'mesa_2':(64,0,124,70),'mesa_3':(128,0,190,70),'mesa_4':(194,0,256,70),'mesa_5':(260,0,322,70),'mesa_6':(326,0,388,70),'mesa_7':(392,0,454,70),
'mesa_larga_1':(0,78,88,122),'mesa_larga_2':(92,78,180,122),'mesa_larga_3':(184,78,272,122),'mesa_larga_4':(276,78,364,122),
'mesa_cadeiras_1':(0,132,88,182),'mesa_cadeiras_2':(92,132,180,182),'mesa_cadeiras_3':(184,132,272,182),'mesa_cadeiras_4':(276,132,364,182),
'prateleira_garrafas':(276,112,472,152),'barris_sacos':(300,158,392,232),
'balcao_L':(0,190,98,328),'escada_1':(103,190,175,307),'escada_2':(178,190,247,307),'escada_3':(249,231,318,322),'escada_4':(320,231,388,322),
'bar_bancada':(400,190,500,303)}
W=1024;x=y=rowh=0;manifest={'frames':{}};sprites={}
for name,box in boxes.items():
 sp=sheet.crop(box);bb=sp.getchannel('A').getbbox()
 if bb:sp=sp.crop(bb)
 sprites[name]=sp;w,h=sp.size
 if x+w>W:x=0;y+=rowh+2;rowh=0
 manifest['frames'][name]={'x':x,'y':y,'w':w,'h':h};x+=w+2;rowh=max(rowh,h)
atlas=Image.new('RGBA',(W,y+rowh),(0,0,0,0))
for name,sp in sprites.items():
 m=manifest['frames'][name];atlas.paste(sp,(m['x'],m['y']))
atlas.save('workspace/taverna-sprites/atlas-taverna.png',optimize=True)
json.dump(manifest,open('workspace/taverna-sprites/atlas-taverna.json','w'),ensure_ascii=False,indent=1)
bg=Image.new('RGBA',atlas.size,(120,90,60,255));bg.alpha_composite(atlas);bg.convert('RGB').save('workspace/taverna-sprites/atlas-preview.jpg',quality=92)
print(len(boxes),atlas.size,os.path.getsize('workspace/taverna-sprites/atlas-taverna.png'))
