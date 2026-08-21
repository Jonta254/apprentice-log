import type { Metadata } from "next";
import "./globals.css";
import "./product.css";
import "./workspace.css";
import { DataProvider } from "./components/data-provider";
export const metadata: Metadata = {
  title: { default: "Apprentice Log", template: "%s | Apprentice Log" },
  description: "A local-first apprenticeship logbook for practical work, competency evidence, supervisor review and portable reports.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><DataProvider>{children}</DataProvider></body></html>;
}
