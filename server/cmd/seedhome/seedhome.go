package main

import (
	"context"
	"log"
	"os"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

// Seeds only the homepage collections, so the search index stays intact.
func main() {
	_ = godotenv.Load()
	ctx := context.Background()
	client, err := mongo.Connect(options.Client().ApplyURI(os.Getenv("MONGO_URI")))
	if err != nil {
		log.Fatal(err)
	}
	db := client.Database("eneba")

	data := map[string][]any{
		"banners": {bson.M{"rank": 1, "title": "Your next game, for less",
			"subtitle": "Compare offers from several sellers", "link": "/store?sort=price_asc"}},
	}
	for i, slug := range []string{"elden-ring-steam", "cyberpunk-2077-steam", "hades-steam", "stardew-valley-steam"} {
		data["bestsellers"] = append(data["bestsellers"], bson.M{"rank": i, "slug": slug})
	}
	for i, slug := range []string{"hogwarts-legacy-steam", "diablo-iv-steam", "cuphead-xbox", "the-witcher-3-playstation"} {
		var p struct {
			Price int `bson:"minPriceCents"`
		}
		if err := db.Collection("products").FindOne(ctx, bson.M{"slug": slug}).Decode(&p); err != nil {
			log.Fatal(slug, ": ", err)
		}
		data["deals"] = append(data["deals"], bson.M{"rank": i, "slug": slug, "wasCents": p.Price * 13 / 10})
	}

	for name, docs := range data {
		if err := db.Collection(name).Drop(ctx); err != nil {
			log.Fatal(err)
		}
		if _, err := db.Collection(name).InsertMany(ctx, docs); err != nil {
			log.Fatal(err)
		}
		log.Println("seeded", name)
	}
}