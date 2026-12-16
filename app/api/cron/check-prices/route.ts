import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { scrapeProduct } from "@/lib/firecrawl";
import { sendPriceDropEmail } from "@/lib/email";
import { Product } from "@/models/Product";
import { PriceHistory } from "@/models/PriceHistory";
import { PriceAlert } from "@/models/PriceAlert";
import { User } from "@/models/User";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;

  const authHeader = request.headers.get("authorization");
  const customHeader = request.headers.get("x-cron-secret");
  return authHeader === `Bearer ${secret}` || customHeader === secret;
}

async function handlePriceCheck(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const products = await Product.find({});

    const summary = {
      total: products.length,
      updated: 0,
      priceDrops: 0,
      emailsSent: 0,
      failed: 0,
    };

    for (const product of products) {
      try {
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

        summary.updated++;

        const hitTarget =
          product.target_price !== null &&
          product.target_price !== undefined &&
          newPrice <= Number(product.target_price);

        if (newPrice < oldPrice || (hitTarget && newPrice !== oldPrice)) {
          summary.priceDrops++;

          await PriceAlert.create({
            user_id: product.user_id,
            product_id: product._id,
            old_price: oldPrice,
            new_price: newPrice,
            currency: scraped.currencyCode,
          });

          const owner = await User.findById(product.user_id)
            .select("email")
            .lean();

          if (owner?.email) {
            const emailRes = await sendPriceDropEmail({
              to: owner.email,
              productName: scraped.productName,
              productUrl: product.url,
              productImageUrl: scraped.productImageUrl || product.image_url,
              oldPrice,
              newPrice,
              currency: scraped.currencyCode,
            });
            if (emailRes.sent) summary.emailsSent++;
          }
        }
      } catch {
        summary.failed++;
      }
    }

    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cron job failed" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handlePriceCheck(request);
}

export async function POST(request: Request) {
  return handlePriceCheck(request);
}
