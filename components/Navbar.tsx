"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bell, LogIn, LogOut, Tag, TrendingDown } from "lucide-react";
import { markAlertsReadAction } from "@/app/actions";
import type { PriceAlert } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AuthModal } from "@/components/AuthModal";

interface NavbarProps {
  userEmail: string | null;
  alerts: PriceAlert[];
}

export function Navbar({ userEmail, alerts }: NavbarProps) {
  const [showAuth, setShowAuth] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    window.location.reload();
  };

  const handleMarkRead = async () => {
    const res = await markAlertsReadAction();
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Alerts marked as read");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Deal<span className="text-primary">Drop</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {userEmail ? (
            <>
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setShowAlerts((prev) => !prev)}
                  aria-label="Price drop alerts"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                      {unreadCount}
                    </span>
                  )}
                </Button>

                {showAlerts && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        Price Drop Alerts
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkRead}
                          className="text-xs font-medium text-primary hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {alerts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        No price drops detected yet.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {alerts.slice(0, 8).map((alert) => (
                          <div
                            key={alert.id}
                            className={`rounded-lg border p-2.5 text-xs ${
                              alert.is_read
                                ? "border-border bg-background"
                                : "border-orange-200 bg-orange-50/70"
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-foreground">
                                  {alert.products?.name || "Tracked Product"}
                                </p>
                                <p className="text-muted-foreground">
                                  <span className="line-through">
                                    {formatCurrency(
                                      Number(alert.old_price),
                                      alert.currency
                                    )}
                                  </span>{" "}
                                  →{" "}
                                  <strong className="text-emerald-700">
                                    {formatCurrency(
                                      Number(alert.new_price),
                                      alert.currency
                                    )}
                                  </strong>
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <span className="hidden text-xs text-muted-foreground sm:inline">
                {userEmail}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setShowAuth(true)}>
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Button>
          )}
        </div>
      </div>

      <AuthModal open={showAuth} onOpenChange={setShowAuth} />
    </header>
  );
}
