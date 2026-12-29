# WanderLust

WanderLust is a responsive stay discovery site with a cinematic homepage, destination search, filters, property details, and saved stays. The repository supports two ways to run it.

- **Express app** runs with MongoDB and supports accounts, host listings, and demo reservations.
- **Static site** is built for Vercel. It shows the homepage, all 29 sample stays, property details, search filters, and browser-based saved stays. Accounts, live availability, and reservations are unavailable in this build.

The sample properties and images are illustrative. No real accommodation or payment service is connected.

## Run the Express app locally

Use Node.js 22 or 24 and MongoDB 8. The repository currently includes tracked `node_modules`. Check installed dependencies with `npm ls --depth=0`. For a clean checkout without them, run `npm ci`.

Start a MongoDB instance or create one with Docker.

```sh
docker run -d --name wanderlust-db -p 127.0.0.1:27017:27017 -v wanderlust-data:/data/db mongo:8.0.12
```

On later runs, use `docker start wanderlust-db`. From the repository root, seed an empty database and start the app.

```sh
node init/index.js
npm start
```

Open http://localhost:8080/. Set `PORT` to change the web port and `MONGO_URL` to use another MongoDB instance. The seed command leaves a database with existing listings untouched. Sample stays have no host account, so they cannot be edited through the host dashboard. A signed-in user can add and manage their own stays.

### Local demo reservations

Search by destination, dates, guests, and maximum nightly price. Stays can be sorted by price. Select 1–30 nights, review the total, and confirm a demo reservation. The server uses UTC dates and prevents overlapping bookings. Guests can cancel through their arrival date from **My trips**. Sessions expire after 30 days. Saved stays are stored in the current browser's local storage.

These are demo reservations. No money is collected and no real property is booked.

## Build the Vercel static site

`vercel.json` runs the static build and serves its `dist/` output. To build the same files locally, run:

```sh
npm run build:static
```

The build creates a homepage, a browse page, a saved-stays page, and detail pages for the 29 sample stays. Search and price filters run in the browser. Date fields are shown for trip planning and do not check availability. Account, hosting, and trip routes display a coming-soon message. The static site requires no MongoDB connection. The `dist/` directory is generated and ignored by Git.

A full live booking service would need a hosted MongoDB database and a separately deployed server. The current Vercel configuration does not deploy the Express app.

## Test

With local MongoDB running, use `npm test`. The integration test creates and removes its own test database. It checks host permissions, availability, competing reservations, and cancellation. Use `npm run build:static` to verify static page generation.

Lucide icons and Fontsource fonts are bundled with their licenses in `public/icons` and `public/fonts`.
