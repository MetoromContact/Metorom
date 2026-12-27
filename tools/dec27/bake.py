import numpy as np,trimesh,struct,json,sys,time
sys.path.insert(0,'/tmp/bake'); from load import load
P={k:v for k,v in load().items() if not k.startswith('fig')}
OFF=dict(horn=[0,7,0],hornDriver=[0,7,0],hornCover=[0,7,0],hornStand=[0,3.5,0],connectors=[0,3.5,0],plugs=[0,3.5,0],wire=[0,3.5,0],podL=[0,4.5,4],midL=[0,4.5,4],standL=[0,2,4],podR=[0,4.5,-4],midR=[0,4.5,-4],standR=[0,2,-4])
def weld(v,f):
    k=np.round(v*2000).astype(np.int64); u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); f=inv.reshape(-1)[f]
    f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; return v[ix],f
def split(v,f,L):
    # halve every edge longer than L, the same way on both sides, so no cracks open
    for _ in range(12):
        e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.reshape(-1)
        d=np.linalg.norm(v[u[:,0]]-v[u[:,1]],axis=1); lg=d>L
        if not lg.any(): break
        mid=np.full(len(u),-1); mid[lg]=len(v)+np.arange(lg.sum()); v=np.vstack([v,(v[u[lg,0]]+v[u[lg,1]])/2])
        m=mid[inv].reshape(3,-1).T; out=[f[(m<0).all(1)]]
        for r in range(3):
            a,b,c=f[:,r],f[:,(r+1)%3],f[:,(r+2)%3]; ab,bc,ca=m[:,r],m[:,(r+1)%3],m[:,(r+2)%3]
            s=(ab>=0)&(bc<0)&(ca<0); out+=[np.c_[a,ab,c][s],np.c_[ab,b,c][s]]
            s=(ab>=0)&(bc>=0)&(ca<0); out+=[np.c_[ab,b,bc][s],np.c_[a,ab,bc][s],np.c_[a,bc,c][s]]
        s=(m>=0).all(1); a,b,c=f[s].T; x,y,z=m[s].T; out+=[np.c_[a,x,z],np.c_[x,b,y],np.c_[z,y,c],np.c_[x,y,z]]
        f=np.vstack(out)
    return v,f
def corners(v,f,cos=0.82):
    # smooth normals that break at creases; corners with the same position+normal share a vertex
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; n=np.cross(b-a,c-a); ar=np.linalg.norm(n,axis=1); ok=ar>1e-9; f,n,ar=f[ok],n[ok],ar[ok]; n/=ar[:,None]
    nf=len(f); vid=f.reshape(-1); fid=np.repeat(np.arange(nf),3)
    e1=v[f[:,[1,2,0]].reshape(-1)]-v[vid]; e2=v[f[:,[2,0,1]].reshape(-1)]-v[vid]
    ang=np.arccos(np.clip((e1*e2).sum(1)/np.maximum(1e-12,np.linalg.norm(e1,axis=1)*np.linalg.norm(e2,axis=1)),-1,1))
    o=np.argsort(vid,kind='stable'); st=np.searchsorted(vid[o],np.arange(len(v)+1)); N=np.zeros((nf*3,3))
    for q in range(len(v)):
        cs=o[st[q]:st[q+1]]
        if len(cs)==0: continue
        fn=n[fid[cs]]; w=(fn@fn.T>cos)*ang[cs][None]*1.0; N[cs]=w@fn
    N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]
    key=np.c_[vid,np.round(N*60).astype(np.int64)]; u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    return v[vid[ix]],N[ix],inv.reshape(-1,3),n
def beams():
    V=[];F=[]
    for z in(-7.2,7.2):
        b=trimesh.creation.box((14.5,1.9,2.0)); b.apply_translation((0.9,-6.96,z)); 
        F.append(np.asarray(b.faces)+sum(len(x) for x in V)); V.append(np.asarray(b.vertices))
    return np.vstack(V),np.vstack(F)
