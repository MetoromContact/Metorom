/* Dart: the contact form's Send button folds itself into a paper plane and throws it.
   Adapted from "Dart — Paper Plane Send Button" by Code and Chill (free piece, 21st.dev):
   the fold, flight and timings are theirs; here it runs without React on the existing
   button, in the site's blue, and only says "Sent" once Web3Forms has accepted the message.

   The wide button first draws in to a sheet of the reference's proportions (334 x 134),
   then the original timeline runs. All geometry is in sheet widths, origin at its centre. */
(() => {
  if (typeof window === "undefined") return;
  const D = Math.PI / 180;
  const A = 134 / 334, RAD = 20 / 334, h = A / 2;
  const CXo = 2 * h * Math.tan(13.5 * D), A1 = 90 * D;
  const TH_MID = 52.95 * D, TH_END = 83.1 * D, TY_END = 28.1 * D, TX_END = -40.0 * D, TZ_END = 104.2 * D;
  const TURN_DX = -0.1658, TURN_DY = 0.0783, NOSE0 = 28.46 * D;
  const T_FOLD = [0, 100], T_CREASE = [183, 533], T_TURN = [383, 650], T_DRAW = [650, 833], T_THROW = [833, 1100], T_FADE = [1017, 1100];
  const T_SENT = 1283, T_WORD = [0, 100], T_TICK = [100, 250];
  const DRAW_X = -0.3545, DRAW_Y = 0.2739 * A, V_X = 7.918, V_Y = -2.954, ACC_Y = -7.032 * 2, REL_X = -0.4341, REL_Y = 0.2836 * A;
  const WAKE_LAG = 0.095, WAKE_SEP = 0.105;
  const SHRINK = 240; // the wide button draws in to the sheet
  const HOLD = 1800, BACK = 260;

  const bezier = (x1, y1, x2, y2) => (t) => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 - t;
      const d = 3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
      if (Math.abs(d) < 1e-6) break;
      u = Math.min(1, Math.max(0, u - x / d));
    }
    return Math.min(1, Math.max(0, 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3));
  };
  const easeFold = bezier(0, 0.197, 0, 0.582), easeCrease = bezier(0, 0.108, 0.369, 1.051), easeTurn = bezier(1, 1.059, 0.988, 0.55);
  const easeDrawX = bezier(0.725, 0.681, 0.969, 0.997), easeDrawY = bezier(0.15, 0.24, 0.603, 0.838), easeOut = bezier(0.22, 1, 0.36, 1);
  const span = ([a, b], t) => Math.min(1, Math.max(0, (t - a) / (b - a)));

  const vec = (x, y, z = 0) => ({ x, y, z });
  const sub = (a, b) => vec(a.x - b.x, a.y - b.y, a.z - b.z), add = (a, b) => vec(a.x + b.x, a.y + b.y, a.z + b.z);
  const mul = (a, s) => vec(a.x * s, a.y * s, a.z * s), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const unit = (a) => mul(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));
  const rotAxis = (p, o, u, ang) => { const d = sub(p, o), c = Math.cos(ang), s = Math.sin(ang); return add(o, add(add(mul(d, c), mul(cross(u, d), s)), mul(u, dot(u, d) * (1 - c)))); };
  const rotZ = (p, a) => vec(p.x * Math.cos(a) - p.y * Math.sin(a), p.x * Math.sin(a) + p.y * Math.cos(a), p.z);
  const rotX = (p, a) => vec(p.x, p.y * Math.cos(a) - p.z * Math.sin(a), p.y * Math.sin(a) + p.z * Math.cos(a));
  const rotY = (p, a) => vec(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));
  const LIGHT = unit(vec(-0.4, -0.62, -0.68));

  function facets({ a1, th, ty, tx, tz, ins }) {
    const N = vec(0, -h + ins);
    const TL = vec(-0.5 + ins, -h + ins), TR = vec(0.5 - ins, -h + ins), BL = vec(-0.5 + ins, h - ins), BR = vec(0.5 - ins, h - ins);
    const CL = vec(CXo, h - ins), CR = vec(-CXo, h - ins);
    const uL = unit(sub(BL, N)), uR = unit(sub(BR, N)), wL = unit(sub(CL, N)), wR = unit(sub(CR, N));
    const TLf = rotAxis(TL, N, uL, -a1), TRf = rotAxis(TR, N, uR, a1);
    const L = (p) => rotAxis(p, N, wL, -th), R = (p) => rotAxis(p, N, wR, th);
    const att = (p) => rotZ(rotX(rotY(p, ty), tx), tz);
    const mk = (fn, pts) => pts.map((p) => att(fn(p)));
    return [{ flap: true, pts: mk(L, [N, TLf, BL]) }, { flap: true, pts: mk(R, [N, BR, TRf]) }, { flap: false, pts: mk(L, [N, BL, CL]) }, { flap: false, pts: mk(R, [N, CR, BR]) }];
  }
  function sample(t) {
    const a1 = easeFold(span(T_FOLD, t)) * A1, ins = RAD * (1 - Math.min(1, a1 / (32 * D)));
    const kC = easeCrease(span(T_CREASE, t)), kT = easeTurn(span(T_TURN, t));
    const th = TH_MID * kC + (TH_END - TH_MID) * kT;
    let x = TURN_DX * kT, y = TURN_DY * kT, nose = NOSE0;
    if (t >= T_DRAW[0]) { const k = span(T_DRAW, t); x = TURN_DX + DRAW_X * easeDrawX(k); y = TURN_DY + DRAW_Y * easeDrawY(k); nose = NOSE0 + (20.7 * D - NOSE0) * k; }
    if (t >= T_THROW[0]) { const s = (t - T_THROW[0]) / 1000; x = REL_X + V_X * s; y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s; nose = Math.atan2(-(V_Y + ACC_Y * s), V_X); }
    return { a1, th, ins, x, y, nose, ty: TY_END * kT, tx: TX_END * kT, tz: TZ_END * kT, flap: 1 - Math.min(1, th / (20 * D)), fade: 1 - span(T_FADE, t) };
  }
  function wakePath(t, side) {
    if (t < T_THROW[0]) return "";
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const s = (t - T_THROW[0]) / 1000 - WAKE_LAG * (i / 10);
      if (s < 0) break;
      const x = REL_X + V_X * s, y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s, a = Math.atan2(-(V_Y + ACC_Y * s), V_X);
      pts.push(`${(x - Math.sin(a) * WAKE_SEP * side - Math.cos(a) * 0.16).toFixed(4)} ${(y - Math.cos(a) * WAKE_SEP * side + Math.sin(a) * 0.16).toFixed(4)}`);
    }
    return pts.length < 3 ? "" : `M${pts.join("L")}`;
  }

  const css = `
  .dt-over{position:absolute;z-index:50;pointer-events:none;--blue:#101d8f}
  .dt-face{position:absolute;top:0;bottom:0;left:0;right:0;background:var(--blue);border-radius:6px;color:#fff;display:grid;place-items:center;font:500 14px/1 Manrope,sans-serif;white-space:nowrap;overflow:hidden;transition:left ${SHRINK}ms cubic-bezier(.4,0,.2,1),right ${SHRINK}ms cubic-bezier(.4,0,.2,1),border-radius ${SHRINK}ms}
  .dt-face span{transition:opacity ${SHRINK * 0.6}ms linear}
  .dt-air{position:absolute;overflow:visible;opacity:0}
  .dt-facet{--l:.7;fill:color-mix(in oklab,#4d5ad8 calc(var(--l) * 100%),#0a135e);stroke:color-mix(in oklab,#4d5ad8 calc(var(--l) * 100%),#0a135e);stroke-linejoin:round;paint-order:stroke fill}
  .dt-wake path{fill:none;stroke:rgba(16,29,143,.45);stroke-width:.023;stroke-linecap:round}
  .dt-verdict{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;color:var(--blue);font:600 15px/1 Manrope,sans-serif;opacity:0}
  .dt-verdict svg{width:16px;height:16px;overflow:visible}
  .dt-verdict path{fill:none;stroke:var(--blue);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100}`;

  let busy = false;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* fly({ rect, label, getBtn, result, sent, onBack })
     rect: the button's box when pressed; getBtn(): the button now (pages may redraw it);
     result(): null while waiting, then "sent" or "failed"; sent: the word shown on success */
  function fly(o) {
    if (busy || reduced()) return false;
    busy = true;
    const r = o.rect, label = o.label || "";
    if (!document.getElementById("dt-style")) { const st = document.createElement("style"); st.id = "dt-style"; st.textContent = css; document.head.appendChild(st); }
    // the sheet: the reference's proportions, as large as fits in the button
    const H = r.height, W = Math.min(r.width, H / A), Hs = W * A;
    const over = document.createElement("div");
    over.className = "dt-over";
    Object.assign(over.style, { left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, width: `${r.width}px`, height: `${H}px` });
    const inset = Math.max(0, (r.width - W) / 2), insetY = Math.max(0, (H - Hs) / 2);
    over.innerHTML = `<div class="dt-face"><span></span></div>
      <svg class="dt-air" viewBox="-1.5 -1.9 4.2 2.9" aria-hidden="true" style="left:${r.width / 2 - 1.5 * W}px;top:${H / 2 - 1.9 * W}px;width:${4.2 * W}px;height:${2.9 * W}px">
        <g class="dt-wake"><path/><path/></g><g><path class="dt-facet"/><path class="dt-facet"/><path class="dt-facet"/><path class="dt-facet"/></g></svg>
      <span class="dt-verdict" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.4 12.6 9.4 18.4 20.6 5.8" pathLength="100"/></svg><span></span></span>`;
    document.body.appendChild(over);
    const face = over.querySelector(".dt-face"), air = over.querySelector(".dt-air"), slots = [...over.querySelectorAll(".dt-facet")];
    const wakes = [...over.querySelectorAll(".dt-wake path")], verdict = over.querySelector(".dt-verdict"), tick = verdict.querySelector("path"), word = verdict.querySelector("span");
    over.querySelector(".dt-face span").textContent = label;
    over.querySelector(".dt-verdict > span").textContent = o.sent || "Sent";
    const btnNow = () => o.getBtn && o.getBtn();
    const hide = () => { const b = btnNow(); if (b) b.style.visibility = "hidden"; };
    hide();

    function paint(t) {
      const s = sample(t), F = facets(s);
      const order = F.map((f, i) => [i, (f.pts[0].z + f.pts[1].z + f.pts[2].z) / 3]).sort((a, b) => b[1] - a[1]).map((q) => q[0]);
      const c = Math.cos(s.nose - NOSE0), sn = Math.sin(s.nose - NOSE0);
      order.forEach((fi, k) => {
        const e = slots[k], f = F[fi], n = cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0]));
        const d = f.pts.map((p) => `${(p.x * c + p.y * sn + s.x).toFixed(4)} ${(-p.x * sn + p.y * c + s.y).toFixed(4)}`);
        e.setAttribute("d", `M${d[0]}L${d[1]}L${d[2]}Z`);
        e.style.setProperty("--l", (0.45 + 0.55 * Math.min(1, Math.abs(dot(unit(n), LIGHT)))).toFixed(3));
        e.style.strokeWidth = (2 * s.ins).toFixed(4);
        e.style.opacity = f.flap ? s.flap.toFixed(3) : "1";
      });
      wakes[0].setAttribute("d", wakePath(t, 1)); wakes[1].setAttribute("d", wakePath(t, -1));
      air.style.opacity = s.fade.toFixed(3);
    }

    // the result of the request: null until the page knows
    // then holds the thank-you (success) or a message with the email address in it (failure)
    let result = null;
    const readResult = () => { if (!result) result = o.result ? o.result() : "sent"; };

    const t0 = performance.now();
    let verdictAt = 0, backAt = 0;
    requestAnimationFrame(() => { face.style.left = face.style.right = `${inset}px`; face.style.top = face.style.bottom = `${insetY}px`; face.querySelector("span").style.opacity = "0"; });
    function frame(now) {
      const t = now - t0, tf = t - SHRINK;
      readResult();
      if (!backAt) hide();
      if (tf >= 0) { if (face.style.display !== "none") { face.style.display = "none"; } paint(tf); }
      if (tf >= T_SENT && !verdictAt && !backAt) {
        if (result === "sent") verdictAt = now;
        else if (result === "failed" || t > 15000) backAt = now;
      }
      if (verdictAt) {
        const v = now - verdictAt;
        verdict.style.opacity = "1";
        word.style.opacity = easeOut(span(T_WORD, v)).toFixed(3);
        word.style.transform = `translateX(${(-8 * (1 - easeOut(span(T_WORD, v)))).toFixed(2)}px)`;
        const k = easeOut(span(T_TICK, v));
        tick.style.strokeDashoffset = (100 - k * 100).toFixed(1); tick.style.opacity = Math.min(1, k * 6).toFixed(3);
        if (v > T_TICK[1] + HOLD) { verdictAt = 0; backAt = now; }
      }
      if (backAt) {
        const k = easeOut(span([0, BACK], now - backAt));
        verdict.style.opacity = (1 - k).toFixed(3);
        const btn = btnNow();
        if (btn) {
          btn.style.visibility = "";
          btn.style.opacity = k.toFixed(3);
          btn.style.transform = `translateY(${(-0.097 * H * (1 - k)).toFixed(2)}px)`;
        }
        if (k >= 1) { if (btn) { btn.style.opacity = ""; btn.style.transform = ""; } over.remove(); busy = false; o.onBack && o.onBack(); return; }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return true;
  }
  window.MTDart = { fly };

  // the form is drawn by the page's own script; listen once it is there.
  // A submit event only fires when the form is valid, so the plane only flies for a real send.
  function hook() {
    const form = document.getElementById("sc-contact-compose");
    if (!form) return false;
    form.addEventListener("submit", () => {
      const sel = 'button[type="submit"]', btn = form.querySelector(sel), status = form.querySelector(".sc-talk__status");
      if (!btn) return;
      // the status line empties while sending, then holds the thank-you, or a message with the email address
      let sawEmpty = !(status && status.textContent.trim());
      const result = () => {
        const tx = status ? status.textContent.trim() : "x";
        if (!tx) { sawEmpty = true; return null; }
        return sawEmpty ? (tx.includes("@") ? "failed" : "sent") : null;
      };
      const ja = /[\u3040-\u30ff\u4e00-\u9fff]/.test(btn.textContent || "");
      fly({ rect: btn.getBoundingClientRect(), label: btn.textContent, getBtn: () => form.querySelector(sel), result, sent: ja ? "\u9001\u4fe1\u3057\u307e\u3057\u305f" : "Sent" });
    });
    return true;
  }
  if (location.pathname.startsWith("/contact") && !hook()) {
    const mo = new MutationObserver(() => { if (hook()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
