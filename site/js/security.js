/* Live Gateway operational status probe for /security. */
(function () {
  "use strict";
  var XL = window.XL;
  var box = document.getElementById("live-status");
  var btn = document.getElementById("status-refresh");
  if (!box) return;

  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "class") e.className = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  function fill(node, kids) {
    node.innerHTML = "";
    (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k) node.appendChild(k); });
  }

  function probe(url) {
    var t0 = Date.now();
    return fetch(url, { cache: "no-store" }).then(function (r) {
      var ms = Date.now() - t0;
      return r.json().catch(function () { return {}; }).then(function (body) {
        return { ok: r.ok, status: r.status, ms: ms, body: body };
      });
    }, function () {
      return { ok: false, status: 0, ms: Date.now() - t0, body: {} };
    });
  }

  function check() {
    if (!XL || !XL.gatewayUrl) {
      fill(box, h("p", { class: "notice warn", text: "Gateway URL is not configured on this build." }));
      return;
    }
    fill(box, h("p", { class: "loading", text: "Probing " + XL.gatewayUrl + "/livez and /readyz" }));
    Promise.all([
      probe(XL.gatewayUrl + "/livez"),
      probe(XL.gatewayUrl + "/readyz")
    ]).then(function (res) {
      var live = res[0], ready = res[1];
      var allOk = live.ok && ready.ok;
      var bannerClass = allOk ? "notice good" : (live.ok ? "notice warn" : "notice bad");
      var headline = allOk
        ? "Operational — Gateway is live and routing traffic"
        : (live.ok
          ? "Degraded — Process is alive, upstreams reported: " + ((ready.body && ready.body.reason) || "unavailable")
          : "Unreachable — Could not reach Gateway health endpoints");
      var upstreams = ready.body && typeof ready.body.ready_upstreams === "number"
        ? String(ready.body.ready_upstreams)
        : "0";
      var version = (live.body && live.body.version) || "—";
      var uptime = live.body && typeof live.body.uptime_s === "number"
        ? (Math.floor(live.body.uptime_s / 3600) + "h " + Math.floor((live.body.uptime_s % 3600) / 60) + "m")
        : "—";

      fill(box, [
        h("p", { class: bannerClass, text: headline }),
        h("div", { class: "grid g2", style: "margin-top:14px" }, [
          h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd" }, [
            h("p", { class: "small faint", text: "/livez (HTTP " + live.status + " · " + live.ms + " ms)" }),
            h("p", { class: "mono-s", style: "margin-top:6px", text: "Version " + version + " · Uptime " + uptime })
          ])]),
          h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd" }, [
            h("p", { class: "small faint", text: "/readyz (HTTP " + ready.status + " · " + ready.ms + " ms)" }),
            h("p", { class: "mono-s", style: "margin-top:6px", text: "Ready upstream providers: " + upstreams })
          ])])
        ]),
        h("p", { class: "small faint", style: "margin-top:12px", text: "Checked at " + new Date().toLocaleString() })
      ]);
    });
  }

  if (btn) btn.addEventListener("click", check);
  check();
})();
