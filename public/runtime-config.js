// Service addresses for this site, written by the container when it starts
// (docker/40-runtime-config.sh). This checked-in copy is what `npm run dev` and
// a plain static host serve: it sets nothing, so the app falls back to its
// build-time variables, and with none of those it says it is not connected.
window.__XLAUNCH_CONFIG__ = {};
