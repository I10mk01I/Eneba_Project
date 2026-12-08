package banners

import (
	"net/http"

	"github.com/I10mk01I/Eneba_Project/server/home/block"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

type Banner struct {
	Title    string `bson:"title" json:"title"`
	Subtitle string `bson:"subtitle" json:"subtitle"`
	Link     string `bson:"link" json:"link"`
}

func Handler(db *mongo.Database) http.HandlerFunc {
	return block.Serve[Banner](db.Collection("banners"), "Featured",
		mongo.Pipeline{{{Key: "$sort", Value: bson.M{"rank": 1}}}})
}