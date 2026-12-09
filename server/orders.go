package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/I10mk01I/Eneba_Project/server/models"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type orderItem struct {
	OfferID    bson.ObjectID `bson:"offerId" json:"offerId"`
	Name       string        `bson:"name" json:"name"`
	Seller     string        `bson:"seller" json:"seller"`
	PriceCents int           `bson:"priceCents" json:"priceCents"`
	Key        string        `bson:"key" json:"key"`
}

type order struct {
	ID             bson.ObjectID `bson:"_id" json:"id"`
	UserEmail      string        `bson:"userEmail" json:"-"`
	IdempotencyKey string        `bson:"idempotencyKey" json:"-"`
	Status         string        `bson:"status" json:"status"` // pending, paid or failed
	TotalCents     int           `bson:"totalCents" json:"totalCents"`
	Items          []orderItem   `bson:"items" json:"items"`
	CreatedAt      time.Time     `bson:"createdAt" json:"createdAt"`
}

type orderRequest struct {
	OfferIDs       []string `json:"offerIds"`
	IdempotencyKey string   `json:"idempotencyKey"`
	Payment        string   `json:"payment"` // simulated: "success" or "declined"
}

func createOrder(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		// Keep going even if the browser disconnects, so keys are never left half-reserved.
		ctx := context.WithoutCancel(r.Context())
		email := r.Context().Value(userKey).(string)
		orders, keys := db.Collection("orders"), db.Collection("keys")

		var req orderRequest
		if json.NewDecoder(r.Body).Decode(&req) != nil || len(req.IdempotencyKey) < 8 ||
			len(req.IdempotencyKey) > 64 || len(req.OfferIDs) == 0 || len(req.OfferIDs) > 20 {
			http.Error(w, "Invalid order", http.StatusBadRequest)
			return
		}

		// PRICE: the browser sends only IDs. Names and prices come from our database.
		seen := map[string]bool{}
		items, total := []orderItem{}, 0
		for _, hex := range req.OfferIDs {
			id, err := bson.ObjectIDFromHex(hex)
			if err != nil || seen[hex] {
				http.Error(w, "Invalid cart", http.StatusBadRequest)
				return
			}
			seen[hex] = true
			var offer models.Offer
			var product models.Product
			err = db.Collection("offers").FindOne(ctx, bson.M{"_id": id}).Decode(&offer)
			if err == nil {
				err = db.Collection("products").FindOne(ctx, bson.M{"_id": offer.ProductID}).Decode(&product)
			}
			if errors.Is(err, mongo.ErrNoDocuments) {
				http.Error(w, "An offer in your cart no longer exists", http.StatusBadRequest)
				return
			}
			if err != nil {
				serverError(w, err)
				return
			}
			items = append(items, orderItem{OfferID: id, Name: product.Name, Seller: offer.Seller, PriceCents: offer.PriceCents})
			total += offer.PriceCents
		}

		// ONCE: the unique index rejects a second order with the same idempotency key.
		ord := order{ID: bson.NewObjectID(), UserEmail: email, IdempotencyKey: req.IdempotencyKey,
			Status: "pending", TotalCents: total, Items: items, CreatedAt: time.Now()}
		_, err := orders.InsertOne(ctx, ord)
		if mongo.IsDuplicateKeyError(err) {
			var existing order
			err = orders.FindOne(ctx, bson.M{"userEmail": email, "idempotencyKey": req.IdempotencyKey}).Decode(&existing)
			if err != nil {
				serverError(w, err)
				return
			}
			writeJSON(w, existing) // same answer as the first click
			return
		}
		if err != nil {
			serverError(w, err)
			return
		}

		fail := func(code int, msg string) {
			keys.UpdateMany(ctx, bson.M{"orderId": ord.ID}, bson.M{"$set": bson.M{"orderId": nil}}) // release
			orders.UpdateByID(ctx, ord.ID, bson.M{"$set": bson.M{"status": "failed"}})
			http.Error(w, msg, code)
		}

		// RESERVE: this update is atomic, so two buyers can never get the same key.
		for i := range ord.Items {
			var k models.Key
			err := keys.FindOneAndUpdate(ctx,
				bson.M{"offerId": ord.Items[i].OfferID, "orderId": nil},
				bson.M{"$set": bson.M{"orderId": ord.ID}}).Decode(&k)
			if errors.Is(err, mongo.ErrNoDocuments) {
				fail(http.StatusConflict, "Sorry, "+ord.Items[i].Name+" just sold out")
				return
			}
			if err != nil {
				fail(http.StatusInternalServerError, "internal error")
				return
			}
			ord.Items[i].Key = k.Code
		}

		// PAY: simulated. A real provider would be called here.
		if req.Payment != "success" {
			fail(http.StatusPaymentRequired, "Payment declined. No money was taken.")
			return
		}

		// REVEAL: only now do the keys get saved on the order and returned.
		_, err = orders.UpdateByID(ctx, ord.ID, bson.M{"$set": bson.M{"status": "paid", "items": ord.Items}})
		if err != nil {
			serverError(w, err)
			return
		}
		ord.Status = "paid"
		writeJSON(w, ord)
	}
}

func listOrders(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		email := r.Context().Value(userKey).(string)
		cur, err := db.Collection("orders").Find(r.Context(), bson.M{"userEmail": email},
			options.Find().SetSort(bson.M{"createdAt": -1}))
		if err != nil {
			serverError(w, err)
			return
		}
		result := []order{}
		if err := cur.All(r.Context(), &result); err != nil {
			serverError(w, err)
			return
		}
		writeJSON(w, result)
	}
}