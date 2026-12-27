"""Second step after bake.py: takes assets/model/gs1-real.bin as bake.py wrote it (version 2, PR #108) and adds what the
December 27 renderer needs. usage: upgrade.py <in.bin> <studio.hdr> <out.bin>
 - finer triangles on the drivers and the beams, so the displacement map has points to move
 - Voronoi pieces: every triangle is cut along the cell borders; the free 12th byte of a point holds its piece
 - the studio HDRI (Poly Haven "Studio Small 03", CC0): GGX-blurred levels as RGB9E5 and 9 numbers for matt light
 - the displacement map: R wood grain, G paper fibre, B lacquer/brushing, tileable """
import numpy as np,json,struct,sys,cv2
src,hdr,dst=sys.argv[1:4]; rng=np.random.default_rng(7)
b=open(src,'rb').read(); h=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+h]); base=4+h; lo=np.array(H['lo']); sz=H['size']
P={}
for p in H['parts']:
    r=np.frombuffer(b,np.uint8,p['vn']*12,base+p['v']).reshape(-1,12); v=r[:,:6].copy().view('<i2').astype(float)
    i=np.frombuffer(b,'<u4' if p['big'] else '<u2',p['n'],base+p['i']).reshape(-1,3).astype(np.int64)
    P[p['id']]=[np.c_[(v+32767)/65534*sz+lo,r[:,6:8].astype(float),r[:,8:11].copy().view(np.int8).astype(float)],i]   # pos 3, ao 2, n 3
def split(v,f,L):
    # halve long edges; decided by position, so both sides of a crease split alike and no gap opens
    for _ in range(12):
        e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.reshape(-1)
        d=np.linalg.norm(v[u[:,0],:3]-v[u[:,1],:3],axis=1); lg=d>L
        if not lg.any(): break
        mid=np.full(len(u),-1); mid[lg]=len(v)+np.arange(lg.sum()); v=np.vstack([v,(v[u[lg,0]]+v[u[lg,1]])/2]); m=mid[inv].reshape(3,-1).T; out=[f[(m<0).all(1)]]
        for r in range(3):
            a,b_,c=f[:,r],f[:,(r+1)%3],f[:,(r+2)%3]; ab,bc,ca=m[:,r],m[:,(r+1)%3],m[:,(r+2)%3]
            s=(ab>=0)&(bc<0)&(ca<0); out+=[np.c_[a,ab,c][s],np.c_[ab,b_,c][s]]
            s=(ab>=0)&(bc>=0)&(ca<0); out+=[np.c_[ab,b_,bc][s],np.c_[a,ab,bc][s],np.c_[a,bc,c][s]]
        s=(m>=0).all(1); a,b_,c=f[s].T; x,y,z=m[s].T; out+=[np.c_[a,x,z],np.c_[x,b_,y],np.c_[z,y,c],np.c_[x,y,z]]; f=np.vstack(out)
    return v,f
for k,L in dict(lab12=.20,midL=.17,midR=.17,beams=.26).items(): P[k]=list(split(*P[k],L))
# ---- Voronoi: seeds spread evenly over the surface, a little denser on the small parts
allp=[];w=[]
for k,(v,f) in P.items():
    if k.startswith('core') or k=='wire': continue
    t=v[f][:,:,:3]; ar=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1); q=t.mean(1); allp.append(q); w.append(ar)
allp=np.vstack(allp); w=np.concatenate(w); c=allp[rng.choice(len(allp),30000,p=w/w.sum())]; N=72; S=[c[0]]; d=np.full(len(c),1e9)
for _ in range(N-1):
    d=np.minimum(d,np.linalg.norm(c-S[-1],axis=1)); top=np.argsort(d)[-900:]; S.append(c[rng.choice(top)])   # farthest-ish: uneven enough to look broken, not tiled
S=np.array(S)+rng.normal(0,.35,(N,3)); piece={}
def clip(poly,n,o):
    out=[]; m=len(poly); s=poly[:,:3]@n-o
    for i in range(m):
        j=(i+1)%m
        if s[i]<=0: out.append(poly[i])
        if (s[i]<0)!=(s[j]<0) and s[i]!=0 and s[j]!=0:
            # always from the same end, so neighbours get exactly the same cut point
            a,b_=(i,j) if tuple(poly[i,:3])<tuple(poly[j,:3]) else (j,i); t=s[a]/(s[a]-s[b_]); out.append(poly[a]+(poly[b_]-poly[a])*t)
    return np.array(out)
