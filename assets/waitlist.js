/* Product page: Join the waiting list. Sends the email to Web3Forms (the same inbox as the footer newsletter),
   with its own subject, and shows the result under the form. The section itself is rendered by the product page. */
(() => {
  "use strict";
  const KEY = "31d04c29-1092-476e-b757-a9bc68aeb89e";
  const COPY = {
    en: { sending: "Joining…", done: "You're on the list. We'll write when Ground Sound I is ready.", invalid: "Please enter a valid email address.", error: "That didn't go through. Please try again in a moment." },
    ja: { sending: "送信中…", done: "登録しました。Ground Sound I の準備が整いましたらご連絡します。", invalid: "正しいメールアドレスを入力してください。", error: "送信できませんでした。少し時間をおいて、もう一度お試しください。" },
  };
  const lang = () => ((document.documentElement.lang || "").toLowerCase().startsWith("ja") ? "ja" : "en");
  const txt = (k) => { const pv = window.MTTextPreview && window.MTTextPreview.waitlist && window.MTTextPreview.waitlist(lang()); return (pv && pv[k] != null ? pv[k] : COPY[lang()][k]); };
  document.addEventListener("submit", async (ev) => {
    const form = ev.target;
    if (!form.classList || !form.classList.contains("sc-waitlist__form")) return;
    ev.preventDefault();
    const box = form.closest(".sc-waitlist"), msg = box && box.querySelector(".sc-waitlist__msg"), sw = form.querySelector(".wl-sw__switch");
    const email = (form.email.value || "").trim();
    const say = (k, state) => { if (msg) { msg.textContent = txt(k); msg.dataset.state = state; } };
    const flip = (on) => { if (sw) { sw.classList.toggle("is-on", on); sw.setAttribute("aria-checked", on ? "true" : "false"); } };
    if (form.botcheck && form.botcheck.checked) return;
    if (form.dataset.busy) return;
    flip(true);                                                        // the switch is flipped on every attempt
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {                 // no valid email: it snaps back off
      say("invalid", "error"); setTimeout(() => flip(false), 380); form.email.focus(); return;
    }
    form.dataset.busy = "1"; sw && sw.classList.add("is-busy"); say("sending", "sending");
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: KEY, subject: "Metorom: Waiting list", from_name: "metorom.com waiting list", email,
          message: `Waiting list sign-up for Ground Sound I (${lang() === "ja" ? "Japanese" : "English"} product page)`, waiting_list: "Ground Sound I" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);
      say("done", "done"); form.reset(); form.classList.add("is-done");  // stays on: green light
    } catch (e) {
      say("error", "error"); flip(false);
    }
    delete form.dataset.busy; sw && sw.classList.remove("is-busy");
  });
})();
