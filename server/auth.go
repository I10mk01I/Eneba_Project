package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"golang.org/x/crypto/bcrypt"
)

type ctxKey string

const userKey ctxKey = "email"

type credentials struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type user struct {
	Email string `bson:"email"`
	Hash  []byte `bson:"hash"`
}

func readCredentials(r *http.Request) (credentials, bool) {
	var c credentials
	err := json.NewDecoder(r.Body).Decode(&c)
	c.Email = strings.ToLower(strings.TrimSpace(c.Email))
	return c, err == nil
}

func setCookie(w http.ResponseWriter, value string, maxAge int) {
	http.SetCookie(w, &http.Cookie{
		Name: "token", Value: value, Path: "/", MaxAge: maxAge,
		HttpOnly: true, SameSite: http.SameSiteLaxMode,
		Secure: os.Getenv("RENDER") != "", // HTTPS only on the live server
	})
}

func startSession(w http.ResponseWriter, email string) {
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		Subject:   email,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
	}).SignedString([]byte(os.Getenv("JWT_SECRET")))
	if err != nil {
		serverError(w, err)
		return
	}
	setCookie(w, token, 86400)
	writeJSON(w, map[string]string{"email": email})
}

func register(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		c, ok := readCredentials(r)
		if !ok || !strings.Contains(c.Email, "@") || len(c.Password) < 8 || len(c.Password) > 72 {
			http.Error(w, "Enter a valid email and a password of 8 to 72 characters", http.StatusBadRequest)
			return
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(c.Password), bcrypt.DefaultCost)
		if err != nil {
			serverError(w, err)
			return
		}
		_, err = db.Collection("users").InsertOne(r.Context(), user{c.Email, hash})
		if mongo.IsDuplicateKeyError(err) {
			http.Error(w, "That email is already registered", http.StatusConflict)
			return
		}
		if err != nil {
			serverError(w, err)
			return
		}
		startSession(w, c.Email)
	}
}

func login(db *mongo.Database) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		c, ok := readCredentials(r)
		var u user
		if !ok || db.Collection("users").FindOne(r.Context(), bson.M{"email": c.Email}).Decode(&u) != nil ||
			bcrypt.CompareHashAndPassword(u.Hash, []byte(c.Password)) != nil {
			http.Error(w, "Wrong email or password", http.StatusUnauthorized)
			return
		}
		startSession(w, u.Email)
	}
}

func logout(w http.ResponseWriter, r *http.Request) {
	setCookie(w, "", -1)
	w.WriteHeader(http.StatusNoContent)
}

// requireAuth blocks requests without a valid token.
func requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var claims jwt.RegisteredClaims
		cookie, err := r.Cookie("token")
		if err == nil {
			_, err = jwt.ParseWithClaims(cookie.Value, &claims,
				func(*jwt.Token) (any, error) { return []byte(os.Getenv("JWT_SECRET")), nil },
				jwt.WithValidMethods([]string{"HS256"}))
		}
		if err != nil {
			http.Error(w, "Please sign in", http.StatusUnauthorized)
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), userKey, claims.Subject)))
	}
}

func me(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]any{"email": r.Context().Value(userKey)})
}