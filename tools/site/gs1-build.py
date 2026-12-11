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

# ---------------- mannequins: an artist's figure, drawn in segments ----------------
# Every body segment is its own slightly blocky volume, so the drawing shows the breaks at the
# joints, and guide lines (head cross, centre line, rib and waist lines) are drawn on the surface.
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def frame(d):
    d = np.asarray(d, float); d = d / np.linalg.norm(d)
    up = np.array([0, 1.0, 0]) if abs(d[1]) < 0.95 else np.array([1.0, 0, 0])
    u = np.cross(d, up); u /= np.linalg.norm(u); v = np.cross(d, u)
    return np.stack([d, u, v])
def tilt(a):  # turn about z (lean forward/back), returns local axes rows
    c, s_ = np.cos(a), np.sin(a)
    return np.array([[c, s_, 0], [-s_, c, 0], [0, 0, 1.0]])
def superq(c, R, r, pw=2.4, taper=None):
    c = np.asarray(c, float); r = np.asarray(r, float)
    def f(p):
        q = (p - c) @ R.T
        rr = r[None, :].repeat(len(p), 0)
        if taper is not None:  # radius across changes along the length: from taper[0] to taper[1]
            t = np.clip((q[:, 0] / r[0] + 1) / 2, 0, 1)
            k = taper[0] + (taper[1] - taper[0]) * t
            rr[:, 1] = r[1] * k; rr[:, 2] = r[2] * k
        return (np.abs(q / rr) ** pw).sum(1) ** (1 / pw) - 1
    ext = r.max() * 1.15
    return f, c - ext, c + ext
def limb(a, b, ra, rb, flat=1.0, pw=2.9):
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a)
    rm = max(ra, rb); hx = L / 2 + 0.35 * min(ra, rb)
    R = frame(b - a)
    f, lo, hi = superq((a + b) / 2, R, [hx, rm, rm * flat], pw, (ra / rm, rb / rm))
    ext = max(hx, rm) * 1.1; m = (a + b) / 2
    return f, m - ext, m + ext

def poly(f, lo, hi, step=0.12, n=1400):
    xs = [np.arange(lo[k], hi[k] + step, step) for k in range(3)]
    g = np.stack(np.meshgrid(*xs, indexing='ij'), -1).reshape(-1, 3)
    d = f(g).reshape(len(xs[0]), len(xs[1]), len(xs[2]))
    v, t, _, _ = marching_cubes(d, 0.0, spacing=(step, step, step))
    v += np.array(lo)
    return simplify(v, t.astype(np.int64), n)

def cut(P, T, n, d, keep):
    # where a plane (n·p = d) crosses the surface: the segments of a guide line, pushed out a little
    s = P @ n - d; out = []
    for t in T:
        e = []
        for i, j in ((0, 1), (1, 2), (2, 0)):
            if (s[t[i]] > 0) != (s[t[j]] > 0):
                k = s[t[i]] / (s[t[i]] - s[t[j]]); e.append(P[t[i]] + (P[t[j]] - P[t[i]]) * k)
        if len(e) == 2 and keep(e[0]) and keep(e[1]): out.append(e)
    return out

