# Ground Sound I: Blender OBJ export -> gs1.bin (line-drawing data for the product page).
# Usage: python3 parse.py (OBJ -> objs.pkl), then python3 gs1_build.py out.bin
# Each part: a fill mesh (hides lines behind surfaces) and edges carrying their two face normals,
# so the browser can pick creases and outlines for each view.
import numpy as np, pickle, json, struct, sys
import pyfqmr
from skimage.measure import marching_cubes

objs = pickle.load(open('objs.pkl', 'rb'))
def ob(i): o = objs[i]; return o['P'].astype(np.float64), o['T'].astype(np.int64)

import trimesh
def orient(P, T):
    m = trimesh.Trimesh(P, T, process=False); trimesh.repair.fix_winding(m)
    return np.asarray(m.faces, dtype=np.int64)

def weld(P, T, eps=1e-4):
    k = np.round(P / eps).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    T = inv.reshape(-1)[T]
    ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])
    return P[first], T[ok]

def merge(*ms):
    P, T, o = [], [], 0
    for p, t in ms: P.append(p); T.append(t + o); o += len(p)
    return np.vstack(P), np.vstack(T)

def simplify(P, T, n):
    if len(T) <= n: return P, T
    s = pyfqmr.Simplify(); s.setMesh(P, T.astype(np.int32))
    s.simplify_mesh(target_count=n, aggressiveness=5, preserve_border=True, verbose=False)
    v, f, _ = s.getMesh(); return v.astype(np.float64), f.astype(np.int64)

def lathe(prof, axis_c, segs=72):
    # prof: list of (x, r) from back to front; closed with flat caps; axis along x through axis_c (y, z)
    yc, zc = axis_c
    P = [[prof[0][0], yc, zc]]
    for x, r in prof:
        for s in range(segs):
            a = 2 * np.pi * s / segs
            P.append([x, yc + r * np.cos(a), zc + r * np.sin(a)])
    P.append([prof[-1][0], yc, zc]); P = np.array(P)
    R = lambda i, s: 1 + i * segs + (s % segs)
    T = [[0, R(0, s), R(0, s + 1)] for s in range(segs)]
    for i in range(len(prof) - 1):
        for s in range(segs):
            T += [[R(i, s), R(i + 1, s), R(i + 1, s + 1)], [R(i, s), R(i + 1, s + 1), R(i, s + 1)]]
    top = len(P) - 1
    T += [[top, R(len(prof) - 1, s + 1), R(len(prof) - 1, s)] for s in range(segs)]
    return P, np.array(T)

def pod(i):
    # the ribbed housing, redrawn as one smooth shell: the outline of the housing with the grooves
    # between the ribs closed up (a rolling maximum, then minimum, along the axis)
    P, _ = ob(i)
    yc, zc = (P[:, 1].min() + P[:, 1].max()) / 2, (P[:, 2].min() + P[:, 2].max()) / 2
    r = np.hypot(P[:, 1] - yc, P[:, 2] - zc)
    x0, x1 = P[:, 0].min(), P[:, 0].max(); n = 160
    b = np.clip(((P[:, 0] - x0) / (x1 - x0) * (n - 1)).astype(int), 0, n - 1)
    prof = np.zeros(n); np.maximum.at(prof, b, r)
    for k in range(1, n):  # fill empty bins
        if prof[k] == 0: prof[k] = prof[k - 1]
    w = 14
    pad = np.pad(prof, w, mode='edge')
    dil = np.array([pad[k:k + 2 * w + 1].max() for k in range(n)])
    pad = np.pad(dil, w, mode='edge')
    clo = np.array([pad[k:k + 2 * w + 1].min() for k in range(n)])
    xs = np.linspace(x0, x1, n)
    keep = [0] + [k for k in range(2, n - 2, 4)] + [n - 1]
    prof = [(x0, 0.004)] + [(xs[k], clo[k]) for k in keep] + [(x1, 2.64)]
    return sheet(prof, (yc, zc)), (yc, zc, clo.max(), x1)

def sheet(prof, c, segs=96):
    # an open surface of revolution through (x, r) points: its two rims are drawn as circles
    yc, zc = c; P = []
    for x, r in prof:
        for k in range(segs):
            a = 2 * np.pi * k / segs; P.append([x, yc + r * np.cos(a), zc + r * np.sin(a)])
    T = []
    for i in range(len(prof) - 1):
        for k in range(segs):
            A, B, C, D = i * segs + k, i * segs + (k + 1) % segs, (i + 1) * segs + (k + 1) % segs, (i + 1) * segs + k
            T += [[A, B, C], [A, C, D]]
    return np.array(P), np.array(T)

