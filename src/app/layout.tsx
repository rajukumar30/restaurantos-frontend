import type { Metadata } from "next";
import "./globals.css";
import "./marketing.css";

// Prerendered HTML cannot carry the per-request script nonce set in src/middleware.ts.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orvilo | Restaurant Management Software",
  description: "Orvilo connects QR ordering, kitchen operations, table service and billing in one restaurant management platform.",
  applicationName: "Orvilo",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
