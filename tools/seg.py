import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
im=np.array(Image.open('/home/user/up2/body.png').convert('RGB')).astype(int)
r,g,b=im[...,0],im[...,1],im[...,2]
core=ndimage.binary_fill_holes(ndimage.binary_closing(r-g>30,iterations=2)); part=(r-g>8)&~core
big=ndimage.binary_dilation(core,iterations=2)
edge=big&~ndimage.binary_erosion(big,iterations=1)
im2=im.copy(); im2[big]=[236,236,236]; im2[part&~big]=[198,198,198]; im2[edge]=[200,200,200]
np.save('/home/user/clean.npy',im2)
v=im2.mean(-1); sat=np.abs(im2[...,0]-im2[...,2])
light=(v>=222)&(v<=249)&(sat<15)
lab,n=ndimage.label(light)
sizes=ndimage.sum(np.ones_like(lab),lab,range(1,n+1))
np.save('/home/user/lab.npy',lab)
S=3
out=Image.fromarray(im2.astype('uint8')).resize((610*S,642*S),Image.NEAREST)
d=ImageDraw.Draw(out)
for i,s in enumerate(sizes,1):
    if s<30: continue
    ys,xs=np.where(lab==i); d.text((xs.mean()*S-6,ys.mean()*S-6),str(i),fill=(255,0,0))
for name,box in [('f',(40,30,260,620)),('b',(360,30,580,620))]:
    x0,y0,x1,y1=box
    c=out.crop((x0*S,y0*S,x1*S,y1*S))
    h=c.size[1]//2
    c.crop((0,0,c.size[0],h)).save(f'/tmp/lab_{name}1.png'); c.crop((0,h,c.size[0],c.size[1])).save(f'/tmp/lab_{name}2.png')
print(n,(sizes>=30).sum())
