import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ProductSchema = new Schema(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    current_price: {
      type: Number,
      required: true,
    },
    target_price: {
      type: Number,
      default: null,
    },
    currency: {
      type: String,
      default: "USD",
    },
    image_url: {
      type: String,
      default: null,
    },
    last_checked_at: {
      type: Date,
      default: () => new Date(),
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

ProductSchema.index({ user_id: 1, url: 1 }, { unique: true });

export type ProductDocument = InferSchemaType<typeof ProductSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Product: Model<ProductDocument> =
  mongoose.models.Product ||
  mongoose.model<ProductDocument>("Product", ProductSchema);
