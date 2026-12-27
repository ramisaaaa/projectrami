#!/bin/zsh
# Launch only missing services. Leave any existing studio processes untouched.
set -eu
cd "$(dirname "$0")"
children=()
stop_studio() {
  for child in "${children[@]}"; do
    kill "$child" 2>/dev/null || true
  done
}
trap stop_studio EXIT
trap 'exit 130' INT TERM
if ! curl -fsS --max-time 4 http://127.0.0.1:8000/api/photo-edit | grep -q available; then
  HF_HUB_OFFLINE=1 ml/.venv/bin/python backend/server.py &
  children+=($!)
fi
if ! curl -fsS --max-time 4 http://localhost:5173/ | grep -q 'Bedroom studio'; then
  (cd frontend && exec node node_modules/vite/bin/vite.js --strictPort --port 5173) &
  children+=($!)
fi
for attempt in {1..30}; do
  if curl -fsS --max-time 3 http://localhost:5173/api/photo-edit 2>/dev/null | grep -q available; then
    print 'Bedroom studio ready at http://localhost:5173/#studio'
    if [[ "${1:-}" != '--check' ]]; then
      open 'http://localhost:5173/#studio'
      if (( ${#children[@]} )); then
        print 'Leave this window open. Press Control-C to stop the services started here.'
        wait
      fi
    fi
    exit 0
  fi
  sleep 1
done
print -u2 'The local studio did not respond. Check the logs above and ports 8000 and 5173.'
exit 1
