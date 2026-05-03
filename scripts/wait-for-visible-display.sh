#!/usr/bin/env bash
set -euo pipefail

DISPLAY_TO_CHECK="${DISPLAY:-:0}"
export DISPLAY="$DISPLAY_TO_CHECK"
TIMEOUT_SECONDS="${CAMOFOX_DISPLAY_READY_TIMEOUT:-60}"

has_window_manager() {
  pgrep -x xfwm4 >/dev/null 2>&1 \
    || pgrep -x picom >/dev/null 2>&1 \
    || pgrep -x compton >/dev/null 2>&1 \
    || pgrep -x mutter >/dev/null 2>&1 \
    || pgrep -x kwin_x11 >/dev/null 2>&1 \
    || pgrep -x openbox >/dev/null 2>&1
}

for ((i=1; i<=TIMEOUT_SECONDS; i++)); do
  if xdpyinfo -display "$DISPLAY_TO_CHECK" >/dev/null 2>&1 && has_window_manager; then
    echo "Visible display ready on DISPLAY=$DISPLAY_TO_CHECK after ${i}s"
    exit 0
  fi
  sleep 1
done

echo "No visible desktop/window manager on DISPLAY=$DISPLAY_TO_CHECK after ${TIMEOUT_SECONDS}s" >&2
echo "xdpyinfo:" >&2
xdpyinfo -display "$DISPLAY_TO_CHECK" >/dev/null 2>&1 || xdpyinfo -display "$DISPLAY_TO_CHECK" >&2 || true
echo "candidate window manager processes:" >&2
pgrep -af 'xfwm4|picom|compton|mutter|kwin_x11|openbox' >&2 || true
exit 1
