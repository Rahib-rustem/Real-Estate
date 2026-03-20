import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header, Footer } from "@/shared/components/layouts";
import { Providers } from "@/shared/components/Providers";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  preload: true,
});

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
const apiUrl =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:9002").replace(
    /\/api\/?.*$/,
    "",
  ) + "/api/v1";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),

  title: {
    template: "%s | Apartments.az - Əmlak Elanları",
    default: "Apartments.az - Mənzil, Ev, Torpaq Alış-Satış və Kirayə",
  },

  description:
    "Azərbaycanda mənzil, ev, torpaq alış-satışı və kirayə. 1000+ elan. Yeni tikili, köhnə tikili, villa və kommersiya əmlakı. Bakıda və rayonlarda.",

  keywords: [
    "mənzil satılır",
    "mənzil kirayə",
    "ev satılır",
    "torpaq satılır",
    "əmlak",
    "daşınmaz əmlak",
    "yeni tikili",
    "real estate Azerbaijan",
    "apartments Baku",
    "недвижимость Баку",
    "квартиры в Баку",
  ],

  authors: [{ name: "Apartments.az" }],
  creator: "Apartments.az",
  publisher: "Apartments.az",

  // Canonical and alternates
  alternates: {
    canonical: baseUrl,
    languages: {
      az: `${baseUrl}/az`,
      en: `${baseUrl}/en`,
      ru: `${baseUrl}/ru`,
    },
  },

  // Open Graph
  openGraph: {
    type: "website",
    locale: "az_AZ",
    alternateLocale: ["en_US", "ru_RU"],
    url: baseUrl,
    siteName: "Apartments.az",
    title: "Apartments.az - Mənzil, Ev, Torpaq Alış-Satış və Kirayə",
    description:
      "Azərbaycanda mənzil, ev, torpaq alış-satışı və kirayə. 1000+ elan. Yeni tikili, köhnə tikili, villa və kommersiya əmlakı.",
    images: [
      {
        url: `${baseUrl}/og-image.png`, // Add this image to public folder
        width: 1200,
        height: 630,
        alt: "Apartments.az - Real Estate Platform",
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: "summary_large_image",
    site: "@apartments_az",
    creator: "@apartments_az",
    title: "Apartments.az - Mənzil, Ev, Torpaq Alış-Satış və Kirayə",
    description:
      "Azərbaycanda mənzil, ev, torpaq alış-satışı və kirayə. 1000+ elan.",
    images: [`${baseUrl}/og-image.png`],
  },

  // Verification codes for search engines
  // Replace with real codes from Google Search Console and Yandex Webmaster
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || "",
  },

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // Icons
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },

  // Manifest for PWA
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="az">
      <head>
        {/* Performance: DNS Prefetch and Preconnect for faster resource loading */}
        <link rel="preconnect" href={apiUrl} />
        <link rel="dns-prefetch" href={apiUrl} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />

        {/* Theme color for mobile browsers */}
        <meta name="theme-color" content="#2563EB" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />

        {/* Viewport for responsive design */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5"
        />
      </head>
      <body className={`${inter.className} flex flex-col min-h-screen`}>
        <Providers>
          <Header />
          <main
            className="flex-1"
            id="main-content"
            role="main"
            aria-label="Əsas məzmun"
          >
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
