import numpy as np,json,struct
def load(path='/home/claude/metorom/assets/model/gs1.bin'):
    b=open(path,'rb').read(); h=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+h]); base=4+h+((4-h%4)%4)
    lo=np.array(H['lo']); sz=H['size']; P={}
    for p in H['parts']:
        f=p['fill']; v=np.frombuffer(b,np.int16,f['vn']*4,base+f['v']).reshape(-1,4)[:,:3].astype(float)
        i=np.frombuffer(b,np.uint32 if f['big'] else np.uint16,f['in'],base+f['i']).reshape(-1,3).astype(np.int64)
        P[p['id']]=((v+32767)/65534*sz+lo,i)
    return P
