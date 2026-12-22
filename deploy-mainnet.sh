#!/bin/bash
set -euo pipefail

if ! command -v icp >/dev/null 2>&1; then
  echo "Error: icp-cli is not installed." >&2
  exit 1
fi

if ! icp identity principal >/dev/null 2>&1; then
  echo "Error: configure an ICP mainnet identity first (icp identity)." >&2
  exit 1
fi

# Reuse mapped canisters; create them only on the first deployment.
if ! icp canister settings show --environment ic --id-only backend >/dev/null 2>&1; then
  echo "Creating the Lightway backend canister on ICP mainnet..."
  icp canister create --environment ic backend
fi

if ! icp canister settings show --environment ic --id-only frontend >/dev/null 2>&1; then
  echo "Creating the Lightway frontend canister on ICP mainnet..."
  icp canister create --environment ic frontend
fi

export BACKEND_CANISTER_ID="$(icp canister settings show --environment ic --id-only backend)"
export BACKEND_HOST="${BACKEND_HOST:-https://icp-api.io}"

echo "Deploying Lightway frontend and Motoko backend to ICP mainnet..."
icp deploy --environment ic frontend backend

echo
echo "Deployment command completed. Canister IDs:"
printf 'Frontend: %s\n' "$(icp canister settings show --environment ic --id-only frontend)"
printf 'Backend:  %s\n' "$(icp canister settings show --environment ic --id-only backend)"
