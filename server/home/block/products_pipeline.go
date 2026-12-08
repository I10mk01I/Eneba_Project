package block

import (
	"github.com/I10mk01I/Eneba_Project/server/models"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

type ProductItem struct {
	models.Product `bson:",inline"`
	WasCents       int `bson:"wasCents" json:"wasCents"`
}

// WithProducts turns {slug, rank} entries into full, current product data.
func WithProducts() mongo.Pipeline {
	return mongo.Pipeline{
		{{Key: "$sort", Value: bson.M{"rank": 1}}},
		{{Key: "$lookup", Value: bson.M{"from": "products", "localField": "slug", "foreignField": "slug", "as": "p"}}},
		{{Key: "$unwind", Value: "$p"}},
		{{Key: "$replaceRoot", Value: bson.M{"newRoot": bson.M{
			"$mergeObjects": bson.A{"$p", bson.M{"wasCents": "$wasCents"}},
		}}}},
	}
}