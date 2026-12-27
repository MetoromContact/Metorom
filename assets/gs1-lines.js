/* Ground Sound I — line-drawing renderer (WebGL2).
   The speaker is drawn as hairlines. Every edge carries the normals of its two faces, so the GPU
   picks creases and silhouettes itself for each view; a fill pass in the background colour hides
   the lines behind surfaces. One small model file instead of a frame sequence: sharp at any size,
   and the picture is only redrawn when the view changes. */
window.GS1Lines = (() => {
  const HEAD = `#version 300 es
  uniform mat4 vp; uniform mat4 model; uniform vec3 lo; uniform float sz; uniform vec3 off;
  vec3 world(vec3 q){ return (model * vec4(lo + (q + 32767.0) / 65534.0 * sz + off, 1.0)).xyz; }`;
  const VS_FILL = HEAD + `
  in vec4 p; out vec3 vW; void main(){ vW = world(p.xyz); gl_Position = vp * vec4(vW, 1.0); }`;
  const VS_EDGE = HEAD + `
  in vec4 p; in vec4 n1; in vec4 n2; uniform vec3 eye; uniform float crease;
  void main(){
    vec3 w = world(p.xyz);
    mat3 r = mat3(model);
    vec3 a = r * (n1.xyz / 127.0), b = r * (n2.xyz / 127.0), v = eye - w;
    bool show = n2.w > 0.5 || dot(a, v) * dot(b, v) < 0.0 || dot(a, b) < crease;
    gl_Position = show ? vp * vec4(w, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
  const VS_W = `#version 300 es
  in vec3 p; uniform mat4 vp; void main(){ gl_Position = vp * vec4(p, 1.0); }`;
  // pencil strokes for the figures: each edge becomes a band whose width follows a slow "pressure"
  // noise, wobbles a little, leaves small gaps, and has a paper grain
  const NOISE = `
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const VS_SK = HEAD + NOISE + `
  in vec4 pa; in vec4 n1; in vec4 n2; in vec4 pb;
  uniform vec3 eye; uniform float crease; uniform vec2 px; uniform float wbase; uniform float seed; uniform float silW; uniform float pscale; uniform float wmin;
  out float vSide; out float vA; out float vSil;
  void main(){
    int id = gl_VertexID;
    float t = (id == 1 || id == 4 || id == 5) ? 1.0 : 0.0;
    float side = (id == 2 || id == 3 || id == 5) ? 1.0 : -1.0;
    vec3 A = world(pa.xyz), B = world(pb.xyz), M = (A + B) * 0.5;
    mat3 r = mat3(model);
    vec3 a = r * (n1.xyz / 127.0), b = r * (n2.xyz / 127.0), v = eye - M;
    bool sil = (n2.w > 0.5 && dot(n1.xyz, n1.xyz) > 1.0) || dot(a, v) * dot(b, v) < 0.0;
    bool show = n2.w > 0.5 || sil || dot(a, b) < crease;
    if (!show) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vSide = 0.0; vA = 0.0; vSil = 0.0; return; }
    vSil = sil ? 1.0 : 0.0;
    vec4 ca = vp * vec4(A, 1.0), cb = vp * vec4(B, 1.0);
    vec2 sa = ca.xy / ca.w, sb = cb.xy / cb.w;
    vec2 d = (sb - sa) / px; float L = length(d); d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
    vec2 nr = vec2(-d.y, d.x);
    vec3 W = mix(A, B, t) + seed;
    float pressure = noise(W * 0.55);
    // the line keeps its weight relative to the drawing: about 0.09 model units wide, so it thins in
    // wide shots and on small screens, never thinner than wmin and never heavier than the old fixed width
    float ppu = pscale / max(ca.w, 1e-3);
    float wmax = wbase * (sil ? silW : 1.0);
    float wpx = clamp(0.09 * ppu * (sil ? silW : 1.0), wmin, wmax);
    float width = wpx * (0.45 + 1.7 * pressure * pressure);
    float gap = noise(W * 0.32 + 7.3);
    vA = smoothstep(0.1, 0.2, gap) * (0.75 + 0.25 * pressure);
    float wob = (noise(W * 1.3 + 3.1) - 0.5) * 1.6 * min(1.0, wpx / wbase);
    vec4 c = t < 0.5 ? ca : cb;
    vec2 off = (nr * (side * width * 0.5 + wob) + d * (t < 0.5 ? -1.0 : 1.0) * width * 0.6) * px;
    gl_Position = c + vec4(off * c.w, 0.0, 0.0);
    vSide = side;
  }`;
  const FS_SK = `#version 300 es
  precision mediump float; uniform vec4 col; uniform vec3 silCol; uniform float silMix; in float vSide; in float vA; in float vSil; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    float grain = 0.72 + 0.28 * h(floor(gl_FragCoord.xy));
    o = vec4(mix(col.rgb, silCol, vSil * silMix), col.a * vA * edge * grain);
  }`;
  // watercolour wash on the surfaces: shade from a soft light, broken into uneven pigment layers,
  // with blotches and paper grain; the background colour still hides lines behind surfaces
  const FS_WASH = `#version 300 es
  precision highp float;` + NOISE + `
  uniform vec4 col; uniform vec4 wash; uniform vec3 eye; uniform float seed; uniform int mode; uniform vec3 mcol; uniform vec3 cdir; uniform float base;
  in vec3 vW; out vec4 o;
  void main(){
    vec2 fc = gl_FragCoord.xy;
    if (mode == 2) { // cast shadow on the floor: grey marker with diagonal hatching
      float h = smoothstep(0.42, 0.5, fract((fc.x + fc.y) * 0.09)) * (1.0 - smoothstep(0.5, 0.58, fract((fc.x + fc.y) * 0.09)));
      float st = noise(vec3(fc.x * 0.05, fc.y * 0.004, 3.0));
      o = vec4(mix(col.rgb, vec3(0.42, 0.43, 0.47), wash.a * (0.38 + 0.12 * st + 0.35 * h)), 1.0); return;
    }
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
    if (dot(n, eye - vW) < 0.0) n = -n;
    vec3 L = normalize(vec3(0.75, 0.75, 0.45));
    if (base < 0.0) { o = vec4(mix(col.rgb, mcol, -base * wash.a), 1.0); return; } // walls and floor: one even wash, whatever the angle
    if (mode == 1) { // marker rendering: decisive flat tones with crisp edges, laid in straight parallel strokes
      // lit from the viewer's upper left, whichever side the camera is on
      vec3 Vd = normalize(vec3(cdir.x, 0.0, cdir.z) + 1e-5), rt = normalize(cross(vec3(0.0, 1.0, 0.0), Vd));
      L = normalize(Vd * 0.9 + vec3(0.0, 1.0, 0.0) - rt * 0.35);
      float sh = 1.0 - max(dot(n, L), 0.0);
      // tone edges blend over a small range, so a face moving between tones as the view turns fades
      // gradually instead of flipping, while bands on curved parts stay crisp
      float aa = max(fwidth(sh), 0.055);
      float b1 = smoothstep(0.32 - aa, 0.32 + aa, sh), b2 = smoothstep(0.55 - aa, 0.55 + aa, sh), b3 = smoothstep(0.82 - aa, 0.82 + aa, sh);
      if (dot(mcol, vec3(0.33)) < 0.3) { b1 = 1.0; b2 = 1.0; b3 = smoothstep(0.86 - aa, 0.86 + aa, sh) * 0.6; } // dark parts: one solid pass
      // the marker's own strokes: straight, parallel, slightly darker where they overlap; they change
      // the tone inside a band, never its edge
      // strokes are fixed to the object (not the screen), so they do not swim as the camera moves
      float u = dot(vW, normalize(vec3(0.8, 0.12, 0.6))), w = vW.y;
      float stroke = noise(vec3(u * 2.4, w * 0.06, seed)) * 0.65 + noise(vec3(u * 6.5, w * 0.1, seed + 7.0)) * 0.35;
      float k = 0.9 + 0.2 * stroke;
      vec3 c = mix(col.rgb, mcol, base * wash.a * (0.94 + 0.12 * stroke));
      c = mix(c, mix(col.rgb, mcol, max(0.42, base + 0.2) * k), b1 * wash.a);
      c = mix(c, mcol * (1.06 - 0.12 * stroke), b2 * wash.a);
      c = mix(c, mcol * (0.42 + 0.08 * stroke), b3 * wash.a);
      // a clean white highlight where the light glances off the surface toward the eye
      vec3 V = normalize(eye - vW), R = reflect(-L, n);
      float sp = dot(R, V), sa = max(fwidth(sp), 0.025);
      float hl = dot(mcol, vec3(0.33)) < 0.3 ? 0.96 : 0.9;
      c = mix(c, col.rgb, smoothstep(hl - sa, hl + sa, sp) * wash.a);
      o = vec4(c, 1.0); return;
    }
    float shade = 1.0 - max(dot(n, L), 0.0);                 // 0 lit … 1 away from the light
    vec3 q = vW * 0.13 + seed;
    float blot = (0.5 * noise(q) + 0.27 * noise(q * 2.07 + 5.1) + 0.15 * noise(q * 4.13 + 9.7) + 0.08 * noise(q * 8.3 + 2.3)) - 0.5;
    float fine = noise(vW * 1.2 + seed * 3.0) - 0.5;         // pigment granulation
    float v = shade * 1.05 - 0.14 + blot * 0.36;
    // two washes; where each one dried its edge holds a little more pigment
    float l1 = smoothstep(0.34, 0.43, v), l2 = smoothstep(0.64, 0.72, v);
    float e1 = l1 * (1.0 - smoothstep(0.43, 0.56, v)), e2 = l2 * (1.0 - smoothstep(0.72, 0.84, v));
    float a = (0.42 * l1 + 0.38 * l2 + 0.3 * e1 + 0.26 * e2) * (1.0 + 0.35 * fine);
    float paper = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
    a = clamp(a, 0.0, 1.0) * wash.a * (0.86 + 0.14 * paper);
    o = vec4(mix(col.rgb, wash.rgb, a), 1.0);
  }`;
  const FS = `#version 300 es
  precision mediump float; uniform vec4 col; out vec4 o; void main(){ o = col; }`;

  function prog(gl, vs, fs, attrs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (const n of ["vp", "model", "lo", "sz", "off", "eye", "crease", "col", "px", "wbase", "seed", "wash", "mode", "mcol", "silW", "silCol", "silMix", "cdir", "pscale", "wmin", "base"]) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  }

  // ---------- matrices (column-major) ----------
  const M = {
    I: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    persp(fov, ar, n, f) { const t = 1 / Math.tan(fov / 2); return [t / ar, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; },
    look(e, t) {
      const z = M.norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = M.norm(M.cross([0, 1, 0], z)), y = M.cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -M.dot(x, e), -M.dot(y, e), -M.dot(z, e), 1];
    },
    mul(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; },
    // translate, then turn about the vertical axis (radians; +x turns toward -z)
    place(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]; },
    apply(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w]; },
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  };

  async function create(canvas, url) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, depth: true, stencil: true, powerPreference: "low-power" });
    if (!gl) return null;
    const buf = await (await fetch(url)).arrayBuffer();
    const hl = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    const base = 4 + hl + ((4 - (hl % 4)) % 4);
    const F = prog(gl, VS_FILL, FS_WASH, ["p"]), E = prog(gl, VS_EDGE, FS, ["p", "n1", "n2"]), Wp = prog(gl, VS_W, FS, ["p"]), SK = prog(gl, VS_SK, FS_SK, ["pa", "n1", "n2", "pb"]);

    function upload(fill, idx, big, edges, en, lo, sz, min, max, crease) {
      const fv = gl.createVertexArray(); gl.bindVertexArray(fv);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, fill, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 8, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      const ev = gl.createVertexArray(); gl.bindVertexArray(ev);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, edges, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, false, 16, 8);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, false, 16, 12);
      const eBuf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      // the same edges read one per instance (both ends at once), for pencil strokes
      const sv = gl.createVertexArray(); gl.bindVertexArray(sv); gl.bindBuffer(gl.ARRAY_BUFFER, eBuf);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 32, 0); gl.vertexAttribDivisor(0, 1);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, false, 32, 8); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, false, 32, 12); gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.SHORT, false, 32, 16); gl.vertexAttribDivisor(3, 1);
      gl.bindVertexArray(null);
      return { fv, ev, sv, in: idx.length, big, en, lo, sz, min, max, crease };
    }
    const parts = {};
    for (const pt of head.parts) {
      parts[pt.id] = upload(new Int16Array(buf, base + pt.fill.v, pt.fill.vn * 4),
        pt.fill.big ? new Uint32Array(buf, base + pt.fill.i, pt.fill.in) : new Uint16Array(buf, base + pt.fill.i, pt.fill.in), pt.fill.big,
        new Uint8Array(buf, base + pt.edge.o, pt.edge.n * 16), pt.edge.n, head.lo, head.size, pt.min, pt.max, pt.crease ?? undefined);
    }

    // a mesh made on the page (feet, figures), turned into the same format as the model's parts
    function mesh(P, I) {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
      const sz = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1;
      const q = (v, k) => Math.round(((v - lo[k]) / sz) * 65534 - 32767), qn = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
      const fill = new Int16Array((P.length / 3) * 4);
      for (let i = 0; i < P.length / 3; i++) for (let k = 0; k < 3; k++) fill[i * 4 + k] = q(P[i * 3 + k], k);
      const nt = I.length / 3, FN = new Float32Array(nt * 3);
      for (let t = 0; t < nt; t++) {
        const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        FN[t * 3] = nx / l; FN[t * 3 + 1] = ny / l; FN[t * 3 + 2] = nz / l;
      }
      const map = new Map();
      for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) {
        const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3], k = a < b ? a * 1e6 + b : b * 1e6 + a;
        const f = map.get(k); if (f) f.push(t); else map.set(k, [t]);
      }
      const list = [];
      for (const [k, f] of map) {
        if (f.length === 2 && FN[f[0] * 3] * FN[f[1] * 3] + FN[f[0] * 3 + 1] * FN[f[1] * 3 + 1] + FN[f[0] * 3 + 2] * FN[f[1] * 3 + 2] > 0.9995) continue;
        list.push(Math.floor(k / 1e6), k % 1e6, f[0], f.length === 2 ? f[1] : -1);
      }
      const ne = list.length / 4, eb = new ArrayBuffer(ne * 32), dv = new DataView(eb);
      for (let i = 0; i < ne; i++) for (let s = 0; s < 2; s++) {
        const v = list[i * 4 + s], f1 = list[i * 4 + 2], f2 = list[i * 4 + 3], o = (i * 2 + s) * 16;
        for (let k = 0; k < 3; k++) dv.setInt16(o + k * 2, q(P[v * 3 + k], k), true);
        for (let k = 0; k < 3; k++) { dv.setInt8(o + 8 + k, qn(FN[f1 * 3 + k])); dv.setInt8(o + 12 + k, qn(FN[(f2 < 0 ? f1 : f2) * 3 + k])); }
        dv.setInt8(o + 15, f2 < 0 ? 1 : 0);
      }
      const big = P.length / 3 > 65535;
      return upload(fill, big ? Uint32Array.from(I) : Uint16Array.from(I), big, new Uint8Array(eb), ne * 2, lo, sz, lo, hi);
    }
    // plain world-space segments (dashed guides, screen drawings, sound arcs)
    function lines(segs) {
      const v = gl.createVertexArray(); gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(segs), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      gl.bindVertexArray(null);
      return { v, n: segs.length / 3 };
    }

    // a line set that can be redrawn every frame (the animated screen)
    function dynLines(max) {
      const v = gl.createVertexArray(); gl.bindVertexArray(v);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, max * 12, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      gl.bindVertexArray(null);
      let tmp = null;
      const o = { v, n: 0, set(segs, len = segs.length) { // segs: a list, or a Float32Array with `len` numbers in use
        len = Math.min(len, max * 3); if (!(segs instanceof Float32Array)) { tmp ||= new Float32Array(max * 3); for (let i = 0; i < len; i++) tmp[i] = segs[i]; segs = tmp; }
        if (len) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, segs, 0, len); } o.n = len / 3; } };
      return o;
    }
    let W = 1, H = 1;
    function size(w, h) { W = w; H = h; if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; }
    function camera(s, ar) {
      const P = M.persp(s.fov, ar || W / H, 1, 1200);
      // move the picture within the window (in halves of the window) without changing the view
      if (s.shift) { P[8] -= s.shift[0]; P[9] -= s.shift[1]; }
      return M.mul(P, M.look(s.eye, s.target));
    }

    /* s = { eye, target, fov, shift:[x,y], bg:[r,g,b], crease,
             items: [{ mesh, m (model matrix), off:[x,y,z], col:[r,g,b,a], top (drawn over the rest), solid }],
             lines: [{ set, col }] } */
    function render(s) {
      gl.viewport(0, 0, W, H);
      gl.clearColor(s.bg[0], s.bg[1], s.bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const vp = camera(s);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const set = (pr, it) => { gl.uniformMatrix4fv(pr.u.model, false, it.m || M.I); gl.uniform3fv(pr.u.lo, it.mesh.lo); gl.uniform1f(pr.u.sz, it.mesh.sz); gl.uniform3fv(pr.u.off, it.off || [0, 0, 0]); };
      const pass = (list) => {
        gl.useProgram(F.p); gl.uniformMatrix4fv(F.u.vp, false, vp); gl.uniform4f(F.u.col, s.bg[0], s.bg[1], s.bg[2], 1);
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
        gl.uniform3fv(F.u.eye, s.eye); gl.uniform3f(F.u.cdir, s.eye[0] - s.target[0], s.eye[1] - s.target[1], s.eye[2] - s.target[2]);
        for (const it of list) if (it.solid) {
          set(F, it); gl.bindVertexArray(it.mesh.fv);
          const w = it.wash || 0, wc = s.wash || [0.3, 0.38, 0.72];
          gl.uniform4f(F.u.wash, wc[0], wc[1], wc[2], w * (it.col[3] > 0 ? Math.min(1, it.col[3] / 0.88) : 0)); gl.uniform1f(F.u.seed, it.seed || 0);
          gl.uniform1f(F.u.base, it.base || 0); gl.uniform1i(F.u.mode, it.mcol ? 1 : 0); if (it.mcol) gl.uniform3fv(F.u.mcol, it.mcol);
          gl.drawElements(gl.TRIANGLES, it.mesh.in, it.mesh.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
        }
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.useProgram(E.p); gl.uniformMatrix4fv(E.u.vp, false, vp); gl.uniform3fv(E.u.eye, s.eye); gl.uniform1f(E.u.crease, s.crease ?? 0.82);
        const sk = list.filter((it) => it.sketch && it.col[3] > 0.003);
        if (sk.length) {
          gl.useProgram(SK.p); gl.uniformMatrix4fv(SK.u.vp, false, vp); gl.uniform3fv(SK.u.eye, s.eye);
          gl.uniform2f(SK.u.px, 2 / W, 2 / H); gl.uniform1f(SK.u.pscale, (H / 2) / Math.tan(s.fov / 2)); gl.uniform1f(SK.u.wmin, (s.dpr || 1) * 0.55); gl.uniform1f(SK.u.wbase, (s.dpr || 1) * 2.1);
          gl.depthMask(false);
          for (const it of sk) {
            gl.uniform1f(SK.u.silW, it.silW || 1); gl.uniform3fv(SK.u.silCol, s.silCol || [0, 0, 0]); gl.uniform1f(SK.u.silMix, it.silW ? 1 : 0);
            set(SK, it); gl.uniform1f(SK.u.crease, it.crease ?? it.mesh.crease ?? s.crease ?? 0.82); gl.uniform1f(SK.u.seed, it.seed || 0); gl.uniform1f(SK.u.wbase, (s.dpr || 1) * 2.1 * (it.w || 1));
            gl.bindVertexArray(it.mesh.sv);
            if (it.xray) { // construction lines: the far side of the body shows through, lighter
              gl.disable(gl.DEPTH_TEST);
              gl.uniform4f(SK.u.col, it.col[0], it.col[1], it.col[2], it.col[3] * it.xray);
              gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, it.mesh.en / 2);
              gl.enable(gl.DEPTH_TEST);
            }
            gl.uniform4fv(SK.u.col, it.col); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, it.mesh.en / 2);
          }
          gl.depthMask(true);
          gl.useProgram(E.p);
        }
        for (const it of list) if (it.col[3] > 0.003 && !it.sketch) {
          set(E, it); gl.uniform1f(E.u.crease, it.crease ?? it.mesh.crease ?? s.crease ?? 0.82); gl.uniform4fv(E.u.col, it.col); gl.bindVertexArray(it.mesh.ev); gl.drawArrays(gl.LINES, 0, it.mesh.en);
        }
      };
      const items = s.items.filter((it) => it.col[3] > 0.003);
      if (s.shadow && s.shadow.a > 0.003) {
        // the speaker's shadow on the floor: its surfaces flattened onto the floor along the light
        const L = s.shadow.L, Fy = s.shadow.y;
        const S = [1, 0, 0, 0, -L[0] / L[1], 0, -L[2] / L[1], 0, 0, 0, 1, 0, (L[0] * Fy) / L[1], Fy, (L[2] * Fy) / L[1], 1];
        gl.useProgram(F.p); gl.uniformMatrix4fv(F.u.vp, false, vp); gl.uniform4f(F.u.col, s.bg[0], s.bg[1], s.bg[2], 1); gl.uniform3fv(F.u.eye, s.eye);
        gl.uniform1i(F.u.mode, 2); gl.uniform4f(F.u.wash, 0, 0, 0, s.shadow.a);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
        for (const it of items) if (it.shadow) {
          gl.uniformMatrix4fv(F.u.model, false, M.mul(S, it.m || M.I)); gl.uniform3fv(F.u.lo, it.mesh.lo); gl.uniform1f(F.u.sz, it.mesh.sz); gl.uniform3fv(F.u.off, it.off || [0, 0, 0]);
          gl.bindVertexArray(it.mesh.fv); gl.drawElements(gl.TRIANGLES, it.mesh.in, it.mesh.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
        }
        gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      }
      pass(items.filter((it) => !it.top));
      if (s.lines && s.lines.length) {
        gl.useProgram(Wp.p); gl.uniformMatrix4fv(Wp.u.vp, false, vp);
        for (const l of s.lines) if (l.col[3] > 0.003) {
          if (l.over) gl.disable(gl.DEPTH_TEST);
          gl.uniform4fv(Wp.u.col, l.col); gl.bindVertexArray(l.set.v); gl.drawArrays(gl.LINES, 0, l.set.n);
          if (l.over) gl.enable(gl.DEPTH_TEST);
        }
      }
      const top = items.filter((it) => it.top);
      if (top.length) { gl.clear(gl.DEPTH_BUFFER_BIT); pass(top); }
      gl.bindVertexArray(null);
      return vp;
    }
    return { gl, parts, size, render, mesh, lines, dynLines, camera, M };
  }
  return { create, M };
})();
