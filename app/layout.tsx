import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitHub Project Inspector",
  description: "Manually trigger AI-powered static inspection of GitHub repositories with Groq, reports, Discord notifications and reminders.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>{children}</body></html>
  );
}
