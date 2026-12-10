import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { Flash } from "@/components/flash";
import { supabaseConfigured } from "@/lib/supabase/env";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "BalikGamit – DNSC Lost & Found", template: "%s · BalikGamit" },
  description:
    "AI-assisted campus lost-and-found system for Davao del Norte State College. Balik gamit: the return of belongings.",
};

export const viewport: Viewport = { themeColor: "#17703d" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {supabaseConfigured ? (
          <Header />
        ) : (
          <div className="bg-sun-100 p-3 text-center text-sm text-sun-700">
            Supabase is not configured. Copy <code>.env.example</code> to <code>.env.local</code> and add your keys.
          </div>
        )}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          {children}
        </main>
        <footer className="border-t border-brand-900/10 py-6 text-center text-xs text-brand-900/50">
          BalikGamit · Institute of Computing, Davao del Norte State College · IT 415 Final Project
        </footer>
        <Suspense>
          <Flash />
        </Suspense>
      </body>
    </html>
  );
}
