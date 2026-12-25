import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/shell";

const anek = Anek_Bangla({ subsets: ["latin", "bengali"], variable: "--font-anek", axes: ["wdth"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "RealHour: what a gig hour really leaves in your pocket", template: "%s | RealHour" },
  description: "RealHour shows immigrant gig workers what an hour really pays after car costs and tax, then plans the week around it. English and Bangla.",
};
export const viewport: Viewport = { themeColor: "#17212b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
