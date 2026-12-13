#!/bin/sh
set -eu
body=$(cat <<'EVA_PAYLOAD'
{
  "model": "seedance-2-5-second-line-l",
  "prompt": "Slow push toward a blue mug beside a window. Keep the handle on the right.",
  "seconds": 5,
  "resolution": "720p",
  "aspect_ratio": "16:9"
}
EVA_PAYLOAD
)
if [ "$#" != 1 ] || [ "$1" != "--send" ]; then
  printf '%s\n' "$body"
  exit 0
fi
curl --fail-with-body -sS --max-time 180 'https://api.eveapis.com/v1/videos' \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer ${EVA_API_KEY:?Set EVA_API_KEY}" \
  -H "Idempotency-Key: ${REQUEST_ID:?Set REQUEST_ID}" \
  --data-binary "$body"
