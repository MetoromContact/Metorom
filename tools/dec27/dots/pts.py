import numpy as np,cv2,struct,json
rng=np.random.default_rng(4); S=1600; R=S/2
yy,xx=np.mgrid[0:S,0:S]; disc=(xx-R)**2+(yy-R)**2<(R-10)**2
def thin(p,n): # pick n points spread evenly: Poisson-like elimination on a grid, dense lines stay crisp
    best=p[rng.permutation(len(p))]; lo,hi=1.,40.
    for _ in range(14):
        r=(lo+hi)/2; c=r/np.sqrt(2); G={}; k=0
        cell=np.floor(best/c).astype(int); 
        for q,(cx,cy) in zip(best,cell):
            ok=True
            for i in range(-2,3):
                for j in range(-2,3):
                    o=G.get((cx+i,cy+j))
                    if o is not None and (o[0]-q[0])**2+(o[1]-q[1])**2<r*r: ok=False;break
                if not ok:break
            if ok: G[(cx,cy)]=q;k+=1
        if k>n: lo=r
        else: hi=r; res=np.array(list(G.values()))
    return res[rng.permutation(len(res))]
def cand(mask,m):
    y,x=np.nonzero(mask&disc); k=rng.integers(0,len(x),m); return np.c_[x[k]+rng.random(m),y[k]+rng.random(m)]
out={}
def pack(n,layers,dust):
    P=[];C=[]
    for mask,num,cl,sc in layers:
        p=thin(cand(mask,min(num*14,90000)),num)+rng.normal(0,sc,(1,2))*0; p=p+rng.normal(0,sc,p.shape); P.append(p);C.append(np.full(len(p),cl))
    core=np.vstack(P); d=core[rng.integers(0,len(core),dust)]+rng.normal(0,34,(dust,2)); P.append(d);C.append(np.full(dust,3))
    P=np.vstack(P);C=np.concatenate(C); keep=np.hypot(P[:,0]-R,P[:,1]-R)<R-14; P,C=P[keep],C[keep]; o=rng.permutation(len(P)); P,C=P[o],C[o]
    print(n,len(P)); out[n]=(P,C)
def ch(n): im=cv2.imread(f'{n}.png',-1).astype(int); return im[...,2],im[...,1],im[...,0],im[...,3]
r,g,b,a=ch('nature'); blue=(a>120)&(b-g>60); pack('nature',[((a>120)&~blue,4300,0,1.2),(blue,1500,1,1.4)],260)
T=cv2.imread('tower.png').astype(int); tb,tg,tr=T[...,0],T[...,1],T[...,2]; t=T.mean(2)
base=cv2.morphologyEx(t.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13),np.uint8)).astype(float)
red=cv2.morphologyEx((tr-tb>22).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))>0
line=(base-t>60)&~red; fill=(t<150)&~line&~red; rl=red&(tr-tb>95)&(t<150); rf=red&~rl
pack('tradition',[(line,3700,0,1.2),(fill,650,0,1.5),(rl,1250,1,1.2),(rf,420,1,2)],200)
r,g,b,a=ch('quality'); mag=(a>120)&(r>150)&(b>150)&(g<90); bl=(a>110)&~mag; ln=bl; faint=(a>30)&(a<=110)
pack('quality',[(ln,4300,1,1.2),(mag,420,4,1.),(faint,700,3,2)],160)
from PIL import Image,ImageDraw
def view(px,frac,sz):
    W=Image.new('RGB',(px*3+40,px),'white'); K=4
    for i,(n,(P,C)) in enumerate(out.items()):
        im=Image.new('RGB',(px*K,px*K),'white'); d=ImageDraw.Draw(im); d.ellipse((0,0,px*K-1,px*K-1),fill='#101d8f'); m=int(len(P)*frac)
        for (x,y),c in zip(P[:m]/S*px*K,C[:m]): h=sz*K/2; d.rectangle((x-h,y-h,x+h,y+h),fill=['#eaf0ff','#6cc6ff','#8f9be0','#5a68bd','#ffffff'][c])
        W.paste(im.resize((px,px),Image.LANCZOS),(i*(px+20),0))
    return W
view(480,1,1.5).save('v1.png'); view(226,.6,1.0).resize((226*3*3//1+0,226*3),Image.NEAREST).save('v2.png')
b=b''; hd=[]
for n,(P,C) in out.items(): q=np.zeros((len(P),6),np.uint8); q[:,:4]=np.round(P/S*65535).astype('<u2').view(np.uint8).reshape(-1,4); q[:,4]=C; q[:,5]=rng.integers(0,256,len(P)); hd.append(len(P)); b+=q.tobytes()
open('dots.bin','wb').write(struct.pack('<4I',*hd,0)+b); print(len(b))