def driver(ids, c, rmax, step=0.02):
    # the driver as seen from the front: for every radius, the front-most surface of its parts.
    # Each run that belongs to one part becomes its own ring, so the outline of every part (trim,
    # surround, cone, dust cap) is drawn as a clean circle and nothing else.
    n = int(rmax / step) + 1
    front = np.full(n, -1e9); who = np.full(n, -1)
    for j, i in enumerate(ids):
        P, _ = ob(i); r = np.hypot(P[:, 1] - c[0], P[:, 2] - c[1])
        b = np.clip((r / step).astype(int), 0, n - 1)
        f = np.full(n, -1e9); np.maximum.at(f, b, P[:, 0])
        better = f > front; front[better] = f[better]; who[better] = j
    for k in range(1, n):
        if who[k] < 0: front[k], who[k] = front[k - 1], who[k - 1]
    for k in range(n - 2, -1, -1):
        if who[k] < 0: front[k], who[k] = front[k + 1], who[k + 1]
    # bands thinner than minw are folded into the band outside them, so only the main outlines stay
    minw = max(3, int(0.09 * rmax / step))
    for _ in range(6):
        runs, k0 = [], 0
        for k in range(1, n + 1):
            if k == n or who[k] != who[k0]: runs.append((k0, k)); k0 = k
        changed = False
        for a, b in runs:
            if b - a < minw and len(runs) > 1:
                nb = who[b] if b < n else who[a - 1]
                who[a:b] = nb; changed = True; break
        if not changed: break
    parts, k0 = [], 0
    for k in range(1, n + 1):
        if k == n or who[k] != who[k0]:
            idx = list(range(k0, k, max(1, (k - k0) // 10))) + [k - 1]
            prof = [(front[i], max(0.004, i * step)) for i in sorted(set(idx))]
            if k - k0 >= 2: parts.append(sheet(prof, c))
            k0 = k
    return merge(*parts)

def disc(x0, x1, c, r, segs=72):
    return lathe([(x0, r), (x1, r)], c, segs)

# ---------------- mannequins: one smooth body, so only its outline is drawn ----------------
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def cone(p, a, b, r1, r2):
    a, b = np.array(a, float), np.array(b, float); ba = b - a; pa = p - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - h[:, None] * ba, axis=1) - (r1 + (r2 - r1) * h)
def ell(p, c, r, tilt=0.0):
    q = p - np.array(c, float)
    if tilt:  # lean about the z axis (forward/back)
        ct, st = np.cos(tilt), np.sin(tilt)
        q = np.stack([ct * q[:, 0] + st * q[:, 1], -st * q[:, 0] + ct * q[:, 1], q[:, 2]], 1)
    r = np.array(r, float)
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)

def body(p, J):
    m = lambda v: [v[0], v[1], -v[2]]
    lean = J['lean']
    t = ell(p, J['chest'], [2.0, 3.1, 3.3], lean)
    t = smin(t, ell(p, J['waist'], [1.7, 2.4, 2.55], lean), 1.4)
    t = smin(t, ell(p, J['pelvis'], [2.1, 2.0, 3.1]), 1.4)
    t = smin(t, cone(p, J['neck0'], J['neck1'], 0.72, 0.62), 0.6)
    t = smin(t, ell(p, J['head'], [2.0, 2.35, 1.65], lean * 0.5), 0.35)
    for f in (lambda v: v, m):
        t = smin(t, cone(p, f(J['sh']), f(J['el']), 0.95, 0.72), 0.9)
        t = smin(t, cone(p, f(J['el']), f(J['wr']), 0.72, 0.5), 0.3)
        t = smin(t, cone(p, f(J['wr']), f(J['hand']), 0.52, 0.4), 0.25)
        t = smin(t, cone(p, f(J['hip']), f(J['knee']), 1.65, 1.1), 1.0)
        t = smin(t, cone(p, f(J['knee']), f(J['ankle']), 1.1, 0.68), 0.35)
        t = smin(t, cone(p, f(J['heel']), f(J['toe']), 0.62, 0.42), 0.4)
    return t

def mannequin(J, lo, hi, step=0.16):
    xs = [np.arange(lo[k], hi[k], step) for k in range(3)]
    g = np.stack(np.meshgrid(*xs, indexing='ij'), -1).reshape(-1, 3)
    d = body(g, J).reshape(len(xs[0]), len(xs[1]), len(xs[2]))
    v, f, _, _ = marching_cubes(d, 0.0, spacing=(step, step, step))
    v += np.array(lo)
    v, f = simplify(v, f.astype(np.int64), 9000)
    return v, f

# head centre (ears) sits at y = 16.0 above the floor: the height of the horn's centre
KNEES = dict(lean=0.21, pelvis=[0, 2.1, 0], waist=[-0.9, 6.3, 0], chest=[-1.6, 9.6, 0],
             neck0=[-2.0, 12.4, 0], neck1=[-1.9, 13.9, 0], head=[-1.5, 15.9, 0],
             sh=[-1.9, 11.5, 3.3], el=[2.4, 8.6, 4.2], wr=[7.2, 6.6, 1.9], hand=[8.1, 6.3, 0.7],
             hip=[0.4, 2.1, 1.75], knee=[6.2, 8.4, 2.0], ankle=[8.6, 1.0, 1.9], heel=[8.4, 0.62, 1.9], toe=[11.0, 0.5, 2.0])
CROSS = dict(lean=0.08, pelvis=[0, 2.1, 0], waist=[-0.4, 6.4, 0], chest=[-0.7, 9.8, 0],
             neck0=[-0.9, 12.6, 0], neck1=[-0.85, 14.1, 0], head=[-0.6, 16.0, 0],
             sh=[-0.8, 11.8, 3.3], el=[1.3, 7.4, 4.9], wr=[4.3, 4.0, 5.8], hand=[5.2, 3.5, 6.2],
             hip=[0.3, 2.0, 1.8], knee=[5.2, 2.5, 6.6], ankle=[3.1, 1.0, -1.7], heel=[3.2, 0.62, -1.4], toe=[3.8, 0.55, -4.4])

# ---------------- edges ----------------
def face_normals(P, T):
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    N = np.cross(b - a, c - a); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-15)
    # CAD exports fan flat faces into long slivers; tiny height differences then tilt them steeply and
    # draw false lines across flat panels. A triangle that is almost flat along an axis gets that axis.
    raw = np.cross(b - a, c - a)  # length = twice the area
    V = np.stack([a, b, c], 1); ext = V.max(1) - V.min(1)
    done = np.zeros(len(T), bool)
    for k in range(3):
        other = np.delete(ext, k, axis=1).max(1)
        flat = (ext[:, k] < np.maximum(2e-3, 0.03 * other)) & ~done
        if not flat.any(): continue
        # every triangle on one flat face takes the side its large triangles agree on
        plane = np.round(V[flat, :, k].mean(1) / 0.01).astype(np.int64)
        u, inv = np.unique(plane, return_inverse=True)
        side = np.zeros(len(u)); np.add.at(side, inv, raw[flat, k])
        sg = np.sign(side[inv]); sg[sg == 0] = 1
        idx = np.where(flat)[0]
        N[idx] = 0; N[idx, k] = sg; done[idx] = True
    return N