def figure(J):
    # one smooth body, as a figure drawing: the trunk blends into each limb, but limbs never blend
    # into each other (crossed legs stay two legs)
    m = lambda v: [v[0], v[1], -v[2]]
    lean = J['lean']; Rt = tilt(lean); Hr = tilt(lean * 0.5); Rp = tilt(lean * 0.3)
    hc = np.array(J['head'], float); pc = np.array(J['pelvis'], float)
    fh, _, _ = superq(hc, Hr, [2.0, 2.4, 1.7], 2.0)
    fj, _, _ = superq(hc + Hr[0] * 0.35 - Hr[1] * 1.0, Hr, [1.5, 1.55, 1.2], 2.0)
    wl = np.array(J['waist'], float) - (np.array(J['chestTop'], float) - np.array(J['waist'], float)) * 0.35
    ftor = limb(wl, J['chestTop'], 2.55, 3.55, flat=0.6, pw=2.8)[0]
    fsh = [superq(np.array(J[k], float), np.eye(3), [1.35, 1.35, 1.35], 2.0)[0] for k in ('sh',)] + [superq(np.array(m(J['sh']) if 'sh2' not in J else J['sh2'], float), np.eye(3), [1.35, 1.35, 1.35], 2.0)[0]]
    fpel = superq(pc, Rp, [2.0, 1.9, 2.95], 2.4)[0]
    fneck = limb(J['neck0'], J['neck1'], 0.82, 0.72, pw=2.0)[0]
    def core(p):
        t = smin(ftor(p), fpel(p), 1.5)
        for f_ in fsh: t = smin(t, f_(p), 0.7)
        t = smin(t, fneck(p), 0.6)
        return smin(t, np.minimum(fh(p), fj(p)), 0.35)
    chains = []
    for side in (lambda v: v, m):
        S = {k: side(J[k]) for k in ('sh', 'el', 'wr', 'hand', 'hip', 'knee', 'ankle', 'heel', 'toe')}
        if 'sh2' in J and side is m: S.update({k: J[k + '2'] for k in ('sh', 'el', 'wr', 'hand')})
        if 'hip2' in J and side is m: S.update({k: J[k + '2'] for k in ('hip', 'knee', 'ankle', 'heel', 'toe')})
        arm = [limb(S['sh'], S['el'], 1.3, 0.95, pw=2.0)[0], limb(S['el'], S['wr'], 0.98, 0.6, pw=2.0)[0], limb(S['wr'], S['hand'], 0.62, 0.5, flat=0.45, pw=2.6)[0]]
        leg = [limb(S['hip'], S['knee'], 2.05, 1.2, pw=2.0)[0], limb(S['knee'], S['ankle'], 1.2, 0.66, pw=2.0)[0], limb(S['heel'], S['toe'], 0.66, 0.42, flat=0.7, pw=2.4)[0]]
        chains += [(arm, 0.5), (leg, 0.8)]
        J.setdefault('_joints', []).append((np.array(S['el'], float), 1.0, np.array(S['sh'], float), np.array(S['wr'], float)))
        J['_joints'].append((np.array(S['knee'], float), 1.4, np.array(S['hip'], float), np.array(S['ankle'], float)))
    def body(p):
        c = core(p); out = None
        for segs, k in chains:
            ch = segs[0](p)
            for f in segs[1:]: ch = smin(ch, f(p), 0.3)
            v = smin(c, ch, k); out = v if out is None else np.minimum(out, v)
        return out
    lo = np.array(J['box'][0], float); hi = np.array(J['box'][1], float)
    P, T = poly(body, lo, hi, step=0.13, n=12000)
    guides = []
    near = lambda c, r: (lambda q: np.linalg.norm(q - c) < r)
    hf = Hr[0]
    guides += cut(P, T, np.array([0, 0, 1.0]), hc[2], lambda q: np.linalg.norm(q - hc) < 2.7 and (q - hc) @ hf > 0)       # head centre line
    guides += cut(P, T, Hr[1], hc @ Hr[1] - 0.15, lambda q: np.linalg.norm(q - hc) < 2.7 and (q - hc) @ hf > -0.2)       # eye line
    ct, wa, n0 = (np.array(J[k], float) for k in ('chestTop', 'waist', 'neck0'))
    sp = (ct - wa) / np.linalg.norm(ct - wa); f = Rt[0]
    infront = lambda c: (lambda q: (q - c) @ f > 0.3)
    guides += cut(P, T, np.array([0, 0, 1.0]), 0.0, lambda q: (q - wa) @ f > 0.3 and wa[1] - 3.2 < q[1] < ct[1] + 0.2)   # centre line
    guides += cut(P, T, sp, ct @ sp + 0.3, lambda q: (q - ct) @ f > 0.2 and 0.5 < abs(q[2]) < 2.9)                       # collarbones
    guides += cut(P, T, sp, ct @ sp - 2.3, lambda q: (q - ct) @ f > 0.4 and abs(q[2]) < 2.9)                            # chest
    guides += cut(P, T, sp, wa @ sp + 1.1, lambda q: (q - wa) @ f > 0.4 and abs(q[2]) < 2.6)                            # bottom of the ribs
    guides += cut(P, T, Rp[1], pc @ Rp[1] + 1.0, lambda q: (q - pc) @ Rp[0] > 0.3)                                      # belt line
    for c, r, a, b in J['_joints']:  # a ring around each knee and elbow
        d = (b - a) / np.linalg.norm(b - a)
        guides += cut(P, T, d, c @ d, near(c, r * 1.6))
    del J['_joints']
    return P, T, guides

