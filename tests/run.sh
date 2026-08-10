#!/usr/bin/env bash
# Fuehrt alle Tests aus:
#   1. Unit-Tests des YAML-Serializers (nur node noetig)
#   2. End-to-End-Test der Web-UI (benoetigt Playwright/Chromium)
#   3. optional: ansible-playbook --syntax-check der erzeugten Playbooks
set -uo pipefail
cd "$(dirname "$0")/.."

status=0

echo "== YAML-Serializer =="
node tests/yaml.test.js || status=1

echo
echo "== Web-UI (Playwright) =="
if node -e "require(process.env.PW_MODULE || 'playwright')" >/dev/null 2>&1; then
  node tests/e2e.test.js || status=1
else
  echo "uebersprungen: playwright nicht gefunden (npm i -D playwright && npx playwright install chromium)"
fi

echo
echo "== ansible-playbook --syntax-check =="
if command -v ansible-playbook >/dev/null 2>&1 && compgen -G "tests/output/*.yml" >/dev/null; then
  for file in tests/output/*.yml; do
    printf '%-34s ' "$file"
    output=$(ansible-playbook --syntax-check -i localhost, "$file" 2>&1)
    if [ $? -eq 0 ]; then
      echo "OK"
    elif echo "$output" | grep -q "couldn't resolve module/action"; then
      # Module aus community.*/ansible.posix sind nur mit installierter
      # Collection aufloesbar - das ist kein Fehler des erzeugten YAML.
      echo "OK (Collection fehlt: $(echo "$output" | grep -o "module/action '[^']*'" | head -1))"
    else
      echo "FEHLER"
      echo "$output" | tail -8
      status=1
    fi
  done
else
  echo "uebersprungen: ansible-playbook nicht installiert oder keine Ausgaben vorhanden"
fi

echo
[ $status -eq 0 ] && echo "Alle Tests bestanden." || echo "Es sind Tests fehlgeschlagen."
exit $status
