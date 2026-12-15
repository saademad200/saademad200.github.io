/* =============================================================================
   Enquiry form: sends to Web3Forms with fetch, without a page reload.
   Settings (access key, hCaptcha on/off) live in the HTML, in the block marked
   "ENQUIRY FORM SETTINGS". Without JavaScript the form still posts normally.
   ========================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("enquiryForm");
  if (!form || !window.fetch || !window.FormData) return; // plain HTML post instead

  var ENDPOINT = "https://api.web3forms.com/submit";
  var EMAIL = "syedsaadhasanemad2000@gmail.com";
  // Web3Forms' shared hCaptcha sitekey for free plans (from its hCaptcha docs).
  var HCAPTCHA_SITEKEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";

  var statusEl = document.getElementById("enquiryStatus");
  var submitBtn = document.getElementById("enquirySubmit");
  var submitLabel = submitBtn ? submitBtn.querySelector(".enquiry__submit-label") : null;
  var useCaptcha = form.getAttribute("data-hcaptcha") === "on";
  var sending = false;

  // The key lives only in the HTML. While it is still the placeholder (it ends in
  // "_KEY_HERE"), the CSS shows the "Email me at" line instead of the form; the class
  // below does the same for browsers without :has(). Nothing else runs.
  function keyMissing() {
    var el = form.elements.access_key;
    var key = el ? String(el.value || "").trim() : "";
    return !key || /_KEY_HERE$/.test(key);
  }
  if (keyMissing()) {
    var section = document.getElementById("enquiry");
    if (section) section.classList.add("is-unset");
    return;
  }

  form.noValidate = true; // our own inline messages replace the browser bubbles

  /* ------------------------------------------------------------ validation */
  var checks = {
    name: function (v) { return v ? "" : "Please enter your name."; },
    email: function (v, el) {
      if (!v) return "Please enter your email address, so I can reply.";
      if (el.validity && el.validity.typeMismatch) {
        return "That email address doesn't look right. Please check it.";
      }
      return "";
    },
    need: function (v) { return v ? "" : "Please choose what you need."; },
    message: function (v) {
      if (!v) return "Please tell me a little about what you need.";
      if (v.length < 10) return "Please add a little more detail.";
      return "";
    }
  };

  function errorFor(el) { return document.getElementById(el.id + "-err"); }

  function validateField(el) {
    var check = checks[el.name];
    if (!check) return true;
    var msg = check(String(el.value || "").trim(), el);
    var err = errorFor(el);
    if (msg) {
      el.setAttribute("aria-invalid", "true");
      if (err) err.textContent = msg;
      return false;
    }
    el.removeAttribute("aria-invalid");
    if (err) err.textContent = "";
    return true;
  }

  function validateAll() {
    var firstBad = null;
    Object.keys(checks).forEach(function (name) {
      var el = form.elements[name];
      if (el && !validateField(el) && !firstBad) firstBad = el;
    });
    return firstBad;
  }

  // Re-check a field once the person has started fixing it (not before).
  form.addEventListener("input", function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute("aria-invalid") === "true") validateField(el);
  });
  form.addEventListener("change", function (e) {
    var el = e.target;
    if (el && el.tagName === "SELECT" && el.getAttribute("aria-invalid") === "true") validateField(el);
  });

  /* ---------------------------------------------------------------- status */
  function emailLink() {
    var a = document.createElement("a");
    a.className = "link";
    a.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Enquiry from your website");
    a.textContent = EMAIL;
    return a;
  }

  // parts: strings and nodes, appended in order (never innerHTML).
  function setStatus(kind, lead, parts) {
    if (!statusEl) return;
    statusEl.className = "enquiry__status" + (kind ? " is-" + kind : "");
    statusEl.textContent = "";
    if (lead) {
      var strong = document.createElement("strong");
      strong.textContent = lead;
      statusEl.appendChild(strong);
      statusEl.appendChild(document.createTextNode(" "));
    }
    (parts || []).forEach(function (p) {
      statusEl.appendChild(typeof p === "string" ? document.createTextNode(p) : p);
    });
  }

  function focusStatus() {
    if (!statusEl) return;
    try { statusEl.focus({ preventScroll: false }); } catch (e) { statusEl.focus(); }
  }

  function setSending(on) {
    sending = on;
    if (!submitBtn) return;
    submitBtn.disabled = on;
    form.setAttribute("aria-busy", on ? "true" : "false");
    if (submitLabel) submitLabel.textContent = on ? "Sending\u2026" : "Send enquiry";
  }

  /* --------------------------------------------------------------- hCaptcha */
  if (useCaptcha) {
    var slot = document.getElementById("enquiryCaptcha");
    if (slot) {
      var box = document.createElement("div");
      box.className = "h-captcha";
      box.setAttribute("data-sitekey", HCAPTCHA_SITEKEY);
      box.setAttribute("data-theme",
        document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
      slot.appendChild(box);
      var s = document.createElement("script");
      s.src = "https://js.hcaptcha.com/1/api.js?recaptchacompat=off";
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }
  }

  function captchaToken() {
    var t = form.querySelector('[name="h-captcha-response"]');
    return t ? String(t.value || "") : "";
  }
  function resetCaptcha() {
    if (useCaptcha && window.hcaptcha && typeof window.hcaptcha.reset === "function") {
      try { window.hcaptcha.reset(); } catch (e) { /* ignore */ }
    }
  }

  /* ---------------------------------------------------------------- submit */
  function payload() {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      if (typeof value === "string") data[key] = value.trim();
    });
    // A subject that says what the enquiry is about, for the inbox.
    if (data.need) data.subject = "Website enquiry: " + data.need;
    return data;
  }

  function showSent() {
    form.reset();
    setStatus("success", "Thanks, your message has been sent.",
      ["I'll reply by email to the address you gave."]);
    focusStatus();
  }

  // The service's own error text is for debugging, not for the visitor.
  function showFailed(detail) {
    if (detail && window.console && console.warn) console.warn("Enquiry form: " + detail);
    setStatus("error", "Sorry, your message didn't send.",
      ["Please try again in a minute, or email me at ", emailLink(), "."]);
    focusStatus();
  }

  // No connection: the message stays in the form, so say so.
  function showOffline() {
    setStatus("error", "You seem to be offline.",
      ["Your message is still in the form. Send it again when you're back online, or email me at ",
       emailLink(), "."]);
    focusStatus();
  }
  function isOffline() { return navigator.onLine === false; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;

    var firstBad = validateAll();
    if (firstBad) {
      setStatus("error", "Please check the form.", ["Some fields need a fix before it can be sent."]);
      firstBad.focus();
      return;
    }

    // Honeypot ticked: a bot. Look like success, send nothing.
    if (form.elements.botcheck && form.elements.botcheck.checked) { showSent(); return; }

    if (keyMissing()) {
      setStatus("error", "This form isn't connected yet.",
        ["Please email me at ", emailLink(), " instead."]);
      focusStatus();
      return;
    }

    if (useCaptcha && !captchaToken()) {
      setStatus("error", "One more step.", ["Please complete the captcha check, then send again."]);
      focusStatus();
      return;
    }

    if (isOffline()) { showOffline(); return; }

    setSending(true);
    setStatus("", "", ["Sending your message\u2026"]);

    var controller = ("AbortController" in window) ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : 0;

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload()),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          return { ok: res.ok, json: json || {} };
        });
      })
      .then(function (r) {
        if (r.ok && r.json.success !== false) showSent();
        else showFailed(typeof r.json.message === "string" ? r.json.message : "");
      })
      .catch(function () { if (isOffline()) showOffline(); else showFailed(""); })
      .then(function () {
        if (timer) clearTimeout(timer);
        setSending(false);
        resetCaptcha();
      });
  });
})();
