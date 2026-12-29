const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const listingSchema = new Schema({
  owner: Schema.Types.ObjectId,
  capacity: Number,
  title: {
    type: String,
    required: true,
  },
  description: String,
  image: {
    filename: {
      type: String,
      default: "Default_listing_image",
    },
    url: {
      type: String,
      default:
        "https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=620&auto=format&fit=crop&q=60&ixlib=rb-4.1.0",
      set: (Value) =>
        Value === ""
          ? "https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=620&auto=format&fit=crop&q=60&ixlib=rb-4.1.0"
          : Value,
    },
  },
  price: Number,
  location: String,
  country: String,
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
