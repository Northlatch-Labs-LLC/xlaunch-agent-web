/* Additional catalog count & latency readout for /status. */
(function () {
  "use strict";
  var XL = window.XL || {};
  var box = document.getElementById("status-catalog");
  var btn = document.getElementById("status-refresh");
  if (!box) return;

  function probeCatalog() {
    if (!XL.gatewayUrl) return;
    var t0 = Date.now();
    fetch(XL.gatewayUrl + "/customer-api/catalog", { cache: "no-store" }).then(function (r) {
      var ms = Date.now() - t0;
      return r.json().catch(function () { return {}; }).then(function (d) {
        box.textContent = "";
        var p = document.createElement("p");
        p.className = r.ok ? "small muted" : "notice warn";
        p.textContent = r.ok
          ? ("Public catalog probe (/customer-api/catalog): HTTP " + r.status + " in " + ms + " ms · " + (d.totalModels || 0) + " live models across " + (d.totalProviders || 0) + " providers.")
          : ("Catalog probe returned HTTP " + r.status + ".");
        box.appendChild(p);
      });
    }, function () {
      box.textContent = "Catalog probe could not reach Gateway.";
    });
  }

  if (btn) btn.addEventListener("click", probeCatalog);
  probeCatalog();
})();
