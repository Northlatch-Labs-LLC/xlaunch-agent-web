/* Interactive Control-Plane Routing Cockpit, Failover Simulator,
   JSONL Supervision Stepper & CSV Ledger View.
   Strictly uses CSP-safe DOM handlers (no inline scripts/handlers) and
   clearly distinguishes live Gateway health from documented test simulations. */
(function () {
  "use strict";

  var XL = window.XL || {};

  /* --------------------------------------- Strategy & Bezier SVG Cockpit */
  function initRoutingCockpit() {
    var stratBtns = Array.prototype.slice.call(document.querySelectorAll("[data-route-strategy]"));
    var modelLabel = document.getElementById("route-model-label");
    var latencyLabel = document.getElementById("route-latency-label");
    var modePill = document.getElementById("route-mode-pill");
    var beamPrimary = document.getElementById("beam-primary");
    var beamBackup = document.getElementById("beam-backup");
    var upstreamsPill = document.querySelector("[data-cockpit-upstreams]");

    if (upstreamsPill && XL.gatewayUrl) {
      fetch(XL.gatewayUrl + "/readyz")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && typeof d.ready_upstreams === "number") {
            upstreamsPill.textContent = d.ready_upstreams + " upstreams live";
          }
        })
        .catch(function () { /* keep static fallback */ });
    }

    var STRATEGIES = {
      balanced: { primary: "claude-sonnet-4-5", backup: "gpt-4.1", note: "Balanced policy · 5M cap" },
      cost: { primary: "qwen3-coder:480b", backup: "llama-3.1-8b-instant", note: "Cost-optimized · $2/1M flat" },
      fastest: { primary: "gemini-2.5-flash", backup: "llama-3.3-70b-versatile", note: "Low-TTFB pool" },
      frontier: { primary: "claude-opus-4-1", backup: "o3", note: "Allowlist: frontier only" }
    };
    var activeStrat = "balanced";
    var inFailover = false;

    function syncCockpit() {
      var spec = STRATEGIES[activeStrat] || STRATEGIES.balanced;
      if (modelLabel) modelLabel.textContent = inFailover ? spec.backup + " (backup key_b)" : spec.primary + " (key_a)";
      if (modePill) modePill.textContent = spec.note;
      if (latencyLabel) latencyLabel.textContent = inFailover ? "HTTP 200 OK · X-Fallback-Attempts: 1" : "HTTP 200 OK · Pre-stream guarded";
      if (beamPrimary) beamPrimary.setAttribute("stroke", inFailover ? "#e0716a" : "#45c580");
      if (beamBackup) beamBackup.setAttribute("stroke", inFailover ? "#45c580" : "#33443c");
    }

    stratBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeStrat = btn.getAttribute("data-route-strategy") || "balanced";
        stratBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncCockpit();
      });
    });

    window.__XLSyncRouteFailover = function (failed) {
      inFailover = Boolean(failed);
      syncCockpit();
    };
    syncCockpit();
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
      if (window.__XLSyncRouteFailover) window.__XLSyncRouteFailover(false);
      logOut.textContent = "idle · Click \"Simulate upstream 429\" to replay failover.demo.test.ts trace";
    }

    runBtn.addEventListener("click", function () {
      reset();
      if (nodeRouter) nodeRouter.className = "sim-node is-ok";
      nodeKeyA.className = "sim-node is-err";
      if (keyABadge) { keyABadge.className = "status status-deprecated"; keyABadge.textContent = "429 · Cooldown"; }
      if (window.__XLSyncRouteFailover) window.__XLSyncRouteFailover(true);
      logOut.textContent = "attempt=0 provider_key=key_a status=429 (pre-stream) action=bench_and_failover...";

      setTimeout(function () {
        nodeKeyB.className = "sim-node is-ok";
        if (keyBBadge) { keyBBadge.className = "status status-live"; keyBBadge.textContent = "HTTP 200 OK"; }
        logOut.textContent = "attempt=1 provider_key=key_b status=200 action=commit_response | X-Fallback-Attempts: 1 | headers_flushed=false (pre-stream guarded)";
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
        ln.classList.toggle("is-highlighted", (idx === 0 && i === 0) || (idx === 1 && (i === 1 || i === 2)) || (idx === 2 && i === 3) || (idx === 3 && i === 4));
      });
      caption.textContent = CAPTIONS[idx] || CAPTIONS[0];
    }

    stepBtns.forEach(function (b, i) { b.addEventListener("click", function () { applyStep(i); }); });
    if (nextBtn) nextBtn.addEventListener("click", function () { applyStep((current + 1) % CAPTIONS.length); });
    applyStep(2);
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
    initRoutingCockpit();
    initFailoverSimulator();
    initSupervisionStepper();
    initLedgerToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
