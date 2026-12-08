package bestsellers

import (
	"net/http"

	"github.com/I10mk01I/Eneba_Project/server/home/block"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func Handler(db *mongo.Database) http.HandlerFunc {
	return block.Serve[block.ProductItem](db.Collection("bestsellers"), "Best sellers", block.WithProducts())
}