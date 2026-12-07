#!/bin/sh
# Write /runtime-config.js and the security headers from this container's
# environment, before nginx starts. The official nginx image runs every
# executable in /docker-entrypoint.d in name order.
#
#   XLAUNCH_GATEWAY_URL        the Gateway's public origin
#   XLAUNCH_BILLING_URL        the billing service's public origin
#   XLAUNCH_HARNESS_URL        the hosted harness's public origin, for one-click sign-in
#   XLAUNCH_HARNESS_INSTALL    the command that installs the harness, once it is published
#   XLAUNCH_DOWNLOAD_MACOS        https address of the Apple-silicon macOS desktop app file
#   XLAUNCH_DOWNLOAD_MACOS_INTEL  https address of the Intel macOS desktop app file
#   XLAUNCH_DOWNLOAD_WINDOWS      https address of the Windows desktop app file
#   XLAUNCH_DOWNLOAD_LINUX        https address of the Linux desktop app file
#
# Every variable is optional: an unset one leaves that part of the site saying
# it is not connected. A SET value that is malformed stops the container,
# because a site that starts with a half-written address looks healthy and is
# not.
set -eu

out=/usr/share/nginx/html/runtime-config.js
headers=/etc/nginx/xlaunch/security-headers.conf

# The values are spliced into a JavaScript string literal and an nginx quoted
# string, so only characters that can end neither are admitted.
check() {
  name=$1
  value=$2
  pattern=$3
  if [ -n "$value" ] && ! printf '%s' "$value" | grep -Eq "$pattern"; then
    # The value is never echoed: logs are not a safe place for a mistyped secret.
    echo "runtime-config: $name is set but is not a valid value for it" >&2
    exit 1
  fi
}

gateway=${XLAUNCH_GATEWAY_URL:-}
billing=${XLAUNCH_BILLING_URL:-}
harness=${XLAUNCH_HARNESS_URL:-}
install=${XLAUNCH_HARNESS_INSTALL:-}
macos=${XLAUNCH_DOWNLOAD_MACOS:-}
macos_intel=${XLAUNCH_DOWNLOAD_MACOS_INTEL:-}
windows=${XLAUNCH_DOWNLOAD_WINDOWS:-}
linux=${XLAUNCH_DOWNLOAD_LINUX:-}

check XLAUNCH_GATEWAY_URL "$gateway" '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$'
check XLAUNCH_BILLING_URL "$billing" '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$'
check XLAUNCH_HARNESS_URL "$harness" '^(https://[A-Za-z0-9._~:/-]+|http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[A-Za-z0-9._~:/-]*)?)$'
check XLAUNCH_HARNESS_INSTALL "$install" '^[A-Za-z0-9 @/._:=-]+$'
check XLAUNCH_DOWNLOAD_MACOS "$macos" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_DOWNLOAD_MACOS_INTEL "$macos_intel" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_DOWNLOAD_WINDOWS "$windows" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_DOWNLOAD_LINUX "$linux" '^https://[A-Za-z0-9._~:/%+-]+$'

cat > "$out" <<JS
window.__XLAUNCH_CONFIG__ = {
  gatewayUrl: "$gateway",
  billingUrl: "$billing",
  harnessUrl: "$harness",
  harnessInstallCommand: "$install",
  downloads: { macos: "$macos", macosIntel: "$macos_intel", windows: "$windows", linux: "$linux" }
};
JS

# The page may talk to itself and to the two services it was given, and to
# nothing else. Card entry happens on Stripe's own page, which is a navigation
# and needs no entry here.
origin_of() { printf '%s' "$1" | sed -E 's#^(https?://[^/]+).*$#\1#'; }
connect="'self'"
[ -n "$gateway" ] && connect="$connect $(origin_of "$gateway")"
[ -n "$billing" ] && connect="$connect $(origin_of "$billing")"

cat > "$headers" <<CONF
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src $connect; manifest-src 'self'; worker-src 'none'; form-action 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Resource-Policy "same-site" always;
add_header Origin-Agent-Cluster "?1" always;
add_header X-Permitted-Cross-Domain-Policies "none" always;
add_header X-DNS-Prefetch-Control "off" always;
add_header X-Download-Options "noopen" always;
CONF

echo "runtime-config: gateway=${gateway:-unset} billing=${billing:-unset} install=$([ -n "$install" ] && echo set || echo unset) intel=$([ -n "$macos_intel" ] && echo set || echo unset)"
