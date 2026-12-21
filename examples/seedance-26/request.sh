#!/bin/sh
set -eu
cat "$(dirname "$0")/request.json"
printf '\n'
