import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AeroGraph Academy | Spanner Graph vs. Databricks Genie vs. Fabric IQ",
  description:
    "Interactive engineering guide and live hub disruption simulator comparing Google Cloud Spanner Graph, Databricks Genie Ontology (Unity Catalog Pages), and Microsoft Fabric IQ.",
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
