// Vercel build step: write site/runtime-config.js from environment variables.
//
// The Docker entrypoint (docker/40-runtime-config.sh) does this at container
// start-up; serverless has no container start-up, so the same job runs at
// build time with the same rules: an unset variable leaves that part of the
// site saying it is not connected, and a set-but-malformed value fails the
// build, because a site that starts with a half-written address looks
// healthy and is not.

import { writeFileSync } from 'node:fs';

const env = (name) => process.env[name]?.trim() ?? '';

const check = (name, value, pattern) => {
  if (value && !new RegExp(pattern).test(value)) {
    // The value is never echoed: logs are not a safe place for a mistyped secret.
    throw new Error(`runtime-config: ${name} is set but is not a valid value for it`);
  }
};

const gateway = env('XLAUNCH_GATEWAY_URL');
const billing = env('XLAUNCH_BILLING_URL');
const harness = env('XLAUNCH_HARNESS_URL');
const install = env('XLAUNCH_HARNESS_INSTALL');
const macos = env('XLAUNCH_DOWNLOAD_MACOS');
const macosIntel = env('XLAUNCH_DOWNLOAD_MACOS_INTEL');
const windows = env('XLAUNCH_DOWNLOAD_WINDOWS');
const linux = env('XLAUNCH_DOWNLOAD_LINUX');

check('XLAUNCH_GATEWAY_URL', gateway, '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$');
check('XLAUNCH_BILLING_URL', billing, '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$');
check('XLAUNCH_HARNESS_URL', harness, '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$');
check('XLAUNCH_HARNESS_INSTALL', install, '^[A-Za-z0-9 @/._:=-]+$');
check('XLAUNCH_DOWNLOAD_MACOS', macos, '^https://[A-Za-z0-9._~:/%+-]+$');
check('XLAUNCH_DOWNLOAD_MACOS_INTEL', macosIntel, '^https://[A-Za-z0-9._~:/%+-]+$');
check('XLAUNCH_DOWNLOAD_WINDOWS', windows, '^https://[A-Za-z0-9._~:/%+-]+$');
check('XLAUNCH_DOWNLOAD_LINUX', linux, '^https://[A-Za-z0-9._~:/%+-]+$');

// Drift guard: a download URL and an install command that name different
// versions means the site is about to ship one build as a DMG and another as
// the npm install (this happened: beta.3 DMGs beside a @next install). Refuse
// the deploy rather than publish the mismatch.
const tagOf = (url) => /xlaunch-v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/.exec(url)?.[1] ?? null;
const installVersion = /@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\s|$)/.exec(install)?.[1] ?? null;
const downloadTags = new Set([tagOf(macos), tagOf(macosIntel), tagOf(windows), tagOf(linux)].filter(Boolean));
if (downloadTags.size > 1) {
  throw new Error(`runtime-config: download URLs disagree on version (${[...downloadTags].join(', ')}); refuse to deploy`);
}
const [downloadVersion] = downloadTags;
if (downloadVersion && installVersion && downloadVersion !== installVersion) {
  throw new Error(`runtime-config: downloads are ${downloadVersion} but the install command pins ${installVersion}; refuse to deploy`);
}
if (install && !/@xlaunch\/harness\b/.test(install)) {
  throw new Error('runtime-config: the install command must install @xlaunch/harness (bundle-only publish decision, 2026-10-17)');
}

// Values are spliced into a JavaScript string literal, so only characters that
// cannot end one are admitted — the checks above already ensure it.
const body = `/* Generated at deploy time from the project's environment variables.
   An unset variable leaves that part of the site saying it is not connected. */
window.__XLAUNCH_CONFIG__ = {
  gatewayUrl: "${gateway}",
  billingUrl: "${billing}",
  harnessUrl: "${harness}",
  harnessInstallCommand: "${install}",
  downloads: { macos: "${macos}", macosIntel: "${macosIntel}", windows: "${windows}", linux: "${linux}" }
};
`;

writeFileSync(new URL('./site/runtime-config.js', import.meta.url), body);
console.log(
  `runtime-config: gateway=${gateway || 'unset'} billing=${billing || 'unset'} install=${install ? 'set' : 'unset'} intel=${macosIntel ? 'set' : 'unset'}`,
);
