/* Shared Controlled Velocity × Enterprise JS Engine:
   - Day / Night theme switcher synced with XL.theme (zero-flash)
   - rAF scroll engine: multi-spectrum laser rail, [data-parallax], 3D .pw tilt, sticky header, #funnel-dock
   - Live 3-pane Product Window (.pw) autonomous agent bug-fix replay
   - 3-zone Optical Prism stage switcher (.arch-stage)
   - Smooth mega-menus, mobile drawer, sliding WAI-ARIA tabs, [data-reveal] observer,
     cursor spotlights, copy feedback, download hydration, footer status, and XLtrack funnel telemetry. */
(function () {
  "use strict";

  var XL = window.XL || {};
  var ATTR_KEY = "xlaunch.attribution";
  var STATUS_CACHE_KEY = "xlaunch.livezCache";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js", "js-ready");

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ------------------------------------------------- UTM & referrer capture */
  function readAttribution() {
    var existing = {};
    try { existing = JSON.parse(sessionStorage.getItem(ATTR_KEY) || "{}"); } catch (e) { existing = {}; }
    var p = new URLSearchParams(location.search);
    var next = {
      utmSource: p.get("utm_source") || existing.utmSource || "",
      utmMedium: p.get("utm_medium") || existing.utmMedium || "",
      utmCampaign: p.get("utm_campaign") || existing.utmCampaign || "",
      referrer: existing.referrer || (document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : ""),
      landingPath: existing.landingPath || location.pathname
    };
    try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(next)); } catch (e) { /* storage disabled */ }
    return next;
  }

  var attribution = readAttribution();
  window.XLattribution = attribution;

  /* --------------------------------------------------- privacy-safe tracking */
  var ALLOWED_EVENTS = {
    cta_clicked: 1,
    signup_started: 1,
    signup_completed: 1,
    email_verified: 1,
    api_key_created: 1,
    quickstart_started: 1,
    first_api_request_succeeded: 1,
    first_api_request_failed: 1,
    budget_configured: 1,
    pricing_viewed: 1,
    demo_form_started: 1,
    demo_form_submitted: 1,
    demo_booked: 1,
    checkout_started: 1,
    checkout_completed: 1,
    team_workspace_created: 1
  };

  function safeTrack(eventName, meta) {
    if (!ALLOWED_EVENTS[eventName] || !XL.gatewayUrl) return;
    meta = meta || {};
    var payload = {
      event: eventName,
      pagePath: String(location.pathname || "/").slice(0, 80),
      ctaLocation: meta.ctaLocation ? String(meta.ctaLocation).slice(0, 80) : undefined,
      integrationType: meta.integrationType ? String(meta.integrationType).slice(0, 80) : undefined,
      errorCategory: meta.errorCategory ? String(meta.errorCategory).slice(0, 80) : undefined,
      utmSource: attribution.utmSource ? String(attribution.utmSource).slice(0, 80) : undefined
    };
    try {
      fetch(XL.gatewayUrl + "/customer-api/funnel-events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () { /* telemetry never blocks UX */ });
    } catch (e) { /* ignore */ }
  }
  window.XLtrack = safeTrack;

  /* ----------------------------------------------- Day / Night theme switch */
  function initThemeSwitch() {
    var btns = $$("[data-theme-toggle]");
    if (!btns.length || !XL.theme) return;
    function syncAttrs() {
      var isLight = XL.theme.get() === "light";
      btns.forEach(function (b) {
        b.setAttribute("aria-pressed", String(isLight));
        b.setAttribute("aria-label", isLight ? "Switch to Night theme" : "Switch to Day theme");
        b.setAttribute("title", isLight ? "Switch to Night theme" : "Switch to Day theme");
      });
    }
    syncAttrs();
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        XL.theme.set(XL.theme.get() === "dark" ? "light" : "dark");
      });
    });
  }

  /* --------------------------------------------------- header menus & drawer */
  function initNavigation() {
    var normPath = location.pathname.replace(/\/+$/, "") || "/";
    $$(".nav-primary a[href]").forEach(function (a) {
      var target = a.getAttribute("href").replace(/\/+$/, "") || "/";
      if (target === normPath) a.setAttribute("aria-current", "page");
    });

    var triggers = $$("[data-dropdown]");
    function closeAll(except) {
      triggers.forEach(function (btn) {
        if (btn === except) return;
        btn.setAttribute("aria-expanded", "false");
        var menu = document.getElementById(btn.getAttribute("aria-controls"));
        if (menu) {
          menu.classList.remove("is-open");
          menu.hidden = true;
        }
      });
    }
    triggers.forEach(function (btn) {
      var menu = document.getElementById(btn.getAttribute("aria-controls"));
      if (!menu) return;
      menu.addEventListener("click", function (e) { e.stopPropagation(); });
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = btn.getAttribute("aria-expanded") === "true";
        closeAll(btn);
        if (open) {
          btn.setAttribute("aria-expanded", "false");
          menu.classList.remove("is-open");
          menu.hidden = true;
        } else {
          btn.setAttribute("aria-expanded", "true");
          menu.hidden = false;
          void menu.offsetWidth;
          menu.classList.add("is-open");
        }
      });
    });

    var toggle = $("#nav-toggle");
    var drawer = $("#nav-drawer");
    function closeDrawer() {
      if (!toggle || !drawer) return;
      toggle.setAttribute("aria-expanded", "false");
      drawer.hidden = true;
    }

    document.addEventListener("click", function () { closeAll(null); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeAll(null);
        closeDrawer();
      }
    });

    if (toggle && drawer) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", open ? "false" : "true");
        drawer.hidden = open;
      });
      $$("a", drawer).forEach(function (a) { a.addEventListener("click", closeDrawer); });
    }
  }

  /* --------------------------------------- rAF scroll engine & parallax tilt */
  function initScrollEffects() {
    var header = $(".site-header");
    var progress = $("#scroll-progress");
    var pItems = $$("[data-parallax]");
    var pw = $("[data-pw]");
    var dock = $("#funnel-dock");
    var dockClose = $("[data-funnel-close]");
    var pricingEl = $("#pricing-summary");
    var ctaEl = $(".cta-gate");
    var dockDismissed = false;
    try { dockDismissed = sessionStorage.getItem("xl.dock.dismissed") === "1"; } catch (e) { /* ignore */ }

    if (dockClose && dock) {
      dockClose.addEventListener("click", function () {
        dockDismissed = true;
        dock.setAttribute("data-visible", "false");
        try { sessionStorage.setItem("xl.dock.dismissed", "1"); } catch (e) { /* ignore */ }
      });
    }

    var hideTargetsInView = false;
    if ("IntersectionObserver" in window && dock && (pricingEl || ctaEl)) {
      var visSet = new Set();
      var dockIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) visSet.add(e.target); else visSet.delete(e.target);
        });
        hideTargetsInView = visSet.size > 0;
        update();
      }, { threshold: 0.05 });
      if (pricingEl) dockIo.observe(pricingEl);
      if (ctaEl) dockIo.observe(ctaEl);
    }

    var ticking = false;
    function update() {
      ticking = false;
      var sy = window.scrollY || window.pageYOffset || 0;
      var vh = window.innerHeight || 800;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      if (header) {
        if (sy > 12) header.classList.add("is-scrolled");
        else header.classList.remove("is-scrolled");
      }
      if (progress) {
        progress.style.setProperty("--scroll-p", Math.min(1, Math.max(0, sy / maxScroll)).toFixed(4));
      }
      if (dock) {
        var showDock = !dockDismissed && sy > 560 && !hideTargetsInView;
        dock.setAttribute("data-visible", showDock ? "true" : "false");
      }
      if (reduce.matches) return;

      for (var i = 0; i < pItems.length; i++) {
        var item = pItems[i];
        var rect = item.getBoundingClientRect();
        if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) continue;
        var speed = parseFloat(item.getAttribute("data-parallax")) || 0.08;
        var offset = (rect.top + rect.height / 2 - vh / 2) * speed;
        item.style.transform = "translate3d(0," + Math.round(offset) + "px,0)";
      }
      if (pw) {
        var pRect = pw.getBoundingClientRect();
        var rel = Math.max(0, Math.min(1, (pRect.top - vh * 0.18) / (vh * 0.72)));
        pw.style.setProperty("--pw-tilt", (rel * 1.8).toFixed(2) + "deg");
      }
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  /* --------------------------------------------- 3-pane Product Window (.pw) */
  var PW_STEPS = [
    { k: "user", t: "The checkout page 500s on submit. Find it, fix it, and show me it works.", page: "blank", hold: 1500 },
    { k: "think", t: "Reproduce first inside workspace-write sandbox.", hold: 1100 },
    { k: "tool", l: "Browser", t: "open localhost:3000/checkout \u00b7 click \u201cPay\u201d", page: "failing", hold: 1500 },
    { k: "tool", l: "Bash", t: "pnpm test checkout \u2192 1 failed \u00b7 total is NaN", hold: 1400 },
    { k: "tool", l: "Edit", t: "src/checkout/total.ts  +4 \u22122 (approval: allowed-once)", hold: 1300 },
    { k: "tool", l: "Bash", t: "pnpm test checkout \u2192 12 passed", hold: 1300 },
    { k: "tool", l: "Browser", t: "reload \u00b7 click \u201cPay\u201d \u00b7 order confirmed", page: "passing", hold: 1500 },
    { k: "answer", t: "Fixed. Missing quantity defaulted to NaN; tests 12/12 passing, Order #1042 confirmed, and SessionEvent JSONL checkpoint saved.", hold: 4200 }
  ];

  function initProductWindow() {
    var root = $("[data-pw]");
    if (!root) return;
    var log = $(".pw-log", root), page = $(".page", root), status = $("[data-pw-status]", root);
    var i = 0, timer = 0, visible = false;

    function setPage(s) {
      page.setAttribute("data-state", s);
      var tot = $(".tot", page), ban = $(".banner", page), url = $("[data-pw-url]", root);
      if (s === "blank") { url.textContent = "about:blank"; return; }
      url.textContent = "localhost:3000/checkout";
      tot.textContent = s === "failing" ? "NaN" : "$48.00";
      ban.textContent = s === "failing" ? "500 \u00b7 Internal Server Error" : "Order #1042 confirmed";
    }
    function render(st) {
      var n;
      if (st.k === "user") n = el("div", "msg-user", st.t);
      else if (st.k === "answer") n = el("div", "msg-answer", st.t);
      else {
        n = el("div", "msg-step");
        var b = el("b", st.k === "think" ? "" : "k", st.k === "think" ? "Think" : st.l);
        n.appendChild(b); n.appendChild(el("span", "", st.t));
      }
      log.appendChild(n);
      while (log.children.length > 6) log.removeChild(log.firstChild);
      if (st.page) setPage(st.page);
      if (status) status.textContent = st.k === "answer" ? "done" : "working";
    }
    function tick() {
      timer = 0;
      if (!visible || document.hidden) return;
      if (i === 0) { log.innerHTML = ""; setPage("blank"); }
      var st = PW_STEPS[i]; render(st);
      i = (i + 1) % PW_STEPS.length;
      timer = setTimeout(tick, st.hold);
    }
    if (reduce.matches || !("IntersectionObserver" in window)) {
      log.innerHTML = "";
      PW_STEPS.forEach(render);
      setPage("passing");
      return;
    }
    PW_STEPS.slice(0, 3).forEach(render);
    i = 3;
    var io = new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !timer) timer = setTimeout(tick, 650);
    }, { threshold: 0.15 });
    io.observe(root);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && visible && !timer) timer = setTimeout(tick, 400);
    });
  }

  /* ------------------------------------------ 3-Stage Optical Prism Switcher */
  function initArchStage() {
    var stage = $(".arch-stage");
    if (!stage) return;
    var tabs = $$("[data-arch-stage]", stage);
    var readout = $("#arch-readout");
    var READOUTS = {
      "1": "01 // UNHARNESSED AUTONOMY: Retry storms, prompt injections, and unbounded subagents leak spend without workspace fences.",
      "2": "02 // XLAUNCH CONTROL PLANE: Landlock/ACL sandboxes, sk-cp-... budgets, and pre-stream 429 failover intercept every call.",
      "3": "03 // VERIFIED OUTPUT: Append-only SessionEvent JSONL logs and micro-dollar CSV statements delivered with zero blind spots."
    };
    function select(n) {
      stage.setAttribute("data-stage", n);
      tabs.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-arch-stage") === n ? "true" : "false");
      });
      if (readout && READOUTS[n]) readout.textContent = READOUTS[n];
    }
    tabs.forEach(function (b) {
      b.addEventListener("click", function () { select(b.getAttribute("data-arch-stage")); });
    });
  }

  /* --------------------------------------------------------- session toggles */
  function initSessionState() {
    var signedIn = Boolean(XL.session && XL.session.get());
    $$("[data-when-signed-out]").forEach(function (elNode) { elNode.hidden = signedIn; });
    $$("[data-when-signed-in]").forEach(function (elNode) { elNode.hidden = !signedIn; });
  }

  /* ----------------------------------------- sliding indicator WAI-ARIA tabs */
  function initTabs() {
    $$("[data-tabset]").forEach(function (root) {
      var bar = $("[role='tablist']", root);
      var tabs = $$("[role='tab']", root);
      var panels = $$("[role='tabpanel']", root);
      var kind = root.getAttribute("data-tabset") || "";
      if (!bar || !tabs.length) return;

      var indicator = $(".tab-indicator", bar);
      if (!indicator) {
        indicator = document.createElement("span");
        indicator.className = "tab-indicator";
        indicator.setAttribute("aria-hidden", "true");
        bar.insertBefore(indicator, bar.firstChild);
      }

      function positionIndicator(activeTab) {
        if (!activeTab || !indicator) return;
        var firstTop = tabs[0].offsetTop;
        var wrapped = tabs.some(function (t) { return Math.abs(t.offsetTop - firstTop) > 4; });
        if (wrapped) {
          bar.classList.add("is-wrapped");
          return;
        }
        bar.classList.remove("is-wrapped");
        indicator.style.width = activeTab.offsetWidth + "px";
        indicator.style.transform = "translate3d(" + activeTab.offsetLeft + "px, 0, 0)";
      }

      function activate(targetTab, track) {
        var targetId = targetTab.getAttribute("aria-controls");
        tabs.forEach(function (t) {
          var on = t === targetTab;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (p) {
          var show = p.id === targetId;
          p.hidden = !show;
          if (show) {
            p.classList.remove("is-entering");
            void p.offsetWidth;
            p.classList.add("is-entering");
          }
        });
        positionIndicator(targetTab);
        if (track && kind === "quickstart") {
          safeTrack("quickstart_started", {
            ctaLocation: "homepage_quickstart",
            integrationType: targetTab.getAttribute("data-integration") || targetTab.textContent.trim()
          });
        }
      }

      tabs.forEach(function (tab, idx) {
        tab.addEventListener("click", function () { activate(tab, true); });
        tab.addEventListener("keydown", function (e) {
          var nextIdx = idx;
          if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
          else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
          else if (e.key === "Home") nextIdx = 0;
          else if (e.key === "End") nextIdx = tabs.length - 1;
          else return;
          e.preventDefault();
          tabs[nextIdx].focus();
          activate(tabs[nextIdx], true);
        });
      });

      var initial = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
      requestAnimationFrame(function () { positionIndicator(initial); });
      window.addEventListener("resize", function () {
        var cur = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
        positionIndicator(cur);
      });
    });
  }

  /* --------------------------------------------------- scroll reveal observer */
  function initReveals() {
    var nodes = $$("[data-reveal]");
    if (!nodes.length) return;
    if (reduce.matches || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-visible", "is-in"); });
      return;
    }

    nodes.forEach(function (node) {
      if (!node.parentElement) return;
      var siblings = Array.prototype.slice.call(node.parentElement.children).filter(function (c) {
        return c.hasAttribute("data-reveal");
      });
      var idx = siblings.indexOf(node);
      if (idx > 0) node.style.setProperty("--stagger", String(Math.min(idx, 3)));
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible", "is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -32px 0px", threshold: 0.05 });

    nodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      if (rect.top < (window.innerHeight || 900) * 0.96) node.classList.add("is-visible", "is-in");
      else io.observe(node);
    });
  }

  /* ------------------------------------------------------ card pointer sheen */
  function initPointerSheen() {
    if (reduce.matches || (window.matchMedia && window.matchMedia("(hover: none)").matches)) return;
    document.addEventListener("pointermove", function (e) {
      var card = e.target && e.target.closest ? e.target.closest(".card, .panel") : null;
      if (!card) return;
      var r = card.getBoundingClientRect();
      var x = Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 100);
      var y = Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * 100);
      card.style.setProperty("--mx", x + "%");
      card.style.setProperty("--my", y + "%");
    }, { passive: true });
  }

  /* ------------------------------------------------------------ copy buttons */
  function bindCopy(scope) {
    $$("[data-copy]", scope || document).forEach(function (btn) {
      if (btn.getAttribute("data-copy-bound") === "1") return;
      btn.setAttribute("data-copy-bound", "1");
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-copy") || "";
        if (!val) return;
        var label = btn.querySelector("[data-copy-label]") || btn;
        var orig = label.textContent;
        function done() {
          label.textContent = "Copied \u2713";
          btn.setAttribute("data-copied", "true");
          setTimeout(function () {
            label.textContent = orig;
            btn.removeAttribute("data-copied");
          }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(done, function () { done(); });
        } else {
          done();
        }
        var integ = btn.getAttribute("data-integration");
        if (integ) {
          safeTrack("quickstart_started", { ctaLocation: "copy_snippet", integrationType: integ });
        }
      });
    });
  }
  window.XLcopy = bindCopy;

  /* --------------------------------------------- install & download hydrate */
  function initDownloads() {
    if (XL.installCommand) {
      $$("[data-install-cmd]").forEach(function (node) { node.textContent = XL.installCommand; });
      $$("[data-install-copy]").forEach(function (node) { node.setAttribute("data-copy", XL.installCommand); });
      $$("[data-install-box]").forEach(function (node) { node.hidden = false; });
    }
    var dl = XL.downloads || {};
    var map = { macos: dl.macos, macosIntel: dl.macosIntel, windows: dl.windows, linux: dl.linux };
    Object.keys(map).forEach(function (platform) {
      var href = map[platform];
      $$("[data-download-link='" + platform + "']").forEach(function (a) {
        if (href) {
          a.setAttribute("href", href);
          a.removeAttribute("aria-disabled");
          a.classList.remove("disabled");
        }
      });
    });
    if (XL.releaseBaseUrl) {
      $$("[data-release-asset]").forEach(function (a) {
        var asset = a.getAttribute("data-release-asset");
        if (asset) a.setAttribute("href", XL.releaseBaseUrl + "/" + asset);
      });
    }
    if (XL.releaseVersion) {
      $$(".brand-ver, [data-release-ver]").forEach(function (node) {
        node.textContent = "v" + XL.releaseVersion;
      });
      $$("[data-release-ver-bare]").forEach(function (node) {
        node.textContent = XL.releaseVersion;
      });
    }
  }

  /* ------------------------------------------------ live footer status pill */
  function initFooterStatus() {
    var statusEl = $("[data-footer-status]");
    if (!statusEl || !XL.gatewayUrl) return;
    try {
      var cached = JSON.parse(sessionStorage.getItem(STATUS_CACHE_KEY) || "null");
      if (cached && Date.now() - cached.ts < 60000) {
        statusEl.textContent = cached.ok ? "All systems operational" : "System status";
        return;
      }
    } catch (e) { /* ignore */ }

    fetch(XL.gatewayUrl + "/livez")
      .then(function (r) {
        var ok = r.ok;
        statusEl.textContent = ok ? "All systems operational" : "System status";
        try { sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify({ ok: ok, ts: Date.now() })); } catch (e) { /* ignore */ }
      })
      .catch(function () { /* keep static fallback label */ });
  }

  /* -------------------------------------------------- CTA & page analytics */
  function initTracking() {
    $$("[data-track-cta]").forEach(function (node) {
      node.addEventListener("click", function () {
        safeTrack("cta_clicked", {
          ctaLocation: node.getAttribute("data-track-cta"),
          integrationType: node.getAttribute("data-integration") || undefined
        });
      });
    });
    if (location.pathname === "/pricing") {
      safeTrack("pricing_viewed", { ctaLocation: "pricing_page" });
    }
  }

  function initYear() {
    var yr = String(new Date().getFullYear());
    $$("[data-year]").forEach(function (node) { node.textContent = yr; });
  }

  function boot() {
    initThemeSwitch();
    initNavigation();
    initScrollEffects();
    initProductWindow();
    initArchStage();
    initSessionState();
    initTabs();
    initReveals();
    initPointerSheen();
    bindCopy(document);
    initDownloads();
    initFooterStatus();
    initTracking();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
