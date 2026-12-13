# The Gameplace

A digital game key marketplace in Eneba's style, built for the Eneba Intern Assignment 2027.
Visitors compare offers from several sellers, add keys to a cart, pay (simulated) and receive the key.

- **Live app:** `https://eneba-project-ten.vercel.app/`
- **Backend API:** `https://eneba-project-k3uo.onrender.com/api/health`
- **Code:** `https://github.com/I10mk01I/Eneba_Project`
- **AI chat history:** `https://claude.ai/share/9d6a90cc-0818-47e9-8e7d-59fc99cd2dd3`

> The backend runs on Render's free tier and sleeps when idle. **The first request can take up to a minute.**

**Test account:** register your own, or use `demo@example.com` / `demo-pass-123` (create it before submitting).
**Test payment:** at checkout choose "Test card ending 4242" (succeeds) or "ending 0002" (declined). No real money or card data is involved.

## Stack

| Part | Choice |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query |
| Backend | Go, chi router |
| Database | MongoDB Atlas (including Atlas Search) |
| Hosting | Vercel (frontend), Render (backend) |

## What is built

| Requirement | Implementation |
|---|---|
| **Store** | Filters (platform, region, price range), sorting, pagination. All filtering and paging happen in the database. Filters live in the URL, so links can be shared. |
| **Homepage** | Banner, best sellers and deals. Each block has its own Go package, MongoDB collection and endpoint. The frontend only renders what it receives, including section titles. A block that fails doesn't break the others. |
| **Search** | Atlas Search with fuzzy matching (one typo per word) plus edge-gram autocomplete, so `cyber` and `eldan ring` both work. A debounced dropdown is in the header on every page. |
| **Product page** | Details, a "best price" buy box and a comparison table of seller offers. |
| **Checkout** | Cart (kept in `localStorage`), simulated payment, key delivery, order history. |
| **Authentication** | Register, sign in, sign out. Checkout and orders require a signed-in user, enforced by the backend. |
| **Eneba styling** | Colors, shadows and transitions taken from eneba.com with browser DevTools and stored as theme tokens in `index.css`. Shared button, field and panel styles. |

## Architecture

```
React (Vercel) --/api/* rewrite--> Go API (Render) --> MongoDB Atlas
```

Vercel forwards `/api/*` to Render, so the browser only talks to one origin. This avoids cross-site cookie problems.

```
server/
  main.go, products.go, store.go   routes, product API, store query
  auth.go, orders.go               sign-in and checkout
  models/                          Product, Offer, Key
  home/{block,banners,bestsellers,deals}/   homepage blocks
  cmd/seed, cmd/seedhome           sample data scripts
client/src/                        pages, components, theme
```

### Data model

- `products` (name, slug, platform, region, image, `minPriceCents`)
- `offers` (one per seller per product: price and seller rating)
- `keys` (the digital codes, one per sale; `orderId` is empty until sold)
- `users`, `orders`
- `banners`, `bestsellers`, `deals` (homepage blocks; they reference products by slug)

Prices are integer cents, to avoid rounding errors with decimals.

### API

| Method and path | Purpose |
|---|---|
| `GET /api/products?q&platform&region&min&max&sort&page` | Store and search |
| `GET /api/products/{slug}` | Product with offers |
| `GET /api/home/banners`, `/bestsellers`, `/deals` | Homepage blocks |
| `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me` | Accounts |
| `POST /api/orders`, `GET /api/orders` | Checkout and history (signed in only) |
| `GET /api/health` | Database check |

## Key decisions

**Checkout is the part I made most careful.** The flow is: price it, reserve it, pay it, reveal it.

1. **Price it.** The browser sends only offer IDs. Go reads names and prices from the database, so editing the cart in the browser can't change what is charged.
2. **Reserve it.** Each key is claimed with a single atomic `findOneAndUpdate`, so two buyers can never get the same key.
3. **Pay it.** Simulated. If payment fails, reserved keys are released.
4. **Reveal it.** Keys are saved on the order and returned only after payment succeeds.

A client-generated idempotency key plus a unique index on `(user, key)` means a double click or retry returns the same order instead of creating a second one.

**Authentication.** Passwords are hashed with bcrypt. The session is a signed JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production), so page scripts can't read it. Route guards in React are for convenience only. The Go middleware does the real enforcement.

**Search and filters run in MongoDB**, in one aggregation: search, then filter, then sort, then page. The browser only receives one page of results.

**Homepage blocks are separate packages and collections inside one server**, not separate microservices. This keeps deployment simple on a free tier while keeping each block independent.

## Scope: what I skipped, and why

I chose a few features done carefully over many done minimally. Not built:

- Real payments (simulated; a real provider would need a webhook and signature checks)
- Emails, password reset, email verification
- Seller dashboards and an admin panel (sellers and keys are seeded)
- Login rate limiting
- Stock counts on the product page (an out-of-stock offer is rejected at checkout)

## Known limitations

- If the server crashes in the middle of an order, keys can stay reserved by a `pending` order. A real system needs a cleanup job.
- Signing out removes the cookie, but an already copied token stays valid until it expires (24 hours).
- Best sellers and deals are hand-picked sample data. The "was" price on deals is made up for the demo. The price charged is always the real offer price.
- Re-running `cmd/seed` deletes the Atlas Search index, so it must be recreated.
- Cover art is used for demonstration only.
- Tests are manual (checklist below). I did not write automated tests.

## Run locally

Requirements: Node.js LTS, Go, and a MongoDB Atlas cluster.

```bash
# server/.env
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/
JWT_SECRET=any-long-random-string
```

```bash
cd server
go run ./cmd/seed        # sample products, offers and keys
go run ./cmd/seedhome    # homepage blocks
go run .                 # API on :8080

cd client
npm install
npm run dev              # app on :5173, /api proxied to :8080
```

Create this Atlas Search index on `eneba.products`, named `default`:

```json
{
  "mappings": {
    "dynamic": false,
    "fields": {
      "name": [
        { "type": "string" },
        { "type": "autocomplete", "tokenization": "edgeGram", "minGrams": 2, "maxGrams": 15 }
      ]
    }
  }
}
```

## Deployment

- **Render:** root directory `server`, build `go build -o app .`, start `./app`. Environment variables: `MONGO_URI`, `JWT_SECRET`.
- **Vercel:** root directory `client`. `vercel.json` rewrites `/api/*` to Render and everything else to `index.html`.

## Manual test checklist

Registration and sign-in; protected pages redirect; search with typos and partial names; every filter and sort; successful and declined payment; double-click on Pay creates one order; tampered cart price is ignored; a second user can't see the first user's orders; sold-out offer is rejected; layouts at phone width.

## How I used AI

I built this with Claude as a step-by-step coding assistant, one feature per session. The full conversation is in `https://claude.ai/share/9d6a90cc-0818-47e9-8e7d-59fc99cd2dd3`.


