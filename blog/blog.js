/* blog.js: shared behaviour for /blog/ pages. Vanilla, no dependencies, loaded with defer.
 *
 *  1. Steppers: <figure class="fig steps" data-step="1"> with an <ol class="step-list">
 *     (one <li> per step) and a .step-controls block (Back, .step-count, Next).
 *     Back/Next buttons and the left and right arrow keys change data-step; the shown step
 *     is announced in a polite live region. Each change fires
 *       figure.addEventListener("stepchange", e => e.detail.step, e.detail.total)
 *     so a post can drive its own figure (a slider shown on the last step, a ported timeline).
 *  2. Draw on entry: <figure class="fig fig-enter">. When 40% of it is visible, blog.js adds
 *     .in-view once and fires "figenter" on it. A <button class="replay"> inside replays it
 *     (fires "figreplay" first). Under reduced motion it is in view from the start.
 *
 *  Everything a figure shows also exists as text in the page, and with JS off each figure
 *  shows its first or final state and the full list of steps.
 */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("blog-js");
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ---------------------------------------------------------------- 1. Steppers */
  each(document.querySelectorAll("figure.steps"), function (fig) {
    var items = fig.querySelectorAll(".step-list > li");
    var total = items.length;
    if (!total) return;
    var count = fig.querySelector(".step-count");
    var back = fig.querySelector('[data-dir="-1"]');
    var next = fig.querySelector('[data-dir="1"]');

    // One live region per figure; the list itself is not live, so a screen reader hears only
    // the step that changed.
    var live = document.createElement("p");
    live.className = "vh";
    live.setAttribute("aria-live", "polite");
    fig.appendChild(live);

    function current() { return Number(fig.getAttribute("data-step")) || 1; }
    function setDisabled(btn, off) {
      if (!btn) return;
      btn.setAttribute("aria-disabled", off ? "true" : "false");
    }
    function show(n, announce) {
      n = Math.max(1, Math.min(total, n));
      fig.setAttribute("data-step", String(n));
      each(items, function (li, i) { li.classList.toggle("is-current", i === n - 1); });
      if (count) count.textContent = n + " of " + total;
      setDisabled(back, n === 1);
      setDisabled(next, n === total);
      if (announce) live.textContent = "Step " + n + " of " + total + ". " + items[n - 1].textContent.replace(/\s+/g, " ").trim();
      var ev;
      try { ev = new CustomEvent("stepchange", { detail: { step: n, total: total } }); }
      catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("stepchange", false, false, { step: n, total: total }); }
      fig.dispatchEvent(ev);
    }
    function go(d) {
      var n = current() + d;
      if (n < 1 || n > total) return;
      show(n, true);
    }
    each([back, next], function (btn) {
      if (!btn) return;
      btn.addEventListener("click", function () {
        if (btn.getAttribute("aria-disabled") === "true") return;
        go(Number(btn.getAttribute("data-dir")));
      });
    });
    fig.addEventListener("keydown", function (e) {
      if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { go(1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); }
    });
    show(current(), false);
  });

  /* ------------------------------------------------------------ 2. Draw on entry */
  var enter = document.querySelectorAll("figure.fig-enter");
  function fire(el, name) {
    var ev;
    try { ev = new CustomEvent(name); } catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent(name, false, false, null); }
    el.dispatchEvent(ev);
  }
  function inView(el) {
    if (el.classList.contains("in-view")) return;
    el.classList.add("in-view");
    fire(el, "figenter");
  }
  if (reduce.matches || !("IntersectionObserver" in window)) {
    each(enter, inView);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { inView(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    each(enter, function (el) { io.observe(el); });
  }
  each(enter, function (el) {
    var r = el.querySelector(".replay");
    if (!r) return;
    r.addEventListener("click", function () {
      fire(el, "figreplay");
      el.classList.remove("in-view");
      void el.offsetWidth; // restart the transitions from their start state
      inView(el);
    });
  });
})();
