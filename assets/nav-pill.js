/* metorom navbar: a floating glass pill with a highlight that slides to the link you point at.
   After "Floating glassmorphic navbar with morphing pill indicator" (21st.dev), applied without React
   to the navbar each page already draws: same logo, links, language toggle and progress outline.
   - glass: translucent, blurred, a thin light along the top edge, more shadow once the page scrolls
   - desktop: a soft pill glides to the hovered/focused link and back to the current page's link (marked with a dot)
   - phones: the menu opens as a floating glass card under the navbar, and the menu icon turns into an X */
(() => {
  if (typeof window === "undefined" || window.__mtNavPill) return;
  window.__mtNavPill = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = `
  .sc-nav-shell{background:rgba(251,251,248,.74)!important;-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);
    box-shadow:0 0 0 1px rgba(16,29,143,.07),0 10px 28px rgba(16,29,143,.08)!important;transition:box-shadow .3s,background-color .3s}
  .sc-nav-shell::after{content:"";position:absolute;left:32px;right:32px;top:0;height:1px;pointer-events:none;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent)}
  .mt-scrolled .sc-nav-shell{background:rgba(251,251,248,.9)!important;box-shadow:0 0 0 1px rgba(16,29,143,.08),0 16px 40px rgba(16,29,143,.13)!important}
  ${reduced ? "" : `.sc-nav-shell{animation:mtNavIn .7s cubic-bezier(.2,1.35,.4,1) .1s both}
  @keyframes mtNavIn{from{transform:translateY(-28px);opacity:0}to{transform:none;opacity:1}}`}
  .sc-desktop-nav{position:relative;gap:4px}
  .sc-desktop-nav>*{margin:0!important}
  .sc-desktop-nav>a{position:relative;z-index:1;padding:8px 16px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;
    color:#5b6182!important;transition:color .2s}
  .sc-desktop-nav>a.mt-hi{color:#101d8f!important}
  .sc-desktop-nav>a[aria-current="page"]::after{content:"";width:6px;height:6px;border-radius:50%;background:#101d8f}
  .mt-pill{position:absolute;left:0;top:0;height:0;width:0;border-radius:999px;background:rgba(16,29,143,.08);z-index:0;pointer-events:none;opacity:0;
    transition:transform .5s cubic-bezier(.3,1.25,.45,1),width .5s cubic-bezier(.3,1.25,.45,1),height .3s,opacity .2s}
  .sc-nav-cta{transition:opacity .2s,transform .15s}
  .sc-nav-cta:hover{opacity:.88}.sc-nav-cta:active{transform:scale(.97)}
  /* the menu icon: three lines that turn into an X */
  .sc-menu-button{position:relative;touch-action:manipulation}
  .sc-menu-button::after{content:"";position:absolute;left:50%;top:50%;width:48px;height:48px;transform:translate(-50%,-50%)} /* a thumb-sized hit area */
  .sc-menu-button>svg{display:none}
  .mt-burger{position:relative;display:block;width:20px;height:14px}
  .mt-burger i{position:absolute;left:0;width:20px;height:2px;border-radius:2px;background:currentColor;transition:transform .3s,top .3s,opacity .2s}
  .mt-burger i:nth-child(1){top:0}.mt-burger i:nth-child(2){top:6px}.mt-burger i:nth-child(3){top:12px}
  .mt-menu-open .mt-burger i:nth-child(1){top:6px;transform:rotate(45deg)}
  .mt-menu-open .mt-burger i:nth-child(2){opacity:0;transform:scaleX(0)}
  .mt-menu-open .mt-burger i:nth-child(3){top:6px;transform:rotate(-45deg)}
  /* phones: the menu as a floating glass card under the pill */
  #sc-mobile-menu.sc-mobile-menu{inset:auto!important;position:fixed!important;top:84px!important;left:16px!important;right:16px!important;bottom:auto!important;
    padding:8px!important;border-radius:26px;background:rgba(251,251,248,.9)!important;-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);
    box-shadow:0 0 0 1px rgba(16,29,143,.08),0 18px 44px rgba(16,29,143,.16);transform-origin:top center;
    ${reduced ? "" : "animation:mtMenuIn .42s cubic-bezier(.3,1.25,.45,1) both"}}
  @keyframes mtMenuIn{from{opacity:0;transform:translateY(-10px) scale(.97)}to{opacity:1;transform:none}}
  #sc-mobile-menu .sc-mobile-close,#sc-mobile-menu .sc-mobile-menu__brand,#sc-mobile-menu .sc-language-toggle,#sc-mobile-menu .sc-mobile-language{display:none!important}
  #sc-mobile-menu .sc-mobile-menu__links{gap:4px!important;margin-top:0!important}
  #sc-mobile-menu .sc-mobile-menu__links>*{margin:0!important}
  #sc-mobile-menu .sc-mobile-menu__links>a{display:flex;align-items:center;justify-content:space-between;padding:14px 16px!important;border-radius:18px;
    font-size:17px!important;color:#101d8f!important;transition:background-color .2s}
  #sc-mobile-menu .sc-mobile-menu__links>a:active,#sc-mobile-menu .sc-mobile-menu__links>a:hover{background:rgba(16,29,143,.07)}
  #sc-mobile-menu .sc-mobile-menu__links>a[aria-current="page"]{background:rgba(16,29,143,.07)}
  #sc-mobile-menu .sc-mobile-menu__links>a.sc-mobile-menu__cta{margin-top:6px!important;justify-content:center;gap:8px;height:52px;border-radius:999px;
    background:#16181a!important;color:#fff!important}`;
  const st = document.createElement("style");
  st.id = "mt-nav-pill";
  st.textContent = css;
  document.head.appendChild(st);

  const here = location.pathname.replace(/index\.html$/, "");
  const isCurrent = (a) => {
    const h = a.getAttribute("href") || "";
    if (h.startsWith("#")) return here === "/" && (h === "#top" || h === "#");
    try { const u = new URL(h, location.href); return u.pathname === here && (u.hash === "#about") === inAbout; } catch { return false; }
  };
  // About is a section of the home page: the menu follows as it comes into view
  let inAbout = false; const follow = [];
  const sec = here === "/" && document.getElementById("about");
  if (sec) new IntersectionObserver((es) => { inAbout = es[es.length - 1].isIntersecting; follow.forEach((f) => f()); }, { rootMargin: "-45% 0px -55% 0px" }).observe(sec);

  // ---- desktop: the sliding pill ----
  function setupDesktop(nav) {
    if (nav.dataset.mtPill) return;
    nav.dataset.mtPill = "1";
    const pill = document.createElement("span");
    pill.className = "mt-pill";
    pill.setAttribute("aria-hidden", "true");
    nav.prepend(pill);
    const links = () => [...nav.querySelectorAll(":scope > a")];
    const current = () => links().find(isCurrent) || null;
    const mark = () => links().forEach((a) => (isCurrent(a) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    mark(); follow.push(() => { mark(); if (!nav.matches(":hover")) moveTo(current()); });
    let first = true;
    const moveTo = (a) => {
      links().forEach((l) => l.classList.toggle("mt-hi", l === a));
      if (!a) { pill.style.opacity = "0"; return; }
      const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      if (first) { pill.style.transition = "none"; }
      pill.style.width = `${r.width}px`; pill.style.height = `${r.height}px`;
      pill.style.transform = `translate(${r.left - n.left}px, ${r.top - n.top}px)`;
      pill.style.opacity = "1";
      if (first) { pill.getBoundingClientRect(); pill.style.transition = ""; first = false; }
    };
    nav.addEventListener("pointerover", (e) => { const a = e.target.closest("a"); if (a && e.pointerType === "mouse") moveTo(a); });
    nav.addEventListener("pointerleave", () => moveTo(current()));
    nav.addEventListener("focusin", (e) => { const a = e.target.closest("a"); if (a) moveTo(a); });
    nav.addEventListener("focusout", () => moveTo(current()));
    requestAnimationFrame(() => moveTo(current()));
    window.addEventListener("resize", () => { first = true; moveTo(current()); });
    document.fonts && document.fonts.ready.then(() => { first = true; moveTo(current()); });
  }

  // ---- phones: the menu icon and the floating card ----
  function setupMenuButton(btn) {
    if (btn.dataset.mtBurger) return;
    btn.dataset.mtBurger = "1";
    const b = document.createElement("span");
    b.className = "mt-burger";
    b.setAttribute("aria-hidden", "true");
    b.innerHTML = "<i></i><i></i><i></i>";
    btn.appendChild(b);
    // with the menu open, the same button closes it (the page's own close button is hidden in the card)
    btn.addEventListener("click", (e) => {
      const close = document.querySelector("#sc-mobile-menu .sc-mobile-close");
      if (close) { e.preventDefault(); e.stopPropagation(); close.click(); }
    });
  }
  function syncMenu() {
    const menu = document.getElementById("sc-mobile-menu");
    document.documentElement.classList.toggle("mt-menu-open", !!menu);
    if (menu && !menu.dataset.mtCard) {
      menu.dataset.mtCard = "1";
      menu.querySelectorAll(".sc-mobile-menu__links > a").forEach((a) => (isCurrent(a) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    }
  }
  document.addEventListener("pointerdown", (e) => {
    const menu = document.getElementById("sc-mobile-menu");
    if (!menu || menu.contains(e.target) || e.target.closest(".sc-menu-button")) return;
    const close = menu.querySelector(".sc-mobile-close");
    close && close.click();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const close = document.querySelector("#sc-mobile-menu .sc-mobile-close");
    if (close) { close.click(); const btn = document.querySelector(".sc-menu-button"); btn && btn.focus(); }
  });

  // ---- a little more shadow once the page has scrolled ----
  let scrolled = null;
  const onScroll = () => { const s = window.scrollY > 8; if (s !== scrolled) { scrolled = s; document.documentElement.classList.toggle("mt-scrolled", s); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // the navbar is drawn by each page's own script, sometimes again later: keep watching for it
  const scan = () => {
    document.querySelectorAll(".sc-desktop-nav").forEach(setupDesktop);
    document.querySelectorAll(".sc-menu-button").forEach(setupMenuButton);
    syncMenu();
  };
  let queued = 0;
  new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
