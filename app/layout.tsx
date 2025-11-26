import type { Metadata } from "next";
import ClientFooter from "./ClientFooter";
import { Geist, Geist_Mono } from "next/font/google";
import AdminHeader from "@/app/components/AdminHeader";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WigoAI - RAG chat",
  description: "AI-powered RAG chat application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="min-h-screen flex flex-col">
          <AdminHeader />

          <main className="flex-1">
            {children}
          </main>

          {/* Footer year moved to ClientFooter to avoid hydration mismatch */}
          <ClientFooter />
        </div>
      </body>
    </html>
  );
}