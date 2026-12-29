# WanderLust

Responsive stay discovery and demo reservations using Express 5, EJS and MongoDB.

## Run locally

Use Node.js 22 or 24 and MongoDB 8. The checkout includes tracked Node dependencies. Check them with `npm ls --depth=0`. In a clean deployment without node_modules use `npm ci`.

Start an existing MongoDB instance or create a local one with Docker.

```sh
docker run -d --name wanderlust-db -p 127.0.0.1:27017:27017 -v wanderlust-data:/data/db mongo:8.0.12
```

On later runs use `docker start wanderlust-db`. Then run from the project root.

```sh
node init/index.js
npm start
```

Open http://localhost:8080/ for destination search. Override PORT or MONGO_URL as needed. The seed command only fills an empty collection. Sample listings have illustrative AI-generated photos and example guest limits. They have no host account and cannot be edited. Sign up and use **List your stay** to manage your own listings.

## Reservations

Search by destination, dates and guest count. Select up to 30 nights, review the total and confirm a demo booking. The server uses UTC dates and rejects overlapping nights. Cancel through the arrival date from **My trips**. No money is collected and no real accommodation is reserved. Saved stays use browser local storage. Account sessions expire after 30 days.

## Tests

Run `npm test` with local MongoDB available. The integration test creates and removes its own database and exercises host permissions, availability, concurrent reservations and cancellation.

Icons from Lucide and fonts from Fontsource are bundled with their licenses in public/icons and public/fonts.