P['beams']=beams()
def core():
    # a dark lining just inside the cabinet and pods, so hairline gaps between faces never show the background
    V=[];F=[];n=0
    def quad(*q):
        nonlocal n
        V.extend(q); F.extend([[n,n+1,n+2],[n,n+2,n+3]]); n+=4
    x0,x1,y0,y1,z0,z1=-4.5,5.25,-5.7,5.7,-11.75,11.75
    c=lambda x:[[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]]; a,b=c(x0),c(x1); quad(*a); quad(*c(3.85))
    for i in range(4): j=(i+1)%4; quad(a[i],a[j],b[j],b[i])
    for s in(-1,1):
        t=np.linspace(0,2*np.pi,25); 
        for i in range(24):
            p=lambda x,k,r:[x,9.2+r*np.sin(t[k]),s*9.17+r*np.cos(t[k])]
            quad(p(-2.8,i,2.72),p(-2.8,i+1,2.72),p(4.35,i+1,2.72),p(4.35,i,2.72)); quad(p(4.35,i,2.72),p(4.35,i+1,2.72),[4.35,9.2,s*9.17],[4.35,9.2,s*9.17])
    return np.array(V,float),np.array(F)
CORE=core()
from scipy.spatial import cKDTree
def even(p,nn,i,rad,vals=(),sharp=.80,it=3,k=320):
    # read the surface off points spread evenly over it, so long thin triangles do not count more than their neighbours
    a,b,c=p[i[:,0]],p[i[:,1]],p[i[:,2]]; cr=np.cross(b-a,c-a); l=np.linalg.norm(cr,axis=1); ar=l/2; rs=np.random.default_rng(1)
    m=int(min(400000,ar.sum()*k/(np.pi*(1.6*rad)**2)*1.0)); f=rs.choice(len(i),m,p=ar/ar.sum()); u,w=rs.random((2,m)).astype(np.float32); fl=u+w>1; u[fl],w[fl]=1-u[fl],1-w[fl]; bc=np.c_[1-u-w,u,w]
    sp=np.einsum('ij,ijk->ik',bc,p[i[f]]); sn=(cr[f]/l[f,None]); sm=np.einsum('ij,ijk->ik',bc,nn[i[f]]); sn=(sm/np.maximum(1e-9,np.linalg.norm(sm,axis=1))[:,None]).astype(np.float32)
    d,j=cKDTree(sp).query(p,k=k); g=np.exp(-d*d/(2*(rad*.62)**2)).astype(np.float32); n=nn.astype(np.float32).copy()
    def wt(): return g*np.clip((np.einsum('ik,ijk->ij',n,sn[j])-sharp)/(1-sharp),0,1)
    for _ in range(it):
        w=wt(); q=np.einsum('ij,ijk->ik',w,sn[j]); L=np.linalg.norm(q,axis=1); n=np.where((L>1e-6)[:,None],q/np.maximum(1e-9,L)[:,None],n)
    w=wt(); sw=w.sum(1); out=[]
    for v in vals: sv=(bc*v[i[f]]).sum(1); out.append(np.where(sw>1e-6,(w*sv[j]).sum(1)/np.maximum(1e-9,sw),v))
    print('  samples',m,flush=True); return n.astype(float),out
G={}
for k,(v,f) in P.items():
    v,f=weld(v,f)
    if k in('housing','podL','podR','horn','plate','beams'): v,f=split(v,f,dict(housing=1.5,beams=.8,plate=1.0,horn=.42).get(k,.7))
    G[k]=corners(v,f); 
    if k in('horn','podL','podR'): p,nn,i,fn=G[k]; G[k]=(p,even(p,nn,i,.30 if k=='horn' else .24,sharp=.87 if k=='horn' else .8,it=2)[0],i,fn)
    if k in('podL','podR'): # the housings are true cylinders: use the exact direction there
        p,nn,i,fn=G[k]; c=9.17 if p[:,2].mean()>0 else -9.17; q=np.c_[np.zeros(len(p)),p[:,1]-9.2,p[:,2]-c]; R_=np.linalg.norm(q,axis=1); q/=np.maximum(1e-9,R_)[:,None]; m=((q*nn).sum(1)>.97)&(R_>R_.max()-.06); nn[m]=q[m]; print('  exact',k,m.sum(),len(m)); G[k]=(p,nn,i,fn)
    print(k,len(v),len(f),len(G[k][0]),flush=True)
