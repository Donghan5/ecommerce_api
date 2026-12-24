#!/bin/bash
# Runs the end-to-end tests with a database, a cache and a Go service of their
# own, on other ports than local development. Everything is removed afterwards.
set -euo pipefail
cd "$(dirname "$0")"

export COMPOSE_PROJECT_NAME=ecommerce_e2e
export POSTGRES_HOST=localhost POSTGRES_PORT=55432
export POSTGRES_USER=e2e POSTGRES_PASSWORD=e2e POSTGRES_DB=e2e
export REDIS_HOST=localhost REDIS_PORT=56379
export GO_PORT=58080 GO_ADDRESS=http://localhost:58080 GIN_MODE=release
export JWT_SECRET=e2e ADMIN_EMAIL=admin@example.com
export GOOGLE_CLIENT_ID=unused GOOGLE_CLIENT_SECRET=unused

WORK_DIR=$(mktemp -d)
GO_LOG="$WORK_DIR/go-service.log"
GO_PID=

cleanup() {
	if [ -n "$GO_PID" ]; then
		kill "$GO_PID" 2>/dev/null || true
	fi
	docker compose down --volumes
	rm -rf "$WORK_DIR"
}
trap cleanup EXIT

wait_for_go_service() {
	for _ in $(seq 30); do
		if curl -s -o /dev/null "$GO_ADDRESS"; then
			return
		fi
		sleep 1
	done
	echo "The Go service did not start:" >&2
	cat "$GO_LOG" >&2
	exit 1
}

docker compose up -d --wait postgres redis
(cd go-service && go build -o "$WORK_DIR/go-service" .)
"$WORK_DIR/go-service" > "$GO_LOG" 2>&1 &
GO_PID=$!
wait_for_go_service

npm run test:e2e
