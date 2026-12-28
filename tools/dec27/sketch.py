"""Lighter sketch model. usage: sketch.py <old gs1.bin> <out gs1.bin>
Same format as tools/site/gs1-build.py writes. Fewer triangles; surfaces and lines that can never be seen are left out;
long straight lines are cut into short ones again, because the pencil stroke takes its wobble from its end points."""
import numpy as np,json,struct,sys,trimesh,fast_simplification
from collections import defaultdict
src,dst=sys.argv[1:3]; b=open(src,'rb').read(); h=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+h]); base=4+h+(4-h%4)%4; lo=np.array(H['lo']); sz=H['size']
G={}
for p in H['parts']:
    f=p['fill']; v=np.frombuffer(b,'<i2',f['vn']*4,base+f['v']).reshape(-1,4)[:,:3].astype(float); i=np.frombuffer(b,'<u4' if f['big'] else '<u2',f['in'],base+f['i']).reshape(-1,3).astype(np.int64)
    u,inv=np.unique(v.astype(int),axis=0,return_inverse=True); i=inv.reshape(-1)[i]; i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]; G[p['id']]=((u+32767)/65534*sz+lo,i)
GOAL=dict(housing=7000,lab12=3000,podL=1800,podR=1800,midL=2600,midR=2600,horn=5000,hornCover=900,hornStand=2600,connectors=1500,plugs=500,wire=1500,standL=900,standR=900)
body=[k for k in G if not k.startswith('fig')]
m=trimesh.util.concatenate([trimesh.Trimesh(*G[k],process=False) for k in body]); ray=trimesh.ray.ray_pyembree.RayMeshIntersector(m)
n=96; q=np.arange(n)+.5; ct=1-q/n; ph=2.39996*q; D=np.c_[np.sqrt(1-ct*ct)*np.cos(ph),np.sqrt(1-ct*ct)*np.sin(ph),ct]
def seen(p,fn): # can this face be seen from outside, from either side?
    out=np.zeros(len(p),bool)
    for s in(1,-1):
        nn=fn*s; t=np.where(np.abs(nn[:,1:2])>.9,[[1,0,0]],[[0,1,0]]); u=np.cross(t,nn); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(nn,u); d=(D[None,:,0,None]*u[:,None]+D[None,:,1,None]*w[:,None]+D[None,:,2,None]*nn[:,None]).reshape(-1,3)
        out|=(~ray.intersects_any(np.repeat(p+nn*.03,n,0),d)).reshape(-1,n).any(1)
    return out
pack=[];off=0;tot=[0,0,0,0]
def put(x):
    global off
    x+=b'\0'*((4-len(x)%4)%4); pack.append(x); o=off; off+=len(x); return o
Q=lambda v:np.clip(np.round((v-lo)/sz*65534-32767),-32768,32767).astype('<i2')
for p in H['parts']:
    k=p['id']; v,f=G[k]; n0=len(f); fig=k.startswith('fig'); goal=min(GOAL.get(k,len(f)),len(f)) if not fig else 5200
    if fig: # the figures come in unjoined pieces: join what touches
        from scipy.spatial import cKDTree
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        pr=cKDTree(v).query_pairs(.012,output_type='ndarray'); lab=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),shape=(len(v),)*2))[1]; cnt=np.bincount(lab); v=np.stack([np.bincount(lab,v[:,c]) for c in range(3)],1)/cnt[:,None]; f=lab[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; f=f[np.unique(np.sort(f,1),axis=0,return_index=True)[1]]
        ee=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); _,ct_=np.unique(ee,axis=0,return_counts=True); print('  joined',len(v),len(f),'open edges',(ct_==1).sum(),'>2',(ct_>2).sum())
    if goal<len(f): v,f=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_count=goal,agg=1 if k=='housing' else 7 if fig else 3); v=v.astype(float); f=f.astype(np.int64)
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); l=np.linalg.norm(c,axis=1); f=f[l>1e-9]; fn=c[l>1e-9]/l[l>1e-9][:,None]
    vis=np.ones(len(f),bool) if fig else np.any([seen(np.einsum('i,nij->nj',np.array(w_),v[f]),fn) for w_ in((1/3,1/3,1/3),(.9,.05,.05),(.05,.9,.05),(.05,.05,.9),(.48,.48,.04),(.04,.48,.48),(.48,.04,.48))],0)
    e=defaultdict(list)
    for t,(a,b_,c_) in enumerate(f.tolist()):
        for x,y in((a,b_),(b_,c_),(c_,a)): e[(min(x,y),max(x,y))].append(t)
    E=[]
    for (x,y),ts in e.items():
        if not vis[ts].any(): continue
        bd=len(ts)!=2; n1,n2=fn[ts[0]],fn[ts[-1] if len(ts)>1 else ts[0]]
        if not bd and n1@n2>.9995: continue
        s=max(1,int(np.ceil(np.linalg.norm(v[y]-v[x])/1.4))) if not fig else 1
        for i in range(s): E.append((v[x]+(v[y]-v[x])*i/s,v[x]+(v[y]-v[x])*(i+1)/s,n1,n2,bd))
    f=f[vis]; u,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); w=v[u]; big=len(w)>65535
    fill=np.zeros((len(w),4),'<i2'); fill[:,:3]=Q(w); eb=np.zeros((len(E)*2,16),np.uint8)
    A=Q(np.array([[x[0],x[1]] for x in E]).reshape(-1,3)); eb[:,:6]=A.view(np.uint8).reshape(-1,6); qn=lambda j:np.repeat(np.round(np.array([x[j] for x in E])*127).astype(np.int8),2,0).view(np.uint8).reshape(-1,3); eb[:,8:11]=qn(2); eb[:,12:15]=qn(3); eb[:,15]=np.repeat([int(x[4]) for x in E],2)
    tot[0]+=n0; tot[1]+=len(f); tot[2]+=p['edge']['n']//2; tot[3]+=len(E); print(k,'faces',n0,'->',len(f),'lines',p['edge']['n']//2,'->',len(E),'crease',p.get('crease'))
    p['fill']=dict(v=put(fill.tobytes()),vn=len(w),i=put(f.astype('<u4' if big else '<u2').tobytes()),big=big); p['fill']['in']=int(f.size); p['edge']=dict(o=put(eb.tobytes()),n=len(E)*2)
J=json.dumps(H).encode(); J+=b' '*((4-len(J)%4)%4); open(dst,'wb').write(struct.pack('<I',len(J))+J+b''.join(pack)); print('MB',(off+len(J))/1e6,tot)
