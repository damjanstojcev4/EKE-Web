#!/usr/bin/env bash
# Verify the legacy entry points terminate before executing any operational command.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
for workflow in backend.yaml frontend.yaml nextjs-staging.yml; do
  [[ ! -e "$root/.github/workflows/$workflow" ]]
done
for entry in legacy-production-backend.sh staging/deploy.sh; do
  script="$root/deploy/$entry"
  [[ $(sed -n '2p' "$script") == 'set -euo pipefail' ]]
  [[ $(sed -n '3p' "$script") =~ ^echo\ \'Retired\ [[:alnum:]\ .-]+\'\ \>\&2$ ]]
  [[ $(sed -n '4p' "$script") == 'exit 1' && $(wc -l < "$script") == 4 ]]
  status=0
  bash "$script" || status=$?
  [[ "$status" == 1 ]]
done
echo 'Legacy deployment workflows are absent and both retired scripts exit without side effects.'
