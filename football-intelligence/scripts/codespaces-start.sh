#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
LOG_FILE="${TMPDIR:-/tmp}/football-intelligence-codespaces-start.log"

{
  echo "[$(date -Is)] Starting Football Intelligence services from $ROOT"

  # Docker-in-Docker can take a short while to become available after attach.
  for attempt in $(seq 1 60); do
    if docker info >/dev/null 2>&1; then
      break
    fi
    if [ "$attempt" -eq 60 ]; then
      echo "Docker daemon did not become ready after 120 seconds."
      exit 1
    fi
    sleep 2
  done

  docker compose up -d --build
  docker compose ps

  # Wait for the web service to answer before reporting success.
  for attempt in $(seq 1 60); do
    if curl -fsS http://localhost:3000 >/dev/null 2>&1; then
      echo "[$(date -Is)] Football Intelligence is responding on port 3000."
      exit 0
    fi
    sleep 2
  done

  echo "Web did not respond on port 3000. Recent service logs:"
  docker compose logs --tail=100 --no-color
  exit 1
} 2>&1 | tee -a "$LOG_FILE"
