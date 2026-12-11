/* metorom text editor (/textedit/, /product/textedit/, /contact/textedit/).
   Shows every visible text on the site in English and Japanese, keeps edits in this browser only, and exports
   the edits as a JSON file. Nothing here changes the website: the file is applied by tools/textedit-apply.py. */
(() => {
  "use strict";
  const STORE = "metorom-textedit-v1", PREVIEW = "metorom-textedit-preview";
  const root = document.getElementById("te");
  const startPage = document.body.dataset.page || "home";

  const UI = {
    en: {
      title: "Text editor", intro: "Edits here do not change the website. Use <b>Preview</b> to see them on the real page (only you see it, and it updates as you type). When you are done, press <b>Export changes</b> and send the file to Claude.",
      export: "Export changes", load: "Load an export", discard: "Discard all changes", find: "Find text", onlyChanged: "Only changed",
      open: "Open page", preview: "Preview your edits on the page:", en: "English", ja: "日本語", both: "Both languages", original: "Was", undo: "Undo",
      removed: "This text will be removed from the page.", nothing: "No text matches.", changes: (n) => n === 1 ? "1 change" : `${n} changes`,
      saved: (f) => `Saved ${f}. Send this file to Claude.`, loaded: (n) => `Loaded ${n} changes.`, notExport: "That file is not a text editor export.",
      confirmDiscard: "Discard every change you have made here?", noChanges: "No changes yet", lineBreak: "Enter adds a line break.",
      stale: "The site text changed after you edited this. Check it before exporting.", storeOff: "This browser is not keeping your edits — export before you close the page.",
      uiLang: "日本語",
    },
    ja: {
      title: "テキストエディター", intro: "ここでの編集はウェブサイトを変更しません。<b>プレビュー</b>で実際のページに反映した状態を確認できます（あなたにだけ表示され、入力に合わせて更新されます）。編集が終わったら<b>変更を書き出す</b>を押し、ファイルをClaudeに送ってください。",
      export: "変更を書き出す", load: "書き出したファイルを読み込む", discard: "すべての変更を破棄", find: "テキストを検索", onlyChanged: "変更のみ",
      open: "ページを開く", preview: "ページで編集をプレビュー：", en: "English", ja: "日本語", both: "両言語共通", original: "変更前", undo: "元に戻す",
      removed: "このテキストはページから削除されます。", nothing: "該当するテキストはありません。", changes: (n) => `${n}件の変更`,
      saved: (f) => `${f} を保存しました。このファイルをClaudeに送ってください。`, loaded: (n) => `${n}件の変更を読み込みました。`, notExport: "テキストエディターの書き出しファイルではありません。",
      confirmDiscard: "ここで行ったすべての変更を破棄しますか？", noChanges: "変更はまだありません", lineBreak: "Enterで改行します。",
      stale: "編集後にサイトのテキストが変わりました。書き出す前に確認してください。", storeOff: "このブラウザーでは編集内容が保存されません。閉じる前に書き出してください。",
      uiLang: "English",
    },
  };

  let data = null, edits = {}, stale = {}, page = startPage, query = "", onlyChanged = false, storeOk = true;
  let uiLang = "en";
  try { uiLang = localStorage.getItem(STORE + "-ui") || ((navigator.language || "").startsWith("ja") ? "ja" : "en"); } catch (e) { /* storage off */ }
  const t = (k, ...a) => { const v = UI[uiLang][k]; return typeof v === "function" ? v(...a) : v; };
  const L = (o, k) => (uiLang === "ja" && o[k + "_ja"]) || o[k] || "";

  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };

  const items = () => data.pages.flatMap((p) => p.sections.flatMap((s) => s.items.map((it) => ({ p, s, it }))));
  const byId = () => Object.fromEntries(items().map((x) => [x.it.id, x]));
  const langsOf = (it) => (it.single ? ["en"] : ["en", "ja"]);
  const valueOf = (it, lang) => (edits[it.id] && lang in edits[it.id] ? edits[it.id][lang] : it[lang]);
  const isChanged = (it, lang) => !!(edits[it.id] && lang in edits[it.id] && edits[it.id][lang] !== it[lang]);
  const itemChanged = (it) => langsOf(it).some((l) => isChanged(it, l));
  const countFor = (p) => p.sections.reduce((n, s) => n + s.items.reduce((m, it) => m + langsOf(it).filter((l) => isChanged(it, l)).length, 0), 0);
  const total = () => data.pages.reduce((n, p) => n + countFor(p), 0);

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ edits, base: Object.fromEntries(Object.keys(edits).map((id) => [id, baseOf(id)])) })); storeOk = true; }
    catch (e) { storeOk = false; }
    savePreview();
  }
  // What assets/textedit/preview.js shows on the real pages (?textpreview=1), in this browser only.
  function savePreview() {
    const map = byId(), items = [];
    for (const [id, v] of Object.entries(edits)) {
      const x = map[id]; if (!x) continue;
      for (const l of Object.keys(v)) {
        if (v[l] === x.it[l]) continue;
        for (const pl of x.it.single ? ["en", "ja"] : [l]) items.push({ id, lang: pl, from: x.it[l], to: v[l], ...x.it.pv });
      }
    }
    try { localStorage.setItem(PREVIEW, JSON.stringify({ v: 1, t: Date.now(), items })); } catch (e) { /* storage off */ }
  }
  const baseOf = (id) => { const x = byId()[id]; return x ? { en: x.it.en, ja: x.it.ja } : null; };

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!s) return;
      const map = byId();
      for (const [id, v] of Object.entries(s.edits || {})) {
        const x = map[id]; if (!x) continue;
        const b = (s.base || {})[id] || {};
        for (const l of Object.keys(v)) {
          if (v[l] === x.it[l]) continue; // the site already says this
          (edits[id] ||= {})[l] = v[l];
          if (b[l] != null && b[l] !== x.it[l]) (stale[id] ||= {})[l] = true;
        }
      }
    } catch (e) { storeOk = false; }
  }

  function setEdit(it, lang, v) {
    if (v === it[lang]) { if (edits[it.id]) { delete edits[it.id][lang]; if (!Object.keys(edits[it.id]).length) delete edits[it.id]; } }
    else (edits[it.id] ||= {})[lang] = v;
    if (stale[it.id]) delete stale[it.id][lang];
    save();
  }

  // ---- rendering ----
  let toastTimer = 0;
  function toast(msg) {
    const n = root.querySelector(".te-toast"); n.textContent = msg; n.classList.add("is-on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove("is-on"), 5200);
  }

  function grow(ta) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; }

  function field(it, lang) {
    const id = `f-${it.id}-${lang}`;
    const ta = el("textarea", { id, rows: 1, spellcheck: "true", lang: lang === "ja" ? "ja" : "en",
      "aria-label": `${L(it, "label")} — ${it.single ? t("both") : t(lang)}` });
    ta.value = valueOf(it, lang);
    if (!it.multiline) ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); } });
    const was = el("div", { class: "te-was" });
    const wrap = el("div", { class: "te-field" },
      el("label", { class: "te-lang", for: id }, it.single ? t("both") : t(lang)), ta, was);
    const paint = () => {
      const ch = isChanged(it, lang);
      wrap.classList.toggle("is-changed", ch);
      wrap.classList.toggle("is-stale", !!(stale[it.id] && stale[it.id][lang]));
      was.replaceChildren();
      if (ch) {
        if (ta.value.trim() === "" && it[lang].trim() !== "") was.append(el("p", { class: "te-warn" }, t("removed")));
        if (stale[it.id] && stale[it.id][lang]) was.append(el("p", { class: "te-warn" }, t("stale")));
        was.append(el("p", { class: "te-orig" }, el("span", {}, t("original") + ": "),
          el("q", {}, it[lang] === "" ? "—" : it[lang]),
          el("button", { type: "button", class: "te-link", onclick: () => { ta.value = it[lang]; setEdit(it, lang, it[lang]); grow(ta); paint(); counts(); } }, t("undo"))));
      }
    };
    ta.addEventListener("input", () => { setEdit(it, lang, ta.value); grow(ta); paint(); counts(); });
    requestAnimationFrame(() => grow(ta));
    paint();
    return wrap;
  }

  function matches(it) {
    if (onlyChanged && !itemChanged(it)) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return [L(it, "label"), it.en, it.ja, valueOf(it, "en"), valueOf(it, "ja")].some((s) => (s || "").toLowerCase().includes(q));
  }

  function renderBody() {
    const body = root.querySelector(".te-body");
    const p = data.pages.find((x) => x.id === page) || data.pages[0];
    body.replaceChildren();
    let shown = 0;
    for (const s of p.sections) {
      const rows = s.items.filter(matches);
      if (!rows.length) continue;
      shown += rows.length;
      body.append(el("section", { class: "te-sec" },
        el("h2", {}, L(s, "title")),
        L(s, "note") && el("p", { class: "te-note" }, L(s, "note")),
        rows.map((it) => el("div", { class: "te-item" + (it.single ? " is-single" : "") },
          el("div", { class: "te-label" }, el("h3", {}, L(it, "label")),
            L(it, "hint") && el("p", {}, L(it, "hint")), it.multiline && el("p", { class: "te-sub" }, t("lineBreak"))),
          el("div", { class: "te-fields" }, langsOf(it).map((l) => field(it, l)))))));
    }
    if (!shown) body.append(el("p", { class: "te-empty" }, t("nothing")));
  }

  function counts() {
    const n = total();
    root.querySelectorAll(".te-tab").forEach((b) => {
      const c = countFor(data.pages.find((p) => p.id === b.dataset.page));
      b.querySelector(".te-badge").textContent = c || "";
      b.querySelector(".te-badge").hidden = !c;
    });
    root.querySelector(".te-count").textContent = n ? t("changes", n) : t("noChanges");
    root.querySelector(".te-export").disabled = !n;
    root.querySelector(".te-discard").disabled = !n;
    root.querySelector(".te-storeoff").hidden = storeOk;
  }

  function exportFile() {
    const map = byId(), changes = [];
    for (const [id, v] of Object.entries(edits)) {
      const x = map[id]; if (!x) continue;
      for (const l of Object.keys(v)) if (v[l] !== x.it[l])
        changes.push({ id, page: x.p.name, section: x.s.title, label: x.it.label, lang: x.it.single ? "both" : l, before: x.it[l], after: v[l] });
    }
    const d = new Date(), pad = (n) => String(n).padStart(2, "0");
    const name = `metorom-text-edits-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify({ format: "metorom-text-edits", version: 1, exported: d.toISOString(), siteTextBuilt: data.built, changes }, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(t("saved", name));
  }

  function importFile(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (j.format !== "metorom-text-edits") throw 0;
        const map = byId(); let n = 0;
        for (const ch of j.changes || []) {
          const x = map[ch.id]; if (!x) continue;
          const l = ch.lang === "both" ? "en" : ch.lang;
          if (ch.after === x.it[l]) continue;
          (edits[ch.id] ||= {})[l] = ch.after; n++;
          if (ch.before !== x.it[l]) (stale[ch.id] ||= {})[l] = true;
        }
        save(); renderBody(); counts(); toast(t("loaded", n));
      } catch (e) { toast(t("notExport")); }
    };
    r.readAsText(file);
  }

  function renderShell() {
    const fileIn = el("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ""; } });
    const p = () => data.pages.find((x) => x.id === page);
    root.replaceChildren(
      el("header", { class: "te-top" },
        el("div", { class: "te-bar" },
          el("a", { class: "te-brand", href: "/" }, el("span", { class: "te-dots", "aria-hidden": "true" }, el("i"), el("i"), el("i"), el("i"), el("i")), "metorom"),
          el("span", { class: "te-title" }, t("title")),
          el("span", { class: "te-spacer" }),
          el("button", { type: "button", class: "te-ghost", onclick: () => { uiLang = uiLang === "en" ? "ja" : "en"; try { localStorage.setItem(STORE + "-ui", uiLang); } catch (e) {} renderShell(); } }, t("uiLang")),
          el("span", { class: "te-count", "aria-live": "polite" }),
          el("button", { type: "button", class: "te-export", onclick: exportFile }, t("export"))),
        el("nav", { class: "te-tabs", "aria-label": "Pages" },
          data.pages.map((x) => el("button", { type: "button", class: "te-tab" + (x.id === page ? " is-on" : ""), "data-page": x.id, "aria-current": x.id === page ? "page" : null,
            onclick: () => { page = x.id; history.replaceState(null, "", `${x.id === "home" || x.id === "shared" ? "/" : x.url}textedit/${x.id === "shared" ? "?page=shared" : ""}`); renderShell(); window.scrollTo(0, 0); } },
            L(x, "name"), el("span", { class: "te-badge", hidden: true }))))),
      el("main", { class: "te-main" },
        el("p", { class: "te-intro", html: t("intro") }),
        el("p", { class: "te-storeoff", hidden: true }, t("storeOff")),
        el("div", { class: "te-tools" },
          el("input", { type: "search", class: "te-find", placeholder: t("find"), value: query, "aria-label": t("find"), oninput: (e) => { query = e.target.value.trim(); renderBody(); } }),
          el("label", { class: "te-check" }, el("input", { type: "checkbox", checked: onlyChanged || null, onchange: (e) => { onlyChanged = e.target.checked; renderBody(); } }), t("onlyChanged")),
          el("span", { class: "te-spacer" }),
          el("span", { class: "te-prev" }, t("preview"),
            el("a", { class: "te-link", href: `${p().url}?textpreview=1&lang=en`, target: "metorom-preview" }, "English ↗"),
            el("a", { class: "te-link", href: `${p().url}?textpreview=1&lang=ja`, target: "metorom-preview" }, "日本語 ↗")),
          el("button", { type: "button", class: "te-link", onclick: () => fileIn.click() }, t("load")),
          el("button", { type: "button", class: "te-link te-discard", onclick: () => { if (confirm(t("confirmDiscard"))) { edits = {}; stale = {}; save(); renderBody(); counts(); } } }, t("discard")),
          fileIn),
        el("div", { class: "te-body" })),
      el("div", { class: "te-toast", role: "status", "aria-live": "polite" }));
    document.documentElement.lang = uiLang;
    renderBody(); counts();
  }

  fetch(`/assets/textedit/text.json?v=${Date.now()}`, { cache: "no-store" })
    .then((r) => r.json())
    .then((j) => {
      data = j;
      const q = new URLSearchParams(location.search).get("page");
      if (q && data.pages.some((p) => p.id === q)) page = q;
      load(); savePreview(); renderShell();
    })
    .catch(() => { root.textContent = "The text list could not be loaded. Reload the page to try again."; });
})();
