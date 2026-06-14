import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PostHogProvider } from "@/components/drafted/posthog-provider";
import { PwaRegister } from "@/components/pwa-register";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

export const metadata: Metadata = {
  title: "Drafted OS · AI content engine for B2B founders",
  description:
    "Write LinkedIn posts in your exact voice. Show up consistently, build your audience, and generate inbound leads without spending hours writing.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Drafted OS",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon-dark.png", media: "(prefers-color-scheme: dark)" },
      { url: "/favicon-light.png", media: "(prefers-color-scheme: light)" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    title: "Drafted OS · AI content engine for B2B founders",
    description:
      "Write LinkedIn posts in your exact voice. Show up consistently, build your audience, and generate inbound leads without spending hours writing.",
    siteName: "Drafted OS",
    type: "website",
    url: "https://app.draftedos.com",
    images: [
      {
        url: "https://app.draftedos.com/Drafted-OS-og-image.png",
        width: 1200,
        height: 630,
        alt: "Drafted OS · AI content engine for B2B founders",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Drafted OS · AI content engine for B2B founders",
    description:
      "Write LinkedIn posts in your exact voice. Show up consistently, build your audience, and generate inbound leads without spending hours writing.",
    images: ["https://app.draftedos.com/Drafted-OS-og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <TooltipProvider>
            <PostHogProvider>{children}</PostHogProvider>
          </TooltipProvider>
        </ThemeProvider>
        <PwaRegister />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
