"""Third step, after upgrade.py and sketch.py: the rings around the drivers as on the real speaker (gallery photos dscf2852 and dscf3021
in the main branch): half-round, thick, in the same green lacquer as the body. The models came with thin flat black ones.
usage: rims.py <in gs1-real.bin> <out> <in gs1.bin> <out>      Runs on the originals only (not on its own output)."""
import numpy as np,json,struct,sys,trimesh
ri,ro,si,so=sys.argv[1:5]; rng=np.random.default_rng(3)
PODS={'L':(9.2,9.17),'R':(9.2,-9.17)}; XB=5.455; XP=5.50
def arc(r0,r1,x0,x1,top,n,p=2.0): # half-round from (r0,x0) at the driver, over the crest, to (r1,x1) outside: list of (r,x)
    a=np.linspace(0,np.pi,n); m,w=(r0+r1)/2,(r1-r0)/2; b=np.where(a<np.pi/2,x0,x1); s=np.sin(a)**(2/p); return np.c_[m-w*np.cos(a),b+(top-b)*s]
def corner(r,x,q,n): # rounded outer edge of the tube
    a=np.linspace(0,np.pi/2,n); return np.c_[r-q+q*np.cos(a),x+q*np.sin(a)]
SUB=[np.array([[4.26,5.20],[4.26,5.36]]),arc(4.26,5.09,5.40,XB-.02,5.93,17)]
def pod(n): return [np.array([[2.33,5.28],[2.33,5.40]]),arc(2.33,2.79,5.44,5.53,5.90,n),corner(2.862,XP,.065,4)[::-1]]
def lathe(P,c,seg): # profile (from the inside outwards) turned about the driver's axis -> points, smooth directions, faces, rows
    P=np.vstack(P); keep=np.r_[True,np.linalg.norm(np.diff(P,axis=0),axis=1)>1e-4]; P=P[keep]; d=np.diff(P,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; nn=np.c_[-d[:,1],d[:,0]]  # (r,x) direction facing out
    out=[];on=[];row=[]
    for i in range(len(P)): # one row where the surface runs on, two where it folds
        a,b=nn[max(i-1,0)],nn[min(i,len(nn)-1)]
        if a@b>.6: s=a+b; s=[s/np.linalg.norm(s)]
        else: s=[a,b]
        row.append((len(out),len(out)+len(s)-1)); out+=[P[i]]*len(s); on+=s
    out,on=np.array(out),np.array(on); t=np.arange(seg)/seg*2*np.pi; C,S=np.cos(t),np.sin(t)
    v=np.stack([np.repeat(out[:,1:2],seg,1),c[0]+out[:,:1]*C,c[1]+out[:,:1]*S],-1).reshape(-1,3); n=np.stack([np.repeat(on[:,1:2],seg,1),on[:,:1]*C,on[:,:1]*S],-1).reshape(-1,3); f=[]
    j=np.arange(seg); k=(j+1)%seg
    for i in range(len(P)-1):
        a,b=row[i][1]*seg,row[i+1][0]*seg; f+=[np.c_[a+j,b+j,b+k],np.c_[a+j,b+k,a+k]]
    f=np.vstack(f); g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); w=np.einsum('ij,ij->i',g,n[f].sum(1))<0; f[w]=f[w][:,::-1]; return v,n,f
floor=[np.array([[2.10,5.29],[2.36,5.29]])]                    # behind the ring: the driver's edge, black
def rad(v,c): return np.hypot(v[:,1]-c[0],v[:,2]-c[1])
def cut(k,v,f): # what the new rings replace
    if k=='lab12': return f[~(rad(v,(0,0))[f]>4.265).all(1)],v
    if k[:3]=='mid': return f[~(rad(v,PODS[k[-1]])[f]>2.155).all(1)],v
    if k[:3]=='pod': f=f[~(v[f][:,:,0]>5.58).all(1)]; v=v.copy(); v[v[:,0]>XP,0]=XP; return f,v
    return f,v
