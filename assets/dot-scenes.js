/* Home: the three navy dots. Each holds one still picture made of points (a fingerprint tree, a festival tower with
   lanterns, a face mill); the only movement is a slight tremble of every point, a little livelier in the dot whose word is
   on screen. Points: assets/home/dots.bin, a header of four uint32 (points per picture, 0), then per point uint16 x, y,
   uint8 colour, uint8 phase. Without WebGL, or when the visitor asks for less motion, the pictures stand still. The tremble grows with the dot, so thin lines stay readable on a phone. */
(() => {
  "use strict";
  const cvs = [...document.querySelectorAll(".dot canvas")], BG = [16, 29, 143], COL = [[234, 240, 255], [108, 198, 255], [143, 155, 224], [104, 118, 200], [255, 255, 255]];
  if (!cvs.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const VS = `attribute vec2 p; attribute vec2 k; uniform float t, amp, size, px; varying vec3 c; uniform vec3 pal[5];
  void main(){ float f = k.y * 6.2831853, w = 7.0 + 9.0 * fract(k.y * 13.7);
    vec2 d = vec2(sin(t * w + f * 5.0) + 0.6 * sin(t * w * 1.73 + f * 11.0), cos(t * w * 1.13 + f * 7.0) + 0.6 * sin(t * w * 1.51 + f * 3.0));
    vec2 q = p + d * amp / px; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0); gl_PointSize = size * (fract(k.y * 29.3) > 0.8 ? 1.35 : 1.0);
    int i = int(k.x + 0.5); c = i == 0 ? pal[0] : i == 1 ? pal[1] : i == 2 ? pal[2] : i == 3 ? pal[3] : pal[4]; }`;
  const FS = `precision mediump float; varying vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }`;
  function make(cv, data, n) {
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }), s = { cv, n, amp: 0.45, w: 0, seen: true };
    if (gl) {
      const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(pr, h); }
      gl.bindAttribLocation(pr, 0, "p"); gl.bindAttribLocation(pr, 1, "k"); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const f = new Float32Array(n * 4), v = new DataView(data.buffer, data.byteOffset);
      for (let i = 0; i < n; i++) f.set([v.getUint16(i * 6, true) / 65535, v.getUint16(i * 6 + 2, true) / 65535, data[i * 6 + 4], data[i * 6 + 5] / 255], i * 4);
      gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 16, i * 8); }
      const u = (x) => gl.getUniformLocation(pr, x), U = { t: u("t"), amp: u("amp"), size: u("size"), px: u("px") };
      gl.uniform3fv(u("pal"), COL.flat().map((x) => x / 255)); gl.clearColor(BG[0] / 255, BG[1] / 255, BG[2] / 255, 1);
      s.draw = (t) => { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.t, t); gl.uniform1f(U.amp, still.matches ? 0 : s.amp); gl.uniform1f(U.size, s.size * s.dpr); gl.uniform1f(U.px, s.w); gl.drawArrays(gl.POINTS, 0, s.count); };
      s.moves = true;
    } else {
      const c = cv.getContext("2d"), v = new DataView(data.buffer, data.byteOffset);
      s.draw = () => { if (!c) return; c.fillStyle = `rgb(${BG})`; c.fillRect(0, 0, cv.width, cv.height); const z = s.size * s.dpr;
        for (let i = 0; i < s.count; i++) { c.fillStyle = `rgb(${COL[data[i * 6 + 4]]})`; c.fillRect(v.getUint16(i * 6, true) / 65535 * cv.width - z / 2, v.getUint16(i * 6 + 2, true) / 65535 * cv.height - z / 2, z, z); } };
    }
    return s;
  }
  fetch("/assets/home/dots.bin?v=1").then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((buf) => {
    const h = new Uint32Array(buf, 0, 4); let at = 16;
    const S = cvs.map((cv, i) => { const s = make(cv, new Uint8Array(buf, at, h[i] * 6), h[i]); at += h[i] * 6; return s; });
    let cutBy = () => 1;
    function size() {
      for (const s of S) { const w = s.cv.clientWidth, d = Math.min(3, window.devicePixelRatio || 1) * cutBy(); if (!w || (w === s.w && d === s.dpr)) continue;
        s.w = w; s.dpr = d; s.cv.width = s.cv.height = Math.round(w * d);
        s.count = Math.round(s.n * Math.min(1, 0.55 + w / 800)); s.size = Math.max(1 / d, Math.min(2, 0.42 + w / 460)); s.draw(performance.now() / 1000); } // small dots get fewer, finer points
    }
    size(); new ResizeObserver(size).observe(cvs[0]);
    for (const cv of cvs) cv.classList.add("is-up");
    let raf = 0, last = 0, seen = true, slow = 0, cut = 1; // cut: a device that falls under 24 pictures a second draws fewer pixels
    const run = () => { if (!raf && seen && !document.hidden && !still.matches && S[0].moves) raf = requestAnimationFrame(tick); };
    function tick(now) { raf = 0; const gap = now - last, dt = Math.min(60, gap); last = now;
      if (gap < 250) { slow = gap > 38 ? slow + 1 : Math.max(0, slow - 0.25); if (slow > 10 && cut > 0.4) { cut *= 0.75; slow = 0; cutBy = () => cut; size(); } }
      for (const s of S) { s.amp += ((s.cv.closest(".dot").classList.contains("is-on") ? 0.75 : 0.32) * Math.min(1.2, s.w / 420) - s.amp) * (1 - Math.exp(-dt / 350)); s.draw(now / 1000); } run(); }
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; run(); }).observe(cvs[0].closest(".dots"));
    document.addEventListener("visibilitychange", run); still.addEventListener("change", () => { S.forEach((s) => s.draw(0)); run(); }); run();
  }).catch(() => {}); // the navy dots stay, just without their pictures
})();
