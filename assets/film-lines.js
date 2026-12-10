/* Ground Sound I — scroll-driven line film for the product page.
   The speaker is drawn live as a line drawing (assets/gs1-lines.js + assets/model/gs1.bin) instead of
   a frame sequence: about 2 MB instead of 76 MB, sharp at every size, and the picture is only redrawn
   while the view is moving. Scrolling sets the film position and the camera glides to it. The page
   scrolls freely, with no snapping: it stays wherever the reader stops.
   The model data is made from public/models/assembly.glb with tools/gs1-convert.mjs. */
(() => {
  const root = document.getElementById("metorom-film");
  if (!root) return;

  const END = 63.3; // length of the film in seconds of "film time"
  const PARTS = [
    { t: [0, 9.7], w: 2.3, side: "l", kind: "intro",
      en: { title: "Earthed\nsound.", body: "A three-way monitor made for listening from the floor, with your whole body." },
      ja: { title: "腰を下せば、\n心は静まる。", body: "畳や絨毯など、床の上で最高の音を味わうための3ウェイモニタースピーカー。" } },
    { t: [9.7, 12.3], w: 1, side: "r",
      en: { title: "Bass cabinet", body: "The LAB 12 handles the lows from its own sealed cabinet beneath the horn and midrange." },
      ja: { title: "低域キャビネット", body: "LAB 12が、ホーンと中域の下にある専用の密閉型キャビネットから低域を担います。" } },
    { t: [12.3, 14.9], w: 1, side: "r",
      en: { title: "Midrange pods", body: "Voices and most instruments live here. Each Alpha 6A sits in its own enclosure, apart from the cabinet." },
      ja: { title: "中域ポッド", body: "声や多くの楽器が響く帯域。Alpha 6Aはそれぞれ、キャビネットから離れた専用のエンクロージャーに収まります。" } },
    { t: [14.9, 16.9], w: 0.9, side: "r",
      en: { title: "Midrange leg", body: "Each pod stands on its own leg, so the parts stay apart and the system stays modular." },
      ja: { title: "中域の脚", body: "各ポッドは専用の脚に立ち、パーツ同士を離したまま、モジュラー構造を保ちます。" } },
    { t: [16.9, 20.1], w: 1.1, side: "r",
      en: { title: "The horn", body: "A compression driver and biradial horn carry the highs into the room. The horn is made from aged Japanese maple." },
      ja: { title: "ホーン", body: "コンプレッションドライバーとバイラジアル・ホーンが、高域を部屋へと導きます。ホーンは日本の熟成メープル材から。" } },
    { t: [20.1, 22.6], w: 0.9, side: "r",
      en: { title: "Horn leg", body: "A single leg holds the horn between the midrange pods." },
      ja: { title: "ホーンの脚", body: "1本の脚が、2つの中域ポッドのあいだにホーンを支えます。" } },
    { t: [22.6, 25.8], w: 1, side: "r",
      en: { title: "Tuned to your room", body: "Built-in amplification and 96 kHz DSP. Crossover, EQ, and delay adjust to the room and to how you listen." },
      ja: { title: "部屋に合わせて整える", body: "アンプと96 kHz DSPを内蔵。クロスオーバー、イコライザー、ディレイを、部屋や聴き方に合わせて調整できます。" } },
    { t: [25.8, 29.3], w: 1, side: "l",
      en: { title: "Three parts,\none system.", body: "Horn, midrange pods and bass cabinet, each with a form of its own, playing as one." },
      ja: { title: "3つのパート、\nひとつのシステム。", body: "ホーン、中域ポッド、低域キャビネット。それぞれのかたちを持ちながら、ひとつに鳴ります。" } },
    { t: [29.3, 38.5], w: 1.6, kind: "scene",
      en: { title: "Leveled listening", body: "Sit down on the floor. Every driver plays toward you." },
      ja: { title: "目線をそろえて聴く", body: "床に座れば、すべてのドライバーがあなたに向かって鳴ります。" } },
    { t: [38.5, 42.8], w: 1, kind: "scene",
      en: { title: "Together, on the floor" },
      ja: { title: "床で、ともに" } },
    { t: [42.8, 46.2], w: 1, kind: "scene",
      en: { title: "Ears at horn height", body: "Seated on the floor, your ears and the horn share one height." },
      ja: { title: "耳とホーンが同じ高さに", body: "床に座ると、耳とホーンがちょうど同じ高さにそろいます。" } },
    { t: [46.2, 50.4], w: 1, side: "r",
      en: { title: "On the back", body: "A small screen, a knob and a few buttons. Everything is set right on the speaker." },
      ja: { title: "背面で操作", body: "小さな画面とノブ、いくつかのボタン。すべてスピーカー本体で設定できます。" } },
    { t: [50.4, 54.0], w: 1, side: "l",
      en: { title: "Room correction", body: "It measures the room it is in and corrects for it." },
      ja: { title: "ルーム補正", body: "置かれた部屋を測定し、その響きに合わせて補正します。" } },
    { t: [54.0, 57.4], w: 1, side: "r",
      en: { title: "Sound profile", body: "Flat, Warm, Clear or Night. Choose how it sounds." },
      ja: { title: "サウンドプロファイル", body: "Flat、Warm、Clear、Night。鳴り方を選べます。" } },
    { t: [57.4, END], w: 1, side: "r",
      en: { title: "Now playing", body: "See what is playing, right on the speaker." },
      ja: { title: "再生中", body: "いま流れている音を、スピーカーの画面で。" } },
  ];
  const PLACE = [[0.037, 0.444], [0.731, 0.444], [0.731, 0.456], [0.731, 0.6], [0.731, 0.444], [0.556, 0.6], [0.037, 0.2], [0.037, 0.511], [0.394, 0.2], [0.037, 0.2], [0.731, 0.2], [0.713, 0.511], [0.037, 0.456], [0.731, 0.511], [0.731, 0.533]];
  const TAIL = 0.5; // extra screens after the last part before the page moves on
  const STRETCH = 1.8; // more scroll for each part, so the film unfolds more slowly
  for (const p of PARTS) p.w *= STRETCH;
  const TOTAL = PARTS.reduce((a, p) => a + p.w, 0);
  let acc = 0;
  root._parts = PARTS;
  for (const p of PARTS) { p.s0 = acc; acc += p.w; p.s1 = acc; }

  // ---------- DOM ----------
  root.className = "mf mf--lines";
  root.style.height = `calc(${(TOTAL + TAIL) * 100}svh + 100svh)`;
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>
    <div class="mf__copy"></div><div class="mf__fade"></div></div>`;
  const stage = root.querySelector(".mf__stage");
  const canvas = root.querySelector(".mf__canvas");
  const copyBox = root.querySelector(".mf__copy");
  const fade = root.querySelector(".mf__fade");
  const els = PARTS.map((p, i) => {
    const d = document.createElement("div");
    d.className = `mf__part mf__part--${p.kind || "detail"} mf__part--${p.side || "l"}`;
    d.dataset.i = i;
    copyBox.appendChild(d);
    return d;
  });
  const lang = () => (document.documentElement.lang || "ja").toLowerCase().startsWith("ja") ? "ja" : "en";
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  let geom = [];
  function fillCopy() {
    const l = lang();
    PARTS.forEach((p, i) => {
      const c = p[l];
      const H = p.kind === "intro" ? "h2" : "h3";
      els[i].innerHTML = `<${H} class="mf__title">${esc(c.title)}</${H}>${c.body ? `<p class="mf__body">${esc(c.body)}</p>` : ""}`;
      els[i].dataset.w = "";
      if (geom[i]) { geom[i].ew = -1; geom[i].v = geom[i].tf = null; }
    });
  }
  fillCopy();
  new MutationObserver(fillCopy).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // ---------- scroll ----------
  let geo = null;
  const measure = () => (geo = { top: root.getBoundingClientRect().top + window.scrollY, unit: stage.offsetHeight || window.innerHeight });
  const unit = () => (geo || measure()).unit;
  const sectionTop = () => (geo || measure()).top;
  const scrollPos = () => (window.scrollY - sectionTop()) / unit();
  function timeAt(s) {
    if (s <= 0) return 0;
    for (const p of PARTS) if (s < p.s1) return p.t[0] + ((s - p.s0) / p.w) * (p.t[1] - p.t[0]);
    return PARTS[PARTS.length - 1].t[1];
  }

  // ---------- the drawing ----------
  const BG = [0.957, 0.953, 0.937]; // #f4f3ef
  const INK = [0.118, 0.141, 0.537]; // #1E2489
  const FLOOR = -6.9; // the floor under the wooden feet
  const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const sm = (x) => x * x * (3 - 2 * x);
  const win = (t, a, b, f = 0.45) => sm(ramp(t, a - f, a + f)) * (1 - sm(ramp(t, b - f, b + f)));
  const lerp = (a, b, k) => a + (b - a) * k;
  const PI = Math.PI;

  // camera shots: what it looks at, from which side (yaw from the front, toward the left side),
  // how high, how far, and where the subject sits in the window (sx, sy: halves of the window)
  const C = [0, 3.5, -0.7], SCREEN = [-5.84, 2.17, -10.24];
  const SHOT = {
    intro0: { tg: C, yaw: -0.75, pitch: 0.2, dist: 64, sx: 0.3, sy: 0 },
    intro1: { tg: C, yaw: 0.5, pitch: 0.26, dist: 62, sx: 0.3, sy: 0 },
    bass: { tg: [0.5, 0.6, -0.7], yaw: 0.78, pitch: 0.12, dist: 52, sx: -0.3, sy: 0 },
    pods: { tg: [0.5, 9.9, -9.9], yaw: 0.6, pitch: 0.24, dist: 30, sx: -0.3, sy: 0 },
    leg: { tg: [0.2, 7.1, -9.9], yaw: 0.95, pitch: 0.1, dist: 17, sx: -0.3, sy: 0.05 },
    horn: { tg: [1.6, 10.7, -0.7], yaw: 0.38, pitch: 0.38, dist: 30, sx: -0.3, sy: 0 },
    hleg: { tg: [-2.3, 8.3, -0.7], yaw: 1.3, pitch: 0.06, dist: 17, sx: -0.32, sy: 0.08 },
    tuned: { tg: [-3, 3.5, -0.7], yaw: PI + 0.62, pitch: 0.16, dist: 58, sx: 0.28, sy: 0 },
    three: { tg: [0, 6.5, -0.7], yaw: 0.55, pitch: 0.24, dist: 76, sx: 0.28, sy: 0 },
    level: { tg: [30, -1, 0], yaw: 0.5, pitch: 0.42, dist: 150, sx: 0, sy: -0.14 },
    level2: { tg: [30, -1, 0], yaw: 0.3, pitch: 0.36, dist: 140, sx: 0, sy: -0.14 },
    together: { tg: [49, 3, 28], yaw: PI / 2 - 0.14, pitch: 0.07, dist: 64, sx: 0, sy: -0.12 },
    together2: { tg: [49, 3, 28], yaw: PI / 2 - 0.02, pitch: 0.05, dist: 60, sx: 0, sy: -0.12 },
    ears: { tg: [31, 3, 27], yaw: PI / 2, pitch: 0.03, dist: 98, sx: 0, sy: -0.1 },
    back: { tg: [-5.8, 0.9, -9.9], yaw: PI + 0.55, pitch: 0.12, dist: 38, sx: -0.36, sy: 0 },
    back2: { tg: [-5.8, 1.2, -9.9], yaw: PI + 0.28, pitch: 0.1, dist: 27, sx: -0.34, sy: 0 },
    room: { tg: SCREEN, yaw: PI + 0.12, pitch: 0.04, dist: 5.6, sx: 0.28, sy: 0 },
    profile: { tg: SCREEN, yaw: PI - 0.12, pitch: 0.05, dist: 5.3, sx: -0.28, sy: 0 },
    now: { tg: SCREEN, yaw: PI, pitch: 0.03, dist: 5.1, sx: -0.28, sy: 0 },
    now2: { tg: SCREEN, yaw: PI + 0.05, pitch: 0.02, dist: 4.7, sx: -0.28, sy: 0 },
  };
  const KEYS = [[0, "intro0"], [9.0, "intro1"], [10.6, "bass"], [11.7, "bass"], [13.1, "pods"], [14.3, "pods"],
    [15.6, "leg"], [16.4, "leg"], [17.8, "horn"], [19.5, "horn"], [20.9, "hleg"], [21.9, "hleg"], [23.6, "tuned"], [25.1, "tuned"],
    [26.7, "three"], [28.9, "three"], [31.0, "level"], [37.8, "level2"], [39.6, "together"], [42.2, "together2"],
    [44.0, "ears"], [45.7, "ears"], [47.6, "back"], [49.9, "back2"], [51.3, "room"], [53.5, "room"],
    [54.9, "profile"], [56.9, "profile"], [58.3, "now"], [END, "now2"]];
  function shotAt(t, ar) {
    let i = 0;
    while (i < KEYS.length - 1 && KEYS[i + 1][0] <= t) i++;
    const A = SHOT[KEYS[i][1]], j = Math.min(KEYS.length - 1, i + 1), B = SHOT[KEYS[j][1]];
    const k = j === i ? 0 : sm(ramp(t, KEYS[i][0], KEYS[j][0]));
    const tg = [0, 1, 2].map((n) => lerp(A.tg[n], B.tg[n], k));
    const yaw = lerp(A.yaw, B.yaw, k), pitch = lerp(A.pitch, B.pitch, k);
    let dist = lerp(A.dist, B.dist, k), sx = lerp(A.sx, B.sx, k), sy = lerp(A.sy, B.sy, k);
    if (ar < 1.2) { dist *= Math.min(3.2, Math.max(1, 1.5 / ar)); sx = 0; sy = 0.3; } // phones: picture in the upper half
    const eye = [tg[0] + dist * Math.cos(pitch) * Math.cos(yaw), tg[1] + dist * Math.sin(pitch), tg[2] + dist * Math.cos(pitch) * Math.sin(yaw)];
    return { eye, target: tg, fov: 0.6, shift: [sx, sy] };
  }

  // which parts each chapter is about
  const GROUP = {
    bass: ["housing", "baffleSub", "lab12", "feetL", "feetR"],
    pods: ["podL", "podR", "alphaL", "alphaR", "baffleL", "baffleR"],
    legs: ["standL", "standR"],
    horn: ["horn", "hornDriver", "hornCover"],
    hleg: ["hornStand"],
    back: ["plate", "connectors", "plugs", "wire"],
  };
  const DETAIL = [[1, "bass"], [2, "pods"], [3, "legs"], [4, "horn"], [5, "hleg"], [6, "back"]];
  const chapterWin = (i, t) => win(t, PARTS[i].t[0], PARTS[i].t[1]);
  // "Three parts, one system": the three parts lift apart and settle back together
  const EXPLODE = (t) => sm(ramp(t, 25.9, 26.9)) * (1 - sm(ramp(t, 28.1, 29.1)));
  const OFF = {
    horn: [0, 7, 0], hornDriver: [0, 7, 0], hornCover: [0, 7, 0],
    hornStand: [0, 3.5, 0], connectors: [0, 3.5, 0], plugs: [0, 3.5, 0], wire: [0, 3.5, 0],
    podL: [0, 4.5, 4], alphaL: [0, 4.5, 4], baffleL: [0, 4.5, 4], standL: [0, 2, 4],
    podR: [0, 4.5, -4], alphaR: [0, 4.5, -4], baffleR: [0, 4.5, -4], standR: [0, 2, -4],
  };
  // the floor scenes: the speaker moves out to its place in a listening room and a second one joins
  const SCENE = (t) => sm(ramp(t, 29.2, 30.6)) * (1 - sm(ramp(t, 46.0, 47.3)));
  const S1 = { x: 0, z: 28, a: Math.atan2(28, 62) }, S2 = { x: 0, z: -28, a: -Math.atan2(28, 62) };

  // ---------- meshes made here: feet, figures ----------
  function cuboid(P, I, x0, y0, z0, x1, y1, z1) {
    const b = P.length / 3;
    for (const [x, y, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) P.push(x, y, z);
    for (const f of [[0, 2, 1, 0, 3, 2], [4, 5, 6, 4, 6, 7], [0, 1, 5, 0, 5, 4], [3, 7, 6, 3, 6, 2], [0, 4, 7, 0, 7, 3], [1, 2, 6, 1, 6, 5]]) for (const v of f) I.push(b + v);
  }
  // a rounded limb between two points, with its own radius at each end
  function capsule(P, I, a, b, ra, rb, seg = 14, cap = 4) {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d);
    if (len < 1e-3) { d = [0, 1, 0]; b = [a[0], a[1] + 0.01, a[2]]; len = 0.01; } else d = d.map((v) => v / len);
    const u = Math.abs(d[1]) < 0.9 ? norm(cross(d, [0, 1, 0])) : norm(cross(d, [1, 0, 0])), v = cross(d, u);
    const rings = [];
    for (let k = 1; k <= cap; k++) rings.push([a, ra, -PI / 2 + (k * PI) / 2 / cap]);
    for (let k = 0; k < cap; k++) rings.push([b, rb, (k * PI) / 2 / cap]);
    const base = P.length / 3;
    P.push(a[0] - d[0] * ra, a[1] - d[1] * ra, a[2] - d[2] * ra);
    for (const [c, r, ph] of rings) for (let s = 0; s < seg; s++) {
      const th = (s / seg) * 2 * PI, cr = Math.cos(ph) * r, ax = Math.sin(ph) * r;
      P.push(c[0] + d[0] * ax + (u[0] * Math.cos(th) + v[0] * Math.sin(th)) * cr, c[1] + d[1] * ax + (u[1] * Math.cos(th) + v[1] * Math.sin(th)) * cr, c[2] + d[2] * ax + (u[2] * Math.cos(th) + v[2] * Math.sin(th)) * cr);
    }
    P.push(b[0] + d[0] * rb, b[1] + d[1] * rb, b[2] + d[2] * rb);
    const top = P.length / 3 - 1, R = (r, s) => base + 1 + r * seg + (s % seg);
    for (let s = 0; s < seg; s++) I.push(base, R(0, s + 1), R(0, s));
    for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) I.push(R(r, s), R(r, s + 1), R(r + 1, s + 1), R(r, s), R(r + 1, s + 1), R(r + 1, s));
    for (let s = 0; s < seg; s++) I.push(top, R(rings.length - 1, s), R(rings.length - 1, s + 1));
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  // a seated figure, facing +x, sitting on the floor at y = 0. Head centre (ear height) at y = 17.6,
  // the height of the horn above the floor.
  function figure(pose) {
    const P = [], I = [];
    const J = pose === "cross" ? {
      pel: [0, 2.6, 0], neck: [-0.5, 14.4, 0], head: [-0.2, 17.6, 0],
      hip: [0.3, 2.6, 2.3], knee: [5.4, 3.0, 7.4], ankle: [4.2, 1.3, -2.2], toe: [6.2, 0.9, -3.2],
      sh: [-0.6, 12.6, 3.9], el: [1.8, 7.6, 6.4], wr: [4.8, 4.6, 6.8],
    } : {
      pel: [0, 2.6, 0], neck: [-1.6, 14.3, 0], head: [-0.9, 17.6, 0],
      hip: [0.2, 2.6, 2.2], knee: [7.6, 9.6, 2.7], ankle: [11.8, 1.3, 2.4], toe: [14.2, 0.7, 2.6],
      sh: [-1.3, 12.6, 3.8], el: [3.4, 8.6, 4.6], wr: [7.8, 8.4, 1.6],
    };
    const m = (p) => [p[0], p[1], -p[2]]; // the other side
    capsule(P, I, J.pel, [J.pel[0] * 0.5 + J.neck[0] * 0.5, 9, 0], 2.9, 3.2);
    capsule(P, I, [J.pel[0] * 0.5 + J.neck[0] * 0.5, 9, 0], J.neck, 3.2, 2.2);
    capsule(P, I, J.neck, [J.head[0] - 0.2, J.head[1] - 1.8, 0], 0.95, 0.95);
    capsule(P, I, J.head, [J.head[0], J.head[1] + 0.3, 0], 2.3, 2.3, 16, 6);
    for (const f of [(p) => p, m]) {
      capsule(P, I, f(J.hip), f(J.knee), 1.9, 1.45);
      capsule(P, I, f(J.knee), f(J.ankle), 1.4, 1.0);
      capsule(P, I, f(J.ankle), f(J.toe), 0.9, 0.75);
      capsule(P, I, f(J.sh), f(J.el), 1.15, 0.95);
      capsule(P, I, f(J.el), f(J.wr), 0.95, 0.75);
      capsule(P, I, f(J.wr), f([J.wr[0] + 0.8, J.wr[1] - 0.3, J.wr[2] * 0.9]), 0.8, 0.7);
    }
    return { P, I };
  }

  // ---------- flat line drawings: guides, sound, the screen ----------
  function dashed(out, a, b, dash = 1.1, gap = 0.9) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (let s = 0; s < L; s += dash + gap) {
      const e = Math.min(L, s + dash), p = (k) => [a[0] + ((b[0] - a[0]) * k) / L, a[1] + ((b[1] - a[1]) * k) / L, a[2] + ((b[2] - a[2]) * k) / L];
      out.push(...p(s), ...p(e));
    }
  }
  function arc(out, c, dir, r, span, n = 28) {
    const a0 = Math.atan2(dir[2], dir[0]);
    for (let i = 0; i < n; i++) {
      const p = (k) => { const a = a0 - span + (2 * span * k) / n; return [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; };
      out.push(...p(i), ...p(i + 1));
    }
  }
  // the back screen, seen from behind: u runs left to right (along +z), v bottom to top
  const SCR = { x: -5.845, z0: -10.98, z1: -9.5, y0: 1.83, y1: 2.52 };
  const sp = (u, v) => [SCR.x, lerp(SCR.y0, SCR.y1, v), lerp(SCR.z0, SCR.z1, u)];
  function poly(out, pts) { for (let i = 0; i < pts.length - 1; i++) out.push(...pts[i], ...pts[i + 1]); }
  function screenDrawings() {
    const room = [], roomFlat = [], prof = [], now = [];
    const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    // room correction: the measured response, ragged, and the corrected one, flat
    const pts = [];
    for (let i = 0; i <= 80; i++) { const u = 0.06 + (0.88 * i) / 80; pts.push(sp(u, 0.48 + 0.2 * Math.sin(u * 19) * Math.cos(u * 7) + 0.12 * (rnd(i) - 0.5))); }
    poly(room, pts);
    poly(roomFlat, [sp(0.06, 0.48), sp(0.94, 0.48)]);
    // sound profile: a gentle curve through five points
    const cp = [];
    for (let i = 0; i <= 60; i++) { const u = 0.08 + (0.84 * i) / 60; cp.push(sp(u, 0.66 - 0.28 * u + 0.06 * Math.sin(u * 6))); }
    poly(prof, cp);
    for (let k = 0; k < 5; k++) {
      const u = 0.08 + (0.84 * k) / 4, v = 0.66 - 0.28 * u + 0.06 * Math.sin(u * 6), r = 0.028;
      const ring = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * 2 * PI; ring.push([SCR.x, lerp(SCR.y0, SCR.y1, v) + Math.sin(a) * r, lerp(SCR.z0, SCR.z1, u) + Math.cos(a) * r]); }
      poly(prof, ring);
    }
    // now playing: a row of level bars
    for (let k = 0; k < 22; k++) {
      const u = 0.08 + k * 0.04, h = 0.12 + 0.7 * Math.abs(Math.sin(k * 1.7) * 0.6 + rnd(k + 3) * 0.4);
      poly(now, [sp(u, 0.12), sp(u, 0.12 + h), sp(u + 0.022, 0.12 + h), sp(u + 0.022, 0.12)]);
    }
    return { room, roomFlat, prof, now };
  }

  // ---------- set up ----------
  let L = null, ready = false;
  const M = () => GS1Lines.M;
  const KIT = {};
  let W = 0, H = 0, DPR = 1, box = null;
  async function start() {
    try {
      L = await GS1Lines.create(canvas, "/assets/model/gs1.bin?v=1");
    } catch (e) { L = null; }
    if (!L) { root.classList.add("mf--nogl"); return; }
    const parts = L.parts;
    const fp = [], fi = [];
    cuboid(fp, fi, -6.4, FLOOR, -9.9, 5.1, -5.3, -7.6); KIT.feetR = L.mesh(fp, fi);
    const gp = [], gi = [];
    cuboid(gp, gi, -6.4, FLOOR, 6.2, 5.1, -5.3, 8.5); KIT.feetL = L.mesh(gp, gi);
    for (const pose of ["cross", "knees"]) { const f = figure(pose); KIT[pose] = L.mesh(f.P, f.I); }
    KIT.ids = [...Object.keys(parts), "feetL", "feetR"];
    KIT.mesh = (id) => parts[id] || KIT[id];
    // guides in the floor scenes
    const m1 = M().place(S1.x, 0, S1.z, S1.a), m2 = M().place(S2.x, 0, S2.z, S2.a);
    const horn1 = M().apply(m1, [5.6, 10.7, -0.7]), horn2 = M().apply(m2, [5.6, 10.7, -0.7]);
    const earA = [36 - 0.9, FLOOR + 17.6, 28], earB = [62 + 0.9, FLOOR + 17.6, 28];
    const g1 = [], g2 = [], waves = [], grid = [];
    dashed(g1, earA, earB);
    dashed(g2, horn1, earA);
    for (const [h, a] of [[horn1, S1.a], [horn2, S2.a]]) for (const r of [7, 13, 19, 25]) arc(waves, h, [Math.cos(a), 0, -Math.sin(a)], r, 0.42);
    for (let x = -40; x <= 100; x += 10) grid.push(x, FLOOR, -60, x, FLOOR, 60);
    for (let z = -60; z <= 60; z += 10) grid.push(-40, FLOOR, z, 100, FLOOR, z);
    KIT.ears = L.lines(g1); KIT.hornLine = L.lines(g2); KIT.waves = L.lines(waves); KIT.grid = L.lines(grid);
    const sd = screenDrawings();
    for (const k in sd) KIT["scr_" + k] = L.lines(sd[k]);
    ready = true;
    root.dataset.ready = "1";
    resize();
    need = true;
    kick();
  }

  // everything that is drawn at film time t
  function sceneAt(t) {
    const ar = W / H, cam = shotAt(t, ar), mm = M();
    const sc = SCENE(t), ex = EXPLODE(t);
    let dim = 0;
    const hi = {};
    for (const [i, g] of DETAIL) { const w = chapterWin(i, t); dim = Math.max(dim, w); for (const id of GROUP[g]) hi[id] = Math.max(hi[id] || 0, w); }
    const items = [];
    const main = mm.place(lerp(0, S1.x, sc), 0, lerp(0, S1.z, sc), lerp(0, S1.a, sc));
    for (const id of KIT.ids) {
      const h = hi[id] || 0;
      const a = 0.88 * (1 - 0.86 * dim * (1 - h));
      const o = OFF[id], off = o ? [o[0] * ex, o[1] * ex, o[2] * ex] : null;
      items.push({ mesh: KIT.mesh(id), m: main, off, col: [INK[0], INK[1], INK[2], a], solid: true, top: h > 0.5 && dim > 0.3 });
    }
    // second speaker and the listeners
    const two = win(t, 29.3, 38.5, 0.7) * sc;
    if (two > 0.003) {
      const m2 = mm.place(S2.x, 0, S2.z, S2.a);
      for (const id of KIT.ids) items.push({ mesh: KIT.mesh(id), m: m2, col: [INK[0], INK[1], INK[2], 0.88 * two], solid: two > 0.5 });
    }
    const p1 = win(t, 30.0, 38.5, 0.7), p23 = win(t, 38.8, 46.2, 0.7);
    if (p1 > 0.003) items.push({ mesh: KIT.cross, m: mm.place(62, FLOOR, 0, PI), col: [INK[0], INK[1], INK[2], 0.85 * p1], solid: p1 > 0.5 });
    if (p23 > 0.003) {
      items.push({ mesh: KIT.knees, m: mm.place(36, FLOOR, 28, 0), col: [INK[0], INK[1], INK[2], 0.85 * p23], solid: p23 > 0.5 });
      items.push({ mesh: KIT.knees, m: mm.place(62, FLOOR, 28, PI), col: [INK[0], INK[1], INK[2], 0.85 * p23], solid: p23 > 0.5 });
    }
    const lines = [
      { set: KIT.grid, col: [INK[0], INK[1], INK[2], 0.07 * sc] },
      { set: KIT.waves, col: [INK[0], INK[1], INK[2], 0.4 * win(t, 31.0, 38.5, 0.8)] },
      { set: KIT.ears, col: [INK[0], INK[1], INK[2], 0.8 * win(t, 39.6, 46.2, 0.6)] },
      { set: KIT.hornLine, col: [INK[0], INK[1], INK[2], 0.8 * win(t, 43.4, 46.2, 0.6)] },
      { set: KIT.scr_room, col: [INK[0], INK[1], INK[2], 0.5 * win(t, 50.4, 54.0)] },
      { set: KIT.scr_roomFlat, col: [INK[0], INK[1], INK[2], 0.95 * win(t, 51.4, 54.0)] },
      { set: KIT.scr_prof, col: [INK[0], INK[1], INK[2], 0.95 * win(t, 54.0, 57.4)] },
      { set: KIT.scr_now, col: [INK[0], INK[1], INK[2], 0.95 * win(t, 57.4, END + 1)] },
    ];
    return { ...cam, bg: BG, items, lines, crease: 0.82 };
  }

  // where the chapter's subject sits on screen, for placing the words: centre x, y, left, right, top, bottom (0–1)
  const subject = (i) => {
    const p = PARTS[i];
    if (p.kind === "intro" || i === 7) return null; // the whole speaker
    for (const [j, g] of DETAIL) if (j === i) return GROUP[g];
    return ["plate"];
  };
  function trackAt(t, i) {
    if (!ready) return [0.5, 0.5, 0.35, 0.65, 0.3, 0.7];
    const cam = shotAt(t, W / H), vp = L.camera(cam, W / H), ids = subject(i) || KIT.ids;
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    for (const id of ids) {
      const ms = KIT.mesh(id), mn = ms.min, mx = ms.max;
      for (let c = 0; c < 8; c++) {
        const q = M().apply(vp, [c & 1 ? mx[0] : mn[0], c & 2 ? mx[1] : mn[1], c & 4 ? mx[2] : mn[2]]);
        const x = (q[0] + 1) / 2, y = (1 - q[1]) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(0, x0), Math.min(1, x1), Math.max(0, y0), Math.min(1, y1)];
  }

  // ---------- size ----------
  let need = true, cur = 0, target = 0, last = 0, drawnT = -1;
  function resize() {
    const r = stage.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.round(r.width); H = Math.round(r.height);
    box = { dx: 0, dy: 0, dw: W, dh: H };
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; canvas.style.transform = "none";
    if (L) L.size(Math.round(W * DPR), Math.round(H * DPR));
    root.classList.toggle("is-portrait", W / H < 1.2);
    geo = null;
    for (const g of geom) { g.ew = -1; g.mid = null; }
    need = true;
  }
  const bgc = `rgb(${BG.map((v) => Math.round(v * 255)).join(",")})`;
  root.style.setProperty("--mf-top", bgc); root.style.setProperty("--mf-bot", bgc);

  // ---------- words ----------
  let scrollS = 0, moving = false;
  const pos = PARTS.map(() => null);
  geom = PARTS.map(() => ({ mid: null, x0: 1, ew: -1, eh: 0, v: null, vis: null, leaving: null, tf: null }));
  function layoutPart(i) {
    const p = PARTS[i], g = geom[i];
    g.mid = trackAt(p.kind === "intro" ? 2.5 : (p.t[0] + p.t[1]) / 2, i);
    const a = p.kind === "intro" ? 0 : p.t[0] + (p.t[1] - p.t[0]) * 0.15, b = p.kind === "intro" ? 5.3 : p.t[0] + (p.t[1] - p.t[0]) * 0.85;
    g.x0 = 1;
    for (let k = 0; k <= 6; k++) g.x0 = Math.min(g.x0, trackAt(a + ((b - a) * k) / 6, i)[2]);
  }
  function updateCopy(dt) {
    const s = scrollS, portrait = W / H < 1.2;
    moving = false;
    PARTS.forEach((p, i) => {
      const el = els[i], g = geom[i], q = (s - p.s0) / p.w;
      let vin, vout;
      if (p.kind === "intro") { vin = 1; vout = 1 - ramp(q, 0.3, 0.48); }
      else { vin = ramp(q, 0.04, 0.26); vout = 1 - ramp(q, 0.76, 0.95); }
      const v = sm(Math.min(vin, vout));
      const leaving = vout < 1;
      const vs = v.toFixed(3);
      if (vs !== g.v) { g.v = vs; el.style.setProperty("--v", vs); }
      if (leaving !== g.leaving) { g.leaving = leaving; el.classList.toggle("is-leaving", leaving); }
      const vis = v > 0.001 ? "visible" : "hidden";
      if (vis !== g.vis) { g.vis = vis; el.style.visibility = vis; }
      if (v <= 0.001) { pos[i] = null; return; }
      if (p.kind === "scene" || portrait || !ready) {
        if (g.tf !== "") { g.tf = ""; el.style.transform = ""; }
        if (el.dataset.w) { el.dataset.w = ""; el.style.width = ""; g.ew = -1; }
        return;
      }
      if (!g.mid) layoutPart(i);
      const m = Math.max(24, W * 0.05);
      const X = (n) => box.dx + n * box.dw, Y = (n) => box.dy + n * box.dh;
      const pl = PLACE[i], mid = g.mid;
      if (g.ew < 0) {
        let ew = p.kind === "intro" ? Math.min(320, W * 0.22) : Math.min(330, W * 0.23);
        if (pl[0] < mid[2]) ew = Math.max(170, Math.min(ew, X(g.x0) - Math.max(m, X(pl[0])) - Math.max(36, W * 0.04)));
        g.ew = Math.round(ew);
        if (el.dataset.w !== String(g.ew)) { el.dataset.w = String(g.ew); el.style.width = `${g.ew}px`; }
        g.eh = el.offsetHeight;
      }
      const ew = g.ew, eh = g.eh, tr = trackAt(cur, i);
      const driftX = (tr[0] - mid[0]) * box.dw * 0.08, driftY = (tr[1] - mid[1]) * box.dh * 0.08 - (q - 0.5) * 14;
      let x = X(pl[0]) + driftX, y = Y(pl[1]) + driftY;
      x = Math.max(m, Math.min(W - m - ew, x));
      y = Math.max(H * 0.16, Math.min(H * 0.9 - eh, y));
      const o = pos[i];
      if (!o) pos[i] = [x, y];
      else {
        const k = 1 - Math.exp(-dt / 260);
        o[0] += (x - o[0]) * k; o[1] += (y - o[1]) * k;
        if (Math.abs(x - o[0]) > 0.5 || Math.abs(y - o[1]) > 0.5) moving = true;
      }
      const tf = `translate3d(${pos[i][0].toFixed(1)}px,${pos[i][1].toFixed(1)}px,0)`;
      if (tf !== g.tf) { g.tf = tf; el.style.transform = tf; }
    });
    const kf = Math.max(0, Math.min(1, (s - TOTAL) / (TAIL + 0.6)));
    if (kf > 0 && !root.style.getPropertyValue("--mf-end")) {
      const nx = document.querySelector(".sc-measure") || document.querySelector("main");
      const bg = nx && getComputedStyle(nx).backgroundColor;
      root.style.setProperty("--mf-end", bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#fff");
    }
    const ks = kf.toFixed(3);
    if (ks !== fade._o) { fade._o = ks; fade.style.opacity = ks; }
  }

  // ---------- loop: draws only while something moves ----------
  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - cur) < 0.0015) cur = target;
    // the film is only on screen while the section is in view
    const s = scrollS, inView = s > -1.05 && s < TOTAL + TAIL + 1;
    if (ready && inView && (need || Math.abs(cur - drawnT) > 1e-4)) { L.render(sceneAt(cur)); drawnT = cur; need = false; }
    updateCopy(dt);
    if (cur !== target || moving) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function onScroll() {
    scrollS = scrollPos();
    target = Math.min(END, timeAt(scrollS));
    kick();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { resize(); onScroll(); });
  if (window.ResizeObserver) new ResizeObserver(() => { geo = null; onScroll(); }).observe(document.body);
  resize();
  onScroll();
  cur = target;
  // start when the page has its first picture up, so the model never competes with the page itself
  const go = () => (window.GS1Lines ? start() : setTimeout(go, 50));
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
})();
