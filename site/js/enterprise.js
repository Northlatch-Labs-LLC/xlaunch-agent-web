/* Shared enterprise site interactions: scroll-elevated header, smooth mega-menus,
   mobile drawer, sliding WAI-ARIA tabs, IntersectionObserver reveal choreography,
   card pointer sheen, copy feedback, UTM attribution, install hydration,
   footer live status pill, and privacy-safe funnel telemetry. */
(function () {
  "use strict";

  var XL = window.XL || {};
  var ATTR_KEY = "xlaunch.attribution";
  var STATUS_CACHE_KEY = "xlaunch.livezCache";
  document.documentElement.classList.add("js-ready");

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
    if (!ALLOWED_EVENTS[eventName]) return;
    if (!XL.gatewayUrl) return;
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

  /* --------------------------------------------------- header menus & scroll */
  function initNavigation() {
    var header = document.querySelector(".site-header");
    if (header) {
      var syncScroll = function () {
        if (window.scrollY > 12) header.classList.add("is-scrolled");
        else header.classList.remove("is-scrolled");
      };
      syncScroll();
      window.addEventListener("scroll", syncScroll, { passive: true });
    }

    // Highlight active route in primary nav
    var normPath = location.pathname.replace(/\/+$/, "") || "/";
    document.querySelectorAll(".nav-primary a[href]").forEach(function (a) {
      var target = a.getAttribute("href").replace(/\/+$/, "") || "/";
      if (target === normPath) a.setAttribute("aria-current", "page");
    });

    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-dropdown]"));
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
          // Force reflow so transition animates reliably after hidden=false
          void menu.offsetWidth;
          menu.classList.add("is-open");
        }
      });
    });

    var toggle = document.getElementById("nav-toggle");
    var drawer = document.getElementById("nav-drawer");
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
      drawer.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeDrawer);
      });
    }
  }

  /* --------------------------------------------------------- session toggles */
  function initSessionState() {
    var signedIn = Boolean(XL.session && XL.session.get());
    document.querySelectorAll("[data-when-signed-out]").forEach(function (el) { el.hidden = signedIn; });
    document.querySelectorAll("[data-when-signed-in]").forEach(function (el) { el.hidden = !signedIn; });
  }

  /* ----------------------------------------- sliding indicator WAI-ARIA tabs */
  function initTabs() {
    document.querySelectorAll("[data-tabset]").forEach(function (root) {
      var bar = root.querySelector("[role='tablist']");
      var tabs = Array.prototype.slice.call(root.querySelectorAll("[role='tab']"));
      var panels = Array.prototype.slice.call(root.querySelectorAll("[role='tabpanel']"));
      var kind = root.getAttribute("data-tabset") || "";
      if (!bar || !tabs.length) return;

      var indicator = bar.querySelector(".tab-indicator");
      if (!indicator) {
        indicator = document.createElement("span");
        indicator.className = "tab-indicator";
        indicator.setAttribute("aria-hidden", "true");
        bar.insertBefore(indicator, bar.firstChild);
      }

      function positionIndicator(activeTab) {
        if (!activeTab || !indicator) return;
        // If tabs wrap onto multiple rows on small screens, fall back cleanly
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
    var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!nodes.length) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      nodes.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    // Assign bounded sibling stagger index
    nodes.forEach(function (el) {
      if (!el.parentElement) return;
      var siblings = Array.prototype.slice.call(el.parentElement.children).filter(function (c) {
        return c.hasAttribute("data-reveal");
      });
      var idx = siblings.indexOf(el);
      if (idx > 0) el.style.setProperty("--stagger", String(Math.min(idx, 3)));
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -32px 0px", threshold: 0.05 });

    nodes.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < (window.innerHeight || 900) * 0.96) el.classList.add("is-visible");
      else io.observe(el);
    });
  }

  /* ------------------------------------------------------ card pointer sheen */
  function initPointerSheen() {
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) return;
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 100);
        var y = Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * 100);
        card.style.setProperty("--mx", x + "%");
        card.style.setProperty("--my", y + "%");
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------ copy buttons */
  function bindCopy(scope) {
    (scope || document).querySelectorAll("[data-copy]").forEach(function (btn) {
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
      document.querySelectorAll("[data-install-cmd]").forEach(function (el) {
        el.textContent = XL.installCommand;
      });
      document.querySelectorAll("[data-install-copy]").forEach(function (el) {
        el.setAttribute("data-copy", XL.installCommand);
      });
      document.querySelectorAll("[data-install-box]").forEach(function (el) { el.hidden = false; });
    }
    var dl = XL.downloads || {};
    var map = {
      macos: dl.macos,
      macosIntel: dl.macosIntel,
      windows: dl.windows,
      linux: dl.linux
    };
    Object.keys(map).forEach(function (platform) {
      var href = map[platform];
      document.querySelectorAll("[data-download-link='" + platform + "']").forEach(function (a) {
        if (href) {
          a.setAttribute("href", href);
          a.removeAttribute("aria-disabled");
          a.classList.remove("disabled");
        }
      });
    });
  }

  /* ------------------------------------------------ live footer status pill */
  function initFooterStatus() {
    var el = document.querySelector("[data-footer-status]");
    if (!el || !XL.gatewayUrl) return;
    try {
      var cached = JSON.parse(sessionStorage.getItem(STATUS_CACHE_KEY) || "null");
      if (cached && Date.now() - cached.ts < 60000) {
        el.textContent = cached.ok ? "All systems operational" : "System status";
        return;
      }
    } catch (e) { /* ignore */ }

    fetch(XL.gatewayUrl + "/livez")
      .then(function (r) {
        var ok = r.ok;
        el.textContent = ok ? "All systems operational" : "System status";
        try { sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify({ ok: ok, ts: Date.now() })); } catch (e) { /* ignore */ }
      })
      .catch(function () { /* keep static fallback label */ });
  }

  /* -------------------------------------------------- CTA & page analytics */
  function initTracking() {
    document.querySelectorAll("[data-track-cta]").forEach(function (el) {
      el.addEventListener("click", function () {
        safeTrack("cta_clicked", {
          ctaLocation: el.getAttribute("data-track-cta"),
          integrationType: el.getAttribute("data-integration") || undefined
        });
      });
    });
    if (location.pathname === "/pricing") {
      safeTrack("pricing_viewed", { ctaLocation: "pricing_page" });
    }
  }

  function initYear() {
    var yr = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = yr; });
  }

  function boot() {
    initNavigation();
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
