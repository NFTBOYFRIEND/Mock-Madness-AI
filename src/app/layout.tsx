import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mock Madness AI — Your exam preparation workspace",
  description: "A focused preparation workspace for SSC CHSL and government exams.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}