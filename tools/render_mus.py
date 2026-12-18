import numpy as np
from PIL import Image
from scipy import ndimage
im=np.array(Image.open('/home/user/up2/body.png').convert('RGB')).astype(int)
lab=np.load('/home/user/lab.npy'); base=np.load('/home/user/clean.npy')
r,g,b=im[...,0],im[...,1],im[...,2]
redm=ndimage.binary_fill_holes(ndimage.binary_closing(r-g>30,iterations=2))
H,W=lab.shape; X=np.arange(W)[None,:].repeat(H,0); Y=np.arange(H)[:,None].repeat(W,1)
front=X<300; back=X>=360
L=lambda *ids: np.isin(lab,ids)
lats=redm&back; shoulders=redm&front
lat_bottom=Y[lats].max()
trap_y=int(np.percentile(Y[L(311,312)],35))
M={
 'abs':('f',L(492,493,531,532,598,599,715,716,504,505,517,518,647,648)),
 'biceps':('f',L(440,430,456,451)),
 'chest':('f',L(321,322,362,363,424,425)),
 'forearms':('f',L(615,641,627,603,776,713,698)),
 'shoulders':('f',shoulders),
 'neck':('f',L(198,199)),
 'quadriceps':('f',L(887,881,961,965)),
 'adductors':('f',L(825,826)),
 'lats':('b',lats),
 'lower_back':('b',L(558,554,620,621)|(L(443,444)&(Y>lat_bottom))),
 'traps':('b',L(168,169)|(L(311,312)&(Y<=trap_y))),
 'upper_back':('b',(L(311,312)&(Y>trap_y))|L(379,380)),
 'triceps':('b',L(434,435)),
 'abductors':('b',L(740,744)),
 'glutes':('b',L(806,807)),
 'hamstrings':('b',L(995,1012,1013,996)),
 'calves':('b',L(1302,1293,1295,1303)),
}
RED=np.array([214,40,40])
def render(name):
    side,m=M[name]
    m=ndimage.binary_dilation(m,iterations=1)&(base.mean(-1)>205)|m
    out=base.copy(); out[m]=RED
    x0=35 if side=='f' else 362; S=223
    ys=np.where(m)[0]; cy=(ys.min()+ys.max())//2
    y0=int(min(max(cy-S//2,30),615-S))
    img=Image.fromarray(out.astype('uint8')).crop((x0,y0,x0+S,y0+S))
    return img
if __name__=='__main__':
    import sys
    tiles=[render(n) for n in M]
    w,h=tiles[0].size; cols=9
    sheet=Image.new('RGB',(w*cols,h*2),'white')
    for i,t in enumerate(tiles): sheet.paste(t,((i%cols)*w,(i//cols)*h))
    sheet.save('/tmp/sheet.png')
    for n in M: render(n).save(f'/home/user/mus/{n}.png')
    print(lat_bottom,trap_y)

def overlays(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    for side, box in (('f', (35,30,258,615)), ('b', (362,30,585,615))):
        Image.fromarray(base.astype('uint8')).crop(box).quantize(64).save(f'{outdir}/base_{side}.png', optimize=True)
    for n, (side, m) in M.items():
        m = ndimage.binary_dilation(m, iterations=1) & (base.mean(-1) > 205) | m
        box = (35,30,258,615) if side == 'f' else (362,30,585,615)
        a = np.zeros((H, W, 4), 'uint8'); a[m] = [214, 40, 40, 255]
        name = {'abs': 'abdominals'}.get(n, n)
        Image.fromarray(a).crop(box).save(f'{outdir}/o_{name}.png', optimize=True)
