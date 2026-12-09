import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "The product must have a name"],
    unique: [true, "The product must have a unique name"],
    trim: true,
  },
  description: {
    type: String,
    required: [true, "The product must have a description"],
    trim: true,
  },
  price: {
    type: Number,
    required: [true, "The product must have a price"],
    min: [0, "The product price must be greater than or equal to 0"],
  },
  quantity: {
    type: Number,
    required: [true, "The product must have a quantity"],
    min: [0, "The product quantity must be greater than or equal to 0"],
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    required: [true, "The product must belong to a category"],
  },
  brand: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Brand",
    required: [true, "The product must belong to a brand"],
  },
  // h8leha array bs m4 dlow2ty
  image: {
    type: String,
  },
});
export const Product = mongoose.model("Product", productSchema);
