/* Ground Sound I — realistic renderer (WebGL2). Used by assets/film-lines.js for the first half of the product film;
   from "Leveled listening" on, the film fades to the marker sketch (assets/gs1-lines.js).
   The studio is a handful of softboxes worked out in the shader, so reflections stay sharp without any textures.
   assets/model/gs1-real.bin holds, per point: position, smooth normal and two baked light values (parts together / parts
   lifted apart), plus the soft shadow on the floor. */
window.GS1Real = (() => {
  const VS = `#version 300 es
  in vec3 p; in vec2 ao; in vec3 n;
  uniform mat4 vp; uniform vec3 lo; uniform float sz; uniform vec3 off;
  out vec3 vW; out vec3 vO; centroid out vec3 vN; centroid out vec2 vA;
  void main(){ vO = lo + (p + 32767.0) / 65534.0 * sz; vW = vO + off; vN = n; vA = ao; gl_Position = vp * vec4(vW, 1.0); }`;
  const COMMON = `
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // one softbox: how much of it a reflection in direction d sees, blurred by the surface's roughness
  float soft(vec3 d, vec3 c, vec2 h, float r){
    c = normalize(c); vec3 u = normalize(cross(abs(c.y) > 0.95 ? vec3(1,0,0) : vec3(0,1,0), c)), v = cross(c, u);
    float k = dot(d, c); if (k < 0.02) return 0.0;
    vec2 q = abs(vec2(dot(d, u), dot(d, v)) / k), e = vec2(0.03 + 1.1 * r);
    vec2 s = 1.0 - smoothstep(h - e, h + e, q); return s.x * s.y; }
  vec3 env(vec3 d, float r){
    float up = smoothstep(-0.25, 0.9, d.y);
    vec3 c = mix(vec3(0.30, 0.295, 0.28), vec3(0.16, 0.17, 0.18), up);            // the room: pale floor, dim ceiling
    c += vec3(0.42, 0.42, 0.41) * exp(-pow((d.y - 0.02) / (0.10 + r * 0.5), 2.0));  // the paper sweep's horizon
    c += vec3(5.2, 5.1, 4.9) * soft(d, vec3(0.30, 1.0, 0.22), vec2(0.62, 0.42), r);  // big box overhead
    c += vec3(5.6, 5.7, 5.9) * soft(d, vec3(0.75, 0.42, 1.0), vec2(0.20, 0.75), r);  // tall strip, front left
    c += vec3(2.6, 2.6, 2.5) * soft(d, vec3(0.65, 0.25, -1.0), vec2(0.13, 0.65), r); // slim strip, front right
    c += vec3(3.4, 3.5, 3.7) * soft(d, vec3(-1.0, 0.5, 0.5), vec2(0.40, 0.40), r);   // back light
    return c; }
  vec3 lamb(vec3 n){ // the same lights, falling on a matt surface
    float a = 0.5 + 0.5 * n.y;
    vec3 c = mix(vec3(0.34, 0.33, 0.31), vec3(0.50, 0.51, 0.52), a);
    c += vec3(1.55, 1.5, 1.45) * max(0.0, dot(n, normalize(vec3(0.30, 1.0, 0.22))) * 0.85 + 0.15);
    c += vec3(0.95, 0.97, 1.0) * max(0.0, dot(n, normalize(vec3(0.75, 0.42, 1.0))) * 0.9 + 0.1);
    c += vec3(0.34) * max(0.0, dot(n, normalize(vec3(0.65, 0.25, -1.0))));
    c += vec3(0.55, 0.57, 0.6) * max(0.0, dot(n, normalize(vec3(-1.0, 0.5, 0.5))));
    return c * 0.5; }
  vec3 film(vec3 x){ x *= 0.95; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); // filmic curve, then sRGB
    x = clamp(x, 0.0, 1.0); return mix(12.92 * x, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x)); }`;
  const FS = `#version 300 es
  precision highp float;` + COMMON + `
  uniform vec3 eye; uniform int mat; uniform float lift; uniform float alpha; uniform vec2 axis;
  in vec3 vW; in vec3 vO; centroid in vec3 vN; centroid in vec2 vA; out vec4 o;
  void main(){
    vec3 n = normalize(vN), V = normalize(eye - vW);
    if (dot(n, V) < 0.0 && dot(normalize(cross(dFdx(vW), dFdy(vW))), V) < 0.0) n = -n;
    n = normalize(n + V * max(0.0, 0.03 - dot(n, V)));                         // never lean away from the eye: no bright specks on outlines
    float ao = mix(vA.x, vA.y, lift);
    vec3 alb = vec3(0.02), f0 = vec3(0.04); float rough = 0.3, coat = 0.0, metal = 0.0, bump = 0.0, bs = 1.0;
    float fw = length(fwidth(vO));                                             // detail fades out before it can shimmer
    if (mat == 0) {        // deep green lacquer over a smooth body: a glossy coat with a little orange peel
      alb = vec3(0.0035, 0.0215, 0.0125) * (0.9 + 0.25 * noise(vO * 0.35)); rough = 0.42; f0 = vec3(0.022); coat = 1.0; bump = 0.0028; bs = 2.6;
    } else if (mat == 1) { // drivers: rubber edge, matt paper cone, smooth dust cap, painted basket
      float r = length(vO.yz - axis), R = axis.y == 0.0 ? 5.0 : 2.7, k = r / R;
      if (k < 0.36) { alb = vec3(0.021); rough = 0.42; f0 = vec3(0.035); }
      else if (k < 0.80) { alb = vec3(0.0125) * (0.75 + 0.5 * noise(vec3(atan(vO.z - axis.y, vO.y - axis.x) * 26.0, k * 34.0, 1.0))); rough = 0.72; bump = 0.010; bs = 11.0; }
      else if (k < 0.93) { alb = vec3(0.010); rough = 0.34; }
      else { alb = vec3(0.006, 0.014, 0.010); rough = 0.36; coat = 1.0; }
    } else if (mat == 2) { // machined aluminium
      metal = 1.0; f0 = vec3(0.78, 0.785, 0.80); alb = vec3(0.0); rough = 0.30; bump = 0.02; bs = 7.0;
    } else if (mat == 3) { // the back plate: satin, warm white
      alb = vec3(0.60, 0.595, 0.57); rough = 0.45; bump = 0.006; bs = 6.0;
      if (fract(vO.y) < 0.0) alb *= 1.0;
    } else if (mat == 4) { // black plastic: knobs, plugs, cable
      alb = vec3(0.016); rough = 0.36;
    } else {               // pine beams: rings along the length, a little pore noise
      vec3 q = vec3(vO.x * 0.05, vO.y * 0.9 + 0.5, vO.z * 0.9 + 0.35);
      float w = length(q.yz + 0.35 * vec2(noise(vec3(vO.x * 0.12, 1.0, axis.x)), noise(vec3(vO.x * 0.12, 5.0, axis.x)))) * 4.2;
      float ring = smoothstep(0.15, 0.9, fract(w)) * (1.0 - smoothstep(0.92, 1.0, fract(w)));
      float pore = noise(vec3(vO.x * 1.2, vO.y * 26.0, vO.z * 26.0));
      alb = mix(vec3(0.62, 0.39, 0.19), vec3(0.44, 0.235, 0.095), ring * 0.55 + pore * 0.22); rough = 0.6; bump = 0.03; bs = 6.0;
    }
    float fade = 1.0 - smoothstep(0.10, 0.45, fw * bs);
    if (bump > 0.0 && fade > 0.0) { // small surface relief (what a normal map would carry), worked out from noise
      vec3 q = vO * bs; float e = 0.12, c0 = noise(q);
      vec3 g = vec3(noise(q + vec3(e,0,0)) - c0, noise(q + vec3(0,e,0)) - c0, noise(q + vec3(0,0,e)) - c0) / e;
      n = normalize(n - (g - n * dot(g, n)) * bump * 2.0 * fade); }
    vec3 dn = fwidth(n); float var = min(0.18, dot(dn, dn) * 0.35);             // rounder edges get softer glints, not sparkle
    float nv = max(dot(n, V), 1e-3); vec3 R = reflect(-V, n);
    float so = clamp(pow(nv + ao, exp2(-16.0 * rough - 1.0)) - 1.0 + ao, 0.0, 1.0);
    // a reflection pointing at the floor sees the speaker's own shadow there
    float low = smoothstep(9.0, 0.0, vW.y + 7.9) * smoothstep(0.0, -0.5, R.y); 
    vec3 F = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
    vec3 col = alb * lamb(n) * ao * (0.55 + 0.45 * ao) * (1.0 - metal);
    col += env(R, sqrt(rough * rough + var)) * F * so * (1.0 - 0.6 * low) * (metal > 0.5 ? 0.62 : 0.8);
    if (coat > 0.0) { float Fc = coat * (0.04 + 0.96 * pow(1.0 - nv, 5.0));
      col = col * (1.0 - Fc) + env(R, sqrt(0.005 + var)) * Fc * so * (1.0 - 0.65 * low); }
    o = vec4(film(col), alpha);
  }`;
  // the floor: the paper colour, darkened by the baked shadow; it melts into the page's own background
  const VS_F = `#version 300 es
  in vec2 p; uniform mat4 vp; uniform float y; uniform float r; out vec2 vU; out vec2 vP;
  void main(){ vU = p * 0.5 + 0.5; vP = p; gl_Position = vp * vec4(p.x * r, y, p.y * r, 1.0); }`;
  const FS_F = `#version 300 es
  precision highp float; uniform sampler2D sh; uniform float lift; uniform vec3 bg; uniform float alpha; in vec2 vU; in vec2 vP; out vec4 o;
  void main(){ vec2 s = texture(sh, vU).rg; float a = mix(s.x, s.y, lift); a = a + (1.0 - a) * smoothstep(0.55, 1.0, length(vP));
    float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    vec3 c = bg * mix(vec3(0.16, 0.15, 0.15), vec3(1.0), pow(clamp(a, 0.0, 1.0), 0.95)); o = vec4(c + g * 0.006 * (1.0 - a), alpha); }`;

  function prog(gl, vs, fs, attrs, names) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  }
  // part -> material, and the axis (y, z) the drivers are round about
  const MAT = { housing: 0, podL: 0, podR: 0, horn: 0, lab12: 1, midL: 1, midR: 1, hornStand: 2, standL: 2, standR: 2, hornDriver: 4, hornCover: 4,
    connectors: 2, plugs: 4, wire: 4, plate: 3, knob: 4, beams: 5 };
  const AXIS = { lab12: [0, 0], midL: [9.2, 9.17], midR: [9.2, -9.17] };

  async function create(canvas, url, onProgress) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return null;
    const res = await fetch(url); if (!res.ok) throw new Error(res.status);
    let buf;
    const total = +res.headers.get("content-length") || 0;
    if (onProgress && res.body && total) {
      const rd = res.body.getReader(), chunks = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onProgress(Math.min(1, got / total)); }
      const all = new Uint8Array(got); let at = 0; for (const c of chunks) { all.set(c, at); at += c.length; } buf = all.buffer;
    } else buf = await res.arrayBuffer();
    const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl;
    const P = prog(gl, VS, FS, ["p", "ao", "n"], ["vp", "lo", "sz", "off", "eye", "mat", "lift", "alpha", "axis"]);
    const Fl = prog(gl, VS_F, FS_F, ["p"], ["vp", "y", "r", "sh", "lift", "bg", "alpha"]);
    const parts = head.parts.map((pt) => {
      const va = gl.createVertexArray(); gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, base + pt.v, pt.vn * 12), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 12, 6);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, base + pt.i, pt.n * (pt.big ? 4 : 2)), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { id: pt.id, va, n: pt.n, big: pt.big, mat: MAT[pt.id] ?? 4, axis: AXIS[pt.id] || [0, 0] };
    });
    const fv = gl.createVertexArray(); gl.bindVertexArray(fv);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.bindVertexArray(null);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, head.floor.s, head.floor.s, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(buf, base + head.floor.o, head.floor.s * head.floor.s * 2));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    let W = 1, H = 1;
    /* Smooth edges. Every frame is drawn into a buffer with several samples per pixel and then averaged down. When the film
       rests, refine() draws the same frame again and again, each time shifted by a fraction of a pixel, and shows the mean. */
    const deep = !!gl.getExtension("EXT_color_buffer_float"), REST = 16, most = gl.getParameter(gl.MAX_SAMPLES);
    const Pr = prog(gl, `#version 300 es
  in vec2 p; out vec2 u; void main(){ u = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`, `#version 300 es
  precision highp float; uniform sampler2D a; in vec2 u; out vec4 o; void main(){ o = vec4(texture(a, u).rgb, 1.0); }`, ["p"], ["a"]);
    const fb = { many: gl.createFramebuffer(), one: gl.createFramebuffer(), sum: gl.createFramebuffer() }, rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], tex = [gl.createTexture(), gl.createTexture()];
    let bw = 0, bh = 0, shown = 0, held = null;
    function buffers() {
      if (bw === W && bh === H) return; bw = W; bh = H;
      const n = Math.min(most, W * H > 3e6 ? 4 : 8);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.many);
      [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([k, at], i) => {
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, k, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, rb[i]); });
      [["one", gl.RGBA8, gl.UNSIGNED_BYTE], ["sum", gl.RGBA16F, gl.HALF_FLOAT]].forEach(([k, inner, type], i) => {
        if (i && !deep) return;
        gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, inner, W, H, 0, gl.RGBA, type, null);
        for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb[k]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[i], 0); });
    }
    function copy(t, to) { // lay one finished picture over another buffer, or on the screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(Pr.p); gl.uniform1i(Pr.u.a, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(fv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
    }
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    function frame(s, i) {
      buffers(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.many);
      if (i) { const x = (halton(i, 2) - 0.5) * 2 / W, y = (halton(i, 3) - 0.5) * 2 / H, m = Float32Array.from(s.vp); for (let c = 0; c < 16; c += 4) { m[c] += x * m[c + 3]; m[c + 1] += y * m[c + 3]; } s = { ...s, vp: m }; }
      scene(s);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.one); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    function render(s) { frame(s, 0); copy(tex[0], null); held = s; shown = 1; }
    function refine() { // true while there is more to gain
      if (!held || !deep || shown >= REST) return false;
      if (shown === 1) copy(tex[0], fb.sum); // the frame on screen is the first of the set
      frame(held, shown); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (shown + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); copy(tex[0], fb.sum); gl.disable(gl.BLEND);
      shown++; copy(tex[1], null); return shown < REST;
    }
    /* s: { vp, eye, bg, lift (0 together … 1 lifted apart), off: { part: [x,y,z] } } */
    function scene(s) {
      gl.viewport(0, 0, W, H); gl.clearColor(s.bg[0], s.bg[1], s.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(Fl.p); gl.uniformMatrix4fv(Fl.u.vp, false, s.vp); gl.uniform1f(Fl.u.y, head.floor.y); gl.uniform1f(Fl.u.r, head.floor.r);
      gl.uniform1f(Fl.u.lift, s.lift || 0); gl.uniform3fv(Fl.u.bg, s.bg); gl.uniform1f(Fl.u.alpha, 1); gl.uniform1i(Fl.u.sh, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.bindVertexArray(fv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.vp, false, s.vp); gl.uniform3fv(P.u.lo, head.lo); gl.uniform1f(P.u.sz, head.size); gl.uniform3fv(P.u.eye, s.eye);
      gl.uniform1f(P.u.lift, s.lift || 0); gl.uniform1f(P.u.alpha, 1);
      for (const pt of parts) {
        gl.uniform3fv(P.u.off, (s.off && s.off[{ coreL: "podL", coreR: "podR" }[pt.id] || pt.id]) || [0, 0, 0]); gl.uniform1i(P.u.mat, pt.mat); gl.uniform2fv(P.u.axis, pt.axis);
        gl.bindVertexArray(pt.va); gl.drawElements(gl.TRIANGLES, pt.n, pt.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
      }
      gl.bindVertexArray(null);
    }
    return { gl, render, refine, size(w, h) { W = w; H = h; held = null; if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; } };
  }
  return { create };
})();
