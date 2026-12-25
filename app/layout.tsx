import type { Metadata } from "next";
import { Chakra_Petch, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { YEARS_OF_EXPERIENCE } from "@/lib/career";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.aprilio.dev"),
  title: "Rangga Aprilio Utama | Fullstack Developer Portfolio",
  description: `Experienced Fullstack Developer with ${YEARS_OF_EXPERIENCE} years of expertise in web development across React, Vue, Node.js, TypeScript, and Golang, now also building agentic AI systems.`,
  keywords: [
    "Fullstack Developer",
    "Web Development",
    "React",
    "TypeScript",
    "Node.js",
    "Vue",
    "Golang",
    "UI/UX Design",
    "Agentic AI",
    "Multi-agent Systems",
  ],
  authors: [{ name: "Rangga Aprilio Utama" }],
  creator: "Rangga Aprilio Utama",
  publisher: "Rangga Aprilio Utama",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.aprilio.dev",
    title: "Rangga Aprilio Utama | Fullstack Developer Portfolio",
    description: `Experienced Fullstack Developer with ${YEARS_OF_EXPERIENCE} years of expertise in web development, now also building agentic AI systems.`,
    siteName: "Rangga Aprilio Utama Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rangga Aprilio Utama | Fullstack Developer",
    description: `Experienced Fullstack Developer with ${YEARS_OF_EXPERIENCE} years of expertise in web development, now also building agentic AI systems.`,
    creator: "@ranggaAprilio",
  },
  verification: {
    google: process.env.GOOGLE_VERIFICATION_ID, // You'll need to add your actual Google verification ID
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${chakraPetch.variable} ${jetbrainsMono.variable} font-sans`}
      >
        {/* Entrance animations render at opacity 0; without JS nothing would reveal them. */}
        <noscript>
          <style>
            {
              "[style*=opacity\\:0]:not([aria-hidden]){opacity:1!important;transform:none!important;filter:none!important}"
            }
          </style>
        </noscript>
        {children}
        <p className="mx-auto w-full max-w-6xl px-6 pt-4 pb-8 text-center text-xs text-muted-foreground">
          Built with Next.js and Tailwind CSS
        </p>
      </body>
    </html>
  );
}