def edges(P, T):
    N = face_normals(P, T)
    nt = len(T)
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); f = np.concatenate([np.arange(nt)] * 3)
    e.sort(1); key = e[:, 0] * (len(P) + 1) + e[:, 1]
    o = np.argsort(key, kind='stable'); key, e, f = key[o], e[o], f[o]
    _, st, cnt = np.unique(key, return_index=True, return_counts=True)
    two = cnt == 2
    E2 = e[st[two]]; f1 = f[st[two]]; f2 = f[st[two] + 1]
    d = (N[f1] * N[f2]).sum(1)
    # coplanar faces are flat even when one of them was exported facing the other way
    k = np.abs(d) < 0.9995
    # and a flipped neighbour is turned round so the outline test stays right
    N2 = N[f2].copy(); N2[d < -0.5] *= -1
    E1 = e[st[~two]]; g1 = f[st[~two]]
    E = np.vstack([E2[k], E1]); n1 = np.vstack([N[f1[k]], N[g1]]); n2 = np.vstack([N2[k], N[g1]])
    flag = np.concatenate([np.zeros(k.sum()), np.ones(len(E1))])
    return E, n1, n2, flag

# ---------------- parts ----------------
R = lambda *a: list(a)
parts = {}
parts['housing'] = merge(*[ob(i) for i in [69, 70, 71, 72, 73, 74, 75, 76]])
# woofer: trim ring, frame, surround, cone and dust cap, drawn from the front
parts['lab12'] = driver([2, 46, 53, 49, 54, 50, 55, 51, 37, 42], (0.0, 0.0), 5.02)
podR, (ycR, zcR, rR, xR) = pod(56)
podL, (ycL, zcL, rL, xL) = pod(59)
# midrange: trim ring, surround, cone and centre plug (the fabric cover is left out so the cone shows)
parts['podR'] = merge(podR, driver([0, 39, 45, 44, 38], (ycR, zcR), 2.66))
parts['podL'] = merge(podL, driver([1, 36, 41, 40, 35], (ycL, zcL), 2.66))
parts['standL'] = ob(57); parts['standR'] = ob(58)
parts['horn'] = ob(68); parts['hornDriver'] = ob(64); parts['hornCover'] = ob(62)
parts['hornStand'] = ob(61); parts['connectors'] = ob(60); parts['plugs'] = ob(67)
parts['wire'] = merge(*[ob(i) for i in [63, 65, 66]])
parts['plate'] = merge(*[ob(i) for i in [77] + list(range(78, 98)) + list(range(19, 35))])
parts['figKnees'] = mannequin(KNEES, [-5, -0.3, -6.5], [13.5, 19.5, 6.5])
parts['figCross'] = mannequin(CROSS, [-4, -0.3, -9.5], [8.5, 19.5, 9.5])

