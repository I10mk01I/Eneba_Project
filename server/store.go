package main

import (
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/I10mk01I/Eneba_Project/server/models"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

const pageSize = 12

// GET /api/products?q=&platform=&region=&min=&max=&sort=&page=
func storeProducts(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		params := r.URL.Query()
		q := strings.TrimSpace(params.Get("q"))
		pipeline := mongo.Pipeline{}

		// 1. Search. Atlas requires $search to be the first stage.
		if q != "" {
			fuzzy := bson.M{"maxEdits": 1} // allows one typo per word
			pipeline = append(pipeline, bson.D{{Key: "$search", Value: bson.M{
				"index": "default",
				"compound": bson.M{
					"should": bson.A{
						bson.M{"autocomplete": bson.M{"query": q, "path": "name", "fuzzy": fuzzy}},
						bson.M{"text": bson.M{"query": q, "path": "name", "fuzzy": fuzzy}},
					},
					"minimumShouldMatch": 1,
				},
			}}})
		}

		// 2. Filters.
		filter := bson.M{}
		for _, field := range []string{"platform", "region"} {
			if v := params.Get(field); v != "" {
				filter[field] = v
			}
		}
		price := bson.M{}
		for name, op := range map[string]string{"min": "$gte", "max": "$lte"} {
			if v, err := strconv.ParseFloat(params.Get(name), 64); err == nil {
				price[op] = int(math.Round(v * 100)) // euros to cents
			}
		}
		if len(price) > 0 {
			filter["minPriceCents"] = price
		}
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: filter}})

		// 3. Sort. A search with no chosen sort keeps best matches first.
		sorts := map[string]bson.D{
			"name":       {{Key: "name", Value: 1}, {Key: "_id", Value: 1}},
			"price_asc":  {{Key: "minPriceCents", Value: 1}, {Key: "_id", Value: 1}},
			"price_desc": {{Key: "minPriceCents", Value: -1}, {Key: "_id", Value: 1}},
		}
		order, ok := sorts[params.Get("sort")]
		if !ok && q == "" {
			order, ok = sorts["name"], true
		}
		if ok {
			pipeline = append(pipeline, bson.D{{Key: "$sort", Value: order}})
		}

		// 4. Get one page and the total count in a single query.
		page, _ := strconv.Atoi(params.Get("page"))
		page = min(max(page, 1), 1000)
		pipeline = append(pipeline, bson.D{{Key: "$facet", Value: bson.M{
			"items": bson.A{bson.M{"$skip": (page - 1) * pageSize}, bson.M{"$limit": pageSize}},
			"total": bson.A{bson.M{"$count": "count"}},
		}}})

		cur, err := db.Collection("products").Aggregate(r.Context(), pipeline)
		if err != nil {
			serverError(w, err)
			return
		}
		var result []struct {
			Items []models.Product `bson:"items"`
			Total []struct {
				Count int `bson:"count"`
			} `bson:"total"`
		}
		if err := cur.All(r.Context(), &result); err != nil {
			serverError(w, err)
			return
		}

		items, total := []models.Product{}, 0
		if len(result) > 0 && len(result[0].Total) > 0 {
			items, total = result[0].Items, result[0].Total[0].Count
		}
		writeJSON(w, map[string]any{"items": items, "total": total, "pageSize": pageSize})
	}
}