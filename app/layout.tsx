import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted so builds don't depend on Google Fonts being reachable (that failed a deploy).
// One variable file mapped to the four weights the design uses; licence in fonts/OFL.txt.
const plusJakartaSans = localFont({
  variable: "--font-sans",
  src: [
    { path: "./fonts/plus-jakarta-sans-latin.woff2", weight: "400" },
    { path: "./fonts/plus-jakarta-sans-latin.woff2", weight: "500" },
    { path: "./fonts/plus-jakarta-sans-latin.woff2", weight: "700" },
    { path: "./fonts/plus-jakarta-sans-latin.woff2", weight: "800" },
  ],
});

export const metadata: Metadata = {
  title: "Grade My Site — Free Website Audit for Local Businesses",
  description:
    "Find out why your local business website isn't getting calls. Free 30-second audit checks 22 rules — no account needed.",
  metadataBase: new URL("https://grademy.site"),
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Grade My Site — Free Website Audit for Local Businesses",
    description:
      "Find out why your local business website isn't getting calls. Free 30-second audit checks 22 rules — no account needed.",
    url: "https://grademy.site",
    siteName: "GradeMySite",
    locale: "en_GB",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Grade My Site — Free Website Audit for Local Businesses",
    description:
      "Find out why your local business website isn't getting calls. Free 30-second audit checks 22 rules — no account needed.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
