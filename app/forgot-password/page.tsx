"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { emailValido } from "@/lib/users";

const inputClasse =
  "my-2 w-full rounded-lg bg-gray-100 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 outline-none focus:ring-2 focus:ring-gray-400";

const botaoClasse =
  "mt-3 rounded-lg bg-black px-11 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60";

const botaoPainelClasse =
  "mt-3 inline-block rounded-lg border border-white bg-transparent px-11 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/10";

type Etapa = "email" | "codigo" | "senha" | "ok";

async function chamar(url: string, corpo: unknown) {
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const dados = await r.json().catch(() => ({}));
    return { ok: r.ok, dados: dados as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      dados: { error: "Sem conexão com o servidor. Tente de novo." } as Record<string, unknown>,
    };
  }
}

export default function EsqueciSenhaPage() {
  const [etapa, setEtapa] = useState<Etapa>("email");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [token, setToken] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [info, setInfo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [espera, setEspera] = useState(0); // segundos até poder pedir novo código

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  // Etapa 1: só o e-mail. O servidor confere se está cadastrado e envia o código.
  async function enviarCodigo(e?: React.FormEvent) {
    e?.preventDefault();
    setErro("");
    setInfo("");
    if (!emailValido(email)) {
      setErro("Digite um e-mail válido.");
      return;
    }
    setCarregando(true);
    const r = await chamar("/api/recuperar/enviar", { email: email.trim() });
    setCarregando(false);

    if (!r.ok) {
      if (typeof r.dados.espera === "number") setEspera(r.dados.espera);
      setErro(String(r.dados.error ?? "Não foi possível enviar o código."));
      return;
    }
    setCodigo("");
    setEspera(60);
    setInfo(`Enviamos um código de 6 números para ${email.trim()}.`);
    setEtapa("codigo");
  }

  // Etapa 2: confere o código de 6 dígitos.
  async function verificarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (!/^\d{6}$/.test(codigo)) {
      setErro("Digite os 6 números do código.");
      return;
    }
    setCarregando(true);
    const r = await chamar("/api/recuperar/verificar", { email: email.trim(), codigo });
    setCarregando(false);

    if (!r.ok) {
      setErro(String(r.dados.error ?? "Código inválido."));
      return;
    }
    setToken(String(r.dados.token));
    setInfo("");
    setEtapa("senha");
  }

  // Etapa 3: só aqui a nova senha pode ser escolhida.
  async function redefinirSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (novaSenha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (novaSenha !== confirmar) {
      setErro("As senhas não coincidem.");
      return;
    }
    setCarregando(true);
    const r = await chamar("/api/recuperar/redefinir", {
      email: email.trim(),
      token,
      novaSenha,
    });
    setCarregando(false);

    if (!r.ok) {
      setErro(String(r.dados.error ?? "Não foi possível alterar a senha."));
      return;
    }
    setEtapa("ok");
  }

  const titulo =
    etapa === "email"
      ? "Esqueci a senha"
      : etapa === "codigo"
      ? "Digite o código"
      : "Nova senha";

  const passo = etapa === "email" ? 1 : etapa === "codigo" ? 2 : 3;

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent px-4">
      <div className="relative min-h-[520px] w-[768px] max-w-full overflow-hidden rounded-[30px] bg-white shadow-[0_5px_15px_rgba(0,0,0,0.35)] ring-1 ring-white/10">
        {/* ---------- Formulário ---------- */}
        <div className="absolute left-0 top-0 h-full w-full md:w-1/2">
          {etapa === "ok" ? (
            <div className="flex h-full flex-col items-center justify-center bg-white px-10 text-center">
              <h1 className="mb-3 text-3xl font-bold text-gray-900">Senha alterada!</h1>
              <p className="mb-2 text-sm text-gray-600">
                Sua senha foi redefinida. Agora é só entrar com a nova senha.
              </p>
              <Link href="/" className={botaoClasse}>
                Ir para o login
              </Link>
            </div>
          ) : (
            <form
              onSubmit={
                etapa === "email"
                  ? enviarCodigo
                  : etapa === "codigo"
                  ? verificarCodigo
                  : redefinirSenha
              }
              className="flex h-full flex-col items-center justify-center bg-white px-10"
            >
              <span className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-400">
                Passo {passo} de 3
              </span>
              <h1 className="mb-4 text-center text-3xl font-bold text-gray-900">{titulo}</h1>

              {etapa === "email" && (
                <>
                  <span className="mb-2 text-center text-xs text-gray-500">
                    informe o e-mail cadastrado na sua conta e enviaremos um código de 6 números
                  </span>
                  <input
                    type="email"
                    placeholder="E-mail da conta"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClasse}
                  />
                </>
              )}

              {etapa === "codigo" && (
                <>
                  {info && <span className="mb-2 text-center text-xs text-gray-500">{info}</span>}
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    required
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className={`${inputClasse} text-center font-mono text-2xl tracking-[0.5em]`}
                    aria-label="Código de 6 números"
                  />
                  <button
                    type="button"
                    disabled={espera > 0 || carregando}
                    onClick={() => void enviarCodigo()}
                    className="mt-1 text-xs text-gray-600 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
                  >
                    {espera > 0 ? `Reenviar código em ${espera}s` : "Reenviar código"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErro("");
                      setInfo("");
                      setEtapa("email");
                    }}
                    className="mt-1 text-xs text-gray-600 hover:underline"
                  >
                    Usar outro e-mail
                  </button>
                </>
              )}

              {etapa === "senha" && (
                <>
                  <span className="mb-2 text-center text-xs text-gray-500">
                    código confirmado! escolha a nova senha
                  </span>
                  <input
                    type="password"
                    placeholder="Nova senha (mínimo 6 caracteres)"
                    required
                    autoComplete="new-password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    className={inputClasse}
                  />
                  <input
                    type="password"
                    placeholder="Confirmar nova senha"
                    required
                    autoComplete="new-password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    className={inputClasse}
                  />
                </>
              )}

              {erro && (
                <p role="alert" className="mt-1 text-center text-sm text-red-500">
                  {erro}
                </p>
              )}

              <button type="submit" disabled={carregando} className={botaoClasse}>
                {carregando
                  ? "Aguarde..."
                  : etapa === "email"
                  ? "Enviar código"
                  : etapa === "codigo"
                  ? "Confirmar código"
                  : "Redefinir senha"}
              </button>

              <Link href="/" className="mt-4 text-sm text-gray-600 hover:underline md:hidden">
                Voltar ao login
              </Link>
            </form>
          )}
        </div>

        {/* ---------- Painel lateral (só no computador/tablet) ---------- */}
        <div className="absolute left-1/2 top-0 hidden h-full w-1/2 overflow-hidden rounded-[150px_0_0_100px] md:block">
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-r from-gray-700 to-black px-8 text-center text-white">
            <h1 className="text-3xl font-bold">Lembrou da senha?</h1>
            <p className="my-5 text-sm leading-5 tracking-wide">
              Volte para a tela de login e entre com os seus dados.
            </p>
            <Link href="/" className={botaoPainelClasse}>
              Voltar ao login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
