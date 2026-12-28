import type { Metadata, Viewport } from "next";
import { Funnel_Display, Inter } from "next/font/google";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const funnel = Funnel_Display({ variable: "--font-funnel", subsets: ["latin"], weight: "600" });

const description = "Find the video formats that are breaking out in your niche, then make your own.";

export const metadata: Metadata = {
  title: { default: "UGC Theory", template: "%s | UGC Theory" },
  description,
  openGraph: { title: "UGC Theory", description, siteName: "UGC Theory", type: "website" },
};

export const viewport: Viewport = { interactiveWidget: "resizes-content", themeColor: "#FFFFFF" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${funnel.variable} h-full scroll-smooth antialiased motion-reduce:scroll-auto`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-full flex-col">
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
