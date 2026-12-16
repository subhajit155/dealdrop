"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  BellRing,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Package,
  RefreshCw,
  Trash2,
  TrendingDown,
} from "lucide-react";
import type { PriceHistoryPoint, Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import {
  deleteProductAction,
  refreshProductAction,
  updateTargetPriceAction,
} from "@/app/actions";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PriceChart } from "@/components/PriceChart";

interface ProductCardProps {
  product: Product;
  history: PriceHistoryPoint[];
}

export function ProductCard({ product, history }: ProductCardProps) {
  const [showChart, setShowChart] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(
    product.target_price !== null ? String(product.target_price) : ""
  );

  const currentPrice = Number(product.current_price);
  const prices = history.map((h) => Number(h.price));
  const highestPrice = prices.length > 0 ? Math.max(...prices) : currentPrice;
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : currentPrice;
  const hasDropped = currentPrice < highestPrice;
  const dropPercent = hasDropped
    ? Math.round(((highestPrice - currentPrice) / highestPrice) * 100)
    : 0;

  let domain = "Store";
  try {
    domain = new URL(product.url).hostname.replace(/^www\./, "");
  } catch {
    // keep default
  }

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await refreshProductAction(product.id);
      if (res.error) {
        toast.error(res.error);
      } else if (res.dropped) {
        toast.success("Price dropped! Alert recorded.");
      } else {
        toast.success("Price checked — up to date.");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await deleteProductAction(product.id);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Removed from watchlist.");
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveTarget = async () => {
    const val = targetInput.trim() === "" ? null : Number(targetInput);
    if (val !== null && (!Number.isFinite(val) || val <= 0)) {
      toast.error("Enter a valid positive target price.");
      return;
    }
    const res = await updateTargetPriceAction(product.id, val);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(val ? "Target price updated." : "Target price cleared.");
      setEditingTarget(false);
    }
  };

  const isTargetMet =
    product.target_price !== null && currentPrice <= Number(product.target_price);

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted p-1.5">
            {product.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_url}
                alt={product.name}
                className="h-full w-full object-contain"
              />
            ) : (
              <Package className="h-8 w-8 text-muted-foreground" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="text-[11px]">
                {domain}
              </Badge>
              {hasDropped && (
                <Badge variant="success" className="gap-1">
                  <TrendingDown className="h-3 w-3" />-{dropPercent}% from high
                </Badge>
              )}
              {isTargetMet && (
                <Badge variant="warning" className="gap-1">
                  <BellRing className="h-3 w-3" />
                  Target Met
                </Badge>
              )}
            </div>
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
              {product.name}
            </h3>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="flex items-baseline justify-between rounded-lg bg-muted/70 px-3 py-2.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Current Price
            </p>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(currentPrice, product.currency)}
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>Low: {formatCurrency(lowestPrice, product.currency)}</p>
            <p>High: {formatCurrency(highestPrice, product.currency)}</p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          {editingTarget ? (
            <div className="flex w-full items-center gap-1.5">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="Target price"
                className="h-8 text-xs"
              />
              <Button size="sm" onClick={handleSaveTarget}>
                Save
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditingTarget(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <>
              <span className="text-muted-foreground">
                Target Alert:{" "}
                <strong className="text-foreground">
                  {product.target_price !== null
                    ? formatCurrency(Number(product.target_price), product.currency)
                    : "Not set"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setEditingTarget(true)}
                className="font-medium text-primary hover:underline cursor-pointer"
              >
                {product.target_price !== null ? "Edit" : "Set target"}
              </button>
            </>
          )}
        </div>

        {showChart && (
          <div className="border-t border-border pt-2">
            <p className="text-xs font-medium text-muted-foreground">
              Price History ({history.length}{" "}
              {history.length === 1 ? "check" : "checks"})
            </p>
            <PriceChart history={history} currency={product.currency} />
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 pt-3">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowChart((prev) => !prev)}
          >
            {showChart ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Hide Chart
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Price Chart
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Check latest price now"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Check
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
          >
            Visit
            <ExternalLink className="h-3 w-3" />
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Delete product"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
