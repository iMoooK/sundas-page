#!/bin/zsh
cd "${0:A:h}" || exit 1
address=http://127.0.0.1:18680/
if ! curl -fsS "$address" 2>/dev/null | grep -q '三站访问与引流'; then
  nodeBin=$(command -v node || true)
  if [[ -z "$nodeBin" ]]; then nodeBin="$HOME/.nvm/versions/node/v24.11.1/bin/node"; fi
  "$nodeBin" server.mjs &
  pid=$!
  trap 'kill "$pid" 2>/dev/null' EXIT
  sleep 1
  kill -0 "$pid" || exit 1
  open "$address"
  wait "$pid"
else
  open "$address"
fi
