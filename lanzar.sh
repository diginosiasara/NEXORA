#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "Necesitas Python 3.9 o superior"; exit 1; }
exec python3 launcher.py "$@"
