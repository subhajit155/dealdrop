import Firecrawl from "@mendable/firecrawl-js";
import type { ScrapedProduct } from "@/lib/types";

const PRODUCT_SCHEMA = {
  type: "object",
  properties: {
    productName: {
      type: "string",
      description: "The full title or name of the product.",
    },
    currentPrice: {
      type: "number",
      description:
        "The current numeric selling price of the product without currency symbols or commas.",
    },
    currencyCode: {
      type: "string",
      description: "3-letter ISO currency code such as USD, INR, EUR, GBP.",
    },
    productImageUrl: {
      type: "string",
      description: "The main product image URL.",
    },
  },
  required: ["productName", "currentPrice"],
};

export async function scrapeProduct(url: string): Promise<ScrapedProduct> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    throw new Error(
      "FIRECRAWL_API_KEY is missing. Add it to .env.local to scrape product URLs."
    );
  }

  const firecrawl = new Firecrawl({ apiKey });

  const result = await firecrawl.scrape(url, {
    formats: [
      {
        type: "json",
        schema: PRODUCT_SCHEMA,
        prompt:
          "Extract the product name, current selling price as a plain number, 3-letter currency code (e.g. USD, INR, EUR), and the primary product image URL from this e-commerce page.",
      },
    ],
  });

  const extracted = (result.json ?? {}) as Partial<ScrapedProduct>;
  const metadata = (result.metadata ?? {}) as Record<string, unknown>;

  const productName =
    extracted.productName?.trim() ||
    (typeof metadata.title === "string" ? metadata.title.trim() : "") ||
    "Untitled Product";

  const rawPrice = Number(extracted.currentPrice);
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
    throw new Error(
      "Could not extract a valid product price from that URL. Please verify the page is a public product listing."
    );
  }

  const currencyCode =
    extracted.currencyCode?.trim().toUpperCase().slice(0, 3) || "USD";

  const productImageUrl =
    extracted.productImageUrl ||
    (typeof metadata.ogImage === "string" ? metadata.ogImage : null) ||
    null;

  return {
    productName,
    currentPrice: rawPrice,
    currencyCode,
    productImageUrl,
  };
}
