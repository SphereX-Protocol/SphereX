import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/lib/i18n";
import { WalletProvider } from "@/components/WalletContext";
import { WalletModal } from "@/components/WalletModal";
import { SphereStoreProvider } from "@/lib/sphereStore";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#f4f4f5" },
  ],
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://spherex.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "SphereX | Sovereign Builder Identity & Earn on TEIZA",
  description:
    "Claim your .teiza sovereign passport, build a verifiable Proof-of-Work portfolio, and compete in open and Shariah-ready zero-yield bounties and hackathons paid in MYRC, TEIZA, and USDC.",
  openGraph: {
    title: "SphereX | Sovereign Builder Identity & Earn on TEIZA",
    description:
      "W3C DID identity, ERC-5192 Soulbound Proof-of-Work credentials, and open or Shariah-ready zero-yield bounty escrow on TEIZA Devnet (36854461).",
    siteName: "SphereX",
    type: "website",
    images: [{ url: "/images/spherex-hero.jpg", width: 1200, height: 630, alt: "SphereX on TEIZA" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SphereX | Sovereign Builder Identity & Earn on TEIZA",
    description:
      "Claim your .teiza passport, learn TEIZA, and earn MYRC, TEIZA, and USDC in open and Shariah-ready zero-yield pools.",
    images: ["/images/spherex-hero.jpg"],
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('spherex-theme');
    var root = document.documentElement;
    if (t === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    var l = localStorage.getItem('spherex-locale-v1');
    if (l && ['en','ms','id','tg','ar','kk','uz','tr','de','ja','ko'].indexOf(l) !== -1) {
      root.lang = l;
      root.dir = l === 'ar' ? 'rtl' : 'ltr';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-fg antialiased">
        <I18nProvider>
          <WalletProvider>
            <SphereStoreProvider>
              {children}
              <WalletModal />
            </SphereStoreProvider>
          </WalletProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
