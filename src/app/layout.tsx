import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orvilo — Restaurant operations, beautifully simple",
  description: "Orvilo connects QR ordering, kitchen operations, table service and billing in one restaurant management platform.",
  applicationName: "Orvilo",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
