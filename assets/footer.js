/* metorom site footer: short description, newsletter sign-up, link columns that fold on phones,
   company details, and the METOROM name set large and fading into the page.
   Mounted into <div id="mt-footer"></div> on every page; follows the page language (html lang). */
(() => {
  const root = document.getElementById("mt-footer");
  if (!root) return;
  const KEY = "31d04c29-1092-476e-b757-a9bc68aeb89e"; // Web3Forms, same as the contact form
  const COPY = {
    en: {
      desc: "Independent audio design from Kyoto. Objects that let people, sound and space resonate.",
      nlTitle: "Join the newsletter",
      nlBody: "",
      nlPlaceholder: "Your email",
      nlButton: "Join",
      nlSending: "Joining…",
      nlDone: "You're in. Our next letter is yours.",
      nlJoined: "Joined",
      nlError: "Something went wrong. Please try again, or write to contact@metorom.com.",
      nlInvalid: "Please enter a valid email address.",
      site: "Site",
      company: "Company",
      links: [["Home", "/"], ["About", "/about/"], ["Products", "/products/"], ["Contact", "/contact/"]],
      nav: "Footer",
    },
    ja: {
      desc: "京都発・独立系オーディオデザイン。人と、音と、空間が響きあうものをつくっています。",
      nlTitle: "ニュースレターに登録",
      nlBody: "",
      nlPlaceholder: "メールアドレス",
      nlButton: "登録",
      nlSending: "登録中…",
      nlDone: "登録完了。次の便りを、お届けします。",
      nlJoined: "登録しました",
      nlError: "送信できませんでした。もう一度お試しいただくか、contact@metorom.com までご連絡ください。",
      nlInvalid: "正しいメールアドレスを入力してください。",
      site: "サイト",
      company: "会社情報",
      links: [["ホーム", "/"], ["私たちについて", "/about/"], ["プロダクト", "/products/"], ["お問い合わせ", "/contact/"]],
      nav: "フッター",
    },
  };
  const COMPANY_ = ["合同会社カタピラ", "京都府京都市富永町139-2", "ギオンサンビル4階A"];
  const lang = () => ((document.documentElement.lang || "ja").toLowerCase().startsWith("ja") ? "ja" : "en");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let state = "idle", msg = "", flying = false, res = null; // flying: the paper plane (assets/dart-send.js) is in the air

  function render() {
    const pv = window.MTTextPreview && window.MTTextPreview.foot(lang()); // text editor preview (assets/textedit/preview.js)
    const c = pv ? { ...COPY[lang()], ...pv.copy, links: COPY[lang()].links.map(([l, h], i) => [pv.links[i] ?? l, h]) } : COPY[lang()];
    const COMPANY = pv ? COMPANY_.map((l, i) => pv.company[i] ?? l) : COMPANY_;
    const year = new Date().getFullYear();
    const cols = [
      { title: c.site, body: c.links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("") },
      { title: c.company, body: COMPANY.map((l, i) => `<li${i === 0 ? ' class="mtf__strong"' : ""}>${esc(l)}</li>`).join(""), translate: true },
    ];
    root.innerHTML = `
<footer class="mtf" aria-label="${esc(c.nav)}">
  <div class="mtf__waves" aria-hidden="true">
    <svg class="mtf__wave mtf__wave--a" viewBox="0 0 3600 500" preserveAspectRatio="none"><path d="M0 250C300 140 600 140 900 250S1500 360 1800 250C2100 140 2400 140 2700 250S3300 360 3600 250V500H0Z"/></svg>
    <svg class="mtf__wave mtf__wave--b" viewBox="0 0 3600 500" preserveAspectRatio="none"><path d="M0 290C300 220 600 220 900 290S1500 360 1800 290C2100 220 2400 220 2700 290S3300 360 3600 290V500H0Z"/></svg>
  </div>
  <div class="mtf__top">
    <div class="mtf__intro">
      <span class="mtf__brand">metorom</span>
      <p class="mtf__desc">${esc(c.desc)}</p>
      <form class="mtf__nl" novalidate>
        <label class="mtf__nlTitle" for="mtf-email">${esc(c.nlTitle)}</label>
        ${c.nlBody ? `<p class="mtf__nlBody">${esc(c.nlBody)}</p>` : ""}
        <div class="mtf__nlRow">
          <input id="mtf-email" name="email" type="email" autocomplete="email" inputmode="email" required placeholder="${esc(c.nlPlaceholder)}" ${state === "sending" ? "disabled" : ""}>
          <button type="submit" ${state === "sending" ? "disabled" : ""}${flying ? ' style="visibility:hidden"' : ""}>${esc(state === "sending" ? c.nlSending : c.nlButton)}</button>
        </div>
        <input type="checkbox" name="botcheck" class="mtf__hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="mtf__status${state === "error" ? " is-error" : ""}" role="status" aria-live="polite">${esc(msg)}</p>
      </form>
    </div>
    <nav class="mtf__cols" aria-label="${esc(c.nav)}">
      ${cols.map((col) => `<div><p class="mtf__colTitle">${esc(col.title)}</p><ul${col.translate ? ' translate="no"' : ""}>${col.body}</ul></div>`).join("")}
    </nav>
    <nav class="mtf__fold" aria-label="${esc(c.nav)}">
      ${cols.map((col) => `<details><summary><span>${esc(col.title)}</span><i aria-hidden="true"></i></summary><ul${col.translate ? ' translate="no"' : ""}>${col.body}</ul></details>`).join("")}
    </nav>
  </div>
  <div class="mtf__bottom">
    <p>© ${year} <span translate="no">合同会社カタピラ</span></p>
    <div class="mtf__contact">
      <a class="mtf__ig" href="https://www.instagram.com/metorom.kyoto/" target="_blank" rel="noopener" aria-label="Instagram: metorom.kyoto">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>
        <span translate="no">metorom.kyoto</span>
      </a>
      <a href="mailto:contact@metorom.com">contact@metorom.com</a>
    </div>
  </div>
  <p class="mtf__word" aria-hidden="true">METOROM</p>
</footer>`;
    const form = root.querySelector(".mtf__nl");
    form.addEventListener("submit", submit);
  }

  async function submit(ev) {
    ev.preventDefault();
    const c = COPY[lang()];
    const form = ev.currentTarget;
    const email = form.email.value.trim();
    if (form.botcheck.checked) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state = "error"; msg = c.nlInvalid; render();
      root.querySelector("#mtf-email").value = email; root.querySelector("#mtf-email").focus();
      return;
    }
    // the Join button folds into a paper plane and flies; "Joined" shows only once the sign-up is accepted
    const btn0 = form.querySelector('button[type="submit"]');
    res = null;
    flying = !!(btn0 && window.MTDart && window.MTDart.fly({ rect: btn0.getBoundingClientRect(), label: btn0.textContent,
      getBtn: () => root.querySelector(".mtf__nlRow button"), result: () => res, sent: c.nlJoined, onBack: () => { flying = false; } }));
    state = "sending"; msg = ""; render();
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: KEY,
          subject: "Metorom: Newsletter sign-up",
          from_name: "metorom.com newsletter",
          email,
          message: `Newsletter sign-up from the site footer (${lang() === "ja" ? "Japanese" : "English"} page: ${location.pathname})`,
          newsletter: "Yes, add to the newsletter list",
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);
      state = "done"; msg = c.nlDone; res = "sent";
    } catch {
      state = "error"; msg = c.nlError; res = "failed";
    }
    render();
  }

  render();
  // the drifting waves only run while the footer is on screen
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => root.classList.toggle("mtf-away", !e.isIntersecting)).observe(root);
  window.addEventListener("mt-textpreview", () => { if (state !== "sending" && !flying) render(); });
  new MutationObserver(() => { if (state !== "sending") { msg = state === "done" ? COPY[lang()].nlDone : ""; if (state === "error") state = "idle"; render(); } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
