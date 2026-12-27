/* Products page: the Sandwich Speaker makes one slow turn when it comes into view, and again when pointed at. */
(() => {
  "use strict";
  const cv = document.getElementById("spin"), c = cv.getContext("2d"), N = 36, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const im = Array.from({ length: N }, () => null); let raf = 0;
  const load = (i) => new Promise((ok) => { const m = new Image(); m.onload = () => { im[i] = m; ok(); }; m.onerror = ok; m.src = `/assets/lineup/spin/${String(i + 1).padStart(2, "0")}.webp`; });
  const show = (i) => im[i] && c.drawImage(im[i], 0, 0, cv.width, cv.height);
  function play() { if (raf || still) return; const t0 = performance.now(), D = 3600;
    const step = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 2.2); show(Math.round(e * (N - 1))); raf = k < 1 ? requestAnimationFrame(step) : 0; }; raf = requestAnimationFrame(step); }
  load(N - 1).then(() => { show(N - 1); if (still) return;
    new IntersectionObserver(async (es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); await Promise.all(im.map((m, i) => m || load(i))); play(); cv.parentElement.addEventListener("pointerenter", play); }).observe(cv); });
})();
