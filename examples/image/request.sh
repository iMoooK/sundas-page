#!/bin/sh
set -eu
body=$(cat <<'EVA_PAYLOAD'
{
  "model": "gpt-image-2-fast",
  "prompt": "Blue ceramic mug on a white background, handle facing right, no text.",
  "size": "1024x1024",
  "n": 1
}
EVA_PAYLOAD
)
if [ "$#" != 1 ] || [ "$1" != "--send" ]; then
  printf '%s\n' "$body"
  exit 0
fi
curl --fail-with-body -sS --max-time 180 'https://api.eveapis.com/v1/images/generations' \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer ${EVA_API_KEY:?Set EVA_API_KEY}" \
  --data-binary "$body"
