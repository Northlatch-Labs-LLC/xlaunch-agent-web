/* Written by the container at start-up from its own environment; this copy
   holds the production values so the files also work served as they are.
   downloads: one https URL per platform, each optional; macosIntel is the
   Intel build alongside the Apple-silicon macos one. */
window.__XLAUNCH_CONFIG__ = {
  gatewayUrl: "https://gateway.xlaunch.work",
  billingUrl: "",
  harnessUrl: "",
  harnessInstallCommand: "npm install -g @xlaunch/harness@0.3.0-beta.6",
  downloads: {
    macos: "https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-arm64.dmg",
    macosIntel: "https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-mac-x64.dmg",
    windows: "https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-win-x64.exe",
    linux: "https://github.com/Northlatch-Labs-LLC/xlaunch-agent-releases/releases/download/xlaunch-v0.3.0-beta.6/Xlaunch-0.3.0-beta.6-linux-x86_64.AppImage"
  }
};
