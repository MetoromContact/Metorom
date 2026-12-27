/* Home: "Building with" and one word that keeps changing: nature, tradition, quality. The dots sweep the new word in from
   left to right, and the matching dot trembles a little more (assets/dot-scenes.js).
   In the text, [a, b, c] is the part that changes; it may stand anywhere in the line. */
(() => {
  "use strict";
  const COPY = { en: "Building with\n[nature, tradition, quality].", ja: "[自然, 伝統, 品質]と、\nともにつくる。" };
  const h1 = document.querySelector(".home h1"), box = h1.querySelector(".hth-root"), txt = box.querySelector(".hth-text"), dots = [...document.querySelectorAll(".dot")];
  const lang = () => (document.documentElement.lang === "en" ? "en" : "ja");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let i = 0, api = null;
  function write(how) {
    const pv = window.MTTextPreview && window.MTTextPreview.home && window.MTTextPreview.home(lang()), line = pv || COPY[lang()];
    const m = line.match(/\[([^\]]*)\]/), words = m ? m[1].split(/\s*[,、，]\s*/).filter(Boolean) : [];
    const now = m && words.length ? line.replace(m[0], words[i % words.length]) : line;
    txt.innerHTML = now.replace(/\s+|[^\s]+/g, (w) => (/\s/.test(w) ? w : `<span data-word>${esc(w)}</span>`));
    h1.setAttribute("aria-label", (m ? line.replace(m[0], words.join(lang() === "en" ? ", " : "、")) : line).replace(/\n/g, lang() === "en" ? " " : "")); // read out once, whole
    dots.forEach((d, k) => { d.classList.toggle("is-on", k === i); d.setAttribute("aria-label", d.dataset[lang() === "en" ? "labelEn" : "labelJa"]); });
    if (api) api.set(how);
  }
  box.setAttribute("aria-hidden", "true");
  write(); api = window.MTDots(box, { ink: "#101d8f" });
  new MutationObserver(() => write("all")).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("mt-textpreview", () => write("none"));
  document.fonts.ready.then(() => api && api.set("all"));
  let seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(box);
  setInterval(() => { if (document.hidden || !seen) return; i = (i + 1) % 3; write("changed"); }, 3000);
})();