def add(k,seg,n):
    if k=='housing': return [lathe(SUB,(0,0),seg)]
    if k[:3]=='pod': return [lathe(pod(n),PODS[k[-1]],seg*3//4)]
    if k[:3]=='mid': return [lathe(floor,PODS[k[-1]],seg*3//4)]
    return []
def split(b): h=struct.unpack('<I',b[:4])[0]; return json.loads(b[4:4+h]),4+h
class Out:
    def __init__(s): s.p=[];s.n=0
    def put(s,x): x+=b'\0'*((4-len(x)%4)%4); s.p.append(x); o=s.n; s.n+=len(x); return o
    def save(s,H,path): J=json.dumps(H).encode(); J+=b' '*((4-len(J)%4)%4); open(path,'wb').write(struct.pack('<I',len(J))+J+b''.join(s.p)); print(path,round((s.n+len(J))/1e6,2),'MB')
# ---- realistic model
b=open(ri,'rb').read(); H,base=split(b); lo=np.array(H['lo']); sz=H['size']; P={}
Q=lambda v:np.clip(np.round((v-lo)/sz*65534-32767),-32768,32767).astype('<i2')
for p in H['parts']:
    r=np.frombuffer(b,np.uint8,p['vn']*12,base+p['v']).reshape(-1,12); k=p['id']; v=(r[:,:6].copy().view('<i2').astype(float)+32767)/65534*sz+lo
    n=r[:,8:11].copy().view(np.int8)/127.; ao=r[:,6:8]/255.; f=np.frombuffer(b,'<u4' if p['big'] else '<u2',p['n'],base+p['i']).reshape(-1,3).astype(int); f0=len(f); f,v=cut(k,v,f); new=np.zeros(len(v),bool)
    for a,q,g in add(k,128,15): f=np.vstack([f,g+len(v)]); v=np.vstack([v,a]); n=np.vstack([n,q]); ao=np.vstack([ao,np.ones((len(a),2))]); new=np.r_[new,np.ones(len(a),bool)]
    u,inv=np.unique(f,return_inverse=True); P[k]=[v[u],n[u],ao[u],inv.reshape(-1,3),new[u]]; 
    if len(f)!=f0: print(k,f0,'->',len(f),'triangles')
OFF=dict(horn=[0,7,0],hornDriver=[0,7,0],hornCover=[0,7,0],hornStand=[0,3.5,0],connectors=[0,3.5,0],plugs=[0,3.5,0],wire=[0,3.5,0],podL=[0,4.5,4],midL=[0,4.5,4],coreL=[0,4.5,4],standL=[0,2,4],podR=[0,4.5,-4],midR=[0,4.5,-4],coreR=[0,4.5,-4],standR=[0,2,-4])
off=lambda k,e:np.array(OFF.get(k,[0,0,0]))*e; NR=400; i=(np.arange(NR)+.5)/NR; ph=np.pi*(1+5**.5)*np.arange(NR); r=np.sqrt(i); L=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i)]
for e in(0,1): # how much of the surroundings each point sees, as in upgrade.py, for the new rings and the drivers inside them (the box keeps its own light: its few, uneven points would show as blotches)
    vs=[];fs=[];m=0
    for k,(v,n,ao,f,new) in P.items():
        if k[:4]=='core': continue
        vs.append(v+off(k,e)); fs.append(f+m); m+=len(v)
    y=H['floor']['y']; vs.append(np.array([[-90,y,-90],[90,y,-90],[90,y,90],[-90,y,90.]])); fs.append(np.array([[0,2,1],[0,3,2]])+m); M=trimesh.Trimesh(np.vstack(vs),np.vstack(fs),process=False); ray=trimesh.ray.ray_pyembree.RayMeshIntersector(M); nf=len(M.faces)
    for k,(v,n,ao,f,new) in P.items():
        w=new.copy()
        if k in('lab12','midL','midR'): w[:]=True
        ix=np.nonzero(w)[0]
        for s in range(0,len(ix),3000):
            j=ix[s:s+3000]; N=n[j]/np.linalg.norm(n[j],axis=1)[:,None]; t=np.where(np.abs(N[:,1:2])>.9,[[1,0,0]],[[0,1,0]]); a=np.cross(t,N); a/=np.linalg.norm(a,axis=1)[:,None]; c=np.cross(N,a); q=rng.random(len(j))*6.283; cr,sr=np.cos(q)[:,None],np.sin(q)[:,None]
            x,yy=L[None,:,0]*cr-L[None,:,1]*sr,L[None,:,0]*sr+L[None,:,1]*cr; d=(x[...,None]*a[:,None]+yy[...,None]*c[:,None]+L[None,:,2,None]*N[:,None]).reshape(-1,3); hit=ray.intersects_first(np.repeat(v[j]+off(k,e)+N*2e-2,NR,0),d); ao[j,e]=np.where(hit>=0,np.where(hit>=nf-2,.45,0.),1.).reshape(-1,NR).mean(1)
o=Out(); heads=[]
for p in H['parts']:
    v,n,ao,f,_=P[p['id']]; q=np.zeros((len(v),12),np.uint8); q[:,:6]=Q(v).view(np.uint8).reshape(-1,6); q[:,6:8]=np.clip(np.round(ao*255),0,255); q[:,8:11]=np.round(n/np.maximum(1e-6,np.linalg.norm(n,axis=1))[:,None]*127).astype(np.int8).view(np.uint8); big=len(v)>65535
    vo=o.put(q.tobytes()); io=o.put(f.astype('<u4' if big else '<u2').tobytes()); heads.append(dict(id=p['id'],v=vo,vn=len(v),i=io,n=int(f.size),big=big))
raw=lambda at,n:o.put(b[base+at:base+at+n]); H['parts']=heads; H['floor']['o']=raw(H['floor']['o'],H['floor']['s']**2*2); w=H['env']['w']; H['env']['o']=[raw(a,(w>>l)*(w>>l+1)*4) for l,a in enumerate(H['env']['o'])]; H['disp']['o']=raw(H['disp']['o'],H['disp']['s']**2*3); o.save(H,ro)
# ---- sketch model: faces and pencil lines
b=open(si,'rb').read(); H,base=split(b); lo=np.array(H['lo']); sz=H['size']; o=Out()
for p in H['parts']:
    F=p['fill']; k=p['id']; V=np.frombuffer(b,'<i2',F['vn']*4,base+F['v']).reshape(-1,4); f=np.frombuffer(b,'<u4' if F['big'] else '<u2',F['in'],base+F['i']).reshape(-1,3).astype(int); E=np.frombuffer(b,np.uint8,p['edge']['n']*16,base+p['edge']['o']).reshape(-1,16).copy()
    if k in('housing','lab12','podL','podR','midL','midR'):
        v=(V[:,:3].astype(float)+32767)/65534*sz+lo; f,v=cut(k,v,f); w=(E[:,:6].copy().view('<i2').astype(float)+32767)/65534*sz+lo
        if k=='lab12': go=(rad(w,(0,0))>4.265).reshape(-1,2).all(1)
        elif k[:3]=='mid': go=(rad(w,PODS[k[-1]])>2.155).reshape(-1,2).all(1)
        elif k[:3]=='pod': go=(w[:,0]>5.58).reshape(-1,2).all(1); w[w[:,0]>XP,0]=XP; E[:,:6]=Q(w).view(np.uint8).reshape(-1,6)
        else: go=np.zeros(len(E)//2,bool)
        E=E[~np.repeat(go,2)]
        for a,q,g in add(k,72 if k=='housing' else 68,11):
            key,inv=np.unique(np.round(a*1e4).astype(int),axis=0,return_inverse=True); inv=inv.reshape(-1); pt=np.zeros((len(key),3)); pt[inv]=a; h=inv[g]; h_ok=(h[:,0]!=h[:,1])&(h[:,1]!=h[:,2])&(h[:,0]!=h[:,2]); h=h[h_ok]; fn=np.cross(pt[h[:,1]]-pt[h[:,0]],pt[h[:,2]]-pt[h[:,0]]); fn/=np.maximum(1e-9,np.linalg.norm(fn,axis=1))[:,None]
            c=(0,0) if k=='housing' else PODS[k[-1]]; ed={}
            for t,tri in enumerate(h.tolist()):
                for x,y in((0,1),(1,2),(2,0)): ed.setdefault((min(tri[x],tri[y]),max(tri[x],tri[y])),[]).append(t)
            L_=[]
            for (x,y),ts in ed.items():
                n1,n2=fn[ts[0]],fn[ts[-1]]; ring=abs(rad(pt[[x,y]],c).ptp() if hasattr(np.ndarray,'ptp') else np.ptp(rad(pt[[x,y]],c)))<1e-3 and abs(pt[x,0]-pt[y,0])<1e-3; fold=ring and n1@n2<.45; foot=len(ts)==1 and k=='housing' and rad(pt[[x]],c)[0]>5
                if len(ts)==1 and not foot: continue           # where it meets the driver or the tube: the neighbours have their own lines
                if not fold and n1@n2>.9995: continue
                L_.append((pt[x],pt[y],n1,n2,fold or foot))
            eb=np.zeros((len(L_)*2,16),np.uint8); eb[:,:6]=Q(np.array([[x[0],x[1]] for x in L_]).reshape(-1,3)).view(np.uint8).reshape(-1,6); qn=lambda j:np.repeat(np.round(np.array([x[j] for x in L_])*127).astype(np.int8),2,0).view(np.uint8).reshape(-1,3); eb[:,8:11]=qn(2); eb[:,12:15]=qn(3); eb[:,15]=np.repeat([int(x[4]) for x in L_],2)
            if k[:3]!='mid': E=np.vstack([E,eb])
            f=np.vstack([f,h+len(v)]); v=np.vstack([v,pt])
        u,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); v=v[u]; V=np.zeros((len(v),4),'<i2'); V[:,:3]=Q(v); p['min']=v.min(0).tolist(); p['max']=v.max(0).tolist(); print(k,'sketch faces',len(f),'lines',len(E)//2,'max x',round(p['max'][0],2))
    big=len(V)>65535; p['fill']=dict(v=o.put(V.tobytes()),vn=len(V),i=o.put(f.astype('<u4' if big else '<u2').tobytes()),big=big); p['fill']['in']=int(f.size); p['edge']=dict(o=o.put(E.tobytes()),n=len(E))
o.save(H,so)
