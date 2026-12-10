# Evidence Journal — Download Center & `0.3.0-beta.6` Alignment (2026-12-10)

## 1. Architectural Choice (Work Item 3: Asset Coverage)

Chose **Option B (4 env vars in `vercel-build.mjs` + dynamic `XL.releaseVersion` / `XL.releaseBaseUrl` derivation)** over adding more Vercel environment variables:
- `vercel-build.mjs` keeps the existing 4 download env vars (`XLAUNCH_DOWNLOAD_MACOS`, `XLAUNCH_DOWNLOAD_MACOS_INTEL`, `XLAUNCH_DOWNLOAD_WINDOWS`, `XLAUNCH_DOWNLOAD_LINUX`) plus `XLAUNCH_HARNESS_INSTALL`, keeping its existing drift guard and Vercel project env configuration intact without requiring 18 additional env vars.
- `site/js/config.js` derives `XL.releaseVersion` (`"0.3.0-beta.6"`) and `XL.releaseBaseUrl` directly from `window.__XLAUNCH_CONFIG__.downloads` (falling back cleanly when unset).
- `site/js/enterprise.js`, `site/js/product-status.js`, and `site/js/studio.js` dynamically hydrate `[data-download-link]`, `[data-release-asset]`, `.brand-ver`, `[data-release-ver]`, `[data-release-ver-bare]`, `[data-hero-download]`, `[data-install-cmd]`, and Command Palette actions from `XL`.
- `site/download.html`, `site/index.html`, and `site/product/harness.html` carry static `0.3.0-beta.6` fallback `href`s so every asset renders cleanly without client JavaScript.

---

## 2. Independent Verification of GitHub Release `xlaunch-v0.3.0-beta.6`

- **Release:** `Northlatch-Labs-LLC/xlaunch-agent-releases` tag `xlaunch-v0.3.0-beta.6` (non-draft, non-prerelease, marked `Latest`, 22 assets).
- **npm dist-tags:** `npm view @xlaunch/harness dist-tags --json` -> `{"latest": "0.3.0-beta.6", "next": "0.3.0-beta.6"}` (`@xlaunch/harness` only; retired `@xlaunch/cli` / `@xlaunch/agent` untouched per 2026-10-17 decision).
- **Homebrew tap:** `Northlatch-Labs-LLC/homebrew-xlaunch` (`Casks/xlaunch.rb` pinned to `0.3.0-beta.6` arm/intel SHA-256).
- **Live `xlaunch.work` trust anchor parity (`diff -u` exit `0`):**
  ```text
  untrusted comment: minisign2 public key 83A4AE69D2D44192
  U0ySQdTSaa6kg0x4U3VqLflB2m+WPoO+87k4WLXixkmbBGQMr2ZhXPxN
  ```

### All 22 Release Asset URLs (`HTTP 200`)

```text
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-arm64.dmg
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-arm64.dmg.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-arm64.zip
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-arm64.zip.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-x64.dmg
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-x64.dmg.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-x64.zip
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-x64.zip.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-0.3.0-beta.6.tgz
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-0.3.0-beta.6.tgz.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-linux-arm64
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-linux-arm64.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-linux-x64
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-linux-x64.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-macos-arm64
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-macos-arm64.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-macos-x64
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-macos-x64.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-windows-arm64.exe
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-windows-arm64.exe.minisig
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-windows-x64.exe
HTTP 200 | https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/xlaunch-cli-windows-x64.exe.minisig
```

### `minisign 2.0.1` Verification Across All 6 Native CLI Binaries

Verified in a clean temporary directory against `https://xlaunch.work/xlaunch.pub`:

