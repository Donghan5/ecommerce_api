// The Go service answers the read-heavy catalogue requests and is the only
// place that changes the stock. The NestJS application calls it over HTTP.
package main

import (
	"context"
	"database/sql"
	"log"
	"net"
	"net/url"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"github.com/redis/go-redis/v9"

	"ecommerce_api/category"
	"ecommerce_api/inventory"
	"ecommerce_api/product"
)

const databaseTimeout = 20 * time.Second

func main() {
	db, err := connectDatabase()
	if err != nil {
		log.Fatal("Could not connect to the database: ", err)
	}
	defer db.Close()

	cache := redis.NewClient(&redis.Options{
		Addr: net.JoinHostPort(envOr("REDIS_HOST", "localhost"), envOr("REDIS_PORT", "6379")),
	})
	defer cache.Close()

	router := gin.Default()
	product.NewHandler(product.NewService(db)).Register(router)
	category.NewHandler(category.NewService(db, cache)).Register(router)
	inventory.NewHandler(inventory.NewService(db)).Register(router)

	log.Fatal(router.Run(":" + envOr("GO_PORT", "8080")))
}

func envOr(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}

// connectDatabase retries for a while, because the database may still be starting.
func connectDatabase() (*sql.DB, error) {
	address := url.URL{
		Scheme:   "postgres",
		User:     url.UserPassword(os.Getenv("POSTGRES_USER"), os.Getenv("POSTGRES_PASSWORD")),
		Host:     net.JoinHostPort(envOr("POSTGRES_HOST", "localhost"), envOr("POSTGRES_PORT", "5432")),
		Path:     os.Getenv("POSTGRES_DB"),
		RawQuery: "sslmode=disable",
	}
	db, err := sql.Open("postgres", address.String())
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(context.Background(), databaseTimeout)
	defer cancel()
	for {
		err = db.PingContext(ctx)
		if err == nil {
			return db, nil
		}
		if ctx.Err() != nil {
			db.Close()
			return nil, err
		}
		log.Println("Waiting for the database:", err)
		time.Sleep(time.Second)
	}
}
