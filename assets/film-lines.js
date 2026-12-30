/* Ground Sound I — the scroll-driven film on the product page.
   From the opening to "Every driver, isolated" the speaker is drawn realistically (assets/gs1-real.js); at "Leveled
   listening" the picture dissolves into the marker sketch (assets/gs1-lines.js), same camera, same place.
   The film follows the scroll closely, with a short soft start and an exponential finish: no snapping. Only titles, no text under them.
   Models: assets/model/gs1-real.bin (realistic) and assets/model/gs1.bin (sketch, fetched after the first is up). */
(() => {
  const root = document.getElementById("metorom-film");
  if (!root) return;

  const END = 63.3; // length of the film in seconds of "film time"
  /* How film time is spread over the scroll: [film time, screens of scrolling since the line above]. Every camera move gets
     scrolling in proportion to how far the picture travels (about 60 % of the screen height per screen scrolled), and every
     view is held for the same length, so the ratio feels equal all the way. The times are those of KEYS below.
     tools/dec27/tests/speed.js measures it: run it after changing a camera or a number here. */
  const TRACK = [[0, 0], [9.0, 1.5], [10.6, 0.82], [11.7, 0.9], [13.1, 0.9], [14.7, 0.9], [16.7, 0.7], [19.2, 0.9], [21.8, 0.95], [28.6, 2.0],
    [31.0, 1.15], [37.8, 0.9], [39.6, 0.88], [42.2, 0.9], [44.0, 0.98], [45.7, 0.9], [47.6, 1.22], [49.9, 0.4], [51.3, 1.38], [55.6, 0.9], [58.4, 2.4], [END, 0.9]];
  // t: film time; hold: from which line of TRACK to which the view rests (its title is there then)
  const PARTS = [
    { t: [0, 9.7], hold: [0, 1], side: "l", kind: "intro", en: { title: "Earthed\nSound." }, ja: { title: "腰を下せば、\n心は静まる。" } },
    { t: [9.7, 12.3], hold: [2, 3], side: "r", en: { title: "Super\nSubwoofer" }, ja: { title: "スーパー\nサブウーファー" } },
    { t: [12.3, 15.6], hold: [4, 5], side: "r", en: { title: "Fine-Tuned\nMidrange" }, ja: { title: "緻密に\n調律した中域" } },
    { t: [15.6, 20.2], hold: [6, 7], side: "r", en: { title: "Bi-Radial\nDispersion\nHorn" }, ja: { title: "バイラジアル\n拡散ホーン" } },
    { t: [20.2, 29.3], hold: [8, 9], side: "l", en: { title: "Every Driver,\nIsolated." }, ja: { title: "ひとつずつ、\n振動を断つ。" } },
    { t: [29.3, 38.5], hold: [10, 11], kind: "scene", en: { title: "Leveled Listening" }, ja: { title: "目線をそろえて聴く" } },
    { t: [38.5, 42.8], hold: [12, 13], kind: "scene", en: { title: "Together, on the floor" }, ja: { title: "床で、ともに" } },
    { t: [42.8, 46.2], hold: [14, 15], kind: "scene", en: { title: "Ears at Horn Height" }, ja: { title: "耳とホーンが同じ高さに" } },
    { t: [46.2, 50.4], hold: [16, 17], side: "r", en: { title: "" }, ja: { title: "" } },
    { t: [50.4, 55.6], hold: [18, 19], side: "r", en: { title: "Personalize\nYour Sound" }, ja: { title: "あなただけの音に" } },
    { t: [55.6, END], hold: [20, 21], side: "l", kind: "scene", en: { title: "Tuned to your\nroom, powered\nwith flexibility\nand efficiency." }, ja: { title: "部屋に合わせて\n整える。\n柔軟に、\n効率よく。" } },
  ];
  const PLACE = [[0.037, 0.4], [0.69, 0.42], [0.69, 0.42], [0.69, 0.38], [0.037, 0.4], [0.394, 0.2], [0.037, 0.2], [0.731, 0.2], [0.713, 0.511], [0.725, 0.44], [0.037, 0.2]];
  const TAIL = 0.15; // extra screens after the last part before the page moves on
  const LAST = PARTS.length - 1;
  let acc = 0; for (const k of TRACK) k[1] = acc += k[1];
  const TOTAL = acc;
  root._parts = PARTS;
  // a: the view comes to rest, b: it moves on (in screens); s0 to s1: the chapter, meeting its neighbours halfway through the move
  PARTS.forEach((p) => { p.a = TRACK[p.hold[0]][1]; p.b = TRACK[p.hold[1]][1]; });
  PARTS.forEach((p, i) => { p.s0 = i ? (PARTS[i - 1].b + p.a) / 2 : 0; p.s1 = i < LAST ? (p.b + PARTS[i + 1].a) / 2 : TOTAL; p.w = p.s1 - p.s0; });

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
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas><canvas class="mf__canvas mf__real" aria-hidden="true"></canvas>${MARK}
    <div class="mf__copy"></div><div class="mf__fade"></div></div>`;
  const stage = root.querySelector(".mf__stage");
  const canvas = root.querySelector(".mf__canvas"), realCv = root.querySelector(".mf__real");
  const copyBox = root.querySelector(".mf__copy");
  const fade = root.querySelector(".mf__fade");
  const els = PARTS.map((p, i) => {
    const d = document.createElement("div");
    d.className = `mf__part mf__part--${p.kind || "detail"} mf__part--${p.side || "l"}${i === 9 ? " mf__part--high" : ""}`; // high: on phones this title stands at the top, over the blank part of the plate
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
      const H = p.kind === "intro" ? "h1" : "h2";
      els[i].innerHTML = `${c.title ? `<${H} class="mf__title">${esc(c.title)}</${H}>` : ""}`;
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
    for (let i = 1; i < TRACK.length; i++) { const [t0, s0] = TRACK[i - 1], [t1, s1] = TRACK[i]; if (s < s1) return t0 + (t1 - t0) * (s - s0) / (s1 - s0); }
    return END;
  }

  // ---------- the drawing ----------
  // two looks: a product-design marker sketch (default) and watercolour (/product/?look=watercolour)
  const LOOK = /wash|watercolou?r/.test(location.search) ? "wash" : "marker";
  const MK = LOOK === "marker";
  const BG = [0.957, 0.961, 0.984]; // --paper, #f4f5fb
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
    bass: { tg: [0.8, 1.2, 0], yaw: 0.78, pitch: 0.12, dist: 58, sx: -0.3, sy: -0.06 },
    pods: { tg: [1.3, 9.2, -9.2], yaw: 0.6, pitch: 0.24, dist: 32, sx: -0.32, sy: 0 },
    horn: { tg: [2.6, 9.95, 0], yaw: 0.34, pitch: 0.36, dist: 37, sx: -0.36, sy: 0 },
    legs: { tg: [0.3, 5.5, 0], yaw: 0.62, pitch: 0.2, dist: 66, sx: 0.28, sy: 0 },
    legs2: { tg: [0.3, 5.5, 0], yaw: 0.36, pitch: 0.24, dist: 68, sx: 0.28, sy: 0 },
    level: { tg: [32, -1, 0], yaw: 0.5, pitch: 0.42, dist: 182, sx: 0, sy: -0.14, ph: { span: 132, tg: [30, -1, 13] } },
    level2: { tg: [32, -1, 0], yaw: 0.3, pitch: 0.36, dist: 172, sx: 0, sy: -0.14, ph: { span: 132, tg: [30, -1, 13] } },
    together: { tg: [50, 3, 42], yaw: PI / 2 - 0.14, pitch: 0.07, dist: 76, sx: 0, sy: -0.12, ph: { span: 72 } },
    together2: { tg: [50, 3, 42], yaw: PI / 2 - 0.02, pitch: 0.05, dist: 72, sx: 0, sy: -0.12, ph: { span: 70 } },
    ears: { tg: [36, 3, 41], yaw: PI / 2 - 0.24, pitch: 0.11, dist: 108, sx: 0, sy: -0.1, ph: { span: 100, tg: [40, 3, 41] } },
    back: { tg: [-4.9, 0, -9.2], yaw: PI + 0.55, pitch: 0.12, dist: 38, sx: -0.36, sy: 0 },
    back2: { tg: [-4.9, 0.4, -9.2], yaw: PI + 0.28, pitch: 0.1, dist: 27, sx: -0.34, sy: 0 },
    room: { tg: [30, 16, -4], yaw: 0.95, pitch: 0.36, dist: 196, sx: 0.3, sy: -0.1 },
    room2: { tg: [30, 16, -4], yaw: 0.78, pitch: 0.32, dist: 184, sx: 0.32, sy: -0.1 },
    profile: { tg: SCREEN, yaw: PI - 0.12, pitch: 0.05, dist: 5.6, sx: -0.34, sy: 0, ph: { sx: -0.36, sy: -0.06 } },
    profile2: { tg: SCREEN, yaw: PI - 0.03, pitch: 0.03, dist: 5.1, sx: -0.34, sy: 0, ph: { sx: -0.36, sy: -0.06 } },
  };
  const KEYS = [[0, "intro0"], [9.0, "intro1"], [10.6, "bass"], [11.7, "bass"], [13.1, "pods"], [14.7, "pods"],
    [16.7, "horn"], [19.2, "horn"], [21.8, "legs"], [28.6, "legs2"], [31.0, "level"], [37.8, "level2"], [39.6, "together"], [42.2, "together2"],
    [44.0, "ears"], [45.7, "ears"], [47.6, "back"], [49.9, "back2"],
    [51.3, "profile"], [53.2, "profile"], [55.6, "profile2"], [58.4, "room"], [END, "room2"]];
  // phones: the camera steps back until the picture fills the width above the words. `ph` gives a scene its own
  // framing there: `span` is how much width (in model units, at the subject) must fit, whatever the phone's shape.
  const PHONE = {}, FIT = { pods: 1, horn: 1, back: 1, back2: 1 };
  const phoneShot = (n, ar) => {
    const key = n + ar.toFixed(3); if (PHONE[key]) return PHONE[key];
    const s = SHOT[n], p = s.ph || {}, far = s.dist * Math.min(2.1, Math.max(1, 0.92 / ar));
    const o = { ...s, dist: p.span ? Math.max(far, p.span / (2 * Math.tan(0.3) * ar)) : far, sx: 0, sy: 0.26, ...p };
    if (n in FIT) { // close-ups: step back until the speaker fits between the menu and the title, and set its foot just above the title
      for (let k = 0; k < 40; k++) {
        const { sin, cos } = Math, e = [cos(o.pitch) * cos(o.yaw), sin(o.pitch), cos(o.pitch) * sin(o.yaw)], rt = [e[2], 0, -e[0]], rl = Math.hypot(rt[0], rt[2]), f_ = 1 / Math.tan(0.3); let lo = 9, hi = -9;
        const see = (x, y, z) => { const d = [x - o.tg[0], y - o.tg[1], z - o.tg[2]], w = o.dist - (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]), X = f_ / ar * (d[0] * rt[0] + d[2] * rt[2]) / rl / w; if (w < 1 || Math.abs(X) > 1.02) return;
          const Y = f_ * (d[1] * cos(o.pitch) - (d[0] * cos(o.yaw) + d[2] * sin(o.yaw)) * sin(o.pitch)) / w; lo = Math.min(lo, Y); hi = Math.max(hi, Y); };
        for (let q = 0; q <= 24; q++) { const z = -12 + q; for (const x of [-4.8, 5.5]) { see(x, -6, z); see(x, 6, z); if (Math.abs(z) > 6) see(x, 9.2 + Math.sqrt(Math.max(0, 8.2 - (Math.abs(z) - 9.17) ** 2)), z); else see(x, 12, z); } if (q < 11) for (const z2 of [-12, 12]) see(-4.8 + q, -6, z2); }
        o.sy = -0.47 - lo; if (hi + o.sy < 0.70) break; o.dist *= 1.05;
      }
    }
    return (PHONE[key] = o);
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
  const DETAIL = [[1, "bass"], [2, "pods"], [3, "horn"]];
  // how much of the picture is the realistic one: all of it, then a soft fade into the sketch as the speaker takes its place
  const REAL = (t) => 1 - sm(ramp(t, 29.0, 30.8));
  const chapterWin = (i, t) => win(t, PARTS[i].t[0], PARTS[i].t[1]);
  // "Every driver, isolated": the drivers lift off their legs and settle back on them. LEGS: how strongly the legs stand out
  // (they turn blue, everything else goes pale)
  const LEGS = (t) => sm(ramp(t, 21.2, 23.0)) * (1 - sm(ramp(t, 28.8, 30.0)));
  const EXPLODE = (t) => sm(ramp(t, 21.4, 23.6)) * (1 - sm(ramp(t, 27.2, 29.0)));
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
    const lv = Math.max(win(t, 30.6, 38.5, 0.7), 0.5 * win(t, 57.8, END + 2, 0.5)), talk = win(t, 39.2, 46.0, 0.6);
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
  function roomFrame(t, clock) {
    // the sound's paths from the horn to the microphone: straight there, and off the walls, floor and ceiling;
    // once the speaker has measured the room, the echoes fade back and the straight path stays
    const out = [], soft = [], k = sm(ramp(t, 60.8, 62.4)), refl = win(t, 58.0, END + 2, 0.5);
    if (refl > 0.01) {
      out.push(...HORN, ...MIC);
      for (const path of reflections()) for (let j = 0; j < 2; j++) {
        const a = path[j], b = path[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), off = (clock * 9) % 3;
        for (let d = off - 3; d < L; d += 3) { const s0 = Math.max(0, d), s1 = Math.min(L, d + 1.6); if (s1 <= s0) continue;
          soft.push(...a.map((x, i) => x + (b[i] - x) * s0 / L), ...a.map((x, i) => x + (b[i] - x) * s1 / L)); }
      }
    }
    return { out, soft, refl, k };
  }

  // ---------- the room, furnished: cushions, a low table with tea, a paper lantern, a plant, a sleeping cat ----------
  // Small shapes built here (turned profiles, soft boxes, balls, leaves) and drawn with the same marker as the speaker.
  function furniture() {
    const F = FLOOR + 0.05, out = [];
    const add = (P, I, col, extra) => out.push({ mesh: L.mesh(P, I), col, ...extra });
    const grid = (nu, nv, f) => { const P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); } return [P, I]; };
    const join = (...ms) => { const P = [], I = []; for (const [p, i] of ms) { const o = P.length / 3; for (const v of p) P.push(v); for (const v of i) I.push(v + o); } return [P, I]; };
    const lathe = (x, y, z, prof, n = 28) => grid(n, prof.length - 1, (u, v) => { const q = prof[Math.round(v * (prof.length - 1))], a = u * 2 * PI; return [x + q[0] * Math.cos(a), y + q[1], z + q[0] * Math.sin(a)]; });
    const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    const blob = (x, y, z, rx, ry, rz, e1 = 1, e2 = 1, n = 22) => grid(n, 12, (u, v) => { const a = u * 2 * PI, b = (v - 0.5) * PI; return [x + rx * pw(Math.cos(b), e1) * pw(Math.cos(a), e2), y + ry * pw(Math.sin(b), e1), z + rz * pw(Math.cos(b), e1) * pw(Math.sin(a), e2)]; });
    const slab = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1], [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5, 1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4]];
    const PINE = [0.8, 0.6, 0.38], RUST = [0.82, 0.42, 0.3], INDIGO = [0.3, 0.36, 0.66], GLOW = [1, 0.8, 0.45], LEAF = [0.36, 0.56, 0.38], CLAY = [0.72, 0.5, 0.4], CREAM = [0.93, 0.87, 0.76], CAT = [0.86, 0.62, 0.36];
    // floor and walls: a quiet wash of colour behind the line drawing
    const wall = { flat: true };
    add([RX0, F - 0.12, -RZ, RX1, F - 0.12, -RZ, RX1, F - 0.12, RZ, RX0, F - 0.12, RZ], [0, 2, 1, 0, 3, 2], [0.8, 0.82, 0.6], wall);
    add([RX0 - 0.1, FLOOR, -RZ, RX0 - 0.1, CEIL, -RZ, RX0 - 0.1, CEIL, RZ, RX0 - 0.1, FLOOR, RZ], [0, 1, 2, 0, 2, 3], [0.97, 0.88, 0.74], wall);
    add([RX0, FLOOR, -RZ - 0.1, RX0, CEIL, -RZ - 0.1, RX1, CEIL, -RZ - 0.1, RX1, FLOOR, -RZ - 0.1], [0, 2, 1, 0, 3, 2], [1, 0.93, 0.8], wall);
    // cushions: one for the listener, one the cat has taken
    add(...blob(52, F + 1.0, -14, 6.4, 1.0, 6.4, 0.7, 0.32), RUST); add(...blob(49, F + 1.0, 15, 6.4, 1.0, 6.4, 0.7, 0.32), INDIGO);
    // the low round table with a teapot and two cups
    const TX = 20, TZ = -17, TY = F + 6.6;
    add(...join(lathe(TX, TY, TZ, [[0, 0], [8.2, 0], [8.5, 0.35], [8.2, 0.75], [0, 0.75]], 36), ...[[5, 5], [5, -5], [-5, 5], [-5, -5]].map(([a, b]) => slab(TX + a - 0.45, TX + a + 0.45, F, TY, TZ + b - 0.45, TZ + b + 0.45))), PINE);
    const cup = (x, z) => lathe(x, TY + 0.75, z, [[0.55, 0], [0.8, 0.25], [0.95, 1.3], [0.8, 1.3], [0.7, 0.4], [0, 0.35]], 16);
    add(...join(lathe(TX - 2, TY + 0.75, TZ + 1.5, [[1, 0], [1.9, 0.8], [1.9, 1.7], [1.1, 2.4], [0.45, 2.5], [0.4, 2.95], [0, 3]], 22), grid(6, 5, (u, v) => { const a = u * 2 * PI, r = 0.36 - 0.12 * v; return [TX - 2 + 1.7 + 1.5 * v, TY + 1.9 + 1.2 * v + r * Math.sin(a), TZ + 1.5 + r * Math.cos(a)]; })), INDIGO);
    add(...join(cup(TX + 3.6, TZ - 2.4), cup(TX + 3.2, TZ + 4)), CREAM);
    // paper floor lantern in the corner, and a round one hanging from the ceiling
    add(...join(slab(-3.2, 2.2, F + 1.2, F + 15, -26.7, -21.3)), GLOW, { glow: true }); const post = (x, z) => slab(x - 0.3, x + 0.3, F, F + 15.6, z - 0.3, z + 0.3);
    add(...join(post(-3.3, -26.8), post(2.3, -26.8), post(-3.3, -21.2), post(2.3, -21.2), slab(-3.6, 2.6, F + 15, F + 15.5, -27.1, -20.9), slab(-3.6, 2.6, F + 0.9, F + 1.3, -27.1, -20.9)), PINE);
    const LX = 36, LZ = -6, LY = CEIL - 15; add(...grid(26, 26, (u, v) => { const a = u * 2 * PI, b = (v - 0.5) * PI * 0.94, r = 5.6 * Math.cos(b) + 0.16 * (Math.round(v * 26) % 2); return [LX + r * Math.cos(a), LY + 4.6 * Math.sin(b), LZ + r * Math.sin(a)]; }), GLOW, { glow: true });
    add(...slab(LX - 0.12, LX + 0.12, LY + 4.5, CEIL, LZ - 0.12, LZ + 0.12), PINE);
    // a plant by the back wall
    const PX = 2, PZ = 23.5; add(...lathe(PX, F, PZ, [[2.2, 0], [3.3, 4.6], [3.6, 4.6], [3.6, 5.4], [3.1, 5.4], [3, 4.8], [0, 4.7]], 24), CLAY);
    const leaves = []; for (let q = 0; q < 15; q++) { const a = q * 2.4, h = 5 + (q % 5) * 2.1, len = 6.2 + (q % 4) * 1.3, lean = 0.55 + (q % 3) * 0.2; // each leaf arches out from the stem
      leaves.push(grid(2, 7, (u, v) => { const r = len * v * lean, y = F + 4.6 + (h - 1.5) * Math.min(1, v * 1.5) + len * (v - 0.95 * v * v) * 0.8, w = 1.15 * Math.sin(PI * Math.min(1, v * 0.96 + 0.04)) * (u - 0.5) * 2, x = Math.cos(a), z = Math.sin(a); return [PX + x * r - z * w, y - Math.abs(u - 0.5) * 0.5, PZ + z * r + x * w]; })); }
    add(...join(...leaves), LEAF);
    // records leaning by the speaker
    add(...join(...[0, 1, 2, 3, 4].map((q) => slab(-1 + q * 0.0, 6.2, F, F + 7.2, 18 - 34 + q * 0.42 - 2, 18 - 34 + q * 0.42 - 1.75))), RUST);
    // the cat, curled up
    const CX = 49, CY = F + 2.0, CZ = 15; const ear = (dx, dz) => [[CX - 3.4 + dx, CY + 2.6, CZ + dz - 0.55, CX - 3.4 + dx, CY + 2.6, CZ + dz + 0.55, CX - 2.7 + dx, CY + 2.6, CZ + dz, CX - 3.2 + dx, CY + 4, CZ + dz], [0, 1, 3, 1, 2, 3, 2, 0, 3]];
    add(...join(blob(CX + 0.4, CY + 1.2, CZ, 3.7, 2.0, 3.1), blob(CX - 3.0, CY + 1.4, CZ + 0.9, 1.55, 1.45, 1.55), ear(0.1, 0.1), ear(0.1, 1.75),
      grid(8, 16, (u, v) => { const a = u * 2 * PI, b = 0.5 + v * 3.4, r = 0.55 * (1 - 0.45 * v), R = 3.6; return [CX + 0.4 + (R + r * Math.cos(a)) * Math.cos(b), CY + 0.55 + r * Math.sin(a), CZ + (R * 0.88 + r * Math.cos(a)) * Math.sin(b)]; })), CAT);
    return out;
  }

  // ---------- set up ----------
  let L = null, R = null, ready = false, realUp = false;
  const progress = (k) => window.dispatchEvent(new CustomEvent("mt-load", { detail: k })); // the page's loading screen listens
  async function startReal() {
    try { R = await GS1Real.create(realCv, "/assets/model/gs1-real.bin?v=6", (k) => progress(k * 0.8)); } catch (e) { R = null; console.warn("realistic view off:", e && e.message); }
    realUp = !!R; if (R) { resize(true); qr = Math.max(0.5, Math.min(1, Math.sqrt(9 / drawReal(REAL(cur) > 0.5 ? cur : 2, 0, "gauge")))); need = true; draw(cur); } else realCv.style.display = "none";
    // the sketch half is made ready behind the loading screen too: otherwise it would hold up the first scrolling
    try { await start(); if (ready && realUp) { for (const t of [33, 41, 60]) L.render(sceneAt(t)); drawnT = -1; } } catch (e) { console.warn("sketch:", e && e.message); }
    need = true; progress(1); kick();
  }
  const M = () => GS1Lines.M;
  const KIT = {};
  let W = 0, H = 0, DPR = 1, box = null;
  async function start() {
    try {
      L = await GS1Lines.create(canvas, "/assets/model/gs1.bin?v=12");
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
    KIT.roomA = L.dynLines(1200); KIT.roomB = L.dynLines(6000); KIT.furn = furniture();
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
  const BACK = new Set(["plate", "knob", "connectors", "plugs", "wire"]), SMALL = new Set([...BACK, "hornDriver", "lab12", "midL", "midR"]);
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
    // is the camera behind the speaker? only then can the plate with the knobs be seen
    const behind = (cam.eye[0] - main[12]) * main[0] + (cam.eye[2] - main[14]) * main[2] < 0;
    for (const id of KIT.ids) {
      if (!behind && (id === "plate" || id === "knob")) continue;
      const h = hi[id] || 0;
      const a = 0.88 * (1 - 0.86 * dim * (1 - h));
      const o = OFF[id], off = o ? [o[0] * ex, o[1] * ex, o[2] * ex] : null;
      const ink = LINE || INK;
      items.push({ mesh: KIT.mesh(id), m: id === "knob" ? mm.mul(main, knobMatrix(knobAt(t, clockNow()).ang)) : main, off, col: [ink[0], ink[1], ink[2], a], solid: true, top: h > 0.5 && dim > 0.3, sketch: true, w: MK ? 0.7 : 0.8, seed: 0.5,
        wash: MK ? 1 : 0.5, mcol: MK ? MCOL[id] || METAL : null, silW: MK ? 2.6 : 0, shadow: MK && !SMALL.has(id) });
    }
    // second speaker and the listeners
    const two = win(t, 29.3, 38.5, 0.7) * sc;
    if (two > 0.003) {
      const m2 = mm.place(S2.x, 0, S2.z, S2.a);
      for (const id of KIT.ids) if (!BACK.has(id)) items.push({ mesh: KIT.mesh(id), m: m2, col: [(LINE || INK)[0], (LINE || INK)[1], (LINE || INK)[2], 0.88 * two], solid: two > 0.01, sketch: true, w: MK ? 0.7 : 0.8, seed: 2.5,
        wash: MK ? two : 0.5, mcol: MK ? MCOL[id] || METAL : null, silW: MK ? 2.6 : 0, shadow: MK && !SMALL.has(id) });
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
    const rw = win(t, 57.8, END + 2, 0.35); // only once the camera has come round to the open side: before that a wall would hide the speaker
    if (rw > 0.003) {
      const rf = roomFrame(t, clockNow()); KIT.roomA.set(rf.out); KIT.roomB.set(rf.soft);
      lines.push({ set: KIT.room, col: [INK[0], INK[1], INK[2], 0.55 * rw] }, { set: KIT.roomFaint, col: [INK[0], INK[1], INK[2], 0.22 * rw] },
        { set: KIT.roomA, col: [INK[0], INK[1], INK[2], 0.9 * rw * rf.refl] }, { set: KIT.roomB, col: [INK[0], INK[1], INK[2], 0.62 * rw * rf.refl * (1 - 0.7 * rf.k)] });
for (const it of KIT.furn) items.push({ mesh: it.mesh, m: null, col: [INK[0], INK[1], INK[2], 0.8 * rw], solid: true, sketch: !it.flat, w: 0.7, seed: 1.3, wash: rw, base: it.glow ? 0.85 : it.flat ? -0.42 : 0.6, mcol: it.col, silW: 2.2, shadow: false });
      // someone at home in it, listening
      items.push({ mesh: KIT.cross, sketch: true, xray: 0.12, wash: 0, w: 0.9, seed: 1.7, m: mm.place(53, FLOOR + 1.6, -14, PI), col: [INK[0], INK[1], INK[2], 0.85 * rw], solid: true });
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
    return { ...cam, bg: BG, items, lines, crease: 0.82, dpr: Math.min(2, window.devicePixelRatio || 1), wash: [0.36, 0.43, 0.74], silCol: [0.05, 0.05, 0.09], shadow: MK ? { L: camLight(cam), y: FLOOR, a: 1 } : null };
  }

  // where the chapter's subject sits on screen, for placing the words: centre x, y, left, right, top, bottom (0–1)
  const subject = (i) => {
    const p = PARTS[i];
    if (p.kind === "intro" || i === 4) return null; // the whole speaker
    for (const [j, g] of DETAIL) if (j === i) return GROUP[g];
    return ["plate", "knob"];
  };
  const BOUND = { housing: [[-4.79, -6, -12.03], [5.93, 6, 12.03]], lab12: [[4, -5.09, -5.09], [5.93, 5.09, 5.09]], podR: [[-3.05, 6.33, -12.03], [5.9, 12.06, -6.3]], midR: [[4.49, 6.54, -11.82], [5.76, 11.85, -6.51]],
    podL: [[-3.05, 6.33, 6.3], [5.9, 12.06, 12.03]], midL: [[4.49, 6.54, 6.51], [5.76, 11.85, 11.82]], horn: [[-0.64, 7.84, -6.22], [6.61, 12.06, 6.21]], hornDriver: [[-1.47, 8.86, -1.09], [-0.1, 11.03, 1.09]],
    hornCover: [[-2.21, 8.71, -1.24], [-0.46, 11.19, 1.24]], plate: [[-5.1, -4.81, -10.97], [-3.73, 4.82, -7.35]], knob: [[-5.11, 1.22, -8.31], [-4.79, 1.87, -7.71]] };
  function view(c) { // the camera as one matrix, the same for both pictures
    const m = M(), P = m.persp(c.fov, W / H, 1, 1200); P[8] -= c.shift[0]; P[9] -= c.shift[1]; return m.mul(P, m.look(c.eye, c.target));
  }
  // the realistic picture: the same camera, seen from the speaker's own place in the room
  function drawReal(t, blur, how = "render") {
    const cam = shotAt(t, W / H), sc = SCENE(t), ex = EXPLODE(t), a = lerp(0, S1.a, sc), x = lerp(0, S1.x, sc), z = lerp(0, S1.z, sc), off = {};
    for (const id in OFF) off[id] = OFF[id].map((v) => v * ex);
    const c = Math.cos(a), s_ = Math.sin(a), ex_ = cam.eye[0] - x, ez = cam.eye[2] - z; // turn the eye back into the speaker's frame
    return R[how]({ vp: M().mul(view(cam), M().place(x, 0, z, a)), eye: [c * ex_ - s_ * ez, cam.eye[1], s_ * ex_ + c * ez], bg: BG, lift: ex, off, legs: LEGS(t),
      blur, q: qr, mid: [0.5 + cam.shift[0] / 2, 0.54 + cam.shift[1] / 2], when: t * 1.7 });
  }
  function trackAt(t, i) {
    const cam = shotAt(t, W / H), vp = view(cam), ids = subject(i) || Object.keys(BOUND);
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    for (const id of ids) {
      const [mn, mx] = BOUND[id];
      for (let c = 0; c < 8; c++) {
        const q = M().apply(vp, [c & 1 ? mx[0] : mn[0], c & 2 ? mx[1] : mn[1], c & 4 ? mx[2] : mn[2]]);
        const x = (q[0] + 1) / 2, y = (1 - q[1]) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(0, x0), Math.min(1, x1), Math.max(0, y0), Math.min(1, y1)];
  }


  // ---------- size ----------
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clockNow = () => (calm.matches ? 2.2 : performance.now() / 1000); // visitors who ask for less motion get still scenes
  const PHONE_ = matchMedia("(pointer: coarse)").matches, LOW = PHONE_ ? 0.6 : 0.7; // LOW: how coarse the sketch may be drawn while moving
  let beat = 0; // phones: when the last picture of a scene that moves by itself was drawn
  let need = true, cur = 0, target = 0, last = 0, drawnT = -1, q = 1,
    qs = 1, // size the sketch is drawn at while scrolling, learnt once a device falls behind; always full size at rest
    qr = 1, late = 0, movedAt = 0, seenS = 0, smear = 0; // qr: size the realistic picture is drawn at while scrolling, measured at the start and corrected as it goes; smear: motion blur, eased
  let sized = null;
  function resize(force) {
    const r = stage.getBoundingClientRect();
    const w1 = Math.round(r.width), h1 = Math.round(r.height), d1 = Math.min(2, window.devicePixelRatio || 1);
    if (force !== true && w1 === W && h1 === H && d1 === DPR && ready === sized) return;
    W = w1; H = h1; DPR = d1; sized = ready;
    box = { dx: 0, dy: 0, dw: W, dh: H };
    for (const c of [canvas, realCv]) { c.style.width = `${W}px`; c.style.height = `${H}px`; c.style.transform = "none"; }
    sizeGL();
    root.classList.toggle("is-portrait", W / H < 1.2);
    geo = null;
    for (const g of geom) { g.ew = -1; g.mid = null; }
    need = true;
  }
  // q: how sharp the pictures are drawn. Full sharpness at rest; if a device cannot keep up while scrolling, it draws a
  // little coarser until the scroll stops, so the film never falls behind the finger
  function sizeGL() { const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(W * d * q), h = Math.round(H * d * q); if (L) L.size(w, h); if (R) R.size(Math.round(W * DPR), Math.round(H * DPR)); }
  const bgc = `rgb(${BG.map((v) => Math.round(v * 255)).join(",")})`;
  root.style.setProperty("--mf-top", bgc); root.style.setProperty("--mf-bot", bgc);

  // ---------- words ----------
  let scrollS = 0, moving = false;
  /* The film follows the scroll softly. The page itself scrolls as the browser does it; the film's place (scrollS) runs after
     the real place (goal) like a damped spring without any bounce: it gathers speed gently, then closes in exponentially.
     PULL is how hard it pulls, per second: the film trails by about 2 / PULL seconds. A finger wants less delay than a wheel. */
  let goal = 0, pace = 0, easedAt = 0, jump = true;
  const PULL = PHONE_ ? 30 : 20;
  function follow(now) { // true while the film is still on its way
    const d = scrollS - goal;
    if (jump || calm.matches || Math.abs(d) > 4) { jump = false; scrollS = goal; pace = 0; easedAt = 0; return d !== 0; } // first picture, new window size, far jumps, less motion: straight there
    if (d === 0 && pace === 0) { easedAt = 0; return false; }
    const dt = easedAt ? Math.min(0.05, (now - easedAt) / 1000) : 1 / 60, e = Math.exp(-PULL * dt), t = (pace + PULL * d) * dt; easedAt = now;
    pace = (pace - PULL * t) * e; scrollS = goal + (d + t) * e;
    if (Math.abs(scrollS - goal) < 0.0004 && Math.abs(pace) < 0.01) { scrollS = goal; pace = 0; easedAt = 0; }
    return true;
  }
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
      if (p.kind === "intro") { vin = 1; vout = 1 - ramp(s, 0.54, 0.86); }
      else { vin = ramp(s, p.a - 0.38, p.a + 0.04); vout = i === LAST ? 1 - ramp(s, TOTAL + 0.04, TOTAL + 0.2) : 1 - ramp(s, p.b - 0.3, p.b + 0.06); }
      const v = sm(Math.min(vin, vout));
      const leaving = vout < 1;
      const vs = v.toFixed(3);
      if (vs !== g.v) { g.v = vs; el.style.setProperty("--v", vs); if (p.kind === "intro") stage.style.setProperty("--mark", vs); }
      if (leaving !== g.leaving) { g.leaving = leaving; el.classList.toggle("is-leaving", leaving); }
      const vis = v > 0.001 ? "visible" : "hidden";
      if (vis !== g.vis) { g.vis = vis; el.style.visibility = vis; el.classList.toggle("is-shown", v > 0.001); }
      if (v <= 0.001) { pos[i] = null; return; }
      if (p.kind === "scene" || portrait) {
        if (g.tf !== "") { g.tf = ""; el.style.transform = ""; }
        if (el.dataset.w) { el.dataset.w = ""; el.style.width = ""; g.ew = -1; }
        return;
      }
      if (!g.mid) layoutPart(i);
      const m = Math.max(24, W * 0.037); // the page's left edge, --gut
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
      pos[i] = [x, y];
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
  let raf = 0, slow = 0, rest = 0;
  function draw(t, blur = 0) {
    const k = realUp ? REAL(t) : 0;
    if (R) { const o = k.toFixed(3); if (realCv._o !== o) { realCv._o = o; realCv.style.opacity = o; realCv.style.visibility = k > 0.002 ? "visible" : "hidden"; } }
    const v = k < 0.998 && ready ? "visible" : "hidden"; if (canvas._v !== v) { canvas._v = v; canvas.style.visibility = v; } // nothing drawn yet: nothing shown
    if (k > 0.002) drawReal(t, blur);
    if (k < 0.998 && ready) L.render(sceneAt(t));
    drawnT = t; need = false;
  }
  function sharpen() { rest = 0; smear = 0; if (q !== 1) { q = 1; slow = 0; sizeGL(); need = true; } kick(); }
  function tick(now) {
    raf = 0;
    const dt = last ? now - last : 16, going = follow(now); target = Math.min(END, timeAt(scrollS)); const moved = cur !== target;
    last = now; cur = target;
    const s = scrollS, inView = s > -1.05 && s < TOTAL + TAIL + 1, up = ready || realUp;
    // the sound, the screen and the lantern-lit room move on their own clock
    const live = ready && inView && !document.hidden && !calm.matches && (cur > 49.6 || (cur > 30.2 && cur < 46.6));
    if (moved && q !== qs && REAL(cur) < 0.5) { q = qs; sizeGL(); need = true; }
    if (moved && dt < 200) { slow = dt > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 5 && q > LOW && REAL(cur) < 0.5) { qs = q = Math.max(LOW, q * 0.84); slow = 0; sizeGL(); need = true; } }
    if (moved) {
      const gap = now - movedAt, run = gap < 120; movedAt = now; // run: in the middle of a scroll, not its first picture
      if (run && REAL(cur) > 0.5) { late = gap > 21 ? late + 1 : Math.max(0, late - 0.4); if (late > 3 && qr > 0.5) { qr = Math.max(0.5, qr * 0.85); late = 0; } }
      const v = run ? Math.abs(s - seenS) * H / Math.max(4, gap) : 0; smear += (0.4 * sm(ramp(v, 1.5, 6)) - smear) * Math.min(1, (run ? gap : 16) / 130); seenS = s;
    }
    if (moved) { clearTimeout(rest); rest = setTimeout(sharpen, 240); }
    // scenes that move by themselves: 30 pictures a second are enough on a phone while nobody scrolls, and it stays cool
    const due = live && (!PHONE_ || moved || now - beat > 30); if (due) beat = now;
    if (up && inView && (need || due || Math.abs(cur - drawnT) > 1e-4)) draw(cur, moved && !calm.matches && smear > 0.02 ? smear : 0);
    updateCopy();
    // at rest the realistic picture keeps getting smoother for a few more frames
    const more = !moved && !rest && inView && !document.hidden && R && realUp && REAL(cur) > 0.002 && drawnT === cur && R.refine();
    if (live || more || going) raf = requestAnimationFrame(tick); if (!live && !going) last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function onScroll() {
    goal = scrollPos();
    kick();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { const w = W, h = H; resize(); if (w !== W || h !== H) jump = true; onScroll(); });
  if (window.ResizeObserver) new ResizeObserver(() => { geo = null; onScroll(); }).observe(document.body);
  resize();
  onScroll();
  jump = false; scrollS = goal; cur = target = Math.min(END, timeAt(scrollS));
  const go = () => (window.GS1Lines && window.GS1Real ? startReal() : setTimeout(go, 30));
  go();
})();
