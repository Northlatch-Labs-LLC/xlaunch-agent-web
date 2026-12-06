"""signin.html, signup.html, account.html, and 404.html for the agent site,
from one Controlled Velocity shell so the head, logo, and scripts stay aligned."""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "site"

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a0f0c">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/svg/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/space-mono-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/jetbrains-mono-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/xl.css">
<script src="/runtime-config.js"></script>
<script src="/js/config.js"></script>
</head>
<body{attrs}>
<a class="skip" href="#main">Skip to content</a>
<header class="nav shell-top">
  <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
  <div class="wrap nav-in">
    <a class="brand" href="/" aria-label="Xlaunch, home"><span class="logo" data-logo="launch,agent,work"><img src="/svg/logo.svg" alt=""></span></a>
    {right}
  </div>
</header>
"""

TAIL = """<script src="/js/blocks.js" defer></script>
<script src="/js/site.js" defer></script>
<script src="/js/api.js" defer></script>
<script src="/js/{script}.js" defer></script>
</body>
</html>
"""


def auth(mode):
    c = mode == "signup"
    right = '<div class="nav-cta"><a class="btn btn-quiet btn-sm hide-sm" href="/">home</a><a class="btn btn-outline btn-sm" href="{h}">{t}</a></div>'.format(
        h="/signin" if c else "/signup", t="sign in" if c else "create account")
    body = f"""<main id="main" class="auth">
  <div class="auth-split">
    <aside class="auth-visual">
      <div>
        <p class="cmd"><span data-glyph="bolt"></span>$ xlaunch harness --controlled-velocity</p>
        <h2 style="font-size:clamp(1.5rem, 1.2rem + 1.2vw, 2rem);line-height:1.15">Tame the autonomy. <span class="accent">Harness the output.</span></h2>
        <p class="small muted" style="margin-top:10px">One identity unlocks the local Harness CLI, scoped API keys across 44 providers, and atomic micro-dollar ledger billing.</p>
      </div>
      <div class="auth-visual-media">
        <img src="/img/command-console.webp" alt="Isometric Xlaunch Agentic Harness command console" />
      </div>
      <div class="auth-visual-chips">
        <div><i aria-hidden="true"></i><span>21 sandboxed tools with replayable JSONL checkpoints</span></div>
        <div><i aria-hidden="true"></i><span>$5 free starter Gateway quota across 111 models</span></div>
        <div><i aria-hidden="true"></i><span>Instant NOWPayments (300+ coins) &amp; direct SUI / USDC wallets</span></div>
      </div>
    </aside>
    <div class="auth-card">
      <p class="cmd"><span data-glyph="{'user' if c else 'key'}"></span>$ xlaunch {'account create' if c else 'login'}</p>
      <h1>{'Create your account' if c else 'Welcome back'}</h1>
      <p class="sub">{'One account for the harness, your API keys and your Gateway credit.' if c else 'Sign in to see your balance, manage keys and add credit.'}</p>
      <p class="notice warn" id="auth-unconfigured" style="margin-top:24px" hidden>Accounts are not connected on this build yet, so signing in cannot work here.</p>
      <p class="notice good" id="auth-success" role="status" style="margin-top:20px" hidden></p>
      <form class="form" id="auth-form" novalidate>
        <label class="field"><span>email</span>
          <input class="input" id="email" type="email" required autocomplete="email" placeholder="you@company.com"></label>
        <label class="field"><span>password</span>
          <input class="input" id="password" type="password" required autocomplete="{'new-password' if c else 'current-password'}"{' aria-describedby="password-rule"' if c else ''}>
          {'<span class="hint" id="password-rule">At least 10 characters.</span>' if c else ''}</label>
        <p class="notice bad" id="auth-error" role="alert" hidden></p>
        <button class="btn btn-primary btn-block" id="auth-submit" type="submit" disabled>{'Create account' if c else 'Sign in'}</button>
      </form>
      {'' if c else '''<div style="margin-top:16px">
        <button class="btn btn-quiet btn-sm" id="forgot-toggle" type="button" style="padding-inline:0">Forgot password?</button>
        <div id="forgot-box" style="margin-top:12px;padding:14px;border:1px solid var(--line);border-radius:var(--r);background:var(--bg-sunken)" hidden>
          <p class="small muted" style="margin-bottom:10px">Enter your email and we will mail a 60-minute reset link.</p>
          <div class="row-form" style="margin-top:0">
            <input class="input" id="forgot-email" type="email" placeholder="you@company.com" aria-label="Email for password reset">
            <button class="btn btn-outline btn-sm" id="forgot-submit" type="button">Send reset link</button>
          </div>
          <p class="notice" id="forgot-msg" role="status" style="margin-top:10px" hidden></p>
        </div>
      </div>'''}
      <p class="swap">{'Already have an account? ' if c else 'New to Xlaunch? '}<a id="auth-swap" href="{'/signin' if c else '/signup'}">{'Sign in' if c else 'Create an account'}</a></p>
    </div>
  </div>
