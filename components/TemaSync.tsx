"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { aplicarTema } from "@/lib/tema";

// Reaplica o tema escolhido a cada troca de página.
export default function TemaSync() {
  const pathname = usePathname();
  useEffect(() => {
    aplicarTema(pathname);
  }, [pathname]);
  return null;
}
