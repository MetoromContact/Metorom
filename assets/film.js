/* Ground Sound I — scroll-driven film for the product page.
   The render is a frame sequence (assets/film/f0001.webp …) drawn to a canvas.
   Scrolling sets the film position; the picture glides to it, and when scrolling stops
   the page settles on the nearest part so each explanation can be read in full.
   Regenerate the frames from a new render with tools/film-frames.sh. */
(() => {
  const root = document.getElementById("metorom-film");
  if (!root) return;

  const FRAMES = 588; // 15 fps; the last black frames of the render are left out
  const FPS = 15;
  const SRC = (i) => `/assets/film/f${String(i + 1).padStart(4, "0")}.webp`;

  // [start s, end s, scroll weight (screens), side, dark text?, copy]
  const PARTS = [
    { t: [0, 9.6], w: 2.1, side: "l", kind: "intro",
      en: { over: "Ground Sound Ⅰ · Three-way monitor", title: "Earthed sound.", body: "A three-way monitor made for listening from the floor, with your whole body." },
      ja: { over: "地音Ⅰ · 3ウェイモニター", title: "腰を下せば、\n心は静まる。", body: "畳や絨毯など、床の上で最高の音を味わうための3ウェイモニタースピーカー。" } },
    { t: [9.6, 12.4], w: 1, side: "r",
      en: { over: "One form · three paths", title: "Three parts,\none system.", body: "Horn, midrange pair, and bass cabinet each keep a form of their own." },
      ja: { over: "ひとつのかたち · 3つの経路", title: "3つのパート、\nひとつのシステム。", body: "ホーン、2基の中域、低域キャビネット。それぞれが自分のかたちを持っています。" } },
    { t: [12.4, 14.9], w: 1, side: "r",
      en: { over: "2 × Alpha 6A", title: "Midrange pair", body: "Voices and most instruments live here. Each driver sits in its own enclosure, apart from the cabinet." },
      ja: { over: "Alpha 6A × 2", title: "中域ドライバー", body: "声や多くの楽器が響く帯域。各ドライバーは、キャビネットから離れた専用のエンクロージャーに収まります。" } },
    { t: [14.9, 17.0], w: 0.9, side: "r",
      en: { over: "Modular", title: "Separate mounts", body: "Each enclosure rests on its own mount, so the parts stay apart and the system stays modular." },
      ja: { over: "モジュラー構造", title: "独立した取り付け", body: "各エンクロージャーは専用の取り付け部に載り、パーツ同士を離したまま、モジュラー構造を保ちます。" } },
    { t: [17.0, 20.7], w: 1.1, side: "r",
      en: { over: "BMS 4540ND + horn", title: "The horn", body: "A compression driver and biradial horn carry the highs into the room. The horn is made from aged Japanese maple." },
      ja: { over: "BMS 4540ND ＋ ホーン", title: "ホーン", body: "コンプレッションドライバーとバイラジアル・ホーンが、高域を部屋へと導きます。ホーンは日本の熟成メープル材から。" } },
    { t: [20.7, 22.9], w: 0.9, side: "l",
      en: { over: "Support", title: "Horn arm", body: "A single arm holds the horn between the midrange pair." },
      ja: { over: "支持部", title: "ホーンのアーム", body: "1本のアームが、2基の中域のあいだにホーンを支えます。" } },
    { t: [22.9, 25.4], w: 1, side: "r",
      en: { over: "Amplifier · DSP", title: "Tuned to your room", body: "Built-in amplification and 96 kHz DSP. Crossover, EQ, and delay adjust to the room and to how you listen." },
      ja: { over: "アンプ · DSP", title: "部屋に合わせて整える", body: "アンプと96 kHz DSPを内蔵。クロスオーバー、イコライザー、ディレイを、部屋や聴き方に合わせて調整できます。" } },
    { t: [25.4, 28.7], w: 1, side: "l",
      en: { over: "Stand", title: "Wooden feet", body: "Two wooden feet lift the cabinet just off the floor, where the listening happens." },
      ja: { over: "スタンド", title: "木の脚", body: "2本の木の脚が、キャビネットを床からわずかに持ち上げます。" } },
    { t: [28.7, 31.9], w: 1, side: "l",
      en: { over: "1 × LAB 12", title: "Bass cabinet", body: "The LAB 12 handles the lows from its own sealed cabinet beneath the horn and midrange." },
      ja: { over: "LAB 12 × 1", title: "低域キャビネット", body: "LAB 12が、ホーンと中域の下にある専用の密閉型キャビネットから低域を担います。" } },
    { t: [31.9, 33.3], w: 0.9, kind: "scene", en: { over: "In use · 01", title: "On the floor" }, ja: { over: "暮らしの中で · 01", title: "床に座って" } },
    { t: [33.3, 35.6], w: 0.9, kind: "scene", en: { over: "In use · 02", title: "In the living room" }, ja: { over: "暮らしの中で · 02", title: "リビングで" } },
    { t: [35.6, 37.9], w: 0.9, kind: "scene", en: { over: "In use · 03", title: "Under the open sky" }, ja: { over: "暮らしの中で · 03", title: "空の下で" } },
    { t: [37.9, FRAMES / FPS], w: 0.9, kind: "scene", en: { over: "In use · 04", title: "Into the night" }, ja: { over: "暮らしの中で · 04", title: "夜の中へ" } },
  ];
  const TAIL = 0.5; // extra screens after the last part before the page moves on
  const TOTAL = PARTS.reduce((a, p) => a + p.w, 0);
  let acc = 0;
  for (const p of PARTS) { p.s0 = acc; acc += p.w; p.s1 = acc; }

  // ---------- DOM ----------
  root.className = "mf";
  root.style.height = `calc(${(TOTAL + TAIL) * 100}svh + 100svh)`;
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>
    <div class="mf__copy"></div><div class="mf__fade"></div><div class="mf__progress" aria-hidden="true"><span></span></div></div>`;
  const stage = root.querySelector(".mf__stage");
  const canvas = root.querySelector(".mf__canvas");
  const copyBox = root.querySelector(".mf__copy");
  const bar = root.querySelector(".mf__progress span");
  const fade = root.querySelector(".mf__fade");
  const ctx = canvas.getContext("2d", { alpha: false });
  const els = PARTS.map((p, i) => {
    const d = document.createElement("div");
    d.className = `mf__part mf__part--${p.kind || "detail"} mf__part--${p.side || "l"}`;
    d.dataset.i = i;
    copyBox.appendChild(d);
    return d;
  });
  const lang = () => (document.documentElement.lang || "ja").toLowerCase().startsWith("ja") ? "ja" : "en";
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  function fillCopy() {
    const l = lang();
    PARTS.forEach((p, i) => {
      const c = p[l];
      const H = p.kind === "intro" ? "h2" : "h3";
      els[i].innerHTML = `<p class="mf__over">${esc(c.over)}</p><${H} class="mf__title">${esc(c.title)}</${H}>${c.body ? `<p class="mf__body">${esc(c.body)}</p>` : ""}`;
    });
  }
  fillCopy();
  new MutationObserver(fillCopy).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // ---------- frames: coarse first, then fill in ----------
  const imgs = new Array(FRAMES).fill(null);
  const ready = new Uint8Array(FRAMES);
  const order = [];
  for (const step of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
  let next = 0, inflight = 0;
  function pump() {
    while (inflight < 6 && next < order.length) {
      const i = order[next++];
      const im = new Image();
      im.decoding = "async";
      inflight++;
      im.onload = () => { imgs[i] = im; ready[i] = 1; inflight--; if (Math.abs(i - shown) < 40) { need = true; kick(); } pump(); };
      im.onerror = () => { inflight--; pump(); };
      im.src = SRC(i);
    }
  }
  pump();
  const nearest = (f) => {
    for (let d = 0; d < FRAMES; d++) {
      if (f - d >= 0 && ready[f - d]) return f - d;
      if (f + d < FRAMES && ready[f + d]) return f + d;
    }
    return -1;
  };

  // ---------- scroll → film time ----------
  const unit = () => stage.offsetHeight || window.innerHeight; // one screen
  const sectionTop = () => root.getBoundingClientRect().top + window.scrollY;
  const scrollPos = () => (window.scrollY - sectionTop()) / unit(); // in screens
  function timeAt(s) {
    if (s <= 0) return 0;
    for (const p of PARTS) if (s < p.s1) return p.t[0] + ((s - p.s0) / p.w) * (p.t[1] - p.t[0]);
    return PARTS[PARTS.length - 1].t[1];
  }

  // ---------- drawing ----------
  const probe = document.createElement("canvas");
  probe.width = 32; probe.height = 18;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  let W = 0, H = 0, DPR = 1, shown = -1, drawnFrame = -2, need = true, cur = 0, target = 0, last = 0;
  function resize() {
    const r = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    root.classList.toggle("is-portrait", W / H < 1.2);
    need = true;
  }
  const avg = (d, y0, y1) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < 32; x++) { const k = (y * 32 + x) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
    return [r / n, g / n, b / n].map(Math.round);
  };
  function draw(f) {
    const k = nearest(f);
    if (k < 0) return;
    if (k === drawnFrame && !need) return;
    drawnFrame = k; need = false;
    const im = imgs[k];
    pctx.drawImage(im, 0, 0, 32, 18);
    const px = pctx.getImageData(0, 0, 32, 18).data;
    const top = avg(px, 0, 2), bot = avg(px, 16, 18);
    const ar = im.naturalWidth / im.naturalHeight;
    let dw, dh;
    const cover = W / H > 1.2 && Math.abs(W / H - ar) / ar < 0.3;
    if (cover) { dw = Math.max(W, H * ar); dh = dw / ar; }
    else { dw = Math.min(W, H * ar * 1.0); dh = dw / ar; }
    const dx = (W - dw) / 2;
    const dy = cover ? (H - dh) / 2 : Math.max(0, H * 0.42 - dh / 2);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = `rgb(${top})`; ctx.fillRect(0, 0, W, dy + dh / 2);
    ctx.fillStyle = `rgb(${bot})`; ctx.fillRect(0, dy + dh / 2, W, H - dy - dh / 2);
    ctx.drawImage(im, dx, dy, dw, dh);
    if (!cover) {
      // feather the picture into the page so there is no visible frame
      const fz = Math.min(28, dh * 0.08);
      let g = ctx.createLinearGradient(0, dy, 0, dy + fz);
      g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgba(${top},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, dy - 1, W, fz + 1);
      g = ctx.createLinearGradient(0, dy + dh - fz, 0, dy + dh);
      g.addColorStop(0, `rgba(${bot},0)`); g.addColorStop(1, `rgb(${bot})`);
      ctx.fillStyle = g; ctx.fillRect(0, dy + dh - fz, W, fz + 1);
    }
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    root.classList.toggle("is-dark", lum(W / H < 1.2 ? bot : top) < 120);
    root.style.setProperty("--mf-top", `rgb(${top})`);
    root.style.setProperty("--mf-bot", `rgb(${bot})`);
  }

  function frameFor(t) { return Math.max(0, Math.min(FRAMES - 1, Math.round(t * FPS))); }
  function updateCopy(s) {
    PARTS.forEach((p, i) => {
      const q = (s - p.s0) / p.w;
      const on = p.kind === "intro" ? s < p.s0 + p.w * 0.45 : q > 0.14 && q < 0.86;
      els[i].classList.toggle("is-on", on);
    });
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, s / TOTAL))})`;
    // after the last scene the picture dissolves into the colour of the section that follows
    const k = Math.max(0, Math.min(1, (s - TOTAL) / (TAIL + 0.6)));
    if (k > 0 && !root.style.getPropertyValue("--mf-end")) {
      const nx = document.querySelector(".sc-measure") || document.querySelector("main");
      const bg = nx && getComputedStyle(nx).backgroundColor;
      root.style.setProperty("--mf-end", bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#fff");
    }
    fade.style.opacity = k;
  }

  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 95));
    if (Math.abs(target - cur) < 0.004) cur = target;
    shown = frameFor(cur);
    draw(shown);
    if (cur !== target || need) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function onScroll() {
    const s = scrollPos();
    target = timeAt(s);
    updateCopy(s);
    kick();
  }

  // ---------- settle on the nearest part when scrolling stops ----------
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stops = PARTS.map((p) => (p.kind === "intro" ? 0 : (p.s0 + p.s1) / 2));
  let idle = 0, glide = 0, touching = false, lastY = window.scrollY, dir = 1;
  function settle() {
    if (reduce || touching || glide) return;
    const s = scrollPos();
    if (s < -0.02 || s > TOTAL - 0.05) return;
    let a = 0;
    for (let i = 0; i < stops.length; i++) if (stops[i] <= s + 0.001) a = i;
    const b = Math.min(stops.length - 1, a + 1);
    if (Math.abs(stops[a] - s) < 0.01 || a === b) return;
    const f = (s - stops[a]) / (stops[b] - stops[a]);
    const go = dir > 0 ? (f > 0.12 ? b : a) : f < 0.88 ? a : b;
    const y = sectionTop() + stops[go] * unit();
    const y0 = window.scrollY, dist = y - y0, t0 = performance.now();
    const dur = Math.min(1100, Math.max(380, 300 + Math.abs(dist) * 0.55));
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      window.scrollTo({ top: y0 + dist * e, behavior: "instant" });
      lastY = window.scrollY;
      glide = k < 1 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  }
  const stopGlide = () => { if (glide) { cancelAnimationFrame(glide); glide = 0; } };
  window.addEventListener("scroll", () => {
    onScroll();
    if (glide) return;
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 0.5) dir = y > lastY ? 1 : -1;
    lastY = y;
    clearTimeout(idle);
    idle = setTimeout(settle, 180);
  }, { passive: true });
  for (const ev of ["wheel", "keydown", "mousedown"]) window.addEventListener(ev, stopGlide, { passive: true });
  window.addEventListener("touchstart", () => { touching = true; stopGlide(); }, { passive: true });
  const release = () => { touching = false; clearTimeout(idle); idle = setTimeout(settle, 220); };
  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", release, { passive: true });
  window.addEventListener("resize", () => { resize(); onScroll(); });
  resize();
  onScroll();
})();
