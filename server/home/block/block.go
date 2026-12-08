// Package block holds the code every homepage block shares.
package block

import (
	"encoding/json"
	"log"
	"net/http"

	"go.mongodb.org/mongo-driver/v2/mongo"
)

// Serve runs a query and returns {"title": ..., "items": [...]}.
func Serve[T any](coll *mongo.Collection, title string, pipeline mongo.Pipeline) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		items := []T{}
		cur, err := coll.Aggregate(r.Context(), pipeline)
		if err == nil {
			err = cur.All(r.Context(), &items)
		}
		if err != nil {
			log.Println(err)
			http.Error(w, "internal error", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"title": title, "items": items})
	}
}