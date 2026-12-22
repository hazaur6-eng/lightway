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

# The frontend build defaults to the production ICP gateway.
export BACKEND_HOST="${BACKEND_HOST:-https://icp-api.io}"

echo "Deploying Lightway frontend and Motoko backend to ICP mainnet..."
icp deploy --environment ic frontend backend

echo
echo "Deployment command completed. Canister IDs:"
icp canister settings show --environment ic --id-only frontend
icp canister settings show --environment ic --id-only backend
