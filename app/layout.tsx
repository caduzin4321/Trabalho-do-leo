import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppSidebar from "@/components/AppSidebar";
import DbSync from "@/components/DbSync";
import TemaSync from "@/components/TemaSync";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nexo | Gerenciamento de Rede",
  description:
    "Sistema para gerenciamento de salas, inventário, usuários e equipamentos da rede escolar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Aplica o tema salvo antes da página aparecer, sem piscar */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('tema'),p=location.pathname;if(t==='claro'&&p!=='/'&&p!=='/forgot-password'){document.documentElement.setAttribute('data-tema','claro')}}catch(e){}",
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <DbSync />
        <TemaSync />
        <AppSidebar>{children}</AppSidebar>
      </body>
    </html>
  );
}