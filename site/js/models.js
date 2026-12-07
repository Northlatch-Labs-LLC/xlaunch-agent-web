/* Live catalog explorer for /models. */
(function () {
  "use strict";
  var XL = window.XL || {};
  var searchEl = document.getElementById("m-search");
  var provEl = document.getElementById("m-provider");
  var capEl = document.getElementById("m-cap");
  var summaryEl = document.getElementById("m-summary");
  var tbody = document.getElementById("m-tbody");
  if (!tbody) return;

  var allModels = [];

  function paint() {
    var q = (searchEl.value || "").trim().toLowerCase();
    var p = provEl.value;
    var c = capEl.value;
    var filtered = allModels.filter(function (m) {
      if (p && m.platform !== p) return false;
      if (c === "tools" && !m.supportsTools) return false;
      if (c === "vision" && !m.supportsVision) return false;
      if (q && m.id.toLowerCase().indexOf(q) === -1 && String(m.displayName || "").toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    summaryEl.textContent = "Showing " + filtered.length + " of " + allModels.length + " live catalog models.";
    tbody.innerHTML = "";
    if (!filtered.length) {
      var emptyTr = document.createElement("tr");
      var emptyTd = document.createElement("td");
      emptyTd.setAttribute("colspan", "6");
      emptyTd.textContent = "No models match the current filter.";
      emptyTr.appendChild(emptyTd);
      tbody.appendChild(emptyTr);
      return;
    }
    filtered.slice(0, 250).forEach(function (m) {
      var tr = document.createElement("tr");
      var tdId = document.createElement("td");
      var code = document.createElement("code");
      code.textContent = m.id;
      tdId.appendChild(code);

      var tdName = document.createElement("td");
      tdName.textContent = m.displayName || m.id;

      var tdProv = document.createElement("td");
      tdProv.textContent = m.platform;

      var tdCtx = document.createElement("td");
      tdCtx.className = "r num";
      tdCtx.textContent = m.contextWindow ? m.contextWindow.toLocaleString("en-US") : "—";

      var tdTools = document.createElement("td");
      tdTools.textContent = m.supportsTools ? "Yes" : "—";

      var tdVis = document.createElement("td");
      tdVis.textContent = m.supportsVision ? "Yes" : "—";

      tr.appendChild(tdId);
      tr.appendChild(tdName);
      tr.appendChild(tdProv);
      tr.appendChild(tdCtx);
      tr.appendChild(tdTools);
      tr.appendChild(tdVis);
      tbody.appendChild(tr);
    });
  }

  if (!XL.gatewayUrl) {
    summaryEl.textContent = "Gateway URL is not configured.";
    return;
  }

  fetch(XL.gatewayUrl + "/customer-api/catalog")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      allModels = Array.isArray(data.models) ? data.models : [];
      var providers = {};
      allModels.forEach(function (m) { providers[m.platform] = 1; });
      Object.keys(providers).sort().forEach(function (p) {
        var opt = document.createElement("option");
        opt.value = p;
        opt.textContent = p;
        provEl.appendChild(opt);
      });
      paint();
    })
    .catch(function () {
      summaryEl.textContent = "Could not load catalog from Gateway right now.";
    });

  [searchEl, provEl, capEl].forEach(function (el) {
    el.addEventListener("input", paint);
    el.addEventListener("change", paint);
  });
})();
