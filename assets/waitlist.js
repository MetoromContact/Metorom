/* Product page: the waiting list and, under it, the purchase request (no payment, only a message). Sends the email to Web3Forms (the same inbox as the footer newsletter),
   with its own subject, and shows the result under the form. The section itself is rendered by the product page. */
(() => {
  "use strict";
  const KEY = "31d04c29-1092-476e-b757-a9bc68aeb89e";
  const COPY = {
    en: { sending: "Joining…", done: "You’re in line. When Ground Sound I is ready to play, you’ll hear it from us first.", invalid: "Not sent yet. Please enter a valid email address.", error: "Not sent yet. Please try again in a moment.",
      buySending: "Sending…", buyDone: "Thank you. We’ll write to you soon with the price and delivery.", buyName: "Not sent yet. Please enter your name." },
    ja: { sending: "送信中…", done: "受付完了。地音Ⅰが鳴らせる日が来たら、まずあなたにお知らせします。", invalid: "まだ送信されていません。正しいメールアドレスを入力してください。", error: "まだ送信されていません。少し時間をおいて、もう一度お試しください。",
      buySending: "送信中…", buyDone: "ありがとうございます。価格とお届けについて、近日中にメールでご連絡します。", buyName: "まだ送信されていません。お名前を入力してください。" },
  };
  const lang = () => ((document.documentElement.lang || "").toLowerCase().startsWith("ja") ? "ja" : "en");
  const txt = (k) => { const pv = window.MTTextPreview && window.MTTextPreview.waitlist && window.MTTextPreview.waitlist(lang()); return (pv && pv[k] != null ? pv[k] : COPY[lang()][k]); };
  // How many people are on the list: the number kept in content/waitlist.json ({"count": 0} hides the line).
  // It is typed in by hand from the real sign-up emails; after joining, the visitor's own page counts them in.
  const countBox = document.querySelector(".sc-waitlist__count"), num = countBox && countBox.querySelector("b"); let people = 0;
  const showCount = (n, from = 0) => {
    if (!countBox || !(n > 0)) return; people = n; countBox.hidden = false;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { num.textContent = n.toLocaleString(); return; }
    let t0 = 0; const step = (t) => { t0 ||= t; const k = Math.min(1, (t - t0) / 900); num.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (countBox) fetch("/content/waitlist.json", { cache: "no-cache" }).then((r) => r.json()).then((j) => {
    const n = Math.floor(+j.count) || 0; if (!(n > 0)) return; countBox.hidden = false; num.textContent = "0";
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); showCount(n); } }).observe(countBox);
  }).catch(() => {});
  document.addEventListener("click", (ev) => { // quantity: 1 to 20
    const op = ev.target.closest && ev.target.closest(".sc-buy__open");
    if (op) { const p = document.getElementById("buy"), on = p.hidden; p.hidden = !on; op.setAttribute("aria-expanded", on); if (on) document.getElementById("buy-name").focus({ preventScroll: true }); return; }
    const b = ev.target.closest && ev.target.closest(".sc-buy__qty button"); if (!b) return;
    const o = b.parentElement.querySelector("output"); o.textContent = Math.max(1, Math.min(20, +o.textContent + +b.dataset.step));
  });
  document.addEventListener("submit", async (ev) => {
    const form = ev.target;
    if (!form.classList || !(form.classList.contains("sc-waitlist__form") || form.classList.contains("sc-buy__form"))) return;
    ev.preventDefault();
    const buy = form.dataset.kind === "buy", box = buy ? form.closest(".sc-buy") : form.closest("section"), msg = box && box.querySelector(".sc-waitlist__msg"), btn = form.querySelector("[type=submit]");
    const name = buy ? form.elements.name.value.trim() : "", qty = buy ? +form.querySelector("output").textContent : 0;
    const email = (form.email.value || "").trim();
    const say = (k, state) => { if (msg) { msg.textContent = txt(k); msg.dataset.state = state; } };
    if (form.botcheck && form.botcheck.checked) return;
    if (buy && !name) { say("buyName", "error"); form.elements.name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("invalid", "error"); form.email.focus(); return; }
    if (form.dataset.busy) return;
    form.dataset.busy = "1"; btn && (btn.disabled = true); say(buy ? "buySending" : "sending", "sending");
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(buy ? { access_key: KEY, subject: `Metorom: Purchase request — ${name}`, from_name: "metorom.com purchase request", name, email, quantity: qty,
          message: `${name} would like to buy ${qty} × Ground Sound I. Reply with the price and delivery. (${lang() === "ja" ? "Japanese" : "English"} product page)` } : { access_key: KEY, subject: "Metorom: Waiting list", from_name: "metorom.com waiting list", email,
          message: `Waiting list sign-up for Ground Sound I (${lang() === "ja" ? "Japanese" : "English"} product page)`, waiting_list: "Ground Sound I" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);
      say(buy ? "buyDone" : "done", "done"); form.reset(); if (buy) form.querySelector("output").textContent = "1"; form.classList.add("is-done"); if (!buy && people) showCount(people + 1, people);
    } catch (e) {
      say("error", "error");
    }
    delete form.dataset.busy; btn && (btn.disabled = false);
  });
})();
