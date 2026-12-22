/* One push, one step: the landing page and the product film stop at every text, so none is skipped.
   - a swipe, a turn of the wheel, a trackpad push or a key press glides to the next stop, however light or
     hard it is; the rest of the same push is ignored
   - after the last stop the page scrolls freely (gallery, waiting list, footer); a fast swipe back up from there is
     caught at the last text instead of flying through the steps
   - visitors who ask for less motion scroll freely everywhere
   A page takes part through its markup: `.cp-snap` markers (landing) or `#metorom-film` with `_stops()` (product). */
(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const docY = (el) => el.getBoundingClientRect().top + window.scrollY;
  function source() {
    const film = document.getElementById("metorom-film");
    if (film) return film._stops ? { stops: () => film._stops().map((y) => y + docY(film)), free: () => docY(film) + film.offsetHeight } : null;
    const marks = [...document.querySelectorAll(".cp-snap")];
    return marks.length ? { stops: () => marks.map(docY), free: () => docY(marks[marks.length - 1]) } : null;
  }

  let src = null, pts = [0], raf = 0;
  function measure() {
    const S = src.stops().map(Math.round).sort((a, b) => a - b), F = Math.round(src.free());
    pts = F > S[S.length - 1] + 4 ? [...S, F] : S;
  }

  // ---------- glide to the next stop ----------
  let dirNow = 0, part = 0, goal = 0, speed = 0, doneAt = -1e9, lastAt = -1e9, avg = 0;
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; doneAt = performance.now(); } };
  // The glide gathers pace gently and settles gently (no jolt at either end). A push during a glide carries its
  // speed over instead of starting again from a standstill.
  function go(to, dir) {
    const from = window.scrollY, dist = to - from, dur = Math.min(3400, Math.max(1500, 1450 + Math.abs(dist) * 0.6));
    const v = raf ? speed * dur : 0, c3 = 10 * dist - 6 * v, c4 = 8 * v - 15 * dist, c5 = 6 * dist - 3 * v;
    stop();
    dirNow = dir; part = 0; goal = to;
    let t0 = 0;
    const step = (now) => {
      t0 ||= now;
      const k = Math.min(1, (now - t0) / dur);
      window.scrollTo({ top: k < 1 ? from + k * (v + k * k * (c3 + k * (c4 + k * c5))) : to, behavior: "instant" });
      speed = (v + k * k * (3 * c3 + k * (4 * c4 + k * 5 * c5))) / dur;
      part = k;
      if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; speed = 0; doneAt = now; }
    };
    raf = requestAnimationFrame(step);
  }
  const next = (dir, y) => (dir > 0 ? pts.find((p) => p > y + 8) : [...pts].reverse().find((p) => p < y - 8));
  const off = () => !src || calm.matches || document.body.style.overflow === "hidden";
  const FIELD = "input,textarea,select,[contenteditable],[data-site-editor],[role=dialog],.sc-mobile-menu";

  window.addEventListener("wheel", (e) => {
    if (off() || e.ctrlKey || e.defaultPrevented || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest?.(FIELD)) return;
    const d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1), dir = Math.sign(e.deltaY);
    const now = performance.now(), gap = now - lastAt, y = window.scrollY, end = pts[pts.length - 1];
    // a new push comes after a pause or is clearly stronger than what is left of the last one
    const fresh = gap > 140 || d > avg * 1.6 + 8;
    avg = gap > 140 ? d : avg * 0.8 + d * 0.2; lastAt = now;
    const tail = !fresh && (now - doneAt < 450 || d < 40);
    if (!raf && dir > 0 && y >= end - 2) { if (tail && now - doneAt < 900) e.preventDefault(); return; } // free from here on
    if (!raf && dir < 0 && y > end + 2) { if (y - d > end) return; e.preventDefault(); go(end, -1); return; }
    e.preventDefault();
    if (raf ? !fresh || (dir === dirNow && part < 0.6) : tail) return;
    const to = next(dir, raf && dir === dirNow ? goal : y);
    if (to !== undefined) go(to, dir);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (off() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.(FIELD)) return;
    const space = e.key === " " || e.key === "Spacebar";
    if (space && e.target.closest?.("button,a,summary")) return;
    const dir = e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey) ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || (space && e.shiftKey) ? -1 : 0;
    if (!dir) { if (e.key === "Home" || e.key === "End") stop(); return; }
    const y = window.scrollY, end = pts[pts.length - 1];
    if (!raf && (dir > 0 ? y >= end - 2 : y > end + 2)) return;
    e.preventDefault();
    if (raf && dir === dirNow && part < 0.6) return;
    const to = next(dir, raf && dir === dirNow ? goal : y);
    if (to !== undefined) go(to, dir);
  });
  window.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") stop(); }, { passive: true });

  // ---------- fingers ----------
  let t = null; // the current swipe: where it began and whether it is ours ("step") or the browser's ("free")
  window.addEventListener("touchstart", (e) => {
    t = e.touches.length === 1 && !off() && !e.target.closest?.(FIELD) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, mode: "", fired: false } : null;
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (!t || t.mode === "free") return;
    if (e.touches.length > 1) { t.mode = "free"; return; }
    const dx = e.touches[0].clientX - t.x, dy = t.y - e.touches[0].clientY, dir = Math.sign(dy), y = window.scrollY, end = pts[pts.length - 1];
    if (!t.mode) {
      if (!dy && !dx) return;
      const mine = e.cancelable && Math.abs(dy) >= Math.abs(dx) && (raf || (dir > 0 ? y < end - 2 : y <= end + 2 && next(-1, y) !== undefined));
      t.mode = mine ? "step" : "free";
      if (!mine) return;
    }
    if (e.cancelable) e.preventDefault();
    if (t.fired || Math.abs(dy) < 24 || (raf && dir === dirNow && part < 0.6)) return;
    const to = next(dir, raf && dir === dirNow ? goal : y);
    if (to !== undefined) { t.fired = true; go(to, dir); }
  }, { passive: false });
  // a swipe the browser handled (from the free part of the page) may still carry into the steps: bring it to a text
  let was = window.scrollY, free = -1e9;
  const settle = () => {
    const y = window.scrollY, end = pts[pts.length - 1], dir = y < was ? -1 : 1, from = was;
    was = y;
    if (raf || t || off() || y >= end - 2 || performance.now() - free > 4000 || pts.some((p) => Math.abs(p - y) < 3)) return;
    const to = from >= end - 2 ? next(-1, end) : next(dir, y);
    if (to !== undefined) go(to, dir);
  };
  const lift = () => { if (t && t.mode === "free") { free = performance.now(); setTimeout(settle, 50); } t = null; };
  window.addEventListener("touchend", lift, { passive: true });
  window.addEventListener("touchcancel", lift, { passive: true });
  window.addEventListener("scroll", settle, { passive: true });

  // ---------- start once the page has drawn its stops ----------
  const t0 = performance.now();
  (function wait() {
    src = source();
    if (!src) { if (performance.now() - t0 < 20000) setTimeout(wait, 100); return; }
    measure();
    new ResizeObserver(measure).observe(document.body);
    window.addEventListener("resize", measure);
    calm.addEventListener("change", measure);
  })();
})();
