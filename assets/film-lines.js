/* Ground Sound I — scroll-driven line film for the product page.
   The speaker is drawn live as a line drawing (assets/gs1-lines.js + assets/model/gs1.bin) instead of
   a frame sequence: about 2 MB instead of 76 MB, sharp at every size, and the picture is only redrawn
   while the view is moving. Scrolling sets the film position and the camera glides to it. The page
   scrolls freely, with no snapping: it stays wherever the reader stops.
   The model data is made from the Blender OBJ export with tools/gs1-parse-obj.py + tools/gs1-build.py. */
(() => {
  const root = document.getElementById("metorom-film");
  if (!root) return;

  const END = 63.3; // length of the film in seconds of "film time"
  const PARTS = [
    { t: [0, 9.7], w: 2.3, side: "l", kind: "intro",
      en: { title: "Earthed\nSound.", body: "A three-way monitor speaker for listening on the floor." },
      ja: { title: "腰を下せば、\n心は静まる。", body: "床で聴くための3ウェイモニタースピーカー。" } },
    { t: [9.7, 12.3], w: 1, side: "r",
      en: { title: "Bass Cabinet", body: "A LAB 12 woofer in a sealed cabinet handles the low end." },
      ja: { title: "低域キャビネット", body: "密閉キャビネットのLAB 12が低域を担当します。" } },
    { t: [12.3, 14.9], w: 1, side: "r",
      en: { title: "Midrange Pods", body: "An Alpha 6A in each pod covers voices and most instruments." },
      ja: { title: "中域ポッド", body: "各ポッドのAlpha 6Aが、声と多くの楽器の帯域を担当します。" } },
    { t: [14.9, 16.9], w: 0.9, side: "r",
      en: { title: "Midrange Leg", body: "Each pod sits on its own leg, separate from the cabinet." },
      ja: { title: "中域の脚", body: "各ポッドは専用の脚で、キャビネットから離して置かれます。" } },
    { t: [16.9, 20.1], w: 1.1, side: "r",
      en: { title: "Horn", body: "A compression driver and biradial horn handle the highs. The horn is aged Japanese maple." },
      ja: { title: "ホーン", body: "コンプレッションドライバーとバイラジアル・ホーンが高域を担当。ホーンは熟成させた日本のメープル材です。" } },
    { t: [20.1, 22.6], w: 0.9, side: "r",
      en: { title: "Horn Leg", body: "One leg holds the horn at the listening height" },
      ja: { title: "ホーンの脚", body: "1本の脚が、ホーンを聴く人の耳の高さに支えます。" } },
    { t: [22.6, 25.8], w: 1, side: "r",
      en: { title: "Tuned to Your Room", body: "Built-in amplifiers and 96 kHz DSP set crossover, EQ and delay for your room." },
      ja: { title: "部屋に合わせて整える", body: "アンプと96 kHz DSPを内蔵。部屋に合わせてクロスオーバー、EQ、ディレイを設定します。" } },
    { t: [25.8, 29.3], w: 1, side: "l",
      en: { title: "Three Parts,\nOne System.", body: "Horn, midrange pods and bass cabinet work as one system." },
      ja: { title: "3つのパート、\nひとつのシステム。", body: "ホーン、中域ポッド、低域キャビネットがひとつのシステムとして鳴ります。" } },
    { t: [29.3, 38.5], w: 1.6, kind: "scene",
      en: { title: "Leveled Listening", body: "Sit on the floor. Every driver points at you." },
      ja: { title: "目線をそろえて聴く", body: "床に座ると、すべてのドライバーがあなたに向きます。" } },
    { t: [38.5, 42.8], w: 1, kind: "scene",
      en: { title: "Together, on the floor" },
      ja: { title: "床で、ともに" } },
    { t: [42.8, 46.2], w: 1, kind: "scene",
      en: { title: "Ears at Horn Height", body: "Seated on the floor, your ears are level with the horn." },
      ja: { title: "耳とホーンが同じ高さに", body: "床に座ると、耳がホーンと同じ高さになります。" } },
    { t: [46.2, 50.4], w: 1, side: "r",
      en: { title: "", body: "" },
      ja: { title: "", body: "" } },
    { t: [50.4, 55.6], w: 1.4, side: "r",
      en: { title: "Sound Profile", body: "Choose from whatever flavor you like" },
      ja: { title: "サウンドプロファイル", body: "お好みの音色を選べます。" } },
    { t: [55.6, END], w: 1.3, side: "l",
      en: { title: "Room correction", body: "A mic measures the room. The DSP corrects the response." },
      ja: { title: "ルーム補正", body: "マイクで部屋を測定し、DSPが特性を補正します。" } },
  ];
  const PLACE = [[0.037, 0.444], [0.731, 0.444], [0.731, 0.456], [0.731, 0.6], [0.731, 0.444], [0.556, 0.6], [0.037, 0.2], [0.037, 0.511], [0.394, 0.2], [0.037, 0.2], [0.731, 0.2], [0.713, 0.511], [0.731, 0.511], [0.037, 0.456]];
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
  // the GROUND SOUND wordmark sits faintly behind the opening screen, drawn like a product sketch,
  // and leaves with the intro's words
  const MARK = `<svg class="mf__mark" viewBox="2.3 312 308.1 146" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
<defs>
<filter id="gsm-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>
<filter id="gsm-marker" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035 .6" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/></filter>
<pattern id="gsm-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3.2" stroke="#101d8f" stroke-width=".55"/></pattern>
<path id="gsm-g" d="M125.54 440.99C121.98 440.99 118.84 440.21 116.12 438.65C113.40 437.09 111.30 434.89 109.81 432.04C108.32 429.20 107.58 425.90 107.58 422.15C107.58 422.15 107.58 347.27 107.58 347.27C107.58 343.52 108.32 340.22 109.81 337.37C111.30 334.52 113.40 332.32 116.12 330.76C118.84 329.20 121.98 328.42 125.54 328.42C129.10 328.42 132.24 329.20 134.96 330.76C137.68 332.32 139.79 334.52 141.27 337.37C142.76 340.22 143.51 343.52 143.51 347.27C143.51 347.27 143.51 422.15 143.51 422.15C143.51 425.90 142.76 429.20 141.27 432.04C139.79 434.89 137.68 437.09 134.96 438.65C132.24 440.21 129.10 440.99 125.54 440.99ZM125.54 433.92C127.65 433.92 129.51 433.45 131.11 432.50C132.72 431.55 133.96 430.20 134.84 428.46C135.72 426.71 136.16 424.69 136.16 422.39C136.16 422.39 136.16 347.02 136.16 347.02C136.16 344.72 135.72 342.70 134.84 340.96C133.96 339.21 132.72 337.86 131.11 336.91C129.51 335.96 127.65 335.49 125.54 335.49C123.43 335.49 121.57 335.96 119.97 336.91C118.36 337.86 117.12 339.21 116.24 340.96C115.36 342.70 114.92 344.72 114.92 347.02C114.92 347.02 114.92 422.39 114.92 422.39C114.92 424.69 115.36 426.71 116.24 428.46C117.12 430.20 118.36 431.55 119.97 432.50C121.57 433.45 123.43 433.92 125.54 433.92ZM173.28 440.99C169.50 440.99 166.28 440.25 163.59 438.76C160.91 437.27 158.86 435.10 157.46 432.25C156.05 429.41 155.35 425.98 155.35 421.97C155.35 421.97 155.35 328.95 155.35 328.95C155.35 328.95 162.52 328.95 162.52 328.95C162.52 328.95 162.52 422.22 162.52 422.22C162.52 425.94 163.46 428.83 165.33 430.87C167.21 432.90 169.86 433.92 173.28 433.92C176.72 433.92 179.39 432.90 181.28 430.87C183.16 428.83 184.11 425.94 184.11 422.22C184.11 422.22 184.11 328.95 184.11 328.95C184.11 328.95 191.28 328.95 191.28 328.95C191.28 328.95 191.28 421.97 191.28 421.97C191.28 425.98 190.57 429.41 189.17 432.25C187.76 435.10 185.71 437.27 183.02 438.76C180.32 440.25 177.07 440.99 173.28 440.99ZM203.10 328.95C203.10 328.95 209.61 328.95 209.61 328.95C209.61 328.95 234.60 415.42 234.60 415.42C234.60 415.42 233.76 416.33 233.76 416.33C233.76 416.33 233.76 328.95 233.76 328.95C233.76 328.95 240.86 328.95 240.86 328.95C240.86 328.95 240.86 440.99 240.86 440.99C240.86 440.99 234.29 440.99 234.29 440.99C234.29 440.99 209.36 354.63 209.36 354.63C209.36 354.63 210.21 353.71 210.21 353.71C210.21 353.71 210.21 440.99 210.21 440.99C210.21 440.99 203.10 440.99 203.10 440.99C203.10 440.99 203.10 328.95 203.10 328.95ZM257.55 434.17C257.55 434.17 269.12 434.17 269.12 434.17C272.89 434.17 275.82 433.19 277.89 431.23C279.97 429.28 281.00 426.52 281.00 422.96C281.00 422.96 281.00 346.99 281.00 346.99C281.00 343.42 279.97 340.66 277.89 338.71C275.82 336.75 272.89 335.77 269.12 335.77C269.12 335.77 257.55 335.77 257.55 335.77C257.55 335.77 257.55 328.95 257.55 328.95C257.55 328.95 268.91 328.95 268.91 328.95C273.01 328.95 276.51 329.66 279.42 331.09C282.33 332.52 284.54 334.61 286.06 337.35C287.59 340.09 288.35 343.40 288.35 347.27C288.35 347.27 288.35 422.67 288.35 422.67C288.35 426.54 287.59 429.85 286.06 432.59C284.54 435.33 282.32 437.42 279.40 438.85C276.48 440.28 272.98 440.99 268.87 440.99C268.87 440.99 257.55 440.99 257.55 440.99C257.55 440.99 257.55 434.17 257.55 434.17ZM252.70 328.95C252.70 328.95 259.87 328.95 259.87 328.95C259.87 328.95 259.87 440.99 259.87 440.99C259.87 440.99 252.70 440.99 252.70 440.99C252.70 440.99 252.70 328.95 252.70 328.95ZM22.29 365.57L22.29 343.11Q22.29 336.48 26.50 332.45Q30.71 328.42 37.62 328.42Q42.16 328.42 45.65 330.18Q49.14 331.95 51.09 335.22Q53.03 338.50 53.03 342.68L53.03 344.62Q53.03 345.48 52.17 345.48L46.70 345.48Q45.83 345.48 45.83 344.62L45.83 342.68Q45.83 339.15 43.60 336.92Q41.37 334.68 37.62 334.68Q33.95 334.68 31.68 336.99Q29.42 339.29 29.42 342.96L29.42 365.72Q29.42 369.39 31.72 371.69Q34.02 374.00 37.77 374.00Q41.44 374.00 43.64 371.87Q45.83 369.75 45.83 366.15L45.83 359.45Q45.83 359.31 45.69 359.31L38.13 359.31Q37.26 359.31 37.26 358.44L37.26 353.98Q37.26 353.12 38.13 353.12L52.17 353.12Q53.03 353.12 53.03 353.98L53.03 365.21Q53.03 372.27 48.86 376.26Q44.68 380.26 37.62 380.26Q30.71 380.26 26.50 376.23Q22.29 372.20 22.29 365.57ZM88.41 378.46L80.05 357.00Q80.05 356.86 79.91 356.86L72.21 356.86Q72.06 356.86 72.06 357.00L72.06 378.24Q72.06 379.11 71.20 379.11L65.73 379.11Q64.86 379.11 64.86 378.24L64.86 329.28Q64.86 328.42 65.73 328.42L81.85 328.42Q87.97 328.42 91.68 332.42Q95.39 336.41 95.39 342.89Q95.39 347.79 93.12 351.28Q90.85 354.77 86.97 356.07Q86.82 356.07 86.89 356.21L95.68 378.03L95.75 378.39Q95.75 379.11 94.96 379.11L89.34 379.11Q88.69 379.11 88.41 378.46ZM72.06 334.83L72.06 350.96Q72.06 351.10 72.21 351.10L80.92 351.10Q84.16 351.10 86.17 348.87Q88.19 346.64 88.19 342.96Q88.19 339.22 86.21 336.95Q84.23 334.68 80.92 334.68L72.21 334.68Q72.06 334.68 72.06 334.83ZM65.01 427.38L65.01 425.44Q65.01 424.57 65.87 424.57L71.20 424.57Q72.06 424.57 72.06 425.44L72.06 427.02Q72.06 430.48 74.44 432.60Q76.81 434.73 80.85 434.73Q84.45 434.73 86.53 432.78Q88.62 430.84 88.62 427.67Q88.62 425.58 87.58 424.00Q86.53 422.41 84.48 421.08Q82.43 419.75 78.54 417.66Q74.15 415.36 71.52 413.52Q68.89 411.69 67.13 408.95Q65.37 406.21 65.37 402.25Q65.37 396.13 69.36 392.64Q73.36 389.15 79.98 389.15Q84.52 389.15 88.01 390.88Q91.50 392.61 93.45 395.77Q95.39 398.94 95.39 403.12L95.39 404.77Q95.39 405.64 94.53 405.64L89.13 405.64Q88.26 405.64 88.26 404.77L88.26 403.26Q88.26 399.81 85.99 397.61Q83.73 395.41 79.84 395.41Q76.38 395.41 74.44 397.18Q72.49 398.94 72.49 402.18Q72.49 404.27 73.43 405.78Q74.37 407.29 76.38 408.59Q78.40 409.89 82.36 411.90Q87.33 414.71 89.88 416.55Q92.44 418.38 94.09 420.97Q95.75 423.57 95.75 427.31Q95.75 433.57 91.65 437.28Q87.54 440.99 80.56 440.99Q75.95 440.99 72.42 439.30Q68.89 437.61 66.95 434.55Q65.01 431.49 65.01 427.38Z"/>
</defs>
<g stroke="#101d8f" stroke-width=".35" fill="none" stroke-linecap="round" filter="url(#gsm-rough)">
<path d="M8.3 328.4H304.4 M14.3 384.7H298.4 M6.3 441H306.4 M107.6 316V454M288.4 318V452M22.3 320V450"/>
<path d="M12.3 329.1H294.4 M10.3 440.3H300.4" stroke-opacity=".6"/>
</g>
<use href="#gsm-g" transform="translate(4.5 4)" fill="url(#gsm-hatch)"/>
<use href="#gsm-g" fill="#101d8f" fill-opacity=".38" filter="url(#gsm-marker)"/>
<g fill="none" stroke="#101d8f" stroke-linejoin="round" filter="url(#gsm-rough)">
<use href="#gsm-g" stroke-width=".9"/>
<use href="#gsm-g" transform="translate(.7 -.5)" stroke-width=".45" stroke-opacity=".7"/>
</g>
</svg>`;
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>${MARK}<svg class="mf__ink" aria-hidden="true" focusable="false"><g class="mf__ink-r"></g><path class="mf__ink-a"/><path class="mf__ink-d"/></svg>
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
      const pv = window.MTTextPreview && window.MTTextPreview.film(i, l); // text editor preview (assets/textedit/preview.js)
      const c = pv ? { ...p[l], ...pv } : p[l];
      const H = p.kind === "intro" ? "h2" : "h3";
      els[i].innerHTML = `${c.title ? `<${H} class="mf__title">${esc(c.title)}</${H}>` : ""}${c.body ? `<p class="mf__body">${esc(c.body)}</p>` : ""}`;
      els[i].dataset.w = "";
      if (geom[i]) { geom[i].ew = -1; geom[i].v = geom[i].tf = null; }
    });
  }
  fillCopy();
  new MutationObserver(fillCopy).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.addEventListener("mt-textpreview", fillCopy);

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
  // two looks: a product-design marker sketch (default) and watercolour (/product/?look=watercolour)
  const LOOK = /wash|watercolou?r/.test(location.search) ? "wash" : "marker";
  const MK = LOOK === "marker";
  const BG = [0.957, 0.953, 0.937]; // #f4f3ef
  const BLUE = [0.16, 0.2, 0.6], DARK = [0.2, 0.21, 0.25], METAL = [0.6, 0.62, 0.67], SKIN = [0.66, 0.68, 0.76];
  const MCOL = { housing: BLUE, podL: BLUE, podR: BLUE, horn: BLUE, hornCover: BLUE,
    lab12: DARK, midL: DARK, midR: DARK, plate: METAL, hornDriver: METAL, hornStand: METAL, standL: METAL, standR: METAL,
    connectors: METAL, plugs: DARK, wire: DARK };
  const LINE = MK ? [0.1, 0.1, 0.16] : null;
  const INK = [0.118, 0.141, 0.537]; // #1E2489
  const FLOOR = -6.0; // the floor the cabinet stands on
  const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const sm = (x) => x * x * (3 - 2 * x);
  const win = (t, a, b, f = 0.45) => sm(ramp(t, a - f, a + f)) * (1 - sm(ramp(t, b - f, b + f)));
  const lerp = (a, b, k) => a + (b - a) * k;
  const PI = Math.PI;

  // camera shots: what it looks at, from which side (yaw from the front, toward the left side),
  // how high, how far, and where the subject sits in the window (sx, sy: halves of the window)
  const C = [0.3, 3.0, 0], SCREEN = [-4.83, 1.45, -9.5];
  const SHOT = {
    intro0: { tg: C, yaw: -0.75, pitch: 0.2, dist: 64, sx: 0.3, sy: 0 },
    intro1: { tg: C, yaw: 0.5, pitch: 0.26, dist: 62, sx: 0.3, sy: 0 },
    bass: { tg: [0.8, 0, 0], yaw: 0.78, pitch: 0.12, dist: 52, sx: -0.3, sy: 0 },
    pods: { tg: [1.3, 9.2, -9.2], yaw: 0.6, pitch: 0.24, dist: 30, sx: -0.3, sy: 0 },
    leg: { tg: [1.0, 6.4, -9.2], yaw: 0.95, pitch: 0.1, dist: 17, sx: -0.3, sy: 0.05 },
    horn: { tg: [2.6, 9.95, 0], yaw: 0.38, pitch: 0.38, dist: 30, sx: -0.3, sy: 0 },
    hleg: { tg: [-1.4, 7.6, 0], yaw: 1.3, pitch: 0.06, dist: 17, sx: -0.32, sy: 0.08 },
    tuned: { tg: [-2.5, 3, 0], yaw: PI + 0.62, pitch: 0.16, dist: 58, sx: 0.28, sy: 0 },
    three: { tg: [0.3, 5.5, 0], yaw: 0.55, pitch: 0.24, dist: 76, sx: 0.28, sy: 0 },
    level: { tg: [32, -1, 0], yaw: 0.5, pitch: 0.42, dist: 182, sx: 0, sy: -0.14 },
    level2: { tg: [32, -1, 0], yaw: 0.3, pitch: 0.36, dist: 172, sx: 0, sy: -0.14 },
    together: { tg: [50, 3, 42], yaw: PI / 2 - 0.14, pitch: 0.07, dist: 76, sx: 0, sy: -0.12 },
    together2: { tg: [50, 3, 42], yaw: PI / 2 - 0.02, pitch: 0.05, dist: 72, sx: 0, sy: -0.12 },
    ears: { tg: [36, 3, 41], yaw: PI / 2 - 0.24, pitch: 0.11, dist: 108, sx: 0, sy: -0.1 },
    back: { tg: [-4.9, 0, -9.2], yaw: PI + 0.55, pitch: 0.12, dist: 38, sx: -0.36, sy: 0 },
    back2: { tg: [-4.9, 0.4, -9.2], yaw: PI + 0.28, pitch: 0.1, dist: 27, sx: -0.34, sy: 0 },
    room: { tg: [30, 16, -4], yaw: 0.95, pitch: 0.36, dist: 185, sx: 0.2, sy: -0.02 },
    room2: { tg: [30, 16, -4], yaw: 0.75, pitch: 0.32, dist: 175, sx: 0.2, sy: -0.02 },
    profile: { tg: SCREEN, yaw: PI - 0.12, pitch: 0.05, dist: 5.3, sx: -0.28, sy: 0 },
    profile2: { tg: SCREEN, yaw: PI - 0.03, pitch: 0.03, dist: 4.8, sx: -0.28, sy: 0 },
  };
  const KEYS = [[0, "intro0"], [9.0, "intro1"], [10.6, "bass"], [11.7, "bass"], [13.1, "pods"], [14.3, "pods"],
    [15.6, "leg"], [16.4, "leg"], [17.8, "horn"], [19.5, "horn"], [20.9, "hleg"], [21.9, "hleg"], [23.6, "tuned"], [25.1, "tuned"],
    [26.7, "three"], [28.9, "three"], [31.0, "level"], [37.8, "level2"], [39.6, "together"], [42.2, "together2"],
    [44.0, "ears"], [45.7, "ears"], [47.6, "back"], [49.9, "back2"],
    [51.3, "profile"], [53.2, "profile"], [55.6, "profile2"], [58.9, "room"], [END, "room2"]];
  function shotAt(t, ar) {
    let i = 0;
    while (i < KEYS.length - 1 && KEYS[i + 1][0] <= t) i++;
    const A = SHOT[KEYS[i][1]], j = Math.min(KEYS.length - 1, i + 1), B = SHOT[KEYS[j][1]];
    const k = j === i ? 0 : sm(ramp(t, KEYS[i][0], KEYS[j][0]));
    const tg = [0, 1, 2].map((n) => lerp(A.tg[n], B.tg[n], k));
    const yaw = lerp(A.yaw, B.yaw, k), pitch = lerp(A.pitch, B.pitch, k);
    let dist = lerp(A.dist, B.dist, k), sx = lerp(A.sx, B.sx, k), sy = lerp(A.sy, B.sy, k);
    if (ar < 1.2) { dist *= Math.min(2.1, Math.max(1, 0.92 / ar)); sx = 0; sy = 0.26; } // phones: the picture fills the width above the words
    const eye = [tg[0] + dist * Math.cos(pitch) * Math.cos(yaw), tg[1] + dist * Math.sin(pitch), tg[2] + dist * Math.cos(pitch) * Math.sin(yaw)];
    return { eye, target: tg, fov: 0.6, shift: [sx, sy] };
  }

  // which parts each chapter is about
  const GROUP = {
    bass: ["housing", "lab12"],
    pods: ["podL", "podR", "midL", "midR"],
    legs: ["standL", "standR"],
    horn: ["horn", "hornDriver", "hornCover"],
    hleg: ["hornStand"],
    back: ["plate", "knob", "connectors", "plugs", "wire"],
  };
  const DETAIL = [[1, "bass"], [2, "pods"], [3, "legs"], [4, "horn"], [5, "hleg"], [6, "back"]];
  const chapterWin = (i, t) => win(t, PARTS[i].t[0], PARTS[i].t[1]);
  // "Three parts, one system": the three parts lift apart and settle back together
  const EXPLODE = (t) => sm(ramp(t, 25.9, 26.9)) * (1 - sm(ramp(t, 28.1, 29.1)));
  const OFF = {
    horn: [0, 7, 0], hornDriver: [0, 7, 0], hornCover: [0, 7, 0],
    hornStand: [0, 3.5, 0], connectors: [0, 3.5, 0], plugs: [0, 3.5, 0], wire: [0, 3.5, 0],
    podL: [0, 4.5, 4], midL: [0, 4.5, 4], standL: [0, 2, 4],
    podR: [0, 4.5, -4], midR: [0, 4.5, -4], standR: [0, 2, -4],
  };
  // the floor scenes: the speaker moves out to its place in a listening room and a second one joins
  const SCENE = (t) => sm(ramp(t, 29.2, 30.6)) * (1 - sm(ramp(t, 46.0, 47.3)));
  const SZ = 42; // half the distance between the two speakers in the floor scenes
  const S1 = { x: 0, z: SZ, a: Math.atan2(SZ, 66) }, S2 = { x: 0, z: -SZ, a: -Math.atan2(SZ, 66) };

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
  const SCR = { x: -4.815, z0: -10.22, z1: -8.78, y0: 1.07, y1: 1.83 };
  const sp = (u, v) => [SCR.x, lerp(SCR.y0, SCR.y1, v), lerp(SCR.z0, SCR.z1, u)];
  function poly(out, pts) { for (let i = 0; i < pts.length - 1; i++) out.push(...pts[i], ...pts[i + 1]); }
  // the back screen, animated in line art like the old film: a header, then per chapter a measuring
  // sweep (room correction) or a curve moving between the four profiles
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const sm2 = (x) => x * x * (3 - 2 * x);
  function circle(out, u, v, r, n = 10) { const pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI; pts.push([SCR.x, lerp(SCR.y0, SCR.y1, v) + Math.sin(a) * r, lerp(SCR.z0, SCR.z1, u) + Math.cos(a) * r]); } poly(out, pts); }
  // the knob right of the screen: one click per profile on the screen
  const KNOB = { x: -5.13, y: 1.548, z: -8.01, r: 0.3, pos: [-60, -20, 20, 60].map((d) => (d * PI) / 180) };
  function knobAt(t, clock) {
    const prof = win(t, 50.4, 57.0, 0.3);
    let ang = KNOB.pos[0], from = null;
    if (prof > 0.01) {
      const ph = (clock / 1.8) % 4, i0 = Math.floor(ph), f = sm2(Math.min(1, (ph - i0) / 0.45)), i1 = (i0 + 1) % 4;
      ang = lerp(ang, lerp(KNOB.pos[i0], KNOB.pos[i1], f), prof);
      if (f > 0.02 && f < 0.98) from = lerp(KNOB.pos[0], KNOB.pos[i0], prof);
    }
    return { ang, from };
  }
  function knobMatrix(ang) {
    // turn about the knob's own axis (x), around its centre
    const c = Math.cos(ang), s = Math.sin(ang), y = KNOB.y, z = KNOB.z;
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y - c * y + s * z, z - s * y - c * z, 1];
  }
  function screenFrame(t, clock) {
    const out = [];
    // header: a title stroke on the left, three dots on the right
    poly(out, [sp(0.06, 0.9), sp(0.3, 0.9)]); poly(out, [sp(0.06, 0.84), sp(0.2, 0.84)]);
    for (const u of [0.86, 0.9, 0.94]) circle(out, u, 0.88, 0.012, 6);
    const room = 0, prof = win(t, 50.4, 57.0, 0.3);
    if (room > 0.01) {
      // the sweep runs across, the measured response is drawn behind it, then settles flat
      const sweep = (clock / 2.4) % 1.3, k = sm2(ramp(t, 51.6, 53.4));
      const meas = (u) => 0.46 + 0.19 * Math.sin(u * 19 + 0.4) * Math.cos(u * 7) + 0.07 * Math.sin(u * 47 + clock * 0.6);
      const pts = [];
      for (let i = 0; i <= 90; i++) { const u = 0.06 + (0.88 * i) / 90; if (u > 0.06 + 0.88 * Math.min(1, sweep)) break; pts.push(sp(u, lerp(meas(u), 0.46, k))); }
      if (pts.length > 1) poly(out, pts);
      if (sweep < 1) poly(out, [sp(0.06 + 0.88 * sweep, 0.12), sp(0.06 + 0.88 * sweep, 0.78)]);
      poly(out, [sp(0.06, 0.12), sp(0.94, 0.12)]);
      for (let i = 0; i <= 4; i++) poly(out, [sp(0.06 + 0.22 * i, 0.12), sp(0.06 + 0.22 * i, 0.09)]);
    }
    if (prof > 0.01) {
      // Flat, Warm, Clear, Night: the curve eases from one to the next
      const P = [(u) => 0.46, (u) => 0.4 + 0.24 * (1 - u) * (1 - u), (u) => 0.38 + 0.26 * u * u, (u) => 0.46 + 0.05 * Math.sin(u * 9)];
      const ph = (clock / 1.8) % 4, i0 = Math.floor(ph), f = sm2(Math.min(1, (ph - i0) / 0.45)), i1 = (i0 + 1) % 4;
      const cur = (u) => lerp(P[i0](u), P[i1](u), f);
      const pts = [];
      for (let i = 0; i <= 60; i++) { const u = 0.08 + (0.84 * i) / 60; pts.push(sp(u, 0.2 + cur(u) * 0.75)); }
      poly(out, pts);
      for (let j = 0; j < 5; j++) { const u = 0.08 + (0.84 * j) / 4; circle(out, u, 0.2 + cur(u) * 0.75, 0.024, 8); }
      for (let j = 0; j < 4; j++) { const u = 0.14 + j * 0.22; poly(out, [sp(u, 0.1), sp(u + 0.12, 0.1)]); }
      const sel = f < 1 ? lerp(i0, i0 + 1, f) % 4 : i1, su = 0.14 + sel * 0.22;
      poly(out, [sp(su, 0.07), sp(su + 0.12, 0.07)]); poly(out, [sp(su, 0.065), sp(su + 0.12, 0.065)]);
    }
    // dial ticks around the knob and a short arc while it turns (the knob itself is turned in sceneAt)
    {
      const k = knobAt(t, clock), kp = (a, r) => [KNOB.x, KNOB.y + Math.cos(a) * r, KNOB.z + Math.sin(a) * r];
      for (const a of KNOB.pos) poly(out, [kp(a, KNOB.r + 0.07), kp(a, KNOB.r + 0.14)]);
      if (k.from !== null && Math.abs(k.ang - k.from) > 0.035) {
        const n = 14, arcp = []; for (let i = 0; i <= n; i++) arcp.push(kp(lerp(k.from, k.ang, i / n), KNOB.r + 0.24)); poly(out, arcp);
        const sgn = Math.sign(k.ang - k.from), d9 = 0.157;
        poly(out, [kp(k.ang - sgn * d9, KNOB.r + 0.3), kp(k.ang, KNOB.r + 0.24), kp(k.ang - sgn * d9, KNOB.r + 0.18)]);
      }
    }
    return out;
  }

  // ---------- sound: spheres radiating from the drivers, and from whoever is talking ----------
  // Each wavefront is drawn as a sketched sphere: its outline facing the camera plus a horizontal ring.
  // They loop on the clock, so the scene keeps breathing when the reader stops scrolling.
  function dome(outRim, outRing, c, f, r, cap = 1.05) {
    // a wavefront heading along f: the cap's edge and two arcs across it, drawn as pencil strokes
    f = M().norm(f);
    const u = M().norm(M().cross(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = M().cross(f, u);
    const P = (th, ax, ay) => [c[0] + r * (Math.cos(th) * f[0] + Math.sin(th) * (ax * u[0] + ay * v[0])), c[1] + r * (Math.cos(th) * f[1] + Math.sin(th) * (ax * u[1] + ay * v[1])), c[2] + r * (Math.cos(th) * f[2] + Math.sin(th) * (ax * u[2] + ay * v[2]))];
    const n = Math.max(20, Math.min(56, Math.round(r * 4)));
    for (const k of [0.985, 1.015]) {
      const rr = r; r = rr * k;
      for (let i = 0; i < n; i++) { const a0 = (i / n) * 2 * PI, a1 = ((i + 1) / n) * 2 * PI; outRim.push(...P(cap, Math.cos(a0), Math.sin(a0)), ...P(cap, Math.cos(a1), Math.sin(a1))); }
      r = rr;
    }
    for (const [ax, ay] of [[1, 0], [0, 1]]) for (let i = 0; i < n / 2; i++) {
      const t0 = -cap + (2 * cap * i) / (n / 2), t1 = -cap + (2 * cap * (i + 1)) / (n / 2);
      outRing.push(...P(Math.abs(t0), Math.sign(t0) * ax || ax, Math.sign(t0) * ay || ay), ...P(Math.abs(t1), Math.sign(t1) * ax || ax, Math.sign(t1) * ay || ay));
    }
  }
  // drivers in the speaker's own frame: woofer, both midrange pods, horn
  const DRIVERS = [[5.8, 0, 0, 13], [5.9, 9.2, 9.17, 9], [5.9, 9.2, -9.17, 9], [6.7, 9.95, 0, 11]];
  function soundFrame(t, cam, clock) {
    const rim = [], ring = [], fade = [];
    const lv = Math.max(win(t, 30.6, 38.5, 0.7), win(t, 57.8, 60.0, 0.5)), talk = win(t, 39.2, 46.0, 0.6);
    const mm = M();
    let fw = [1, 0, 0];
    const add = (c, rmax, speed, k, n) => {
      for (let i = 0; i < n; i++) {
        const ph = (clock * speed + i / n + k * 0.137) % 1;
        const r = 0.6 + ph * rmax, a = Math.pow(1 - ph, 1.4) * Math.min(1, ph * 6);
        const R = [], G = [];
        dome(R, G, c, fw, r);
        fade.push([R, G, a]);
      }
    };
    if (lv > 0.01) {
      let k = 0;
      for (const S of t > 48 ? [{ x: 0, z: 0, a: 0 }] : [S1, S2]) {
        const m = mm.place(S.x, 0, S.z, S.a);
        fw = [Math.cos(S.a), 0, -Math.sin(S.a)];
        for (const d of DRIVERS) add(mm.apply(m, [d[0], d[1], d[2]]), d[3] * 2.2, 0.32, k++, 3);
      }
    }
    if (talk > 0.01) {
      // the two take turns: mouths just in front of and below the ears
      const who = Math.floor(clock / 2.6) % 2, local = (clock / 2.6) % 1;
      const mA = [27 + 3.3 + 2.4, FLOOR + 14.9, SZ], mB = [73 - 4.3 - 2.4, FLOOR + 14.9, SZ + 0.8];
      const c = who ? mB : mA, on = Math.min(1, local * 5) * Math.min(1, (1 - local) * 5), tf = who ? [-1, 0, 0] : [1, 0, 0];
      for (let i = 0; i < 3; i++) {
        const ph = (clock * 0.9 + i / 3) % 1, r = 0.4 + ph * 9, a = Math.pow(1 - ph, 1.3) * Math.min(1, ph * 6) * on;
        const R = [], G = []; dome(R, G, c, tf, r, 0.9); fade.push([R, G, a]);
      }
    }
    return { fade, lv, talk };
  }

  // ---------- room correction: the room, a measuring mic, reflections, and the correction ----------
  // 1 unit is about 4.4 cm: a six-mat tatami room (about 3.6 x 2.7 m, 2.4 m ceiling), the speaker
  // in front of the fusuma on the back wall
  const RX0 = -8, RX1 = 74, RZ = 31, CEIL = FLOOR + 55, MIC = [48.5, FLOOR + 16, 0], HORN = [6.7, 9.95, 0];
  function roomStatic() {
    const out = [], faint = [], seg = (a, b) => out.push(...a, ...b);
    const box = (pts) => { for (let i = 0; i < pts.length; i++) seg(pts[i], pts[(i + 1) % pts.length]); };
    box([[RX0, FLOOR, -RZ], [RX1, FLOOR, -RZ], [RX1, FLOOR, RZ], [RX0, FLOOR, RZ]]);               // floor
    box([[RX0, FLOOR, -RZ], [RX0, CEIL, -RZ], [RX0, CEIL, RZ], [RX0, FLOOR, RZ]]);                 // back wall
    box([[RX0, FLOOR, -RZ], [RX0, CEIL, -RZ], [RX1, CEIL, -RZ], [RX1, FLOOR, -RZ]]);               // side wall
    dashed(faint, [RX1, FLOOR, -RZ], [RX1, CEIL, -RZ], 1.6, 1.4); dashed(faint, [RX0, CEIL, RZ], [RX1, CEIL, RZ], 1.6, 1.4);
    dashed(faint, [RX1, CEIL, -RZ], [RX1, CEIL, RZ], 1.6, 1.4); dashed(faint, [RX0, FLOOR, RZ], [RX0, CEIL, RZ], 1.6, 1.4);
    // tatami: six mats in the usual layout, each with its cloth border along the long sides and a faint weave
    const F0 = FLOOR + 0.05, mats = [[-8, 33, -31, -10.3], [33, 74, -31, -10.3], [-8, 12.7, -10.3, 31], [12.7, 53.3, -10.3, 10.35], [12.7, 53.3, 10.35, 31], [53.3, 74, -10.3, 31]];
    for (const [x0, x1, z0, z1] of mats) {
      box([[x0, F0, z0], [x1, F0, z0], [x1, F0, z1], [x0, F0, z1]]);
      const alongX = x1 - x0 > z1 - z0, b = 0.9;
      if (alongX) { seg([x0, F0, z0 + b], [x1, F0, z0 + b]); seg([x0, F0, z1 - b], [x1, F0, z1 - b]); for (let z = z0 + 2.2; z < z1 - 1.5; z += 1.6) faint.push(x0 + 0.3, F0, z, x1 - 0.3, F0, z); }
      else { seg([x0 + b, F0, z0], [x0 + b, F0, z1]); seg([x1 - b, F0, z0], [x1 - b, F0, z1]); for (let x = x0 + 2.2; x < x1 - 1.5; x += 1.6) faint.push(x, F0, z0 + 0.3, x, F0, z1 - 0.3); }
    }
    // nageshi: the rail around the walls at door height
    const NY = FLOOR + 41;
    seg([RX0, NY, -RZ], [RX0, NY, RZ]); seg([RX0, NY, -RZ], [RX1, NY, -RZ]);
    faint.push(RX0, NY + 1.2, -RZ, RX0, NY + 1.2, RZ, RX0, NY + 1.2, -RZ, RX1, NY + 1.2, -RZ);
    // fusuma on the back wall: four sliding panels with round pulls
    const fx = RX0 + 0.15;
    for (let i = 0; i <= 4; i++) { const z = -RZ + (2 * RZ * i) / 4; seg([fx, FLOOR, z], [fx, NY, z]); }
    for (let i = 0; i < 4; i++) { const zc = -RZ + (2 * RZ * (i + (i % 2 ? 0.15 : 0.85))) / 4, yc = FLOOR + 19;
      for (let k = 0; k < 10; k++) { const a0 = k / 10 * 2 * PI, a1 = (k + 1) / 10 * 2 * PI; faint.push(fx, yc + 0.9 * Math.sin(a0), zc + 0.9 * Math.cos(a0), fx, yc + 0.9 * Math.sin(a1), zc + 0.9 * Math.cos(a1)); } }
    // shoji on the side wall: a wooden lattice over paper
    const sz = -RZ + 0.15, SX0 = 14, SX1 = 66;
    box([[SX0, FLOOR, sz], [SX1, FLOOR, sz], [SX1, NY, sz], [SX0, NY, sz]]); seg([(SX0 + SX1) / 2, FLOOR, sz], [(SX0 + SX1) / 2, NY, sz]);
    for (let x = SX0 + 4.33; x < SX1 - 1; x += 4.33) faint.push(x, FLOOR + 6, sz, x, NY, sz);
    for (let y = FLOOR + 6; y < NY; y += 5.6) faint.push(SX0, y, sz, SX1, y, sz);
    seg([SX0, FLOOR + 6, sz], [SX1, FLOOR + 6, sz]);
    // ceiling battens
    for (let x = RX0 + 9; x < RX1; x += 9) dashed(faint, [x, CEIL, -RZ], [x, CEIL, RZ], 2.2, 2.6);
    // measuring mic on a tripod at the listening position
    const foot = MIC[0] + 1.2;
    for (const [dx, dz] of [[2.6, 0], [-1.3, 2.3], [-1.3, -2.3]]) seg([foot + dx, FLOOR, dz], [foot, FLOOR + 6, 0]);
    seg([foot, FLOOR + 6, 0], [foot, MIC[1] - 0.6, 0]); seg([foot, MIC[1] - 0.6, 0], [MIC[0] + 0.3, MIC[1], 0]);
    const ring = (c, r) => { for (let i = 0; i < 14; i++) { const a0 = i / 14 * 2 * PI, a1 = (i + 1) / 14 * 2 * PI; seg([c[0], c[1] + r * Math.sin(a0), c[2] + r * Math.cos(a0)], [c[0], c[1] + r * Math.sin(a1), c[2] + r * Math.cos(a1)]); } };
    ring(MIC, 0.45); seg([MIC[0], MIC[1] + 0.45, 0], [MIC[0] + 1.6, MIC[1] + 0.35, 0]); seg([MIC[0], MIC[1] - 0.45, 0], [MIC[0] + 1.6, MIC[1] - 0.35, 0]);
    // the graph's frame on the back wall, above the speaker
    const gx = RX0 + 0.25, G = (u, v) => [gx, FLOOR + 24 + 24 * v, -26 + 52 * u];
    seg(G(0, 0), G(1, 0)); seg(G(0, 0), G(0, 1));
    for (let i = 1; i <= 4; i++) { faint.push(...G(i / 5, 0), ...G(i / 5, 1)); }
    seg(G(0, 0.5), G(0.03, 0.5)); faint.push(...G(0, 0.5), ...G(1, 0.5));
    return { out, faint };
  }
  // the reflection paths from the horn to the mic: walls, floor, ceiling, and the wall behind the speaker
  function reflections() {
    const P = [];
    const via = (img, plane, k) => { const t = (plane - HORN[k]) / (img[k] - HORN[k]); return HORN.map((h, i) => h + (img[i] - h) * t); };
    for (const [k, plane] of [[2, -RZ], [2, RZ], [1, CEIL], [1, FLOOR], [0, RX0]]) {
      const img = MIC.slice(); img[k] = 2 * plane - MIC[k];
      P.push([HORN, via(img, plane, k), MIC]);
    }
    return P;
  }
  const meas = (u) => 0.5 + 0.34 * Math.exp(-(((u - 0.17) / 0.05) ** 2)) - 0.2 * Math.exp(-(((u - 0.34) / 0.035) ** 2)) + 0.12 * Math.exp(-(((u - 0.52) / 0.03) ** 2)) + 0.05 * Math.sin(u * 37) * (1 - u);
  function roomFrame(t, clock) {
    const out = [], soft = [];
    const gx = RX0 + 0.25, G = (u, v) => [gx, FLOOR + 24 + 24 * v, -26 + 52 * u];
    const pMeas = ramp(t, 58.4, 59.9), pInv = ramp(t, 59.9, 60.9), k = sm(ramp(t, 60.8, 62.2));
    // reflections: moving dashes from the horn to the mic (the direct sound solid)
    const refl = win(t, 58.0, END + 2, 0.5) * (1 - 0.6 * k);
    if (refl > 0.01) {
      out.push(...HORN, ...MIC);
      for (const path of reflections()) for (let j = 0; j < 2; j++) {
        const a = path[j], b = path[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), off = (clock * 9) % 3;
        for (let d = off - 3; d < L; d += 3) { const s0 = Math.max(0, d), s1 = Math.min(L, d + 1.6); if (s1 <= s0) continue;
          soft.push(...a.map((x, i) => x + (b[i] - x) * s0 / L), ...a.map((x, i) => x + (b[i] - x) * s1 / L)); }
      }
    }
    // the measured response (drawn as the sweep runs), the correction (its mirror image), and the result
    const n = 80, curve = (f, upto, dst) => { const pts = []; for (let i = 0; i <= n * upto; i++) { const u = i / n; pts.push(G(u, f(u))); } poly(dst, pts); };
    if (pMeas > 0) curve((u) => lerp(meas(u), 0.5, k), pMeas, out);
    if (pInv > 0 && k < 1) { const inv = []; curve((u) => 1 - meas(u), pInv, inv); for (let i = 0; i < inv.length; i += 12) soft.push(...inv.slice(i, i + 6)); }
    return { out, soft, refl };
  }

  // ---------- set up ----------
  let L = null, ready = false;
  const M = () => GS1Lines.M;
  const KIT = {};
  let W = 0, H = 0, DPR = 1, box = null;
  async function start() {
    try {
      L = await GS1Lines.create(canvas, "/assets/model/gs1.bin?v=9");
    } catch (e) { L = null; }
    if (!L) { root.classList.add("mf--nogl"); return; }
    const parts = L.parts;
    KIT.ids = Object.keys(parts).filter((id) => !id.startsWith("fig"));
    KIT.mesh = (id) => parts[id];
    KIT.cross = parts.figCross; KIT.knees = parts.figKnees; KIT.knees2 = parts.figKnees2 || parts.figKnees;
    // guides in the floor scenes
    const m1 = M().place(S1.x, 0, S1.z, S1.a), m2 = M().place(S2.x, 0, S2.z, S2.a);
    const horn1 = M().apply(m1, [6.6, 9.95, 0]), horn2 = M().apply(m2, [6.6, 9.95, 0]);
    const earA = [27 + 3.3, FLOOR + 16, SZ], earB = [73 - 4.3, FLOOR + 16, SZ + 0.8];
    const g1 = [], g2 = [], waves = [], grid = [];
    dashed(g1, earA, earB);
    dashed(g2, horn1, earA);
    // each wave is a few close strokes, so it reads clearly at this distance
    for (const [h, a] of [[horn1, S1.a], [horn2, S2.a]]) for (const r of [8, 15, 22, 29, 36]) for (const dr of [-0.35, 0, 0.35]) arc(waves, h, [Math.cos(a), 0, -Math.sin(a)], r + dr, 0.4 - r * 0.004, 40);
    for (let x = -40; x <= 100; x += 10) grid.push(x, FLOOR, -60, x, FLOOR, 60);
    for (let z = -60; z <= 60; z += 10) grid.push(-40, FLOOR, z, 100, FLOOR, z);
    // construction lines for the marker look: the cabinet's box carried past its corners,
    // centre crosses on the drivers and axes through the pods and horn
    const gd = [], ext = (a, b, k = 2.6) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
      gd.push(a[0] - d[0] / l * k, a[1] - d[1] / l * k, a[2] - d[2] / l * k, b[0] + d[0] / l * k, b[1] + d[1] / l * k, b[2] + d[2] / l * k); };
    const X0 = -4.79, X1 = 5.46, Y0 = -6, Y1 = 6, Z0 = -12.03, Z1 = 12.03;
    for (const y of [Y0, Y1]) for (const z of [Z0, Z1]) ext([X0, y, z], [X1, y, z]);
    for (const x of [X0, X1]) for (const z of [Z0, Z1]) ext([x, Y0, z], [x, Y1, z]);
    for (const x of [X0, X1]) for (const y of [Y0, Y1]) ext([x, y, Z0], [x, y, Z1]);
    ext([X1 + 0.3, -5.6, 0], [X1 + 0.3, 5.6, 0], 1.6); ext([X1 + 0.3, 0, -5.6], [X1 + 0.3, 0, 5.6], 1.6);
    for (const z of [-9.17, 9.17]) { ext([-3, 9.2, z], [5.8, 9.2, z], 3); ext([5.8, 6.2, z], [5.8, 12.2, z], 1.2); ext([5.8, 9.2, z - 3], [5.8, 9.2, z + 3], 1.2); }
    ext([6.6, 9.95, -6.3], [6.6, 9.95, 6.3], 2.5); ext([0.3, -6, 0], [0.3, 12.2, 0], 2.4);
    KIT.guides = L.lines(gd);
    KIT.wavePath = [horn1, earB]; KIT.waveV = L.dynLines(800); KIT.waveH = L.dynLines(800);
    KIT.ears = L.lines(g1); KIT.hornLine = L.lines(g2); KIT.waves = L.lines(waves); KIT.grid = L.lines(grid);
    KIT.screen = L.dynLines(6000);
    const rs = roomStatic(); KIT.room = L.lines(rs.out); KIT.roomFaint = L.lines(rs.faint);
    KIT.roomA = L.dynLines(1200); KIT.roomB = L.dynLines(6000);
    KIT.sound = Array.from({ length: 30 }, () => [L.dynLines(260), L.dynLines(130)]);
    ready = true;
    root.dataset.ready = "1";
    resize();
    need = true;
    kick();
  }

  // the marker look is lit from the viewer's upper left; the shadow falls the other way
  function camLight(cam) {
    const v = [cam.eye[0] - cam.target[0], 0, cam.eye[2] - cam.target[2]], l = Math.hypot(v[0], v[2]) || 1;
    const d = [v[0] / l, 0, v[2] / l], rt = [d[2], 0, -d[0]];
    return [d[0] * 0.9 - rt[0] * 0.35, 1.25, d[2] * 0.9 - rt[2] * 0.35];
  }
  // everything that is drawn at film time t
  function sceneAt(t) {
    if (t > 49) KIT.screen.set(screenFrame(t, performance.now() / 1000));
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
      const ink = LINE || INK;
      items.push({ mesh: KIT.mesh(id), m: id === "knob" ? mm.mul(main, knobMatrix(knobAt(t, performance.now() / 1000).ang)) : main, off, col: [ink[0], ink[1], ink[2], a], solid: true, top: h > 0.5 && dim > 0.3, sketch: true, w: MK ? 0.7 : 0.8, seed: 0.5,
        wash: MK ? 1 : 0.5, mcol: MK ? MCOL[id] || METAL : null, silW: MK ? 2.6 : 0, shadow: MK });
    }
    // second speaker and the listeners
    const two = win(t, 29.3, 38.5, 0.7) * sc;
    if (two > 0.003) {
      const m2 = mm.place(S2.x, 0, S2.z, S2.a);
      for (const id of KIT.ids) items.push({ mesh: KIT.mesh(id), m: m2, col: [(LINE || INK)[0], (LINE || INK)[1], (LINE || INK)[2], 0.88 * two], solid: two > 0.01, sketch: true, w: MK ? 0.7 : 0.8, seed: 2.5,
        wash: MK ? two : 0.5, mcol: MK ? MCOL[id] || METAL : null, silW: MK ? 2.6 : 0, shadow: MK });
    }
    const p1 = win(t, 30.0, 38.5, 0.7), p23 = win(t, 38.8, 46.2, 0.7);
    if (p1 > 0.003) items.push({ mesh: KIT.cross, sketch: true, xray: 0.17, wash: MK ? 0 : 0.3, w: 0.9, shadow: MK, seed: 1.7, m: mm.place(66, FLOOR, 0, PI), col: [INK[0], INK[1], INK[2], 0.85 * p1], solid: p1 > 0.01 });
    if (p23 > 0.003) {
      items.push({ mesh: KIT.knees, sketch: true, xray: 0.17, wash: MK ? 0 : 0.3, w: 0.9, shadow: MK, seed: 4.2, m: mm.place(27, FLOOR, SZ, 0), col: [INK[0], INK[1], INK[2], 0.85 * p23], solid: p23 > 0.01 });
      items.push({ mesh: KIT.knees2, sketch: true, xray: 0.17, wash: MK ? 0 : 0.3, w: 0.9, shadow: MK, seed: 9.1, m: mm.place(73, FLOOR, SZ, PI), col: [INK[0], INK[1], INK[2], 0.85 * p23], solid: p23 > 0.01 });
    }
    const build = MK ? (1 - sc) * (1 - win(t, 49.6, END + 2, 1.2)) : 0;
    const lines = [
      { set: KIT.guides, col: [0.1, 0.1, 0.16, 0.32 * build], over: true },
      { set: KIT.grid, col: [INK[0], INK[1], INK[2], 0.07 * sc] },
      { set: KIT.screen, col: [INK[0], INK[1], INK[2], 0.95 * win(t, 49.6, 57.6, 0.6)] },
    ];
    const rw = win(t, 57.3, END + 2, 0.7);
    if (rw > 0.003) {
      const rf = roomFrame(t, performance.now() / 1000); KIT.roomA.set(rf.out); KIT.roomB.set(rf.soft);
      lines.push({ set: KIT.room, col: [INK[0], INK[1], INK[2], 0.55 * rw] }, { set: KIT.roomFaint, col: [INK[0], INK[1], INK[2], 0.22 * rw] },
        { set: KIT.roomA, col: [INK[0], INK[1], INK[2], 0.9 * rw] }, { set: KIT.roomB, col: [INK[0], INK[1], INK[2], 0.6 * rw] });
    }
    // ears at horn height: a sound wave grows out of the horn and runs through both listeners' ears,
    // drawn as two sine waves at right angles (up-down and side to side) around the height line
    const ew = win(t, 43.0, 46.2, 0.5);
    if (ew > 0.003) {
      const [A, B] = KIT.wavePath, clock = performance.now() / 1000, grow = sm(ramp(t, 43.0, 44.6));
      const Lw = Math.hypot(B[0] - A[0], B[2] - A[2]), dx = (B[0] - A[0]) / Lw, dz = (B[2] - A[2]) / Lw, sx = -dz, szz = dx;
      const V = [], Hh = [], n = 260;
      let pv = null, ph = null;
      for (let i = 0; i <= n * grow; i++) {
        const s_ = (i / n) * Lw, env = Math.min(1, s_ / 4) * Math.min(1, (Lw * grow - s_) / 3 + 0.001);
        const w = Math.sin(s_ * 0.55 - clock * 4.2) * 1.6 * Math.max(0, env);
        const base = [A[0] + dx * s_, A[1], A[2] + dz * s_];
        const cv = [base[0], base[1] + w, base[2]], ch = [base[0] + sx * w, base[1], base[2] + szz * w];
        if (pv) { V.push(...pv, ...cv); Hh.push(...ph, ...ch); }
        pv = cv; ph = ch;
      }
      KIT.waveV.set(V); KIT.waveH.set(Hh);
      lines.push({ set: KIT.waveV, col: [INK[0], INK[1], INK[2], 0.9 * ew] }, { set: KIT.waveH, col: [INK[0], INK[1], INK[2], 0.45 * ew] });
    }
    const snd = soundFrame(t, cam, performance.now() / 1000);
    snd.fade.forEach(([R, G, a], i) => {
      if (i >= KIT.sound.length) return;
      const [r, g] = KIT.sound[i]; r.set(R); g.set(G);
      const w = i < 24 ? snd.lv : snd.talk;
      lines.push({ set: r, col: [INK[0], INK[1], INK[2], 0.75 * a * Math.max(snd.lv, snd.talk)] }, { set: g, col: [INK[0], INK[1], INK[2], 0.32 * a * Math.max(snd.lv, snd.talk)] });
    });
    return { ...cam, bg: BG, items, lines, crease: 0.82, dpr: DPR, wash: [0.36, 0.43, 0.74], silCol: [0.05, 0.05, 0.09], shadow: MK ? { L: camLight(cam), y: FLOOR, a: 1 } : null };
  }

  // where the chapter's subject sits on screen, for placing the words: centre x, y, left, right, top, bottom (0–1)
  const subject = (i) => {
    const p = PARTS[i];
    if (p.kind === "intro" || i === 7) return null; // the whole speaker
    for (const [j, g] of DETAIL) if (j === i) return GROUP[g];
    return ["plate", "knob"];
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


  // ---------- ink: two legs explained on top of the drawing ----------
  // Horn leg: a brush-painted 人 (Yuji Boku, SIL OFL) appears on the leg and morphs into the leg's outline.
  // Midrange leg: a raindrop falls from the top edge, hits the water at the leg's foot and rises as the leg.
  // Both follow the film's time, so scrolling back plays them backwards. Outlines are traced from the model.
  const HITO = [0.999,0.782,1.0,0.798,0.993,0.811,0.98,0.818,0.966,0.825,0.953,0.833,0.94,0.84,0.926,0.847,0.911,0.851,0.896,0.854,0.881,0.855,0.865,0.854,0.85,0.853,0.835,0.851,0.82,0.848,0.805,0.843,0.791,0.838,0.777,0.832,0.763,0.825,0.749,0.818,0.736,0.81,0.724,0.801,0.712,0.792,0.701,0.781,0.698,0.767,0.684,0.76,0.679,0.747,0.673,0.732,0.664,0.72,0.65,0.714,0.643,0.7,0.636,0.687,0.629,0.673,0.621,0.66,0.613,0.647,0.604,0.635,0.595,0.622,0.586,0.61,0.577,0.598,0.567,0.586,0.557,0.574,0.548,0.562,0.538,0.55,0.528,0.538,0.519,0.526,0.509,0.514,0.499,0.503,0.49,0.491,0.48,0.478,0.471,0.466,0.462,0.454,0.454,0.441,0.445,0.428,0.437,0.415,0.427,0.416,0.419,0.429,0.413,0.443,0.406,0.456,0.396,0.467,0.387,0.48,0.378,0.492,0.37,0.505,0.362,0.518,0.354,0.531,0.346,0.544,0.337,0.557,0.327,0.568,0.315,0.579,0.31,0.592,0.303,0.606,0.294,0.618,0.284,0.63,0.273,0.641,0.263,0.653,0.256,0.666,0.251,0.68,0.243,0.693,0.234,0.705,0.224,0.717,0.215,0.729,0.205,0.741,0.196,0.754,0.186,0.765,0.176,0.777,0.166,0.788,0.155,0.799,0.144,0.81,0.133,0.82,0.12,0.829,0.107,0.837,0.094,0.845,0.081,0.85,0.074,0.839,0.059,0.842,0.043,0.842,0.029,0.838,0.014,0.833,0.0,0.828,0.012,0.818,0.023,0.807,0.034,0.797,0.046,0.787,0.06,0.782,0.071,0.775,0.079,0.762,0.088,0.749,0.097,0.737,0.107,0.725,0.117,0.714,0.127,0.702,0.137,0.691,0.147,0.679,0.157,0.667,0.167,0.656,0.176,0.644,0.186,0.632,0.195,0.619,0.203,0.606,0.211,0.593,0.217,0.579,0.223,0.565,0.229,0.551,0.241,0.542,0.252,0.532,0.261,0.519,0.267,0.505,0.274,0.491,0.28,0.477,0.287,0.463,0.294,0.45,0.304,0.438,0.313,0.426,0.322,0.414,0.33,0.401,0.338,0.388,0.346,0.374,0.353,0.361,0.36,0.347,0.367,0.333,0.374,0.32,0.38,0.306,0.387,0.292,0.393,0.278,0.4,0.264,0.408,0.253,0.418,0.244,0.413,0.234,0.419,0.22,0.425,0.206,0.432,0.192,0.439,0.178,0.445,0.164,0.451,0.15,0.455,0.135,0.456,0.12,0.454,0.105,0.449,0.09,0.442,0.077,0.435,0.063,0.427,0.05,0.421,0.036,0.416,0.021,0.415,0.006,0.424,0.0,0.44,0.001,0.455,0.002,0.47,0.004,0.485,0.007,0.5,0.012,0.514,0.018,0.527,0.025,0.54,0.034,0.551,0.044,0.562,0.055,0.569,0.068,0.569,0.083,0.568,0.099,0.565,0.114,0.562,0.129,0.559,0.144,0.554,0.158,0.549,0.173,0.544,0.187,0.538,0.201,0.532,0.215,0.526,0.229,0.519,0.243,0.512,0.257,0.505,0.27,0.498,0.284,0.491,0.298,0.484,0.311,0.476,0.325,0.469,0.338,0.463,0.351,0.474,0.363,0.484,0.374,0.494,0.385,0.505,0.396,0.515,0.408,0.526,0.419,0.537,0.429,0.548,0.44,0.559,0.451,0.57,0.461,0.581,0.472,0.593,0.482,0.604,0.492,0.616,0.502,0.627,0.512,0.639,0.522,0.651,0.532,0.663,0.542,0.675,0.551,0.687,0.561,0.699,0.57,0.711,0.58,0.723,0.589,0.735,0.598,0.748,0.607,0.76,0.616,0.773,0.624,0.786,0.633,0.798,0.642,0.81,0.639,0.823,0.643,0.836,0.651,0.849,0.659,0.863,0.666,0.876,0.673,0.89,0.68,0.903,0.688,0.916,0.695,0.929,0.703,0.942,0.712,0.955,0.721,0.966,0.731,0.977,0.742,0.985,0.755,0.993,0.768], HITO_W = 1.0, HITO_H = 0.8547;
  const inkSvg = root.querySelector(".mf__ink"), inkA = root.querySelector(".mf__ink-a"), inkD = root.querySelector(".mf__ink-d"), inkR = root.querySelector(".mf__ink-r");
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const outCache = new Map();
  // the outline (screen px, clockwise) of one part as drawn at time t
  function outline(id, t) {
    const key = `${id}|${t.toFixed(2)}|${W}x${H}`;
    if (outCache.has(key)) return outCache.get(key);
    const ms = KIT.mesh(id);
    if (!ms || !ms.cpu) return null;
    const vp = L.camera(shotAt(t, W / H), W / H), v = ms.cpu.v, ix = ms.cpu.i, n = v.length / 4, lo = ms.lo, sz = ms.sz;
    const X = new Float32Array(n), Y = new Float32Array(n);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k < n; k++) {
      const q = M().apply(vp, [((v[k * 4] + 32767) / 65534) * sz + lo[0], ((v[k * 4 + 1] + 32767) / 65534) * sz + lo[1], ((v[k * 4 + 2] + 32767) / 65534) * sz + lo[2]]);
      X[k] = ((q[0] + 1) / 2) * W; Y[k] = ((1 - q[1]) / 2) * H;
      x0 = Math.min(x0, X[k]); x1 = Math.max(x1, X[k]); y0 = Math.min(y0, Y[k]); y1 = Math.max(y1, Y[k]);
    }
    const sc = Math.min(1, 220 / Math.max(1, x1 - x0, y1 - y0)), mw = Math.ceil((x1 - x0) * sc) + 6, mh = Math.ceil((y1 - y0) * sc) + 6;
    const cv = outline.cv || (outline.cv = document.createElement("canvas")); cv.width = mw; cv.height = mh;
    const c = cv.getContext("2d", { willReadFrequently: true }); c.clearRect(0, 0, mw, mh); c.beginPath();
    const P = (k) => [(X[k] - x0) * sc + 3, (Y[k] - y0) * sc + 3];
    for (let f = 0; f < ix.length; f += 3) {
      let a = P(ix[f]), b = P(ix[f + 1]), d = P(ix[f + 2]);
      if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0) [b, d] = [d, b]; // one winding, so overlaps add up
      c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath();
    }
    c.fill();
    const im = c.getImageData(0, 0, mw, mh).data, on = (x, y) => x >= 0 && y >= 0 && x < mw && y < mh && im[(y * mw + x) * 4 + 3] > 100;
    let sx = -1, sy = -1;
    for (let y = 0; y < mh && sx < 0; y++) for (let x = 0; x < mw; x++) if (on(x, y)) { sx = x; sy = y; break; }
    if (sx < 0) return null;
    const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], pts = [];
    let x = sx, y = sy, dir = 0, first = -1;
    for (let step = 0; step < 20000; step++) {
      let moved = false;
      for (let k = 0; k < 8; k++) {
        const nd = (dir + 6 + k) % 8;
        if (on(x + DX[nd], y + DY[nd])) { if (step === 0) first = nd; else if (x === sx && y === sy && nd === first) { step = 1e9; break; } x += DX[nd]; y += DY[nd]; dir = nd; moved = true; break; }
      }
      if (!moved || step >= 1e9) break;
      pts.push([(x - 3) / sc + x0, (y - 3) / sc + y0]);
    }
    const res = { pts: resample(pts, 240), box: [x0, y0, x1, y1] };
    if (outCache.size > 40) outCache.clear();
    outCache.set(key, res);
    return res;
  }
  function resample(P, N) {
    const L = [0];
    for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const out = []; let j = 0;
    for (let k = 0; k < N; k++) {
      const d = (L[L.length - 1] * k) / N;
      while (j < P.length - 1 && L[j + 1] < d) j++;
      const a = P[j], b = P[(j + 1) % P.length], f = (d - L[j]) / (L[j + 1] - L[j] || 1);
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  }
  const dOf = (P) => "M" + P.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  const boxOf = (P) => P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  // the cyclic offset that lines shape A's points up with shape B's (both normalised to their boxes)
  function align(A, B) {
    const na = boxOf(A), nb = boxOf(B), N = A.length;
    const a = A.map((p) => [(p[0] - na[0]) / (na[2] - na[0] || 1), (p[1] - na[1]) / (na[3] - na[1] || 1)]);
    const b = B.map((p) => [(p[0] - nb[0]) / (nb[2] - nb[0] || 1), (p[1] - nb[1]) / (nb[3] - nb[1] || 1)]);
    let best = 0, bs = 1e18;
    for (let o = 0; o < N; o += 2) { let e = 0; for (let k = 0; k < N; k += 3) { const p = a[k], q = b[(k + o) % N]; e += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; } if (e < bs) { bs = e; best = o; } }
    return best;
  }
  // which of a pair of parts is on screen most
  function visiblePart(ids, t) {
    let best = null, ba = 0;
    for (const id of ids) { const o = outline(id, t); if (!o) continue; const [a, b, c, d] = o.box, w = Math.max(0, Math.min(c, W) - Math.max(a, 0)), h = Math.max(0, Math.min(d, H) - Math.max(b, 0)); if (w * h > ba) { ba = w * h; best = o; } }
    return best;
  }
  // the cylindrical stem of a midrange leg: the narrow horizontal slices between its two plates
  const stemCache = {};
  function stemOf(id) {
    if (stemCache[id] !== undefined) return stemCache[id];
    const ms = KIT.mesh(id); if (!ms || !ms.cpu) return (stemCache[id] = null);
    const v = ms.cpu.v, n = v.length / 4, lo = ms.lo, sz = ms.sz, P = [];
    for (let k = 0; k < n; k++) P.push([((v[k * 4] + 32767) / 65534) * sz + lo[0], ((v[k * 4 + 1] + 32767) / 65534) * sz + lo[1], ((v[k * 4 + 2] + 32767) / 65534) * sz + lo[2]]);
    let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const B = 24, bins = Array.from({ length: B }, () => ({ x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, sx: 0, sz: 0, n: 0 }));
    for (const p of P) { const b = bins[Math.min(B - 1, Math.floor(((p[1] - y0) / (y1 - y0 || 1)) * B))]; b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.z0 = Math.min(b.z0, p[2]); b.z1 = Math.max(b.z1, p[2]); b.sx += p[0]; b.sz += p[2]; b.n++; }
    const span = (b) => (b.n ? Math.max(b.x1 - b.x0, b.z1 - b.z0) : 1e9), wide = Math.max(...bins.filter((b) => b.n).map(span));
    const narrow = bins.map((b, i) => (b.n && span(b) < wide * 0.45 ? i : -1)).filter((i) => i >= 0);
    if (!narrow.length) return (stemCache[id] = null);
    let cx = 0, cz = 0, c = 0; for (const i of narrow) { const b = bins[i]; cx += (b.x0 + b.x1) / 2; cz += (b.z0 + b.z1) / 2; c++; }
    const hb = (y1 - y0) / B;
    return (stemCache[id] = { x: cx / c, z: cz / c, foot: y0, bot: y0 + narrow[0] * hb, top: y0 + (narrow[narrow.length - 1] + 1) * hb });
  }
  // An outline is traced once per part (at a reference time) and each of its points is pinned to the model: the
  // nearest mesh edge under it, in 3D. Every frame then only re-projects those points, so the overlay follows the
  // camera smoothly and keeps its shape instead of being re-traced (slow, and the points would shift each time).
  function anchor(id, tref) {
    const key = `A|${id}|${tref}|${W}x${H}`;
    if (outCache.has(key)) return outCache.get(key);
    const o = outline(id, tref), ms = KIT.mesh(id);
    if (!o || !ms || !ms.cpu) return null;
    const v = ms.cpu.v, ix = ms.cpu.i, n = v.length / 4, lo = ms.lo, sz = ms.sz, vp = L.camera(shotAt(tref, W / H), W / H);
    const V = new Float32Array(n * 3), SX = new Float32Array(n), SY = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 3; j++) V[k * 3 + j] = ((v[k * 4 + j] + 32767) / 65534) * sz + lo[j];
      const q = M().apply(vp, [V[k * 3], V[k * 3 + 1], V[k * 3 + 2]]); SX[k] = ((q[0] + 1) / 2) * W; SY[k] = ((1 - q[1]) / 2) * H;
    }
    // edges into a coarse screen grid, so each outline point only checks the edges near it
    const [bx0, by0, bx1, by1] = o.box, C = Math.max(4, Math.max(bx1 - bx0, by1 - by0) / 48), GW = Math.ceil((bx1 - bx0) / C) + 3, GH = Math.ceil((by1 - by0) / C) + 3;
    const grid = Array.from({ length: GW * GH }, () => []), cell = (x, y) => [Math.min(GW - 1, Math.max(0, Math.floor((x - bx0) / C) + 1)), Math.min(GH - 1, Math.max(0, Math.floor((y - by0) / C) + 1))];
    for (let f = 0; f < ix.length; f += 3) for (let e = 0; e < 3; e++) {
      const a = ix[f + e], b = ix[f + ((e + 1) % 3)]; if (a > b) continue; // each shared edge once (most are shared)
      const [ca, ra] = cell(Math.min(SX[a], SX[b]), Math.min(SY[a], SY[b])), [cb, rb] = cell(Math.max(SX[a], SX[b]), Math.max(SY[a], SY[b]));
      if ((cb - ca + 1) * (rb - ra + 1) > 400) continue;
      for (let r = ra; r <= rb; r++) for (let c = ca; c <= cb; c++) grid[r * GW + c].push(a, b);
    }
    for (let f = 0; f < ix.length; f += 3) for (let e = 0; e < 3; e++) { // edges only seen in the other direction
      const a = ix[f + ((e + 1) % 3)], b = ix[f + e]; if (a > b) continue;
      const [ca, ra] = cell(Math.min(SX[a], SX[b]), Math.min(SY[a], SY[b])), [cb, rb] = cell(Math.max(SX[a], SX[b]), Math.max(SY[a], SY[b]));
      if ((cb - ca + 1) * (rb - ra + 1) > 400) continue;
      for (let r = ra; r <= rb; r++) for (let c = ca; c <= cb; c++) grid[r * GW + c].push(a, b);
    }
    const P3 = o.pts.map(([px, py]) => {
      const [c0, r0] = cell(px, py); let best = 1e18, bp = null;
      for (let rad = 1; rad <= 3 && !bp; rad++)
        for (let r = Math.max(0, r0 - rad); r <= Math.min(GH - 1, r0 + rad); r++) for (let c = Math.max(0, c0 - rad); c <= Math.min(GW - 1, c0 + rad); c++) {
          const L2 = grid[r * GW + c];
          for (let k = 0; k < L2.length; k += 2) {
            const a = L2[k], b = L2[k + 1], dx = SX[b] - SX[a], dy = SY[b] - SY[a], ll = dx * dx + dy * dy;
            const u = ll ? Math.min(1, Math.max(0, ((px - SX[a]) * dx + (py - SY[a]) * dy) / ll)) : 0, ex = SX[a] + dx * u - px, ey = SY[a] + dy * u - py, d = ex * ex + ey * ey;
            if (d < best) { best = d; bp = [V[a * 3] + (V[b * 3] - V[a * 3]) * u, V[a * 3 + 1] + (V[b * 3 + 1] - V[a * 3 + 1]) * u, V[a * 3 + 2] + (V[b * 3 + 2] - V[a * 3 + 2]) * u]; }
          }
        }
      return bp;
    });
    if (P3.some((q) => !q)) return null;
    const res = { id, P3 };
    outCache.set(key, res);
    return res;
  }
  // the pinned outline as drawn at time t
  function liveOutline(A, t) {
    const vp = L.camera(shotAt(t, W / H), W / H), m = M();
    return A.P3.map((p) => { const q = m.apply(vp, p); return [((q[0] + 1) / 2) * W, ((1 - q[1]) / 2) * H]; });
  }
  let inkWarm = false;
  function warmInk() { // trace both overlays ahead of time, while nothing is moving
    if (inkWarm || !ready || !W) return; inkWarm = true;
    const go = () => { try { anchor("hornStand", 21.4); inkLeg(); } catch (e) {} };
    (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(go);
  }
  let legPick = null;
  function inkLeg() { // the midrange leg the drop lands on: whichever is most on screen
    if (legPick && legPick.W === W && legPick.H === H) return legPick.A;
    const o = visiblePart(["standL", "standR"], 16.0), sid = o && o === outline("standL", 16.0) ? "standL" : "standR";
    legPick = { W, H, A: o ? anchor(sid, 16.0) : null, st: stemOf(sid) };
    return legPick.A;
  }
  const project = (t, p) => { const q = M().apply(L.camera(shotAt(t, W / H), W / H), p); return [((q[0] + 1) / 2) * W, ((1 - q[1]) / 2) * H]; };
  let inkOn = "";
  function ink(t) {
    if (!ready) return;
    const horn = t > 20.05 && t < 22.1, drop = t > 14.92 && t < 16.88, mode = horn ? "horn" : drop ? "drop" : "";
    if (!mode) { if (inkOn) { inkSvg.style.opacity = "0"; inkOn = ""; } return; }
    if (inkOn !== mode) { inkOn = mode; inkSvg.style.opacity = "1"; inkSvg.setAttribute("viewBox", `0 0 ${W} ${H}`); }
    inkD.setAttribute("d", "");
    if (mode === "horn") {
      const A = anchor("hornStand", 21.4); if (!A) return;
      const Pt = liveOutline(A, t), [x0, y0, x1, y1] = boxOf(Pt), gh = (y1 - y0) * 1.15, gw = (gh / HITO_H) * HITO_W, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const G = [];
      for (let k = 0; k < HITO.length; k += 2) G.push([cx + (HITO[k] - HITO_W / 2) * (gw / HITO_W), cy + (HITO[k + 1] - HITO_H / 2) * (gh / HITO_H)]);
      const off = A.off !== undefined ? A.off : (A.off = align(G, Pt)), N = Pt.length;
      const show = ease((t - 20.1) / 0.55), m = ease((t - 20.75) / 0.85), fade = 1 - ease((t - 21.75) / 0.32);
      const P = G.map((p, k) => { const q = Pt[(k + off) % N]; return [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]; });
      inkA.setAttribute("d", dOf(P));
      inkA.style.fillOpacity = String((0.82 - 0.5 * m) * show * fade);
      inkA.style.strokeOpacity = String(0.9 * show * fade);
      inkA.style.transform = `scale(${1 + 0.06 * (1 - show)})`; inkA.style.transformOrigin = `${cx}px ${cy}px`;
      for (const e of rings) e.style.opacity = "0";
      return;
    }
    // midrange leg: drop, impact, the leg rising out of the water
    const A = inkLeg(); if (!A) return;
    const Pt = liveOutline(A, t), st = legPick.st, [x0, y0, x1, y1] = boxOf(Pt), lw = x1 - x0;
    // the drop falls straight down the stem's axis to the foot of the leg, followed live while the camera moves
    let bx = (x0 + x1) / 2, wy = y1 - (y1 - y0) * 0.06;
    if (st) [bx, wy] = project(t, [st.x, st.foot, st.z]);
    const r = Math.max(10, Math.min(30, lw * 0.085)), hit = 15.62;
    if (t < hit) {
      const k = Math.max(0, (t - 14.95) / (hit - 14.95)), yy = -3 * r + (wy - r * 0.2 + 3 * r) * k * k; // falls from the top edge, accelerating
      const sk = 1 + 0.5 * k;                                                                       // stretches as it speeds up
      let d = "";
      for (let a = 0; a <= 40; a++) { const th = (a / 40) * 2 * Math.PI, px = bx + r * Math.sin(th) * Math.pow(Math.sin(th / 2), 1.1) * 0.95, py = yy - r * sk * 1.6 * Math.cos(th / 2) ** 2 + r * 0.3; d += (a ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1); }
      inkD.setAttribute("d", d + "Z"); inkD.style.opacity = String(Math.min(1, k * 6));
      inkA.setAttribute("d", ""); inkA.style.fillOpacity = inkA.style.strokeOpacity = "0";
      for (const e of rings) e.style.opacity = "0";
      return;
    }
    const since = t - hit, fade = 1 - ease((t - 16.3) / 0.55);
    rings.forEach((e, w) => {                                                                        // ripples on the water
      const k = (since - w * 0.14) / 0.85; if (k <= 0 || k >= 1) { e.style.opacity = "0"; return; }
      const rx = lw * (0.06 + 0.95 * (1 - Math.pow(1 - k, 2.2)));
      e.setAttribute("cx", bx.toFixed(1)); e.setAttribute("cy", wy.toFixed(1)); e.setAttribute("rx", rx.toFixed(1)); e.setAttribute("ry", (rx * 0.22).toFixed(1));
      e.style.opacity = String((1 - k) * fade); e.style.strokeWidth = `${2.4 - 1.4 * k}px`;
    });
    const g = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)); // rises with a little overshoot
    const h = g(since / 0.62), P = Pt.map((p) => [bx + (p[0] - bx) * (0.55 + 0.45 * Math.min(1, h)), wy + (p[1] - wy) * h]);
    inkA.style.transform = "none";
    inkA.setAttribute("d", dOf(P));
    inkA.style.fillOpacity = String((0.55 - 0.2 * ease(since / 0.7)) * fade);
    inkA.style.strokeOpacity = String(0.85 * fade);
  }
  const rings = [0, 1, 2].map(() => { const e = document.createElementNS("http://www.w3.org/2000/svg", "ellipse"); e.style.opacity = "0"; inkR.appendChild(e); return e; });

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
    if (typeof outCache !== "undefined") { outCache.clear(); inkOn = ""; inkWarm = false; legPick = null; }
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
      if (vs !== g.v) { g.v = vs; el.style.setProperty("--v", vs); if (p.kind === "intro") stage.style.setProperty("--mark", vs); }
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
    const live = ready && inView && !document.hidden && (cur > 49.6 || (cur > 30.2 && cur < 46.6)); // screen and sound are animated
    if (ready && inView && (need || live || Math.abs(cur - drawnT) > 1e-4)) { L.render(sceneAt(cur)); drawnT = cur; need = false; ink(cur); warmInk(); }
    updateCopy(dt);
    if (cur !== target || moving || live) raf = requestAnimationFrame(tick);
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
