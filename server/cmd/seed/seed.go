package main

// Fills the database with sample data

import (
	"context"
	"crypto/rand"
	"log"
	mrand "math/rand/v2"
	"net/url"
	"os"
	"strings"

	"github.com/I10mk01I/Eneba_Project/server/models"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func main() {
	_ = godotenv.Load()
	ctx := context.Background()
	client, err := mongo.Connect(options.Client().ApplyURI(os.Getenv("MONGO_URI")))
	if err != nil {
		log.Fatal(err)
	}
	db := client.Database("eneba")

	games := []string{"Elden Ring", "Cyberpunk 2077", "Hogwarts Legacy", "Baldur's Gate 3",
		"Red Dead Redemption 2", "The Witcher 3", "Stardew Valley", "Hades", "Hollow Knight",
		"Resident Evil 4", "Forza Horizon 5", "EA Sports FC 25", "Diablo IV", "Sekiro",
		"It Takes Two", "Terraria", "Cuphead"}
	platforms := []string{"Steam", "Xbox", "PlayStation"}
	sellers := []string{"KeyHouse", "GameVault", "PixelDeals", "NordKeys"}

	var products, offers, keys []any
	for _, game := range games {
		for _, platform := range platforms {
			name := game + " (" + platform + ")"
			slug := strings.NewReplacer(" ", "-", "(", "", ")", "", "'", "").Replace(strings.ToLower(name))
			p := models.Product{
				ID: bson.NewObjectID(), Slug: slug, Name: name, Platform: platform,
				Region:      []string{"Global", "Europe"}[mrand.IntN(2)],
				Description: "Digital key for " + game + " on " + platform + ".",
				ImageURL:    "https://cdn.myonlinestore.eu/941eb4b5-6be1-11e9-a722-44a8421b9960/image/cache/full/7311dc63bebeaa6a9cd74e4a54a41d40b2e4e0bb.jpg?20261207091331" + url.QueryEscape(game),
			}
			base := 999 + mrand.IntN(4000)
			for i, seller := range sellers[:2+mrand.IntN(3)] {
				o := models.Offer{
					ID: bson.NewObjectID(), ProductID: p.ID, Seller: seller,
					SellerRating: float64(40+mrand.IntN(11)) / 10,
					PriceCents:   base + mrand.IntN(800),
				}
				if i == 0 || o.PriceCents < p.MinPriceCents {
					p.MinPriceCents = o.PriceCents
				}
				offers = append(offers, o)
				for range 5 {
					keys = append(keys, models.Key{ID: bson.NewObjectID(), OfferID: o.ID, Code: rand.Text()[:15]})
				}
			}
			products = append(products, p)
		}
	}

	for name, docs := range map[string][]any{"products": products, "offers": offers, "keys": keys} {
		if err := db.Collection(name).Drop(ctx); err != nil {
			log.Fatal(err)
		}
		if _, err := db.Collection(name).InsertMany(ctx, docs); err != nil {
			log.Fatal(err)
		}
		log.Printf("inserted %d %s", len(docs), name)
	}
}