import mongoose from "mongoose";

const brandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: [true, "The brand must have his own name"],
      unique: [true, "the brand must have his unique name"],
    },
    image: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);
export const Brand = mongoose.model("Brand", brandSchema);
