/* Text editor preview: shows the edits from /textedit/ on the real pages, in this browser only.
   Off unless a page is opened with ?textpreview=1 (the editor's Preview links); ?textpreview=0 or the
   badge's Exit button turns it off again. The edits come from localStorage (written by the editor), so an
   open preview tab follows the editor as you type. Nothing here changes the published site.
   Loaded as a plain script in <head>, before the page bundles, so it can patch their text files. */
(() => {
  "use strict";
  const KEY = "metorom-textedit-preview", FLAG = "metorom-textpreview";
  let on = false;
  try {
    const q = new URLSearchParams(location.search).get("textpreview");
    if (q === "1") sessionStorage.setItem(FLAG, "1");
    if (q === "0") sessionStorage.removeItem(FLAG);
    on = sessionStorage.getItem(FLAG) === "1";
  } catch (e) { return; }
  if (!on) return;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || { items: [] }; } catch (e) { return { items: [] }; } };
  let data = read();
  const lang = () => ((document.documentElement.lang || "ja").toLowerCase().startsWith("ja") ? "ja" : "en");
  const mine = (pred) => data.items.filter(pred);

  // ---- 1. content/*.json, read by the React pages at load ----
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const m = url.match(/\/(content\/sculptural-v3-[a-z]+\.json)/);
    if (!m) return realFetch(input, init);
    const res = await realFetch(input, init);
    const edits = mine((it) => it.json && it.json.some(([f]) => f === m[1]));
    if (!edits.length || (!res.ok && res.status !== 404)) return res;
    let j = {};
    if (res.ok) { try { j = await res.clone().json(); } catch (e) { return res; } }
    j.version = 1;
    for (const it of edits) for (const [f, k] of it.json) if (f === m[1]) (j[it.lang] ||= {})[k] = it.to;
    return new Response(JSON.stringify(j), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  // ---- 2. hooks for the film captions (film-lines.js) and the footer (footer.js) ----
  window.MTTextPreview = {
    film(n, l) {
      const o = {};
      for (const it of mine((x) => x.film && x.film[0] === n && x.lang === l)) o[it.film[1]] = it.to;
      return Object.keys(o).length ? o : null;
    },
    home(l) { const it = mine((x) => x.home && x.lang === l)[0]; return it ? it.to : null; },
    waitlist(l) {
      const o = {};
      for (const it of mine((x) => x.wl && x.lang === l)) o[it.wl] = it.to;
      return o;
    },
    foot(l) {
      const o = { copy: {}, links: {}, company: {} };
      for (const it of mine((x) => x.lang === l)) {
        if (it.foot) o.copy[it.foot] = it.to;
        if (it.footLink != null) o.links[it.footLink] = it.to;
        if (it.company != null) o.company[it.company] = it.to;
      }
      return o;
    },
  };

  // ---- 3. everything else: swap the matching text on the page ----
  const SKIP = "#mt-footer, .mf__part, .sc-waitlist__msg, script, style, textarea, .mt-tp";
  const orig = new WeakMap();
  let titleOrig = null, titleSet = null;
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  function swapText() {
    const l = lang();
    const map = new Map();
    for (const it of mine((x) => (x.dom || (x.json && !x.reload)) && x.lang === l && norm(x.from))) map.set(norm(it.from), it.to);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const p = n.parentElement;
      if (!p || p.closest(SKIP)) continue;
      const rec = orig.get(n);
      // a node we changed keeps its original; if the page itself has rewritten it since, that is the new original
      const o = rec && n.nodeValue === rec.set ? rec.o : n.nodeValue;
      const want = map.has(norm(o)) ? map.get(norm(o)) : o;
      if (n.nodeValue !== want) n.nodeValue = want;
      if (want !== o) orig.set(n, { o, set: want }); else if (rec) orig.delete(n);
    }
    // grey text inside empty form fields
    for (const n of document.querySelectorAll("input[placeholder], textarea[placeholder]")) {
      if (n.closest("#mt-footer, .mt-tp")) continue;
      const rec = orig.get(n), o = rec && n.placeholder === rec.set ? rec.o : n.placeholder;
      const want = map.has(norm(o)) ? map.get(norm(o)) : o;
      if (n.placeholder !== want) n.placeholder = want;
      if (want !== o) orig.set(n, { o, set: want }); else if (rec) orig.delete(n);
    }
    // tab title (if the page has set a new one since, that is the new original)
    if (titleOrig == null || document.title !== titleSet) titleOrig = document.title;
    let t = titleOrig;
    for (const [f, to] of map) if (f && t.includes(f)) t = t.replace(f, norm(to));
    if (document.title !== t) document.title = t;
    titleSet = document.title;
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; mo.disconnect(); swapText(); watch(); }, 250); } };
  const watch = () => mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  const mo = new MutationObserver(schedule);
  const start = () => {
    swapText();
    watch();
    badge();
    window.dispatchEvent(new Event("mt-textpreview"));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  // ---- live: follow the editor as it saves ----
  let reloadTimer = 0;
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    const before = JSON.stringify(data.items.filter((x) => x.reload));
    data = read();
    if (JSON.stringify(data.items.filter((x) => x.reload)) !== before) {
      clearTimeout(reloadTimer); reloadTimer = setTimeout(() => location.reload(), 900);
    }
    mo.disconnect(); swapText(); watch();
    window.dispatchEvent(new Event("mt-textpreview"));
    count();
  });

  // ---- badge ----
  let countEl = null;
  function count() {
    if (!countEl) return;
    const n = new Set(data.items.map((x) => x.id + "\u0000" + x.from + "\u0000" + x.to)).size; // a both-languages field counts once
    const ja = lang() === "ja";
    countEl.textContent = ja ? `テキストのプレビュー（${n}件）` : `Previewing ${n} text ${n === 1 ? "edit" : "edits"}`;
  }
  function badge() {
    const ja = lang() === "ja";
    const css = document.createElement("style");
    css.textContent = `.mt-tp{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:14px;
      padding:9px 10px 9px 16px;border-radius:999px;background:#111a4d;color:#fff;font:600 13px/1.2 Inter,"Noto Sans JP",sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);white-space:nowrap}
      .mt-tp a,.mt-tp button{all:unset;cursor:pointer;color:#fff;font-weight:500;opacity:.8}.mt-tp a:hover,.mt-tp button:hover{opacity:1;text-decoration:underline}
      .mt-tp button{background:rgba(255,255,255,.14);border-radius:999px;padding:5px 11px;opacity:1}.mt-tp i{width:7px;height:7px;border-radius:50%;background:#7ee0b5;display:inline-block}`;
    document.head.append(css);
    const el = document.createElement("div");
    el.className = "mt-tp"; el.setAttribute("role", "status");
    const dot = document.createElement("i");
    countEl = document.createElement("span");
    const ed = document.createElement("a");
    const page = location.pathname.startsWith("/product") ? "/product/" : location.pathname.startsWith("/contact") ? "/contact/" : "/";
    ed.href = page + "textedit/"; ed.textContent = ja ? "エディター" : "Editor";
    const ex = document.createElement("button");
    ex.type = "button"; ex.textContent = ja ? "プレビューを終了" : "Exit preview";
    ex.onclick = () => { try { sessionStorage.removeItem(FLAG); } catch (e) {} const u = new URL(location.href); u.searchParams.delete("textpreview"); location.replace(u.href); };
    el.append(dot, countEl, ed, ex);
    document.body.append(el);
    count();
  }
})();