# head centre (ears) at y = 16.0 above the floor: the height of the horn's centre. Facing +x.
KNEES = dict(box=([-4.5, -0.3, -5.5], [12.5, 19.5, 5.5]), chestTop=[-1.45, 11.1, 0], lean=0.18, pelvis=[0, 2.3, 0], waist=[-0.6, 6.0, 0], chest=[-1.2, 9.5, 0],
             neck0=[-1.6, 12.2, 0], neck1=[-1.5, 13.9, 0], head=[-1.1, 16.0, 0],
             sh=[-1.6, 11.9, 3.35], el=[3.0, 10.7, 3.2], wr=[8.2, 10.7, 2.2], hand=[9.0, 8.9, 2.1],
             hip=[0.5, 2.3, 1.6], knee=[6.0, 8.7, 1.9], ankle=[8.1, 1.0, 2.0], heel=[7.9, 0.62, 2.0], toe=[10.7, 0.5, 2.1])
CROSS = dict(box=([-3.5, -0.3, -9.5], [8.0, 19.5, 10.0]), chestTop=[-0.45, 11.2, 0], lean=0.04, pelvis=[0, 2.3, 0], waist=[-0.2, 6.1, 0], chest=[-0.4, 9.7, 0],
             neck0=[-0.5, 12.3, 0], neck1=[-0.45, 14.0, 0], head=[-0.2, 16.0, 0],
             sh=[-0.4, 12.0, 3.35], el=[-0.7, 7.3, 5.4], wr=[-0.9, 2.4, 6.8], hand=[-0.2, 0.55, 8.2],
             sh2=[-0.4, 12.0, -3.35], el2=[1.1, 7.6, -5.1], wr2=[4.0, 4.1, -6.1], hand2=[5.2, 3.6, -6.5],
             hip=[0.4, 2.2, 1.6], knee=[4.9, 2.7, 6.9], ankle=[3.2, 1.0, -2.1], heel=[3.2, 0.62, -2.0], toe=[4.0, 0.5, -4.7],
             hip2=[0.4, 2.2, -1.6], knee2=[4.9, 2.7, -6.9], ankle2=[5.5, 1.1, 2.2], heel2=[5.5, 0.62, 2.0], toe2=[6.2, 0.5, 4.8])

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
def trim(i, c):
    P, _ = ob(i); r = np.hypot(P[:, 1] - c[0], P[:, 2] - c[1]); x0, x1 = P[:, 0].min(), P[:, 0].max()
    return sheet([(x0, r.max()), (x1 - 0.06, r.max()), (x1, r.max() - 0.06), (x1, r.min() + 0.06), (x1 - 0.06, r.min()), (x0, r.min())], c)
