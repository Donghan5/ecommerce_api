#!/bin/bash
# Prepares local development. Run it once, then use "npm run dev".
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
	cp .env.example .env
	echo "Created .env from .env.example. Set JWT_SECRET before you share the server."
fi

npm install
docker compose up -d --wait
echo "PostgreSQL and Redis are running. Start both services with: npm run dev"
