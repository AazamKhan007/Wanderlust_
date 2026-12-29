const mongoose = require("mongoose");
const Listing = require("../models/listing");

async function seed() {
  await mongoose.connect(
    process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust",
  );
  if (!(await Listing.exists({}))) {
    await Listing.insertMany(require("./data").data);
  }
  console.log(await Listing.countDocuments(), "listings");
}
seed().finally(() => mongoose.disconnect());
