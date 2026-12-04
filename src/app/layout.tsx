import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = { title: "PitchPilot — AI sales agent", description: "Turn any company into your next sales opportunity." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="font-sans">{children}</body></html>;
}
