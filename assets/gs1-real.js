/* Ground Sound I — realistic renderer (WebGL2). Used by assets/film-lines.js for the first half of the product film;
   at "Leveled listening" its surface breaks into Voronoi pieces and the marker sketch (assets/gs1-lines.js) shows underneath.
   How one frame is made:
     1. shadow map    the speaker seen from the beam of light (only redrawn when parts move)
     2. scene         speaker and dust (instanced), several samples per pixel. Colour is stored
                      finished; alpha holds "is it the speaker" plus how far above white the light is (the HDR part)
     3. light shafts  marched through the air at reduced size, cut off by the shadow map
     4. bloom         made from the HDR part only
     5. finish        motion blur while scrolling, then shafts and bloom on top
   assets/model/gs1-real.bin: points (position, normal, two baked light values, Voronoi piece), floor shadow, the studio
   HDRI in six blurred sizes, and the displacement map. Built by tools/dec27/bake.py and upgrade.py (site-tools branch). */
window.GS1Real = (() => {
  const CELLS = 72;
  // displacement: how far the surface is pushed at a point. The same map also bends the light in the fragment shader.
  const DISP = `
  uniform sampler2D dm; uniform int mat; uniform vec2 axis;
  vec2 woodUV(vec3 q, vec3 n){ return vec2(q.x * 0.055, (abs(n.y) > 0.6 ? q.z : abs(n.z) > 0.6 ? q.y : q.y) * 0.21 + (abs(n.x) > 0.6 ? q.z * 0.37 : 0.0)); }
  float rib(float k){ return smoothstep(0.38, 0.43, k) * (1.0 - smoothstep(0.71, 0.76, k)); }`;
  const VS = `#version 300 es
  precision highp float; precision highp sampler2D;
  layout(location=0) in vec3 p; layout(location=1) in vec2 ao; layout(location=2) in vec3 n; layout(location=3) in float cell;
  uniform mat4 vp; uniform vec3 lo; uniform float sz; uniform vec3 off; uniform float frac; uniform vec3 seeds[${CELLS}]; uniform float wh;` + DISP + `
  out vec3 vW; out vec3 vO; centroid out vec3 vN; centroid out vec2 vA; out float vK; invariant gl_Position;
  vec3 turn(vec3 v, vec3 a, float t){ float c = cos(t), s = sin(t); return v * c + cross(a, v) * s + a * dot(a, v) * (1.0 - c); }
  void main(){
    vec3 q = lo + (p + 32767.0) / 65534.0 * sz; vO = q; vec3 N = n; vec2 A = ao; vK = 0.0;
    if (mat == 5) { // beams: sawn grain, pressed inward; still at the corners so the faces stay joined
      vec3 e = min(abs(q - vec3(-6.35, -7.91, q.z > 0.0 ? 6.2 : -8.2)), abs(q - vec3(8.15, -6.01, q.z > 0.0 ? 8.2 : -6.2)));
      vec3 m = mix(e, vec3(1.0), step(0.5, abs(n))); q -= n * 0.075 * textureLod(dm, woodUV(q, n), 1.0).r * smoothstep(0.02, 0.22, min(m.x, min(m.y, m.z)));
    } else if (mat == 1) { // cones: paper pulp, pushed along the driver's axis
      float R = axis.y == 0.0 ? 5.0 : 2.7, k = length(q.yz - axis) / R; float a = rib(k);
      q.x += a * (0.055 * (textureLod(dm, q.yz * 0.23, 1.0).g - 0.5)); }
    if (frac > 0.0) {
      if (cell > 254.5) q = mix(q, vec3(0.3, 2.0, 0.0), smoothstep(0.0, 0.12, frac));     // the dark lining is only there to back up closed gaps
      else { vec3 c = seeds[int(cell)]; float h = fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.5), h2 = fract(h * 91.7);
        float w = 0.36 * h + 0.24 * clamp((12.0 - c.y) / 18.0, 0.0, 1.0), k = clamp((frac * 1.55 - w) / 0.95, 0.0, 1.0); vK = k;
        vec3 ax = normalize(vec3(h - 0.5, h2 - 0.5, fract(h * 17.3) - 0.5) + 1e-3), out_ = normalize(c - vec3(0.3, 2.5, 0.0) + vec3(0.8, 0.0, 0.0));
        float t = k * k * (2.2 + 3.0 * h2), s = 1.0 - smoothstep(0.55, 1.0, k);
        q = c + turn(q - c, ax, t) * s * (1.0 - 0.035 * smoothstep(0.0, 0.06, k)) + out_ * (k * 3.0 + k * k * (9.0 + 8.0 * h)) + vec3(0.0, k * 3.0 - k * k * 13.0, 0.0); N = turn(n, ax, t); A = mix(ao, vec2(0.9), smoothstep(0.0, 0.5, k)); } }
    vW = q + off; vN = N; vA = A; gl_Position = vp * vec4(vW, 1.0); }`;
  // the beam: a lamp up behind the speaker, through slats like a shoji's. sun(): how much of it reaches a point
  const BEAM = `
  uniform mat4 lvp; uniform highp sampler2DShadow sm;
  const vec3 LD = vec3(-0.4850, 0.7600, 0.4327);
  float slats(vec3 w){ vec3 u = normalize(cross(LD, vec3(0.35, 0.0, 1.0))), v = cross(LD, u); float a = dot(w - vec3(0.0, 2.0, 0.0), u), b = dot(w - vec3(0.0, 2.0, 0.0), v);
    float s = fract(a / 8.6 + 0.30); s = smoothstep(0.0, 0.16, s) * (1.0 - smoothstep(0.62, 0.80, s));
    return s * smoothstep(30.0, 17.0, abs(a)) * smoothstep(34.0, 20.0, abs(b)); }
  float lit(vec3 w){ vec4 q = lvp * vec4(w, 1.0); vec3 c = q.xyz * 0.5 + 0.5; return texture(sm, vec3(c.xy, c.z - 0.0022)); }
  float litSoft(vec3 w, float r, float j){ float s = 0.0; vec4 q = lvp * vec4(w, 1.0); vec3 c = q.xyz * 0.5 + 0.5; for (int i = 0; i < 4; i++) { float a = 2.39996 * float(i) + j * 6.283, d = sqrt((float(i) + 0.5) / 4.0) * r;
      s += texture(sm, vec3(c.xy + d * vec2(cos(a), sin(a)), c.z - 0.003)); } return s / 4.0; }
  float grain(vec2 p, float f){ return fract(52.9829189 * fract(dot(p + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }`;
  const FILM = `
  vec3 film(vec3 x){ x *= 0.95; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); // filmic curve, then sRGB
    x = clamp(x, 0.0, 1.0); return mix(12.92 * x, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x)); }
  // alpha: 0 = floor and backdrop, 0.5 = speaker, above that the light beyond white (0.75 = 3 over, up to 255)
  float over(vec3 c){ float x = max(0.0, max(c.r, max(c.g, c.b)) - 1.15) / 3.0; return 0.5 + 0.5 * x / (1.0 + x); }`;
  const LIGHT = `
  uniform sampler2D env; uniform vec3 sh[9];
  vec3 hdri(vec3 d, float r){ return textureLod(env, vec2(atan(d.z, d.x) * 0.15915494 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31830989), clamp(r, 0.0, 1.0) * 5.0).rgb; }
  vec3 matt(vec3 n){ // light on a matt surface, from the same HDRI
    return 0.46 * max(vec3(0.0), sh[0] * 0.282095 + 0.488603 * (sh[1] * n.y + sh[2] * n.z + sh[3] * n.x) + 1.092548 * (sh[4] * n.x * n.y + sh[5] * n.y * n.z + sh[7] * n.x * n.z)
      + sh[6] * 0.315392 * (3.0 * n.y * n.y - 1.0) + sh[8] * 0.546274 * (n.x * n.x - n.z * n.z)); }`;
  const FS = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;` + DISP + BEAM + FILM + LIGHT + `
  uniform vec3 eye; uniform float lift, tick; uniform int fine;
  in vec3 vW; in vec3 vO; centroid in vec3 vN; centroid in vec2 vA; in float vK; out vec4 o;
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // bend the normal by the slope of the displacement map; u and v are the map's directions on the surface
  vec3 relief(vec3 n, vec2 uv, vec3 u, vec3 v, float amp, int ch){ float e = 1.0 / 256.0; float c = texture(dm, uv)[ch];
    return normalize(n - (u * (texture(dm, uv + vec2(e, 0.0))[ch] - c) + v * (texture(dm, uv + vec2(0.0, e))[ch] - c)) * amp); }
  // brushed or turned surfaces: the reflection is smeared across the grain (t runs along it)
  vec3 brushed(vec3 n, vec3 V, vec3 t, float r, float spread){ vec3 b = normalize(cross(n, t)), c = vec3(0.0); float w = 0.0;
    int m_ = fine > 0 ? 3 : 1; for (int i = -m_; i <= m_; i++) { float x = float(i) / float(m_) * (fine > 0 ? 1.0 : 0.7), g = exp(-2.2 * x * x); vec3 m = normalize(n + b * x * spread); c += g * hdri(reflect(-V, m), r); w += g; } return c / w; }
  float ggxAniso(vec3 n, vec3 V, vec3 t, float at, float ab){ vec3 h = normalize(V + LD), b = normalize(cross(n, t)); float a = dot(h, t) / at, c = dot(h, b) / ab, d = dot(h, n); float k = a * a + c * c + d * d; return min(40.0, 1.0 / (3.14159 * at * ab * k * k)); }
  void main(){
    vec3 n = normalize(vN), V = normalize(eye - vW);
    if (dot(n, V) < 0.0 && dot(normalize(cross(dFdx(vW), dFdy(vW))), V) < 0.0) n = -n;
    n = normalize(n + V * max(0.0, 0.03 - dot(n, V)));                         // never lean away from the eye: no bright specks on outlines
    vec3 ng = n; float ao = mix(vA.x, vA.y, lift);
    vec3 alb = vec3(0.02), f0 = vec3(0.04), sss = vec3(0.0), T = vec3(0.0); float rough = 0.3, coat = 0.0, metal = 0.0, smear = 0.0;
    if (mat == 0) {        // deep green lacquer: a tinted body under a clear, glossy coat with a little orange peel
      alb = vec3(0.0035, 0.0215, 0.0125) * (0.9 + 0.25 * noise(vO * 0.35)); rough = 0.42; f0 = vec3(0.022); coat = 1.0;
      vec3 a = abs(n); vec2 uv = a.y > a.x && a.y > a.z ? vO.xz : a.x > a.z ? vO.zy : vO.xy; vec3 u = a.y > a.x && a.y > a.z ? vec3(1,0,0) : a.x > a.z ? vec3(0,0,1) : vec3(1,0,0), v = a.y > a.x && a.y > a.z ? vec3(0,0,1) : vec3(0,1,0);
      n = relief(n, uv * 0.42, u, v, 0.012, 2);
    } else if (mat == 1) { // drivers: rubber edge, paper cone, smooth dust cap, painted basket
      vec2 d = vO.yz - axis; float r = length(d), R = axis.y == 0.0 ? 5.0 : 2.7, k = r / R; vec3 rd = vec3(0.0, d / max(r, 1e-3)); T = vec3(0.0, -rd.z, rd.y);
      if (k < 0.36) { alb = vec3(0.021); rough = 0.40; f0 = vec3(0.035); smear = 0.16; }
      else if (k < 0.80) { alb = vec3(0.0135) * (0.6 + 0.8 * texture(dm, vO.yz * 0.23).g); rough = 0.50; f0 = vec3(0.045); smear = 0.42; float a = rib(k);
        n = relief(n, vO.yz * 0.23, vec3(0,1,0), vec3(0,0,1), 0.40 * a, 1); }
      else if (k < 0.93) { alb = vec3(0.012); rough = 0.36; sss = vec3(0.0035, 0.0022, 0.0018); }
      else { alb = vec3(0.006, 0.014, 0.010); rough = 0.36; coat = 1.0; }
    } else if (mat == 2) { // aluminium, brushed lengthways
      metal = 1.0; f0 = vec3(0.80, 0.805, 0.82); alb = vec3(0.0); rough = 0.24; smear = 0.34; T = normalize(vec3(1.0, 0.02, 0.0) - n * dot(n, vec3(1.0, 0.02, 0.0)) + vec3(0.0, 0.0, 1e-3));
      n = relief(n, vec2(vO.x * 0.12, (vO.y + vO.z) * 1.3), vec3(0.0), normalize(cross(n, T)), 0.10, 0);
    } else if (mat == 3) { // the back plate: satin, warm white, slightly see-through at its edges
      alb = vec3(0.60, 0.595, 0.57); rough = 0.45; sss = vec3(0.30, 0.26, 0.20);
    } else if (mat == 4) { // black plastic: knobs, plugs, cable
      alb = vec3(0.016); rough = 0.36;
    } else if (mat == 5) { // pine beams: growth rings along the length, sawn grain from the displacement map, light sinking in
      vec3 q = vec3(vO.x * 0.05, vO.y * 0.9 + 0.5, vO.z * 0.9 + 0.35);
      float w = length(q.yz + 0.35 * vec2(noise(vec3(vO.x * 0.12, 1.0, axis.x)), noise(vec3(vO.x * 0.12, 5.0, axis.x)))) * 4.2;
      float ring = smoothstep(0.15, 0.9, fract(w)) * (1.0 - smoothstep(0.92, 1.0, fract(w))); vec2 uv = woodUV(vO, n); float g = texture(dm, uv).r;
      alb = mix(vec3(0.60, 0.385, 0.195), vec3(0.42, 0.225, 0.09), ring * 0.5 + (g - 0.3) * 0.55); rough = 0.62; sss = vec3(0.30, 0.10, 0.025);
      n = relief(n, uv, abs(n.x) > 0.6 ? vec3(0.0) : vec3(1,0,0), abs(n.y) > 0.6 ? vec3(0,0,1) : vec3(0,1,0), 0.9, 0);
    }
    vec3 dn = fwidth(n); float var = min(0.18, dot(dn, dn) * 0.35);             // rounder edges get softer glints, not sparkle
    float nv = max(dot(n, V), 1e-3); vec3 R = reflect(-V, n);
    float so = clamp(pow(nv + ao, exp2(-16.0 * rough - 1.0)) - 1.0 + ao, 0.0, 1.0);
    float low = smoothstep(9.0, 0.0, vW.y + 7.9) * smoothstep(0.0, -0.5, R.y);  // a reflection pointing at the floor sees the speaker's own shadow there
    vec3 F = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
    float jit = grain(gl_FragCoord.xy, tick), nl = dot(n, LD), sl = slats(vW), sunv = sl > 0.003 && nl > 0.0 ? sl * litSoft(vW + ng * 0.12, 0.004, jit) : 0.0; const vec3 SUN = vec3(3.0, 2.75, 2.35);
    vec3 dif = matt(n) * ao * (0.55 + 0.45 * ao) + SUN * sunv * max(0.0, nl);
    vec3 col = alb * dif * (1.0 - metal);
    if (sss.r > 0.0) { // subsurface: red travels furthest, so it wraps round the edge of the light and glows in thin, shaded places
      vec3 wrap = vec3(0.55, 0.28, 0.14), nlw = max(vec3(0.0), (nl + wrap) / ((1.0 + wrap) * (1.0 + wrap))) - max(0.0, nl) * 0.6;
      vec3 deep = matt(normalize(n * 0.35 - V * 0.4 + vec3(0.0, 0.5, 0.0))) * pow(vec3(ao), vec3(0.45, 0.8, 1.2)) * (0.35 + 0.65 * pow(1.0 - nv, 2.0));
      float back = pow(max(0.0, dot(-V, normalize(LD + n * 0.4))), 3.0); 
      col += sss * (deep + SUN * sl * litSoft(vW + LD * 1.2, 0.012, jit) * (max(nlw, vec3(0.0)) + back)); }
    float r1 = sqrt(rough * rough + var); vec3 env_ = smear > 0.0 ? brushed(n, V, T, r1, smear) : hdri(R, r1);
    col += env_ * F * so * (1.0 - 0.6 * low) * (metal > 0.5 ? 0.85 : smear > 0.0 ? 0.5 : 0.62);
    if (sunv > 0.0 && nl > 0.0) { float s = smear > 0.0 ? ggxAniso(n, V, T, max(0.05, rough * rough * 0.5), max(0.09, rough * rough + smear * 0.5)) : ggxAniso(n, V, normalize(cross(n, vec3(0.31, 0.9, 0.2))), rough * rough, rough * rough); col += SUN * sunv * nl * F * s * 0.25; }
    if (coat > 0.0) { float Fc = coat * (0.04 + 0.96 * pow(1.0 - nv, 5.0));
      col = col * (1.0 - Fc) + hdri(R, sqrt(0.012 + var)) * 0.9 * Fc * so * (1.0 - 0.65 * low);
      if (sunv > 0.0 && nl > 0.0) col += SUN * sunv * nl * Fc * 0.25 * ggxAniso(n, V, normalize(cross(n, vec3(0.31, 0.9, 0.2))), 0.075 + var, 0.075 + var); }
    o = vec4(film(col), over(col));
  }`;
  const VS_D = `#version 300 es
  precision highp float; precision highp sampler2D; layout(location=0) in vec2 p; layout(location=4) in vec4 at; uniform mat4 vp; uniform vec2 px; uniform float when;` + BEAM + `
  out vec2 u; out float k; void main(){ vec3 w = at.xyz + vec3(sin(when * 0.31 + at.w * 40.0), sin(when * 0.23 + at.w * 70.0), cos(when * 0.27 + at.w * 55.0)) * 1.4; u = p; k = slats(w) * lit(w); vec4 c = vp * vec4(w, 1.0);
    float s = (0.045 + 0.06 * at.w) * (1.0 + 2.5 * step(0.93, fract(at.w * 13.7))); k *= (0.35 + 0.65 * fract(at.w * 7.7)) / (1.0 + 1.2 * step(0.93, fract(at.w * 13.7))); gl_Position = vec4(c.xy + p * s * px, c.zw); }`;
  const FS_D = `#version 300 es
  precision highp float; in vec2 u; in float k; uniform float al; out vec4 o; void main(){ float d = 1.0 - smoothstep(0.1, 1.0, length(u)); o = vec4(vec3(1.0, 0.97, 0.9) * d * k * 0.55 * al, 0.0); }`;
  const VS_S = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; uniform mat4 vp; uniform vec3 lo, off; uniform float sz; void main(){ gl_Position = vp * vec4(lo + (p + 32767.0) / 65534.0 * sz + off, 1.0); }`;
  const FS_S = `#version 300 es
  precision mediump float; void main(){}`;
  const VS_Q = `#version 300 es
  layout(location=0) in vec2 p; out vec2 u; void main(){ u = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  // the backdrop: studio paper, a little darker than the page so that light can be seen on it, brightest behind the speaker
  const FS_B = `#version 300 es
  precision highp float; in vec2 u; uniform vec3 bg; uniform vec2 mid; uniform float asp; out vec4 o;
  void main(){ vec2 d = (u - mid) * vec2(min(asp, 1.8), 1.0); float g = exp(-dot(d, d) * 1.5); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    o = vec4(bg * mix(vec3(0.735, 0.733, 0.735), vec3(0.905, 0.903, 0.898), g) + n * 0.008, 0.0); }`;
  // the floor multiplies the backdrop: baked soft shadow, the slats of light, and the speaker's shadow in them (0.5 = unchanged)
  const VS_F = `#version 300 es
  precision highp float; layout(location=0) in vec2 p; uniform mat4 vp; uniform float y, r; out vec2 vP; out vec3 vW; void main(){ vP = p; vW = vec3(p.x * r * 1.7, y, p.y * r * 1.7); gl_Position = vp * vec4(vW, 1.0); }`;
  const FS_F = `#version 300 es
  precision highp float; precision highp sampler2D;` + BEAM + `
  uniform sampler2D sh; uniform float lift, tick; in vec2 vP; in vec3 vW; out vec4 o;
  void main(){ vec2 q = vP * 1.7; vec2 s = texture(sh, clamp(q * 0.5 + 0.5, 0.0, 1.0)).rg; float a = mix(s.x, s.y, lift); a = a + (1.0 - a) * smoothstep(0.55, 1.0, length(q));
    float l = slats(vW) * litSoft(vW, 0.010, grain(gl_FragCoord.xy, tick)) * smoothstep(1.0, 0.55, length(vP));
    vec3 c = mix(vec3(0.15, 0.14, 0.145), vec3(1.0), pow(clamp(a, 0.0, 1.0), 0.95)); c = c * (1.0 + l * vec3(0.20, 0.185, 0.155)) + l * 0.05; o = vec4(c * 0.5, 0.0); }`;
  // light in the air: walk along each line of sight and add up what the beam lights there
  const FS_V = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 u; uniform sampler2D dp; uniform mat4 inv; uniform vec3 eye; uniform float tick, y; uniform int steps; out vec4 o;` + BEAM + `
  void main(){ float z = texture(dp, u).r; vec4 q = inv * vec4(u * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 d = q.xyz / q.w - eye; float far = length(d); d /= far;
    vec3 c = eye - vec3(0.0, 6.0, 0.0); float b = dot(c, d), h = b * b - dot(c, c) + 38.0 * 38.0; if (h <= 0.0) { o = vec4(0.0); return; } h = sqrt(h);
    float t0 = max(0.0, -b - h), t1 = min(far, -b + h); if (d.y < -1e-4) t1 = min(t1, (y - eye.y) / d.y); if (t1 <= t0) { o = vec4(0.0); return; }
    float dt = (t1 - t0) / float(steps), t = t0 + dt * grain(gl_FragCoord.xy, tick), s = 0.0;
    for (int i = 0; i < steps; i++) { vec3 w = eye + d * t; float k = slats(w); if (k > 0.004) s += k * lit(w) * (0.55 + 0.45 * smoothstep(-8.0, 26.0, w.y)); t += dt; }
    o = vec4(vec3(1.0 - exp(-s * dt * 0.028)), 1.0); }`;
  // bloom: the light beyond white, halved again and again and laid back together
  const FS_H = `#version 300 es
  precision highp float; in vec2 u; uniform sampler2D a; uniform vec2 px; uniform int first; out vec4 o;
  vec3 t(vec2 d){ vec4 c = texture(a, u + d * px); if (first == 0) return c.rgb; float e = max(0.0, c.a * 2.0 - 1.0); return c.rgb * min(12.0, 3.0 * e / max(0.004, 1.0 - e)); }
  void main(){ o = vec4((t(vec2(-1.0, -1.0)) + t(vec2(1.0, -1.0)) + t(vec2(-1.0, 1.0)) + t(vec2(1.0, 1.0))) * 0.25, 1.0); }`;
  const FS_U = `#version 300 es
  precision highp float; in vec2 u; uniform sampler2D a; uniform vec2 px; uniform float k; out vec4 o;
  void main(){ vec3 c = texture(a, u).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 d = i == 0 ? vec2(1,0) : i == 1 ? vec2(-1,0) : i == 2 ? vec2(0,1) : vec2(0,-1); c += texture(a, u + d * px).rgb * 2.0; }
    for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? 1.0 : -1.0, i % 2 == 0 ? 1.0 : -1.0); c += texture(a, u + d * px).rgb; } o = vec4(c / 16.0 * k, 1.0); }`;
  const FS_P = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 u; uniform sampler2D a, dp, vol, blo; uniform mat4 inv, was; uniform float blur, paper; uniform vec2 px; out vec4 o;
  float haze(){ vec2 e = 1.2 / vec2(textureSize(vol, 0)); return texture(vol, u).r * 0.25 + 0.125 * (texture(vol, u + vec2(e.x, 0.0)).r + texture(vol, u - vec2(e.x, 0.0)).r + texture(vol, u + vec2(0.0, e.y)).r + texture(vol, u - vec2(0.0, e.y)).r)
    + 0.0625 * (texture(vol, u + e).r + texture(vol, u - e).r + texture(vol, u + vec2(e.x, -e.y)).r + texture(vol, u + vec2(-e.x, e.y)).r); }
  void main(){ vec4 c = texture(a, u);
    if (blur > 0.0) { // where was this point one picture ago? average along the way it came
      float z = texture(dp, u).r; if (z > 0.9999) z = 0.985; vec4 w = inv * vec4(u * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); w /= w.w; vec4 q = was * w; vec2 v = (u - (q.xy / q.w * 0.5 + 0.5)) * blur, s = v / px; float l = length(s); v *= min(1.0, 46.0 / max(l, 1e-3));
      if (l > 0.7) { float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; vec4 m = vec4(0.0); for (int i = 0; i < 12; i++) m += texture(a, u + v * ((float(i) + 0.5 + j) / 12.0 - 0.5)); c = m / 12.0; } }
    float on = min(1.0, c.a * 2.0), al = max(paper, on), s = haze() * paper * mix(1.0, 0.16, on); vec3 r = c.rgb;
    r += s * vec3(1.0, 0.985, 0.95) * (1.0 - r) * 0.95;
    vec3 b = texture(blo, u).rgb; b = 1.0 - exp(-b * 0.8); r += b * (1.0 - r); al = max(al, max(b.r, b.g) * step(paper, 0.99)); o = vec4(r * al, al); }`;
  const FS_C = `#version 300 es
  precision highp float; uniform sampler2D a; in vec2 u; out vec4 o; void main(){ o = texture(a, u); }`;

  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); p[t] = sh; }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || "") + (gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || "") + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm.replace("[0]", "")] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  // part -> material, and the axis (y, z) the drivers are round about
  const MAT = { housing: 0, podL: 0, podR: 0, horn: 0, lab12: 1, midL: 1, midR: 1, hornStand: 2, standL: 2, standR: 2, hornDriver: 4, hornCover: 4,
    connectors: 2, plugs: 4, wire: 4, plate: 3, knob: 4, beams: 5 };
  const AXIS = { lab12: [0, 0], midL: [9.2, 9.17], midR: [9.2, -9.17] };
  // the lamp's own view, for the shadow map: straight on along LD, wide enough for the lifted parts
  const LD = [-0.4850, 0.7600, 0.4327];
  const lampView = (() => { const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const f = n(LD), r = n(x([0, 1, 0], f)), u = x(f, r), c = [0.5, 4, 0], S = 23, D = 34;
    return new Float32Array([r[0] / S, u[0] / S, -f[0] / D, 0, r[1] / S, u[1] / S, -f[1] / D, 0, r[2] / S, u[2] / S, -f[2] / D, 0, -d(r, c) / S, -d(u, c) / S, d(f, c) / D, 1]); })();
  function invert(m) { const o = new Float32Array(16), a = Array.from(m), inv = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r;
      for (let k = 0; k < 4; k++) { [a[k * 4 + c], a[k * 4 + p]] = [a[k * 4 + p], a[k * 4 + c]]; [inv[k * 4 + c], inv[k * 4 + p]] = [inv[k * 4 + p], inv[k * 4 + c]]; }
      const d = a[c * 4 + c]; for (let k = 0; k < 4; k++) { a[k * 4 + c] /= d; inv[k * 4 + c] /= d; }
      for (let r = 0; r < 4; r++) if (r !== c) { const f = a[c * 4 + r]; for (let k = 0; k < 4; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; inv[k * 4 + r] -= f * inv[k * 4 + c]; } } }
    o.set(inv); return o; }

  async function create(canvas, url, onProgress) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: "high-performance" });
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
    const lite = matchMedia("(pointer: coarse)").matches; // phones and tablets: smaller helpers, same picture
    const G = { body: prog(gl, VS, FS), first: prog(gl, VS, FS_S), dust: prog(gl, VS_D, FS_D), shadow: prog(gl, VS_S, FS_S), back: prog(gl, VS_Q, FS_B), floor: prog(gl, VS_F, FS_F),
      air: prog(gl, VS_Q, FS_V), half: prog(gl, VS_Q, FS_H), up: prog(gl, VS_Q, FS_U), post: prog(gl, VS_Q, FS_P), copy: prog(gl, VS_Q, FS_C) };
    const vbo = (data, loc, size, type, norm, stride, at, div) => { if (data) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); } gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, stride, at); if (div) gl.vertexAttribDivisor(loc, div); };
    const vao = (fn) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fn(); gl.bindVertexArray(null); return v; };
    const parts = head.parts.map((pt) => ({ id: pt.id, n: pt.n, big: pt.big, mat: MAT[pt.id] ?? 4, axis: AXIS[pt.id] || [0, 0], va: vao(() => {
      vbo(new Uint8Array(buf, base + pt.v, pt.vn * 12), 0, 3, gl.SHORT, false, 12, 0); vbo(null, 1, 2, gl.UNSIGNED_BYTE, true, 12, 6); vbo(null, 2, 3, gl.BYTE, true, 12, 8); vbo(null, 3, 1, gl.UNSIGNED_BYTE, false, 12, 11);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, base + pt.i, pt.n * (pt.big ? 4 : 2)), gl.STATIC_DRAW); }) }));
    const quad = vao(() => vbo(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 0, 2, gl.FLOAT, false, 8, 0));
    const DN = lite ? 140 : 320, dd = new Float32Array(DN * 4); { let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < DN; i++) dd.set([-24 + 44 * rn(), -7 + 30 * rn(), -24 + 48 * rn(), rn()], i * 4); }
    const dust = vao(() => { vbo(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 0, 2, gl.FLOAT, false, 8, 0); vbo(dd, 4, 4, gl.FLOAT, false, 16, 0, 1); });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const tex2 = (min, mag, wrapS, wrapT) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, wrapT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const E = gl.CLAMP_TO_EDGE, LI = gl.LINEAR, NE = gl.NEAREST;
    const floorT = tex2(LI, LI, E, E); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, head.floor.s, head.floor.s, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(buf, base + head.floor.o, head.floor.s * head.floor.s * 2));
    const envT = tex2(gl.LINEAR_MIPMAP_LINEAR, LI, gl.REPEAT, E); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, head.env.o.length - 1);
    head.env.o.forEach((o, l) => { const w = head.env.w >> l; gl.texImage2D(gl.TEXTURE_2D, l, gl.RGB9_E5, w, w >> 1, 0, gl.RGB, gl.UNSIGNED_INT_5_9_9_9_REV, new Uint32Array(buf.slice(base + o, base + o + w * (w >> 1) * 4))); });
    const dispT = tex2(gl.LINEAR_MIPMAP_LINEAR, LI, gl.REPEAT, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, head.disp.s, head.disp.s, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(buf, base + head.disp.o, head.disp.s * head.disp.s * 3)); gl.generateMipmap(gl.TEXTURE_2D);
    const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const SM = lite ? 768 : 1024, shadowT = tex2(LI, LI, E, E); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const shadowF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    const SH = new Float32Array(head.env.sh.flat()), SEEDS = new Float32Array(head.cells.flat());

    let W = 1, H = 1;
    /* Smooth edges. Every frame is drawn into a buffer with several samples per pixel and then averaged down. When the film
       rests, refine() draws the same frame again and again, each time shifted by a fraction of a pixel, and shows the mean. */
    const deep = !!gl.getExtension("EXT_color_buffer_float"), REST = 16, most = gl.getParameter(gl.MAX_SAMPLES), HD = deep ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    const many = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], T = {}, BL = 5;
    const target = (k, w, h, [inner, f, type], filt = LI) => { const t = (T[k] ||= { t: tex2(filt, filt, E, E), f: gl.createFramebuffer() }); t.w = Math.max(1, w); t.h = Math.max(1, h); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, t.w, t.h, 0, f, type, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); return t; };
    let bw = 0, bh = 0, shown = 0, held = null, lampKey = "", before = null, ticks = 0;
    function buffers() {
      if (bw === W && bh === H) return; bw = W; bh = H;
      const n = Math.min(most, 4), B8 = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
      gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, many);
      [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([k, at], i) => {
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, k, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, rb[i]); });
      const one = target("one", W, H, B8), dz = (T.depth ||= { t: tex2(NE, NE, E, E) }); gl.bindTexture(gl.TEXTURE_2D, dz.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dz.t, 0);
      target("out", W, H, B8, NE); if (deep) target("sum", W, H, HD, NE); const k = lite ? 4 : 3; target("air", Math.round(W / k), Math.round(H / k), B8);
      for (let i = 0; i < BL; i++) target("b" + i, W >> (i + 1), H >> (i + 1), HD);
    }
    const bind = (P, k, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (P.u[k]) gl.uniform1i(P.u[k], unit); };
    const full = (P, to, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const copy = (t, to) => { gl.useProgram(G.copy.p); bind(G.copy, "a", 0, t); full(G.copy, to, W, H); };
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    const at = (s, id) => (s.off && s.off[{ coreL: "podL", coreR: "podR" }[id] || id]) || [0, 0, 0];
    function lamp(s) { // the shadow map stays as it is until parts lift
      const key = (s.lift || 0).toFixed(4); if (key === lampKey) return; lampKey = key;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.viewport(0, 0, SM, SM); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(G.shadow.p); const u = G.shadow.u;
      gl.uniformMatrix4fv(u.vp, false, lampView); gl.uniform3fv(u.lo, head.lo); gl.uniform1f(u.sz, head.size);
      for (const pt of parts) { gl.uniform3fv(u.off, at(s, pt.id)); gl.bindVertexArray(pt.va); gl.drawElements(gl.TRIANGLES, pt.n, pt.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); }
    }
    function beam(P) { gl.uniformMatrix4fv(P.u.lvp, false, lampView); bind(P, "sm", 5, shadowT); }
    function scene(s, i, sharp) {
      const paper = s.paper ?? 1, frac = s.frac || 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, many); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(G.back.p); gl.uniform3fv(G.back.u.bg, s.bg); gl.uniform2fv(G.back.u.mid, s.mid || [0.5, 0.5]); gl.uniform1f(G.back.u.asp, W / H); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.DST_COLOR, gl.SRC_COLOR, gl.ZERO, gl.ONE); const f = G.floor; gl.useProgram(f.p); beam(f); gl.uniformMatrix4fv(f.u.vp, false, s.vp); gl.uniform1f(f.u.y, head.floor.y); gl.uniform1f(f.u.r, head.floor.r);
      gl.uniform1f(f.u.lift, s.lift || 0); gl.uniform1f(f.u.tick, i); bind(f, "sh", 0, floorT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      if (paper > 0.01) { const D = G.dust; gl.useProgram(D.p); beam(D); gl.uniformMatrix4fv(D.u.vp, false, s.vp); gl.uniform2f(D.u.px, 3.23 * H / W, 3.23); gl.uniform1f(D.u.when, s.when || 0); gl.uniform1f(D.u.al, paper); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR, gl.ONE, gl.ZERO, gl.ONE); gl.bindVertexArray(dust); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DN); gl.disable(gl.BLEND); }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      // twice over: first only the depth, then the colour of what is really in front
      for (const P of [G.first, G.body]) {
        const all = P === G.body; gl.useProgram(P.p); gl.colorMask(all, all, all, all); gl.depthFunc(all ? gl.EQUAL : gl.LEQUAL); gl.depthMask(!all);
        bind(P, "dm", 2, dispT); gl.uniformMatrix4fv(P.u.vp, false, s.vp); gl.uniform3fv(P.u.lo, head.lo); gl.uniform1f(P.u.sz, head.size); gl.uniform1f(P.u.frac, frac); gl.uniform3fv(P.u.seeds, SEEDS);
        if (all) { beam(P); bind(P, "env", 1, envT); gl.uniform3fv(P.u.eye, s.eye); gl.uniform3fv(P.u.sh, SH); gl.uniform1f(P.u.lift, s.lift || 0); gl.uniform1f(P.u.tick, i); gl.uniform1i(P.u.fine, sharp ? 1 : 0); }
        for (const pt of parts) { if (frac > 0.12 && pt.id.startsWith("core")) continue;
          gl.uniform3fv(P.u.off, at(s, pt.id)); gl.uniform1i(P.u.mat, pt.mat); gl.uniform2fv(P.u.axis, pt.axis); gl.bindVertexArray(pt.va); gl.drawElements(gl.TRIANGLES, pt.n, pt.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); }
      }
      gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    }
    function frame(s, i, sharp) { // one finished picture, left in T.out
      buffers(); lamp(s);
      if (i) { const x = (halton(i, 2) - 0.5) * 2 / W, y = (halton(i, 3) - 0.5) * 2 / H, m = Float32Array.from(s.vp); for (let c = 0; c < 16; c += 4) { m[c] += x * m[c + 3]; m[c + 1] += y * m[c + 3]; } s = { ...s, vp: m }; }
      scene(s, i, sharp);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.one.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.disable(gl.DEPTH_TEST);
      const inv = invert(s.vp), paper = s.paper ?? 1;
      const A = G.air; if (paper > 0.01) { gl.useProgram(A.p); beam(A); bind(A, "dp", 0, T.depth.t); gl.uniformMatrix4fv(A.u.inv, false, inv); gl.uniform3fv(A.u.eye, s.eye); gl.uniform1f(A.u.tick, i); gl.uniform1f(A.u.y, head.floor.y); gl.uniform1i(A.u.steps, lite ? 12 : sharp ? 28 : 16); full(A, T.air.f, T.air.w, T.air.h); }
      gl.useProgram(G.half.p); let from = T.one; from.w = W; from.h = H;
      for (let k = 0; k < BL; k++) { const to = T["b" + k]; bind(G.half, "a", 0, from.t); gl.uniform1i(G.half.u.first, k ? 0 : 1); gl.uniform2f(G.half.u.px, 0.5 / from.w, 0.5 / from.h); full(G.half, to.f, to.w, to.h); from = to; }
      gl.useProgram(G.up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let k = BL - 1; k > 0; k--) { const a = T["b" + k], to = T["b" + (k - 1)]; bind(G.up, "a", 0, a.t); gl.uniform2f(G.up.u.px, 1 / a.w, 1 / a.h); gl.uniform1f(G.up.u.k, 0.9); full(G.up, to.f, to.w, to.h); } gl.disable(gl.BLEND);
      const Q = G.post; gl.useProgram(Q.p); bind(Q, "a", 0, T.one.t); bind(Q, "dp", 1, T.depth.t); bind(Q, "vol", 2, T.air.t); bind(Q, "blo", 3, T.b0.t); gl.uniformMatrix4fv(Q.u.inv, false, inv); gl.uniform1f(Q.u.paper, paper); gl.uniform2f(Q.u.px, 1 / W, 1 / H);
      const blur = !sharp && before ? s.blur || 0 : 0; gl.uniform1f(Q.u.blur, blur); gl.uniformMatrix4fv(Q.u.was, false, before || s.vp); full(Q, T.out.f, W, H); return blur > 0;
    }
    /* s: { vp, eye, bg, lift (0 together … 1 lifted apart), off: { part: [x,y,z] }, blur (0 none … 1 the whole way since the last picture),
       frac (0 whole … 1 gone), paper (1 studio … 0 see-through), mid (where the backdrop is brightest), when (clock for the dust) } */
    function render(s) { const soft = frame(s, 0); copy(T.out.t, null); held = s; before = s.vp; shown = soft ? 0 : 1; }
    function refine() { // true while there is more to gain
      if (!held || shown >= REST || (!deep && shown > 0)) return false;
      if (!deep) { frame(held, 0, true); copy(T.out.t, null); shown = REST; return false; }
      if (shown === 0) { frame(held, 0, true); copy(T.out.t, T.sum.f); shown = 1; copy(T.sum.t, null); return true; } // the picture on screen was blurred by motion: start clean
      if (shown === 1) copy(T.out.t, T.sum.f);
      frame(held, shown, true); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (shown + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); copy(T.out.t, T.sum.f); gl.disable(gl.BLEND);
      shown++; copy(T.sum.t, null); return shown < REST;
    }
    return { gl, render, refine, size(w, h) { W = w; H = h; held = null; before = null; if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; } };
  }
  return { create };
})();
