#!/bin/bash
set -uo pipefail
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
log=logs/hai-build-loop/INT-004/reviewerD-t009.log
{
  echo "== env =="
  echo "node=$(node --version)"
  echo "chrome=$CHROME_BIN"
  echo "npm_offline=$npm_config_offline"
  echo "sandbox=outbound-IP-denied via sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'"
  echo "== client before =="; shasum -a 256 client.js
  echo "== npm run check =="; npm run check; check_rc=$?; echo "check_rc=$check_rc"
  echo "== npm run build =="; npm run build; build_rc=$?; echo "build_rc=$build_rc"
  echo "== client after build =="; shasum -a 256 client.js
  echo "== npm test =="; npm test; test_rc=$?; echo "npm_test_rc=$test_rc"
  echo "== client after test =="; shasum -a 256 client.js
  exit $((check_rc || build_rc || test_rc))
} > "$log" 2>&1
