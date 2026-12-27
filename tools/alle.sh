#!/bin/sh
# tools/alle.sh <chromium> name ... : Testreihen, höchstens zwei gleichzeitig, Protokolle in /tmp/ar/l_<name>
# Vorher: mkdir -p /tmp/ar; uv run --no-project python -m http.server 8301 --bind 127.0.0.1 &
cd "$(dirname "$0")/.." || exit 1; mkdir -p /tmp/ar; export CH="$1"; shift
printf '%s\n' "$@" | xargs -P2 -I{} sh -c 'timeout 580 uv run --no-project --with playwright python tools/test_{}.py "$CH" http://127.0.0.1:8301/ /tmp/ar > /tmp/ar/l_{} 2>&1; echo "{} exit $?"'
