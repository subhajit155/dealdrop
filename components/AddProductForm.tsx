"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Link2, Loader2, Sparkles } from "lucide-react";
import { addProductAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthModal } from "@/components/AuthModal";

interface AddProductFormProps {
  isAuthenticated: boolean;
}

export function AddProductForm({ isAuthenticated }: AddProductFormProps) {
  const [url, setUrl] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setShowAuth(true);
      return;
    }

    if (!url.trim()) {
      toast.error("Please paste a product URL.");
      return;
    }

    setLoading(true);
    try {
      const parsedTarget =
        targetPrice.trim() !== "" ? Number(targetPrice) : null;
      if (parsedTarget !== null && (!Number.isFinite(parsedTarget) || parsedTarget <= 0)) {
        toast.error("Target price must be a positive number.");
        return;
      }

      const result = await addProductAction({
        url: url.trim(),
        targetPrice: parsedTarget,
      });

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.message || "Product tracked!");
        setUrl("");
        setTargetPrice("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-2.5 shadow-lg shadow-orange-500/5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste any product URL (Amazon, BestBuy, Flipkart, etc.)"
              className="h-12 border-0 bg-transparent pl-9 text-sm shadow-none focus-visible:ring-0"
              disabled={loading}
              required
            />
          </div>
          <div className="flex items-center gap-2 border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Target price (opt)"
              className="h-11 w-full sm:w-36"
              disabled={loading}
            />
            <Button
              type="submit"
              size="lg"
              className="h-11 shrink-0 px-5"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scraping...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Track Price
                </>
              )}
            </Button>
          </div>
        </div>
      </form>

      <AuthModal open={showAuth} onOpenChange={setShowAuth} />
    </>
  );
}
