import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Habits — Level up your life",
  description:
    "A phone-first habit tracker: build streaks, tick off daily habits, and watch your consistency grow.",
  applicationName: "Habits",
  appleWebApp: {
    capable: true,
    title: "Habits",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f2e9",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-mode="dark" data-accent="ember">
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
