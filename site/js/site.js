/* Xlaunch - page behaviour for the marketing page.
   Reveal on scroll, copy buttons, the mobile menu, the product-window replay,
   the typed terminal, and the parts that depend on runtime config: the
   download buttons, the install line and the signed-in state. */
(function () {
  "use strict";
  var XL = window.XL || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ------------------------------------------------------------ reveal */
  function reveal() {
    var items = $$("[data-reveal]");
    if (reduce.matches || !("IntersectionObserver" in window)) { items.forEach(function (i) { i.classList.add("is-in"); }); return; }
    /* siblings that arrive together are staggered */
    items.forEach(function (i) {
      var p = i.parentElement, n = 0;
      $$(":scope > [data-reveal]", p).forEach(function (s, k) { if (s === i) n = k; });
      i.style.setProperty("--i", Math.min(n, 6));
    });
    function sweepVisible() {
      var vh = window.innerHeight || 800;
      items.forEach(function (i) {
        if (i.classList.contains("is-in")) return;
        var r = i.getBoundingClientRect();
        if (r.top < vh * 1.08 && r.bottom > -40) i.classList.add("is-in");
      });
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    items.forEach(function (i) { io.observe(i); });
    sweepVisible();
    window.addEventListener("scroll", sweepVisible, { passive: true });
    window.addEventListener("hashchange", function () { setTimeout(sweepVisible, 80); });
  }

  /* ----------------------------------------------------- heading reveal */
  /* Each heading line sits in a clipped mask and rises when the heading enters. */
  function headingReveal() {
    var hs = $$(".h-lines");
    if (reduce.matches || !("IntersectionObserver" in window)) { hs.forEach(function (h) { h.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.2 });
    hs.forEach(function (h) { io.observe(h); });
  }

  /* -------------------------------------------------------- section index */
  /* Right-edge numbered dots built from the section eyebrows; the active one is lit. */
  function sectionIndex() {
    var heads = $$("p.eyebrow .n").map(function (n) { return n.closest("section"); }).filter(Boolean);
    if (!heads.length) return;
    var toc = document.createElement("nav");
    toc.className = "toc"; toc.setAttribute("aria-label", "On this page");
    var links = heads.map(function (sec) {
      var id = sec.id, n = sec.querySelector("p.eyebrow .n"), t = sec.querySelector("p.eyebrow .t");
      var a = document.createElement("a"); a.href = "#" + id;
      a.innerHTML = '<span class="lbl">' + (t ? t.textContent : id) + '</span><span class="dot"></span>';
      a.setAttribute("aria-label", (n ? n.textContent + " " : "") + (t ? t.textContent : id));
      toc.appendChild(a); return a;
    });
    document.body.appendChild(toc);
    var cur = -1;
    function update() {
      var y = window.scrollY + window.innerHeight * 0.35, idx = 0;
      heads.forEach(function (sec, i) { if (sec.offsetTop <= y) idx = i; });
      if (idx === cur) return; cur = idx;
      links.forEach(function (a, i) { a.classList.toggle("on", i === idx); });
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* -------------------------------------------------------------- copy */
  function copyButtons(root) {
    $$("[data-copy]", root).forEach(function (b) {
      if (b.__copy) return; b.__copy = true;
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-copy"), label = b.querySelector("[data-copy-label]");
        function done(ok) {
          if (label) label.textContent = ok ? "copied" : "select it";
          if (ok) b.setAttribute("data-done", "");
          setTimeout(function () { if (label) label.textContent = "copy"; b.removeAttribute("data-done"); }, 1600);
        }
        if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { done(true); }, function () { done(false); });
        else done(false);
      });
    });
  }
  window.XLcopy = copyButtons;

  /* --------------------------------------------------------------- nav */
  function nav() {
    var t = $("#nav-toggle"), p = $("#nav-panel");
    if (t && p) {
      t.addEventListener("click", function () {
        var open = t.getAttribute("aria-expanded") !== "true";
        t.setAttribute("aria-expanded", String(open)); p.setAttribute("data-open", String(open));
      });
      $$("a", p).forEach(function (a) { a.addEventListener("click", function () { t.setAttribute("aria-expanded", "false"); p.setAttribute("data-open", "false"); }); });
    }
    /* signed in: the call to action becomes the account */
    var s = XL.session && XL.session.get();
    if (s) {
      $$("[data-when-signed-out]").forEach(function (e) { e.hidden = true; });
      $$("[data-when-signed-in]").forEach(function (e) { e.hidden = false; });
    }
  }

  /* ------------------------------------------- downloads + install line */
  var ICON_DL = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11"/></svg>';
  /* macOS card link for the other CPU line, so either build stays one click
     away however the page guessed. Rendered only when both builds exist. */
  function macAltLink(dl) {
    if (!dl.macos || !dl.macosIntel) return null;
    var a = document.createElement("a");
    a.className = "small faint";
    a.setAttribute("data-arch-alt", "");
    a.href = XL.arch === "x64" ? dl.macos : dl.macosIntel;
    a.textContent = XL.arch === "x64" ? "Apple silicon build also available" : "Intel build also available";
    return a;
  }
  function installs() {
    var dl = XL.downloads || {}, plat = XL.platform || "macos", name = (XL.platformName || {})[plat] || "your machine";
    /* an Intel machine that says so gets the Intel build everywhere the
       Apple-silicon one would have led */
    var macBuild = XL.arch === "x64" && dl.macosIntel ? dl.macosIntel : dl.macos;
    var anyDl = dl.macos || dl.macosIntel || dl.windows || dl.linux;

    /* hero primary: the one download for this machine when it exists,
       otherwise the account, which works today */
    $$("[data-primary-download]").forEach(function (a) {
      var url = plat === "macos" ? macBuild : dl[plat];
      if (url) { a.href = url; a.innerHTML = ICON_DL + "<span>Download for " + name + "</span>"; }
    });

    /* the install line only appears when the package is published */
    $$("[data-install]").forEach(function (box) {
      if (XL.installCommand) {
        $("code", box).textContent = XL.installCommand;
        $("[data-copy]", box).setAttribute("data-copy", XL.installCommand);
        box.hidden = false;
      } else box.hidden = true;
    });
    $$("[data-install-pending]").forEach(function (n) { n.hidden = !!XL.installCommand; });

    /* the three download cards */
    $$("[data-download]").forEach(function (card) {
      var id = card.getAttribute("data-download"), btn = $(".btn", card), url = id === "macos" ? macBuild : dl[id];
      if (id === plat) { card.classList.add("mine"); var tag = $("[data-mine]", card); if (tag) tag.hidden = false; }
      if (url) { btn.href = url; btn.removeAttribute("aria-disabled"); btn.innerHTML = ICON_DL + "<span>Download</span>"; }
      else { btn.removeAttribute("href"); btn.setAttribute("aria-disabled", "true"); btn.innerHTML = "<span>Opens soon</span>"; }
      /* the other Mac build, one link under the button; replaced, not
         duplicated, when the arch hint arrives after first render */
      if (id === "macos") {
        var alt = macAltLink(dl);
        var prev = $("[data-arch-alt]", card);
        if (prev) prev.remove();
        if (alt) card.appendChild(alt);
      }
    });
    $$("[data-downloads-pending]").forEach(function (n) { n.hidden = !!anyDl; });
  }

  /* the arch hint lands after first paint; re-render the download surfaces
     when it flips the guess. Assigned once here, so config.js's promise can
     call it only when this file loaded and boot already ran. */
  XL.onArch = function () { installs(); };

  /* ------------------------------------------------ pricing buttons */
  /* A paid plan is bought on the account page for a signed-in customer. The
     button only says which plan: through sign-up when needed. */
  function plans() {
    var signed = XL.session && XL.session.get();
    $$("[data-plan]").forEach(function (b) {
      var id = b.getAttribute("data-plan");
      if (id === "free") { b.href = signed ? "/account" : "/signup"; return; }
      var dest = "/account?plan=" + id;
      b.href = signed ? dest : "/signup?next=" + encodeURIComponent(dest);
    });
  }

  /* ------------------------------------------- product window replay */
  /* A drawn replica of the Xlaunch Agent window playing one example task.
     Every element exists in the harness; the task is an example. */
  var STEPS = [
    { k: "user", t: "The checkout page 500s on submit. Find it, fix it, and show me it works.", page: "blank", hold: 1500 },
    { k: "think", t: "Reproduce first, then read the handler.", hold: 1100 },
    { k: "tool", l: "Browser", t: "open localhost:3000/checkout \u00b7 click \u201cPay\u201d", page: "failing", hold: 1500 },
    { k: "tool", l: "Bash", t: "pnpm test checkout \u2192 1 failed \u00b7 total is NaN", hold: 1400 },
    { k: "tool", l: "Edit", t: "src/checkout/total.ts  +4 \u22122", hold: 1300 },
    { k: "tool", l: "Bash", t: "pnpm test checkout \u2192 12 passed", hold: 1300 },
    { k: "tool", l: "Browser", t: "reload \u00b7 click \u201cPay\u201d \u00b7 order confirmed", page: "passing", hold: 1500 },
    { k: "answer", t: "Fixed. A missing quantity made the total NaN; it now defaults to 1 and the form validates it. Tests pass and the page confirms the order.", hold: 4200 }
  ];
  function productWindow() {
    var root = $("[data-pw]"); if (!root) return;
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
      while (log.children.length > 7) log.removeChild(log.firstChild);
      if (st.page) setPage(st.page);
      status.textContent = st.k === "answer" ? "done" : "working";
    }
    function tick() {
      timer = 0;
      if (!visible || document.hidden) return;
      if (i === 0) { log.innerHTML = ""; setPage("blank"); }
      var st = STEPS[i]; render(st);
      i = (i + 1) % STEPS.length;
      timer = setTimeout(tick, st.hold);
    }
    /* no IntersectionObserver (old browsers): draw the finished scene
       statically, the way reduced motion does, instead of throwing past
       typed() and year() in boot() */
    if (reduce.matches || !("IntersectionObserver" in window)) { log.innerHTML = ""; STEPS.forEach(render); setPage("passing"); return; }
    STEPS.slice(0, 3).forEach(render); i = 3;
    var io = new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !timer) timer = setTimeout(tick, 600);
    }, { threshold: 0.2 });
    io.observe(root);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && visible && !timer) timer = setTimeout(tick, 400); });
  }

  /* --------------------------------------------------- typed terminal */
  function typed() {
    $$("[data-typed]").forEach(function (box) {
      var data, src = box.closest("section").querySelector('script[type="application/json"]');
      try { data = JSON.parse(src.textContent); } catch (e) { return; }
      var body = box, started = false;
      function line(l) { var d = el("div", l.k === "hi" ? "hi" : l.k, l.t || "\u00a0"); body.appendChild(d); return d; }
      function finish() { body.innerHTML = ""; data.forEach(line); body.appendChild(el("div", "c cur", "")); }
      if (reduce.matches || !("IntersectionObserver" in window)) { finish(); return; }
      function run() {
        body.innerHTML = "";
        var i = 0;
        (function next() {
          if (i >= data.length) { body.appendChild(el("div", "c cur", "")); return; }
          var l = data[i++];
          if (l.k !== "c") { line(l); setTimeout(next, l.t ? 230 : 120); return; }
          var d = line({ k: "c cur", t: "" }), n = 0;
          (function type() {
            d.textContent = l.t.slice(0, ++n);
            if (n < l.t.length) setTimeout(type, 22 + Math.random() * 30);
            else { d.className = "c"; setTimeout(next, 420); }
          })();
        })();
      }
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !started) { started = true; io.disconnect(); run(); }
      }, { threshold: 0.3 });
      io.observe(box);
    });
  }

  function year() { $$("[data-year]").forEach(function (y) { y.textContent = String(new Date().getFullYear()); }); }

  /* ------------------------------- controlled velocity: parallax & rail */
  function scrollEffects() {
    var progress = $("#scroll-progress");
    var pItems = $$("[data-parallax]");
    var pw = $("[data-pw]");
    var dock = $("#funnel-dock");
    var dockClose = $("[data-funnel-close]");
    var pricingEl = $("#pricing"), ctaEl = $(".cta");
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
      if (progress) {
        progress.style.setProperty("--scroll-p", Math.min(1, Math.max(0, sy / maxScroll)).toFixed(4));
      }
      if (dock) {
        var showDock = !dockDismissed && sy > 640 && !hideTargetsInView;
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
        pw.style.setProperty("--pw-tilt", (rel * 4.5).toFixed(2) + "deg");
      }
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  /* --------------------------------------- specular cursor card spotlight */
  function spotlights() {
    if (reduce.matches || !window.matchMedia("(pointer: fine)").matches) return;
    document.addEventListener("pointermove", function (e) {
      var target = e.target && e.target.closest ? e.target.closest(".card, .panel, .step") : null;
      if (!target) return;
      var r = target.getBoundingClientRect();
      target.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px");
      target.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* --------------------------------------------------- active section spy */
  function scrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var links = $$('.nav-links a[href^="#"]');
    if (!links.length) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute("aria-current"); });
        var active = map[e.target.id];
        if (active) active.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-25% 0px -60% 0px", threshold: 0.01 });
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  }

  /* ---------------------------------------- architecture stage focus tabs */
  function archTabs() {
    var stage = $(".arch-stage");
    if (!stage) return;
    var tabs = $$("[data-arch-stage]", stage);
    function select(n) {
      stage.setAttribute("data-stage", n);
      tabs.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-arch-stage") === n ? "true" : "false");
      });
    }
    tabs.forEach(function (b) {
      var n = b.getAttribute("data-arch-stage");
      b.addEventListener("click", function () { select(n); });
      b.addEventListener("mouseenter", function () { select(n); });
    });
  }

  /* ------------------------------------------- homepage quickstarts + calc */
  function quickstarts() {
    var box = $("[data-quickstart]");
    if (!box) return;
    var codeEl = $("#qs-code", box), copyEl = $("#qs-copy", box), labelEl = $("#qs-win-label", box);
    var tabs = $$("[data-qs-tab]", box);
    var SNIPPETS = {
      claude: {
        label: "quickstart — Claude Code",
        code: "export ANTHROPIC_BASE_URL=\"https://gateway.xlaunch.work\"\nexport ANTHROPIC_API_KEY=\"sk-cp-...\"\nclaude"
      },
      cursor: {
        label: "quickstart — Cursor IDE",
        code: "OpenAI Base URL: https://gateway.xlaunch.work/v1\nAPI Key: sk-cp-...\nModel: auto (or any catalog model id)"
      },
      codex: {
        label: "quickstart — Codex CLI",
        code: "OPENAI_BASE_URL=\"https://gateway.xlaunch.work/v1\" \\\nOPENAI_API_KEY=\"sk-cp-...\" \\\ncodex"
      },
      openai: {
        label: "quickstart — OpenAI Python SDK",
        code: "from openai import OpenAI\n\nclient = OpenAI(\n    base_url=\"https://gateway.xlaunch.work/v1\",\n    api_key=\"sk-cp-...\",\n)\nresp = client.chat.completions.create(\n    model=\"auto\",\n    messages=[{\"role\": \"user\", \"content\": \"Hello\"}],\n)"
      },
      anthropic: {
        label: "quickstart — Anthropic Python SDK",
        code: "import anthropic\n\nclient = anthropic.Anthropic(\n    base_url=\"https://gateway.xlaunch.work\",\n    api_key=\"sk-cp-...\",\n)\nmsg = client.messages.create(\n    model=\"claude-sonnet-4-5\",\n    max_tokens=256,\n    messages=[{\"role\": \"user\", \"content\": \"Hello\"}],\n)"
      }
    };
    function select(key) {
      var spec = SNIPPETS[key] || SNIPPETS.claude;
      if (codeEl) codeEl.textContent = spec.code;
      if (labelEl) labelEl.textContent = spec.label;
      if (copyEl) copyEl.setAttribute("data-copy", spec.code);
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-qs-tab") === key;
        t.classList.toggle("btn-primary", on);
        t.classList.toggle("btn-quiet", !on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { select(t.getAttribute("data-qs-tab")); });
    });
    select("claude");
  }

  function budgetCalculator() {
    var inEl = $("#calc-in-m"), outEl = $("#calc-out-m"), keysEl = $("#calc-keys"), outBox = $("#calc-output");
    if (!inEl || !outEl || !keysEl || !outBox) return;
    function recompute() {
      var inM = Math.max(0, Number(inEl.value) || 0);
      var outM = Math.max(0, Number(outEl.value) || 0);
      var keys = Math.max(1, Math.floor(Number(keysEl.value) || 1));
      var totalM = inM + outM;
      var estUsd = totalM * 2;
      var tokPerKey = Math.round((totalM * 1000000) / keys);
      var rec = keys > 1 && estUsd >= 50
        ? "Team Pilot ($149/workspace/mo + cost-plus usage) for shared account cap, allowlists & audit export"
        : (estUsd <= 25 ? "Builder Credit Pack ($25 one-time)" : "Scale Credit Pack ($100 one-time)");
      outBox.textContent = "";
      outBox.appendChild(document.createTextNode("Estimated Gateway usage at $2/1M combined tokens (" + totalM.toLocaleString("en-US") + "M total): "));
      var b = document.createElement("strong");
      b.textContent = "$" + estUsd.toFixed(2) + "/mo";
      outBox.appendChild(b);
      outBox.appendChild(document.createTextNode(" (" + tokPerKey.toLocaleString("en-US") + " tokens/key cap suggested) \u00b7 Recommended: " + rec + "."));
    }
    inEl.addEventListener("input", recompute);
    outEl.addEventListener("input", recompute);
    keysEl.addEventListener("input", recompute);
    recompute();
  }

  function boot() {
    reveal(); headingReveal(); sectionIndex(); copyButtons(); nav(); installs(); plans();
    productWindow(); typed(); year();
    scrollEffects(); spotlights(); scrollSpy(); archTabs(); quickstarts(); budgetCalculator();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