FL=-7.92
def scene(ex):
    vs=[];fs=[];n=0
    for k,(p,nn,i,_) in G.items():
        q=p+(np.array(OFF.get(k,[0,0,0])) if ex else 0); vs.append(q); fs.append(i+n); n+=len(q)
    g=np.array([[-90,FL,-90],[90,FL,-90],[90,FL,90],[-90,FL,90]]); vs.append(g); fs.append(np.array([[0,2,1],[0,3,2]])+n)
    m=trimesh.Trimesh(np.vstack(vs),np.vstack(fs),process=False); return trimesh.ray.ray_pyembree.RayMeshIntersector(m) if hasattr(trimesh.ray,'ray_pyembree') else m.ray
rng=np.random.default_rng(1); NR=320
def ao(ray,p,nn,floor=False):
    # share of the sky (weighted to the light above) each point can see
    i=(np.arange(NR)+.5)/NR; ph=np.pi*(1+5**.5)*np.arange(NR); r=np.sqrt(i); L=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i)]
    t=np.where(np.abs(nn[:,1:2])>.9,[[1,0,0]],[[0,1,0]]); u=np.cross(t,nn); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(nn,u)
    out=np.zeros(len(p)); B=4000
    for s in range(0,len(p),B):
        q,a,b,c=p[s:s+B],u[s:s+B],w[s:s+B],nn[s:s+B]; m=len(q); rot=rng.random(m)*6.283; cr,sr=np.cos(rot),np.sin(rot)
        lx=L[None,:,0]*cr[:,None]-L[None,:,1]*sr[:,None]; ly=L[None,:,0]*sr[:,None]+L[None,:,1]*cr[:,None]
        d=(lx[...,None]*a[:,None]+ly[...,None]*b[:,None]+L[None,:,2,None]*c[:,None]).reshape(-1,3); o=np.repeat(q+c*2e-2,NR,0)
        hit=ray.intersects_first(o,d); hs=(hit>=0)
        wt=np.ones(len(d)) if not floor else 1+1.6*np.maximum(0,d@np.array([.45,.6,.35])/.83)**2
        gnd=hs&(hit>=ray.mesh.faces.shape[0]-2); vis=np.where(hs,np.where(gnd,.45,0.),1.)
        if floor: vis=np.where(hs,0.,1.)
        out[s:s+B]=(vis*wt).reshape(m,NR).sum(1)/wt.reshape(m,NR).sum(1)
    return out
