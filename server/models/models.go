package models

// This file describes what a product, offer and key look like 

import "go.mongodb.org/mongo-driver/v2/bson"

type Product struct {
	ID          bson.ObjectID `bson:"_id" json:"id"`
	Slug        string        `bson:"slug" json:"slug"`
	Name        string        `bson:"name" json:"name"`
	Platform    string        `bson:"platform" json:"platform"`
	Region      string        `bson:"region" json:"region"`
	Description string        `bson:"description" json:"description"`
	ImageURL    string        `bson:"imageUrl" json:"imageUrl"`
	// Cheapest offer price, copied here so the store can sort and filter fast.
	MinPriceCents int `bson:"minPriceCents" json:"minPriceCents"`
}

type Offer struct {
	ID           bson.ObjectID `bson:"_id" json:"id"`
	ProductID    bson.ObjectID `bson:"productId" json:"productId"`
	Seller       string        `bson:"seller" json:"seller"`
	SellerRating float64       `bson:"sellerRating" json:"sellerRating"`
	PriceCents   int           `bson:"priceCents" json:"priceCents"`
}

type Key struct {
	ID      bson.ObjectID  `bson:"_id"`
	OfferID bson.ObjectID  `bson:"offerId"`
	Code    string         `bson:"code"`
	OrderID *bson.ObjectID `bson:"orderId"` // nil means not sold yet
}