import type { Metadata } from "next";
import "reactflow/dist/style.css";
import "./globals.css";

const SITE_URL = "https://aerograph-academy.netlify.app";
const SITE_TITLE =
  "AeroGraph Academy | Spanner Graph vs. Databricks Genie vs. Fabric IQ";
const SITE_DESCRIPTION =
  "Interactive engineering guide and live hub disruption simulator comparing Google Cloud Spanner Graph, Databricks Genie Ontology (Unity Catalog Pages), and Microsoft Fabric IQ.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  authors: [
    {
      name: "Manikandan Muthiah",
      url: "https://manikandanmuthiah.com/",
    },
  ],
  creator: "Manikandan Muthiah",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "AeroGraph Academy",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-cockpit-950 text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
