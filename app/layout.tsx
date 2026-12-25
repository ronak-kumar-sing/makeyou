import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroll from "../components/SmoothScroll";
import ClientLayout from "../components/ClientLayout";
import { CONTACT_EMAIL, CONTACT_PHONE, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MakeYou - Premium Web Development & Digital Solutions | India",
    template: "%s | MakeYou Digital",
  },
  description:
    "Professional web development agency in India. We build stunning websites for local businesses - Kirana stores, Salons, Clinics, Gyms, Cafes & Coaching Centers. Affordable pricing starting ₹4,999.",
  keywords: [
    "web development India",
    "website design",
    "affordable website",
    "local business website",
    "digital agency India",
    "MakeYou",
    "website for kirana store",
    "salon website",
    "clinic website",
    "gym website",
    "cafe website",
    "coaching center website",
    "Next.js developer",
    "React developer India",
    "freelance web developer",
  ],
  authors: [{ name: "Ronak Kumar Singh", url: SITE_URL }],
  creator: "Ronak Kumar Singh",
  publisher: "MakeYou Digital",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "MakeYou Digital",
    title: "MakeYou - Premium Web Development & Digital Solutions",
    description:
      "Professional web development for Indian local businesses. Stunning websites starting ₹4,999. Kirana stores, Salons, Clinics, Gyms & more.",
    images: [
      {
        url: `${SITE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "MakeYou Digital - Web Development Agency",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MakeYou - Premium Web Development & Digital Solutions",
    description:
      "Professional web development for Indian local businesses. Stunning websites starting ₹4,999.",
    images: [`${SITE_URL}/og-image.jpg`],
    creator: "@makeyouonline",
  },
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
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
  alternates: {
    canonical: SITE_URL,
  },
  category: "technology",
};

// JSON-LD Structured Data
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "MakeYou Digital",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.svg`,
      },
      description:
        "Professional web development agency specializing in affordable websites for Indian local businesses.",
      email: CONTACT_EMAIL,
      telephone: CONTACT_PHONE,
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
        addressLocality: "India",
      },
      sameAs: [
        "https://twitter.com/makeyouonline",
        "https://instagram.com/makeyouonline",
        "https://linkedin.com/company/makeyouonline",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "MakeYou Digital",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/#localbusiness`,
      name: "MakeYou Digital",
      image: `${SITE_URL}/og-image.jpg`,
      telephone: CONTACT_PHONE,
      email: CONTACT_EMAIL,
      priceRange: "₹₹",
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
      },
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:00",
        closes: "21:00",
      },
    },
    {
      "@type": "Service",
      name: "Website Development",
      provider: { "@id": `${SITE_URL}/#organization` },
      description: "Professional website development for local businesses in India",
      areaServed: "India",
      offers: {
        "@type": "Offer",
        price: "4999",
        priceCurrency: "INR",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased scrollbar-hide">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-transparent text-foreground relative`}
      >
        <ClientLayout>
          <SmoothScroll>{children}</SmoothScroll>
        </ClientLayout>
      </body>
    </html>
  );
}
