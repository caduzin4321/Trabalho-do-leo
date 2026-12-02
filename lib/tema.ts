// lib/tema.ts  (NAVEGADOR)
// Tema do site (escuro ou claro). A escolha fica guardada neste navegador.
// A página inicial (login) e a de recuperação de senha ficam sempre escuras.

export type Tema = "escuro" | "claro";

const CHAVE = "tema";
const ROTAS_ESCURAS = ["/", "/forgot-password"];

export function lerTema(): Tema {
  try {
    return window.localStorage.getItem(CHAVE) === "claro" ? "claro" : "escuro";
  } catch {
    return "escuro";
  }
}

export function aplicarTema(pathname?: string) {
  const rota = pathname ?? window.location.pathname;
  const html = document.documentElement;
  if (lerTema() === "claro" && !ROTAS_ESCURAS.includes(rota)) {
    html.setAttribute("data-tema", "claro");
  } else {
    html.removeAttribute("data-tema");
  }
}

export function salvarTema(tema: Tema) {
  try {
    window.localStorage.setItem(CHAVE, tema);
  } catch {
    /* sem armazenamento: o tema vale só até recarregar */
  }
  if (tema === "claro") document.documentElement.setAttribute("data-tema", "claro");
  else document.documentElement.removeAttribute("data-tema");
}
