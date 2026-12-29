const express = require("express");
const mongoose = require("mongoose");
const crypto = require("node:crypto");
const hash = require("node:util").promisify(crypto.scrypt);
const fs = require("node:fs");
const Joi = require("joi");
const Listing = require("./models/listing");
const { User, Session, Trip } = require("./models/travel");
const app = express();
app.engine("ejs", require("ejs-mate"));
app.set("view engine", "ejs");
app.set("views", __dirname + "/views");
app.use(express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: true }));
app.use(require("method-override")("_method"));

const icons = Object.fromEntries(
  fs
    .readdirSync("public/icons")
    .filter((f) => f.endsWith(".svg"))
    .map((f) => [
      f.slice(0, -4),
      fs
        .readFileSync("public/icons/" + f, "utf8")
        .replace("<svg", '<svg aria-hidden="true"'),
    ]),
);
const images = [
  9, 4, 7, 3, 6, 1, 7, 4, 2, 6, 8, 5, 3, 8, 0, 2, 4, 0, 8, 4, 2, 1, 6, 8, 4, 7,
  5, 2, 9,
];
const samples = require("./init/data").data;
const photo = (l) => {
  const i = samples.findIndex((s) => s.image.url === l.image?.url);
  return i < 0 && /^https:\/\//.test(l.image?.url)
    ? l.image.url
    : "/images/" + (images[i] || "hero") + ".jpg";
};
const capacity = (l) =>
  l.capacity ||
  2 +
    (Math.max(
      0,
      samples.findIndex((s) => s.title === l.title),
    ) %
      4) *
      2;
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const today = () => new Date().toISOString().slice(0, 10);
const day = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
function dates({ checkin, checkout }) {
  if (
    !day(checkin) ||
    !day(checkout) ||
    checkin < today() ||
    checkout <= checkin
  )
    fail(400, "Select valid arrival and departure dates.");
  const count = (Date.parse(checkout) - Date.parse(checkin)) / 86400000;
  if (count > 30) fail(400, "Choose a stay of 30 nights or less.");
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(checkin) + i * 86400000).toISOString().slice(0, 10),
  );
}
app.use(async (req, res, next) => {
  const token = req.headers.cookie?.match(
    /(?:^|; *)wander=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  const session =
    token &&
    (await Session.findOne({ token, expires: { $gt: new Date() } }).populate(
      "user",
    ));
  const query = Object.fromEntries(
    Object.entries(req.query).filter(([, v]) => typeof v === "string"),
  );
  Object.assign(res.locals, {
    query,
    user: session?.user,
    path: req.path,
    saved: req.path === "/saved",
    photo,
    capacity,
    icon: (name) => icons[name] || "",
  });
  req.sessionToken = token;
  if (
    !["GET", "HEAD"].includes(req.method) &&
    req.headers["sec-fetch-site"] === "cross-site"
  )
    fail(403, "Please submit this form on WanderLust.");
  next();
});
function login(req, res, next) {
  if (res.locals.user) return next();
  res.redirect(
    "/login?next=" +
      encodeURIComponent(req.method === "GET" ? req.originalUrl : "/trips"),
  );
}
function returnTo(value) {
  return typeof value === "string" &&
    /^\/(?:listings|trips|saved|host)(?:[/?][^\\\s]*)?$/.test(value)
    ? value
    : "/trips";
}
app.get(["/login", "/signup"], (req, res) =>
  res.render("account", { next: returnTo(req.query.next) }),
);
app.post(["/login", "/signup"], async (req, res) => {
  const { password, name } = req.body;
  const email = String(req.body.email).trim().toLowerCase();
  if (
    Joi.string().email().validate(email).error ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    fail(400, "Enter a valid email and an 8–128 character password.");
  let user = await User.findOne({ email });
  if (req.path === "/signup") {
    if (user) fail(409, "This email is registered. Please sign in.");
    if (typeof name !== "string" || !name.trim() || name.length > 60)
      fail(400, "Enter your name.");
    const salt = crypto.randomBytes(16).toString("hex");
    user = await User.create({
      email,
      name: name.trim(),
      password: salt + ":" + (await hash(password, salt, 64)).toString("hex"),
    });
  } else {
    const [salt, key] = user?.password.split(":") || [];
    if (
      !user ||
      !crypto.timingSafeEqual(
        await hash(password, salt, 64),
        Buffer.from(key, "hex"),
      )
    )
      fail(401, "Email or password incorrect.");
  }
  const token = crypto.randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 30 * 86400000);
  await Session.create({ token, user: user.id, expires });
  res.cookie("wander", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure || req.headers["x-forwarded-proto"] === "https",
    expires,
  });
  res.redirect(returnTo(req.body.next));
});
app.post("/logout", login, async (req, res) => {
  await Session.deleteOne({ token: req.sessionToken });
  res.clearCookie("wander").redirect("/");
});
app.get("/", async (req, res) => {
  const featured = ["Mykonos", "Banff", "Florence", "Maldives"];
  const rank = (l) => featured.indexOf(l.location) + 1 || 10;
  const allListings = (await Listing.find()).sort((a, b) => rank(a) - rank(b));
  res.render("home", { allListings });
});
app.get(
  ["/listings", "/saved", "/host"],
  (req, res, next) => (req.path === "/host" ? login(req, res, next) : next()),
  async (req, res) => {
    const {
      q = "",
      guests,
      checkin,
      checkout,
      maxPrice,
      sort,
    } = res.locals.query;
    const filter = req.path === "/host" ? { owner: res.locals.user.id } : {};
    if (checkin || checkout)
      filter._id = {
        $nin: await Trip.distinct("listing", {
          nights: { $in: dates({ checkin, checkout }) },
        }),
      };
    const terms = q.toLowerCase().split(/[\s,]+/);
    const allListings = (await Listing.find(filter)).filter(
      (l) =>
        capacity(l) >= Number(guests || 1) &&
        (!maxPrice || l.price <= Number(maxPrice)) &&
        terms.every((t) =>
          [l.title, l.location, l.country].join(" ").toLowerCase().includes(t),
        ),
    );
    if (["asc", "desc"].includes(sort))
      allListings.sort(
        (a, b) => (a.price - b.price) * (sort === "asc" ? 1 : -1),
      );
    res.render("listings/index", { allListings });
  },
);
app.get("/listings/new", login, (req, res) =>
  res.render("listings/form", { listing: null }),
);
app.param("id", async (req, res, next, id) => {
  const listing =
    mongoose.isObjectIdOrHexString(id) && (await Listing.findById(id));
  if (!listing) fail(404, "This stay could not be found.");
  res.locals.listing = listing;
  res.locals.canEdit = !!listing.owner?.equals(res.locals.user?._id);
  next();
});
function owner(req, res, next) {
  if (!res.locals.canEdit) fail(403, "Only the host can manage this stay.");
  next();
}
app.get("/listings/:id", async (req, res) => {
  const booked = await Trip.distinct("nights", {
    listing: req.params.id,
    checkout: { $gt: today() },
  });
  res.render("listings/show", { booked });
});
app.get("/listings/:id/edit", owner, (req, res) => res.render("listings/form"));
async function save(req, res) {
  const { value, error } = require("./schema").listingSchema.validate(req.body);
  if (error) fail(400, error.details[0].message);
  const listing =
    res.locals.listing || new Listing({ owner: res.locals.user.id });
  const { image, ...fields } = value.listing;
  listing.set(fields);
  if (image) listing.image = { url: image };
  await listing.save();
  res.redirect("/listings/" + listing.id);
}
app.post("/listings", login, save);
app.put("/listings/:id", owner, save);
app.delete("/listings/:id", owner, async (req, res) => {
  if (await Trip.exists({ listing: req.params.id, checkout: { $gt: today() } }))
    fail(409, "This stay has active reservations.");
  await res.locals.listing.deleteOne();
  res.redirect("/host");
});
async function reserve(req, res) {
  const { listing, user } = res.locals;
  const params = req.method === "GET" ? req.query : req.body;
  const nights = dates(params);
  const guests = Number(params.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > capacity(listing))
    fail(400, "Check the guest count.");
  if (await Trip.exists({ listing: listing.id, nights: { $in: nights } }))
    fail(409, "These nights are taken. Please choose other dates.");
  const trip = {
    listing: listing.id,
    title: listing.title,
    location: listing.location,
    image: photo(listing),
    nights,
    guests,
    checkin: params.checkin,
    checkout: params.checkout,
    total: nights.length * listing.price,
  };
  if (req.method === "GET")
    return res.render("trips", { trips: [trip], review: true });
  if (Number(params.total) !== trip.total)
    fail(409, "The price changed. Review your dates again.");
  await Trip.create({ ...trip, user: user.id });
  res.redirect("/trips?confirmed=1");
}
app.get("/listings/:id/reserve", login, reserve);
app.post("/listings/:id/reserve", login, reserve);
app.get("/trips", login, async (req, res) =>
  res.render("trips", {
    review: false,
    trips: await Trip.find({ user: res.locals.user.id }).sort({ checkin: 1 }),
  }),
);
app.post("/trips/:trip/cancel", login, async (req, res) => {
  await Trip.deleteOne({
    _id: req.params.trip,
    user: res.locals.user.id,
    checkin: { $gte: today() },
  });
  res.redirect("/trips");
});
app.use((req, res) =>
  res.status(404).render("error", { message: "Page not found." }),
);
app.use((err, req, res, next) => {
  if (!err.status && err.code !== 11000) console.error(err);
  res
    .status(err.status || (err.code === 11000 ? 409 : 500))
    .render("error", {
      message: err.status
        ? err.message
        : err.code === 11000
          ? "Already reserved or registered. Please check and try again."
          : "Something went wrong. Please try again.",
    });
});
mongoose
  .connect(process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust")
  .then(() => Promise.all([Trip.init(), Session.init(), User.init()]))
  .then(() =>
    app.listen(process.env.PORT || 8080, () =>
      console.log("WanderLust listening on", process.env.PORT || 8080),
    ),
  );
