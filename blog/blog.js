/* blog.js: common behaviour for /blog/ pages. Vanilla, no dependencies, loaded with defer.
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

/* ==========================================================================
   Timelines, the scroll-stepped figure, the contents rail and source markers
   (the article layout with a masthead and a hero plate).

   A figure's motion is a function of time, render(t), with no library.
   Technique adapted from animation-skills 1.2.0 (hairline steps, one travelling dot, a ring
   on landing; lines that grow with a dot riding the tip).
   MIT License, Copyright (c) 2026 Artem Novitckii.

   The markup is the final frame, so JS off, reduced motion and print show the finished figure.
   An element animates through data-a="op start dur [args]; op start dur ...":
     draw  the stroke draws on (the element needs pathLength="1")
     fade  opacity from a to b (default 0 to 1)
     pop   fades in from 86% scale        rise  fades in from dy px below (default 12)
     move  translates along points "x,y x,y ..."   hop  the same in arcs of height h: "h x,y ..."
     ring  a circle grows from r0 to r1 and fades out
   A text element with data-seq="t=text|t=text" shows the text whose time has come.
     <figure class="tl" data-end="s" data-play="load">   plays once on load, .tl-replay replays
     <figure class="tl" data-end="s" data-play="enter">  plays once when 35% of it is in view
     <figure class="tl scrolly" data-steps="t1,t2,...">  step n holds the frame at tn; the step
        whose text crosses the lower part of the screen is shown, and Back and Next scroll to it
   ========================================================================== */
