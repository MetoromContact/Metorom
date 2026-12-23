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
      en: { title: "Earthed\nSound.", body: "A speaker for listening on the floor.", why: "Sit low, slow down, and really listen." },
      ja: { title: "腰を下せば、\n心は静まる。", body: "床で聴くためのスピーカー。", why: "低く座れば心が落ち着き、音楽が深く聴こえます。" } },
    { t: [9.7, 12.3], w: 1, side: "r", wave: 4,
      en: { title: "Bass Cabinet", body: "The big box plays the deep notes.", why: "It's sealed, so the bass stays firm, not boomy." },
      ja: { title: "低域キャビネット", body: "下の大きな箱が、低い音を鳴らします。", why: "密閉なので、低音がぼやけず締まります。" } },
    { t: [12.3, 14.9], w: 1, side: "r", wave: 2,
      en: { title: "Midrange Pods", body: "The round pods play voices and instruments.", why: "Their own space keeps singers clear." },
      ja: { title: "中域ポッド", body: "丸いポッドが、声と楽器を鳴らします。", why: "専用の空間で、歌声がはっきり届きます。" } },
    { t: [14.9, 16.9], w: 2.1, side: "r", // midrange leg: slower, so the raindrop can be followed
      en: { title: "Midrange Leg", body: "Each pod stands on its own leg, shaped like a raindrop.", why: "Kept off the bass box, so its shaking can't blur the voices." },
      ja: { title: "中域の脚", body: "各ポッドは、雨のしずくの形をした専用の脚で立ちます。", why: "低音の箱から離すことで、振動が声を濁らせません。" } },
    { t: [16.9, 20.1], w: 1.1, side: "r", wave: 1.1,
      en: { title: "Horn", body: "A horn of aged Japanese maple plays the high notes.", why: "Its shape spreads them evenly, wherever you sit." },
      ja: { title: "ホーン", body: "熟成した日本のメープル材のホーンが、高い音を鳴らします。", why: "その形が、どこに座っても音を均一に届けます。" } },
    { t: [20.1, 22.6], w: 2.1, side: "r", // horn leg: slower, so the 人 morph can be followed
      en: { title: "Horn Leg", body: "One leg, drawn from the kanji 人, holds the horn.", why: "It sits at your ear height, where highs sound best." },
      ja: { title: "ホーンの脚", body: "「人」の字から生まれた1本の脚が、ホーンを支えます。", why: "高さは座ったときの耳の位置。高音が一番よく聴こえます。" } },
    { t: [22.6, 25.8], w: 1, side: "r",
      en: { title: "Tuned to Your Room", body: "An amplifier and a small sound computer are built in.", why: "They adjust the sound to fit your room." },
      ja: { title: "部屋に合わせて整える", body: "アンプと、音を整えるコンピューターを内蔵。", why: "あなたの部屋に合わせて音を整えます。" } },
    { t: [25.8, 29.3], w: 1, side: "l",
      en: { title: "Three Parts,\nOne System.", body: "Three parts: horn, pods and bass box.", why: "Each does one job well, and together they sound as one." },
      ja: { title: "3つのパート、\nひとつのシステム。", body: "ホーン、ポッド、低音の箱。3つのパート。", why: "それぞれが役割に集中し、ひとつの音になります。" } },
    { t: [29.3, 38.5], w: 1.6, kind: "scene",
      en: { title: "Leveled Listening", body: "On the floor, every part faces you.", why: "Sound that comes straight to you is clearer." },
      ja: { title: "目線をそろえて聴く", body: "床に座ると、すべてがあなたを向きます。", why: "まっすぐ届く音は、より澄んで聴こえます。" } },
    { t: [38.5, 42.8], w: 1, kind: "scene",
      en: { title: "Together, on the floor" },
      ja: { title: "床で、ともに" } },
    { t: [42.8, 46.2], w: 1, kind: "scene",
      en: { title: "Ears at Horn Height", body: "On the floor, your ears meet the horn.", why: "That's where the sound is clearest." },
      ja: { title: "耳とホーンが同じ高さに", body: "床に座ると、耳がホーンの高さに。", why: "そこが、音が一番クリアな場所です。" } },
    { t: [46.2, 50.4], w: 1, side: "r",
      en: { title: "", body: "" },
      ja: { title: "", body: "" } },
    { t: [50.4, 55.6], w: 1.4, side: "r",
      en: { title: "Personalize\nYour Sound", body: "Pick the sound that suits you.", why: "Everyone listens differently." },
      ja: { title: "あなただけの音に", body: "好みの音を選べます。", why: "聴き方は、人それぞれだから。" } },
    { t: [55.6, END], w: 1.3, side: "l",
      en: { title: "Noise removal", body: "A microphone listens to your room.", why: "Then the speaker removes the noise your walls and floor add." },
      ja: { title: "ノイズ除去", body: "マイクが部屋の響きを聴き取ります。", why: "壁や床が生むノイズを、スピーカーが取り除きます。" } },
  ];
  const PLACE = [[0.037, 0.444], [0.731, 0.444], [0.731, 0.456], [0.731, 0.6], [0.731, 0.444], [0.556, 0.6], [0.037, 0.2], [0.037, 0.511], [0.394, 0.2], [0.037, 0.2], [0.731, 0.2], [0.713, 0.511], [0.731, 0.511], [0.037, 0.456]];
  // Scrolling moves from stop to stop (assets/steps.js). On touch screens one swipe is one stop, so stops sit about
  // one screen apart; elsewhere each part keeps a longer run, so the film unfolds slowly while it glides.
  const TOUCH = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAIL = TOUCH ? 0.15 : 0.5; // extra screens after the last part before the page moves on
  const LAST = PARTS.length - 1, silent = (p) => !p.en.title && !p.en.body;
  PARTS.forEach((p, i) => { p.w = TOUCH ? (i === 0 ? 0.55 : silent(p) ? 0.3 : i === LAST ? 1.6 : 1) : p.w * 1.8; });
  const TOTAL = PARTS.reduce((a, p) => a + p.w, 0);
  let acc = 0;
  root._parts = PARTS;
  root._hito = () => [cur, hito]; // for checks
  // where scrolling rests (in px from the film's top): the opening, then each part while all its words are up; the last
  // part rests twice, first with the room's hills and dips, then after the speaker has evened them out
  root._stops = () => PARTS.flatMap((p, i) => (i === 0 ? [0] : silent(p) ? [] : i === LAST ? [0.5, 0.98] : [0.6]).map((q) => (p.s0 + p.w * q) * (stage.offsetHeight || window.innerHeight)));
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
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>${MARK}<canvas class="mf__ink" aria-hidden="true"></canvas>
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
  // driver headings: a wave runs through the top of the letters (lighter blue above a moving sine
  // edge). `wave` is the wavelength in em: long and slow for the bass, short and quick for the horn.
  let geom = [];
  function fillCopy() {
    const l = lang();
    PARTS.forEach((p, i) => {
      const pv = window.MTTextPreview && window.MTTextPreview.film(i, l); // text editor preview (assets/textedit/preview.js)
      const c = pv ? { ...p[l], ...pv } : p[l];
      const H = p.kind === "intro" ? "h1" : "h2", wv = p.wave ? ` mf__title--wave" style="--wl:${p.wave}em;--dur:${(0.6 + p.wave * 0.7).toFixed(2)}s` : "";
      els[i].innerHTML = `${c.title ? `<${H} class="mf__title${wv}">${esc(c.title)}</${H}>` : ""}${c.body ? `<p class="mf__body">${esc(c.body)}</p>` : ""}${c.why ? `<p class="mf__why">${esc(c.why)}</p>` : ""}`;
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
  const MODE_COL = [[0.08, 0.2, 0.92, 0.9], [0.05, 0.6, 0.95, 0.9], [0.05, 0.78, 0.7, 0.9], [0.35, 0.8, 0.2, 0.9], [0.92, 0.82, 0.05, 0.95], [0.98, 0.55, 0.06, 0.95], [0.9, 0.14, 0.12, 0.95], [0.118, 0.141, 0.537, 0.28]]; // room-mode rings, blue (dips) to red (peaks); then the ink mesh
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
    level: { tg: [32, -1, 0], yaw: 0.5, pitch: 0.42, dist: 182, sx: 0, sy: -0.14, ph: { span: 132, tg: [30, -1, 13] } },
    level2: { tg: [32, -1, 0], yaw: 0.3, pitch: 0.36, dist: 172, sx: 0, sy: -0.14, ph: { span: 132, tg: [30, -1, 13] } },
    together: { tg: [50, 3, 42], yaw: PI / 2 - 0.14, pitch: 0.07, dist: 76, sx: 0, sy: -0.12, ph: { span: 72 } },
    together2: { tg: [50, 3, 42], yaw: PI / 2 - 0.02, pitch: 0.05, dist: 72, sx: 0, sy: -0.12, ph: { span: 70 } },
    ears: { tg: [36, 3, 41], yaw: PI / 2 - 0.24, pitch: 0.11, dist: 108, sx: 0, sy: -0.1, ph: { span: 100, tg: [40, 3, 41] } },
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
  // phones: the camera steps back until the picture fills the width above the words. `ph` gives a scene its own
  // framing there: `span` is how much width (in model units, at the subject) must fit, whatever the phone's shape.
  const PHONE = {};
  const phoneShot = (n, ar) => {
    const key = n + ar.toFixed(3); if (PHONE[key]) return PHONE[key];
    const s = SHOT[n], p = s.ph || {}, far = s.dist * Math.min(2.1, Math.max(1, 0.92 / ar));
    return (PHONE[key] = { ...s, ...p, dist: p.span ? Math.max(far, p.span / (2 * Math.tan(0.3) * ar)) : far, sx: 0, sy: 0.26 });
  };
  function shotAt(t, ar) {
    let i = 0;
    while (i < KEYS.length - 1 && KEYS[i + 1][0] <= t) i++;
    const shot = (n) => (ar < 1.2 ? phoneShot(n, ar) : SHOT[n]);
    const A = shot(KEYS[i][1]), j = Math.min(KEYS.length - 1, i + 1), B = shot(KEYS[j][1]);
    const k = j === i ? 0 : sm(ramp(t, KEYS[i][0], KEYS[j][0]));
    const tg = [0, 1, 2].map((n) => lerp(A.tg[n], B.tg[n], k));
    const yaw = lerp(A.yaw, B.yaw, k), pitch = lerp(A.pitch, B.pitch, k);
    const dist = lerp(A.dist, B.dist, k), sx = lerp(A.sx, B.sx, k), sy = lerp(A.sy, B.sy, k);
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
    const put = (out, th, ax, ay, q) => { const C = Math.cos(th) * q, S = Math.sin(th) * q; out.push(c[0] + C * f[0] + S * (ax * u[0] + ay * v[0]), c[1] + C * f[1] + S * (ax * u[1] + ay * v[1]), c[2] + C * f[2] + S * (ax * u[2] + ay * v[2])); };
    const n = Math.max(20, Math.min(56, Math.round(r * 4)));
    for (const k of [0.985, 1.015]) for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * PI, a1 = ((i + 1) / n) * 2 * PI;
      put(outRim, cap, Math.cos(a0), Math.sin(a0), r * k); put(outRim, cap, Math.cos(a1), Math.sin(a1), r * k);
    }
    for (const [ax, ay] of [[1, 0], [0, 1]]) for (let i = 0; i < n / 2; i++) {
      const t0 = -cap + (2 * cap * i) / (n / 2), t1 = -cap + (2 * cap * (i + 1)) / (n / 2);
      put(outRing, Math.abs(t0), Math.sign(t0) * ax || ax, Math.sign(t0) * ay || ay, r); put(outRing, Math.abs(t1), Math.sign(t1) * ax || ax, Math.sign(t1) * ay || ay, r);
    }
  }
  // drivers in the speaker's own frame: woofer, both midrange pods, horn
  const DRIVERS = [[5.8, 0, 0, 13], [5.9, 9.2, 9.17, 9], [5.9, 9.2, -9.17, 9], [6.7, 9.95, 0, 11]];
  function soundFrame(t, cam, clock) {
    const rim = [], ring = [], fade = [];
    const lv = Math.max(win(t, 30.6, 38.5, 0.7), 0.4 * win(t, 57.8, 60.0, 0.5)), talk = win(t, 39.2, 46.0, 0.6);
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
        for (const d of DRIVERS) add(mm.apply(m, [d[0], d[1], d[2]]), d[3] * 2.2, 0.32, k++, t > 48 ? 1 : 3);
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
  // The sheet is rebuilt every frame, so it writes into buffers it keeps: SHEET[0..6] are the rings
  // (blue to red), SHEET[7] the ink mesh; `n` is how many numbers of each buffer are in use.
  const NU = 44, NV = 32, LV = [-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7];
  const SHEET = Array.from({ length: 8 }, () => ({ a: new Float32Array(18000), n: 0 }));
  const SF = new Float32Array((NU + 1) * (NV + 1)), CU = new Float32Array(3 * (NU + 1)), CV = new Float32Array(3 * (NV + 1)), HIT = new Float32Array(8);
  function roomSheet(clock, k) {
    // c is the loop's phase: three room modes swap energy on a loop, plus a slow drift, so the hills rise
    // and sink and the rings travel; after the correction (k = 1) the sheet lies nearly flat
    const lift = 11 * lerp(1, 0.12, k), Y0 = FLOOR + 33, c = clock * 0.8, X0 = RX0 + 2, XD = RX1 - RX0 - 4, Z0 = -RZ + 2, ZD = 2 * RZ - 4;
    const c0 = 0.7 * Math.cos(c), c1 = 0.55 * Math.sin(c);
    for (let i = 0; i <= NU; i++) { const u = i / NU; CU[i * 3] = c0 * Math.cos(2 * PI * u); CU[i * 3 + 1] = c1 * Math.cos(PI * u); CU[i * 3 + 2] = 0.25 * Math.cos(3 * PI * u + c * 0.5); }
    for (let j = 0; j <= NV; j++) { const v = j / NV; CV[j * 3] = Math.cos(PI * v); CV[j * 3 + 1] = Math.cos(2 * PI * v); CV[j * 3 + 2] = Math.cos(2 * PI * v - c * 0.3); }
    const R = NU + 1;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) SF[j * R + i] = CU[i * 3] * CV[j * 3] + CU[i * 3 + 1] * CV[j * 3 + 1] + CU[i * 3 + 2] * CV[j * 3 + 2];
    for (const s of SHEET) s.n = 0;
    const put = (s, i, j, h) => { if (s.n > 17997) return; s.a[s.n++] = X0 + XD * i / NU; s.a[s.n++] = Y0 + h * lift; s.a[s.n++] = Z0 + ZD * j / NV; };
    // the mesh: every 4th row and column, warped by the level
    const mesh = SHEET[7];
    for (let j = 0; j <= NV; j += 4) for (let i = 0; i < NU; i++) { put(mesh, i, j, SF[j * R + i]); put(mesh, i + 1, j, SF[j * R + i + 1]); }
    for (let i = 0; i <= NU; i += 4) for (let j = 0; j < NV; j++) { put(mesh, i, j, SF[j * R + i]); put(mesh, i, j + 1, SF[(j + 1) * R + i]); }
    // the rings: where each cell's edges cross a level
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = SF[j * R + i], b = SF[j * R + i + 1], d = SF[(j + 1) * R + i + 1], e = SF[(j + 1) * R + i];
      const lo = Math.min(a, b, d, e), hi = Math.max(a, b, d, e);
      for (let q = 0; q < 7; q++) {
        const L = LV[q]; if (lo >= L || hi < L) continue;
        let h = 0;
        if ((a < L) !== (b < L)) { HIT[h++] = i + (L - a) / (b - a); HIT[h++] = j; }
        if ((b < L) !== (d < L)) { HIT[h++] = i + 1; HIT[h++] = j + (L - b) / (d - b); }
        if ((d < L) !== (e < L)) { HIT[h++] = i + 1 - (L - d) / (e - d); HIT[h++] = j + 1; }
        if ((e < L) !== (a < L)) { HIT[h++] = i; HIT[h++] = j + 1 - (L - e) / (a - e); }
        for (let g = 0; g < h; g += 2) put(SHEET[q], HIT[g], HIT[g + 1], L);
      }
    }
  }
  function roomFrame(t, clock) {
    const out = [], soft = [];
    const gx = RX0 + 0.25, G = (u, v) => [gx, FLOOR + 24 + 24 * v, -26 + 52 * u];
    const pMeas = ramp(t, 58.4, 59.9), pInv = ramp(t, 59.9, 60.9), k = sm(ramp(t, 60.8, 62.2));
    // reflections: moving dashes from the horn to the mic (the direct sound solid)
    const refl = 0; // the reflection paths to the mic are left out: the room-mode sheet tells that story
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
    // room modes: the sound level across the room at ear height, drawn as a floating sheet. Its height is
    // the level: hills where the room booms, dips where the sound cancels. Coloured contour rings sit at
    // their own heights (blue in the dips ... red on the hills) over a light ink mesh. When the speaker
    // corrects the room the sheet settles flat and the rings fade away.
    const amp = sm(ramp(t, 57.2, 57.9)); // up as soon as the room comes into view
    if (amp > 0.01) roomSheet(clock, k);
    return { out, soft, refl, modes: SHEET, amp, k };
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
    KIT.modes = Array.from({ length: 8 }, () => L.dynLines(6000));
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
    if (t > 49) KIT.screen.set(screenFrame(t, clockNow()));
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
      items.push({ mesh: KIT.mesh(id), m: id === "knob" ? mm.mul(main, knobMatrix(knobAt(t, clockNow()).ang)) : main, off, col: [ink[0], ink[1], ink[2], a], solid: true, top: h > 0.5 && dim > 0.3, sketch: true, w: MK ? 0.7 : 0.8, seed: 0.5,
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
      const rf = roomFrame(t, clockNow()); KIT.roomA.set(rf.out); KIT.roomB.set(rf.soft);
      lines.push({ set: KIT.room, col: [INK[0], INK[1], INK[2], 0.55 * rw] }, { set: KIT.roomFaint, col: [INK[0], INK[1], INK[2], 0.22 * rw] },
        { set: KIT.roomA, col: [INK[0], INK[1], INK[2], 0.9 * rw] }, { set: KIT.roomB, col: [INK[0], INK[1], INK[2], 0.6 * rw] });
      if (rf.amp > 0.01) MODE_COL.forEach((c, i) => { KIT.modes[i].set(rf.modes[i].a, rf.modes[i].n); lines.push({ set: KIT.modes[i], col: [c[0], c[1], c[2], c[3] * rf.amp * rw * (i < 7 ? 1 - 0.8 * rf.k : 1)] }); });
    }
    // ears at horn height: a sound wave grows out of the horn and runs through both listeners' ears,
    // drawn as two sine waves at right angles (up-down and side to side) around the height line
    const ew = win(t, 43.0, 46.2, 0.5);
    if (ew > 0.003) {
      const [A, B] = KIT.wavePath, clock = clockNow(), grow = sm(ramp(t, 43.0, 44.6));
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
    const snd = soundFrame(t, cam, clockNow());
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
  // The leg outlines are traced offline from the model (landscape and portrait camera) and pinned to it in 3D, so the
  // page only projects 240 points per frame and draws them on one 2D canvas: no tracing, no SVG/DOM work while scrolling.
  // horn: outline of the horn leg + the offset that lines the 人 up with it. leg: the midrange leg (standR); foot: where
  // its stem axis meets the floor.
  const LEGS = {
    land: { off: 56, horn: [1.1512,9.114,0.9048,1.2324,9.114,0.9885,1.3076,9.114,1.0269,1.3795,9.114,1.0413,1.4492,9.114,1.0383,1.5171,9.114,1.0191,1.583,9.114,0.9809,1.6464,9.114,0.9152,1.7015,9.114,0.7625,1.7042,9.114,0.0711,1.6639,9.0981,-0.8924,1.6639,9.0195,-0.8924,1.6633,8.9409,-0.8901,1.6737,8.8608,-0.8516,1.6448,8.7913,-0.8997,1.642,8.7162,-0.8742,1.6602,8.653,-0.3381,1.578,8.5847,-0.9167,1.5591,8.5148,-0.8998,1.5838,8.4509,-0.3816,1.4953,8.3824,-0.8909,1.5066,8.3249,-0.4513,1.3958,8.2673,-0.9167,1.3685,8.2001,-0.8742,1.3153,8.1419,-0.8742,1.2621,8.0861,-0.847,1.1959,8.0481,-0.8742,1.2347,8.039,-0,1.0662,7.9733,-0.8833,1.003,7.9366,-0.875,1.1474,7.9859,0.807,0.8596,7.8925,-0.8876,1.0279,7.9483,0.8746,0.968,7.91,0.8415,0.6655,7.8112,-0.7936,0.8404,7.8754,0.8609,0.5157,7.7796,-0.7917,0.4553,7.7527,-0.7447,0.3703,7.7446,-0.7796,0.2977,7.7271,-0.7735,0.2431,7.6949,-0.7041,0.1514,7.6918,-0.7613,0.0932,7.6591,-0.7117,0.0309,7.637,-0.6635,0.2168,7.723,0.8038,0.1472,7.6908,0.7609,-0.1916,7.5833,-0.6709,0.0095,7.668,0.7742,-0.3352,7.5451,-0.6503,-0.4069,7.5261,-0.6401,-0.4801,7.5067,-0.6297,-0.3723,7.5056,0.1359,-0.5102,7.4206,-0.2742,-0.4559,7.3747,0.0831,-0.4599,7.2973,0.0281,-0.4993,7.2067,-0.2082,-0.4793,7.1368,-0.2,-0.4627,7.0633,-0.1971,-0.4389,6.9961,-0.1836,-0.4186,6.9254,-0.1754,-0.3981,6.8543,-0.1671,-0.3647,6.7896,-0.1393,-0.3692,6.708,-0.1661,-0.3377,6.6437,-0.1426,-0.3174,6.5731,-0.1343,-0.3134,6.4957,-0.1476,-0.2754,6.4337,-0.1155,-0.2783,6.3514,-0.1375,-0.2439,6.2891,-0.1024,-0.2161,6.2294,0.0237,-0.2762,6.1368,-0.1419,-0.2327,6.0918,0.0808,-0.2883,5.9995,-0.0699,-0.3417,5.9995,0.0142,-0.3891,6.0245,0.1955,-0.4638,6.0212,0.196,-0.5601,6.0033,0.1063,-0.5601,6.0817,0.1063,-0.5601,6.1602,0.1063,-0.5601,6.2387,0.1063,-0.5695,6.3129,0.0815,-0.5857,6.385,0.116,-0.604,6.4544,0.123,-0.6074,6.534,0.1688,-0.6435,6.5939,0.1168,-0.6598,6.666,0.1443,-0.6785,6.7367,0.1513,-0.6842,6.8131,0.1907,-0.7162,6.8767,0.163,-0.7348,6.9457,0.1688,-0.7349,7.0247,0.2179,-0.7631,7.0906,0.2079,-0.7915,7.1562,0.1864,-0.8214,7.2222,0.1483,-0.8633,7.2821,0.2058,-0.8944,7.3431,0.3115,-0.9023,7.3944,0.5693,-1.261,7.3093,-0.5421,-1.3253,7.2822,-0.509,-1.3979,7.2629,-0.4987,-1.1907,7.337,0.5743,-1.5441,7.2241,-0.4778,-1.6182,7.2055,-0.4698,-1.4102,7.284,0.5556,-1.765,7.1654,-0.4463,-1.8442,7.147,-0.442,-1.9201,7.1279,-0.434,-1.9876,7.1056,-0.4119,-1.7854,7.1899,0.5159,-2.1475,7.0706,-0.4103,-2.2104,7.0459,-0.3783,-2.0238,7.1246,0.4782,-2.3749,7.0134,-0.3865,-2.1902,7.0596,0.4057,-2.2615,7.0595,0.4406,-2.5929,6.9502,-0.3432,-2.6677,6.9306,-0.3337,-2.4993,6.9944,0.4031,-2.818,6.8915,-0.3147,-2.6617,6.9411,0.3565,-2.737,6.9293,0.3655,-3.0429,6.8306,-0.2864,-2.8955,6.8859,0.3404,-3.0066,6.8225,0.2049,-3.1456,6.7537,0.0136,-3.2221,6.6904,-0.0227,-3.283,6.6181,-0.0703,-3.4078,6.5195,-0.2886,-3.4481,6.4381,-0.319,-3.371,6.3805,-0.1366,-3.3781,6.295,-0.1543,-3.3792,6.2112,-0.1597,-3.4389,6.1053,-0.3073,-3.4482,6.0207,-0.32,-3.4717,5.9995,-0.1972,-3.3856,6.0214,0.2007,-3.4913,5.9995,0.1411,-3.574,5.9995,0.1524,-3.5596,6.0343,0.3944,-3.7068,6.0098,0.2662,-3.8118,5.9995,0.2127,-3.8769,5.9995,0.2669,-3.9605,5.9995,0.2772,-4.068,5.9995,0.2225,-4.1945,5.9995,0.1199,-4.276,5.9995,0.1373,-4.3576,5.9995,0.1546,-4.4327,6.0051,0.1709,-4.416,6.0901,0.2401,-4.416,6.1726,0.2401,-4.416,6.2551,0.2401,-4.416,6.3377,0.2401,-4.416,6.4202,0.2401,-4.416,6.5028,0.2401,-4.416,6.5853,0.2401,-4.416,6.6678,0.2401,-4.416,6.7504,0.2401,-4.4168,6.8323,0.2354,-4.4113,6.908,0.2171,-4.3899,6.973,0.1906,-4.3473,7.0333,0.17,-4.251,7.0391,0.2077,-4.3384,7.0387,-0.1622,-4.0838,7.104,0.2256,-4.0306,7.1469,0.1875,-3.9849,7.1816,0.1327,-3.9324,7.2023,0.0831,-3.8401,7.2264,0.1084,-3.7706,7.2456,0.0849,-3.701,7.2639,0.0644,-3.6082,7.2885,0.0973,-3.514,7.3138,0.1393,-3.4359,7.3345,0.1504,-3.3562,7.3557,0.1618,-3.2765,7.3769,0.1732,-3.1975,7.3979,0.1845,-3.1194,7.4186,0.1956,-3.0304,7.4417,0.2236,-2.959,7.4612,0.2185,-2.8809,7.482,0.2297,-2.8009,7.5032,0.2411,-2.7205,7.5246,0.2526,-2.6424,7.5454,0.2637,-2.5617,7.5668,0.2753,-2.4821,7.588,0.2866,-2.404,7.6087,0.2978,-2.3254,7.6296,0.309,-2.2436,7.6513,0.3207,-2.1655,7.6721,0.3318,-2.0861,7.6932,0.3432,-2.0064,7.7144,0.3546,-1.927,7.7355,0.3659,-1.8489,7.7562,0.377,-1.7671,7.7779,0.3887,-1.6886,7.7988,0.3999,-1.6105,7.8196,0.4111,-1.5308,7.8407,0.4225,-1.4501,7.8622,0.434,-1.3793,7.881,0.4441,-1.3071,7.9002,0.4544,-1.2354,7.9192,0.4647,-1.1653,7.9379,0.4747,-1.0951,7.9565,0.4848,-1.0214,7.9761,0.4953,-0.9513,7.9947,0.5053,-0.8804,8.0136,0.5155,-0.8074,8.033,0.5259,-0.7374,8.0516,0.5359,-0.6673,8.0702,0.5459,-0.5942,8.0896,0.5564,-0.5234,8.1084,0.5665,-0.4533,8.1271,0.5765,-0.3379,8.1487,0.6583,-0.3094,8.1653,0.5971,-0.2393,8.1839,0.6071,-0.1675,8.203,0.6174,-0.0954,8.2222,0.6277,-0.0253,8.2408,0.6377,0.0472,8.2601,0.6481,0.1186,8.279,0.6583,0.1886,8.2976,0.6684,0.2592,8.3164,0.6784,0.3465,8.3366,0.7128,0.4026,8.3545,0.699,0.4739,8.3734,0.7092,0.5455,8.3925,0.7194,0.6166,8.4114,0.7296,0.6867,8.43,0.7396,0.7517,8.4545,0.7404,0.816,8.4827,0.7404,0.8727,8.5204,0.7404,0.9306,8.5688,0.7404,0.9862,8.622,0.7842,1.0252,8.6809,0.7842,1.0567,8.7426,0.7842,1.0807,8.8058,0.7842,1.0964,8.8711,0.7842,1.1077,8.9381,0.8089,1.1016,9.0078,0.7404,1.1191,9.0772,0.837], leg: [-0.3251,6.6914,-9.1504,-0.3117,6.6914,-9.2274,-0.2756,6.6914,-9.2775,-0.2228,6.6914,-9.307,-0.1629,6.6914,-9.3237,-0.1028,6.6914,-9.3394,-0.0427,6.6914,-9.3552,0.0175,6.6914,-9.371,0.0776,6.6914,-9.3867,0.2225,6.6914,-9.299,0.1914,6.6914,-9.4166,0.2515,6.6914,-9.4323,0.3116,6.6914,-9.4481,0.3717,6.6914,-9.4638,0.4318,6.6914,-9.4796,0.492,6.6914,-9.4954,0.5521,6.6914,-9.5111,0.6122,6.6914,-9.5269,0.6691,6.6914,-9.5418,0.726,6.6914,-9.5567,0.7861,6.6914,-9.5725,0.8462,6.6914,-9.5883,0.9064,6.6914,-9.604,0.9665,6.6914,-9.6198,1.0266,6.6914,-9.6356,1.0867,6.6914,-9.6513,1.1468,6.6914,-9.6671,1.207,6.6914,-9.6829,1.318,6.6914,-9.6331,1.3207,6.6914,-9.7127,1.3809,6.6914,-9.7285,1.441,6.6914,-9.7442,1.5011,6.6914,-9.76,1.5612,6.6914,-9.7757,1.6214,6.6914,-9.7915,1.6815,6.6914,-9.8073,1.7416,6.6914,-9.823,1.8349,6.6914,-9.7885,1.8839,6.6914,-9.8179,1.9227,6.6914,-9.8606,1.9756,6.6914,-9.8844,2.036,6.6914,-9.8972,2.0967,6.6914,-9.9063,2.1574,6.6914,-9.9153,2.2363,6.6914,-9.8781,2.3042,6.6914,-9.8736,2.3563,6.6914,-9.8986,2.4318,6.6914,-9.8768,2.5077,6.6914,-9.8492,2.599,6.6914,-9.7996,2.7013,6.6914,-9.7205,2.913,6.6884,-9.4045,2.9125,6.6341,-9.4061,2.9117,6.5796,-9.4083,2.9109,6.5251,-9.4106,2.9101,6.4707,-9.4128,2.7842,6.3895,-9.6381,2.8527,6.3513,-9.5007,2.9055,6.336,-9.3323,2.8895,6.3328,-9.2571,2.8768,6.3317,-9.1795,2.8345,6.3316,-9.1465,2.9085,6.3576,-8.9134,2.7617,6.3333,-9.0596,2.7248,6.3351,-9.0174,2.7825,6.3521,-8.8238,2.4149,6.2331,-9.3833,2.3964,6.18,-9.3905,2.3882,6.1228,-9.4032,2.0391,5.9995,-10.0491,2.1009,5.9995,-10.0572,2.1755,5.9995,-10.032,2.2233,5.9995,-10.0631,2.2917,5.9995,-10.0581,2.3581,5.9995,-10.0522,2.4307,5.9995,-10.0321,2.5204,5.9995,-9.9786,2.5849,5.9995,-9.9759,2.6785,5.9995,-9.9123,2.7647,5.9995,-9.8623,2.8826,5.9995,-9.7472,3.0553,5.9995,-9.4361,3.0403,5.9322,-9.4845,3.0477,5.8818,-9.4605,2.8971,5.7836,-9.73,2.9136,5.7319,-9.7104,2.9301,5.6802,-9.6907,3.0304,5.6541,-9.5165,3.0836,5.6516,-9.3445,3.0266,5.6377,-9.3278,3.064,5.6377,-9.1654,3.0024,5.6377,-9.1654,3.0442,5.6377,-8.9979,2.9795,5.6377,-9.0046,3.0321,5.6495,-8.82,2.9541,5.6377,-8.852,2.8849,5.6377,-8.867,2.9473,5.6528,-8.6629,2.8713,5.6377,-8.6979,2.8816,5.6377,-8.5824,2.8464,5.6377,-8.5405,2.7462,5.6377,-8.604,2.767,5.6377,-8.4704,2.7261,5.6377,-8.438,2.6242,5.6377,-8.5003,2.638,5.6377,-8.382,2.5915,5.6377,-8.3584,2.48,5.6377,-8.4298,2.4945,5.6377,-8.3163,2.442,5.6377,-8.3017,2.3895,5.6377,-8.287,2.353,5.6559,-8.2768,2.2804,5.6377,-8.2717,2.1764,5.6377,-8.3349,2.1735,5.6559,-8.2642,2.0954,5.6377,-8.2744,1.996,5.6377,-8.3436,1.9549,5.6428,-8.2968,1.8789,5.6526,-8.3146,1.7713,5.6377,-8.3719,1.6842,5.6377,-8.4048,1.6278,5.6377,-8.3733,1.5082,5.6377,-8.4671,1.4189,5.6377,-8.5001,1.3851,5.6377,-8.4301,1.2436,5.6377,-8.5648,1.2215,5.6377,-8.4683,1.0656,5.6377,-8.6305,1.0586,5.6377,-8.5064,0.9788,5.6377,-8.525,0.8011,5.6377,-8.7281,0.8152,5.6377,-8.5633,0.7362,5.6377,-8.5818,0.6515,5.6377,-8.6016,0.5726,5.6377,-8.62,0.4936,5.6377,-8.6385,0.4089,5.6377,-8.6583,0.3299,5.6377,-8.6768,0.2452,5.6377,-8.6965,0.1663,5.6377,-8.715,0.0818,5.6377,-8.7348,0.0026,5.6377,-8.7533,-0.0764,5.6377,-8.7717,-0.161,5.6377,-8.7915,-0.24,5.6377,-8.81,-0.3247,5.6377,-8.8298,-0.4803,5.6377,-8.9872,-0.5444,5.6377,-8.9801,-0.6143,5.6377,-8.9723,-0.6983,5.6377,-8.9914,-0.7593,5.6377,-8.9715,-0.8713,5.6377,-9.0242,-0.9251,5.6496,-8.9961,-0.963,5.7005,-9.0377,-0.963,5.7617,-9.0377,-0.963,5.8229,-9.0377,-0.963,5.8841,-9.0377,-0.963,5.9453,-9.0377,-0.969,5.9995,-9.0489,-1.0017,5.9995,-9.1633,-0.9896,5.9995,-9.241,-0.9586,5.9995,-9.298,-0.9153,5.9995,-9.3414,-0.8609,5.9995,-9.3717,-0.7992,5.9995,-9.3902,-0.7366,5.9995,-9.4048,-0.6508,5.9995,-9.3757,-0.5839,5.9995,-9.3835,-0.5555,5.9995,-9.4471,-0.493,5.9995,-9.4617,-0.4304,5.9995,-9.4764,-0.3679,5.9995,-9.491,-0.3118,5.9995,-9.5041,-0.2493,5.9995,-9.5187,-0.1868,5.9995,-9.5333,-0.1243,5.9995,-9.5479,-0.0617,5.9995,-9.5626,0.0008,5.9995,-9.5772,0.0569,5.9995,-9.5903,0.1194,5.9995,-9.6049,0.1819,5.9995,-9.6195,0.2445,5.9995,-9.6341,0.307,5.9995,-9.6488,0.3695,5.9995,-9.6634,0.4256,5.9995,-9.6765,0.4881,5.9995,-9.6911,0.5507,5.9995,-9.7057,0.6132,5.9995,-9.7203,0.6757,5.9995,-9.735,0.7373,5.9995,-9.7494,0.7943,5.9995,-9.7627,0.8569,5.9995,-9.7773,0.9194,5.9995,-9.7919,0.9819,5.9995,-9.8066,1.0444,5.9995,-9.8212,1.1062,5.9995,-9.8356,1.1631,5.9995,-9.8489,1.2256,5.9995,-9.8635,1.2881,5.9995,-9.8781,1.9492,6.157,-9.0022,1.9214,6.206,-9.0451,1.93,6.2588,-9.002,1.9221,6.3049,-8.9585,2.0969,6.3872,-8.604,2.0554,6.3928,-8.5764,1.9599,6.384,-8.6217,1.5472,6.3315,-9.1425,1.5234,6.3329,-9.0752,1.816,6.3957,-8.5629,1.7418,6.3922,-8.5792,1.7374,6.4086,-8.509,1.2514,6.333,-9.0702,1.5571,6.3927,-8.5766,1.179,6.338,-8.9729,1.4215,6.3986,-8.5919,0.9824,6.3334,-9.0616,0.9462,6.3355,-9.0141,0.8186,6.3324,-9.0953,0.749,6.3324,-9.0966,0.71,6.3336,-9.0572,0.6702,6.3354,-9.0157,0.8455,6.3826,-8.743,0.4799,6.3326,-9.0875,0.4375,6.3338,-9.0527,0.3156,6.3318,-9.126,0.247,6.3318,-9.125,0.2018,6.3325,-9.09,0.1323,6.3325,-9.0906,0.0127,6.3315,-9.1624,-0.0271,6.3319,-9.1213,-0.0762,6.3325,-9.0925,-0.2141,6.3315,-9.1909,-0.2661,6.3315,-9.1649,-0.3012,6.3319,-9.1176,-0.2625,6.3814,-9.0431,-0.2653,6.4405,-9.0453,-0.3121,6.4932,-9.1029,-0.3135,6.5525,-9.106,-0.2992,6.6077,-9.0798,-0.3001,6.6671,-9.081], foot: [2.0642,5.6377,-9.1652] },
    port: { off: 56, horn: [1.1013,9.114,0.0048,1.1012,9.114,-0.3855,1.104,9.114,-0.7623,1.1555,9.114,-0.9106,1.2226,9.114,-0.9811,1.2956,9.114,-1.0221,1.3728,9.114,-1.0405,1.4539,9.114,-1.0377,1.5396,9.114,-1.0096,1.6338,9.114,-0.9318,1.6435,9.0503,-0.919,1.7044,8.9763,-0.6134,1.6517,8.8914,-0.9026,1.6602,8.8128,-0.8767,1.6231,8.7439,-0.9167,1.6686,8.6834,-0.5406,1.6069,8.5953,-0.8786,1.5684,8.5306,-0.8957,1.5296,8.4651,-0.9129,1.4897,8.402,-0.9167,1.4568,8.3371,-0.9043,1.4292,8.2695,-0.8777,1.3654,8.216,-0.8963,1.3016,8.1624,-0.9149,1.2525,8.104,-0.89,1.1848,8.0646,-0.9078,1.136,8.0067,-0.8742,1.0705,7.9694,-0.8742,1.0033,7.9397,-0.8797,1.107,7.9574,-0,1.0432,7.9228,-0,0.9949,7.901,0.097,1.0563,7.9304,0.7657,0.9972,7.9086,0.807,0.5887,7.7972,-0.7978,0.497,7.7978,-0.8439,0.4413,7.7617,-0.7855,0.7183,7.8284,0.8086,0.2816,7.7405,-0.8131,0.2226,7.709,-0.7672,0.4993,7.7757,0.7903,0.0668,7.6834,-0.7825,0.3534,7.7405,0.7781,0.2803,7.7229,0.772,-0.1434,7.6208,-0.7367,0.1354,7.688,0.7599,0.0613,7.6701,0.7537,-0.0116,7.6525,0.7476,-0.091,7.6101,0.6852,-0.1635,7.5908,0.6749,-0.4944,7.4896,-0.4131,-0.4955,7.4323,-0.2713,-0.4486,7.391,0.0685,-0.4623,7.3157,0.0431,-0.5048,7.2256,-0.2104,-0.4316,7.1679,0.0608,-0.4637,7.0827,-0.1937,-0.4436,7.0125,-0.1856,-0.375,6.9552,0.0415,-0.4028,6.8706,-0.169,-0.3824,6.7994,-0.1607,-0.3204,6.7419,0.0392,-0.3011,6.6715,0.0279,-0.3356,6.5802,-0.1549,-0.3009,6.5156,-0.1276,-0.2462,6.4576,0.0322,-0.2331,6.3859,0.0475,-0.2771,6.2886,-0.1431,-0.2263,6.23,0.065,-0.2756,6.1292,-0.1412,-0.2686,6.051,-0.1348,-0.3203,5.9995,-0.1726,-0.3416,5.9995,0.0394,-0.3899,6.0139,0.1956,-0.4648,6.0113,0.1959,-0.5629,6.024,0.0792,-0.5619,6.1025,0.0889,-0.5541,6.1852,0.1228,-0.5516,6.2649,0.1299,-0.5521,6.3437,0.1579,-0.5724,6.4137,0.1619,-0.6099,6.4768,0.1253,-0.6286,6.5476,0.1324,-0.6496,6.6173,0.1197,-0.6549,6.6935,0.1761,-0.6846,6.7595,0.1532,-0.7036,6.8298,0.1591,-0.7067,6.9072,0.2028,-0.7418,6.9717,0.171,-0.7606,7.0413,0.1768,-0.783,7.1125,0.1447,-0.7885,7.187,0.2191,-0.8129,7.2542,0.2422,-0.8608,7.3118,0.2718,-0.9127,7.3508,0.3254,-0.94,7.3761,0.506,-1.0014,7.3827,0.5903,-1.0772,7.3644,0.5839,-1.1524,7.3463,0.5775,-1.226,7.3285,0.5713,-1.582,7.216,-0.4771,-1.6732,7.212,-0.5121,-1.7282,7.1762,-0.4541,-1.8019,7.1576,-0.4464,-1.9012,7.1585,-0.4977,-1.9507,7.1202,-0.4308,-2.0254,7.1014,-0.423,-2.1193,7.0987,-0.4632,-2.1732,7.0642,-0.4076,-2.2647,7.0589,-0.4402,-2.3375,7.0389,-0.4287,-2.3958,7.0082,-0.3843,-2.4837,6.9988,-0.4056,-2.5556,6.9791,-0.3942,-2.3883,7.0098,0.385,-2.7089,6.9456,-0.3859,-2.7682,6.9144,-0.3454,-2.8301,6.8883,-0.3131,-2.6997,6.9316,0.3525,-2.7777,6.9119,0.3443,-2.8594,6.8802,0.3094,-3.1231,6.8027,-0.281,-3.0928,6.7886,0.0189,-3.1535,6.7485,0.0362,-3.3215,6.6665,-0.2786,-3.3651,6.6022,-0.2779,-3.4018,6.5313,-0.287,-3.4424,6.4582,-0.3156,-3.4183,6.381,-0.2791,-3.3776,6.3116,-0.1366,-3.3776,6.2303,-0.1366,-3.4366,6.131,-0.3042,-3.3776,6.0678,-0.1366,-3.4396,5.9995,-0.1993,-3.3865,6.0382,0.2046,-3.495,5.9995,0.1032,-3.5657,5.9995,0.1441,-3.6494,5.9995,0.1474,-3.6906,6.0104,0.2684,-3.8018,5.9995,0.1986,-3.896,5.9995,0.1717,-3.9452,5.9995,0.2753,-4.0268,5.9995,0.2855,-4.1288,5.9995,0.2304,-4.2551,5.9995,0.0922,-4.3291,5.9995,0.1249,-4.4327,5.9995,0.0783,-4.4285,6.0476,0.2065,-4.4285,6.1287,0.2065,-4.4285,6.2098,0.2065,-4.4285,6.291,0.2065,-4.4285,6.3721,0.2065,-4.4285,6.4532,0.2065,-4.4285,6.5343,0.2065,-4.4285,6.6154,0.2065,-4.4285,6.6965,0.2065,-4.4285,6.7776,0.2065,-4.4166,6.8603,0.2301,-4.4048,6.932,0.2083,-4.3801,6.9947,0.1789,-4.3094,7.0403,0.2006,-4.3549,7.0308,-0.1408,-4.2967,7.0436,-0.1943,-4.0731,7.1123,0.2196,-4.0221,7.1541,0.1779,-3.9686,7.1865,0.1341,-3.9123,7.2077,0.0826,-3.8326,7.2289,0.0939,-3.7607,7.2483,0.0788,-3.6872,7.2676,0.065,-3.5964,7.2917,0.1081,-3.5102,7.3148,0.1398,-3.4316,7.3357,0.151,-3.3545,7.3561,0.162,-3.277,7.3768,0.1731,-3.19,7.3993,0.2024,-3.1192,7.4187,0.1957,-3.0407,7.4395,0.2069,-2.9619,7.4605,0.2181,-2.8838,7.4812,0.2293,-2.8068,7.5017,0.2403,-2.7211,7.524,0.2648,-2.6485,7.5438,0.2629,-2.5712,7.5643,0.2739,-2.5363,7.5736,0.1457,-2.4131,7.6063,0.2965,-2.3361,7.6268,0.3075,-2.2562,7.648,0.3189,-2.1778,7.6688,0.3301,-2.1007,7.6893,0.3411,-2.0453,7.704,0.2756,-1.9424,7.7314,0.3637,-1.8654,7.7518,0.3747,-1.7867,7.7727,0.3859,-1.7071,7.7939,0.3973,-1.63,7.8144,0.4083,-1.5504,7.8355,0.4197,-1.4717,7.8564,0.4309,-1.3972,7.8762,0.4416,-1.3238,7.8957,0.4521,-1.2472,7.9161,0.463,-1.1742,7.9355,0.4735,-1.0999,7.9552,0.4841,-1.0241,7.9754,0.4949,-0.9511,7.9948,0.5054,-0.876,8.0147,0.5161,-0.8013,8.0346,0.5268,-0.728,8.0541,0.5373,-0.6549,8.0735,0.5477,-0.578,8.0939,0.5587,-0.505,8.1133,0.5692,-0.431,8.133,0.5797,-0.3549,8.1532,0.5906,-0.2819,8.1726,0.6011,-0.2071,8.1925,0.6118,-0.1325,8.2123,0.6224,-0.0589,8.2319,0.633,0.0141,8.2513,0.6434,0.1088,8.2713,0.6939,0.1642,8.2911,0.6649,0.2379,8.3107,0.6754,0.2666,8.3184,0.5061,0.3872,8.3504,0.6968,0.4618,8.3702,0.7074,0.5364,8.39,0.7181,0.6103,8.4097,0.7287,0.6833,8.4291,0.7391,0.7526,8.4548,0.7404,0.8205,8.4857,0.7404,0.8896,8.528,0.7842,0.9481,8.5803,0.7842,0.9984,8.6393,0.7842,1.0368,8.699,0.7842,1.0661,8.7647,0.7842,1.0872,8.8331,0.7842,1.1024,8.9051,0.7955,1.1118,8.9818,0.8192,1.1118,9.0574,0.8192,1.1245,9.114,0.8502,1.2069,9.114,0.875], leg: [-0.3251,6.6914,-9.1758,-0.3038,6.6914,-9.2428,-0.2637,6.6914,-9.2859,-0.2101,6.6914,-9.3113,-0.1508,6.6914,-9.3268,-0.0915,6.6914,-9.3424,-0.0322,6.6914,-9.3579,0.0271,6.6914,-9.3735,0.0865,6.6914,-9.389,0.1458,6.6914,-9.4046,0.2051,6.6914,-9.4202,0.365,6.6914,-9.2954,0.3139,6.6914,-9.4487,0.3732,6.6914,-9.4642,0.4325,6.6914,-9.4798,0.4918,6.6914,-9.4953,0.5512,6.6914,-9.5109,0.6105,6.6914,-9.5264,0.6698,6.6914,-9.542,0.7291,6.6914,-9.5576,0.7884,6.6914,-9.5731,0.8477,6.6914,-9.5887,0.9071,6.6914,-9.6042,0.9642,6.6914,-9.6192,1.0858,6.6914,-9.5457,1.141,6.6914,-9.5665,1.1961,6.6914,-9.5872,1.1938,6.6914,-9.6794,1.2531,6.6914,-9.695,1.3124,6.6914,-9.7105,1.3718,6.6914,-9.7261,1.4311,6.6914,-9.7416,1.4904,6.6914,-9.7572,1.5497,6.6914,-9.7727,1.609,6.6914,-9.7883,1.6683,6.6914,-9.8038,1.7724,6.6914,-9.7449,1.8206,6.6914,-9.7751,1.8688,6.6914,-9.8053,1.917,6.6914,-9.8355,1.9652,6.6914,-9.8656,2.0154,6.6914,-9.8928,2.0763,6.6914,-9.9032,2.138,6.6914,-9.9124,2.2037,6.6914,-9.9147,2.2894,6.6914,-9.8746,2.333,6.6825,-9.9055,2.426,6.6914,-9.8655,2.5005,6.6914,-9.8531,2.5952,6.6914,-9.8017,2.7349,6.6914,-9.6712,2.7449,6.6379,-9.6837,2.7403,6.5812,-9.6884,2.8975,6.5534,-9.4422,2.8909,6.4963,-9.4582,2.8844,6.4391,-9.4742,2.8778,6.382,-9.4902,2.9339,6.3589,-9.329,2.8624,6.3365,-9.3397,2.7938,6.3368,-9.3446,2.8553,6.3315,-9.167,2.806,6.3317,-9.1419,2.7729,6.3322,-9.0916,2.8755,6.3622,-8.8352,2.6879,6.3349,-9.0211,2.3709,6.2424,-9.4251,2.4967,6.2141,-9.2252,2.373,6.1341,-9.4123,2.4088,6.0909,-9.4008,2.0466,5.9995,-10.0501,2.1092,5.9995,-10.0583,2.1718,5.9995,-10.0665,2.2316,5.9995,-10.0625,2.3022,5.9995,-10.0573,2.3754,5.9995,-10.0474,2.456,5.9995,-10.0251,2.5264,5.9917,-10.0056,2.6228,5.9995,-9.9565,2.787,5.9995,-9.786,2.831,5.9903,-9.8086,3.0333,5.9801,-9.5073,3.0304,5.923,-9.5165,2.8807,5.8347,-9.7494,3.0304,5.8114,-9.5165,3.0304,5.7556,-9.5165,3.0304,5.6998,-9.5165,2.9136,5.6377,-9.6525,2.9658,5.6377,-9.4846,3.0999,5.6668,-9.1798,3.0497,5.6377,-9.1654,2.9843,5.6377,-9.1654,2.919,5.6377,-9.1654,2.9694,5.6377,-9.0064,3.0304,5.6562,-8.8144,2.9291,5.6377,-8.8644,2.8565,5.6377,-8.8773,2.9437,5.6661,-8.6563,2.7983,5.6377,-8.763,2.7289,5.6377,-8.7796,2.8325,5.6515,-8.524,2.7251,5.6377,-8.6049,2.754,5.6377,-8.4601,2.7113,5.6377,-8.4263,2.5938,5.6377,-8.5176,2.6171,5.6377,-8.3714,2.4047,5.6377,-8.5998,2.5264,5.6696,-8.3253,2.3185,5.6377,-8.537,2.308,5.6377,-8.4584,2.3643,5.6615,-8.28,2.1812,5.6377,-8.447,2.1774,5.6377,-8.358,2.1735,5.6497,-8.2642,1.9978,5.6377,-8.4428,1.9961,5.6377,-8.3511,1.9571,5.6425,-8.2963,1.8809,5.6523,-8.3142,1.806,5.6619,-8.3317,1.6249,5.6377,-8.4991,1.5923,5.6377,-8.4395,1.4144,5.6377,-8.6195,1.4159,5.6377,-8.5061,1.3279,5.6377,-8.5337,1.2396,5.6377,-8.5727,1.1468,5.6377,-8.6077,1.0606,5.6377,-8.6323,0.968,5.6377,-8.6752,0.8855,5.6377,-8.697,0.7933,5.6377,-8.731,0.7045,5.6377,-8.7638,0.6182,5.6377,-8.7956,0.526,5.6377,-8.8296,0.5859,5.6377,-8.6169,0.3509,5.6377,-8.8943,0.4284,5.6377,-8.6537,0.3446,5.6377,-8.6733,0.0836,5.6377,-8.9929,0.1871,5.6377,-8.7101,0.1034,5.6377,-8.7297,-0.1457,5.6377,-9.0244,-0.2114,5.6377,-9.0171,-0.1379,5.6377,-8.7861,-0.3412,5.6377,-9.0027,-0.403,5.6377,-8.9958,-0.4702,5.6377,-8.9883,-0.5367,5.6377,-8.9809,-0.6247,5.6377,-9.0154,-0.6834,5.6377,-8.9962,-0.7421,5.6377,-8.9771,-0.9362,5.6377,-9.1463,-0.983,5.6377,-9.1176,-0.963,5.6717,-9.0377,-0.963,5.7307,-9.0377,-0.963,5.7897,-9.0377,-0.963,5.8488,-9.0377,-0.963,5.9078,-9.0377,-0.963,5.9668,-9.0377,-0.9832,5.9995,-9.0959,-1.0004,5.9995,-9.1976,-0.9786,5.9995,-9.2639,-0.9439,5.9995,-9.3145,-0.899,5.9995,-9.3524,-0.8444,5.9995,-9.3778,-0.7843,5.9995,-9.3936,-0.7232,5.9995,-9.4079,-0.6622,5.9995,-9.4222,-0.5754,5.9995,-9.3836,-0.55,5.9995,-9.4484,-0.489,5.9995,-9.4627,-0.4279,5.9995,-9.4769,-0.3669,5.9995,-9.4912,-0.3059,5.9995,-9.5055,-0.2449,5.9995,-9.5197,-0.1838,5.9995,-9.534,-0.1228,5.9995,-9.5483,-0.0703,5.9995,-9.5606,-0.0106,5.9995,-9.5745,0.0504,5.9995,-9.5888,0.1115,5.9995,-9.603,0.1725,5.9995,-9.6173,0.2335,5.9995,-9.6316,0.2945,5.9995,-9.6458,0.3556,5.9995,-9.6601,0.4166,5.9995,-9.6744,0.4746,5.9995,-9.6879,0.5288,5.9995,-9.7006,0.5898,5.9995,-9.7149,0.6509,5.9995,-9.7292,0.7119,5.9995,-9.7434,0.7729,5.9995,-9.7577,0.8339,5.9995,-9.772,0.895,5.9995,-9.7862,0.956,5.9995,-9.8005,1.017,5.9995,-9.8148,1.0715,5.9995,-9.8275,1.1292,5.9995,-9.841,1.1903,5.9995,-9.8553,1.2513,5.9995,-9.8695,1.3063,5.9995,-9.8824,1.9562,6.1849,-8.9895,1.9986,6.2488,-8.9251,1.9821,6.2954,-8.9057,1.8897,6.3245,-8.9771,2.222,6.4289,-8.4244,2.1382,6.4223,-8.4488,1.5821,6.3315,-9.143,1.5554,6.3328,-9.0809,1.4863,6.3327,-9.0823,1.3177,6.3323,-9.2347,1.2626,6.3318,-9.2132,1.2311,6.3315,-9.1582,1.1761,6.3316,-9.1375,1.1399,6.3326,-9.089,1.0222,6.3315,-9.1624,0.9056,6.3324,-9.2371,0.8567,6.3317,-9.2071,0.815,6.3315,-9.1665,0.7612,6.3315,-9.144,0.7244,6.3324,-9.0971,0.576,6.3319,-9.217,0.4905,6.3325,-9.2439,0.4397,6.3319,-9.2164,0.3989,6.3315,-9.1748,0.3518,6.3315,-9.1431,0.3089,6.3322,-9.1052,0.1352,6.3331,-9.2642,0.0754,6.3327,-9.2507,0.0305,6.3319,-9.2148,-0.0246,6.3315,-9.1938,-0.0729,6.3315,-9.1632,-0.1115,6.3319,-9.1202,-0.2802,6.3333,-9.2732,-0.3145,6.3321,-9.2227,-0.239,6.3567,-9.0296,-0.2961,6.3918,-9.0753,-0.297,6.4499,-9.0765,-0.2978,6.508,-9.0777,-0.2986,6.566,-9.0789,-0.2995,6.6241,-9.0801,-0.3003,6.6813,-9.0813], foot: [2.0642,5.6377,-9.1652] },
  };
  for (const k in LEGS) for (const f of ["horn", "leg"]) { const a = LEGS[k][f], o = []; for (let i = 0; i < a.length; i += 3) o.push([a[i], a[i + 1], a[i + 2]]); LEGS[k][f] = o; }
  const inkCv = root.querySelector(".mf__ink"), ic = inkCv.getContext("2d");
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const INKC = "30,36,137";
  let inkOn = "", hito = 0, inkBusy = false; // hito: seconds the 人 has been playing, 0 = not started
  const HITO_T = { hold: 0.5, morph: 3.4, rest: 0.3, fade: 1.2 }, HITO_END = 3.9; // seconds; END = hold + morph
  const soft = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : (1 - Math.cos(Math.PI * k)) / 2); // gentle start and stop
  // The 人 always becomes the leg. It starts as the scene arrives; if the visitor scrolls on before it is done, the
  // film waits here for a moment while it finishes at a quicker pace. Returns where the film may go.
  function hitoPlay(to, dt) {
    if (!ready || calm.matches || cur <= 20.05 || cur >= 22.1) { hito = 0; return to; }
    const on = to > 21.75, back = to < 20.95;
    if (hito || (cur > 20.85 && cur < 21.95)) hito += (dt / 1000) * (hito < HITO_END && (on || back) ? 4 : 1);
    if (hito >= HITO_END || to > 29 || to < 14) return to; // done, or a jump to somewhere else on the page
    return on ? 21.75 : back && (hito || cur > 20.9) ? 20.95 : to;
  }
  function inkClear() {
    const w = Math.round(W * DPR), h = Math.round(H * DPR);
    if (inkCv.width !== w || inkCv.height !== h) { inkCv.width = w; inkCv.height = h; } // resizing also clears
    else { ic.setTransform(1, 0, 0, 1, 0, 0); ic.clearRect(0, 0, w, h); }
    ic.setTransform(DPR, 0, 0, DPR, 0, 0); ic.lineJoin = "round"; ic.lineCap = "round";
  }
  function trace(P) { ic.beginPath(); ic.moveTo(P[0][0], P[0][1]); for (let k = 1; k < P.length; k++) ic.lineTo(P[k][0], P[k][1]); ic.closePath(); }
  function ink(t) {
    if (!ready) return;
    const horn = t > 20.05 && t < 22.1, drop = t > 14.92 && t < 16.88, mode = horn ? "horn" : drop ? "drop" : "";
    inkBusy = false;
    if (!mode) { if (inkOn) { inkClear(); inkCv.style.opacity = "0"; inkOn = ""; } return; }
    if (inkOn !== mode) { inkOn = mode; inkCv.style.opacity = "1"; }
    inkClear();
    const S = LEGS[W / H < 1.2 ? "port" : "land"], vp = L.camera(shotAt(t, W / H), W / H), m = M();
    const pr = (p) => { const q = m.apply(vp, p); return [((q[0] + 1) / 2) * W, ((1 - q[1]) / 2) * H]; };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const Pt = (horn ? S.horn : S.leg).map((p) => { const q = pr(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); return q; }), N = Pt.length;
    if (horn) {
      // the brush 人 sits on the horn leg, then its points slide onto the leg's outline
      const gh = (y1 - y0) * 1.15, gs = gh / HITO_H, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      // The scroll only brings the 人 in and takes it away; hitoPlay() runs it: the 人 holds for a moment, slowly
      // becomes the leg, then lets go of it.
      const show = ease((t - 20.2) / 0.7), away = 1 - ease((t - 21.8) / 0.3), sc = 1 + 0.06 * (1 - show);
      let mm = ease((t - 20.75) / 0.85), fade = 1 - ease((t - 21.75) / 0.32);
      if (!calm.matches) {
        const c = hito;
        mm = soft((c - HITO_T.hold) / HITO_T.morph);
        fade = away * (1 - soft((c - HITO_T.hold - HITO_T.morph - HITO_T.rest) / HITO_T.fade));
        inkBusy = c < HITO_T.hold + HITO_T.morph + HITO_T.rest + HITO_T.fade;
      }
      const P = [];
      for (let k = 0; k < N; k++) {
        const gx = cx + (HITO[k * 2] - HITO_W / 2) * gs, gy = cy + (HITO[k * 2 + 1] - HITO_H / 2) * gs, q = Pt[(k + S.off) % N];
        const x = gx + (q[0] - gx) * mm, y = gy + (q[1] - gy) * mm;
        P.push([cx + (x - cx) * sc, cy + (y - cy) * sc]);
      }
      trace(P);
      ic.fillStyle = `rgba(${INKC},${(0.82 - 0.5 * mm) * show * fade})`; ic.fill();
      ic.strokeStyle = `rgba(${INKC},${0.9 * show * fade})`; ic.lineWidth = 1.6; ic.stroke();
      return;
    }
    // midrange leg: one drop falls from the top edge straight down the stem's axis, hits the water at the foot, the leg rises
    const lw = x1 - x0, [bx, wy] = pr(S.foot), r = Math.max(10, Math.min(30, lw * 0.085)), hit = 15.62;
    if (t < hit) {
      const k = Math.max(0, (t - 14.95) / (hit - 14.95)), yy = -3 * r + (wy - r * 0.2 + 3 * r) * k * k, sk = 1 + 0.5 * k; // accelerating, stretching
      ic.beginPath();
      for (let a = 0; a <= 40; a++) { const th = (a / 40) * 2 * Math.PI, px = bx + r * Math.sin(th) * Math.pow(Math.sin(th / 2), 1.1) * 0.95, py = yy - r * sk * 1.6 * Math.cos(th / 2) ** 2 + r * 0.3; a ? ic.lineTo(px, py) : ic.moveTo(px, py); }
      ic.closePath(); ic.fillStyle = `rgba(${INKC},${0.85 * Math.min(1, k * 6)})`; ic.fill();
      return;
    }
    const since = t - hit, fade = 1 - ease((t - 16.3) / 0.55);
    for (let w = 0; w < 3; w++) {                                                                    // ripples on the water
      const k = (since - w * 0.14) / 0.85; if (k <= 0 || k >= 1) continue;
      const rx = lw * (0.06 + 0.95 * (1 - Math.pow(1 - k, 2.2)));
      ic.beginPath(); ic.ellipse(bx, wy, rx, rx * 0.22, 0, 0, 2 * Math.PI);
      ic.strokeStyle = `rgba(${INKC},${(1 - k) * fade})`; ic.lineWidth = 2.4 - 1.4 * k; ic.stroke();
    }
    const g = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)); // rises with a little overshoot
    const h = g(since / 0.62), sx = 0.55 + 0.45 * Math.min(1, h);
    trace(Pt.map((p) => [bx + (p[0] - bx) * sx, wy + (p[1] - wy) * h]));
    ic.fillStyle = `rgba(${INKC},${(0.55 - 0.2 * ease(since / 0.7)) * fade})`; ic.fill();
    ic.strokeStyle = `rgba(${INKC},${0.85 * fade})`; ic.lineWidth = 1.6; ic.stroke();
  }

  // ---------- size ----------
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clockNow = () => (calm.matches ? 2.2 : performance.now() / 1000); // visitors who ask for less motion get still scenes
  let need = true, cur = 0, target = 0, last = 0, drawnT = -1;
  let sized = null;
  function resize() {
    const r = stage.getBoundingClientRect();
    const w1 = Math.round(r.width), h1 = Math.round(r.height), d1 = Math.min(2, window.devicePixelRatio || 1);
    if (w1 === W && h1 === H && d1 === DPR && ready === sized) return;
    W = w1; H = h1; DPR = d1; sized = ready;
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
      else { vin = ramp(q, 0.04, 0.26); vout = i === LAST ? 1 - ramp(q, 1.02, 1.1) : 1 - ramp(q, 0.76, 0.95); }
      const v = sm(Math.min(vin, vout));
      const leaving = vout < 1;
      const vs = v.toFixed(3);
      // the reason ("why") follows the claim: it fades in a little after the caption (at once in the opening), and leaves with it
      const r = sm(Math.min(p.kind === "intro" ? 1 : ramp(q, 0.24, 0.42), vout)).toFixed(3);
      if (r !== g.r) { g.r = r; el.style.setProperty("--r", r); }
      if (vs !== g.v) { g.v = vs; el.style.setProperty("--v", vs); if (p.kind === "intro") stage.style.setProperty("--mark", vs); }
      if (leaving !== g.leaving) { g.leaving = leaving; el.classList.toggle("is-leaving", leaving); }
      const vis = v > 0.001 ? "visible" : "hidden";
      if (vis !== g.vis) { g.vis = vis; el.style.visibility = vis; el.classList.toggle("is-shown", v > 0.001); }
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
    // follow the scroll, but never race: after a quick swipe the scene still plays through at a watchable pace
    const to = hitoPlay(target, dt);
    const want = (to - cur) * (1 - Math.exp(-dt / 110)), most = Math.max(4.5, Math.abs(to - cur) * 2.5) * dt / 1000;
    cur += Math.max(-most, Math.min(most, want));
    if (Math.abs(to - cur) < 0.0015) cur = to;
    // the film is only on screen while the section is in view
    const s = scrollS, inView = s > -1.05 && s < TOTAL + TAIL + 1;
    const live = ready && inView && !document.hidden && !calm.matches && (cur > 49.6 || (cur > 30.2 && cur < 46.6)); // screen and sound are animated
    if (ready && inView && (need || live || Math.abs(cur - drawnT) > 1e-4)) { L.render(sceneAt(cur)); drawnT = cur; need = false; ink(cur); }
    else if (inkBusy) ink(cur); // only the brush layer moves: the drawing under it stays as it is
    updateCopy(dt);
    if (cur !== target || moving || live || (inkBusy && inView && !document.hidden)) raf = requestAnimationFrame(tick);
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
