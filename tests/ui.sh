#!/bin/bash
set -eu
d=$(mktemp -d)
export TEST_KEY=$d/private.pem TEST_CERT=$d/cert.pem
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=localhost' -keyout "$TEST_KEY" -out "$TEST_CERT" 2>/dev/null
node tests/local.mjs & p=$!
trap 'kill "$p"; rm -f "$TEST_KEY" "$TEST_CERT"; rmdir "$d"' EXIT
sleep 1
python tests/ui.py
