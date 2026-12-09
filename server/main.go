package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"

	"github.com/I10mk01I/Eneba_Project/server/home/banners"
	"github.com/I10mk01I/Eneba_Project/server/home/bestsellers"
	"github.com/I10mk01I/Eneba_Project/server/home/deals"
)

func main() {
	// Loads .env locally. On Render the variables come from the dashboard.
	_ = godotenv.Load()

	uri := os.Getenv("MONGO_URI")
	if uri == "" {
		log.Fatal("MONGO_URI is not set")
	}

	client, err := mongo.Connect(options.Client().ApplyURI(uri))
	if err != nil {
		log.Fatal(err)
	}

	r := chi.NewRouter()
	r.Use(middleware.Logger, middleware.Recoverer)

	r.Get("/api/health", func(w http.ResponseWriter, req *http.Request) {
		ctx, cancel := context.WithTimeout(req.Context(), 5*time.Second)
		defer cancel()

		status, code := "ok", http.StatusOK
		if err := client.Ping(ctx, nil); err != nil {
			log.Println("mongo ping failed:", err)
			status, code = "unreachable", http.StatusServiceUnavailable
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(code)
		_ = json.NewEncoder(w).Encode(map[string]string{"database": status})
	})

	db := client.Database("eneba")

	if os.Getenv("JWT_SECRET") == "" {
		log.Fatal("JWT_SECRET is not set")
	}
	// The database itself refuses duplicate emails.
	if _, err := db.Collection("users").Indexes().CreateOne(context.Background(), mongo.IndexModel{
		Keys:    bson.D{{Key: "email", Value: 1}},
		Options: options.Index().SetUnique(true),
	}); err != nil {
		log.Fatal(err)
	}

	// One order per user per idempotency key.
	if _, err := db.Collection("orders").Indexes().CreateOne(context.Background(), mongo.IndexModel{
		Keys:    bson.D{{Key: "userEmail", Value: 1}, {Key: "idempotencyKey", Value: 1}},
		Options: options.Index().SetUnique(true),
	}); err != nil {
		log.Fatal(err)
	}

	r.Post("/api/orders", requireAuth(createOrder(db)))
	r.Get("/api/orders", requireAuth(listOrders(db)))

	r.Post("/api/auth/register", register(db))
	r.Post("/api/auth/login", login(db))
	r.Post("/api/auth/logout", logout)
	r.Get("/api/auth/me", requireAuth(me))

	r.Get("/api/products", storeProducts(db))
	r.Get("/api/products/{slug}", getProduct(db))

	r.Get("/api/home/banners", banners.Handler(db))
	r.Get("/api/home/bestsellers", bestsellers.Handler(db))
	r.Get("/api/home/deals", deals.Handler(db))


	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("listening on port", port)
	log.Fatal(http.ListenAndServe(":"+port, r))

}
