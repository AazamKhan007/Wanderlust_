//It is used for schema validation of listing form data.. Using Joi package
const Joi = require("joi");
const Listing = require("./models/listing");

let listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    location: Joi.string().required(),
    country: Joi.string().required(),
    price: Joi.number().required().min(1).max(10000000),
    capacity: Joi.number().integer().min(1).max(8).required(),
    image: Joi.string()
      .uri({ scheme: ["https"] })
      .allow("", null),
  }).required(),
});

module.exports.listingSchema = listingSchema;
// module.exports.reviewSchema = reviewSchema;
