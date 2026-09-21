#!/bin/sh
# Write /runtime-config.js from this container's environment, before nginx
# starts. The official nginx image runs every executable in
# /docker-entrypoint.d in name order.
#
#   XLAUNCH_GATEWAY_URL             the Gateway's public origin
#   XLAUNCH_BILLING_URL             the billing service's public origin
#   XLAUNCH_STRIPE_PUBLISHABLE_KEY  the Stripe publishable key (pk_...)
#   XLAUNCH_HARNESS_INSTALL         the command that installs the harness, once it is published
#   XLAUNCH_DOWNLOAD_MACOS          https address of the macOS desktop app file
#   XLAUNCH_DOWNLOAD_WINDOWS        https address of the Windows desktop app file
#   XLAUNCH_DOWNLOAD_LINUX          https address of the Linux desktop app file
#
# Every variable is optional: an unset one leaves that part of the site saying
# it is not connected. A SET value that is malformed stops the container,
# because a site that starts with a half-written address looks healthy and is
# not.
set -eu

out=/usr/share/nginx/html/runtime-config.js

# The values are spliced into a JavaScript string literal, so only characters
# that cannot end one are admitted. An origin and a publishable key need no
# others.
check() {
  name=$1
  value=$2
  pattern=$3
  if [ -n "$value" ] && ! printf '%s' "$value" | grep -Eq "$pattern"; then
    # The value is never echoed: the commonest mistake is a secret key pasted
    # where the publishable one belongs, and logs are not a safe place for it.
    echo "runtime-config: $name is set but is not a valid value for it" >&2
    exit 1
  fi
}

gateway=${XLAUNCH_GATEWAY_URL:-}
billing=${XLAUNCH_BILLING_URL:-}
stripe=${XLAUNCH_STRIPE_PUBLISHABLE_KEY:-}
install=${XLAUNCH_HARNESS_INSTALL:-}
macos=${XLAUNCH_DOWNLOAD_MACOS:-}
windows=${XLAUNCH_DOWNLOAD_WINDOWS:-}
linux=${XLAUNCH_DOWNLOAD_LINUX:-}

check XLAUNCH_DOWNLOAD_MACOS "$macos" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_DOWNLOAD_WINDOWS "$windows" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_DOWNLOAD_LINUX "$linux" '^https://[A-Za-z0-9._~:/%+-]+$'
check XLAUNCH_GATEWAY_URL "$gateway" '^https?://[A-Za-z0-9._~:/-]+$'
check XLAUNCH_BILLING_URL "$billing" '^https?://[A-Za-z0-9._~:/-]+$'
check XLAUNCH_STRIPE_PUBLISHABLE_KEY "$stripe" '^pk_(test|live)_[A-Za-z0-9]+$'
check XLAUNCH_HARNESS_INSTALL "$install" '^[A-Za-z0-9 @/._:=-]+$'

cat > "$out" <<EOF
window.__XLAUNCH_CONFIG__ = {
  gatewayUrl: "$gateway",
  billingUrl: "$billing",
  stripePublishableKey: "$stripe",
  harnessInstallCommand: "$install",
  downloadMacos: "$macos",
  downloadWindows: "$windows",
  downloadLinux: "$linux"
};
EOF

echo "runtime-config: gateway=${gateway:-unset} billing=${billing:-unset} stripe=$([ -n "$stripe" ] && echo set || echo unset)"
