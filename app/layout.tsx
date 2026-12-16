import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dealdrop-nine-gamma.vercel.app"),
  title: {
    default: "DealDrop — Smart E-Commerce Price Tracker",
    template: "%s | DealDrop",
  },
  description:
    "Track product prices across any store with DealDrop. View price history charts, set target prices, and get instant price-drop alerts.",
  keywords: [
    "DealDrop",
    "price tracker",
    "price drop alert",
    "e-commerce price history",
    "amazon price tracker",
  ],
  openGraph: {
    title: "DealDrop — Smart E-Commerce Price Tracker",
    description:
      "Track product prices across any store, view price history charts, and get instant price-drop alerts.",
    url: "https://dealdrop-nine-gamma.vercel.app",
    siteName: "DealDrop",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DealDrop — Smart E-Commerce Price Tracker",
    description:
      "Track product prices across any store, view price history charts, and get instant price-drop alerts.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
