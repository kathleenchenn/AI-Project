import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project AI — Commerce Assistant",
  description: "AI-powered storefront and merchant tools.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