from scipy.spatial import cKDTree
for k,(v,f) in P.items():
    if k.startswith('core'): piece[k]=(v,f,np.full(len(v),255)); continue
    t=v[f][:,:,:3]; q=t.mean(1); r=np.linalg.norm(t-q[:,None],axis=2).max(1); D=np.linalg.norm(q[:,None]-S[None],axis=2); near=D<=D.min(1)[:,None]+2*r[:,None]+1e-6; one=near.sum(1)==1
    nv=[];nf=[];nc=[];n=0
    ids=np.full(len(f),-1); ids[one]=near[one].argmax(1)
    for cell in np.unique(ids[one]):
        g=f[ids==cell]; u,inv=np.unique(g,return_inverse=True); nv.append(v[u]); nf.append(inv.reshape(-1,3)+n); nc.append(np.full(len(u),cell)); n+=len(u)
    cache={}
    for ti in np.where(~one)[0]:
        cs=np.where(near[ti])[0]
        for a in cs:
            poly=v[f[ti]]
            for o in cs:
                if o==a: continue
                nn=S[o]-S[a]; poly=clip(poly,nn,(S[o]@S[o]-S[a]@S[a])/2)
                if len(poly)<3: break
            if len(poly)<3: continue
            idx=[]
            for x in poly:
                key=(int(a),)+tuple(np.round(x[:3]*3000).astype(int))+tuple(np.round(x[5:]/4).astype(int))
                if key not in cache: cache[key]=n; nv.append(x[None]); nc.append(np.array([a])); n+=1
                idx.append(cache[key])
            for j in range(1,len(idx)-1):
                if len({idx[0],idx[j],idx[j+1]})==3: nf.append(np.array([[idx[0],idx[j],idx[j+1]]]))
    piece[k]=(np.vstack(nv),np.vstack(nf),np.concatenate(nc)); print(k,len(f),'->',len(piece[k][1]),'points',len(piece[k][0]),flush=True)
# ---- HDRI
def dirs(w,h):
    a=((np.arange(w)+.5)/w-.5)*2*np.pi; t=(np.arange(h)+.5)/h*np.pi; a,t=np.meshgrid(a,t); return np.stack([np.sin(t)*np.cos(a),np.cos(t),np.sin(t)*np.sin(a)],-1)
E=cv2.imread(hdr,-1)[:,:,::-1].astype(np.float32); E=np.roll(E,-27,1); D0=dirs(1024,512)
lum=E.mean(2,keepdims=True); E=E*np.minimum(1,26/np.maximum(lum,1e-6)); E=E*1.25+.035        # bulbs clipped to what a reflection can show; black curtains lifted a little
def box(c,h,e=.05):
    c=np.array(c,float); c/=np.linalg.norm(c); u=np.cross([1,0,0] if abs(c[1])>.95 else [0,1,0],c); u/=np.linalg.norm(u); v=np.cross(c,u); k=D0@c; q=[np.abs(D0@x)/np.maximum(k,.02) for x in(u,v)]
    s=[1-np.clip((q[i]-(h[i]-e))/(2*e),0,1) for i in(0,1)]; s=[x*x*(3-2*x) for x in s]; return (np.where(k>.02,s[0]*s[1],0))[...,None].astype(np.float32)
# extra softboxes hung into the photographed room, where this speaker needs an edge
E+=box((.30,1,.22),(.62,.42))*np.array([4.2,4.15,4.0],np.float32)+box((.65,.25,-1),(.13,.65))*np.array([2.6,2.6,2.5],np.float32)+box((-1,.5,.5),(.4,.4))*np.array([3.2,3.3,3.5],np.float32)
E+=np.array([.30,.295,.28],np.float32)*np.exp(-((D0[...,1:2]-.0)/.16)**2).astype(np.float32)   # the paper sweep's horizon
dw=(2*np.pi/1024)*(np.pi/512)*np.sin((np.arange(512)+.5)/512*np.pi)[:,None]; x,y,z=D0[...,0],D0[...,1],D0[...,2]
Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*y*y-1),1.092548*x*z,.546274*(x*x-z*z)]; A=[1]+[2/3]*3+[1/4]*5
sh=[[float((E[...,c]*q*dw).sum()*a) for c in range(3)] for q,a in zip(Y,A)]
def look(img,d):
    h,w=img.shape[:2]; pad=cv2.copyMakeBorder(img,2,2,0,0,cv2.BORDER_REPLICATE); pad=cv2.copyMakeBorder(pad,0,0,2,2,cv2.BORDER_WRAP)
    u=((np.arctan2(d[...,2],d[...,0])/(2*np.pi)+.5)*w-.5+2).astype(np.float32); t=(np.arccos(np.clip(d[...,1],-1,1))/np.pi*h-.5+2).astype(np.float32); return cv2.remap(pad,u,t,cv2.INTER_LINEAR)
