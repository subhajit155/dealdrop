import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const PriceHistorySchema = new Schema({
  product_id: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
    index: true,
  },
  price: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "USD",
  },
  checked_at: {
    type: Date,
    default: () => new Date(),
  },
});

PriceHistorySchema.index({ product_id: 1, checked_at: 1 });

export type PriceHistoryDocument = InferSchemaType<typeof PriceHistorySchema> & {
  _id: mongoose.Types.ObjectId;
};

export const PriceHistory: Model<PriceHistoryDocument> =
  mongoose.models.PriceHistory ||
  mongoose.model<PriceHistoryDocument>("PriceHistory", PriceHistorySchema);
