import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Groq Chat Interface",
  description: "A proof-of-concept chat interface powered by Groq's ultra-fast LLM inference API.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}