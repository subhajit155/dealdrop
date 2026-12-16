"use server";

import { revalidatePath } from "next/cache";
import dbConnect from "@/lib/dbConnect";
import { getSessionUser } from "@/lib/auth";
import { scrapeProduct } from "@/lib/firecrawl";
import { sendPriceDropEmail } from "@/lib/email";
import { Product } from "@/models/Product";
import { PriceHistory } from "@/models/PriceHistory";
import { PriceAlert } from "@/models/PriceAlert";

function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(
    trimmed.startsWith("http") ? trimmed : `https://${trimmed}`
  );
  return parsed.toString();
}

export async function addProductAction(formData: {
  url: string;
  targetPrice?: number | null;
}) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return { error: "Please sign in to track products." };
    }

    let validUrl: string;
    try {
      validUrl = normalizeUrl(formData.url);
    } catch {
      return { error: "Please enter a valid product URL." };
    }

    const scraped = await scrapeProduct(validUrl);
    await dbConnect();

    const existing = await Product.findOne({
      user_id: user.id,
      url: validUrl,
    }).lean();

    const now = new Date();

    const product = await Product.findOneAndUpdate(
      { user_id: user.id, url: validUrl },
      {
        $set: {
          name: scraped.productName,
          current_price: scraped.currentPrice,
          target_price: formData.targetPrice ?? null,
          currency: scraped.currencyCode,
          image_url: scraped.productImageUrl,
          last_checked_at: now,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    if (!product) {
      return { error: "Failed to save product." };
    }

    const shouldRecordHistory =
      !existing || Number(existing.current_price) !== scraped.currentPrice;

    if (shouldRecordHistory) {
      await PriceHistory.create({
        product_id: product._id,
        price: scraped.currentPrice,
        currency: scraped.currencyCode,
        checked_at: now,
      });
    }

    if (existing && scraped.currentPrice < Number(existing.current_price)) {
      await PriceAlert.create({
        user_id: user.id,
        product_id: product._id,
        old_price: Number(existing.current_price),
        new_price: scraped.currentPrice,
        currency: scraped.currencyCode,
      });

      if (user.email) {
        await sendPriceDropEmail({
          to: user.email,
          productName: product.name,
          productUrl: product.url,
          productImageUrl: product.image_url,
          oldPrice: Number(existing.current_price),
          newPrice: scraped.currentPrice,
          currency: scraped.currencyCode,
        });
      }
    }

    revalidatePath("/");
    return {
      success: true,
      message: existing
        ? "Product updated with the latest price!"
        : "Product added and price tracking started!",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to track product.";
    return { error: message };
  }
}

export async function refreshProductAction(productId: string) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return { error: "Unauthorized" };
    }

    await dbConnect();

    const product = await Product.findOne({
      _id: productId,
      user_id: user.id,
    });

    if (!product) {
      return { error: "Product not found." };
    }

    const scraped = await scrapeProduct(product.url);
    const oldPrice = Number(product.current_price);
    const newPrice = scraped.currentPrice;
    const now = new Date();

    product.name = scraped.productName;
    product.current_price = newPrice;
    product.currency = scraped.currencyCode;
    product.image_url = scraped.productImageUrl || product.image_url;
    product.last_checked_at = now;
    await product.save();

    await PriceHistory.create({
      product_id: product._id,
      price: newPrice,
      currency: scraped.currencyCode,
      checked_at: now,
    });

    const hitTarget =
      product.target_price !== null &&
      product.target_price !== undefined &&
      newPrice <= Number(product.target_price);
    const dropped = newPrice < oldPrice;

    if (dropped || (hitTarget && newPrice !== oldPrice)) {
      await PriceAlert.create({
        user_id: user.id,
        product_id: product._id,
        old_price: oldPrice,
        new_price: newPrice,
        currency: scraped.currencyCode,
      });

      if (user.email) {
        await sendPriceDropEmail({
          to: user.email,
          productName: scraped.productName,
          productUrl: product.url,
          productImageUrl: scraped.productImageUrl || product.image_url,
          oldPrice,
          newPrice,
          currency: scraped.currencyCode,
        });
      }
    }

    revalidatePath("/");
    return { success: true, dropped, newPrice };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to refresh price.",
    };
  }
}

export async function updateTargetPriceAction(
  productId: string,
  targetPrice: number | null
) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  await dbConnect();
  const updated = await Product.findOneAndUpdate(
    { _id: productId, user_id: user.id },
    { $set: { target_price: targetPrice } },
    { new: true }
  );

  if (!updated) return { error: "Product not found." };

  revalidatePath("/");
  return { success: true };
}

export async function deleteProductAction(productId: string) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  await dbConnect();
  const deleted = await Product.findOneAndDelete({
    _id: productId,
    user_id: user.id,
  });

  if (!deleted) return { error: "Product not found." };

  await Promise.all([
    PriceHistory.deleteMany({ product_id: deleted._id }),
    PriceAlert.deleteMany({ product_id: deleted._id }),
  ]);

  revalidatePath("/");
  return { success: true };
}

export async function markAlertsReadAction() {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  await dbConnect();
  await PriceAlert.updateMany(
    { user_id: user.id, is_read: false },
    { $set: { is_read: true } }
  );

  revalidatePath("/");
  return { success: true };
}
