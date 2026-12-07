/* The Xlaunch Gateway backend: owns accounts, balances, keys, budgets,
   wallets, NOWPayments invoices, receipts, and inference endpoints.

   Every call resolves to a Reading: { ok: true, value } or { ok: false,
   failure: { kind, message } }. A balance that could not be read is never
   shown as zero, and a key list that failed is never shown as "no keys".
   kind: "unconfigured" | "signed-out" | "refused" | "unreachable". */
(function () {
  "use strict";
  var XL = window.XL;
  var TIMEOUT = 15000;

  function messageOf(body, fallback) {
    if (body && typeof body === "object") {
      if (typeof body.error === "string") return body.error;
      if (body.error && typeof body.error.message === "string") return body.error.message;
    }
    return fallback;
  }

  function request(base, path, opt) {
    opt = opt || {};
    if (!base) return Promise.resolve({ ok: false, failure: { kind: "unconfigured", message: "This site has not been connected to its backend yet." } });
    var method = (opt.method || "GET").toUpperCase();
    var headers = {};
    if (opt.token) headers.authorization = "Bearer " + opt.token;
    if (opt.body !== undefined) headers["content-type"] = "application/json";
    var encodedBody = opt.body === undefined ? undefined : JSON.stringify(opt.body);

    function attempt() {
      var ctl = "AbortController" in window ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : 0;
      return fetch(base + path, {
        method: method, headers: headers,
        body: encodedBody,
        signal: ctl ? ctl.signal : undefined
      }).then(function (r) {
        clearTimeout(timer);
        return r.json().catch(function () { return undefined; }).then(function (body) {
          if (r.status === 401) return { ok: false, failure: { kind: "signed-out", message: messageOf(body, "Sign in to continue.") } };
          if (!r.ok) return { ok: false, failure: { kind: r.status >= 500 ? "unreachable" : "refused", message: messageOf(body, "The server answered " + r.status + ".") } };
          if (body === undefined) return { ok: false, failure: { kind: "unreachable", message: "The server sent an answer that could not be read." } };
          return { ok: true, value: body };
        });
      }, function () {
        clearTimeout(timer);
        return { ok: false, failure: { kind: "unreachable", message: "The server could not be reached. Check your connection and try again." } };
      });
    }

    return attempt().then(function (res) {
      if (!res.ok && method === "GET" && res.failure && res.failure.kind === "unreachable") {
        return new Promise(function (resolve) { setTimeout(resolve, 600); }).then(attempt);
      }
      return res;
    });
  }

  var G = XL.gatewayUrl;
  var api = {
    signUp: function (email, password) { return request(G, "/customer-api/signup", { method: "POST", body: { email: email, password: password } }); },
    signIn: function (email, password) { return request(G, "/customer-api/login", { method: "POST", body: { email: email, password: password } }); },
    signOut: function (t) { return request(G, "/customer-api/logout", { method: "POST", token: t }); },
    resendVerification: function (t) { return request(G, "/customer-api/email-verification/resend", { method: "POST", token: t }); },
    requestPasswordReset: function (email) { return request(G, "/customer-api/password-reset", { method: "POST", body: { email: email } }); },
    account: function (t) { return request(G, "/customer-api/me", { token: t }); },
    updateBudget: function (t, patch) { return request(G, "/customer-api/budget", { method: "PATCH", token: t, body: patch }); },
    ledger: function (t) { return request(G, "/customer-api/ledger", { token: t }); },
    ledgerCsv: function (t) {
      if (!G) return Promise.resolve({ ok: false, failure: { kind: "unconfigured", message: "Gateway URL is not configured." } });
      return fetch(G + "/customer-api/ledger.csv", { headers: { authorization: "Bearer " + t } }).then(function (r) {
        if (!r.ok) return { ok: false, failure: { kind: r.status === 401 ? "signed-out" : "refused", message: "Could not download CSV (" + r.status + ")." } };
        return r.text().then(function (text) { return { ok: true, value: text }; });
      }, function () {
        return { ok: false, failure: { kind: "unreachable", message: "Could not reach Gateway for CSV export." } };
      });
    },
    keys: function (t) { return request(G, "/customer-api/keys", { token: t }); },
    mintKey: function (t, bodyOrName) {
      var body = typeof bodyOrName === "string" ? { name: bodyOrName } : bodyOrName;
      return request(G, "/customer-api/keys", { method: "POST", token: t, body: body });
    },
    updateKey: function (t, id, patch) {
      return request(G, "/customer-api/keys/" + encodeURIComponent(id), { method: "PATCH", token: t, body: patch });
    },
    revokeKey: function (t, id) { return request(G, "/customer-api/keys/" + encodeURIComponent(id), { method: "DELETE", token: t }); },
    wallets: function (t) { return request(G, "/customer-api/wallets", { token: t }); },
    walletChallenge: function (t, chain, address) { return request(G, "/customer-api/wallets/challenge", { method: "POST", token: t, body: { chain: chain, address: address } }); },
    addWallet: function (t, chain, address, challenge, signature) { return request(G, "/customer-api/wallets", { method: "POST", token: t, body: { chain: chain, address: address, challenge: challenge, signature: signature } }); },
    removeWallet: function (t, id) { return request(G, "/customer-api/wallets/" + encodeURIComponent(id), { method: "DELETE", token: t }); },
    payments: function (t) { return request(G, "/customer-api/payments", { token: t }); },
    invoices: function (t) { return request(G, "/customer-api/invoices", { token: t }); },
    invoiceReceipt: function (t, orderId) {
      return request(G, "/customer-api/invoices/" + encodeURIComponent(orderId) + "/receipt", { token: t });
    },
    gatewayCheckout: function (t, purchase) { return request(G, "/customer-api/checkout", { method: "POST", token: t, body: purchase }); },
    simulateCheckout: function (t, orderId) { return request(G, "/customer-api/checkout/" + encodeURIComponent(orderId) + "/simulate", { method: "POST", token: t }); },
    /* mint a one-click harness access token; the value carries the harness
       URL to open, with the access token already in it */
    harnessAccess: function (t) { return request(G, "/customer-api/harness-access", { method: "POST", token: t }); },
    /* send a live test completion from the onboarding wizard */
    testCompletion: function (apiKey, model) {
      if (!G) return Promise.resolve({ ok: false, failure: { kind: "unconfigured", message: "Gateway URL is not configured." } });
      var started = Date.now();
      return fetch(G + "/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer " + apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          model: model || "auto",
          max_tokens: 16,
          messages: [{ role: "user", content: "Reply with the single word: READY" }]
        })
      }).then(function (r) {
        var latencyMs = Date.now() - started;
        var routedVia = r.headers.get("x-routed-via") || "";
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok) {
            return { ok: false, status: r.status, latencyMs: latencyMs, failure: { kind: "refused", message: messageOf(body, "Gateway answered " + r.status) } };
          }
          return { ok: true, status: r.status, latencyMs: latencyMs, routedVia: routedVia, value: body };
        });
      }, function () {
        return { ok: false, latencyMs: Date.now() - started, failure: { kind: "unreachable", message: "Gateway could not be reached." } };
      });
    }
  };

  /* micro-dollars to dollars, integer arithmetic throughout. Sub-cent amounts
     keep their real digits so a charge never prints as free. */
  function usd(micros) {
    var neg = micros < 0, a = Math.abs(micros);
    if (micros !== 0 && a < 10000) {
      var d = String(a); while (d.length < 6) d = "0" + d;
      return (neg ? "-" : "") + "$0." + d.replace(/0+$/, "");
    }
    var cents = Math.round(a / 10000), dollars = Math.floor(cents / 100), rest = String(cents % 100);
    if (rest.length < 2) rest = "0" + rest;
    return (neg ? "-" : "") + "$" + dollars.toLocaleString("en-US") + "." + rest;
  }

  /* a treasury address worth showing, or undefined. An absent route, the zero
     address and the conventional dead address are never offered: money sent
     there is gone. */
  function treasury(v) {
    if (typeof v !== "string") return undefined;
    var t = v.trim();
    if (!t || t === "null" || t === "undefined") return undefined;
    var d = t.replace(/^0x/i, "").toLowerCase();
    if (/^0+$/.test(d) || /^0+dead$/.test(d)) return undefined;
    return t;
  }

  window.XLapi = { api: api, usd: usd, treasury: treasury };
})();
