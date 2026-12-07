/* Shared enterprise site interactions: accessible header menus, mobile drawer,
   WAI-ARIA keyboard tabs, copy buttons, UTM attribution, install hydration,
   and privacy-safe funnel telemetry (no PII, no API keys, no prompt text). */
(function () {
  "use strict";

  var XL = window.XL || {};
  var ATTR_KEY = "xlaunch.attribution";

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

  /* --------------------------------------------------- header menus & drawer */
  function initNavigation() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-dropdown]"));
    function closeAll(except) {
      triggers.forEach(function (btn) {
        if (btn === except) return;
        btn.setAttribute("aria-expanded", "false");
        var menu = document.getElementById(btn.getAttribute("aria-controls"));
        if (menu) menu.hidden = true;
      });
    }
    triggers.forEach(function (btn) {
      var menu = document.getElementById(btn.getAttribute("aria-controls"));
      if (!menu) return;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = btn.getAttribute("aria-expanded") === "true";
        closeAll(btn);
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        menu.hidden = open;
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

  /* ---------------------------------------------------------- WAI-ARIA tabs */
  function initTabs() {
    document.querySelectorAll("[data-tabset]").forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll("[role='tab']"));
      var panels = Array.prototype.slice.call(root.querySelectorAll("[role='tabpanel']"));
      var kind = root.getAttribute("data-tabset") || "";

      function activate(targetTab, track) {
        var targetId = targetTab.getAttribute("aria-controls");
        tabs.forEach(function (t) {
          var on = t === targetTab;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (p) {
          p.hidden = p.id !== targetId;
        });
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
          label.textContent = "Copied";
          setTimeout(function () { label.textContent = orig; }, 1600);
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
    bindCopy(document);
    initDownloads();
    initTracking();
    initYear();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