</main>
"""
    html = HEAD.format(title=("Create your account" if c else "Sign in") + " — Xlaunch", attrs=f' data-auth="{mode}"', right=right) + body + TAIL.format(script="auth")
    (OUT / f"{mode}.html").write_text(html)


def account():
    right = '<div class="nav-cta"><a class="btn btn-quiet btn-sm hide-sm" href="https://gateway.xlaunch.work/v1/docs" target="_blank" rel="noopener">api docs</a><span class="small faint hide-sm" id="who"></span><button class="btn btn-ghost btn-sm" id="signout" type="button">sign out</button></div>'

    def panel(pid, glyph, cmd, title, inner, aside="", panel_id="", body_id="", tone=""):
        pid_attr = f' id="{panel_id}"' if panel_id else ""
        bd_attr = f' id="{body_id}"' if body_id else ""
        tone_cls = f" {tone}" if tone else ""
        return f"""<section class="panel{tone_cls}"{pid_attr} aria-labelledby="{pid}-h">
        <header><div><p class="cmd"><span data-glyph="{glyph}"></span>$ {cmd}</p><h2 id="{pid}-h">{title}</h2></div>{aside}</header>
        <div class="bd"{bd_attr}>{inner}</div>
      </section>"""

    body = f"""<main id="main" class="acct">
  <div class="wrap">
    <div class="acct-banner">
      <img class="acct-banner-bg" src="/img/optical-gate.webp" alt="" aria-hidden="true" />
      <div class="acct-head">
        <div>
          <p class="cmd"><span data-glyph="user"></span>$ xlaunch account --status=live</p>
          <h1>Your account</h1>
        </div>
        <a class="btn btn-outline btn-sm" href="https://gateway.xlaunch.work/v1/docs" target="_blank" rel="noopener">Gateway API Docs &rarr;</a>
      </div>
      <nav class="acct-jump" aria-label="Account sections">
        <a href="#bal-h">Balance</a>
        <a href="#card-h">Instant checkout</a>
        <a href="#cr-h">Crypto wallets</a>
        <a href="#pl-h">Credit packs</a>
        <a href="#hn-h">Harness setup</a>
        <a href="#ky-h">API keys</a>
        <a href="#lg-h">Activity ledger</a>
      </nav>
    </div>
    <div id="verify-banner" style="margin-bottom:16px"></div>
    <div id="notice" aria-live="polite" style="margin-bottom:16px"></div>
    <div class="acct-grid">
      <div class="acct-grid two">
      {panel("bal", "ledger", "xlaunch balance", "Balance", '<div id="balance"><p class="loading">Reading your balance</p></div>', tone="tone-emerald")}
      {panel("card", "coin", "xlaunch credit add", "Instant checkout", '<div id="cards"></div>', tone="tone-cyan")}
      </div>
      {panel("cr", "coin", "xlaunch credit add --crypto", "Pay with crypto", '<div id="crypto"><p class="loading">Reading payment routes</p></div>', tone="tone-violet")}
      {panel("pl", "tag", "xlaunch plan", "Credit packs", '<div id="plans"></div>')}
      {panel("hn", "terminal", "xlaunch web", "Your harness", '<div id="harness"></div>')}
      {panel("ky", "key", "xlaunch keys", "API keys", '<div id="key-reveal"></div><div id="keys-list"></div><div class="row-form" style="margin-top:16px"><input class="input" id="new-key" maxlength="100" placeholder="key name, e.g. laptop" aria-label="New key name"><button class="btn btn-primary" id="mint" type="button" disabled>Create key</button></div>', '<code class="aside" id="keys-base"></code>')}
      {panel("lg", "ledger", "xlaunch ledger --tail 200", "Activity", '<div id="ledger"></div>', '<div class="panel-actions" id="ledger-actions"></div>', panel_id="lg-panel", body_id="ledger-bd")}
    </div>
  </div>
</main>
"""
    html = HEAD.format(title="Your account — Xlaunch", attrs="", right=right) + body + TAIL.format(script="account")
    (OUT / "account.html").write_text(html)


auth("signin")
auth("signup")
account()
(OUT / "404.html").write_text(HEAD.format(title="Not found — Xlaunch", attrs="", right="") + """<main id="main" class="auth"><div class="auth-card center" style="max-width:540px">
<div class="markfield" data-mark="hero" data-mark-seq="work,agent" style="aspect-ratio:5/2;border:0;background:transparent;margin-bottom:24px" role="img" aria-label="Blocks building a word."></div>
<p class="cmd"><span data-glyph="ask"></span>$ xlaunch open "this page"</p><h1>exit code 404</h1>
<p class="sub">Nothing lives at this address. The Harness, the Gateway and your account are one click away.</p>
<div class="actions" style="justify-content:center"><a class="btn btn-primary" href="/">home</a><a class="btn btn-ghost" href="/account">account</a><a class="btn btn-quiet" href="https://gateway.xlaunch.work/v1/docs">api docs</a></div></div></main>
<script src="/js/blocks.js" defer></script><script src="/js/site.js" defer></script></body></html>
""")
print("Controlled Velocity pages written cleanly to", OUT)
