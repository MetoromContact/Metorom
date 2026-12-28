"""Second step after bake.py: takes assets/model/gs1-real.bin as bake.py wrote it (version 2, PR #108) and adds what the
December 27 renderer needs. usage: upgrade.py <in.bin> <studio.hdr> <out.bin>
 - no beams, a third of the triangles, and light and floor shadow baked again for a speaker that stands on the floor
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
# ---- the speaker stands on the floor: no beams
del P['beams']; FL=-6.02
OFF=dict(horn=[0,7,0],hornDriver=[0,7,0],hornCover=[0,7,0],hornStand=[0,3.5,0],connectors=[0,3.5,0],plugs=[0,3.5,0],wire=[0,3.5,0],podL=[0,4.5,4],midL=[0,4.5,4],standL=[0,2,4],podR=[0,4.5,-4],midR=[0,4.5,-4],standR=[0,2,-4])  # as in assets/film-lines.js
import trimesh,fast_simplification
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
full={k:(v.copy(),f) for k,(v,f) in P.items() if not k.startswith('core')}
def scene(ex):
    vs=[];fs=[];n=0
    for k,(v,f) in full.items(): vs.append(v[:,:3]+np.array(OFF.get(k,[0,0,0]))*ex); fs.append(f+n); n+=len(v)
    vs.append(np.array([[-90,FL,-90],[90,FL,-90],[90,FL,90],[-90,FL,90.]])); fs.append(np.array([[0,2,1],[0,3,2]])+n)
    m=trimesh.Trimesh(np.vstack(vs),np.vstack(fs),process=False); r=trimesh.ray.ray_pyembree.RayMeshIntersector(m); r.nf=len(m.faces); return r
R0,R1=scene(0),scene(1); NR=320
def sky(ray,p,nn,floor=False): # share of the light above that a point can see
    i=(np.arange(NR)+.5)/NR; ph=np.pi*(1+5**.5)*np.arange(NR); r=np.sqrt(i); L=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i)]
    t=np.where(np.abs(nn[:,1:2])>.9,[[1,0,0]],[[0,1,0]]); u=np.cross(t,nn); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(nn,u); out=np.zeros(len(p)); B=4000
    for s in range(0,len(p),B):
        q,a,b_,c=p[s:s+B],u[s:s+B],w[s:s+B],nn[s:s+B]; m=len(q); rot=rng.random(m)*6.283; cr,sr=np.cos(rot),np.sin(rot); lx=L[None,:,0]*cr[:,None]-L[None,:,1]*sr[:,None]; ly=L[None,:,0]*sr[:,None]+L[None,:,1]*cr[:,None]
        d=(lx[...,None]*a[:,None]+ly[...,None]*b_[:,None]+L[None,:,2,None]*c[:,None]).reshape(-1,3); hit=ray.intersects_first(np.repeat(q+c*2e-2,NR,0),d); hs=hit>=0
        wt=np.ones(len(d)) if not floor else 1+1.6*np.maximum(0,d@np.array([.45,.6,.35])/.83)**2; vis=np.where(hs,0. if floor else np.where(hit>=ray.nf-2,.45,0.),1.); out[s:s+B]=(vis*wt).reshape(m,NR).sum(1)/wt.reshape(m,NR).sum(1)
    return out
# fewer triangles: simplify the shape, then read the original's smooth directions back onto it
GOAL=dict(podL=3200,podR=3200,horn=9000,standL=1100,standR=1100,hornCover=1100,hornStand=3600,connectors=2200,plugs=700,wire=2200,plate=2600)
FINE=dict(podL=.9,podR=.9)
for k,(v,f) in list(P.items()):
    if k.startswith('core'): continue
    if k not in GOAL: # cabinet, drivers, small parts: exactly as they were (drivers a little finer, for the displacement map)
        if k in('lab12','midL','midR'): v,f=split(v,f,.42 if k=='lab12' else .40)
        pp=v[:,:3]; qq=v[:,5:]/np.maximum(1e-9,np.linalg.norm(v[:,5:],axis=1))[:,None]; g=f
    else:
        key=np.round(v[:,:3]*2000).astype(np.int64); u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); p=v[ix,:3]; g=inv.reshape(-1)[f]; g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]
        if k in GOAL and len(g)>GOAL[k]: p,g=fast_simplification.simplify(p.astype(np.float32),g.astype(np.int32),target_count=GOAL[k],agg=3); p=p.astype(float); g=g.astype(np.int64)
        if k in FINE: p,g=split(p,g,FINE[k])
        a,b_,c=p[g[:,0]],p[g[:,1]],p[g[:,2]]; fn=np.cross(b_-a,c-a); ar=np.linalg.norm(fn,axis=1); g=g[ar>1e-9]; fn=fn[ar>1e-9]/ar[ar>1e-9][:,None]
        on=v[:,5:]/np.maximum(1e-9,np.linalg.norm(v[:,5:],axis=1))[:,None]; d,j=cKDTree(v[:,:3]).query(p,k=24)
        cor=g.reshape(-1); cn=np.repeat(fn,3,0); dd=d[cor]; nn=on[j[cor]]; dot=np.einsum('ij,ikj->ik',cn,nn); h_=dd[:,:1]*.6+.02; w=np.exp(-(dd/h_)**2*.5)*np.clip((dot-.72)/.28,0,1); q=np.einsum('ik,ikj->ij',w,nn); l=np.linalg.norm(q,axis=1); q=np.where((l>1e-7)[:,None],q/np.maximum(l,1e-9)[:,None],cn)
        if k in('podL','podR'): # true cylinders: exact direction on the barrel
            z0=9.17 if k=='podL' else -9.17; e=np.c_[np.zeros(len(cor)),p[cor,1]-9.2,p[cor,2]-z0]; R_=np.linalg.norm(e,axis=1); e/=np.maximum(R_,1e-9)[:,None]; m=((e*q).sum(1)>.97)&(R_>R_.max()-.06); q[m]=e[m]
        kk=np.c_[cor,np.round(q*40).astype(int)]; u,ix,inv=np.unique(kk,axis=0,return_index=True,return_inverse=True); pp,qq=p[cor[ix]],q[ix]; g=inv.reshape(-1,3)
    ao=[sky(R0,pp,qq),sky(R1,pp+np.array(OFF.get(k,[0,0,0])),qq)]
    for n_ in(0,1): # points buried under another part would smear black: give them their neighbours' light
        x=ao[n_]; bad=x<.06; 
        if k in('housing','podL','podR','horn') and bad.any() and (~bad).any(): dd,j=cKDTree(np.c_[pp,qq*3][~bad]).query(np.c_[pp,qq*3][bad],k=4); ok=dd[:,0]<2.2; t=x[bad]; t[ok]=x[~bad][j[ok]].mean(1); x[bad]=t
    keep=np.maximum(*ao)[g].max(1)>.004 ; keep&=(pp[g][:,:,1].max(1)>-5.99); g=g[keep]; u,inv=np.unique(g,return_inverse=True)
    P[k]=[np.c_[pp[u],ao[0][u]*255,ao[1][u]*255,qq[u]*127],inv.reshape(-1,3)]; print(k,len(f),'->',len(g),'points',len(u),flush=True)
S_=96; X=np.linspace(-34,34,S_); gg=np.stack(np.meshgrid(X,X,indexing='xy'),-1).reshape(-1,2); fp=np.c_[gg[:,0],np.full(len(gg),FL+.01),gg[:,1]]; up=np.tile([0,1.,0],(len(gg),1))
ground=np.round(np.stack([gf(sky(R,fp,up,True).reshape(S_,S_),1.0).reshape(-1) for R in(R0,R1)],1)*255).astype(np.uint8).tobytes()
piece={k:(v,f,np.zeros(len(v))) for k,(v,f) in P.items()}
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
fl=dict(s=S_,r=34,y=FL); fo=put(ground); en=[put(e5(l).tobytes()) for l in levels]; do=put(disp.tobytes())
J=json.dumps(dict(lo=lo.tolist(),size=sz,parts=head,floor={**fl,'o':fo},env=dict(w=W0,o=en,sh=sh),disp=dict(s=M,o=do))).encode(); J+=b' '*((4-len(J)%4)%4)
open(dst,'wb').write(struct.pack('<I',len(J))+J+b''.join(pack)); print('MB',(off+len(J))/1e6,'tris',sum(len(p[1]) for p in piece.values())); print('sh0',sh[0])
import os
if os.environ.get('DBG'): cv2.imwrite('/tmp/rv/env.png',np.vstack([cv2.resize((np.clip(l/(1+l)*1.3,0,1)**.45*255)[:,:,::-1],(512,256)) for l in levels]))
