import type { Metadata } from "next";
import "./globals.css";
import { DataProvider } from "./components/data-provider";

export const metadata: Metadata = {
  title: { default: "ApprenticeLog", template: "%s · ApprenticeLog" },
  description: "A free, browser-based logbook for trade apprentices. Log hours, track competency sign-offs, and export your record — replacing paper books that go missing. Your data stays in your browser.",
  keywords: ["trade apprentice", "apprenticeship logbook", "electrician apprentice", "skill sign-off", "hours tracking"],
  openGraph: {
    title: "ApprenticeLog — Trade Apprenticeship Logbook",
    description: "A free, local-first logbook: log hours, record supervisor sign-offs, export to CSV.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><DataProvider>{children}</DataProvider></body>
    </html>
  );
}
