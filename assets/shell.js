/* metorom: what every page shares — the navbar (looks finished by assets/nav-pill.js), the language switch, the scroll
   progress line around the navbar, the loading screen, and a gentle fade-in for sections.
   Text lives in the pages in both languages: <span class="ja"> / <span class="en">; <html lang> decides which one shows. */
(() => {
  "use strict";
  const root = document.documentElement, KEY = "metorom-sculptural-language";
  const lang = () => (root.lang === "en" ? "en" : "ja");
  const NAV = [["/", "Home", "ホーム"], ["/#about", "About", "私たちについて"], ["/products/", "Products", "プロダクト"]];
  const here = location.pathname.replace(/index\.html$/, "");
  const on = (h) => h === here || (h === "/products/" && here === "/product/");
  const two = (en, ja) => `<span class="en">${en}</span><span class="ja">${ja}</span>`;
  const arrow = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10M7 17 17 7"/></svg>`;

  const head = document.createElement("header");
  head.className = "sc-header mt-shell";
  head.innerHTML = `<div class="sc-nav-slot"><div class="sc-nav-shell">
    <svg class="sc-progress-outline" aria-hidden="true"><rect pathLength="100"/><path class="sc-progress-outline__active" pathLength="100" stroke-dasharray="0 100"/><path class="sc-progress-outline__active" pathLength="100" stroke-dasharray="0 100"/></svg>
    <a class="sc-brand" href="/" aria-label="METOROM"><img class="sc-brand-logo" src="/images/taste-v2/metorom-logo.webp" width="260" height="107" alt=""></a>
    <nav class="sc-desktop-nav" aria-label="metorom">${NAV.map(([h, en, ja]) => `<a href="${h}"${on(h) ? ' aria-current="page"' : ""}>${two(en, ja)}</a>`).join("")}</nav>
    <a class="sc-nav-cta" href="/contact/">${two("Contact", "お問い合わせ")}</a>
    <button class="sc-language-toggle" type="button"></button>
    <button class="sc-menu-button" type="button" aria-controls="sc-mobile-menu" aria-expanded="false" aria-label="Menu"></button>
  </div></div>`;
  document.body.prepend(head);

  // ---------- language ----------
  const btn = head.querySelector(".sc-language-toggle");
  const label = () => { btn.textContent = lang() === "ja" ? "English" : "日本語"; btn.lang = lang() === "ja" ? "en" : "ja"; btn.setAttribute("aria-label", lang() === "ja" ? "Switch to English" : "日本語に切り替える"); };
  function titles() { // tab title and description, given on <html data-title-en …>
    const d = root.dataset, l = lang(); if (d.titleEn) document.title = l === "en" ? d.titleEn : d.titleJa;
    const m = document.querySelector('meta[name="description"]'); if (m && d.descEn) m.content = l === "en" ? d.descEn : d.descJa;
    for (const el of document.querySelectorAll("[data-ph-en]")) el.placeholder = l === "en" ? el.dataset.phEn : el.dataset.phJa;
    for (const el of document.querySelectorAll("[data-alt-en]")) el.alt = l === "en" ? el.dataset.altEn : el.dataset.altJa;
  }
  btn.addEventListener("click", () => {
    const l = lang() === "ja" ? "en" : "ja"; root.lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    const u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.set("lang", l); history.replaceState(null, "", u); }
    window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: l })); // the contact form follows along
  });
  new MutationObserver(() => { label(); titles(); }).observe(root, { attributes: true, attributeFilter: ["lang"] });
  label(); titles();

  // ---------- phone menu ----------
  const menuBtn = head.querySelector(".sc-menu-button"); let menu = null;
  const closeMenu = () => { if (menu) { menu.remove(); menu = null; menuBtn.setAttribute("aria-expanded", "false"); } };
  menuBtn.addEventListener("click", () => {
    if (menu) return closeMenu();
    menu = document.createElement("nav"); menu.id = "sc-mobile-menu"; menu.className = "sc-mobile-menu"; menu.setAttribute("aria-label", "metorom");
    menu.innerHTML = `<button class="sc-mobile-close" type="button" aria-label="Close"></button><div class="sc-mobile-menu__links">${NAV.map(([h, en, ja]) => `<a href="${h}"${on(h) ? ' aria-current="page"' : ""}>${two(en, ja)}${arrow}</a>`).join("")}<a class="sc-mobile-menu__cta" href="/contact/">${two("Contact", "お問い合わせ")}</a></div>`;
    menu.querySelector(".sc-mobile-close").addEventListener("click", closeMenu);
    menu.addEventListener("click", (e) => e.target.closest("a") && closeMenu()); // About is on the home page itself
    document.body.appendChild(menu); menuBtn.setAttribute("aria-expanded", "true");
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  // ---------- the progress line: drawn from the top middle, both ways round ----------
  const svg = head.querySelector("svg"), [L, R] = svg.querySelectorAll("path"); let span = 1;
  function shape() {
    const b = svg.parentElement.getBoundingClientRect(), w = b.width, h = b.height, r = h / 2 - 1.5, m = w / 2;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`); const q = svg.querySelector("rect");
    for (const [k, v] of [["x", 1.5], ["y", 1.5], ["width", w - 3], ["height", h - 3], ["rx", r]]) q.setAttribute(k, v);
    L.setAttribute("d", `M${m} 1.5H${r + 1.5}A${r} ${r} 0 0 0 ${r + 1.5} ${h - 1.5}H${m}`); R.setAttribute("d", `M${m} 1.5H${w - r - 1.5}A${r} ${r} 0 0 1 ${w - r - 1.5} ${h - 1.5}H${m}`);
    span = root.scrollHeight - innerHeight; line();
  }
  function line() {
    const k = span > 40 ? Math.min(1, Math.max(0, scrollY / span)) : 0;
    for (const p of [L, R]) { p.setAttribute("stroke-dasharray", `${(k * 100).toFixed(2)} 100`); p.style.opacity = k > 0.002 ? 1 : 0; }
    root.classList.toggle("mt-scrolled", scrollY > 24);
  }
  addEventListener("scroll", line, { passive: true }); addEventListener("resize", shape);
  new ResizeObserver(shape).observe(document.body); shape();

  // ---------- loading screen (pages with data-load): the swinging balls fill with colour as the page loads ----------
  if (document.body.dataset.load !== undefined) {
    const balls = "<i></i>".repeat(5), s = document.createElement("div"); s.className = "mt-load"; s.setAttribute("role", "progressbar"); s.setAttribute("aria-label", "Loading");
    s.innerHTML = `<div class="mt-load__c"><div class="mt-load__b">${balls}</div><div class="mt-load__b mt-load__b--on">${balls}</div></div><b>0%</b>`;
    document.body.appendChild(s); let done = false;
    const set = (k) => { const p = Math.round(k * 100); s.style.setProperty("--p", p); s.lastChild.textContent = `${p}%`; s.setAttribute("aria-valuenow", p); if (k >= 1) end(); };
    const end = () => { if (done) return; done = true; setTimeout(() => { s.classList.add("is-leaving"); setTimeout(() => s.remove(), 320); }, 220); };
    addEventListener("mt-load", (e) => !done && set(e.detail)); setTimeout(end, 9000);
  }

  // ---------- sections fade in once ----------
  const fades = document.querySelectorAll("[data-fade]");
  if (fades.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    fades.forEach((f) => { f.classList.add("is-wait"); io.observe(f); });
  }
})();
