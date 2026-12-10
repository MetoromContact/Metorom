import numpy as np, sys, pickle, re
f='/mnt/user-data/uploads/Poster_Main_5.obj'
V=[]; objs=[]; cur=None; mat=None
with open(f,'r',errors='ignore') as fh:
    for line in fh:
        c=line[:2]
        if c=='v ':
            V.append(line[2:])
        elif c=='f ':
            ids=[int(t.split('/')[0]) for t in line[2:].split()]
            cur['f'].append(ids)
        elif c=='o ':
            cur={'name':line[2:].strip(),'f':[],'mat':set()}; objs.append(cur)
        elif line.startswith('usemtl'):
            cur['mat'].add(line[7:].strip())
V=np.array([list(map(float,s.split()[:3])) for s in V],dtype=np.float32)
out=[]
for o in objs:
    if not o['f']: continue
    tris=[]
    for ids in o['f']:
        ids=[i-1 if i>0 else len(V)+i for i in ids]
        for k in range(1,len(ids)-1): tris.append((ids[0],ids[k],ids[k+1]))
    T=np.array(tris,dtype=np.int64)
    u=np.unique(T); P=V[u]; remap=np.zeros(len(V),dtype=np.int64); remap[u]=np.arange(len(u)); T=remap[T]
    out.append({'name':o['name'],'mat':sorted(o['mat']),'P':P,'T':T.astype(np.int32)})
pickle.dump(out,open('objs.pkl','wb'))
for i,o in enumerate(out):
    mn=o['P'].min(0); mx=o['P'].max(0)
    print(i, o['name'][-4:], len(o['T']), np.round(mn,1), np.round(mx,1), ','.join(o['mat'])[:40])
