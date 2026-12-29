const mongoose = require("mongoose");
const ref = mongoose.Schema.Types.ObjectId;
const User = mongoose.model("User", {
  email: { type: String, unique: true },
  name: String,
  password: String,
});
const Session = mongoose.model("Session", {
  token: { type: String, unique: true },
  user: { type: ref, ref: "User" },
  expires: { type: Date, expires: 0 },
});
const trip = new mongoose.Schema({
  user: ref,
  listing: ref,
  title: String,
  location: String,
  image: String,
  nights: [String],
  checkin: String,
  checkout: String,
  guests: Number,
  total: Number,
});
// A unique multikey index makes simultaneous reservations for the same night conflict.
trip.index({ listing: 1, nights: 1 }, { unique: true });
module.exports = { User, Session, Trip: mongoose.model("Trip", trip) };
