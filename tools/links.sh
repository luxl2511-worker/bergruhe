#!/usr/bin/env bash
# Prüft alle Adressen in der App: tools/links.sh
cd "$(dirname "$0")/.." && { grep -ohE "https://[^'\"\` <>\\\\]+" src/inhalt.js src/orte.js; jq -r '.[]|.q,.lu' daten/fotos.json; } | grep -v '\${' | sort -u |
xargs -P 10 -d '\n' -I{} sh -c 'c=$(curl -sL -m 25 -A "Mozilla/5.0" -o /dev/null -w "%{http_code}" "$1"); [ "$c" = 200 ] || echo "$c $1"' _ {}
echo "geprüft: $({ grep -ohE "https://[^'\"\` <>\\\\]+" src/inhalt.js src/orte.js; jq -r '.[]|.q,.lu' daten/fotos.json; } | grep -v '\${' | sort -u | wc -l)"
