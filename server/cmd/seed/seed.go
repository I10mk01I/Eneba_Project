package main

// Fills the database with sample data

import (
	"context"
	"crypto/rand"
	"log"
	mrand "math/rand/v2"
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

	type game struct{
		Name string
		Image string
	}
	games := []game{
		{Name:"Elden Ring",	Image: "elden_ring.jpg"},
		{Name:"Cyberpunk 2077", Image: "cyberpunk_2077.jpg"}, 
		{Name:"Hogwarts Legacy", Image: "hogwarts_legacy.jpg"}, 
		{Name:"Baldur's Gate 3", Image: "baldurs_gate_3.jpg"},
		{Name:"Red Dead Redemption 2", Image: "red_dead_redemption_2.jpg"}, 
		{Name:"The Witcher 3", Image: "the_witcher_3.jpg"}, 
		{Name:"Stardew Valley", Image: "stardew_valley.jpg"}, 
		{Name:"Hades", Image: "hades.jpg"}, 
		{Name:"Hollow Knight", Image: "hollow_knight.jpg"},
		{Name:"Resident Evil 4", Image: "resident_evil_4.jpg"}, 
		{Name:"Forza Horizon 5", Image: "forza_horizon_5.jpg"}, 
		{Name:"EA Sports FC 25", Image: "ea_sports_fc_25.jpg"}, 
		{Name:"Diablo IV", Image: "diablo_iv.jpg"},
		{Name:"Sekiro", Image: "sekiro.jpg"},
		{Name:"It Takes Two", Image: "it_takes_two.jpg"}, 
		{Name:"Terraria", Image: "terraria.jpg"},
		{Name:"Cuphead", Image: "cuphead.jpg"},
	}
	platforms := []string{"Steam", "Xbox", "PlayStation"}
	sellers := []string{"KeyHouse", "GameVault", "PixelDeals", "NordKeys"}

	var products, offers, keys []any
	for _, game := range games {
		for _, platform := range platforms {
			name := game.Name + " (" + platform + ")"
			slug := strings.NewReplacer(" ", "-", "(", "", ")", "", "'", "").Replace(strings.ToLower(name))
			p := models.Product{
				ID: bson.NewObjectID(), Slug: slug, Name: name, Platform: platform,
				Region:      []string{"Global", "Europe"}[mrand.IntN(2)],
				Description: "Digital key for " + game.Name + " on " + platform + ".",
				ImageURL:    "/game_images_3x4/" + game.Image,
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