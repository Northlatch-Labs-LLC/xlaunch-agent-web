/* Sign in and create account: one script, two pages. An Xlaunch account is a
   Gateway account: the same email and password open the balance, the keys
   and the harness's model route. */
(function () {
  "use strict";
  var XL = window.XL, api = window.XLapi.api;
  var MIN = 10; /* the Gateway's own minimum, stated before the round trip */
  var creating = document.body.getAttribute("data-auth") === "signup";

  function safeInternalPath(raw) {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > 256) return "";
    if (raw.charAt(0) !== "/" || raw.charAt(1) === "/" || raw.indexOf("\\") !== -1) return "";
    if (/[\u0000-\u001F\u007F]/.test(raw)) return "";
    try {
      var u = new URL(raw, location.origin);
      if (u.origin !== location.origin) return "";
      return u.pathname + u.search + u.hash;
    } catch (e) {
      return "";
    }
  }

  var params = new URLSearchParams(location.search);
  var next = safeInternalPath(params.get("next"));
  var intent = params.get("intent");
  var plan = params.get("plan");
  var carry = "";
  if (intent && !next) carry = "?intent=" + encodeURIComponent(intent);
  else if (plan && !next) carry = "?plan=" + encodeURIComponent(plan);
  var dest = next || ("/account" + carry);

  if (XL.session.get()) { location.replace(dest); return; }

  var form = document.getElementById("auth-form"), email = document.getElementById("email"),
      pass = document.getElementById("password"), rule = document.getElementById("password-rule"),
      err = document.getElementById("auth-error"), okBox = document.getElementById("auth-success"),
      btn = document.getElementById("auth-submit"), swap = document.getElementById("auth-swap");

  if (swap) {
    var swapQuery = next
      ? ("?next=" + encodeURIComponent(next))
      : (intent ? ("?intent=" + encodeURIComponent(intent)) : (plan ? ("?plan=" + encodeURIComponent(plan)) : ""));
    if (swapQuery) swap.href = swap.getAttribute("href") + swapQuery;
  }
  if (!XL.accounts) document.getElementById("auth-unconfigured").hidden = false;

  if (creating && window.XLtrack) {
    window.XLtrack("signup_started", { ctaLocation: intent || plan || "direct" });
  }

  function tooShort() { return creating && pass.value.length > 0 && pass.value.length < MIN; }
  function sync() {
    var short = tooShort();
    if (rule) { rule.classList.toggle("bad", short); pass.setAttribute("aria-invalid", String(short)); }
    btn.disabled = short || !email.value.trim() || !pass.value;
  }
  email.addEventListener("input", sync); pass.addEventListener("input", sync); sync();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true; btn.textContent = "One moment\u2026";
    err.hidden = true;
    if (okBox) okBox.hidden = true;

    (creating ? api.signUp : api.signIn)(email.value.trim(), pass.value).then(function (r) {
      if (r.ok && r.value && typeof r.value.token === "string") {
        if (creating && window.XLtrack) {
          window.XLtrack("signup_completed", { ctaLocation: intent || plan || "direct" });
        }
        XL.session.set({ token: r.value.token, email: typeof r.value.email === "string" ? r.value.email : email.value.trim() });
        location.replace(dest);
        return;
      }
      if (r.ok && creating && r.value && r.value.verificationRequired) {
        if (window.XLtrack) {
          window.XLtrack("signup_completed", { ctaLocation: intent || plan || "direct" });
        }
        var addr = typeof r.value.email === "string" ? r.value.email : email.value.trim();
        var signinQuery = next
          ? ("?next=" + encodeURIComponent(next))
          : (intent ? ("?intent=" + encodeURIComponent(intent)) : (plan ? ("?plan=" + encodeURIComponent(plan)) : ""));
        var signinHref = "/signin" + signinQuery;
        if (okBox) {
          okBox.innerHTML = "";
          okBox.appendChild(document.createTextNode("Account created for " + addr + ". Check your inbox and click the verification link to unlock your $5 starter credit and API keys, then "));
          var link = document.createElement("a");
          link.href = signinHref;
          link.textContent = "sign in";
          okBox.appendChild(link);
          okBox.appendChild(document.createTextNode("."));
          okBox.hidden = false;
        }
        form.hidden = true;
        return;
      }
      err.textContent = r.ok ? "The server answered without a session." : r.failure.message;
      err.hidden = false;
      btn.textContent = creating ? "Create account" : "Sign in";
      sync();
    });
  });

  /* Inline forgot-password flow on /signin */
  var fToggle = document.getElementById("forgot-toggle"),
      fBox = document.getElementById("forgot-box"),
      fEmail = document.getElementById("forgot-email"),
      fSubmit = document.getElementById("forgot-submit"),
      fMsg = document.getElementById("forgot-msg");
  if (fToggle && fBox && fEmail && fSubmit && fMsg) {
    fToggle.addEventListener("click", function () {
      var open = !fBox.hidden;
      fBox.hidden = open;
      if (!open && email.value.trim() && !fEmail.value.trim()) fEmail.value = email.value.trim();
      if (!open) fEmail.focus();
    });
    fSubmit.addEventListener("click", function () {
      var target = fEmail.value.trim();
      if (!target || fSubmit.disabled) return;
      fSubmit.disabled = true; fSubmit.textContent = "Sending\u2026";
      fMsg.hidden = true;
      api.requestPasswordReset(target).then(function (r) {
        fSubmit.disabled = false; fSubmit.textContent = "Send reset link";
        fMsg.className = "notice " + (r.ok ? "good" : "bad");
        fMsg.textContent = r.ok
          ? (r.value && r.value.message ? r.value.message : "If that address has an account, a reset link has been mailed to it.")
          : r.failure.message;
        fMsg.hidden = false;
      });
    });
  }
})();