(function () {
  "use strict";
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var out3 = function (x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
  var inOut = function (x) { x = clamp(x); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
  var PROPS = { draw: ["dash"], fade: ["o"], pop: ["o", "tr"], rise: ["o", "tr"], move: ["at"], hop: ["at"], ring: ["o", "r"] };

  function pts(list) { return list.map(function (s) { var p = s.split(","); return [+p[0], +p[1]]; }); }
  function along(points, e, h) {
    var n = points.length - 1;
    if (n < 1) return points[0];
    var f = e * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = points[i], b = points[i + 1];
    var x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
    if (h) y -= h * 4 * k * (1 - k);
    return [x, y];
  }
  function value(o, p) {
    var e = out3(p), r = {};
    switch (o.op) {
      case "draw": r.dash = 1 - e; break;
      case "fade":
        var a = o.args.length ? +o.args[0] : 0, b = o.args.length > 1 ? +o.args[1] : 1;
        r.o = a + (b - a) * e; break;
      case "pop": r.o = e; r.tr = "scale(" + (0.86 + 0.14 * e) + ")"; break;
      case "rise": r.o = e; r.tr = "translate(0px," + (+(o.args[0] || 12)) * (1 - e) + "px)"; break;
      case "move": r.at = along(o.pts, inOut(p), 0); break;
      case "hop": r.at = along(o.pts, clamp(p), o.h); break;
      case "ring": r.r = +o.args[0] + (+o.args[1] - +o.args[0]) * e; r.o = p <= 0 || p >= 1 ? 0 : 0.75 * (1 - e); break;
    }
    return r;
  }

  function Timeline(fig) {
    var items = [], seqs = [], raf = 0, end = +fig.getAttribute("data-end") || 3;
    each(fig.querySelectorAll("[data-a]"), function (el) {
      var byProp = {};
      el.getAttribute("data-a").split(";").map(function (s) {
        var p = s.trim().split(/\s+/), o = { op: p[0], t0: +p[1], d: Math.max(+p[2], 0.001), args: p.slice(3) };
        if (o.op === "move") o.pts = pts(o.args);
        if (o.op === "hop") { o.h = +o.args[0]; o.pts = pts(o.args.slice(1)); }
        return o;
      }).sort(function (a, b) { return a.t0 - b.t0; }).forEach(function (o) {
        (PROPS[o.op] || []).forEach(function (pr) { (byProp[pr] = byProp[pr] || []).push(o); });
      });
      items.push({ el: el, byProp: byProp });
    });
    each(fig.querySelectorAll("[data-seq]"), function (el) {
      seqs.push({ el: el, steps: el.getAttribute("data-seq").split("|").map(function (s) {
        var i = s.indexOf("="); return [+s.slice(0, i), s.slice(i + 1)];
      }) });
    });
    function render(t) {
      items.forEach(function (it) {
        var out = {}, pr, list, o, i;
        for (pr in it.byProp) {
          list = it.byProp[pr]; o = list[0];
          for (i = 0; i < list.length; i++) if (list[i].t0 <= t) o = list[i];
          out[pr] = value(o, (t - o.t0) / o.d)[pr];
        }
        var st = it.el.style;
        if ("o" in out) st.opacity = out.o;
        if ("tr" in out) st.transform = out.tr;
        if ("dash" in out) st.strokeDashoffset = out.dash;
        if ("r" in out) it.el.setAttribute("r", out.r);
        if ("at" in out) it.el.setAttribute("transform", "translate(" + out.at[0] + " " + out.at[1] + ")");
      });
      seqs.forEach(function (s) {
        var txt = s.steps[0][1];
        s.steps.forEach(function (st) { if (st[0] <= t) txt = st[1]; });
        if (s.el.textContent !== txt) s.el.textContent = txt;
      });
    }
    function seek(t) { cancelAnimationFrame(raf); raf = 0; render(t); }
    function play(from, to) {
      from = from || 0; to = to == null ? end : to;
      cancelAnimationFrame(raf);
      var start = 0;
      render(from);
      raf = requestAnimationFrame(function frame(now) {
        if (!start) start = now;
        var t = from + (now - start) / 1000;
        render(Math.min(t, to));
        raf = t < to ? requestAnimationFrame(frame) : 0;
      });
    }
    this.seek = seek; this.play = play; this.end = end;
  }

  var canWatch = "IntersectionObserver" in window;

  /* ------------------------------------------- figures that play on load or on entry */
  each(document.querySelectorAll("figure.tl[data-play]"), function (fig) {
    if (reduce.matches) return;                      /* the markup already shows the final frame */
    var tl = new Timeline(fig), mode = fig.getAttribute("data-play");
    fig.classList.add("tl-on");
    var btn = fig.querySelector(".tl-replay");
    if (btn) btn.addEventListener("click", function () { tl.play(); });
    if (mode === "load" || !canWatch) { tl.play(); return; }
    fig.classList.add("tl-wait");                    /* the final frame, faint, until it plays */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(fig); fig.classList.remove("tl-wait"); tl.play();
      });
    }, { threshold: 0.35 });
    io.observe(fig);
  });

  /* ------------------------------------------------------- the scroll-stepped figure */
  each(document.querySelectorAll("figure.scrolly"), function (fig) {
    var items = fig.querySelectorAll(".scrolly__steps > li"), total = items.length;
    var T = [0].concat((fig.getAttribute("data-steps") || "").split(",").map(Number));
    if (!total) return;
    /* With data-steps the figure is a timeline; without, its own CSS and script draw each step
       from the data-step attribute and the stepchange event. */
    var tl = T.length === total + 1 ? new Timeline(fig) : null, cur = 0;
    var count = fig.querySelector(".step-count"), back = fig.querySelector('[data-dir="-1"]'), next = fig.querySelector('[data-dir="1"]');
    var live = document.createElement("p");
    live.className = "vh"; live.setAttribute("aria-live", "polite"); fig.appendChild(live);
    /* Pinned and following the scroll only when the step text stays readable: on a wide screen
       the steps run beside the figure; otherwise the figure pins above them if at least 220 px
       of text is left under it. Failing both, it shows one step at a time with Back and Next. */
    var ctl = fig.querySelector(".step-controls2");
    var box = fig.querySelector(".scrolly__fig"), vh = window.innerHeight, pinned = false, side = false;
    fig.classList.add("tl-on");
    if (canWatch && window.matchMedia && window.matchMedia("(min-width: 1200px)").matches) {
      fig.classList.add("is-side");
      side = pinned = box.offsetHeight <= vh - 92;
      if (!side) fig.classList.remove("is-side");
    }
    if (canWatch && !side) pinned = vh - 68 - box.offsetHeight >= 220;
    fig.classList.add(pinned ? "is-live" : "is-static");
    if (tl) tl.seek(T[1]);
    function show(n, said) {
      if (n === cur || n < 1 || n > total) return;
      var prev = cur; cur = n;
      each(items, function (li, i) { li.classList.toggle("is-current", i === n - 1); });
      if (count) count.textContent = n + " of " + total;
      if (back) back.setAttribute("aria-disabled", n === 1 ? "true" : "false");
      if (next) next.setAttribute("aria-disabled", n === total ? "true" : "false");
      fig.setAttribute("data-step", String(n));
      if (tl) { if (n === prev + 1 && !reduce.matches) tl.play(T[n - 1], T[n]); else tl.seek(T[n]); }
      fig.dispatchEvent(new CustomEvent("stepchange", { detail: { step: n, total: total } }));
      if (!pinned && ctl) fig.style.setProperty("--ctl-h", ctl.offsetHeight + "px");
      if (said) live.textContent = "Step " + n + " of " + total + ". " + items[n - 1].textContent.replace(/\s+/g, " ").trim();
    }
    function go(d) {
      var n = (cur || 1) + d;
      if (n < 1 || n > total) return;
      if (canWatch && pinned) {
        var r = items[n - 1].getBoundingClientRect();
        window.scrollTo({ top: window.pageYOffset + r.top - window.innerHeight * (side ? 0.36 : 0.76), behavior: reduce.matches ? "auto" : "smooth" });
      }
      show(n, true);
    }
    each([back, next], function (b) {
      if (b) b.addEventListener("click", function () { if (b.getAttribute("aria-disabled") !== "true") go(+b.getAttribute("data-dir")); });
    });
    if (!canWatch || !pinned) { show(1); return; }
    /* A step is current while its text is in the band below, or beside, the pinned figure. */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) show(Array.prototype.indexOf.call(items, en.target) + 1);
      });
    }, { rootMargin: side ? "-30% 0px -50% 0px" : "-72% 0px -8% 0px" });
    each(items, function (li) { io.observe(li); });
    var first = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting && !cur) show(1); });
    }, { threshold: 0.3 });
    first.observe(fig.querySelector(".scrolly__fig"));
  });

  /* -------------------------------------------- the contents rail and its sliding mark */
  var rail = document.querySelector(".rail2");
  if (rail) {
    var links = rail.querySelectorAll("a[href^='#']"), mark = rail.querySelector(".rail2__mark"), heads = [];
    each(links, function (a) { var h = document.getElementById(a.getAttribute("href").slice(1)); if (h) heads.push(h); });
    var setCurrent = function (id) {
      each(links, function (a) {
        var on = a.getAttribute("href") === "#" + id;
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        if (on && mark) { mark.style.transform = "translateY(" + a.offsetTop + "px)"; mark.style.height = a.offsetHeight + "px"; }
      });
      if (!id && mark) mark.style.height = "0";
    };
    var tick = 0, lastId = null;
    var update = function () {
      tick = 0;
      var id = null, line = window.innerHeight * 0.35;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top < line) id = h.id; });
      if (id !== lastId) { lastId = id; setCurrent(id); }
    };
    window.addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ------------------------- a source lights while a sentence that cites it is on screen */
  if (canWatch) {
    var lit = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var src = document.getElementById(en.target.getAttribute("href").slice(1));
        en.target.classList.toggle("is-lit", en.isIntersecting);
        if (src) src.classList.toggle("is-lit", en.isIntersecting);
      });
    }, { rootMargin: "-25% 0px -35% 0px" });
    each(document.querySelectorAll(".col2 a.cite[href^='#src-']"), function (a) { lit.observe(a); });
  }
})();
