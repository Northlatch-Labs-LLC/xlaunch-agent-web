/* Your account: interactive agent onboarding, live test, balance, NOWPayments
   crypto checkout & receipts, on-chain wallets, credit packs, scoped keys,
   workspace shared budget & alerts, harness setup, and CSV-exportable ledger.

   All payment rails are NOWPayments + verified SUI/USDC wallets.
   Nothing here invents a state: every panel shows loading, the real value, or
   the reason there is no value with a retry action. */
(function () {
  "use strict";
  var XL = window.XL, A = window.XLapi, api = A.api, usd = A.usd;
  var session = XL.session.get();
  var params = new URLSearchParams(location.search);
  var PLANS = ["pro", "team"];
  var plan = params.get("plan");
  var intent = params.get("intent");

  if (!session) {
    var carry = "";
    if (PLANS.indexOf(plan) > -1) carry = "?plan=" + encodeURIComponent(plan);
    else if (intent) carry = "?intent=" + encodeURIComponent(intent);
    location.replace(PLANS.indexOf(plan) > -1 || intent === "gateway" || intent === "harness"
      ? "/signup" + carry
      : "/signin?next=/account");
    return;
  }
  var T = session.token;

  /* ---------------------------------------------------------- helpers */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "class") e.className = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function $(id) { return document.getElementById(id); }
  function fill(node, kids) {
    if (!node) return;
    node.innerHTML = "";
    (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k) node.appendChild(k); });
  }
  function loading(text) { return h("p", { class: "loading", text: text }); }
  function failed(f, retry) {
    return h("div", { class: "notice bad", role: "alert" }, [h("span", {}, [f.message + " ", h("button", { class: "btn btn-quiet btn-sm", type: "button", onclick: retry, text: "Try again" })])]);
  }
  var expired = false;
  function guard(r) {
    if (!r.ok && r.failure.kind === "signed-out" && !expired) {
      expired = true; XL.session.set(undefined);
      location.replace("/signin?next=/account");
    }
    return r;
  }
  function notify(tone, text) {
    var n = $("notice");
    fill(n, text ? h("p", { class: "notice " + (tone === "good" ? "good" : tone === "bad" ? "bad" : "warn"), role: "status", text: text }) : null);
  }
  function copyBtn(value, label) {
    var b = h("button", { class: "copy", type: "button", "aria-label": "Copy " + label, "data-copy": value }, [h("span", { "data-copy-label": true, text: "copy" })]);
    if (window.XLcopy) setTimeout(function () { window.XLcopy(b.parentElement); }, 0);
    return b;
  }
  function cline(value, label) {
    return h("div", { class: "cline" }, [h("span", { class: "p", text: "$" }), h("code", { text: value }), copyBtn(value, label)]);
  }
  function preBlock(value, label) {
    return h("div", { class: "panel", style: "background:var(--bg-sunken);margin-top:10px" }, [
      h("div", { class: "bd", style: "position:relative;padding:12px 14px" }, [
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px" }, [
          h("span", { class: "small faint", text: label }),
          copyBtn(value, label)
        ]),
        h("pre", { style: "margin:0;overflow:auto;font:400 0.8125rem/1.55 var(--mono);white-space:pre-wrap", text: value })
      ])
    ]);
  }
  function when(s) { var d = new Date(String(s).replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? "" : "Z")); return isNaN(d) ? String(s) : d.toLocaleString(); }
  function parseModelsInput(raw) {
    var items = String(raw || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    return items.length ? items : null;
  }
  function parseCapInput(raw) {
    var trimmed = String(raw || "").trim();
    if (!trimmed) return null;
    var n = Number(trimmed.replace(/,/g, ""));
    if (!Number.isInteger(n) || n <= 0) return undefined;
    return n;
  }
  function safeNowPaymentsUrl(raw) {
    if (typeof raw !== "string" || !raw || raw.indexOf("sandbox_order=") !== -1) return "";
    try {
      var u = new URL(raw);
      if (u.protocol !== "https:") return "";
      if (u.hostname !== "nowpayments.io" && u.hostname.slice(-15) !== ".nowpayments.io") return "";
      return u.toString();
    } catch (e) {
      return "";
    }
  }
  function safeHarnessUrl(raw) {
    if (typeof raw !== "string" || !raw) return "";
    try {
      var u = new URL(raw);
      var isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
      if (u.protocol !== "https:" && !(isLocal && u.protocol === "http:")) return "";
      if (XL.harnessUrl && u.origin !== new URL(XL.harnessUrl).origin) return "";
      return u.toString();
    } catch (e) {
      return "";
    }
  }
  var busy = null;
  var BEFORE = "xlaunch.balanceBeforeCheckout";

  $("who").textContent = session.email;
  $("signout").addEventListener("click", function () {
    XL.session.set(undefined);
    api.signOut(T).then(function () { location.replace("/"); }, function () { location.replace("/"); });
  });

  /* ------------------------------------------------------------ balance */
  var account = null;
  var npAmountInput = null;
  var minted = null, keyCount;

  function paintVerifyBanner(a) {
    var box = $("verify-banner");
    if (!box) return;
    if (!a || a.emailVerified !== false) { fill(box, null); return; }
    var statusSpan = h("span", { class: "small", style: "margin-left:8px" });
    var resendBtn = h("button", { class: "btn btn-outline btn-sm", type: "button", text: "Resend verification email" });
    resendBtn.addEventListener("click", function () {
      if (resendBtn.disabled) return;
      resendBtn.disabled = true; resendBtn.textContent = "Sending\u2026";
      api.resendVerification(T).then(guard).then(function (res) {
        resendBtn.disabled = false; resendBtn.textContent = "Resend verification email";
        if (!res.ok) { statusSpan.textContent = res.failure.message; return; }
        if (res.value && res.value.verified) { loadAccount(); return; }
        statusSpan.textContent = res.value && res.value.sent
          ? "Verification link mailed — check your inbox."
          : "Could not send right now (" + ((res.value && res.value.reason) || "mail unavailable") + ").";
      });
    });
    fill(box, h("div", { class: "notice warn", style: "justify-content:space-between;align-items:center;flex-wrap:wrap" }, [
      h("span", {}, [
        "Verify your email (", h("b", { text: a.email }), ") to unlock your starter credit, API keys, wallets, and instant checkout."
      ]),
      h("span", { style: "display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px" }, [resendBtn, statusSpan])
    ]));
  }

  function loadAccount() {
    fill($("balance"), loading("Reading your balance"));
    return api.account(T).then(guard).then(function (r) {
      if (!r.ok) {
        fill($("balance"), failed(r.failure, loadAccount));
        fill($("cards"), failed(r.failure, loadAccount));
        fill($("crypto"), failed(r.failure, loadAccount));
        fill($("plans"), failed(r.failure, loadAccount));
        fill($("budget"), failed(r.failure, loadAccount));
        return null;
      }
      account = r.value;
      paintVerifyBanner(account);
      var a = account, kids = [h("p", { class: "balance num" + (a.balanceMicros < 0 ? " neg" : ""), text: usd(a.balanceMicros) })];
      var rateText = a.pricingMode === "markup"
        ? "Pricing mode: per-model cost-plus markup."
        : "Gateway flat rate is $" + a.usdPerMillionTokens + " per million tokens.";
      if (a.pricingMode !== "markup" && a.balanceMicros > 0 && a.usdPerMillionTokens > 0) {
        rateText += " That is about " + Math.floor(a.balanceMicros / a.usdPerMillionTokens).toLocaleString("en-US") + " tokens.";
      }
      kids.push(h("p", { class: "small muted", style: "margin-top:12px", text: rateText }));
      kids.push(h("p", { class: "small", style: "margin-top:10px" }, [
        h("a", { class: "accent", href: "https://gateway.xlaunch.work/portal", target: "_blank", rel: "noopener noreferrer", text: "Open Gateway Portal \u2192" })
      ]));
      if (!a.billingEnabled) kids.push(h("p", { class: "notice warn", style: "margin-top:12px", text: "Metering is switched off on this Gateway right now, so requests are not drawing down your balance." }));
      fill($("balance"), kids);
      cards();
      crypto();
      plans();
      paintBudget();
      paintQuickstart();
      return a;
    });
  }

  /* -------------------------------------- interactive quickstart + live test */
  var qsTool = "claude-code";
  var qsResult = null;
  function quickstartSnippet(tool, keyValue) {
    var origin = XL.gatewayUrl || "https://gateway.xlaunch.work";
    var v1 = origin + "/v1";
    var k = keyValue || "<YOUR_XLAUNCH_API_KEY>";
    if (tool === "claude-code") {
      return {
        label: "Claude Code (Anthropic Messages API)",
        code: "export ANTHROPIC_BASE_URL=\"" + origin + "\"\nexport ANTHROPIC_API_KEY=\"" + k + "\"\nclaude",
        defaultName: "claude-code",
        defaultCap: 5000000
      };
    }
    if (tool === "cursor") {
      return {
        label: "Cursor (OpenAI-compatible Base URL)",
        code: "OpenAI Base URL: " + v1 + "\nAPI Key: " + k + "\nModel: auto (or any catalog model id)",
        defaultName: "cursor-ide",
        defaultCap: 5000000
      };
    }
    if (tool === "codex") {
      return {
        label: "Codex CLI (Responses API)",
        code: "OPENAI_BASE_URL=\"" + v1 + "\" \\\nOPENAI_API_KEY=\"" + k + "\" \\\ncodex",
        defaultName: "codex-cli",
        defaultCap: 5000000
      };
    }
    if (tool === "openai") {
      return {
        label: "OpenAI Python SDK",
        code: "from openai import OpenAI\n\nclient = OpenAI(\n    base_url=\"" + v1 + "\",\n    api_key=\"" + k + "\",\n)\nresp = client.chat.completions.create(\n    model=\"auto\",\n    messages=[{\"role\": \"user\", \"content\": \"Hello\"}],\n)",
        defaultName: "openai-sdk",
        defaultCap: 2000000
      };
    }
    return {
      label: "Anthropic Python SDK",
      code: "import anthropic\n\nclient = anthropic.Anthropic(\n    base_url=\"" + origin + "\",\n    api_key=\"" + k + "\",\n)\nmsg = client.messages.create(\n    model=\"claude-sonnet-4-5\",\n    max_tokens=256,\n    messages=[{\"role\": \"user\", \"content\": \"Hello\"}],\n)",
      defaultName: "anthropic-sdk",
      defaultCap: 2000000
    };
  }

  function paintQuickstart() {
    var box = $("quickstart");
    if (!box) return;
    var tools = [
      ["claude-code", "Claude Code"],
      ["cursor", "Cursor"],
      ["codex", "Codex CLI"],
      ["openai", "OpenAI SDK"],
      ["anthropic", "Anthropic SDK"]
    ];
    var spec = quickstartSnippet(qsTool, minted ? minted.key : "");
    var tabs = h("div", { class: "pill-group", role: "tablist", "aria-label": "Choose tool to connect" }, tools.map(function (item) {
      return h("button", {
        type: "button",
        role: "tab",
        "aria-selected": qsTool === item[0] ? "true" : "false",
        class: "btn btn-sm " + (qsTool === item[0] ? "btn-primary" : "btn-quiet"),
        text: item[1],
        onclick: function () { qsTool = item[0]; paintQuickstart(); }
      });
    }));

    var testKeyInput = h("input", {
      class: "input",
      type: "password",
      autocomplete: "off",
      placeholder: minted ? "Using newly created key (" + minted.name + ")" : "Paste sk-cp-… key to run a live test request",
      value: minted ? minted.key : "",
      "aria-label": "API key for live test"
    });
    var mintScopedBtn = h("button", {
      class: "btn btn-outline btn-sm",
      type: "button",
      disabled: account && account.emailVerified === false,
      text: "Create 5M-capped key for " + tools.filter(function (x) { return x[0] === qsTool; })[0][1]
    });
    mintScopedBtn.addEventListener("click", function () {
      if (mintScopedBtn.disabled) return;
      mintScopedBtn.disabled = true;
      mintScopedBtn.textContent = "Creating\u2026";
      api.mintKey(T, {
        name: spec.defaultName,
        tokenCap: spec.defaultCap,
        capPeriod: "month"
      }).then(guard).then(function (r) {
        mintScopedBtn.disabled = false;
        if (!r.ok) {
          notify("bad", r.failure.message);
          paintQuickstart();
          return;
        }
        minted = r.value;
        if (window.XLtrack) window.XLtrack("api_key_created", { integrationType: qsTool });
        showKeyReveal(minted);
        loadKeys();
        paintQuickstart();
        notify("good", "Created \"" + minted.name + "\" with a 5,000,000-token monthly budget.");
      });
    });

    var runTestBtn = h("button", {
      class: "btn btn-primary btn-sm",
      type: "button",
      text: "Send live test request"
    });
    var resultBox = h("div", { style: "margin-top:12px" });
    if (qsResult) {
      if (qsResult.ok) {
        resultBox.appendChild(h("p", {
          class: "notice good",
          text: "HTTP " + qsResult.status + " \u00b7 " + qsResult.model + " \u00b7 " + qsResult.latencyMs + " ms \u00b7 " + qsResult.tokens + " tokens" + (qsResult.routedVia ? " \u00b7 route " + qsResult.routedVia : "")
        }));
      } else {
        resultBox.appendChild(h("p", { class: "notice bad", text: qsResult.message }));
      }
    }
    runTestBtn.addEventListener("click", function () {
      var candidate = testKeyInput.value.trim();
      if (!candidate) {
        notify("warn", "Create a scoped key first or paste an existing sk-cp- key to test.");
        testKeyInput.focus();
        return;
      }
      runTestBtn.disabled = true;
      runTestBtn.textContent = "Testing\u2026";
      api.testCompletion(candidate, "auto").then(function (res) {
        runTestBtn.disabled = false;
        runTestBtn.textContent = "Send live test request";
        if (res.ok) {
          if (window.XLtrack) window.XLtrack("first_api_request_succeeded", { integrationType: qsTool });
          var usage = (res.value && res.value.usage) || {};
          var totalTok = (usage.total_tokens || ((usage.prompt_tokens || 0) + (usage.completion_tokens || 0)));
          qsResult = {
            ok: true,
            status: res.status,
            model: (res.value && res.value.model) || "auto",
            latencyMs: res.latencyMs,
            tokens: totalTok,
            routedVia: res.routedVia
          };
          loadAccount();
          loadKeys();
          loadLedger();
        } else {
          if (window.XLtrack) window.XLtrack("first_api_request_failed", { integrationType: qsTool, errorCategory: String((res.failure && res.failure.kind) || "request_error") });
          qsResult = { ok: false, message: res.failure.message };
        }
        paintQuickstart();
      });
    });

    fill(box, [
      tabs,
      preBlock(spec.code, spec.label),
      h("div", { class: "row-form", style: "margin-top:12px;flex-wrap:wrap" }, [
        mintScopedBtn,
        testKeyInput,
        runTestBtn
      ]),
      resultBox
    ]);
  }

  /* ------------------------------------------- instant checkout (NOWPayments) */
  function openReceipt(orderId) {
    api.invoiceReceipt(T, orderId).then(guard).then(function (r) {
      if (!r.ok) { notify("bad", r.failure.message); return; }
      var rec = r.value;
      var lines = [
        "XLAUNCH GATEWAY — PAYMENT RECEIPT",
        "Issuer: " + rec.issuer + (rec.sandbox ? " (SANDBOX TEST)" : ""),
        "Receipt / Order ID: " + rec.receiptNumber,
        "Account Email: " + rec.customerEmail,
        "Amount: $" + rec.amountUsd + " USD",
        "Status: " + rec.status,
        "Processor: " + rec.paymentProcessor + (rec.payCurrency ? " (" + String(rec.payCurrency).toUpperCase() + ")" : ""),
        "Invoice ID: " + (rec.invoiceId || "—"),
        "Payment ID: " + (rec.paymentId || "—"),
        "Created: " + rec.createdAt,
        "Updated: " + rec.updatedAt
      ].join("\n");
      var blob = new Blob([lines + "\n"], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var safeOrder = String(rec.receiptNumber || "order").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 80);
      a.download = "xlaunch-receipt-" + safeOrder + ".txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    });
  }

  function nowpaymentsCheckout(amountUsd, payCurrency, simulate, btn) {
    if (busy) return;
    busy = "np"; notify();
    var old = btn ? btn.textContent : "";
    if (btn) btn.textContent = simulate ? "Simulating\u2026" : "Creating invoice\u2026";
    var body = { amountUsd: amountUsd };
    if (payCurrency && payCurrency !== "any") body.payCurrency = payCurrency;
    api.gatewayCheckout(T, body).then(guard).then(function (r) {
      if (!r.ok) {
        busy = null; if (btn) btn.textContent = old;
        notify("bad", r.failure.message);
        return;
      }
      var inv = r.value || {};
      if (window.XLtrack) window.XLtrack("checkout_started", { integrationType: (payCurrency && payCurrency !== "any") ? String(payCurrency) : "nowpayments" });
      if (simulate) {
        api.simulateCheckout(T, inv.orderId).then(guard).then(function (sim) {
          busy = null; if (btn) btn.textContent = old;
          if (!sim.ok) { notify("bad", sim.failure.message); return; }
          loadAccount(); loadLedger();
          notify("good", "Sandbox test credit added. Balance is " + usd(sim.value.balanceMicros) + ".");
        });
        return;
      }
      var invoiceHref = safeNowPaymentsUrl(inv.invoiceUrl);
      if (invoiceHref) {
        try { if (account) sessionStorage.setItem(BEFORE, String(account.balanceMicros)); } catch (e) { /* this tab only */ }
        location.assign(invoiceHref);
        return;
      }
      busy = null; if (btn) btn.textContent = old;
      if (typeof inv.invoiceUrl === "string" && inv.invoiceUrl && inv.invoiceUrl.indexOf("sandbox_order=") === -1) {
        notify("bad", "Checkout returned an untrusted invoice URL.");
      } else {
        notify("info", inv.sandbox
          ? "Sandbox invoice " + (inv.orderId || "") + " created. Use Simulate test payment to credit immediately."
          : "Invoice " + (inv.orderId || "") + " created.");
      }
      cards();
    });
  }

  function cards() {
    var box = $("cards");
    var np = account && account.nowpayments;
    if (!np || !np.enabled) {
      fill(box, h("p", { class: "notice warn", text: "NOWPayments hosted checkout is paused on this Gateway. Use direct on-chain SUI or USDC transfers in Pay with crypto below." }));
      return;
    }
    var curSelect = h("select", { class: "input", "aria-label": "Payment cryptocurrency", style: "margin-top:12px" }, [
      h("option", { value: "any", text: "Any supported crypto (300+ coins via NOWPayments)" }),
      h("option", { value: "usdcbase", text: "USDC (Base)" }),
      h("option", { value: "usdcerc20", text: "USDC (Ethereum)" }),
      h("option", { value: "usdterc20", text: "USDT (Ethereum)" }),
      h("option", { value: "usdttrc20", text: "USDT (Tron)" }),
      h("option", { value: "btc", text: "Bitcoin (BTC)" }),
      h("option", { value: "eth", text: "Ethereum (ETH)" }),
      h("option", { value: "sol", text: "Solana (SOL)" }),
      h("option", { value: "sui", text: "Sui (SUI)" })
    ]);
    var input = h("input", { class: "input", inputmode: "decimal", value: "25", placeholder: "amount USD (" + (np.minUsd || 5) + "-" + (np.maxUsd || 10000) + ")", "aria-label": "Top-up amount in dollars" });
    npAmountInput = input;
    var amounts = h("div", { class: "amounts" }, [10, 25, 50, 100].map(function (d) {
      var b = h("button", { class: "btn btn-ghost", type: "button", text: "$" + d });
      b.addEventListener("click", function () { input.value = String(d); });
      return b;
    }));
    var go = h("button", { class: "btn btn-primary", type: "button", text: "Pay with NOWPayments" });
    function submitNp(simulate, btn) {
      var amt = Number(input.value.trim());
      var min = np.minUsd || 5, max = np.maxUsd || 10000;
      if (!isFinite(amt) || amt < min || amt > max) {
        notify("bad", "Enter an amount between $" + min + " and $" + max + ".");
        return;
      }
      nowpaymentsCheckout(amt, curSelect.value, simulate, btn);
    }
    go.addEventListener("click", function () { submitNp(false, go); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submitNp(false, go); });
    var nodes = [];
    if (np.sandbox) {
      nodes.push(h("p", { class: "notice warn", style: "margin-bottom:12px", text: "NOWPayments Sandbox test mode is active — no real crypto is spent." }));
    }
    nodes.push(amounts, curSelect, h("div", { class: "row-form" }, [h("div", { class: "money" }, [h("span", { text: "$" }), input]), go]));
    if (np.sandbox) {
      var simBtn = h("button", { class: "btn btn-outline", type: "button", style: "margin-top:10px", text: "Simulate test payment" });
      simBtn.addEventListener("click", function () { submitNp(true, simBtn); });
      nodes.push(simBtn);
    }
    nodes.push(h("p", { class: "small faint", style: "margin-top:12px", text: "Instant hosted invoice via NOWPayments.io. Credits are posted atomically on confirmation and never expire." }));

    var invBox = h("div", { style: "margin-top:16px" });
    nodes.push(invBox);
    fill(box, nodes);

    api.invoices(T).then(guard).then(function (r) {
      if (!r.ok || !Array.isArray(r.value) || !r.value.length) return;
      var items = r.value.slice(0, 5).map(function (inv) {
        var right = [h("span", { class: "badge " + (inv.status === "finished" ? "badge-ok" : "badge-warn"), text: inv.status })];
        if (inv.status === "finished") {
          right.push(h("button", {
            class: "btn btn-quiet btn-sm",
            type: "button",
            text: "Receipt",
            onclick: function () { openReceipt(inv.orderId); }
          }));
        } else {
          var invHref = safeNowPaymentsUrl(inv.invoiceUrl);
          if (invHref) {
            right.push(h("a", { class: "btn btn-quiet btn-sm", href: invHref, target: "_blank", rel: "noopener noreferrer", text: "Open" }));
          }
        }
        return h("li", {}, [
          h("div", { class: "min" }, [
            h("p", { class: "mono-s", text: inv.orderId }),
            h("p", { class: "small faint", text: usd(inv.usdMicros) + (inv.payCurrency ? " · " + String(inv.payCurrency).toUpperCase() : "") })
          ]),
          h("div", { style: "display:flex;gap:8px;align-items:center" }, right)
        ]);
      });
      fill(invBox, [h("p", { class: "small faint", style: "margin-bottom:8px", text: "Recent NOWPayments invoices" }), h("ul", { class: "list" }, items)]);
    });
  }

  /* -------------------------------------------------------------- crypto */
  var CHAIN = { sui: "Sui", ethereum: "Ethereum", base: "Base", nowpayments: "NOWPayments" };
  function utf8ToHex(message) {
    var bytes = new TextEncoder().encode(message), out = "0x";
    for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2);
    return out;
  }
  function utf8ToBase64(message) {
    var bytes = new TextEncoder().encode(message), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function signWalletChallenge(chainName, walletAddress, message) {
    if (chainName === "sui") {
      var suiFeature = window.suiWallet && window.suiWallet.features && window.suiWallet.features["sui:signPersonalMessage"];
      if (!suiFeature) return Promise.reject(new Error("Connect a Sui browser wallet extension (e.g. Sui Wallet) to sign ownership proof."));
      return suiFeature.signPersonalMessage({ message: utf8ToBase64(message), account: { address: walletAddress } }).then(function (signed) {
        return signed && signed.signature;
      });
    }
    if (!window.ethereum || typeof window.ethereum.request !== "function") {
      return Promise.reject(new Error("Connect an EVM browser wallet (e.g. MetaMask or Coinbase Wallet) to sign ownership proof."));
    }
    return window.ethereum.request({ method: "personal_sign", params: [utf8ToHex(message), walletAddress] }).then(String);
  }
  var EXPLORER = {
    sui: function (x) { return "https://suivision.xyz/txblock/" + encodeURIComponent(x); },
    ethereum: function (x) { return "https://etherscan.io/tx/" + encodeURIComponent(x); },
    base: function (x) { return "https://basescan.org/tx/" + encodeURIComponent(x); }
  };
  function short(v) { v = String(v); return v.length <= 18 ? v : v.slice(0, 10) + "\u2026" + v.slice(-6); }
  var wallets = null;
  function crypto() {
    var box = $("crypto"), tr = account.treasury || {};
    var sui = A.treasury(tr.sui), evm = A.treasury(tr.evm), routes = [];
    if (sui) routes.push({ chain: "sui", asset: "SUI", address: sui });
    if (evm && (tr.evmChain === "ethereum" || tr.evmChain === "base")) {
      routes.push({ chain: tr.evmChain, asset: "USDC", address: evm });
    } else if (evm && tr.evmChain === "both") {
      routes.push({ chain: "base", asset: "USDC", address: evm });
      routes.push({ chain: "ethereum", asset: "USDC", address: evm });
    }
    if (!routes.length) { fill(box, h("p", { class: "notice warn", text: "Direct treasury addresses are not set up on this Gateway yet. NOWPayments instant checkout above is unaffected." })); return; }

    var list = h("div"), sel = h("select", { class: "input", "aria-label": "Chain", style: "flex:0 1 180px" },
      routes.map(function (r) { return h("option", { value: r.chain, text: CHAIN[r.chain] + " \u00b7 " + r.asset }); }));
    var addr = h("input", { class: "input", placeholder: "your wallet address, 0x\u2026", "aria-label": "Wallet address", spellcheck: "false" });
    var add = h("button", { class: "btn btn-outline", type: "button", text: "Sign & register wallet" });
    function register() {
      var trimmed = addr.value.trim();
      if (!trimmed || add.disabled) return;
      add.disabled = true; add.textContent = "Sign in wallet\u2026";
      api.walletChallenge(T, sel.value, trimmed).then(guard).then(function (ch) {
        if (!ch.ok) {
          add.disabled = false; add.textContent = "Sign & register wallet";
          notify("bad", ch.failure.message);
          return;
        }
        return signWalletChallenge(sel.value, trimmed, ch.value.message).then(function (sig) {
          return api.addWallet(T, sel.value, trimmed, ch.value.nonce, sig).then(guard).then(function (r) {
            add.disabled = false; add.textContent = "Sign & register wallet";
            if (!r.ok) { notify("bad", r.failure.message); return; }
            addr.value = ""; loadWallets();
            notify("good", "Wallet verified and registered.");
          });
        }, function (err) {
          add.disabled = false; add.textContent = "Sign & register wallet";
          notify("bad", err && err.message ? err.message : "Wallet signature was rejected or unavailable.");
        });
      });
    }
    add.addEventListener("click", register);
    addr.addEventListener("keydown", function (e) { if (e.key === "Enter") register(); });

    var sends = h("div", { class: "grid g2", style: "margin-top:16px" }, routes.map(function (r) {
      return h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd" }, [
        h("div", { style: "display:flex;justify-content:space-between;gap:12px;align-items:baseline" }, [
          h("b", { text: r.chain === "sui" ? "SUI" : "USDC on " + CHAIN[r.chain] }),
          h("span", { class: "small faint", text: r.chain === "sui" ? "Sui network" : CHAIN[r.chain] + " network only" })]),
        h("div", { class: "cline", style: "width:100%;margin-top:12px" }, [h("code", { text: r.address }), copyBtn(r.address, "treasury address")]),
        h("p", { class: "small", "data-missing": r.chain, hidden: true, style: "margin-top:8px;color:var(--warn)", text: "You have no " + CHAIN[r.chain] + " wallet registered yet. Register one before sending." })
      ])]);
    }));
    var pays = h("div");
    var refresh = h("button", { class: "btn btn-quiet btn-sm", type: "button", text: "Refresh", onclick: function () { loadPayments(); } });

    fill(box, [
      h("p", { class: "step-tag", text: "step 1" }), h("h3", { style: "font:700 1rem/1.4 var(--mono);margin-top:4px", text: "Register the wallet you will pay from" }),
      h("p", { class: "small muted", style: "margin-top:6px", text: "Payments are matched to your account by the sending address. Do this first: a payment from a wallet that is not registered here cannot be credited automatically." }),
      list, h("div", { class: "row-form" }, [sel, addr, add]),
      h("p", { class: "step-tag", style: "margin-top:32px", text: "step 2" }), h("h3", { style: "font:700 1rem/1.4 var(--mono);margin-top:4px", text: "Send to the Xlaunch treasury" }),
      h("p", { class: "small muted", style: "margin-top:6px", text: "Send any amount from a registered wallet. Credit appears after the network confirms the transfer, usually within a few minutes. USDC counts one to one; SUI is converted at the Gateway's rate when it arrives." }),
      sends,
      h("p", { class: "small faint", style: "margin-top:12px", text: "Send only the asset named, on the network named. A transfer of another token or on another network is not seen and cannot be credited." }),
      h("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-top:32px" }, [h("h3", { style: "font:700 1rem/1.4 var(--mono)", text: "Payments received" }), refresh]),
      pays
    ]);

    function loadWallets() {
      fill(list, loading("Reading your wallets"));
      api.wallets(T).then(guard).then(function (r) {
        if (!r.ok) { fill(list, failed(r.failure, loadWallets)); return; }
        wallets = r.value;
        box.querySelectorAll("[data-missing]").forEach(function (m) { m.hidden = wallets.some(function (w) { return w.chain === m.getAttribute("data-missing"); }); });
        if (!wallets.length) { fill(list, null); return; }
        fill(list, h("ul", { class: "list", style: "margin-top:16px" }, wallets.map(function (w) {
          return h("li", {}, [h("div", { class: "min" }, [h("p", { class: "small faint", text: CHAIN[w.chain] || w.chain }), h("p", { class: "mono-s", title: w.address, text: w.address })]),
            h("button", { class: "btn btn-danger btn-sm", type: "button", text: "Remove", onclick: function () {
              if (!window.confirm("Remove " + short(w.address) + "? Payments sent from it after this will not be credited to your account.")) return;
              api.removeWallet(T, w.id).then(guard).then(function (x) { if (!x.ok) notify("bad", x.failure.message); loadWallets(); });
            } })]);
        })));
      });
    }
    var paysShowAll = false;
    function loadPayments() {
      fill(pays, loading("Reading your payments"));
      api.payments(T).then(guard).then(function (r) {
        if (!r.ok) { fill(pays, failed(r.failure, loadPayments)); return; }
        if (!r.value.length) { fill(pays, h("p", { class: "small muted", style: "margin-top:8px", text: "No payments yet. NOWPayments and on-chain payments both appear here once received." })); return; }
        function paintPayments() {
          var slice = paysShowAll ? r.value : r.value.slice(0, 8);
          var nodes = [h("ul", { class: "list", style: "margin-top:12px" }, slice.map(function (p) {
            var ex = EXPLORER[p.chain];
            return h("li", {}, [h("div", { class: "min" }, [
              h("p", {}, [(CHAIN[p.chain] || p.chain) + " \u00b7 " + p.asset + " ", h("span", { class: "badge " + (p.status === "credited" ? "badge-ok" : "badge-warn"), text: p.status })]),
              ex ? h("a", { class: "mono-s", href: ex(p.txHash), target: "_blank", rel: "noreferrer noopener", text: short(p.txHash) }) : h("p", { class: "mono-s", text: short(p.txHash) })]),
              h("span", { class: "num accent", text: "+" + usd(p.usdMicros) })]);
          }))];
          if (r.value.length > 8) {
            nodes.push(h("div", { style: "margin-top:10px" }, [
              h("button", { class: "btn btn-quiet btn-sm", type: "button", text: paysShowAll ? "Show fewer" : "Show all (" + r.value.length + ")", onclick: function () { paysShowAll = !paysShowAll; paintPayments(); } })
            ]));
          }
          fill(pays, nodes);
        }
        paintPayments();
      });
    }
    loadWallets(); loadPayments();
  }

  /* --------------------------------------------------------------- plans */
  function plans() {
    var np = account && account.nowpayments && account.nowpayments.enabled;
    var list = [
      { id: "pro", name: "Builder Credit Pack", price: "$25", cadence: "one-time \u00b7 never expires", creditUsd: 25, credit: "$25.00 Gateway balance \u00b7 ~12.5M tokens" },
      { id: "team", name: "Scale Credit Pack", price: "$100", cadence: "one-time \u00b7 never expires", creditUsd: 100, credit: "$100.00 Gateway balance \u00b7 ~50M tokens" }
    ];
    fill($("plans"), [
      h("div", { class: "grid g2" }, list.map(function (p) {
        var btn = h("button", {
          class: "btn " + (p.id === "pro" ? "btn-primary" : "btn-outline") + " btn-block",
          type: "button",
          text: np ? ("Pay $" + p.creditUsd + " with NOWPayments") : "Select $" + p.creditUsd + " pack (crypto)"
        });
        btn.addEventListener("click", function () {
          if (np) {
            if (npAmountInput) npAmountInput.value = String(p.creditUsd);
            var cardEl = $("card-h");
            if (cardEl) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
            nowpaymentsCheckout(p.creditUsd, "any", false, btn);
          } else {
            var crEl = $("cr-h");
            if (crEl) crEl.scrollIntoView({ behavior: "smooth", block: "center" });
            notify("info", "Send $" + p.creditUsd + " in USDC or SUI from your registered wallet below.");
          }
        });
        return h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd", style: "display:grid;gap:8px" }, [
          h("div", { style: "display:flex;justify-content:space-between;align-items:baseline" }, [
            h("b", { text: p.name }),
            h("span", {}, [h("b", { class: "num", style: "font:700 1.5rem var(--display)", text: p.price }), h("span", { class: "small faint", text: " " + p.cadence })])
          ]),
          h("p", { class: "small accent", text: p.credit }),
          btn
        ])]);
      })),
      h("p", { class: "small faint", style: "margin-top:12px", text: "Credit packs add non-expiring balance to your gateway.xlaunch.work account. Need a managed Team Pilot ($149/workspace/month) with shared RBAC and concierge onboarding? Email contact@northlatch.tech." })
    ]);
  }

  /* ------------------------------------------------- workspace budget & alerts */
  function paintBudget() {
    var box = $("budget");
    if (!box || !account) return;
    var ac = account.accountCap || { cap: null, period: "month", used: 0, remaining: null, exceeded: false };
    var capInput = h("input", {
      class: "input",
      inputmode: "numeric",
      value: ac.cap != null ? String(ac.cap) : "",
      placeholder: "shared token cap across all keys (blank = uncapped)",
      "aria-label": "Shared workspace token cap"
    });
    var periodSel = h("select", { class: "input", "aria-label": "Workspace cap period", style: "max-width:140px" }, [
      h("option", { value: "month", text: "per month" }),
      h("option", { value: "day", text: "per day" }),
      h("option", { value: "total", text: "total" })
    ]);
    periodSel.value = ac.period || "month";

    var alertUsd = account.lowBalanceAlertMicros != null ? String(account.lowBalanceAlertMicros / 1000000) : "";
    var alertInput = h("input", {
      class: "input",
      inputmode: "decimal",
      value: alertUsd,
      placeholder: "low-balance alert USD (e.g. 5)",
      "aria-label": "Low balance alert in USD",
      style: "max-width:210px"
    });
    var hookInput = h("input", {
      class: "input",
      type: "url",
      value: account.alertWebhookUrl || "",
      placeholder: "https://hooks.slack.com/services/…",
      "aria-label": "Alert webhook URL"
    });
    var saveBtn = h("button", {
      class: "btn btn-primary",
      type: "button",
      disabled: account.emailVerified === false,
      text: "Save budget & alerts"
    });

    saveBtn.addEventListener("click", function () {
      var capVal = parseCapInput(capInput.value);
      if (capVal === undefined) {
        notify("bad", "Shared token cap must be a positive whole number or blank.");
        return;
      }
      var rawAlert = alertInput.value.trim();
      var alertMicros = null;
      if (rawAlert !== "") {
        var n = Number(rawAlert);
        if (!isFinite(n) || n < 0) {
          notify("bad", "Low-balance alert threshold must be a dollar amount (e.g. 5) or blank.");
          return;
        }
        alertMicros = Math.round(n * 1000000);
      }
      saveBtn.disabled = true;
      saveBtn.textContent = "Saving\u2026";
      api.updateBudget(T, {
        accountTokenCap: capVal,
        accountCapPeriod: periodSel.value,
        lowBalanceAlertMicros: alertMicros,
        alertWebhookUrl: hookInput.value.trim() || null
      }).then(guard).then(function (r) {
        saveBtn.disabled = account.emailVerified === false;
        saveBtn.textContent = "Save budget & alerts";
        if (!r.ok) { notify("bad", r.failure.message); return; }
        if (window.XLtrack) window.XLtrack("budget_configured", { integrationType: periodSel.value });
        notify("good", "Workspace shared budget and webhook alerts updated.");
        loadAccount();
      });
    });

    var usageLine = ac.cap != null
      ? ("Current period usage across all keys: " + (ac.used || 0).toLocaleString("en-US") + " / " + ac.cap.toLocaleString("en-US") + " tokens (" + ac.period + ")" + (ac.exceeded ? " — CAP REACHED" : ""))
      : "No workspace-wide cap set yet. Set one to stop runaway spend across all keys combined.";

    fill(box, [
      h("p", { class: "small muted", text: usageLine }),
      h("div", { class: "row-form", style: "margin-top:12px;flex-wrap:wrap" }, [capInput, periodSel]),
      h("div", { class: "row-form", style: "margin-top:10px;flex-wrap:wrap" }, [alertInput, hookInput, saveBtn]),
      h("p", { class: "small faint", style: "margin-top:10px", text: "When your balance drops below the threshold, Gateway sends a JSON POST (`event: xlaunch.balance.low`) to your HTTPS webhook URL." })
    ]);
  }

  /* ------------------------------------------------------------- harness */
  function harness() {
    var steps = [];
    var hosted = XL.harnessUrl ? h("div", { style: "margin-bottom:24px" }, [
      h("p", { class: "small muted", style: "margin-bottom:10px", text: "Your account includes access to the hosted harness. It opens signed in as you." }),
      h("button", { class: "btn btn-primary", type: "button", text: "Open hosted harness", onclick: function (ev) {
        var btn = ev.currentTarget;
        if (btn.disabled) return;
        btn.disabled = true; btn.textContent = "Opening\u2026";
        api.harnessAccess(T).then(guard).then(function (r) {
          btn.disabled = false; btn.textContent = "Open hosted harness";
          if (!r.ok) { notify("bad", r.failure.message); return; }
          var safeUrl = safeHarnessUrl(r.value && r.value.url);
          if (!safeUrl) { notify("bad", "The hosted harness returned an invalid address."); return; }
          window.open(safeUrl, "_blank", "noopener,noreferrer");
        });
      } })
    ]) : null;
    steps.push(h("li", {}, [h("span", { class: "n", text: "1" }), h("div", {}, [h("h3", { text: "Get the harness" }),
      XL.installCommand ? h("div", {}, [h("p", { text: "Install it once on the machine you work on. It needs Node.js 24 or newer." }), cline(XL.installCommand, "install command")])
                        : h("p", { text: "The harness download opens soon. Your account, credit and keys are ready to use the moment it does." })])]));
    steps.push(h("li", {}, [h("span", { class: "n", text: "2" }), h("div", {}, [h("h3", { text: "Start it" }), h("p", { text: "It opens in your browser and runs on your own machine." }), cline("xlaunch web", "start command")])]));
    var three = [h("h3", { text: "Connect it to this account" })];
    if (!XL.gatewayApiBase) three.push(h("p", { text: "This site is not connected to a gateway yet, so there is no address to connect to." }));
    else {
      three.push(h("p", { text: "In the harness open Settings, then Models, and enter these two values. Any OpenAI-compatible client takes the same two." }));
      three.push(h("p", { class: "lbl-s", text: "Gateway address" }), cline(XL.gatewayApiBase, "gateway address"));
      three.push(h("p", { class: "lbl-s", text: "Key, saved as XLAUNCH_API_KEY" }));
      if (minted) three.push(cline(minted.key, "key"));
      else three.push(h("div", {}, [h("p", { text: !keyCount ? "You have no key yet. A key is shown in full only once, when you create it." : "A key is shown in full only once, when it is created. Create a new one for this machine." }),
        h("button", { class: "btn btn-primary btn-sm", type: "button", style: "margin-top:12px", text: "Create a key", onclick: function () { var i = $("new-key"); i.scrollIntoView({ behavior: "smooth", block: "center" }); i.focus({ preventScroll: true }); } })]));
    }
    steps.push(h("li", {}, [h("span", { class: "n", text: "3" }), h("div", {}, three)]));
    var list = h("ol", { class: "steps-list" }, steps);
    fill($("harness"), hosted ? h("div", {}, [hosted, list]) : list);
  }

  /* ---------------------------------------------------------------- keys */
  function showKeyReveal(created) {
    var rev = $("key-reveal");
    fill(rev, h("div", { class: "keyreveal" }, [
      h("p", { class: "small", text: "This is the only time \u201c" + created.name + "\u201d is shown in full. Copy it now and keep it somewhere safe." }),
      h("div", { class: "cline", style: "width:100%" }, [h("code", { text: created.key }), copyBtn(created.key, "key")]),
      h("p", { class: "small muted", text: "In the harness, set it as XLAUNCH_API_KEY (or ANTHROPIC_API_KEY for Claude Code)." }),
      h("button", { class: "btn btn-ghost btn-sm", type: "button", text: "I have saved it", onclick: function () { minted = null; fill(rev, null); harness(); paintQuickstart(); } })
    ]));
  }

  function loadKeys() {
    var box = $("keys-list");
    fill(box, loading("Reading your keys"));
    api.keys(T).then(guard).then(function (r) {
      if (!r.ok) { fill(box, failed(r.failure, loadKeys)); return; }
      keyCount = r.value.length; harness();
      if (!r.value.length) { fill(box, h("p", { class: "small muted", text: "No keys yet. Create one to connect Claude Code, Cursor, Codex CLI, or any OpenAI/Anthropic client." })); return; }
      fill(box, h("ul", { class: "list" }, r.value.map(function (k) {
        var used = k.usage && typeof k.usage.used === "number" ? k.usage.used : 0;
        var capLabel = k.tokenCap != null
          ? (used.toLocaleString("en-US") + " / " + k.tokenCap.toLocaleString("en-US") + " tok (" + (k.capPeriod || "month") + ")")
          : (used.toLocaleString("en-US") + " tok · uncapped");
        var modelLabel = k.allowedModels && k.allowedModels.length ? ("models: " + k.allowedModels.join(", ")) : "models: all";
        var editWrap = h("div", { hidden: true, style: "width:100%;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)" });
        var capIn = h("input", { class: "input", inputmode: "numeric", value: k.tokenCap != null ? String(k.tokenCap) : "", placeholder: "token cap (blank = uncapped)", style: "max-width:180px" });
        var perIn = h("select", { class: "input", style: "max-width:120px" }, [
          h("option", { value: "month", text: "month" }),
          h("option", { value: "day", text: "day" }),
          h("option", { value: "total", text: "total" })
        ]);
        perIn.value = k.capPeriod || "month";
        var modIn = h("input", { class: "input", value: k.allowedModels ? k.allowedModels.join(", ") : "", placeholder: "allowed models (blank = all)" });
        var saveEdit = h("button", { class: "btn btn-primary btn-sm", type: "button", text: "Save limits" });
        saveEdit.addEventListener("click", function () {
          var nextCap = parseCapInput(capIn.value);
          if (nextCap === undefined) { notify("bad", "Token cap must be a positive whole number or blank."); return; }
          saveEdit.disabled = true;
          api.updateKey(T, k.id, {
            tokenCap: nextCap,
            capPeriod: perIn.value,
            allowedModels: parseModelsInput(modIn.value)
          }).then(guard).then(function (u) {
            saveEdit.disabled = false;
            if (!u.ok) { notify("bad", u.failure.message); return; }
            notify("good", "Updated limits for \u201c" + k.name + "\u201d.");
            loadKeys();
          });
        });
        editWrap.appendChild(h("div", { class: "row-form", style: "flex-wrap:wrap" }, [capIn, perIn, modIn, saveEdit]));

        var li = h("li", { style: "flex-wrap:wrap" }, [
          h("div", { class: "min" }, [
            h("p", {}, [k.name + " ", h("span", { class: "badge " + (k.enabled === false ? "badge-warn" : "badge-ok"), text: k.enabled === false ? "paused" : "active" })]),
            h("p", { class: "mono-s", text: k.maskedKey + " \u00b7 " + capLabel + " \u00b7 " + modelLabel })
          ]),
          h("div", { style: "display:flex;gap:8px;align-items:center" }, [
            h("button", { class: "btn btn-quiet btn-sm", type: "button", text: "Edit limits", onclick: function () { editWrap.hidden = !editWrap.hidden; } }),
            h("button", { class: "btn btn-outline btn-sm", type: "button", text: k.enabled === false ? "Resume" : "Pause", onclick: function () {
              api.updateKey(T, k.id, { enabled: k.enabled === false }).then(guard).then(function (x) {
                if (!x.ok) notify("bad", x.failure.message);
                loadKeys();
              });
            } }),
            h("button", { class: "btn btn-danger btn-sm", type: "button", text: "Revoke", onclick: function () {
              if (!window.confirm("Revoke \u201c" + k.name + "\u201d? Anything using this key stops working immediately. This cannot be undone.")) return;
              api.revokeKey(T, k.id).then(guard).then(function (x) { if (!x.ok) notify("bad", x.failure.message); loadKeys(); });
            } })
          ]),
          editWrap
        ]);
        return li;
      })));
    });
  }

  function keyForm() {
    var name = $("new-key"), cap = $("new-key-cap"), period = $("new-key-period"), models = $("new-key-models"), go = $("mint");
    function sync() { go.disabled = !name.value.trim() || busy === "mint"; }
    name.addEventListener("input", sync); sync();
    function mint() {
      if (go.disabled) return;
      var parsedCap = cap ? parseCapInput(cap.value) : null;
      if (parsedCap === undefined) { notify("bad", "Token cap must be a positive whole number or blank."); return; }
      busy = "mint"; go.textContent = "Creating\u2026"; sync();
      api.mintKey(T, {
        name: name.value.trim(),
        tokenCap: parsedCap,
        capPeriod: period ? period.value : "month",
        allowedModels: models ? parseModelsInput(models.value) : null
      }).then(guard).then(function (r) {
        busy = null; go.textContent = "Create key";
        if (!r.ok) { notify("bad", r.failure.message); sync(); return; }
        minted = r.value; name.value = "";
        if (window.XLtrack) window.XLtrack("api_key_created", { integrationType: "custom" });
        if (cap) cap.value = "";
        if (models) models.value = "";
        sync();
        showKeyReveal(minted);
        harness(); loadKeys(); paintQuickstart();
      });
    }
    go.addEventListener("click", mint);
    name.addEventListener("keydown", function (e) { if (e.key === "Enter") mint(); });
    if (XL.gatewayApiBase) $("keys-base").textContent = XL.gatewayApiBase;
  }

  /* -------------------------------------------------------------- ledger */
  var LEDGER_COLLAPSE_KEY = "xlaunch_ledger_collapsed";
  var ledgerCollapsed = false;
  try { ledgerCollapsed = localStorage.getItem(LEDGER_COLLAPSE_KEY) === "1"; } catch (e) { /* ignore */ }
  var ledgerFilter = "all";
  var ledgerShowAll = false;
  var ledgerTotal = 0;

  function triggerCsvDownload(csvText) {
    var blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "xlaunch-ledger-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  function csvSafeCell(val) {
    var s = val == null ? "" : String(val);
    if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
    return "\"" + s.replace(/"/g, "\"\"") + "\"";
  }

  function exportRowsFallback(rows) {
    var lines = ["id,created_at,kind,reason,input_tokens,output_tokens,usd_micros,signed_usd"];
    rows.forEach(function (e) {
      var signed = (e.kind === "credit" ? e.usdMicros : -e.usdMicros) / 1000000;
      lines.push([csvSafeCell(e.id), csvSafeCell(e.createdAt), csvSafeCell(e.kind), csvSafeCell(e.reason), e.inputTokens || 0, e.outputTokens || 0, e.usdMicros, signed.toFixed(6)].join(","));
    });
    triggerCsvDownload(lines.join("\n") + "\n");
  }

  function syncLedgerChrome() {
    var panel = $("lg-panel"), body = $("ledger-bd"), actions = $("ledger-actions");
    if (body) body.hidden = ledgerCollapsed;
    if (panel) panel.setAttribute("data-collapsed", ledgerCollapsed ? "true" : "false");
    if (actions) {
      var label = ledgerCollapsed
        ? ("Expand" + (ledgerTotal > 0 ? " (" + ledgerTotal + ")" : ""))
        : "Collapse";
      fill(actions, h("button", {
        class: "btn btn-quiet btn-sm",
        type: "button",
        "aria-controls": "ledger-bd",
        "aria-expanded": ledgerCollapsed ? "false" : "true",
        text: label,
        onclick: function () {
          ledgerCollapsed = !ledgerCollapsed;
          try { localStorage.setItem(LEDGER_COLLAPSE_KEY, ledgerCollapsed ? "1" : "0"); } catch (e) { /* ignore */ }
          syncLedgerChrome();
        }
      }));
    }
  }
  syncLedgerChrome();

  function loadLedger() {
    var box = $("ledger");
    fill(box, loading("Reading your activity"));
    api.ledger(T).then(guard).then(function (r) {
      if (!r.ok) { fill(box, failed(r.failure, loadLedger)); return; }
      var rows = r.value.entries || [];
      ledgerTotal = rows.length;
      syncLedgerChrome();
      if (!rows.length) { fill(box, h("p", { class: "small muted", text: "Nothing yet. Credit you add and usage you run will be listed here." })); return; }

      function paintLedger() {
        var creditCount = rows.filter(function (e) { return e.kind === "credit"; }).length;
        var debitCount = rows.length - creditCount;
        var filtered = ledgerFilter === "all" ? rows : rows.filter(function (e) { return e.kind === ledgerFilter; });
        var slice = ledgerShowAll ? filtered : filtered.slice(0, 10);

        var exportBtn = h("button", {
          class: "btn btn-outline btn-sm",
          type: "button",
          text: "Export CSV",
          onclick: function () {
            api.ledgerCsv(T).then(guard).then(function (csvRes) {
              if (csvRes.ok) triggerCsvDownload(csvRes.value);
              else exportRowsFallback(rows);
            });
          }
        });

        var toolbar = h("div", { class: "ledger-toolbar" }, [
          h("span", { class: "small faint", text: creditCount + " credit(s) \u00b7 " + debitCount + " usage charge(s)" }),
          h("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap" }, [
            exportBtn,
            h("div", { class: "pill-group", role: "group", "aria-label": "Filter activity" }, [
              ["all", "All"],
              ["credit", "Credits"],
              ["debit", "Usage"]
            ].map(function (item) {
              return h("button", {
                class: "btn btn-sm " + (ledgerFilter === item[0] ? "btn-primary" : "btn-quiet"),
                type: "button",
                text: item[1],
                onclick: function () { ledgerFilter = item[0]; ledgerShowAll = false; paintLedger(); }
              });
            }))
          ])
        ]);

        var table = h("div", { class: "table-wrap" }, [h("table", {}, [
          h("thead", {}, [h("tr", {}, [h("th", { scope: "col", text: "when" }), h("th", { scope: "col", text: "what" }), h("th", { scope: "col", class: "r", text: "tokens" }), h("th", { scope: "col", class: "r", text: "amount" })])]),
          h("tbody", {}, slice.map(function (e) {
            var credit = e.kind === "credit";
            return h("tr", {}, [h("td", { class: "faint", text: when(e.createdAt) }), h("td", { text: e.reason }),
              h("td", { class: "r num", text: credit ? "" : ((e.inputTokens || 0) + (e.outputTokens || 0)).toLocaleString("en-US") }),
              h("td", { class: "r num" + (credit ? " plus" : ""), text: (credit ? "+" : "\u2212") + usd(e.usdMicros) })]);
          }))])]);

        var nodes = [toolbar, table];
        if (filtered.length > 10) {
          nodes.push(h("div", { style: "margin-top:12px" }, [
            h("button", {
              class: "btn btn-quiet btn-sm",
              type: "button",
              text: ledgerShowAll ? "Show fewer" : "Show all (" + filtered.length + ")",
              onclick: function () { ledgerShowAll = !ledgerShowAll; paintLedger(); }
            })
          ]));
        }
        fill(box, nodes);
      }

      paintLedger();
    });
  }

  /* ------------------------------------------- return from checkout */
  function returns() {
    var c = params.get("checkout");
    if (c || plan || intent) history.replaceState(null, "", "/account");
    if (c === "cancelled") {
      try { sessionStorage.removeItem(BEFORE); } catch (e) { /* nothing kept */ }
      notify("info", "Checkout was cancelled. Nothing was charged.");
    }
    if (c === "success") {
      notify("info", "Payment received. Waiting for your credit to arrive\u2026");
      var tries = 0, start = null;
      try {
        var kept = sessionStorage.getItem(BEFORE);
        sessionStorage.removeItem(BEFORE);
        if (kept !== null && /^-?\d+$/.test(kept)) start = Number(kept);
      } catch (e) { /* no record: the first read is the baseline */ }
      var t = setInterval(function () {
        tries++;
        api.account(T).then(guard).then(function (r) {
          if (!r.ok) return;
          if (start === null) start = r.value.balanceMicros;
          if (r.value.balanceMicros > start) {
            clearInterval(t);
            notify("good", "Your credit has arrived. Balance is now " + usd(r.value.balanceMicros) + ".");
            loadAccount();
            loadLedger();
          } else if (tries >= 10) {
            clearInterval(t);
            notify("info", "Your payment went through, but the credit has not shown up yet. It is applied automatically; refresh in a minute. You will not be charged twice.");
          }
        });
      }, 3000);
    }
  }

  function applyInitialPlan() {
    if (intent === "gateway") {
      var qsEl = $("qs-h");
      if (qsEl) qsEl.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (PLANS.indexOf(plan) === -1) return;
    var packUsd = plan === "team" ? 100 : 25;
    var packName = plan === "team" ? "Scale Credit Pack" : "Builder Credit Pack";
    if (account && account.nowpayments && account.nowpayments.enabled) {
      if (npAmountInput) npAmountInput.value = String(packUsd);
      var cardEl = $("card-h");
      if (cardEl) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
      notify("info", packName + " ($" + packUsd + ") selected \u2014 choose your currency under Instant checkout and click Pay with NOWPayments.");
    } else {
      notify("info", "Top up with direct SUI or USDC from your registered crypto wallet below.");
    }
  }

  fill($("cards"), loading("Reading payment options"));
  fill($("plans"), loading("Reading plan options"));
  fill($("budget"), loading("Reading workspace budget"));
  paintQuickstart();
  harness(); loadKeys(); keyForm(); loadLedger(); returns();
  loadAccount().then(function () { applyInitialPlan(); });
})();
