import mongoose, { Schema, type Model } from "mongoose";

export interface PriceAlertDocument {
  _id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  old_price: number;
  new_price: number;
  currency: string;
  is_read: boolean;
  created_at: Date;
  updated_at: Date;
}

const PriceAlertSchema = new Schema<PriceAlertDocument>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    old_price: {
      type: Number,
      required: true,
    },
    new_price: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "USD",
    },
    is_read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

PriceAlertSchema.index({ user_id: 1, created_at: -1 });

export const PriceAlert: Model<PriceAlertDocument> =
  mongoose.models.PriceAlert ||
  mongoose.model<PriceAlertDocument>("PriceAlert", PriceAlertSchema);