t0=time.time(); R0,R1=scene(0),scene(1); print(type(R0))
pack=[];head=[];off=0
allp=np.vstack([g[0] for g in G.values()]); lo=allp.min(0); size=float((allp.max(0)-lo).max())
stat=0
for k,(p,nn,i,fn) in G.items():
    a0=ao(R0,p,nn); a1=ao(R1,p+np.array(OFF.get(k,[0,0,0])),nn) if True else a0
    see=np.maximum(a0,a1)
    # points buried under another part would smear black onto the visible surface next to them: give them their neighbours' light
    E=np.unique(np.sort(np.concatenate([i[:,[0,1]],i[:,[1,2]],i[:,[2,0]]]),1),axis=0); wk=np.unique(np.round(p*2000).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1); nw=wk.max()+1
    def heal(a):
        w=np.zeros(nw); c=np.zeros(nw); 
        good=a>.03*0+.06; b=a.copy(); g=good.copy()
        for _ in range(60):
            if g.all(): break
            sm=np.zeros(len(a)); ct=np.zeros(len(a))
            for x,y in((0,1),(1,0)):
                m=g[E[:,x]]; np.add.at(sm,E[m,y],b[E[m,x]]); np.add.at(ct,E[m,y],1)
            new=(~g)&(ct>0)
            if not new.any(): break
            b[new]=sm[new]/ct[new]; g|=new
        return b
    def calm(a,m):
        for _ in range(m):
            sm=np.zeros(nw); ct=np.zeros(nw); w=a.copy(); sv=np.bincount(wk,a,nw)/np.bincount(wk,minlength=nw)
            x,y=wk[E[:,0]],wk[E[:,1]]; np.add.at(sm,y,sv[x]); np.add.at(ct,y,1); np.add.at(sm,x,sv[y]); np.add.at(ct,x,1); t=sm/np.maximum(ct,1); d=np.abs(sv-t)<.35; a=np.where(d[wk],a*.5+t[wk]*.5,a)
        return a
    if k=='housing': h0,h1=heal(a0),heal(a1)
    elif k in('horn','podL','podR'): h0,h1=even(p,nn,i,.42 if k=='horn' else .35 if k!='housing' else .8,(heal(a0),heal(a1)),sharp=.7)[1]
    else: h0,h1=a0,a1
    keep=(see[i].max(1)>.004); i=i[keep]; used,inv=np.unique(i,return_inverse=True); i=inv.reshape(-1,3); p,nn,a0,a1=p[used],nn[used],h0[used],h1[used]
    q=np.zeros((len(p),12),np.uint8); q[:,0:6]=np.round((p-lo)/size*65534-32767).astype('<i2').view(np.uint8).reshape(-1,6)
    q[:,6]=np.round(a0*255); q[:,7]=np.round(a1*255); q[:,8:11]=np.round(nn*127).astype(np.int8).view(np.uint8)
    big=len(p)>65535; ib=i.astype('<u4' if big else '<u2').tobytes(); vb=q.tobytes()
    ib+=b'\0'*((4-len(ib)%4)%4); head.append(dict(id=k,v=off,vn=len(p),i=off+len(vb),n=int(i.size),big=big)); pack+=[vb,ib]; off+=len(vb)+len(ib); stat+=len(i); print(k,len(p),len(i),round(float(a0.mean()),2),round(time.time()-t0),flush=True)
# lining: podL/podR halves move with their pods
cv,cf=CORE; 
for nm,sel in(('coreBox',np.arange(len(cf))<12),('coreR',(np.arange(len(cf))>=12)&(np.arange(len(cf))<12+96)),('coreL',np.arange(len(cf))>=108)):
    f=cf[sel]; us,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); p=cv[us]; q=np.zeros((len(p),12),np.uint8); q[:,0:6]=np.round((p-lo)/size*65534-32767).astype('<i2').view(np.uint8).reshape(-1,6); q[:,6:8]=6; q[:,9]=127
    ib=f.astype('<u2').tobytes(); vb=q.tobytes(); ib+=b'\0'*((4-len(ib)%4)%4); head.append(dict(id=nm,v=off,vn=len(p),i=off+len(vb),n=int(f.size),big=False)); pack+=[vb,ib]; off+=len(vb)+len(ib)
# floor: light reaching the ground around the speaker
from scipy.ndimage import gaussian_filter as gf
S=96; X=np.linspace(-34,34,S); g=np.stack(np.meshgrid(X,X,indexing='xy'),-1).reshape(-1,2); fp=np.c_[g[:,0],np.full(len(g),FL+.01),g[:,1]]; fl=ao(R0,fp,np.tile([0,1.,0],(len(g),1)),True); fl1=ao(R1,fp,np.tile([0,1.,0],(len(g),1)),True)
fl=gf(fl.reshape(S,S),1.3).reshape(-1); fl1=gf(fl1.reshape(S,S),1.3).reshape(-1)
fb=np.round(np.c_[fl,fl1]*255).astype(np.uint8).tobytes(); np.save('/tmp/bake/floor.npy',fl.reshape(S,S))
H=json.dumps(dict(lo=lo.tolist(),size=size,parts=head,floor=dict(o=off,s=S,r=34,y=FL))).encode(); H+=b' '*((4-len(H)%4)%4)
open('/tmp/bake/gs1-real.bin','wb').write(struct.pack('<I',len(H))+H+b''.join(pack)+fb); print('tris',stat,'MB',(off+len(H))/1e6)
