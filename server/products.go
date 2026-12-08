package main

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"

	"github.com/I10mk01I/Eneba_Project/server/models"
	"github.com/go-chi/chi/v5"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func writeJSON(w http.ResponseWriter, data any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(data)
}

func serverError(w http.ResponseWriter, err error) {
	log.Println(err)
	http.Error(w, "internal error", http.StatusInternalServerError)
}

func listProducts(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		cur, err := db.Collection("products").Find(r.Context(), bson.M{},
			options.Find().SetSort(bson.M{"name": 1}).SetLimit(60))
		if err != nil {
			serverError(w, err)
			return
		}
		products := []models.Product{}
		if err := cur.All(r.Context(), &products); err != nil {
			serverError(w, err)
			return
		}
		writeJSON(w, products)
	}
}

func getProduct(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var product models.Product
		err := db.Collection("products").
			FindOne(r.Context(), bson.M{"slug": chi.URLParam(r, "slug")}).Decode(&product)
		if errors.Is(err, mongo.ErrNoDocuments) {
			http.Error(w, "product not found", http.StatusNotFound)
			return
		}
		if err != nil {
			serverError(w, err)
			return
		}
		cur, err := db.Collection("offers").Find(r.Context(), bson.M{"productId": product.ID},
			options.Find().SetSort(bson.M{"priceCents": 1}))
		if err != nil {
			serverError(w, err)
			return
		}
		offers := []models.Offer{}
		if err := cur.All(r.Context(), &offers); err != nil {
			serverError(w, err)
			return
		}
		writeJSON(w, map[string]any{"product": product, "offers": offers})
	}
}