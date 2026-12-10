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
      en: { title: "Earthed\nsound.", body: "A three-way monitor speaker for listening on the floor." },
      ja: { title: "腰を下せば、\n心は静まる。", body: "床で聴くための3ウェイモニタースピーカー。" } },
    { t: [9.7, 12.3], w: 1, side: "r",
      en: { title: "Bass cabinet", body: "A LAB 12 woofer in a sealed cabinet handles the low end." },
      ja: { title: "低域キャビネット", body: "密閉キャビネットのLAB 12が低域を担当します。" } },
    { t: [12.3, 14.9], w: 1, side: "r",
      en: { title: "Midrange pods", body: "An Alpha 6A in each pod covers voices and most instruments." },
      ja: { title: "中域ポッド", body: "各ポッドのAlpha 6Aが、声と多くの楽器の帯域を担当します。" } },
    { t: [14.9, 16.9], w: 0.9, side: "r",
      en: { title: "Midrange leg", body: "Each pod sits on its own leg, separate from the cabinet." },
      ja: { title: "中域の脚", body: "各ポッドは専用の脚で、キャビネットから離して置かれます。" } },
    { t: [16.9, 20.1], w: 1.1, side: "r",
      en: { title: "The horn", body: "A compression driver and biradial horn handle the highs. The horn is aged Japanese maple." },
      ja: { title: "ホーン", body: "コンプレッションドライバーとバイラジアル・ホーンが高域を担当。ホーンは熟成させた日本のメープル材です。" } },
    { t: [20.1, 22.6], w: 0.9, side: "r",
      en: { title: "Horn leg", body: "One leg holds the horn between the pods." },
      ja: { title: "ホーンの脚", body: "1本の脚がポッドの間でホーンを支えます。" } },
    { t: [22.6, 25.8], w: 1, side: "r",
      en: { title: "Tuned to your room", body: "Built-in amplifiers and 96 kHz DSP set crossover, EQ and delay for your room." },
      ja: { title: "部屋に合わせて整える", body: "アンプと96 kHz DSPを内蔵。部屋に合わせてクロスオーバー、EQ、ディレイを設定します。" } },
    { t: [25.8, 29.3], w: 1, side: "l",
      en: { title: "Three parts,\none system.", body: "Horn, midrange pods and bass cabinet work as one system." },
      ja: { title: "3つのパート、\nひとつのシステム。", body: "ホーン、中域ポッド、低域キャビネットがひとつのシステムとして鳴ります。" } },
    { t: [29.3, 38.5], w: 1.6, kind: "scene",
      en: { title: "Leveled listening", body: "Sit on the floor. Every driver points at you." },
      ja: { title: "目線をそろえて聴く", body: "床に座ると、すべてのドライバーがあなたに向きます。" } },
    { t: [38.5, 42.8], w: 1, kind: "scene",
      en: { title: "Together, on the floor" },
      ja: { title: "床で、ともに" } },
    { t: [42.8, 46.2], w: 1, kind: "scene",
      en: { title: "Ears at horn height", body: "Seated on the floor, your ears are level with the horn." },
      ja: { title: "耳とホーンが同じ高さに", body: "床に座ると、耳がホーンと同じ高さになります。" } },
    { t: [46.2, 50.4], w: 1, side: "r",
      en: { title: "On the back", body: "A screen, a knob and a few buttons. All settings are on the speaker." },
      ja: { title: "背面で操作", body: "画面、ノブ、ボタン。設定はすべて本体で行います。" } },
    { t: [50.4, 53.8], w: 1, side: "r",
      en: { title: "Sound profile", body: "Choose Flat, Warm, Clear or Night." },
      ja: { title: "サウンドプロファイル", body: "Flat、Warm、Clear、Nightから選べます。" } },
    { t: [53.8, 57.4], w: 1, side: "r",
      en: { title: "Now playing", body: "The screen shows what is playing." },
      ja: { title: "再生中", body: "画面に再生中の曲を表示します。" } },
    { t: [57.4, END], w: 1.3, side: "l",
      en: { title: "Room correction", body: "A mic measures the room. The DSP corrects the response." },
      ja: { title: "ルーム補正", body: "マイクで部屋を測定し、DSPが特性を補正します。" } },
  ];
  const PLACE = [[0.037, 0.444], [0.731, 0.444], [0.731, 0.456], [0.731, 0.6], [0.731, 0.444], [0.556, 0.6], [0.037, 0.2], [0.037, 0.511], [0.394, 0.2], [0.037, 0.2], [0.731, 0.2], [0.713, 0.511], [0.731, 0.511], [0.731, 0.533], [0.037, 0.456]];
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
  const MARK = `<svg class="mf__mark" viewBox="-28.0 300 370 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
<defs>
<filter id="gsm-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>
<filter id="gsm-marker" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035 .6" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/></filter>
<pattern id="gsm-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3.2" stroke="#101d8f" stroke-width=".55"/></pattern>
<path id="gsm-g" d="M125.54 440.99C121.98 440.99 118.84 440.21 116.12 438.65C113.40 437.09 111.30 434.89 109.81 432.04C108.32 429.20 107.58 425.90 107.58 422.15C107.58 422.15 107.58 347.27 107.58 347.27C107.58 343.52 108.32 340.22 109.81 337.37C111.30 334.52 113.40 332.32 116.12 330.76C118.84 329.20 121.98 328.42 125.54 328.42C129.10 328.42 132.24 329.20 134.96 330.76C137.68 332.32 139.79 334.52 141.27 337.37C142.76 340.22 143.51 343.52 143.51 347.27C143.51 347.27 143.51 422.15 143.51 422.15C143.51 425.90 142.76 429.20 141.27 432.04C139.79 434.89 137.68 437.09 134.96 438.65C132.24 440.21 129.10 440.99 125.54 440.99ZM125.54 433.92C127.65 433.92 129.51 433.45 131.11 432.50C132.72 431.55 133.96 430.20 134.84 428.46C135.72 426.71 136.16 424.69 136.16 422.39C136.16 422.39 136.16 347.02 136.16 347.02C136.16 344.72 135.72 342.70 134.84 340.96C133.96 339.21 132.72 337.86 131.11 336.91C129.51 335.96 127.65 335.49 125.54 335.49C123.43 335.49 121.57 335.96 119.97 336.91C118.36 337.86 117.12 339.21 116.24 340.96C115.36 342.70 114.92 344.72 114.92 347.02C114.92 347.02 114.92 422.39 114.92 422.39C114.92 424.69 115.36 426.71 116.24 428.46C117.12 430.20 118.36 431.55 119.97 432.50C121.57 433.45 123.43 433.92 125.54 433.92ZM173.28 440.99C169.50 440.99 166.28 440.25 163.59 438.76C160.91 437.27 158.86 435.10 157.46 432.25C156.05 429.41 155.35 425.98 155.35 421.97C155.35 421.97 155.35 328.95 155.35 328.95C155.35 328.95 162.52 328.95 162.52 328.95C162.52 328.95 162.52 422.22 162.52 422.22C162.52 425.94 163.46 428.83 165.33 430.87C167.21 432.90 169.86 433.92 173.28 433.92C176.72 433.92 179.39 432.90 181.28 430.87C183.16 428.83 184.11 425.94 184.11 422.22C184.11 422.22 184.11 328.95 184.11 328.95C184.11 328.95 191.28 328.95 191.28 328.95C191.28 328.95 191.28 421.97 191.28 421.97C191.28 425.98 190.57 429.41 189.17 432.25C187.76 435.10 185.71 437.27 183.02 438.76C180.32 440.25 177.07 440.99 173.28 440.99ZM203.10 328.95C203.10 328.95 209.61 328.95 209.61 328.95C209.61 328.95 234.60 415.42 234.60 415.42C234.60 415.42 233.76 416.33 233.76 416.33C233.76 416.33 233.76 328.95 233.76 328.95C233.76 328.95 240.86 328.95 240.86 328.95C240.86 328.95 240.86 440.99 240.86 440.99C240.86 440.99 234.29 440.99 234.29 440.99C234.29 440.99 209.36 354.63 209.36 354.63C209.36 354.63 210.21 353.71 210.21 353.71C210.21 353.71 210.21 440.99 210.21 440.99C210.21 440.99 203.10 440.99 203.10 440.99C203.10 440.99 203.10 328.95 203.10 328.95ZM257.55 434.17C257.55 434.17 269.12 434.17 269.12 434.17C272.89 434.17 275.82 433.19 277.89 431.23C279.97 429.28 281.00 426.52 281.00 422.96C281.00 422.96 281.00 346.99 281.00 346.99C281.00 343.42 279.97 340.66 277.89 338.71C275.82 336.75 272.89 335.77 269.12 335.77C269.12 335.77 257.55 335.77 257.55 335.77C257.55 335.77 257.55 328.95 257.55 328.95C257.55 328.95 268.91 328.95 268.91 328.95C273.01 328.95 276.51 329.66 279.42 331.09C282.33 332.52 284.54 334.61 286.06 337.35C287.59 340.09 288.35 343.40 288.35 347.27C288.35 347.27 288.35 422.67 288.35 422.67C288.35 426.54 287.59 429.85 286.06 432.59C284.54 435.33 282.32 437.42 279.40 438.85C276.48 440.28 272.98 440.99 268.87 440.99C268.87 440.99 257.55 440.99 257.55 440.99C257.55 440.99 257.55 434.17 257.55 434.17ZM252.70 328.95C252.70 328.95 259.87 328.95 259.87 328.95C259.87 328.95 259.87 440.99 259.87 440.99C259.87 440.99 252.70 440.99 252.70 440.99C252.70 440.99 252.70 328.95 252.70 328.95ZM25.665333333333354 365.428V341.812Q25.665333333333354 335.476 29.661333333333353 331.65999999999997Q33.657333333333355 327.844 40.20933333333335 327.844Q44.529333333333355 327.844 47.80533333333335 329.572Q51.08133333333335 331.3 52.917333333333346 334.396Q54.75333333333335 337.492 54.75333333333335 341.524V343.54Q54.75333333333335 344.26 54.03333333333335 344.26H50.36133333333335Q49.64133333333335 344.26 49.64133333333335 343.54V341.524Q49.64133333333335 337.42 47.04933333333335 334.86400000000003Q44.45733333333335 332.308 40.20933333333335 332.308Q35.96133333333335 332.308 33.36933333333335 334.86400000000003Q30.777333333333353 337.42 30.777333333333353 341.668V365.572Q30.777333333333353 369.748 33.40533333333335 372.34000000000003Q36.03333333333335 374.932 40.28133333333335 374.932Q44.529333333333355 374.932 47.08533333333335 372.48400000000004Q49.64133333333335 370.036 49.64133333333335 365.86V358.012Q49.64133333333335 357.724 49.35333333333335 357.724H40.92933333333335Q40.20933333333335 357.724 40.20933333333335 357.004V353.98Q40.20933333333335 353.26 40.92933333333335 353.26H54.03333333333335Q54.75333333333335 353.26 54.75333333333335 353.98V365.212Q54.75333333333335 371.764 50.79333333333335 375.58000000000004Q46.83333333333336 379.396 40.20933333333335 379.396Q33.657333333333355 379.396 29.661333333333353 375.58000000000004Q25.665333333333354 371.764 25.665333333333354 365.428ZM90.49066666666667 378.24399999999997 81.56266666666667 355.996Q81.49066666666667 355.78 81.27466666666668 355.78H71.98666666666668Q71.69866666666667 355.78 71.69866666666667 356.068V378.09999999999997Q71.69866666666667 378.82 70.97866666666667 378.82H67.30666666666667Q66.58666666666667 378.82 66.58666666666667 378.09999999999997V329.14Q66.58666666666667 328.42 67.30666666666667 328.42H82.57066666666667Q86.31466666666667 328.42 89.23066666666668 330.148Q92.14666666666668 331.876 93.76666666666668 335.044Q95.38666666666667 338.212 95.38666666666667 342.316Q95.38666666666667 347.212 93.01066666666668 350.668Q90.63466666666667 354.124 86.53066666666668 355.276Q86.24266666666668 355.42 86.38666666666667 355.63599999999997L95.67466666666667 377.956L95.74666666666667 378.24399999999997Q95.74666666666667 378.82 95.09866666666667 378.82H91.28266666666667Q90.70666666666668 378.82 90.49066666666667 378.24399999999997ZM71.69866666666667 333.172V351.388Q71.69866666666667 351.676 71.98666666666668 351.676H81.92266666666667Q85.66666666666667 351.676 87.97066666666667 349.084Q90.27466666666668 346.492 90.27466666666668 342.316Q90.27466666666668 338.068 87.97066666666667 335.476Q85.66666666666667 332.884 81.92266666666667 332.884H71.98666666666668Q71.69866666666667 332.884 71.69866666666667 333.172ZM66.51466666666667 428.462V426.51800000000003Q66.51466666666667 425.798 67.23466666666667 425.798H70.76266666666668Q71.48266666666667 425.798 71.48266666666667 426.51800000000003V428.17400000000004Q71.48266666666667 432.206 74.21866666666668 434.654Q76.95466666666667 437.10200000000003 81.49066666666667 437.10200000000003Q85.73866666666666 437.10200000000003 88.18666666666667 434.798Q90.63466666666667 432.494 90.63466666666667 428.75Q90.63466666666667 426.302 89.48266666666667 424.502Q88.33066666666667 422.702 86.09866666666667 421.19Q83.86666666666667 419.678 79.69066666666667 417.374Q75.22666666666667 414.998 72.67066666666668 413.198Q70.11466666666666 411.398 68.53066666666666 408.80600000000004Q66.94666666666667 406.214 66.94666666666667 402.47Q66.94666666666667 396.63800000000003 70.69066666666667 393.326Q74.43466666666667 390.014 80.69866666666667 390.014Q87.39466666666667 390.014 91.35466666666667 393.68600000000004Q95.31466666666667 397.358 95.31466666666667 403.406V405.062Q95.31466666666667 405.78200000000004 94.59466666666667 405.78200000000004H90.99466666666666Q90.27466666666666 405.78200000000004 90.27466666666666 405.062V403.478Q90.27466666666666 399.446 87.68266666666666 396.962Q85.09066666666666 394.478 80.55466666666666 394.478Q76.52266666666667 394.478 74.25466666666667 396.56600000000003Q71.98666666666666 398.654 71.98666666666666 402.47Q71.98666666666666 404.918 73.06666666666666 406.574Q74.14666666666668 408.23 76.19866666666667 409.598Q78.25066666666667 410.966 82.49866666666667 413.27Q87.39466666666667 416.00600000000003 90.02266666666667 417.914Q92.65066666666667 419.822 94.19866666666667 422.30600000000004Q95.74666666666667 424.79 95.74666666666667 428.39Q95.74666666666667 434.438 91.85866666666666 438.002Q87.97066666666667 441.56600000000003 81.27466666666666 441.56600000000003Q74.50666666666667 441.56600000000003 70.51066666666668 438.002Q66.51466666666667 434.438 66.51466666666667 428.462Z"/>
</defs>
<g stroke="#101d8f" stroke-width=".35" fill="none" stroke-linecap="round" filter="url(#gsm-rough)">
<path d="M-4.3 328.4H322.4 M3.7 384.7H312.4 M-8.3 441H326.4 M107.6 308V462M288.4 312V458M25.7 316V454"/>
<path d="M1.7 329.1H300.4 M-2.3 440.3H316.4" stroke-opacity=".6"/>
</g>
<use href="#gsm-g" transform="translate(4.5 4)" fill="url(#gsm-hatch)"/>
<use href="#gsm-g" fill="#101d8f" fill-opacity=".38" filter="url(#gsm-marker)"/>
<g fill="none" stroke="#101d8f" stroke-linejoin="round" filter="url(#gsm-rough)">
<use href="#gsm-g" stroke-width=".9"/>
<use href="#gsm-g" transform="translate(.7 -.5)" stroke-width=".45" stroke-opacity=".7"/>
</g>
</svg>`;
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>${MARK}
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
    now: { tg: SCREEN, yaw: PI, pitch: 0.03, dist: 5.1, sx: -0.28, sy: 0 },
    now2: { tg: SCREEN, yaw: PI + 0.05, pitch: 0.02, dist: 4.7, sx: -0.28, sy: 0 },
  };
  const KEYS = [[0, "intro0"], [9.0, "intro1"], [10.6, "bass"], [11.7, "bass"], [13.1, "pods"], [14.3, "pods"],
    [15.6, "leg"], [16.4, "leg"], [17.8, "horn"], [19.5, "horn"], [20.9, "hleg"], [21.9, "hleg"], [23.6, "tuned"], [25.1, "tuned"],
    [26.7, "three"], [28.9, "three"], [31.0, "level"], [37.8, "level2"], [39.6, "together"], [42.2, "together2"],
    [44.0, "ears"], [45.7, "ears"], [47.6, "back"], [49.9, "back2"],
    [51.3, "profile"], [53.0, "profile"], [54.6, "now"], [56.4, "now2"], [58.9, "room"], [END, "room2"]];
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
  // sweep (room correction), a curve moving between the four profiles, or level bars (now playing)
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const sm2 = (x) => x * x * (3 - 2 * x);
  function circle(out, u, v, r, n = 10) { const pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI; pts.push([SCR.x, lerp(SCR.y0, SCR.y1, v) + Math.sin(a) * r, lerp(SCR.z0, SCR.z1, u) + Math.cos(a) * r]); } poly(out, pts); }
  // the knob right of the screen: one click per profile on the screen, then a volume turn while music plays
  const KNOB = { x: -5.13, y: 1.548, z: -8.01, r: 0.3, pos: [-60, -20, 20, 60].map((d) => (d * PI) / 180) };
  function knobAt(t, clock) {
    const prof = win(t, 50.4, 53.8, 0.3), now = win(t, 53.8, 57.6, 0.3);
    let ang = KNOB.pos[0], from = null;
    if (prof > 0.01) {
      const ph = (clock / 1.8) % 4, i0 = Math.floor(ph), f = sm2(Math.min(1, (ph - i0) / 0.45)), i1 = (i0 + 1) % 4;
      ang = lerp(ang, lerp(KNOB.pos[i0], KNOB.pos[i1], f), prof);
      if (f > 0.02 && f < 0.98) from = lerp(KNOB.pos[0], KNOB.pos[i0], prof);
    }
    if (now > 0.01) ang = lerp(ang, 0.61 + 0.12 * Math.sin(clock * 0.9) + 0.05 * Math.sin(clock * 2.3), sm2(Math.min(1, now * 1.4)));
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
    const room = 0, prof = win(t, 50.4, 53.8, 0.3), now = win(t, 53.8, 57.6, 0.3);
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
    if (now > 0.01) {
      // level bars moving with the music, and the track's progress
      for (let k = 0; k < 22; k++) {
        const u = 0.08 + k * 0.04, env = 0.55 + 0.45 * Math.sin(k * 0.45 + 0.6);
        const h = 0.06 + 0.58 * env * Math.abs(Math.sin(clock * (2.1 + rnd(k) * 2.4) + k * 1.7)) * (0.6 + 0.4 * rnd(k + 9));
        poly(out, [sp(u, 0.2), sp(u, 0.2 + h), sp(u + 0.022, 0.2 + h), sp(u + 0.022, 0.2)]);
      }
      const pr = 0.06 + 0.88 * ((clock / 40) % 1);
      poly(out, [sp(0.06, 0.1), sp(0.94, 0.1)]); poly(out, [sp(0.06, 0.115), sp(pr, 0.115)]); circle(out, pr, 0.11, 0.016, 8);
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
    if (ready && inView && (need || live || Math.abs(cur - drawnT) > 1e-4)) { L.render(sceneAt(cur)); drawnT = cur; need = false; }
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
