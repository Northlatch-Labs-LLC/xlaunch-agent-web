/* Real-logic pricing calculator with synced sliders & live cost bars for /pricing. */
(function () {
  "use strict";
  var modelEl = document.getElementById("pc-model");
  var inEl = document.getElementById("pc-in");
  var outEl = document.getElementById("pc-out");
  var cacheEl = document.getElementById("pc-cache");
  var inRange = document.getElementById("pc-in-range");
  var outRange = document.getElementById("pc-out-range");
  var cacheRange = document.getElementById("pc-cache-range");
  var flatOut = document.getElementById("pc-flat-out");
  var markupOut = document.getElementById("pc-markup-out");
  var upstreamNote = document.getElementById("pc-upstream-note");
  var recOut = document.getElementById("pc-rec-out");
  var capNote = document.getElementById("pc-cap-note");
  var flatBar = document.getElementById("pc-flat-bar");
  var markupBar = document.getElementById("pc-markup-bar");
  var flatBarVal = document.getElementById("pc-flat-bar-val");
  var markupBarVal = document.getElementById("pc-markup-bar-val");
  if (!modelEl || !inEl || !outEl || !cacheEl) return;

  var TIERS = {
    light: { inRate: 0.04, outRate: 0.18 },
    mid: { inRate: 0.60, outRate: 2.40 },
    frontier: { inRate: 3.00, outRate: 15.00 }
  };

  function recompute() {
    var tier = TIERS[modelEl.value] || TIERS.mid;
    var inM = Math.max(0, Number(inEl.value) || 0);
    var outM = Math.max(0, Number(outEl.value) || 0);
    var cachePct = Math.min(100, Math.max(0, Number(cacheEl.value) || 0)) / 100;

    if (inRange) inRange.value = String(Math.min(200, inM));
    if (outRange) outRange.value = String(Math.min(100, outM));
    if (cacheRange) cacheRange.value = String(Math.round(cachePct * 100));

    var flatCost = (inM + outM) * 2.0;
    var uncachedInM = inM * (1 - cachePct);
    var cachedInM = inM * cachePct;
    var upstreamCost = (uncachedInM * tier.inRate) + (cachedInM * tier.inRate * 0.1) + (outM * tier.outRate);
    var markupCost = upstreamCost * 1.4;
    var totalTokens = Math.round((inM + outM) * 1000000);

    flatOut.textContent = "$" + flatCost.toFixed(2) + " / mo";
    markupOut.textContent = "$" + markupCost.toFixed(2) + " / mo";
    upstreamNote.textContent = "Upstream baseline: $" + upstreamCost.toFixed(2) + " \u00b7 Platform fee (0.4\u00d7): $" + (markupCost - upstreamCost).toFixed(2);
    capNote.textContent = "Suggested workspace cap: " + totalTokens.toLocaleString("en-US") + " tokens/mo";

    var maxCost = Math.max(1, flatCost, markupCost);
    if (flatBar) flatBar.style.width = (flatCost === 0 ? 0 : Math.max(4, Math.round((flatCost / maxCost) * 100))) + "%";
    if (markupBar) markupBar.style.width = (markupCost === 0 ? 0 : Math.max(4, Math.round((markupCost / maxCost) * 100))) + "%";
    if (flatBarVal) flatBarVal.textContent = "$" + flatCost.toFixed(2);
    if (markupBarVal) markupBarVal.textContent = "$" + markupCost.toFixed(2);

    if (totalTokens === 0 || flatCost <= 5) {
      recOut.textContent = "Developer ($5 starter credit)";
    } else if (flatCost <= 25 && modelEl.value !== "frontier") {
      recOut.textContent = "Builder Credit Pack ($25)";
    } else if (flatCost <= 100 && modelEl.value !== "frontier") {
      recOut.textContent = "Scale Credit Pack ($100)";
    } else {
      recOut.textContent = "Team Pilot ($149/ws/mo + cost-plus)";
    }
  }

  function bindSync(numEl, rangeEl) {
    if (!rangeEl) return;
    rangeEl.addEventListener("input", function () {
      numEl.value = rangeEl.value;
      recompute();
    });
  }
  bindSync(inEl, inRange);
  bindSync(outEl, outRange);
  bindSync(cacheEl, cacheRange);

  [modelEl, inEl, outEl, cacheEl].forEach(function (el) {
    el.addEventListener("input", recompute);
    el.addEventListener("change", recompute);
  });
  recompute();
})();
