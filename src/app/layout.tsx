import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "JobPing — new jobs, matched to you, in your inbox every morning", template: "%s · JobPing" },
  description:
    "Tell JobPing what job you want once. It searches company career pages and remote job boards every day and emails you only the matches, at the time you choose.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "JobPing", statusBarStyle: "default" },
  openGraph: { title: "JobPing", description: "Your daily job matches, by email.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#fbfaf8", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
