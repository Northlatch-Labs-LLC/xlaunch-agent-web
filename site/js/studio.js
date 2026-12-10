/* Xlaunch V2 Flagship Conversion & Interactive Studio Engine:
   - Smart OS/architecture download CTA hydration (macOS arm64 / x64 / CLI)
   - Hero 4-mode instant install switcher (Xlaunch CLI, Claude Code, Cursor, Codex)
   - Interactive 4-mission Xlaunch Agent Desktop Studio (#agent-studio) with live
     fail-closed Allow once / Deny gate, unified diff, app preview & JSONL inspector
   - Interactive Spend-Cap Stop Simulator (#cap-sim)
   - Command Palette quick-launcher (Cmd/Ctrl + K)
   - Pointer-tracked 1px specular border-beam coordinates (.beam-card) */
(function () {
  "use strict";

  var XL = window.XL || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* --------------------------------------- 1. Smart OS/Arch Hero Download */
  function initHeroDownload() {
    var btns = $$("[data-hero-download]");
    if (!btns.length) return;
    var dl = XL.downloads || {};

    function applyDownloadMeta() {
      var plat = XL.platform || "macos";
      var arch = XL.arch || "arm64";
      var ver = XL.releaseVersion || "0.3.0-beta.6";
      var href = "/download";
      var label = "Download for macOS";
      var sub = "Apple Silicon · v" + ver + " .dmg";

      if (plat === "macos") {
        if (arch === "x64" && dl.macosIntel) {
          href = dl.macosIntel;
          sub = "Intel Mac · v" + ver + " .dmg";
        } else if (dl.macos) {
          href = dl.macos;
          sub = "Apple Silicon · v" + ver + " .dmg";
        }
      } else if (plat === "windows" && (dl.windows || XL.releaseBaseUrl)) {
        label = "Download for Windows";
        var isArmWin = arch === "arm64" && XL.releaseBaseUrl;
        sub = (isArmWin ? "Windows ARM64 CLI" : "Windows Desktop") + " · v" + ver + " .exe";
        href = isArmWin ? XL.releaseBaseUrl + "/xlaunch-cli-windows-arm64.exe" : dl.windows;
      } else if (plat === "linux" && (dl.linux || XL.releaseBaseUrl)) {
        label = "Download for Linux";
        var isArmLinux = arch === "arm64" && XL.releaseBaseUrl;
        sub = (isArmLinux ? "Linux ARM64 CLI" : "Linux Desktop") + " · v" + ver + (isArmLinux ? "" : " .AppImage");
        href = isArmLinux ? XL.releaseBaseUrl + "/xlaunch-cli-linux-arm64" : dl.linux;
      } else {
        label = "Download Xlaunch CLI";
        sub = "macOS · Linux · Windows · v" + ver;
        href = "/download";
      }

      btns.forEach(function (btn) {
        btn.setAttribute("href", href);
        var lEl = btn.querySelector("[data-hero-dl-label]");
        var sEl = btn.querySelector("[data-hero-dl-sub]");
        if (lEl) lEl.textContent = label;
        if (sEl) sEl.textContent = sub;
      });
    }

    var prevOnArch = XL.onArch;
    XL.onArch = function () {
      if (typeof prevOnArch === "function") prevOnArch();
      applyDownloadMeta();
    };
    applyDownloadMeta();
  }

  /* --------------------------------------- 2. Hero Instant-Install Switcher */
  function initCliDock() {
    var modeBtns = $$("[data-cli-mode]");
    var codeEl = $("#hero-cli-code");
    var copyBtn = $("#hero-cli-copy");
    if (!modeBtns.length || !codeEl || !copyBtn) return;

    var ver = XL.releaseVersion || "0.3.0-beta.6";
    var MODES = {
      harness: XL.installCommand || ("npm install -g @xlaunch/harness@" + ver),
      claude: 'ANTHROPIC_BASE_URL="https://gateway.xlaunch.work" ANTHROPIC_API_KEY="sk-cp-YOUR_KEY" claude',
      cursor: "https://gateway.xlaunch.work/v1   # Cursor OpenAI Base URL (model: auto)",
      codex: 'OPENAI_BASE_URL="https://gateway.xlaunch.work/v1" OPENAI_API_KEY="sk-cp-YOUR_KEY" codex'
    };

    function setMode(mode) {
      var cmd = MODES[mode] || MODES.harness;
      codeEl.textContent = cmd;
      copyBtn.setAttribute("data-copy", cmd);
      copyBtn.setAttribute("data-integration", mode === "harness" ? "xlaunch-cli" : mode);
      modeBtns.forEach(function (b) {
        var on = b.getAttribute("data-cli-mode") === mode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    modeBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        setMode(b.getAttribute("data-cli-mode") || "harness");
      });
    });
    setMode("harness");
  }

  /* --------------------------------------- 3. Interactive 4-Mission Studio */
  var MISSIONS = [
    {
      id: 0,
      title: "Xlaunch Agent — acme-store",
      model: "claude-sonnet-4-5 · sk-cp-prod",
      cost: "$0.0036 · 1,800 tok",
      sandbox: "workspace-write (full)",
      prompt: "Checkout 500s on submit when qty is omitted. Reproduce, patch, and verify.",
      steps: [
        { k: "Tool", tag: "browser", text: "open localhost:3000/checkout · submit empty qty -> 500 NaN" },
        { k: "Edit", tag: "fs.edit", text: "src/checkout/total.ts  +4 −2  (guarded quantity fallback)" }
      ],
      hasGate: true,
      gateCmd: "pnpm test checkout --run",
      approveStep: { k: "Pass", tag: "bash", text: "pnpm test checkout --run -> 12/12 passed · Order #1042 confirmed" },
      denyStep: { k: "Deny", tag: "policy", text: "bash execution denied (fail-closed) · awaiting manual review" },
      diffFile: "src/checkout/total.ts",
      diffLines: [
        { type: "ctx", text: "export function computeOrderTotal(items: CartItem[]) {" },
        { type: "ctx", text: "  return items.reduce((sum, item) => {" },
        { type: "del", text: "    const qty = item.qty;" },
        { type: "add", text: "    const raw = Number(item.qty ?? 1);" },
        { type: "add", text: "    const qty = Number.isFinite(raw) && raw > 0 ? raw : 1;" },
        { type: "ctx", text: "    return sum + item.unitCents * qty;" },
        { type: "ctx", text: "  }, 0);" },
        { type: "ctx", text: "}" }
      ],
      previewBefore: { url: "localhost:3000/checkout", total: "NaN", badge: "500 · Internal Server Error", state: "failing" },
      previewAfter: { url: "localhost:3000/checkout", total: "$48.00", badge: "200 · Order #1042 confirmed", state: "passing" },
      previewDenied: { url: "localhost:3000/checkout", total: "NaN", badge: "Paused · Approval denied", state: "failing" },
      jsonlPending: [
        '{"seq":1,"type":"sandbox/mode","preset":"workspace-write","enforcement":"full"}',
        '{"seq":2,"type":"tool/call","tool":"fs.edit","path":"src/checkout/total.ts"}',
        '{"seq":3,"type":"approval/asked","tool":"bash","cmd":"pnpm test checkout --run"}'
      ],
      jsonlApproved: [
        '{"seq":1,"type":"sandbox/mode","preset":"workspace-write","enforcement":"full"}',
        '{"seq":2,"type":"tool/call","tool":"fs.edit","path":"src/checkout/total.ts"}',
        '{"seq":3,"type":"approval/asked","tool":"bash","cmd":"pnpm test checkout --run"}',
        '{"seq":4,"type":"approval/decided","outcome":"allowed-once"}',
        '{"seq":5,"type":"tool/result","exitCode":0,"summary":"12/12 passed"}'
      ],
      jsonlDenied: [
        '{"seq":1,"type":"sandbox/mode","preset":"workspace-write","enforcement":"full"}',
        '{"seq":2,"type":"tool/call","tool":"fs.edit","path":"src/checkout/total.ts"}',
        '{"seq":3,"type":"approval/asked","tool":"bash","cmd":"pnpm test checkout --run"}',
        '{"seq":4,"type":"approval/decided","outcome":"denied","failClosed":true}'
      ]
    },
    {
      id: 1,
      title: "Xlaunch Agent — auth-audit",
      model: "claude-sonnet-4-5 · sk-cp-audit",
      cost: "$0.0021 · 1,040 tok",
      sandbox: "read-only + fs-sandbox",
      prompt: "Audit session cookie flags in src/auth/* without touching production secrets.",
      steps: [
        { k: "Tool", tag: "search", text: "rg -n 'Set-Cookie|httpOnly' src/auth/ -> 4 matches" },
        { k: "Fence", tag: "fs-sandbox", text: "blocked read .env.production (credential-shaped path)" },
        { k: "Pass", tag: "lsp", text: "Verified httpOnly + sameSite=lax on all 3 session handlers" }
      ],
      hasGate: false,
      statusDone: "blocked secret · audit complete",
      diffFile: "fs-sandbox · boundary report",
      diffLines: [
        { type: "ctx", text: "# Sensitive-Read Fence (fs-sandbox)" },
        { type: "ctx", text: "preset: read-only | fs-sandbox: active" },
        { type: "del", text: "DENY  read ~/.ssh/id_ed25519  [EACCES]" },
        { type: "del", text: "DENY  read .env.production     [EACCES]" },
        { type: "add", text: "ALLOW read src/auth/session.ts [OK]" },
        { type: "add", text: "ALLOW read src/auth/cookies.ts [OK]" }
      ],
      previewAfter: { url: "fs-sandbox://audit", total: "0 leaks", badge: "Sensitive reads fenced · Audit passed", state: "passing" },
      jsonlApproved: [
        '{"seq":1,"type":"sandbox/mode","preset":"read-only","fsSandbox":true}',
        '{"seq":2,"type":"tool/blocked","tool":"fs.read","path":".env.production","reason":"credential_fence"}',
        '{"seq":3,"type":"tool/result","tool":"lsp","summary":"3/3 session handlers compliant"}'
      ]
    },
    {
      id: 2,
      title: "Xlaunch Agent — gateway-route",
      model: "auto → gemini-2.5-flash / claude-sonnet-4-5",
      cost: "$0.0014 · 920 tok",
      sandbox: "workspace-write · cap: $5",
      prompt: "Index 48 service files, summarize dependencies, and check for 429 fallbacks.",
      steps: [
        { k: "Route", tag: "gateway", text: "model=auto -> gemini-2.5-flash (fast repo scan · 610 tok)" },
        { k: "Guard", tag: "failover", text: "key_a 429 pre-stream -> benched -> key_b HTTP 200 OK" },
        { k: "Pass", tag: "ledger", text: "Recorded 310 out tok · $0.001400 debited · CSV ready" }
      ],
      hasGate: false,
      statusDone: "routed · pre-stream guarded",
      diffFile: "X-Routed-Via · Gateway Trace",
      diffLines: [
        { type: "ctx", text: "POST https://gateway.xlaunch.work/v1/responses" },
        { type: "ctx", text: "Authorization: Bearer sk-cp-***8f1a (allowlist: *)" },
        { type: "del", text: "attempt=0 upstream=key_a status=429 (headers_flushed=false)" },
        { type: "add", text: "attempt=1 upstream=key_b status=200 X-Fallback-Attempts: 1" },
        { type: "add", text: "ledger: usd_micros_charged=1400 prompt_body=omitted" }
      ],
      previewAfter: { url: "gateway.xlaunch.work/v1", total: "$0.0014", badge: "HTTP 200 · Pre-stream failover OK", state: "passing" },
      jsonlApproved: [
        '{"seq":1,"type":"gateway/route","requested":"auto","selected":"gemini-2.5-flash"}',
        '{"seq":2,"type":"gateway/failover","from":"key_a","to":"key_b","preStream":true}',
        '{"seq":3,"type":"billing/debit","usdMicros":1400,"promptPersisted":false}'
      ]
    },
    {
      id: 3,
      title: "Xlaunch Agent — parallel-swarm",
      model: "claude-sonnet-4-5 × 3 workers",
      cost: "$0.0084 · 4,120 tok",
      sandbox: "workspace-write · cap: $25",
      prompt: "Refactor billing ledger parser, update types, and verify test suite in parallel.",
      steps: [
        { k: "Fork", tag: "subagents", text: "spawned 3 workers: [schema-check, api-patch, vitest-runner]" },
        { k: "Merge", tag: "workflows", text: "3/3 worker branches verified · 0 file conflicts" },
        { k: "Pass", tag: "bash", text: "pnpm test -> 38 passed · SessionEvent checkpoint saved" }
      ],
      hasGate: false,
      statusDone: "3/3 workers merged",
      diffFile: "parallel-swarm · worker summary",
      diffLines: [
        { type: "add", text: "[worker-1 schema-check]  src/ledger/types.ts     verified" },
        { type: "add", text: "[worker-2 api-patch]     src/ledger/csv.ts       +18 -6" },
        { type: "add", text: "[worker-3 vitest-runner] tests/ledger.test.ts    38/38 passed" },
        { type: "ctx", text: "Combined spend: $0.008400 (within $25.00 workspace cap)" }
      ],
      previewAfter: { url: "xlaunch://swarm/checkpoint", total: "38 / 38", badge: "Parallel merge verified · JSONL saved", state: "passing" },
      jsonlApproved: [
        '{"seq":1,"type":"subagent/spawn","workers":["schema-check","api-patch","vitest-runner"]}',
        '{"seq":2,"type":"subagent/complete","worker":"api-patch","filesChanged":2}',
        '{"seq":3,"type":"tool/result","tool":"bash","summary":"38/38 passed"}'
      ]
    }
  ];

  function initAgentStudio() {
    var root = $("#agent-studio");
    if (!root) return;

    var missionBtns = $$("[data-mission]", root);
    var navBtns = $$("[data-mission-nav]", root);
    var inspectorTabs = $$("[data-inspector-tab]", root);
    var winTitle = $("#studio-win-title");
    var modelPill = $("#studio-model-pill");
    var costPill = $("#studio-cost-pill");
    var sandboxPill = $("#studio-sandbox-pill");
    var statusText = $("#studio-status-text");
    var logEl = $("#studio-log");
    var gateBox = $("#studio-approval-box");
    var gateCmd = $("#studio-approval-cmd");
    var approveBtn = $("#studio-approve-btn");
    var denyBtn = $("#studio-deny-btn");
    var replayBtn = $("#studio-replay-btn");
    var diffFile = $("#studio-diff-file");
    var diffLines = $("#studio-diff-lines");
    var previewUrl = $("#studio-preview-url");
    var previewBox = $("#studio-preview-box");
    var previewTot = $("#studio-preview-total");
    var previewBadge = $("#studio-preview-badge");
    var jsonlLines = $("#studio-jsonl-lines");

    var panelDiff = $("#studio-panel-diff");
    var panelPreview = $("#studio-panel-preview");
    var panelJsonl = $("#studio-panel-jsonl");

    var activeMission = 0;
    var activeInspector = "diff";
    var gateState = "pending"; /* pending | approved | denied */
    var replayTimers = [];

    function clearTimers() {
      while (replayTimers.length) clearTimeout(replayTimers.pop());
    }

    function setInspector(tab) {
      activeInspector = tab;
      inspectorTabs.forEach(function (t) {
        var on = t.getAttribute("data-inspector-tab") === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (panelDiff) panelDiff.hidden = tab !== "diff";
      if (panelPreview) panelPreview.hidden = tab !== "preview";
      if (panelJsonl) panelJsonl.hidden = tab !== "jsonl";
    }

    function appendStep(step) {
      var row = el("div", "studio-step");
      var badge = el("span", "studio-step-k" + (step.k === "Pass" ? " is-ok" : (step.k === "Deny" || step.k === "Fence" ? " is-warn" : "")), step.tag);
      row.appendChild(badge);
      row.appendChild(el("span", "studio-step-t", step.text));
      logEl.appendChild(row);
    }

    function renderInspector(m) {
      if (diffFile) diffFile.textContent = m.diffFile;
      if (diffLines) {
        diffLines.innerHTML = "";
        m.diffLines.forEach(function (ln) {
          diffLines.appendChild(el("div", "diff-line diff-" + ln.type, ln.text));
        });
      }
      var prev = m.previewAfter;
      if (m.hasGate) {
        prev = gateState === "approved" ? m.previewAfter : (gateState === "denied" ? m.previewDenied : m.previewBefore);
      }
      if (previewUrl) previewUrl.textContent = prev.url;
      if (previewBox) previewBox.setAttribute("data-state", prev.state);
      if (previewTot) previewTot.textContent = prev.total;
      if (previewBadge) previewBadge.textContent = prev.badge;

      if (jsonlLines) {
        var lines = m.jsonlApproved;
        if (m.hasGate) {
          lines = gateState === "approved" ? m.jsonlApproved : (gateState === "denied" ? m.jsonlDenied : m.jsonlPending);
        }
        jsonlLines.innerHTML = "";
        lines.forEach(function (line) {
          jsonlLines.appendChild(el("div", "jsonl-line", line));
        });
      }
    }

    function renderMission(idx, animate) {
      clearTimers();
      activeMission = idx;
      var m = MISSIONS[idx] || MISSIONS[0];
      gateState = m.hasGate ? "pending" : "approved";

      missionBtns.forEach(function (b) {
        var on = Number(b.getAttribute("data-mission")) === idx;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      navBtns.forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-mission-nav")) === idx);
      });

      if (winTitle) winTitle.textContent = m.title;
      if (modelPill) modelPill.textContent = m.model;
      if (costPill) costPill.textContent = m.cost;
      if (sandboxPill) sandboxPill.textContent = m.sandbox;
      if (statusText) statusText.textContent = m.hasGate ? "awaiting approval" : (m.statusDone || "verified");

      logEl.innerHTML = "";
      logEl.appendChild(el("div", "studio-prompt", m.prompt));

      if (gateBox) gateBox.hidden = true;
      renderInspector(m);

      if (!animate || reduce.matches) {
        m.steps.forEach(appendStep);
        if (m.hasGate && gateBox) {
          if (gateCmd) gateCmd.textContent = m.gateCmd;
          gateBox.hidden = false;
        }
        return;
      }

      if (statusText) statusText.textContent = "working";
      m.steps.forEach(function (st, sIdx) {
        replayTimers.push(setTimeout(function () {
          appendStep(st);
          if (sIdx === m.steps.length - 1) {
            if (m.hasGate && gateBox) {
              if (gateCmd) gateCmd.textContent = m.gateCmd;
              gateBox.hidden = false;
              if (statusText) statusText.textContent = "awaiting approval";
            } else if (statusText) {
              statusText.textContent = m.statusDone || "verified";
            }
          }
        }, (sIdx + 1) * 320));
      });
    }

    if (approveBtn) {
      approveBtn.addEventListener("click", function () {
        var m = MISSIONS[activeMission];
        if (!m || !m.hasGate || gateState !== "pending") return;
        gateState = "approved";
        if (gateBox) gateBox.hidden = true;
        appendStep(m.approveStep);
        if (statusText) statusText.textContent = "verified";
        renderInspector(m);
        setInspector("preview");
      });
    }

    if (denyBtn) {
      denyBtn.addEventListener("click", function () {
        var m = MISSIONS[activeMission];
        if (!m || !m.hasGate || gateState !== "pending") return;
        gateState = "denied";
        if (gateBox) gateBox.hidden = true;
        appendStep(m.denyStep);
        if (statusText) statusText.textContent = "denied (fail-closed)";
        renderInspector(m);
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", function () {
        renderMission(activeMission, true);
      });
    }

    missionBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        renderMission(Number(b.getAttribute("data-mission")) || 0, true);
      });
    });
    navBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        renderMission(Number(b.getAttribute("data-mission-nav")) || 0, true);
      });
    });
    inspectorTabs.forEach(function (t) {
      t.addEventListener("click", function () {
        setInspector(t.getAttribute("data-inspector-tab") || "diff");
      });
    });

    setInspector("diff");
    renderMission(0, false);
  }

  /* --------------------------------------- 4. Spend-Cap Stop Simulator */
  function initCapSimulator() {
    var root = $("#cap-sim");
    if (!root) return;
    var presetBtns = $$("[data-cap-preset]", root);
    var runBtn = $("#cap-sim-run");
    var badge = $("#cap-sim-badge");
    var meter = $("#cap-sim-meter");
    var readout = $("#cap-sim-readout");
    var amountEl = $("#cap-sim-amount");

    var capUsd = 25;

    function resetCap(usd) {
      capUsd = usd;
      presetBtns.forEach(function (b) {
        var on = Number(b.getAttribute("data-cap-preset")) === usd;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (badge) {
        badge.className = "status status-live";
        badge.textContent = "Cap armed · $" + usd + ".00";
      }
      if (meter) {
        meter.style.width = "38%";
        meter.style.background = "";
      }
      if (amountEl) amountEl.textContent = "$" + (usd * 0.38).toFixed(2) + " / $" + usd + ".00";
      if (readout) readout.textContent = "Ready · Click \"Simulate runaway loop\" to verify pre-upstream 429 cutoff.";
    }

    presetBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        resetCap(Number(b.getAttribute("data-cap-preset")) || 25);
      });
    });

    if (runBtn) {
      runBtn.addEventListener("click", function () {
        if (meter) {
          meter.style.width = "100%";
          meter.style.background = "#e0716a";
        }
        if (amountEl) amountEl.textContent = "$" + capUsd.toFixed(2) + " / $" + capUsd + ".00";
        if (badge) {
          badge.className = "status status-deprecated";
          badge.textContent = "429 · client_profile_cap_reached";
        }
        if (readout) {
          readout.textContent = "Stopped before upstream dispatch · $0.00 unbudgeted overage · Retry-After emitted.";
        }
      });
    }

    resetCap(25);
  }

  /* --------------------------------------- 5. Quick-Launch Command Palette */
  function initCommandPalette() {
    var openBtn = $("#cmdk-open");
    var modal = $("#cmdk-modal");
    var backdrop = $("#cmdk-backdrop");
    var closeBtn = $("#cmdk-close");
    var input = $("#cmdk-input");
    var list = $("#cmdk-list");
    if (!modal || !input || !list) return;

    var dl = XL.downloads || {};
    var ver = XL.releaseVersion || "0.3.0-beta.6";
    var installCmd = XL.installCommand || ("npm install -g @xlaunch/harness@" + ver);
    var ACTIONS = [
      {
        title: "Open Download Center (all 6 platforms & signatures)",
        hint: "/download",
        keywords: "download center windows linux mac dmg zip cli minisign checksum verify",
        run: function () {
          window.location.href = "/download";
        }
      },
      {
        title: "Download Xlaunch for macOS (Apple Silicon)",
        hint: "v" + ver + " .dmg",
        keywords: "download mac arm64 dmg desktop app install",
        run: function () {
          if (dl.macos) window.location.href = dl.macos;
        }
      },
      {
        title: "Download Xlaunch for macOS (Intel x64)",
        hint: "v" + ver + " .dmg",
        keywords: "download mac intel x64 dmg desktop app",
        run: function () {
          if (dl.macosIntel) window.location.href = dl.macosIntel;
        }
      },
      {
        title: "Copy CLI install command",
        hint: installCmd,
        keywords: "cli npm install terminal linux windows harness",
        run: function () {
          var cmd = installCmd;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cmd).catch(function () {});
          }
          var copyBtn = $("#hero-cli-copy");
          if (copyBtn) copyBtn.click();
          var cmdkLabel = openBtn ? openBtn.querySelector("span") : null;
          if (cmdkLabel) {
            var origText = cmdkLabel.textContent;
            cmdkLabel.textContent = "Copied CLI \u2713";
            setTimeout(function () { cmdkLabel.textContent = origText; }, 1500);
          }
        }
      },
      {
        title: "Claim $5 free verified Gateway credit",
        hint: "/signup?intent=harness",
        keywords: "signup free credit 5 key api account start",
        run: function () {
          window.location.href = "/signup?intent=harness";
        }
      },
      {
        title: "Jump to Interactive Agent Studio",
        hint: "#agent-studio",
        keywords: "studio demo approve diff sandbox",
        run: function () {
          var target = $("#agent-studio");
          if (target) target.scrollIntoView({ behavior: "smooth" });
          else window.location.href = "/#agent-studio";
        }
      },
      {
        title: "Trigger live 429 Failover Simulator",
        hint: "#demonstrations",
        keywords: "429 failover simulator test gateway",
        run: function () {
          var target = $("#demonstrations");
          var simBtn = $("#sim-run-429");
          if (target && simBtn) {
            target.scrollIntoView({ behavior: "smooth" });
            simBtn.click();
          } else {
            window.location.href = "/#demonstrations";
          }
        }
      },
      {
        title: "Browse 99+ live catalog models",
        hint: "/models",
        keywords: "models catalog claude gpt gemini ollama qwen",
        run: function () {
          window.location.href = "/models";
        }
      },
      {
        title: "Toggle Day / Night theme",
        hint: "Theme switch",
        keywords: "theme dark light day night mode",
        run: function () {
          if (XL.theme) XL.theme.set(XL.theme.get() === "dark" ? "light" : "dark");
        }
      }
    ];

    var filtered = ACTIONS.slice();
    var selectedIdx = 0;

    function renderList() {
      var q = (input.value || "").trim().toLowerCase();
      filtered = ACTIONS.filter(function (item) {
        if (!q) return true;
        return (item.title + " " + item.hint + " " + item.keywords).toLowerCase().indexOf(q) > -1;
      });
      if (selectedIdx >= filtered.length) selectedIdx = Math.max(0, filtered.length - 1);
      list.innerHTML = "";
      if (!filtered.length) {
        list.appendChild(el("div", "cmdk-empty", "No matching actions."));
        return;
      }
      filtered.forEach(function (item, idx) {
        var btn = el("button", "cmdk-item" + (idx === selectedIdx ? " is-selected" : ""));
        btn.type = "button";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", idx === selectedIdx ? "true" : "false");
        btn.appendChild(el("span", "cmdk-item-title", item.title));
        btn.appendChild(el("span", "cmdk-item-hint", item.hint));
        btn.addEventListener("click", function () {
          close();
          item.run();
        });
        list.appendChild(btn);
      });
    }

    function open() {
      modal.hidden = false;
      input.value = "";
      selectedIdx = 0;
      renderList();
      requestAnimationFrame(function () { input.focus(); });
    }

    function close() {
      modal.hidden = true;
      if (openBtn) openBtn.focus();
    }

    if (openBtn) openBtn.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (backdrop) backdrop.addEventListener("click", close);

    input.addEventListener("input", function () {
      selectedIdx = 0;
      renderList();
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filtered[selectedIdx]) {
          var act = filtered[selectedIdx];
          close();
          act.run();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    });

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.hidden) open(); else close();
      } else if (e.key === "Escape" && !modal.hidden) {
        close();
      }
    });
  }

  /* --------------------------------------- 6. 1px Specular Border Beams */
  function initBorderBeams() {
    if (reduce.matches || !window.matchMedia("(pointer: fine)").matches) return;
    document.addEventListener("pointermove", function (e) {
      var card = e.target && e.target.closest ? e.target.closest(".beam-card, .card:not(.card-static)") : null;
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px");
      card.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
    }, { passive: true });
  }

  function boot() {
    initHeroDownload();
    initCliDock();
    initAgentStudio();
    initCapSimulator();
    initCommandPalette();
    initBorderBeams();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