info = {}
# drivers and pods: only rims and outlines (no rings inside the rolled surround)
CREASE = {'lab12': -2, 'podR': -2, 'podL': -2, 'figKnees': -2, 'figCross': -2}
allP = np.vstack([p for p, t in parts.values()])
lo = allP.min(0); size = float((allP.max(0) - lo).max())
chunks = []; off = [0]
def push(arr):
    b = arr.tobytes(); pad = (-off[0]) % 4
    if pad: chunks.append(b'\0' * pad); off[0] += pad
    o = off[0]; chunks.append(b); off[0] += len(b); return o
head = {'lo': lo.tolist(), 'size': size, 'parts': []}
q = lambda v: np.round((v - lo) / size * 65534 - 32767).astype(np.int16)
for pid, (P, T) in parts.items():
    P, T = weld(P, T); T = orient(P, T)
    if len(T) > 30000: P, T = simplify(P, T, 30000)
    fp = np.zeros((len(P), 4), np.int16); fp[:, :3] = q(P)
    E, n1, n2, flag = edges(P, T)
    ev = np.zeros((len(E), 2, 16), np.uint8)
    pos = np.zeros((len(E), 2, 4), np.int16); pos[:, 0, :3] = q(P[E[:, 0]]); pos[:, 1, :3] = q(P[E[:, 1]])
    ev[:, :, 0:8] = pos.view(np.uint8).reshape(len(E), 2, 8)
    qn = lambda n: np.clip(np.round(n * 127), -127, 127).astype(np.int8).view(np.uint8)
    for s in range(2):
        ev[:, s, 8:11] = qn(n1); ev[:, s, 12:15] = qn(n2); ev[:, s, 15] = flag.astype(np.uint8)
    big = len(P) > 65535
    head['parts'].append({'id': pid, 'crease': CREASE.get(pid), 'min': P.min(0).tolist(), 'max': P.max(0).tolist(),
        'fill': {'v': push(fp), 'vn': len(P), 'i': push(T.astype(np.uint32 if big else np.uint16)), 'in': int(T.size), 'big': big},
        'edge': {'o': push(ev), 'n': len(E) * 2}})
    info[pid] = (len(T), len(E), np.round(P.min(0), 2).tolist(), np.round(P.max(0), 2).tolist())
    print(f'{pid:11s} tris {len(T):6d} edges {len(E):6d}', np.round(P.min(0), 2), np.round(P.max(0), 2))
hj = json.dumps(head).encode()
pad = (-len(hj)) % 4
with open(sys.argv[1], 'wb') as fo:
    fo.write(struct.pack('<I', len(hj))); fo.write(hj); fo.write(b'\0' * pad)
    for c in chunks: fo.write(c)
print('size', size)
