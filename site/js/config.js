/* Where this site's services live, decided where the site RUNS.
   The container writes /runtime-config.js at start-up, which sets
   window.__XLAUNCH_CONFIG__ before this file loads. Every value is optional;
   an absent one means "not connected" and each surface says so plainly.
   Nothing here invents an address, a download or a command. */
(function () {
  "use strict";
  /* loaded in <head>, before first paint: marks the page as scripted so the
     scroll reveals can start hidden without a flash */
  document.documentElement.classList.add("js");
  var THEME_KEY = "xlaunch.theme";
  function readTheme() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      if (t === "light" || t === "dark") return t;
    } catch (e) { /* storage disabled */ }
    return "dark";
  }
  function applyTheme(next) {
    var val = next === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", val);
    document.documentElement.style.colorScheme = val;
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", val === "light" ? "#f6f7f9" : "#050608");
    return val;
  }
  var currentTheme = applyTheme(readTheme());
  var raw = window.__XLAUNCH_CONFIG__ || {};

  function text(v) { return typeof v === "string" ? v.trim() : ""; }
  function origin(v) {
    var s = text(v);
    if (!s) return "";
    try { var u = new URL(s); if (u.protocol !== "https:" && u.protocol !== "http:") return ""; }
    catch (e) { return ""; }
    return s.replace(/\/+$/, "");
  }
  var dl = raw.downloads && typeof raw.downloads === "object" ? raw.downloads : {};

  var cfg = {
    gatewayUrl: origin(raw.gatewayUrl),
    billingUrl: origin(raw.billingUrl),
    /* the hosted harness's origin: set, the account page offers one-click
       sign-in to it; empty, that offer is absent */
    harnessUrl: origin(raw.harnessUrl),
    /* the harness install line: empty until the package is published, because
       a command that fails is worse than no command */
    installCommand: text(raw.harnessInstallCommand),
    /* desktop builds, one https URL per platform, each optional; macosIntel
       is the Intel build alongside the Apple-silicon macos one */
    downloads: { macos: origin(dl.macos), macosIntel: origin(dl.macosIntel), windows: origin(dl.windows), linux: origin(dl.linux) }
  };
  cfg.releaseVersion = (function () {
    var urls = [cfg.downloads.macos, cfg.downloads.macosIntel, cfg.downloads.windows, cfg.downloads.linux];
    for (var i = 0; i < urls.length; i++) {
      var m = /xlaunch-v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/.exec(urls[i] || "");
      if (m) return m[1];
    }
    var im = /@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\s|$)/.exec(cfg.installCommand || "");
    return im ? im[1] : "0.3.0-beta.6";
  })();
  cfg.releaseBaseUrl = (function () {
    var urls = [cfg.downloads.macos, cfg.downloads.macosIntel, cfg.downloads.windows, cfg.downloads.linux];
    for (var i = 0; i < urls.length; i++) {
      var u = urls[i] || "";
      var m = /^(https:\/\/[^?#]+\/releases\/download\/xlaunch-v[^/]+)\//.exec(u);
      if (m) return m[1];
    }
    return "https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v" + cfg.releaseVersion;
  })();
  cfg.accounts = cfg.gatewayUrl !== "";
  cfg.cards = cfg.billingUrl !== "";
  cfg.gatewayApiBase = cfg.gatewayUrl ? cfg.gatewayUrl + "/v1" : "";

  /* which machine the visitor is on, so the page can lead with one download */
  cfg.platform = (function () {
    var ua = (navigator.userAgent || "").toLowerCase();
    if (ua.indexOf("win") > -1) return "windows";
    if (ua.indexOf("linux") > -1 && ua.indexOf("android") < 0) return "linux";
    return "macos";
  })();
  cfg.platformName = { macos: "macOS", windows: "Windows", linux: "Linux" };

  /* which Mac CPU line the visitor is on: Apple silicon unless the browser
     positively reports an Intel architecture over Client Hints. UA strings
     lie on exactly this point — Safari and Chrome on Apple silicon both say
     "Intel Mac OS X" — so only an explicit high-entropy hint flips it, and
     the download cards always keep the other build one link away. */
  cfg.arch = "arm64";
  if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === "function") {
    navigator.userAgentData.getHighEntropyValues(["architecture"]).then(function (h) {
      if (h && h.architecture === "x86") {
        cfg.arch = "x64";
        /* cfg is window.XL; site.js assigns onArch on it after this file */
        if (typeof cfg.onArch === "function") cfg.onArch();
      }
    }).catch(function () { /* the hint stays arm64 */ });
  }

  /* the signed-in session: the Gateway's bearer token plus its email, under
     the same key the previous build used, so nobody is signed out by the
     redesign. Every access is guarded: blocked storage means "this tab only". */
  var KEY = "xlaunch.session", memory;
  cfg.session = {
    get: function () {
      if (memory) return memory;
      try {
        var p = JSON.parse(localStorage.getItem(KEY) || "null");
        if (p && typeof p.token === "string" && typeof p.email === "string") return (memory = { token: p.token, email: p.email });
      } catch (e) { /* closed storage */ }
      return undefined;
    },
    set: function (s) {
      memory = s;
      try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { /* this tab only */ }
    }
  };

  cfg.theme = {
    get: function () { return currentTheme; },
    set: function (next) {
      currentTheme = applyTheme(next);
      try { localStorage.setItem(THEME_KEY, currentTheme); } catch (e) { /* ignore */ }
      document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
        var isLight = currentTheme === "light";
        btn.setAttribute("aria-pressed", String(isLight));
        btn.setAttribute("aria-label", isLight ? "Switch to Night theme" : "Switch to Day theme");
        btn.setAttribute("title", isLight ? "Switch to Night theme" : "Switch to Day theme");
      });
      try { window.dispatchEvent(new Event("resize")); } catch (e) { /* repaint blocks.js canvases */ }
      return currentTheme;
    }
  };

  window.XL = cfg;
})();