LV=6; W0=512; levels=[]
for l in range(LV):
    w_,h_=W0>>l,W0>>(l+1)
    if l==0: levels.append(cv2.resize(E,(w_,h_),interpolation=cv2.INTER_AREA)); continue
    r=l/(LV-1); a2=max(r*r,1e-3)**2; n=600; i=(np.arange(n)+.5)/n; ph=np.arange(n)*2.399963; ct=np.sqrt((1-i)/(1+(a2-1)*i)); st=np.sqrt(1-ct*ct); hh=np.c_[st*np.cos(ph),st*np.sin(ph),ct]
    R=dirs(w_,h_).reshape(-1,3); up=np.where(np.abs(R[:,1:2])>.95,[[1.,0,0]],[[0,1.,0]]); T=np.cross(up,R); T/=np.linalg.norm(T,axis=1)[:,None]; B=np.cross(R,T); small=cv2.GaussianBlur(cv2.resize(E,(256,128),interpolation=cv2.INTER_AREA),(0,0),1.2,borderType=cv2.BORDER_REPLICATE)
    acc=np.zeros((len(R),3)); ws=0
    for q in hh:
        L=2*q[2]*q-np.array([0,0,1.]); 
        if L[2]<=0: continue
        d=T*L[0]+B*L[1]+R*L[2]; acc+=look(small,d.reshape(h_,w_,3)).reshape(-1,3)*L[2]; ws+=L[2]
    levels.append((acc/ws).reshape(h_,w_,3).astype(np.float32))
def e5(c):
    c=np.clip(c,0,65408); m=c.max(-1); ex=np.maximum(-16,np.floor(np.log2(np.maximum(m,1e-9))))+1+15; den=2.0**(ex-15-9); mm=np.floor(m/den+.5); up=mm==512; den=np.where(up,den*2,den); ex=np.where(up,ex+1,ex)
    q=np.floor(c/den[...,None]+.5).astype(np.uint32); return (q[...,0]|(q[...,1]<<9)|(q[...,2]<<18)|(ex.astype(np.uint32)<<27)).astype('<u4')
# ---- displacement map
M=256; fy,fx=np.meshgrid(np.fft.fftfreq(M)*M,np.fft.fftfreq(M)*M,indexing='ij')
def field(f): 
    a=np.fft.ifft2(np.fft.fft2(rng.normal(size=(M,M)))*f).real; lo_,hi=np.percentile(a,[.3,99.7]); return np.clip((a-lo_)/(hi-lo_),0,1)
band=lambda k,a,b_:np.exp(-(np.log(np.maximum(k,.3)/a)/b_)**2)
wood=field(np.exp(-(fx/3.0)**2)*(band(abs(fy),9,.8)+.7*band(abs(fy),34,.6))); k=np.hypot(fx,fy); fibre=.5*field(band(k,14,.7))+.5*field(np.exp(-(fx/40)**2-(fy/7)**2)*(k>4)+np.exp(-(fy/40)**2-(fx/7)**2)*(k>4)); peel=field(band(k,20,.45))
disp=(np.stack([wood,fibre,peel],-1)*255).round().astype(np.uint8)
# ---- write
pack=[];head=[];off=0
def put(x):
    global off
    x+=b'\0'*((4-len(x)%4)%4); pack.append(x); o=off; off+=len(x); return o
for k,(v,f,c) in piece.items():
    q=np.zeros((len(v),12),np.uint8); q[:,:6]=np.clip(np.round((v[:,:3]-lo)/sz*65534-32767),-32768,32767).astype('<i2').view(np.uint8).reshape(-1,6); q[:,6:8]=np.clip(np.round(v[:,3:5]),0,255)
    n=v[:,5:]/np.maximum(1e-6,np.linalg.norm(v[:,5:],axis=1))[:,None]; q[:,8:11]=np.round(n*127).astype(np.int8).view(np.uint8); q[:,11]=c; big=len(v)>65535
    vo=put(q.tobytes()); io=put(f.astype('<u4' if big else '<u2').tobytes()); head.append(dict(id=k,v=vo,vn=len(v),i=io,n=int(f.size),big=big))
fl=H['floor']; fo=put(b[base+fl['o']:base+fl['o']+fl['s']**2*2]); en=[put(e5(l).tobytes()) for l in levels]; do=put(disp.tobytes())
J=json.dumps(dict(lo=lo.tolist(),size=sz,parts=head,floor={**fl,'o':fo},env=dict(w=W0,o=en,sh=sh),disp=dict(s=M,o=do),cells=S.round(3).tolist())).encode(); J+=b' '*((4-len(J)%4)%4)
open(dst,'wb').write(struct.pack('<I',len(J))+J+b''.join(pack)); print('MB',(off+len(J))/1e6,'tris',sum(len(p[1]) for p in piece.values())); print('sh0',sh[0])
import os
if os.environ.get('DBG'): cv2.imwrite('/tmp/rv/env.png',np.vstack([cv2.resize((np.clip(l/(1+l)*1.3,0,1)**.45*255)[:,:,::-1],(512,256)) for l in levels]))
