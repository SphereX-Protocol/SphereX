import type { Metadata, Viewport } from "next";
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

export const metadata: Metadata = {
  title: "SphereX — Sovereign Builder Identity & Earn on TEIZA",
  description:
    "Claim your .teiza sovereign passport, build a verifiable Proof-of-Work portfolio, and compete in zero-yield Ju'alah bounties and hackathons paid in MYRC, TEIZA, and USDC.",
  openGraph: {
    title: "SphereX — Sovereign Builder Identity & Earn on TEIZA",
    description:
      "W3C DID identity, ERC-5192 Soulbound Proof-of-Work credentials, and Ju'alah-compliant bounty escrow on TEIZA Devnet (36854461).",
    siteName: "SphereX",
    type: "website",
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
        <WalletProvider>
          <SphereStoreProvider>
            {children}
            <WalletModal />
          </SphereStoreProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
