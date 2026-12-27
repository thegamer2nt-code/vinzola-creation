import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/providers";
import { Footer, Header, SideRail } from "@/components/site/Chrome";

export const metadata: Metadata = {
  metadataBase: new URL("https://vinzolacreation.com"),
  title: {
    default: "VINZOLA CREATION — Wear Your Identity",
    template: "%s · VINZOLA CREATION",
  },
  description:
    "VINZOLA CREATION — premium custom streetwear. Oversized t-shirts, hoodies, sweatshirts, custom printing studio and bulk orders. Wear your identity.",
  keywords: [
    "VINZOLA CREATION",
    "streetwear",
    "oversized t-shirt",
    "hoodie",
    "custom printing",
    "personalised clothing",
  ],
  openGraph: {
    title: "VINZOLA CREATION — Wear Your Identity",
    description:
      "Redefining streetwear through creativity, comfort & custom designs.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800;900&family=Archivo+Black&family=Space+Grotesk:wght@400;500;700&family=Bebas+Neue&family=Anton&family=DM+Serif+Display&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-ink text-chalk antialiased">
        <StoreProvider>
          <SideRail />
          <div className="lg:pl-14">
            <Header />
            <main>{children}</main>
            <Footer />
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}
