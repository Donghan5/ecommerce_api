# E-commerce API

The backend of a small shop: users, a catalogue, carts, orders and payments. It consists of two services that share one PostgreSQL database.

- **NestJS** (`src/`) is the public API. It handles logins, checks permissions and input, and runs the order process.
- **Go** (`go-service/`) answers the read-heavy catalogue requests and is the only place that changes the stock. Only NestJS calls it.

```
client ──> NestJS :3000 ──> Go :8080
              │   │           │   │
              │   └── Redis <─┘   │     Redis caches the category tree
              └──── PostgreSQL <──┘
```

## How an order works

1. NestJS saves the order as `pending`, with a copy of the current names and prices.
2. For each item it asks the Go service to decrease the stock. Check and change are a single SQL statement, so two buyers cannot get the same last item.
3. The payment is recorded. The payment provider is a mock that always succeeds after a second.
4. The order becomes `confirmed`. If any step fails, the items go back into the stock and the order is deleted.

Cancelling an order puts its items back, once.

## Setup

Requires Node.js 22, Go 1.23 or newer, and Docker with the Compose plugin.

```bash
./setup.sh     # creates .env, installs packages, starts PostgreSQL and Redis
npm run dev    # starts both services
```

The API listens on http://localhost:3000. Swagger documentation is at http://localhost:3000/api.

To run everything in containers instead, without Node.js or Go on your machine:

```bash
cp .env.example .env
make app       # the first start takes a while
make down
```

### Environment variables

| Variable | Meaning |
|---|---|
| `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database, used by both services |
| `REDIS_HOST`, `REDIS_PORT` | Cache, used by both services |
| `GO_PORT`, `GO_ADDRESS` | Port of the Go service, and where NestJS finds it |
| `JWT_SECRET` | Signs the login tokens. Required. |
| `ADMIN_EMAIL` | Whoever registers with this address becomes an admin |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google login. Placeholders are enough if you do not use it. |

## API

Send the token from the login as `Authorization: Bearer <token>`.

| Request | Access | |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | everyone | Local account; the login returns the token |
| `GET /auth/google` | everyone | Login with Google |
| `GET /user` | admin | All users |
| `GET /user/:id`, `GET /user/:id/addresses` | owner, admin | Profile and addresses |
| `GET /categories`, `GET /categories/:id` | everyone | Category tree, or one category |
| `POST /categories`, `PATCH`/`DELETE /categories/:id` | admin | |
| `GET /products`, `GET /products/:id` | everyone | |
| `POST /products`, `PATCH`/`DELETE /products/:id` | admin | |
| `POST /products/:id/variants` | admin | Something that can be bought, with its stock |
| `POST /carts`, `GET /carts/:id` | everyone | |
| `POST /carts/:id/items`, `DELETE /carts/:id/items/:variantId` | everyone | |
| `POST /order`, `GET /order` | logged in | Place an order, list your orders |
| `GET /order/:id` | owner, admin | |
| `PATCH /order/:id` | owner, admin | Owners can only set `cancelled` |
| `DELETE /order/:id` | admin | |
| `GET /payment` | logged in | Your payments |

`api_test.http` contains sample requests for the REST client of VS Code or JetBrains.

## Tests

```bash
make test                       # end-to-end tests of both services
cd go-service && go test ./...  # unit tests of the Go service
```

The end-to-end tests start their own database, cache and Go service on other ports and remove them afterwards. Your development data is not touched.

## Deployment

`./deploy.sh up` starts the application on one EC2 instance, using the AWS CLI and your credentials. This can cost money. `./deploy.sh down` removes everything again. The current version has only been tested against stubs, not on AWS.

## Limitations

- The database tables are created from the entities at startup (`synchronize: true`). There are no migrations, so this is not ready for production data.
- The Go service has no login of its own. Do not expose its port.
- Placing an order takes its items from the request, not from a cart.
- Addresses can be read, but there is no request to add one.

## Structure

| Path | Content |
|---|---|
| `src/auth/` | Login strategies, access rules (`LoggedIn`, `AdminOnly`) |
| `src/users/`, `src/category/`, `src/product/`, `src/cart/`, `src/order/`, `src/payment/` | One module per topic: controller, service, entities, input checks |
| `src/go-service/`, `src/redis/` | Connections to the Go service and to Redis |
| `go-service/` | Go service: `category/`, `inventory/`, `product/` |
| `test/` | End-to-end tests |

Based on the [e-commerce API project](https://roadmap.sh/projects/ecommerce-api) of roadmap.sh.
