#!/bin/sh
# Release build with the anonymous usage statistics configured.
#
# Reads TELEMETRY_ENDPOINT, TELEMETRY_KEY and TELEMETRY_KID from the
# environment (GitHub Actions secrets of the same names, or exported from a
# local file kept outside the repository), checks their shape, passes them to
# Flutter through a private temporary file and removes it afterwards. A value
# is never printed, never put on a command line and never written under the
# repository, so it cannot reach a process list or a log.
#
#   TELEMETRY_ENDPOINT  base URL, https only, no path: https://telemetry.runlumi.app
#   TELEMETRY_KEY       ingestion key, base64url, 43 characters (32 bytes)
#   TELEMETRY_KID       key id, 1 to 32 of A-Z a-z 0-9 _ - (optional, default v1)
#
# Usage: sh scripts/build_release.sh <appbundle|apk|ios> [flutter build args]
#   sh scripts/build_release.sh appbundle --flavor production
#   sh scripts/build_release.sh ios --no-codesign --config-only
#
# Without an endpoint and a key this stops. A build that deliberately has no
# usage statistics (and shows no switch) needs ALLOW_NO_TELEMETRY=1.
set -eu
umask 077

target=${1:?Say what to build: appbundle, apk or ios}
shift
case "$target" in
  appbundle | apk | ios) ;;
  *) echo "Unknown build target: $target" >&2; exit 2 ;;
esac

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
endpoint=${TELEMETRY_ENDPOINT-}
key=${TELEMETRY_KEY-}
kid=${TELEMETRY_KID:-v1}

if [ -z "$endpoint" ] && [ -z "$key" ]; then
  if [ "${ALLOW_NO_TELEMETRY-}" = 1 ]; then
    echo "Building without usage statistics (ALLOW_NO_TELEMETRY=1)." >&2
    cd "$root" && exec flutter build "$target" --release "$@"
  fi
  echo "TELEMETRY_ENDPOINT and TELEMETRY_KEY are not set. Set them, or set ALLOW_NO_TELEMETRY=1." >&2
  exit 2
fi

fail() { echo "$1" >&2; exit 2; }
case "$endpoint" in
  https://*) ;;
  *) fail "TELEMETRY_ENDPOINT must be an https:// base URL." ;;
esac
case "$endpoint" in
  *[!A-Za-z0-9.:/_-]*) fail "TELEMETRY_ENDPOINT has characters a base URL does not need." ;;
esac
case "$key" in
  *[!A-Za-z0-9_-]* | "") fail "TELEMETRY_KEY must be base64url (A-Z a-z 0-9 - _)." ;;
esac
[ "${#key}" -eq 43 ] || fail "TELEMETRY_KEY must be 43 characters (a 32 byte key)."
case "$kid" in
  *[!A-Za-z0-9_-]* | "") fail "TELEMETRY_KID may use only A-Z a-z 0-9 - _." ;;
esac
[ "${#kid}" -le 32 ] || fail "TELEMETRY_KID is at most 32 characters."

defines=$(mktemp "${TMPDIR:-/tmp}/telemetry-defines.XXXXXX")
trap 'rm -f "$defines"' EXIT INT TERM HUP
printf '{"TELEMETRY_ENDPOINT":"%s","TELEMETRY_KEY":"%s","TELEMETRY_KID":"%s"}\n' \
  "$endpoint" "$key" "$kid" > "$defines"

cd "$root"
flutter build "$target" --release --dart-define-from-file="$defines" "$@"
