import {
  AlertTriangle,
  Bell,
  LineChart,
  Rabbit,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import dbConnect, { isMongoConfigured } from "@/lib/dbConnect";
import { getSessionUser } from "@/lib/auth";
import { Product as ProductModel } from "@/models/Product";
import { PriceHistory as PriceHistoryModel } from "@/models/PriceHistory";
import { PriceAlert as PriceAlertModel } from "@/models/PriceAlert";
import type { PriceAlert, PriceHistoryPoint, Product } from "@/lib/types";
import { Navbar } from "@/components/Navbar";
import { AddProductForm } from "@/components/AddProductForm";
import { ProductCard } from "@/components/ProductCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isMongoConfigured();

  let userEmail: string | null = null;
  let products: Product[] = [];
  let historyByProduct: Record<string, PriceHistoryPoint[]> = {};
  let alerts: PriceAlert[] = [];

  if (configured) {
    const user = await getSessionUser();

    if (user) {
      userEmail = user.email;
      await dbConnect();

      const [rawProducts, rawAlerts] = await Promise.all([
        ProductModel.find({ user_id: user.id })
          .sort({ created_at: -1 })
          .lean(),
        PriceAlertModel.find({ user_id: user.id })
          .sort({ created_at: -1 })
          .limit(20)
          .populate("product_id", "name url image_url")
          .lean(),
      ]);

      products = rawProducts.map((p) => ({
        id: p._id.toString(),
        user_id: p.user_id.toString(),
        url: p.url,
        name: p.name,
        current_price: Number(p.current_price),
        target_price:
          p.target_price !== null && p.target_price !== undefined
            ? Number(p.target_price)
            : null,
        currency: p.currency,
        image_url: p.image_url ?? null,
        last_checked_at: new Date(p.last_checked_at).toISOString(),
        created_at: new Date(p.created_at).toISOString(),
        updated_at: new Date(p.updated_at).toISOString(),
      }));

      alerts = rawAlerts.map((a) => {
        const populated = a.product_id as unknown as
          | { _id: { toString(): string }; name?: string; url?: string; image_url?: string | null }
          | { toString(): string };

        const isPopulated =
          populated && typeof populated === "object" && "name" in populated;

        return {
          id: a._id.toString(),
          user_id: a.user_id.toString(),
          product_id: isPopulated
            ? populated._id.toString()
            : String(a.product_id),
          old_price: Number(a.old_price),
          new_price: Number(a.new_price),
          currency: a.currency,
          is_read: Boolean(a.is_read),
          created_at: new Date(a.created_at).toISOString(),
          products: isPopulated
            ? {
                name: populated.name || "Tracked Product",
                url: populated.url || "#",
                image_url: populated.image_url ?? null,
              }
            : null,
        };
      });

      if (rawProducts.length > 0) {
        const productIds = rawProducts.map((p) => p._id);
        const rawHistory = await PriceHistoryModel.find({
          product_id: { $in: productIds },
        })
          .sort({ checked_at: 1 })
          .lean();

        for (const point of rawHistory) {
          const pid = point.product_id.toString();
          if (!historyByProduct[pid]) {
            historyByProduct[pid] = [];
          }
          historyByProduct[pid].push({
            id: point._id.toString(),
            product_id: pid,
            price: Number(point.price),
            currency: point.currency,
            checked_at: new Date(point.checked_at).toISOString(),
          });
        }
      }
    }
  }

  const unreadAlerts = alerts.filter((a) => !a.is_read).length;
  const droppedProductsCount = products.filter((p) => {
    const hist = historyByProduct[p.id] ?? [];
    if (hist.length < 2) return false;
    const maxPrice = Math.max(...hist.map((h) => Number(h.price)));
    return Number(p.current_price) < maxPrice;
  }).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50/60 via-background to-background">
      <Navbar userEmail={userEmail} alerts={alerts} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!configured && (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="space-y-1.5">
                <p className="font-semibold">
                  Finish Setup: Add your API keys to <code>.env.local</code>
                </p>
                <p className="text-amber-800">
                  Add <code>MONGODB_URI</code>, <code>JWT_SECRET</code>,{" "}
                  <code>FIRECRAWL_API_KEY</code>, and{" "}
                  <code>RESEND_API_KEY</code> to <code>.env.local</code>, then
                  restart <code>npm run dev</code>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-primary">
            <TrendingDown className="h-3.5 w-3.5" />
            Smart Price Tracking Powered by Firecrawl &amp; MongoDB Atlas
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Never Miss a <span className="text-primary">Price Drop</span> Again
          </h1>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Paste any e-commerce product link. DealDrop extracts live pricing,
            charts historical trends, and alerts you the moment the price drops.
          </p>

          <div className="mt-8">
            <AddProductForm isAuthenticated={Boolean(userEmail)} />
          </div>
        </section>

        {/* Signed-in Dashboard vs Signed-out Features */}
        {userEmail ? (
          <section className="mt-12 space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Tracked Products
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{products.length}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Active Price Drops
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-emerald-600">
                    {droppedProductsCount}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Unread Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-primary">
                    {unreadAlerts}
                  </p>
                </CardContent>
              </Card>
            </div>

            {products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                <p className="text-base font-semibold text-foreground">
                  Your watchlist is empty
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Paste any product URL above to start tracking its price
                  history.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    history={historyByProduct[product.id] ?? []}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="mt-16 grid gap-6 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-primary">
                  <Rabbit className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">
                  AI-Powered Scraping
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Firecrawl extracts structured product titles, images, currencies,
                and live prices from virtually any online store.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-primary">
                  <LineChart className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">
                  Price History Charts
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Every price check is logged in MongoDB Atlas so you can spot
                fake discounts and track real all-time lows.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-primary">
                  <Bell className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">
                  Email &amp; Dashboard Alerts
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Set optional target prices and receive instant Resend email
                notifications plus in-app alerts on every drop.
              </CardContent>
            </Card>
          </section>
        )}

        <footer className="mt-16 flex items-center justify-center gap-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span>DealDrop — Built with Next.js, MongoDB Atlas, Firecrawl &amp; Resend</span>
        </footer>
      </main>
    </div>
  );
}
