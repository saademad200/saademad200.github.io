/* =============================================================================
   Syed Saad Hasan Emad: main.js
   Vanilla, no dependencies. Enhancements only; the page works without it.
     1. Theme toggle (a saved choice wins; otherwise follow the OS, live)
     2. Mobile menu
     3. Nav current-section line (IntersectionObserver)
     4. Year in the footer
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------------------------------------- 1. THEME */
  var root = document.documentElement;
  var toggles = [document.getElementById("themeToggle"),
                 document.getElementById("themeToggleFooter")].filter(Boolean);
  var osDark = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  function savedTheme() {
    try {
      var s = localStorage.getItem("theme");
      return s === "light" || s === "dark" ? s : null;
    } catch (e) { return null; }
  }
  function sync() {
    var isLight = currentTheme() === "light";
    toggles.forEach(function (b) {
      // The label states what the button will do.
      b.setAttribute("aria-label", "Switch to " + (isLight ? "dark" : "light") + " theme");
    });
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      metas[i].setAttribute("content", isLight ? "#FBFCFE" : "#111418");
    }
  }
  function apply(theme) {
    root.setAttribute("data-theme", theme);
    sync();
  }
  toggles.forEach(function (b) {
    b.addEventListener("click", function () {
      var next = currentTheme() === "light" ? "dark" : "light";
      try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
      apply(next);
    });
  });
  // With no saved choice, follow the OS when it changes (e.g. at sunset).
  if (osDark) {
    var onOsChange = function (e) { if (!savedTheme()) apply(e.matches ? "dark" : "light"); };
    if (osDark.addEventListener) osDark.addEventListener("change", onOsChange);
    else if (osDark.addListener) osDark.addListener(onOsChange);
  }
  sync();

  /* ----------------------------------------------------------- 2. MOBILE MENU */
  // Below 1024px the links live in a panel (#navPanel) opened by #menuBtn.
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
      menuBtn.textContent = "Menu";
      if (returnFocus) menuBtn.focus();
    };
    var openMenu = function () {
      navPanel.classList.add("is-open");
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.textContent = "Close";
      var links = panelLinks();
      // Two frames: past the click's own focus handling and the panel's
      // visibility change, so focus reliably moves into the panel.
      if (links[0]) requestAnimationFrame(function () {
        requestAnimationFrame(function () { links[0].focus(); });
      });
    };

    menuBtn.addEventListener("click", function () {
      menuOpen() ? closeMenu(false) : openMenu();
    });

    // Choosing a destination closes the panel; the jump still happens.
    navPanel.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu(false);
    });

    // Escape closes and returns focus to the button; Tab stays inside the panel.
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
          e.preventDefault(); menuBtn.focus();
        } else if (!e.shiftKey && active === menuBtn) {
          e.preventDefault(); first.focus();
        }
      }
    });

    // A press outside the panel closes it.
    document.addEventListener("pointerdown", function (e) {
      if (!menuOpen()) return;
      if (navPanel.contains(e.target) || menuBtn.contains(e.target)) return;
      closeMenu(false);
    });

    // Growing past the breakpoint with the panel open: reset it.
    var wide = window.matchMedia ? matchMedia("(min-width: 1024px)") : null;
    if (wide) {
      var onWide = function (e) { if (e.matches && menuOpen()) closeMenu(false); };
      if (wide.addEventListener) wide.addEventListener("change", onWide);
      else if (wide.addListener) wide.addListener(onWide);
    }
  }

  /* --------------------------------------- 3. NAV CURRENT-SECTION LINE */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__link[data-nav]"));
  var tick = document.getElementById("navTick");
  var linkFor = {};
  navLinks.forEach(function (a) { linkFor[a.getAttribute("data-nav")] = a; });

  function moveTick(link) {
    if (!tick) return;
    if (!link) { tick.style.opacity = "0"; return; }
    // Only meaningful when the links sit in a row (wide screens).
    if (getComputedStyle(tick).display === "none") { tick.style.opacity = "0"; return; }
    tick.style.transform = "translateX(" + link.offsetLeft + "px) scaleX(" + link.offsetWidth + ")";
    tick.style.opacity = "1";
  }
  function setActive(id) {
    navLinks.forEach(function (a) {
      if (a.getAttribute("data-nav") === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    moveTick(linkFor[id]);
  }

  var navSections = ["work", "research", "experience", "about", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(function (el) { return el && linkFor[el.id]; });

  if ("IntersectionObserver" in window && navSections.length) {
    var visible = {};
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.intersectionRatio; });
      var best = null, bestR = 0;
      navSections.forEach(function (s) {
        var r = visible[s.id] || 0;
        if (r > bestR) { bestR = r; best = s.id; }
      });
      if (best) setActive(best);
      else setActive(null);
    }, { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] });
    navSections.forEach(function (s) { navIO.observe(s); });
  }
  // One layout read per frame on resize.
  var tickResizeRaf = 0;
  window.addEventListener("resize", function () {
    if (tickResizeRaf) return;
    tickResizeRaf = requestAnimationFrame(function () {
      tickResizeRaf = 0;
      var cur = document.querySelector('.nav__link[aria-current="true"]');
      if (cur) moveTick(cur);
    });
  });

  /* --------------------------------------------------------- 4. YEAR */
  var yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();
})();
