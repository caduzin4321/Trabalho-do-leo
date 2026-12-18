import type { Metadata } from "next";
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import "./globals.css";
import "./nexo.css";
import AppSidebar from "@/components/AppSidebar";
import DbSync from "@/components/DbSync";
import TemaSync from "@/components/TemaSync";

export const metadata: Metadata = {
  title: "Nexo",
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
