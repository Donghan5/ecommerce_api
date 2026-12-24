.PHONY: up app down test

# PostgreSQL and Redis; then start the services with "npm run dev"
up: .env
	docker compose up -d --wait

# Everything in containers
app: .env
	docker compose --profile app up -d

down:
	docker compose --profile app down

test:
	./run_e2e_tests.sh

.env:
	@echo "Create .env first: cp .env.example .env"
	@exit 1
