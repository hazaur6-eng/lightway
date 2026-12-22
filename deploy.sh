#!/bin/bash
set -euo pipefail

# Local replica uses its own gateway. Production defaults to the public ICP API.
export BACKEND_HOST="http://localhost:8081"

cleanup() {
  icp network stop
}
trap cleanup EXIT INT TERM

icp network start -d
icp canister create --environment local frontend
icp canister create --environment local backend

export BACKEND_CANISTER_ID="$(icp canister settings show --environment local --id-only backend)"
export STORAGE_GATEWAY_URL="http://localhost:6188"
export II_URL="http://rdmx6-jaaaa-aaaaa-aaadq-cai.localhost:8000"

icp deploy --environment local frontend backend

echo "Local deployment is ready. Press Ctrl+C to stop."
while true; do
  sleep 2
done
