/* Sign in and create account: one script, two pages. An Xlaunch account is a
   Gateway account: the same email and password open the balance, the keys
   and the harness's model route. */
(function () {
  "use strict";
  var XL = window.XL, api = window.XLapi.api;
  var MIN = 10; /* the Gateway's own minimum, stated before the round trip */
  var creating = document.body.getAttribute("data-auth") === "signup";

  var params = new URLSearchParams(location.search);
  var next = params.get("next");
  var dest = next && next.charAt(0) === "/" && next.charAt(1) !== "/" ? next : "/account";

  if (XL.session.get()) { location.replace(dest); return; }

  var form = document.getElementById("auth-form"), email = document.getElementById("email"),
      pass = document.getElementById("password"), rule = document.getElementById("password-rule"),
      err = document.getElementById("auth-error"), btn = document.getElementById("auth-submit"),
      swap = document.getElementById("auth-swap");

  if (next && swap) swap.href = swap.getAttribute("href") + "?next=" + encodeURIComponent(next);
  if (!XL.accounts) document.getElementById("auth-unconfigured").hidden = false;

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
    btn.disabled = true; btn.textContent = "One moment\u2026"; err.hidden = true;
    (creating ? api.signUp : api.signIn)(email.value.trim(), pass.value).then(function (r) {
      if (r.ok && r.value && typeof r.value.token === "string") {
        XL.session.set({ token: r.value.token, email: typeof r.value.email === "string" ? r.value.email : email.value.trim() });
        location.replace(dest);
        return;
      }
      err.textContent = r.ok ? "The server answered without a session." : r.failure.message;
      err.hidden = false;
      btn.textContent = creating ? "Create account" : "Sign in";
      sync();
    });
  });
})();