parts['lab12'] = merge(trim(2, (0.0, 0.0)), *[simplify(*ob(i), 8000) for i in [46, 49, 50, 51]])
podR, (ycR, zcR, rR, xR) = pod(56)
podL, (ycL, zcL, rL, xL) = pod(59)
# midrange: trim ring, surround, cone and centre plug (the fabric cover is left out so the cone shows)
parts['podR'] = podR
parts['midR'] = merge(trim(0, (ycR, zcR)), *[simplify(*ob(i), 6000) for i in [39, 48, 38]])
parts['podL'] = podL
parts['midL'] = merge(trim(1, (ycL, zcL)), *[simplify(*ob(i), 6000) for i in [36, 47, 35]])
parts['standL'] = ob(57); parts['standR'] = ob(58)
parts['horn'] = ob(68); parts['hornDriver'] = ob(64); parts['hornCover'] = ob(62)
parts['hornStand'] = ob(61); parts['connectors'] = ob(60); parts['plugs'] = ob(67)
parts['wire'] = merge(*[ob(i) for i in [63, 65, 66]])
# the volume / profile knob is its own part so the film can turn it
parts['plate'] = merge(*[ob(i) for i in [77] + [i for i in range(78, 98) if i != 91] + list(range(19, 35))])
parts['knob'] = ob(91)
GUIDES = {}
# The listeners: Mixamo mannequins (posed in their FBX files, baked with three.js by tools/fbx-bake),
# turned to face +x, sat on the floor and scaled so the ears are at the horn's height (16 above the floor).
def fbx_figure(path):
    r = json.load(open(path)); B = {k: np.array(v, float) for k, v in r['bones'].items()}
    P = np.array(r['P'], float).reshape(-1, 3); T = np.array(r['I'], np.int64).reshape(-1, 3)
    rot = lambda q: np.stack([q[..., 2], q[..., 1], -q[..., 0]], -1)   # +z (Mixamo forward) -> +x
    P = rot(P); B = {k: rot(v) for k, v in B.items()}
    floor = np.percentile(P[:, 1], 0.3)
    top, head = B['HeadTop_End'], B['Head']
    ear = head + 0.35 * (top - head)
    s = 16.0 / (ear[1] - floor)
    tf = lambda q: (q - np.array([0, floor, 0])) * s
    P = tf(P); B = {k: tf(v) for k, v in B.items()}
    P, T = weld(P, T, eps=1e-3); T = orient(P, T)
    P, T = simplify(P, T, 14000)
    nrm = lambda v: v / np.linalg.norm(v)
    up = nrm(B['HeadTop_End'] - B['Head']); lat = nrm(B['LeftArm'] - B['RightArm'])
    fwd = nrm(np.cross(lat, up)); fwd = fwd if fwd[0] > 0 else -fwd
    hc = B['Head'] + 0.55 * (B['HeadTop_End'] - B['Head']); R = np.linalg.norm(B['HeadTop_End'] - B['Head']) * 0.75
    g = []
    g += cut(P, T, lat, hc @ lat, lambda q: np.linalg.norm(q - hc) < R and (q - hc) @ fwd > 0)            # head centre line
    g += cut(P, T, up, hc @ up - 0.12 * R, lambda q: np.linalg.norm(q - hc) < R and (q - hc) @ fwd > -0.1)  # eye line
    sp0, sp1 = B['Hips'], B['Neck']; sd = nrm(sp1 - sp0); tl = nrm(B['LeftShoulder'] - B['RightShoulder'])
    tf_ = nrm(np.cross(tl, sd)); tf_ = tf_ if tf_ @ fwd > 0 else -tf_
    def torso(q):
        t_ = (q - sp0) @ sd
        return 0.15 * np.linalg.norm(sp1 - sp0) < t_ < np.linalg.norm(sp1 - sp0) and (q - sp0 - sd * t_) @ tf_ > 0
    g += cut(P, T, tl, sp0 @ tl, torso)                                                                     # centre line
    return P, T, g
for name, f in (('figCross', 'pose0.json'), ('figKnees', 'idle_0.json'), ('figKnees2', 'pose1.json')):
    P_, T_, g_ = fbx_figure(f); parts[name] = (P_, T_); GUIDES[name] = g_

info = {}
# drivers and pods: only rims and outlines (no rings inside the rolled surround)
CREASE = {'podR': -2, 'podL': -2, 'figKnees': -0.2, 'figCross': -0.2, 'figKnees2': -0.2}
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
    if len(T) > 30000 and pid not in GUIDES: P, T = simplify(P, T, 30000)
    fp = np.zeros((len(P), 4), np.int16); fp[:, :3] = q(P)
    E, n1, n2, flag = edges(P, T)
    if pid in GUIDES and GUIDES[pid]:
        g = np.array(GUIDES[pid]).reshape(-1, 3); base = len(P); P = np.vstack([P, g])
        E = np.vstack([E, np.arange(base, base + len(g)).reshape(-1, 2)])
        z = np.zeros((len(g) // 2, 3)); n1 = np.vstack([n1, z]); n2 = np.vstack([n2, z]); flag = np.concatenate([flag, np.ones(len(g) // 2)])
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
