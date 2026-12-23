import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
});

const titulo = "Maitê, a IA da Neuron para restaurantes";
const descricao =
  "A Maitê usa as câmeras do salão para mostrar o estado de cada mesa e há quanto tempo os clientes esperam. Candidate seu restaurante ao piloto.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: titulo, template: "%s | Neuron" },
  description: descricao,
  openGraph: {
    title: titulo,
    description: descricao,
    locale: "pt_BR",
    type: "website",
    siteName: "Neuron",
  },
};

export const viewport: Viewport = { themeColor: "#020a17" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="bg-porcelana font-sans text-noite antialiased">
        {children}
      </body>
    </html>
  );
}
