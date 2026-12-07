/* Interactive Control-Plane Hero Console & Section 4 Simulation Workbench.
   Strictly uses CSP-safe DOM handlers (no inline scripts/handlers) and
   clearly distinguishes live Gateway telemetry from documented test scenarios. */
(function () {
  "use strict";

  var XL = window.XL || {};

  /* ------------------------------------------------ Hero Live Controls Demo */
  function initHeroConsole() {
    var approveBtn = document.querySelector("[data-hero-approve]");
    var denyBtn = document.querySelector("[data-hero-deny]");
    var badge = document.getElementById("hero-approval-badge");
    var outcomeMeta = document.getElementById("hero-approval-meta");
    var traceMeta = document.getElementById("hero-trace-meta");
    var capFill = document.getElementById("hero-cap-fill");
    var capLabel = document.getElementById("hero-cap-label");
    var upstreamsPill = document.querySelector("[data-hero-upstreams]");

    if (upstreamsPill && XL.gatewayUrl) {
      fetch(XL.gatewayUrl + "/readyz")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && typeof d.ready_upstreams === "number") {
            upstreamsPill.textContent = d.ready_upstreams + " upstreams ready";
          }
        })
        .catch(function () { /* keep default badge */ });
    }

    if (!approveBtn || !denyBtn || !badge || !outcomeMeta || !traceMeta) return;

    function setState(mode) {
      approveBtn.classList.toggle("is-active", mode === "approved");
      denyBtn.classList.toggle("is-active", mode === "denied");
      approveBtn.setAttribute("aria-pressed", mode === "approved" ? "true" : "false");
      denyBtn.setAttribute("aria-pressed", mode === "denied" ? "true" : "false");

      if (mode === "approved") {
        badge.className = "status status-live";
        badge.textContent = "allowed-once";
        outcomeMeta.textContent = "approval/decided: allowed-once · vitest 15/15 passed";
        traceMeta.textContent = "200 OK · 184ms · X-Routed-Via: claude-sonnet-4-5 · -$0.0036 · checkpoint #413";
        if (capFill) capFill.style.width = "65%";
        if (capLabel) capLabel.textContent = "3,251,800 / 5,000,000 tokens";
      } else {
        badge.className = "status status-deprecated";
        badge.textContent = "denied (fail-closed)";
        outcomeMeta.textContent = "approval/decided: denied · bash aborted · 0 files modified";
        traceMeta.textContent = "exec blocked locally · 0 upstream tokens dispatched · $0.0000 spent";
        if (capFill) capFill.style.width = "64%";
        if (capLabel) capLabel.textContent = "3,250,000 / 5,000,000 tokens";
      }
    }

    approveBtn.addEventListener("click", function () { setState("approved"); });
    denyBtn.addEventListener("click", function () { setState("denied"); });
  }

  /* --------------------------------------- Tab 1: Interactive JSONL Stepper */
  function initSupervisionStepper() {
    var stepBtns = Array.prototype.slice.call(document.querySelectorAll("[data-sim-step]"));
    var nextBtn = document.getElementById("sim-step-next");
    var lines = Array.prototype.slice.call(document.querySelectorAll("[data-jsonl-line]"));
    var caption = document.getElementById("sim-step-caption");
    if (!stepBtns.length || !lines.length || !caption) return;

    var CAPTIONS = [
      "Step 1/4: Kernel sandbox locks writes to the repository directory (workspace-write).",
      "Step 2/4: Agent invokes bash (`npm test`); Harness pauses fail-closed before executing.",
      "Step 3/4: Reviewer inspects command and clicks Allow once (`allowed-once`).",
      "Step 4/4: Test suite completes 14/14 passing; immutable JSONL event committed to disk."
    ];
    var current = 2;

    function applyStep(idx) {
      current = idx;
      stepBtns.forEach(function (b, i) {
        b.classList.toggle("is-active", i === idx);
        b.setAttribute("aria-pressed", i === idx ? "true" : "false");
      });
      lines.forEach(function (ln, i) {
        ln.classList.toggle("is-highlighted", i === idx || (idx === 0 && i === 0) || (idx === 1 && (i === 1 || i === 2)) || (idx === 2 && i === 3) || (idx === 3 && i === 4));
      });
      caption.textContent = CAPTIONS[idx] || CAPTIONS[0];
    }

    stepBtns.forEach(function (b, i) {
      b.addEventListener("click", function () { applyStep(i); });
    });
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        applyStep((current + 1) % CAPTIONS.length);
      });
    }
    applyStep(2);
  }

  /* ------------------------------------ Tab 2: Pre-Stream 429 Failover Demo */
  function initFailoverSimulator() {
    var runBtn = document.getElementById("sim-run-429");
    var midBtn = document.getElementById("sim-run-midstream");
    var resetBtn = document.getElementById("sim-reset");
    var nodeRouter = document.getElementById("sim-node-router");
    var nodeKeyA = document.getElementById("sim-node-keya");
    var nodeKeyB = document.getElementById("sim-node-keyb");
    var keyABadge = document.getElementById("sim-keya-badge");
    var keyBBadge = document.getElementById("sim-keyb-badge");
    var logOut = document.getElementById("sim-failover-log");
    if (!runBtn || !nodeKeyA || !nodeKeyB || !logOut) return;

    function reset() {
      if (nodeRouter) nodeRouter.className = "sim-node";
      nodeKeyA.className = "sim-node";
      nodeKeyB.className = "sim-node";
      if (keyABadge) { keyABadge.className = "status status-live"; keyABadge.textContent = "Primary healthy"; }
      if (keyBBadge) { keyBBadge.className = "status status-beta"; keyBBadge.textContent = "Standby"; }
      logOut.textContent = "idle · Click \"Simulate upstream 429\" to replay failover.demo.test.ts trace";
    }

    runBtn.addEventListener("click", function () {
      reset();
      if (nodeRouter) nodeRouter.className = "sim-node is-ok";
      nodeKeyA.className = "sim-node is-err";
      if (keyABadge) { keyABadge.className = "status status-deprecated"; keyABadge.textContent = "HTTP 429 · Cooled down"; }
      logOut.textContent = "attempt=0 provider_key=key_a status=429 (pre-stream) action=bench_and_failover...";

      setTimeout(function () {
        nodeKeyB.className = "sim-node is-ok";
        if (keyBBadge) { keyBBadge.className = "status status-live"; keyBBadge.textContent = "HTTP 200 OK"; }
        logOut.textContent = "attempt=1 provider_key=key_b status=200 action=commit_response | X-Fallback-Attempts: 1 | 0 dropped turns";
      }, 320);
    });

    if (midBtn) {
      midBtn.addEventListener("click", function () {
        reset();
        if (nodeRouter) nodeRouter.className = "sim-node is-warn";
        nodeKeyA.className = "sim-node is-err";
        if (keyABadge) { keyABadge.className = "status status-deprecated"; keyABadge.textContent = "Mid-stream drop"; }
        if (keyBBadge) { keyBBadge.className = "status status-planned"; keyBBadge.textContent = "Not replayed"; }
        logOut.textContent = "stream=committed headers_flushed=true -> explicit error emitted; never silently replayed to prevent duplicate side effects.";
      });
    }

    if (resetBtn) resetBtn.addEventListener("click", reset);
  }

  /* ------------------------------------ Tab 3: Ledger vs CSV Evidence View */
  function initLedgerToggle() {
    var tableBtn = document.getElementById("ev-view-table");
    var csvBtn = document.getElementById("ev-view-csv");
    var tablePanel = document.getElementById("ev-panel-table");
    var csvPanel = document.getElementById("ev-panel-csv");
    if (!tableBtn || !csvBtn || !tablePanel || !csvPanel) return;

    function show(mode) {
      var isTable = mode === "table";
      tablePanel.hidden = !isTable;
      csvPanel.hidden = isTable;
      tableBtn.classList.toggle("is-active", isTable);
      csvBtn.classList.toggle("is-active", !isTable);
    }

    tableBtn.addEventListener("click", function () { show("table"); });
    csvBtn.addEventListener("click", function () { show("csv"); });
  }

  function boot() {
    initHeroConsole();
    initSupervisionStepper();
    initFailoverSimulator();
    initLedgerToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