```text
--- xlaunch-cli-macos-arm64 ---
Signature and comment signature verified
Trusted comment: timestamp:1796870030	file:xlaunch-cli-macos-arm64	hashed
d692f4a868f1d1b7c89ba7b7977bc54558d1f41a7c546bb0638943fe59a5c98a  xlaunch-cli-macos-arm64

--- xlaunch-cli-macos-x64 ---
Signature and comment signature verified
Trusted comment: timestamp:1796870038	file:xlaunch-cli-macos-x64	hashed
510c37444dc390896d2cf9889f051f3df6c4cf4d51957caa2e6a21b34c667ec0  xlaunch-cli-macos-x64

--- xlaunch-cli-linux-arm64 ---
Signature and comment signature verified
Trusted comment: timestamp:1796870012	file:xlaunch-cli-linux-arm64	hashed
b9c8338dd345dc0419b96f603e9aeb808245cf317d7b879d191e19fd7ecb3268  xlaunch-cli-linux-arm64

--- xlaunch-cli-linux-x64 ---
Signature and comment signature verified
Trusted comment: timestamp:1796870021	file:xlaunch-cli-linux-x64	hashed
b7b6b5eaf47ef11e8ca4a202a24947e87f654bbe9f8d2700a5c3f28a0009b0e5  xlaunch-cli-linux-x64

--- xlaunch-cli-windows-arm64.exe ---
Signature and comment signature verified
Trusted comment: timestamp:1796870068	file:xlaunch-cli-windows-arm64.exe	hashed
f3accee612b3823ed26b3105d23eaad2b1c56eac57f3aa0bbdda2e7f5b21ccda  xlaunch-cli-windows-arm64.exe

--- xlaunch-cli-windows-x64.exe ---
Signature and comment signature verified
Trusted comment: timestamp:1796870077	file:xlaunch-cli-windows-x64.exe	hashed
dff73b441e54818d814e86a8580ba04f8bf6f42e1ccb8cf90c2734944e9ffa45  xlaunch-cli-windows-x64.exe
```

### `install.sh` Audit & Isolated Live Test

- Audited `/Users/admin/Desktop/xlaunch-agent-releases/install.sh` (`diff -u` with live `https://xlaunch.work/install.sh` returned exit `0`): fetches `xlaunch.pub` first, resolves `/releases/latest` (`xlaunch-v0.3.0-beta.6`), downloads binary + `.minisig`, runs `minisign -V` before `install -m 0755`.
- Executed isolated test into temp dir (`XLAUNCH_VERSION=xlaunch-v0.3.0-beta.6 XLAUNCH_DIR="$TMP_BIN" sh install.sh`): verified signature, installed into temp dir, and executed `"$TMP_BIN/xlaunch" --version` -> `0.3.0-beta.6`. Confirmed `~/.local/bin/xlaunch` and `/usr/local/bin/xlaunch` timestamps/symlinks remained unchanged.

---

## 3. Website Static, Security, Server & Drift-Guard Verification

- **JS Syntax (`node --check`):** 16/16 files (`site/js/*.js`, `site/runtime-config.js`, `vercel-build.mjs`) OK.
- **`vercel.json`:** Added `/.well-known/xlaunch.pub -> https://raw.githubusercontent.com/Northlatch-Labs-LLC/xlaunch-agent-releases/main/xlaunch.pub`; all 7 header rules (`CSP`, `COOP`, `CORP`, `HSTS`, `Permissions-Policy`, `Cache-Control`) preserved untouched.
- **HTML Security / CSP / Links (`23` HTML files):** `inlineScripts: 0`, `inlineHandlers: 0`, `unsafeTargets: 0`, `internalBroken: 0`.
- **`site/download.html` Asset Count:** `22` unique `0.3.0-beta.6` release links verified.
- **Sitewide Version Grep:** `0` stale version strings outside historical dated entries in `site/changelog.html` (`0.3.0-beta.5`, `0.3.0-beta.4`).
- **Server Test Suite (`cd server && npm test`):** `27 passed, 0 failed` (`4` suites).
- **`vercel-build.mjs` Drift Guard:**
  - Positive run with all `0.3.0-beta.6` env vars exited `0`.
  - Negative run with `XLAUNCH_HARNESS_INSTALL="npm install -g @xlaunch/harness@0.3.0-beta.5"` exited `1` with `Error: runtime-config: downloads are 0.3.0-beta.6 but the install command pins 0.3.0-beta.5; refuse to deploy`.
