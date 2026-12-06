/* Your account: balance, card credit, crypto, plans, the harness, keys and
   the ledger, all read live from the Gateway for the signed-in customer.

   Nothing here invents a state. Each panel shows loading, the value, or the
   reason there is no value with a way to try again. A dead session sends the
   customer to sign in once, whichever read notices first. */
(function () {
  "use strict";
  var XL = window.XL, A = window.XLapi, api = A.api, usd = A.usd;
  var session = XL.session.get();
  var params = new URLSearchParams(location.search);
  var PLANS = ["pro", "team"];
  var plan = params.get("plan");

  if (!session) {
    location.replace(PLANS.indexOf(plan) > -1
      ? "/signup?next=" + encodeURIComponent("/account?plan=" + plan)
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
  function fill(node, kids) { node.innerHTML = ""; (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k) node.appendChild(k); }); }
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
  function when(s) { var d = new Date(String(s).replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? "" : "Z")); return isNaN(d) ? String(s) : d.toLocaleString(); }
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
        return null;
      }
      account = r.value;
      paintVerifyBanner(account);
      var a = account, kids = [h("p", { class: "balance num" + (a.balanceMicros < 0 ? " neg" : ""), text: usd(a.balanceMicros) })];
      var line = "Gateway usage is $" + a.usdPerMillionTokens + " per million tokens.";
      if (a.balanceMicros > 0 && a.usdPerMillionTokens > 0) line += " That is about " + Math.floor(a.balanceMicros / a.usdPerMillionTokens).toLocaleString("en-US") + " tokens.";
      kids.push(h("p", { class: "small muted", style: "margin-top:12px", text: line }));
      kids.push(h("p", { class: "small", style: "margin-top:10px" }, [
        h("a", { class: "accent", href: "https://gateway.xlaunch.work/portal", target: "_blank", rel: "noopener", text: "Open Gateway Portal \u2192" })
      ]));
      if (!a.billingEnabled) kids.push(h("p", { class: "notice warn", style: "margin-top:12px", text: "Metering is switched off on this Gateway right now, so requests are not drawing down your balance." }));
      fill($("balance"), kids);
      cards();
      crypto();
      plans();
      return a;
    });
  }

  /* ---------------------------------------------- instant credit (NOWPayments + legacy card fallback) */
  function checkout(purchase, tag, btn) {
    if (busy) return;
    busy = tag; notify();
    var old = btn ? btn.textContent : "";
    if (btn) btn.textContent = "One moment\u2026";
    api.checkout(T, purchase).then(guard).then(function (r) {
      if (r.ok && r.value && typeof r.value.url === "string") {
        try { if (account) sessionStorage.setItem(BEFORE, String(account.balanceMicros)); } catch (e) { /* this tab only */ }
        location.assign(r.value.url); return;
      }
      busy = null; if (btn) btn.textContent = old;
      if (r.ok) {
        notify("bad", "Checkout did not return a payment page.");
      } else if (r.failure && r.failure.kind === "unreachable" && account && account.nowpayments && account.nowpayments.enabled) {
        notify("bad", "Legacy card checkout is offline. Use Instant checkout (NOWPayments) or Pay with crypto on this page.");
      } else {
        notify("bad", r.failure.message);
      }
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
      if (simulate) {
        api.simulateCheckout(T, inv.orderId).then(guard).then(function (sim) {
          busy = null; if (btn) btn.textContent = old;
          if (!sim.ok) { notify("bad", sim.failure.message); return; }
          loadAccount(); loadLedger();
          notify("good", "Sandbox test credit added. Balance is " + usd(sim.value.balanceMicros) + ".");
        });
        return;
      }
      if (typeof inv.invoiceUrl === "string" && inv.invoiceUrl && inv.invoiceUrl.indexOf("sandbox_order=") === -1) {
        try { if (account) sessionStorage.setItem(BEFORE, String(account.balanceMicros)); } catch (e) { /* this tab only */ }
        location.assign(inv.invoiceUrl);
        return;
      }
      busy = null; if (btn) btn.textContent = old;
      notify("info", inv.sandbox
        ? "Sandbox invoice " + (inv.orderId || "") + " created. Use Simulate test payment to credit immediately."
        : "Invoice " + (inv.orderId || "") + " created.");
    });
  }
  function cards() {
    var box = $("cards");
    var np = account && account.nowpayments;
    if (np && np.enabled) {
      if ($("card-h")) $("card-h").textContent = "Instant checkout (NOWPayments)";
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
      fill(box, nodes);
      return;
    }
    if (!XL.cards) { fill(box, h("p", { class: "notice warn", text: "Card checkout is not connected on this build yet, so credit cannot be bought here. You can pay with crypto below." })); return; }
    var amounts = h("div", { class: "amounts" }, [1000, 2500, 5000, 10000].map(function (c) {
      var b = h("button", { class: "btn btn-ghost", type: "button", text: "$" + c / 100 });
      b.addEventListener("click", function () { checkout({ kind: "topup", amountCents: c }, String(c), b); });
      return b;
    }));
    var input = h("input", { class: "input", inputmode: "decimal", placeholder: "other amount", "aria-label": "Other amount in dollars" });
    var go = h("button", { class: "btn btn-primary", type: "button", text: "Add credit" });
    function custom() {
      var v = input.value.trim();
      if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) <= 0) { notify("bad", "Enter an amount in dollars, like 40 or 40.50."); return; }
      var p = v.split("."), cents = Number(p[0]) * 100 + Number(((p[1] || "") + "00").slice(0, 2));
      checkout({ kind: "topup", amountCents: cents }, "custom", go);
    }
    go.addEventListener("click", custom);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") custom(); });
    fill(box, [amounts, h("div", { class: "row-form" }, [h("div", { class: "money" }, [h("span", { text: "$" }), input]), go]),
      h("p", { class: "small faint", style: "margin-top:12px", text: "You pay on Stripe's secure page. Xlaunch never sees your card. Credit does not expire." })]);
  }

  /* -------------------------------------------------------------- crypto */
  /* The Gateway credits an on-chain payment by its sender: register the wallet
     you pay from first with a wallet signature, then send. */
  var CHAIN = { sui: "Sui", ethereum: "Ethereum", base: "Base", nowpayments: "NOWPayments", stripe: "Card" };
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
    if (!routes.length) { fill(box, h("p", { class: "notice warn", text: "Crypto payments are not set up on this Gateway yet, so there is no address to send to. Instant checkout is unaffected." })); return; }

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
        if (!r.value.length) { fill(pays, h("p", { class: "small muted", style: "margin-top:8px", text: "No payments yet. Card and on-chain payments both appear here once received." })); return; }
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
    var list = [{ id: "pro", name: "Builder Credit Pack", price: "$25", cadence: "one-time · never expires", creditUsd: 25, credit: "$25.00 Gateway balance · ~12.5M tokens" },
                { id: "team", name: "Scale Credit Pack", price: "$100", cadence: "one-time · never expires", creditUsd: 100, credit: "$100.00 Gateway balance · ~50M tokens" }];
    if (np) {
      fill($("plans"), [
        h("div", { class: "grid g2" }, list.map(function (p) {
          var b = h("button", { class: "btn " + (p.id === "pro" ? "btn-primary" : "btn-outline") + " btn-block", type: "button", text: "Pay $" + p.creditUsd + " with NOWPayments" });
          b.addEventListener("click", function () {
            if (npAmountInput) npAmountInput.value = String(p.creditUsd);
            var cardEl = $("card-h");
            if (cardEl) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
            nowpaymentsCheckout(p.creditUsd, "any", false, b);
          });
          return h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd", style: "display:grid;gap:8px" }, [
            h("div", { style: "display:flex;justify-content:space-between;align-items:baseline" }, [h("b", { text: p.name }), h("span", {}, [h("b", { class: "num", style: "font:700 1.5rem var(--display)", text: p.price }), h("span", { class: "small faint", text: " " + p.cadence })])]),
            h("p", { class: "small accent", text: p.credit }), b])]);
        })),
        h("p", { class: "small faint", style: "margin-top:12px", text: "All credit packs add non-expiring balance to your gateway.xlaunch.work account — zero seat fees or monthly subscriptions." })
      ]);
      return;
    }
    fill($("plans"), [h("div", { class: "grid g2" }, list.map(function (p) {
      var b = h("button", { class: "btn " + (p.id === "pro" ? "btn-primary" : "btn-outline") + " btn-block", type: "button", disabled: !XL.cards, text: "Buy " + p.name });
      b.addEventListener("click", function () { checkout({ kind: "subscription", plan: p.id }, p.id, b); });
      return h("div", { class: "panel", style: "background:var(--bg-sunken)" }, [h("div", { class: "bd", style: "display:grid;gap:8px" }, [
        h("div", { style: "display:flex;justify-content:space-between;align-items:baseline" }, [h("b", { text: p.name }), h("span", {}, [h("b", { class: "num", style: "font:700 1.5rem var(--display)", text: p.price }), h("span", { class: "small faint", text: " " + p.cadence })])]),
        h("p", { class: "small accent", text: p.credit }), b])]);
    })), XL.cards ? null : h("p", { class: "notice warn", style: "margin-top:12px", text: "Use NOWPayments checkout or direct crypto wallets above, or visit gateway.xlaunch.work/portal." })]);
  }

  /* ------------------------------------------------------------- harness */
  var minted = null, keyCount;
  function harness() {
    var steps = [];
    var session = XL.session.get();
    var token = session && typeof session.token === "string" ? session.token : "";
    /* One click into the hosted harness: the gateway mints a short-lived
       access token and its answer carries the URL to open, so the account's
       session token never goes into a link. */
    var hosted = XL.harnessUrl && token ? h("div", { style: "margin-bottom:16px" }, [
      h("p", { text: "Your account already works on the hosted harness — it opens in your browser, nothing to install." }),
      h("button", { class: "btn btn-primary btn-sm", type: "button", id: "open-harness", text: "Open the hosted harness", onclick: function () {
        var btn = $("open-harness");
        btn.disabled = true;
        api.harnessAccess(token).then(function (r) {
          btn.disabled = false;
          if (r.ok && r.value && typeof r.value.url === "string" && r.value.url) {
            window.open(r.value.url, "_blank", "noopener");
          } else {
            window.alert(r.failure && r.failure.message ? r.failure.message : "Harness access could not be opened right now.");
          }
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
  function loadKeys() {
    var box = $("keys-list");
    fill(box, loading("Reading your keys"));
    api.keys(T).then(guard).then(function (r) {
      if (!r.ok) { fill(box, failed(r.failure, loadKeys)); return; }
      keyCount = r.value.length; harness();
      if (!r.value.length) { fill(box, h("p", { class: "small muted", text: "No keys yet. Create one to connect the harness or any OpenAI-compatible client." })); return; }
      fill(box, h("ul", { class: "list" }, r.value.map(function (k) {
        return h("li", {}, [h("div", { class: "min" }, [h("p", { text: k.name }), h("p", { class: "mono-s", text: k.maskedKey })]),
          h("button", { class: "btn btn-danger btn-sm", type: "button", text: "Revoke", onclick: function () {
            if (!window.confirm("Revoke \u201c" + k.name + "\u201d? Anything using this key stops working immediately. This cannot be undone.")) return;
            api.revokeKey(T, k.id).then(guard).then(function (x) { if (!x.ok) notify("bad", x.failure.message); loadKeys(); });
          } })]);
      })));
    });
  }
  function keyForm() {
    var name = $("new-key"), go = $("mint");
    function sync() { go.disabled = !name.value.trim() || busy === "mint"; }
    name.addEventListener("input", sync); sync();
    function mint() {
      if (go.disabled) return;
      busy = "mint"; go.textContent = "Creating\u2026"; sync();
      api.mintKey(T, name.value.trim()).then(guard).then(function (r) {
        busy = null; go.textContent = "Create key";
        if (!r.ok) { notify("bad", r.failure.message); sync(); return; }
        minted = r.value; name.value = ""; sync();
        var rev = $("key-reveal");
        fill(rev, h("div", { class: "keyreveal" }, [
          h("p", { class: "small", text: "This is the only time \u201c" + minted.name + "\u201d is shown in full. Copy it now and keep it somewhere safe." }),
          h("div", { class: "cline", style: "width:100%" }, [h("code", { text: minted.key }), copyBtn(minted.key, "key")]),
          h("p", { class: "small muted", text: "In the harness, set it as XLAUNCH_API_KEY." }),
          h("button", { class: "btn btn-ghost btn-sm", type: "button", text: "I have saved it", onclick: function () { minted = null; fill(rev, null); harness(); } })]));
        harness(); loadKeys();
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

        var toolbar = h("div", { class: "ledger-toolbar" }, [
          h("span", { class: "small faint", text: creditCount + " credit(s) \u00b7 " + debitCount + " usage charge(s)" }),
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
    if (c || plan) history.replaceState(null, "", "/account");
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
            clearInterval(t); loadAccount(); loadLedger();
            notify("good", "Credit added. Your balance is " + usd(r.value.balanceMicros) + ".");
          } else if (tries >= 20) {
            clearInterval(t);
            notify("info", "Your payment went through, but the credit has not shown up yet. It is applied automatically; refresh in a minute. You will not be charged twice.");
          }
        });
      }, 3000);
    }
  }

  function applyInitialPlan() {
    if (PLANS.indexOf(plan) === -1) return;
    var packUsd = plan === "team" ? 100 : 25;
    var packName = plan === "team" ? "Scale Credit Pack" : "Builder Credit Pack";
    if (account && account.nowpayments && account.nowpayments.enabled) {
      if (npAmountInput) npAmountInput.value = String(packUsd);
      var cardEl = $("card-h");
      if (cardEl) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
      notify("info", packName + " ($" + packUsd + ") selected \u2014 choose your currency under Instant checkout and click Pay with NOWPayments.");
    } else if (!XL.cards) {
      notify("info", "Top up instantly with NOWPayments (300+ coins) or direct crypto wallets below.");
    } else {
      checkout({ kind: "subscription", plan: plan }, plan, null);
    }
  }

  fill($("cards"), loading("Reading payment options"));
  fill($("plans"), loading("Reading plan options"));
  harness(); loadKeys(); keyForm(); loadLedger(); returns();
  loadAccount().then(function () { applyInitialPlan(); });
})();
