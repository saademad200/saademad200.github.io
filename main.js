/* =============================================================================
   Syed Saad Hasan Emad — main.js
   Vanilla, no dependencies. Enhancements only; the page is fully usable without.
     1. Theme toggle (localStorage, aria-pressed, system default)
     2. Mobile menu
     3. Nav active-section tick (IntersectionObserver)
     4. Scroll-in reveals + confidence bars
     5. Hero "Calibration Field" canvas (deferred, IO/visibility-paused,
        reduced-motion → single settled frame)
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED = window.matchMedia &&
                matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------------------------------------- 1. THEME */
  var root = document.documentElement;
  var toggles = [document.getElementById("themeToggle"),
                 document.getElementById("themeToggleFooter")].filter(Boolean);

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function syncToggles() {
    var isLight = currentTheme() === "light";
    toggles.forEach(function (b) {
      // aria-pressed reflects "light theme is on"; label states the action.
      b.setAttribute("aria-pressed", isLight ? "true" : "false");
      var next = isLight ? "dark" : "light";
      b.setAttribute("aria-label", "Switch to " + next + " theme");
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isLight ? "#FBFAF8" : "#0A0C10");
  }
  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch (e) { /* ignore */ }
    syncToggles();
    if (field) field.retheme();   // re-read canvas colours on theme change
  }
  toggles.forEach(function (b) {
    b.addEventListener("click", function () {
      setTheme(currentTheme() === "light" ? "dark" : "light");
    });
  });
  syncToggles();

  /* ----------------------------------------------------------- 2. MOBILE MENU */
  // The CSS reveal targets .nav__links (#navPanel); toggle the class on that
  // SAME element (the button's aria-controls also points at it) so the panel
  // actually opens below 768px.
  var menuBtn = document.getElementById("menuBtn");
  var navPanel = document.getElementById("navPanel");
  if (menuBtn && navPanel) {
    var panelLinks = function () {
      return Array.prototype.slice.call(navPanel.querySelectorAll("a[href]"));
    };
    var menuOpen = function () { return navPanel.classList.contains("is-open"); };

    var closeMenu = function (returnFocus) {
      navPanel.classList.remove("is-open");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      menuBtn.textContent = "menu";
      if (returnFocus) menuBtn.focus();
    };
    var openMenu = function () {
      navPanel.classList.add("is-open");
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.setAttribute("aria-label", "Close menu");
      menuBtn.textContent = "close";
      var links = panelLinks();            // move focus to the first nav link
      // Defer two frames: past the click's default focus fixup (which lands ~1
      // frame later and would otherwise keep focus on the button) and past the
      // panel's visibility flip, so the focus reliably moves into the sheet.
      if (links[0]) requestAnimationFrame(function () {
        requestAnimationFrame(function () { links[0].focus(); });
      });
    };

    menuBtn.addEventListener("click", function () {
      menuOpen() ? closeMenu(false) : openMenu();
    });

    // Choosing a destination closes the sheet; the anchor jump proceeds.
    navPanel.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu(false);
    });

    // Escape returns focus to the button; Tab is trapped while the sheet is open.
    document.addEventListener("keydown", function (e) {
      if (!menuOpen()) return;
      if (e.key === "Escape") { closeMenu(true); return; }
      if (e.key === "Tab") {
        var links = panelLinks();
        if (!links.length) return;
        var first = links[0], last = links[links.length - 1];
        var active = document.activeElement;
        if (e.shiftKey && (active === first || active === menuBtn)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault(); first.focus();
        }
      }
    });

    // Outside click (pointerdown) closes the sheet.
    document.addEventListener("pointerdown", function (e) {
      if (!menuOpen()) return;
      if (navPanel.contains(e.target) || menuBtn.contains(e.target)) return;
      closeMenu(false);
    });
  }

  /* --------------------------------------------------- 3. NAV ACTIVE TICK */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__link"));
  var tick = document.getElementById("navTick");
  var linkFor = {};
  navLinks.forEach(function (a) { linkFor[a.getAttribute("data-nav")] = a; });

  function moveTick(link) {
    if (!tick || !link) return;
    // Only meaningful when links are laid out in a row (desktop nav).
    if (getComputedStyle(tick).display === "none") { tick.style.opacity = "0"; return; }
    tick.style.width = link.offsetWidth + "px";
    tick.style.left = link.offsetLeft + "px";
    tick.style.opacity = "1";
  }
  function setActive(id) {
    navLinks.forEach(function (a) {
      var on = a.getAttribute("data-nav") === id;
      a.setAttribute("aria-current", on ? "true" : "false");
    });
    moveTick(linkFor[id]);
  }

  var navSections = ["about", "experience", "work", "research", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && navSections.length) {
    var visible = {};
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.intersectionRatio; });
      // Choose the most-visible tracked section.
      var best = null, bestR = 0;
      navSections.forEach(function (s) {
        var r = visible[s.id] || 0;
        if (r > bestR) { bestR = r; best = s.id; }
      });
      if (best) setActive(best);
    }, { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] });
    navSections.forEach(function (s) { navIO.observe(s); });
  }
  // Throttle to one reflow-read per frame — moveTick reads offsetWidth/offsetLeft.
  var tickResizeRaf = 0;
  window.addEventListener("resize", function () {
    if (tickResizeRaf) return;
    tickResizeRaf = requestAnimationFrame(function () {
      tickResizeRaf = 0;
      var cur = document.querySelector('.nav__link[aria-current="true"]');
      if (cur) moveTick(cur);
    });
  });

  /* ------------------------------------------- 4. REVEALS + CONFIDENCE BARS */
  var revealEls = document.querySelectorAll(
    ".section__kicker, .section__body > .h1, .section__tagline, .prose, .readouts, .timeline, " +
    ".cards, .repos, .pub, .matrix, .credentials, .achievements, .contact__grid");
  Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("reveal"); });

  if (REDUCED || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("is-in"); });
    document.querySelectorAll(".conf").forEach(function (c) { c.classList.add("is-filled"); });
  } else {
    var revIO = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        // Small stagger so kicker → heading → body settle in sequence.
        var sibs = el.parentNode ? el.parentNode.children : [el];
        var idx = Array.prototype.indexOf.call(sibs, el);
        el.style.transitionDelay = Math.min(idx, 4) * 60 + "ms";
        el.classList.add("is-in");
        var bar = el.querySelector ? el.querySelector(".conf") : null;
        if (bar) bar.classList.add("is-filled");
        obs.unobserve(el);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
    Array.prototype.forEach.call(revealEls, function (el) { revIO.observe(el); });
  }

  /* --------------------------------------------------------- year in footer */
  var yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ================================================================
     5. CALIBRATION FIELD  —  uncertain (cool, jittering) resolves to
        confident (crisp amber) on a measurement lattice.
     ================================================================ */
  var field = null;

  function CalibrationField(canvas) {
    var ctx = canvas.getContext("2d", { alpha: true });
    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, cell = 34 * DPR;
    var pts = [], anchors = [];
    var colUnc = [58, 70, 88], colAcc = [255, 184, 77], colRing = "rgba(255,184,77,.35)";
    var colLine = "rgba(35,40,51,1)", isLight = false;
    var gCols = 0, gRows = 0, gStepX = 0, gStepY = 0;   // graticule geometry (from layout)
    var INTRO = 2400, RESOLVE = 900, PERM_PERIOD = 7.0; // ms · ms · seconds
    var t0 = 0, raf = 0, running = false, lastDraw = 0, settledDrawn = false;
    var mouse = { x: -9999, y: -9999, on: false };

    function readColors() {
      var cs = getComputedStyle(document.documentElement);
      isLight = document.documentElement.getAttribute("data-theme") === "light";
      colUnc = parseColor(cs.getPropertyValue("--uncertain")) || colUnc;
      colAcc = parseColor(cs.getPropertyValue("--accent-graphic")) ||
               parseColor(cs.getPropertyValue("--accent")) || colAcc;
      var line = cs.getPropertyValue("--accent-line").trim();
      colRing = line || colRing;
      colLine = cs.getPropertyValue("--line").trim() || colLine;
    }
    // Accepts #rrggbb / #rgb; returns [r,g,b].
    function parseColor(v) {
      v = (v || "").trim();
      if (v[0] === "#") {
        if (v.length === 4) v = "#" + v[1]+v[1] + v[2]+v[2] + v[3]+v[3];
        if (v.length >= 7) return [parseInt(v.slice(1,3),16),
                                    parseInt(v.slice(3,5),16),
                                    parseInt(v.slice(5,7),16)];
      }
      var m = v.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : null;
    }
    function ease(x) {                        // cubic-bezier(.22,1,.36,1) approx
      return 1 - Math.pow(1 - x, 3);
    }
    function rand(a, b) { return a + Math.random() * (b - a); }

    function pointCount() {
      var area = W * H / (DPR * DPR);          // in CSS px²
      var isPhone = window.innerWidth < 700;
      return Math.min(isPhone ? 380 : 920, Math.floor(area / 1650));
    }

    // Density model: boost a ring around the portrait, exclude his silhouette.
    function zones() {
      var wide = window.innerWidth >= 1024;
      // Portrait sits right on desktop; top-right banner on smaller screens.
      var cx = wide ? W * 0.80 : W * 0.78;
      var cy = wide ? H * 0.56 : H * 0.42;
      return {
        cx: cx, cy: cy,
        bx: wide ? W * 0.20 : W * 0.16, by: wide ? H * 0.40 : H * 0.28, // boost radii
        sx: wide ? W * 0.10 : W * 0.09, sy: wide ? H * 0.30 : H * 0.20  // silhouette radii
      };
    }

    function layout() {
      W = canvas.width; H = canvas.height;
      var z = zones();
      var cols = Math.max(2, Math.round(W / cell));
      var rows = Math.max(2, Math.round(H / cell));
      var stepX = W / cols, stepY = H / rows;
      gCols = cols; gRows = rows; gStepX = stepX; gStepY = stepY;   // graticule aligns to lattice

      // Build weighted lattice nodes.
      var nodes = [];
      for (var r = 0; r <= rows; r++) {
        for (var c = 0; c <= cols; c++) {
          var gx = c * stepX, gy = r * stepY;
          // exclude nodes inside the silhouette ellipse
          var ds = Math.pow((gx - z.cx) / z.sx, 2) + Math.pow((gy - z.cy) / z.sy, 2);
          if (ds < 1) continue;
          // density boost near portrait (gaussian on the boost ellipse) — stronger,
          // so amber visibly gathers around his silhouette
          var db = Math.pow((gx - z.cx) / z.bx, 2) + Math.pow((gy - z.cy) / z.by, 2);
          var w = 1 + 3.6 * Math.exp(-db);
          nodes.push({ x: gx, y: gy, w: w });
        }
      }
      if (!nodes.length) return;

      var N = Math.min(pointCount(), nodes.length * 3);
      var totalW = nodes.reduce(function (s, n) { return s + n.w; }, 0);

      pts = []; anchors = [];
      for (var i = 0; i < N; i++) {
        // weighted pick
        var pick = Math.random() * totalW, acc = 0, node = nodes[0];
        for (var k = 0; k < nodes.length; k++) { acc += nodes[k].w; if (acc >= pick) { node = nodes[k]; break; } }
        // jitter kept ≤15% of the cell so the ordered lattice stays perceptible
        var jx = rand(-stepX * 0.14, stepX * 0.14);
        var jy = rand(-stepY * 0.14, stepY * 0.14);
        var tx = node.x + jx, ty = node.y + jy;
        // proximity to the portrait cluster: 1 at its centre → ~0 far away
        var near = Math.exp(-(Math.pow((tx - z.cx) / z.bx, 2) + Math.pow((ty - z.cy) / z.by, 2)));
        var p = {
          tx: tx, ty: ty,                                  // settled target
          sx: tx + rand(-46, 46) * DPR, sy: ty + rand(-46, 46) * DPR, // uncertain origin (tighter)
          jit: rand(2, 6) * DPR,                           // jitter amplitude (uncertain)
          rp: Math.random(),                               // per-point phase
          size: rand(1.9, 3.0) * DPR + near * 0.6 * DPR,   // portrait points a touch larger
          near: near,
          delay: 0, aStart: -1, aDur: 0,                   // ambient re-resolve window
          anchor: false, perm: false
        };
        // resolve delay follows a left→right wave sweep
        p.delay = (tx / W) * (INTRO - RESOLVE);
        pts.push(p);
      }

      // ~17% never lock: they keep cycling cool ↔ amber so the uncertainty
      // survives past the intro. Bias them toward the portrait cluster so the
      // "confidence gathering" beat reads around his silhouette.
      var permTarget = Math.round(pts.length * 0.17);
      pts.forEach(function (p) { p._score = p.near + Math.random() * 0.55; });
      pts.slice().sort(function (a, b) { return b._score - a._score; })
         .slice(0, permTarget).forEach(function (p) { p.perm = true; });

      // Anchors just off the shoulder get contracting confidence rings.
      var cand = pts.filter(function (p) {
        return !p.perm && p.tx < z.cx && p.tx > z.cx - z.bx && Math.abs(p.ty - z.cy) < z.by * 0.6;
      });
      for (var a = 0; a < cand.length && anchors.length < 8; a += Math.max(1, Math.floor(cand.length / 8))) {
        cand[a].anchor = true; anchors.push(cand[a]);
      }
    }

    function confAt(p, elapsed, now) {
      // intro resolve (left→right wave)
      var local = (elapsed - p.delay) / RESOLVE;
      var base = ease(Math.max(0, Math.min(1, local)));
      // permanent oscillators never lock: they breathe cool ↔ amber forever, so
      // the "uncertain vs resolved" contrast persists well past the 2.4s intro.
      if (p.perm) {
        var settleT = p.delay + RESOLVE;
        if (elapsed > settleT) {
          var ph = ((now - t0) * 0.001) / PERM_PERIOD + p.rp;
          var osc = 0.5 - 0.5 * Math.cos(ph * 6.2832);       // 0..1, smooth
          var target = 0.16 + 0.72 * osc;                    // dips to cool, back to amber
          var blend = Math.max(0, Math.min(1, (elapsed - settleT) / 800));
          base = base * (1 - blend) + target * blend;         // ease out of intro, no pop
        }
        return base;
      }
      // ambient dip (post-intro): a brief unsettle that recovers
      if (p.aStart >= 0) {
        var la = (now - p.aStart) / p.aDur;
        if (la >= 1) { p.aStart = -1; }
        else { base *= 1 - 0.55 * Math.sin(Math.PI * la); }
      }
      return base;
    }

    function draw(now) {
      var elapsed = now - t0;
      ctx.clearRect(0, 0, W, H);
      drawGraticule();                       // persistent measurement grid + corner ticks
      var t = now * 0.001;

      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var conf = confAt(p, elapsed, now);
        // position eases from uncertain origin → target
        var x = p.sx + (p.tx - p.sx) * conf;
        var y = p.sy + (p.ty - p.sy) * conf;
        // jitter shrinks with confidence
        var amp = p.jit * (1 - conf);
        if (amp > 0.1) {
          x += Math.sin(t * 2.0 + p.rp * 6.28) * amp;
          y += Math.cos(t * 2.3 + p.rp * 6.28) * amp;
        }
        // colour lerp uncertain → amber
        var r = colUnc[0] + (colAcc[0] - colUnc[0]) * conf;
        var g = colUnc[1] + (colAcc[1] - colUnc[1]) * conf;
        var b = colUnc[2] + (colAcc[2] - colUnc[2]) * conf;
        var size = p.size;
        // lift contrast on paper (light theme) so the field is visible there too
        var alpha = (isLight ? 0.5 : 0.35) + (isLight ? 0.5 : 0.55) * conf;

        // pointer "attention": brighten + grow points near cursor
        if (mouse.on) {
          var dx = x - mouse.x, dy = y - mouse.y;
          var d2 = dx * dx + dy * dy, R = 80 * DPR;
          if (d2 < R * R) {
            var pull = 1 - Math.sqrt(d2) / R;
            size += pull * 1.4 * DPR;
            alpha = Math.min(1, alpha + pull * 0.35);
          }
        }

        ctx.beginPath();
        ctx.fillStyle = "rgba(" + (r|0) + "," + (g|0) + "," + (b|0) + "," + alpha + ")";
        ctx.arc(x, y, size, 0, 6.2832);
        ctx.fill();

        // anchor confidence ring contracts inward as conf → 1
        if (p.anchor && conf > 0.05) {
          var rr = (26 * DPR) * (1 - conf) + 5 * DPR;
          ctx.beginPath();
          ctx.strokeStyle = colRing;
          ctx.lineWidth = 1 * DPR;
          ctx.globalAlpha = 0.7 * conf;
          ctx.arc(p.tx, p.ty, rr, 0, 6.2832);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    // Persistent measurement graticule: a faint always-present grid (rows +
    // cols) plus amber corner axis ticks. Drawn every frame AND in the static
    // settled frame, so the hero reads as an instrument (not scattered dots) and
    // gives the light theme visible structure even where points are faint.
    function drawGraticule() {
      if (!gStepX || !gStepY) return;
      ctx.save();
      ctx.strokeStyle = colLine;
      ctx.lineWidth = Math.max(1, DPR * 0.6);
      ctx.globalAlpha = isLight ? 0.9 : 0.6;
      ctx.beginPath();
      for (var c = 0; c <= gCols; c++) {
        var x = Math.round(c * gStepX) + 0.5;
        ctx.moveTo(x, 0); ctx.lineTo(x, H);
      }
      for (var r = 0; r <= gRows; r++) {
        var y = Math.round(r * gStepY) + 0.5;
        ctx.moveTo(0, y); ctx.lineTo(W, y);
      }
      ctx.stroke();
      ctx.restore();
      drawCornerTicks();
    }

    // L-shaped amber registration ticks bracketing the four field corners.
    function drawCornerTicks() {
      var m = 10 * DPR, len = 20 * DPR;
      ctx.save();
      ctx.strokeStyle = "rgb(" + (colAcc[0] | 0) + "," + (colAcc[1] | 0) + "," + (colAcc[2] | 0) + ")";
      ctx.globalAlpha = isLight ? 0.85 : 0.55;
      ctx.lineWidth = 2 * DPR;
      ctx.beginPath();
      ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);                       // TL
      ctx.moveTo(W - m - len, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + len);           // TR
      ctx.moveTo(m, H - m - len); ctx.lineTo(m, H - m); ctx.lineTo(m + len, H - m);           // BL
      ctx.moveTo(W - m - len, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - len); // BR
      ctx.stroke();
      ctx.restore();
    }

    // static settled frame (reduced-motion, tiny viewports, offscreen wake)
    function renderSettled() {
      var save = t0;
      t0 = performance.now() - (INTRO + RESOLVE + 100);  // force conf = 1 everywhere
      // freeze ambient
      pts.forEach(function (p) { p.aStart = -1; });
      draw(performance.now());
      t0 = save;
      settledDrawn = true;
    }

    // ambient scheduler — keep ≤5% of points re-resolving at once
    var lastAmbient = 0;
    function scheduleAmbient(now) {
      if (now - t0 < INTRO + 400) return;          // wait until settled
      if (now - lastAmbient < 700) return;
      lastAmbient = now;
      var active = 0;
      for (var i = 0; i < pts.length; i++) if (pts[i].aStart >= 0) active++;
      var budget = Math.max(0, Math.floor(pts.length * 0.05) - active);
      for (var n = 0; n < budget; n++) {
        var p = pts[(Math.random() * pts.length) | 0];
        if (!p.perm && p.aStart < 0) { p.aStart = now; p.aDur = 1800; }
      }
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (now - lastDraw < 33) return;             // ~30fps cap
      lastDraw = now;
      scheduleAmbient(now);
      draw(now);
      // Once fully settled with no ambient, we still loop for ambient life,
      // but IO/visibility pausing keeps it cheap.
    }

    function start() {
      if (running || REDUCED) return;
      running = true;
      if (!t0) t0 = performance.now();
      lastDraw = 0;
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);   // recompute on rotation / DPI change
      var rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * DPR));
      canvas.height = Math.max(1, Math.round(rect.height * DPR));
      cell = 34 * DPR;
      layout();
      if (REDUCED || window.innerWidth < 480) { renderSettled(); }
      else if (running) { draw(performance.now()); }
      else { renderSettled(); }                    // paint something immediately
    }

    /* public */
    this.retheme = function () { readColors(); if (!running) renderSettled(); };
    this.init = function () {
      readColors();
      resize();

      // Keep the bitmap correct across rotation / DPI change on EVERY path —
      // including the reduced-motion and tiny-viewport static frames — so a
      // rotate never leaves a stretched bitmap. resize() repaints the correct
      // frame (static or live) itself.
      var rt;
      window.addEventListener("resize", function () {
        clearTimeout(rt); rt = setTimeout(resize, 180);
      });

      if (REDUCED) { renderSettled(); return; }     // one static frame, no rAF
      // Very small viewports: static frame only (perf).
      if (window.innerWidth < 480) { renderSettled(); return; }

      // Pause when hero is offscreen or tab hidden.
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) {
          es[0].isIntersecting ? start() : stop();
        }, { threshold: 0.01 });
        io.observe(canvas);
      } else { start(); }

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop();
        else if (isOnscreen()) start();
      });

      // pointer attention (desktop-ish only; ignore coarse pointers)
      if (!window.matchMedia || !matchMedia("(pointer: coarse)").matches) {
        canvas.addEventListener("pointermove", function (e) {
          var rect = canvas.getBoundingClientRect();
          mouse.x = (e.clientX - rect.left) * DPR;
          mouse.y = (e.clientY - rect.top) * DPR;
          mouse.on = true;
        });
        canvas.addEventListener("pointerleave", function () { mouse.on = false; });
      }
    };

    function isOnscreen() {
      var r = canvas.getBoundingClientRect();
      return r.bottom > 0 && r.top < (window.innerHeight || 0);
    }
  }

  function bootField() {
    var canvas = document.getElementById("heroField");
    if (!canvas) return;
    field = new CalibrationField(canvas);
    field.init();
  }

  // Defer init past first paint so it never blocks the DOM-text LCP.
  if ("requestIdleCallback" in window) {
    requestIdleCallback(bootField, { timeout: 1500 });
  } else {
    window.addEventListener("load", function () { setTimeout(bootField, 60); });
  }
})();
