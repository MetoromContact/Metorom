/* Home: the one line that joins the three pictures. A sweep runs through "nature", "tradition" and "quality" in turn while
   the matching picture comes forward a little. */
(() => {
  "use strict";
  const COPY = { en: "Building with\n*nature*, *tradition*\nand *quality*.", ja: "*自然*と、*伝統*と、*品質*と、\nともにつくる。" };
  const box = document.querySelector(".home .hth-root"), txt = box.querySelector(".hth-text"), dots = [...document.querySelectorAll(".dot")];
  const lang = () => (document.documentElement.lang === "en" ? "en" : "ja");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function fill() { // *word* is coloured and gets its turn
    const pv = window.MTTextPreview && window.MTTextPreview.home && window.MTTextPreview.home(lang()); let n = 0;
    txt.innerHTML = (pv || COPY[lang()]).split(/(\*[^*]+\*)/).map((p) => { const a = p[0] === "*" ? ++n : 0;
      return (a ? p.slice(1, -1) : p).replace(/\s+|[^\s]+/g, (w) => (/\s/.test(w) ? w : `<span data-word${a ? ` data-acc="${a}"` : ""}>${esc(w)}</span>`)); }).join("");
  }
  fill();
  const api = window.MTDots(box, { ink: "#101d8f", accents: ["#2f8f5b", "#e0532f", "#2f7be0"] });
  new MutationObserver(() => { fill(); api && api.set("all"); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("mt-textpreview", () => { fill(); api && api.set("none"); });
  document.fonts.ready.then(() => api && api.set("all"));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = -1, seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(box);
  setTimeout(() => setInterval(() => { if (document.hidden || !seen) return; i = (i + 1) % 3; dots.forEach((d, k) => d.classList.toggle("is-on", k === i)); api && api.pass(i + 1); }, 2600), 1800);
})();
