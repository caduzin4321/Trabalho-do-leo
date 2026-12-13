
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sessaoStore, type Usuario } from "@/lib/users";
import { loginRemoto, aplicarDados } from "@/lib/sync";

export default function CadastroVerificado({
  voltar,
}: {
  voltar: () => void;
}) {
  const router = useRouter();

  const [etapa, setEtapa] = useState(0);
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [token, setToken] = useState("");
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [busy, setBusy] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const pontos = senha
    ? Math.min(
        4,
        1 +
          Number(senha.length >= 8) +
          Number(senha.length >= 12) +
          Number(/[A-Z]/.test(senha) && /\d/.test(senha)) +
          Number(/[^a-zA-Z0-9]/.test(senha))
      )
    : 0;

  const cores = [
    "#e2e8f0",
    "#ef4444",
    "#f59e0b",
    "#84cc16",
    "#16a34a",
  ];

  const niveis = [
    "Digite uma senha",
    "Senha fraca",
    "Senha média",
    "Senha forte",
    "Senha muito forte",
  ];

  const campo =
    "w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2.5 text-sm text-slate-900 outline-none transition-all duration-200 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/30";

  async function enviar(acao: string) {
    const resposta = await fetch(
      "/api/cadastro/verificacao",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          acao,
          email: email.trim().toLowerCase(),
          codigo,
        }),
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.error || "Não foi possível realizar a verificação."
      );
    }

    return dados;
  }

  async function reenviarCodigo() {
    if (busy) return;

    setBusy(true);
    setErro("");
    setSucesso("");

    try {
      await enviar("enviar");

      setCodigo("");
      setSucesso("Um novo código foi enviado ao seu e-mail.");
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : "Não foi possível reenviar o código."
      );
    } finally {
      setBusy(false);
    }
  }

  function alterarEmail() {
    setEtapa(0);
    setCodigo("");
    setToken("");
    setSenha("");
    setConfirmar("");
    setErro("");
    setSucesso("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy) return;

    setBusy(true);
    setErro("");
    setSucesso("");

    try {
      // ETAPA 1: Enviar código para o e-mail

      if (etapa === 0) {
        await enviar("enviar");

        setEtapa(1);
        setSucesso("Código enviado com sucesso.");

        return;
      }

      // ETAPA 2: Verificar o código recebido

      if (etapa === 1) {
        if (codigo.length !== 6) {
          throw new Error("Informe o código de seis dígitos.");
        }

        const dados = await enviar("verificar");

        setToken(dados.token);
        setEtapa(2);
        setSucesso("E-mail verificado com sucesso.");

        return;
      }

      // ETAPA 3: Criar a conta

      if (nome.trim().length < 2) {
        throw new Error(
          "O nome de usuário precisa ter pelo menos 2 caracteres."
        );
      }

      if (senha.length < 6) {
        throw new Error(
          "A senha precisa ter pelo menos 6 caracteres."
        );
      }

      if (senha !== confirmar) {
        throw new Error("As senhas não coincidem.");
      }

      if (!token) {
        throw new Error("Verifique seu e-mail novamente.");
      }

      const resposta = await fetch("/api/db/cadastro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          token,
          nomeUsuario: nome.trim(),
          senha,
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.error || "Não foi possível criar a conta."
        );
      }

      // Login automático após criar a conta

      const login = await loginRemoto(nome.trim(), senha);

      if (login.tipo === "ok") {
        aplicarDados(login.dados);

        // Correção do erro de tipagem do TypeScript

        sessaoStore.set(login.usuario as Usuario);

        router.push("/dashboard");
      } else {
        voltar();
      }
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : "Ocorreu um erro de conexão."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-sm space-y-4 text-slate-900"
    >
      {/* Cabeçalho */}

      <div>
        <h2 className="text-2xl font-bold">
          Criar conta
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Crie sua conta para acessar o Nexo.
        </p>
      </div>

      {/* Indicador das etapas */}

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                item <= etapa
                  ? "bg-lime-500"
                  : "bg-slate-200"
              }`}
            />
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Etapa {etapa + 1} de 3 —{" "}
          {
            [
              "Seu e-mail",
              "Verificação",
              "Dados da conta",
            ][etapa]
          }
        </p>
      </div>

      {/* Conteúdo animado */}

      <div
        key={etapa}
        className="cadastro-etapa space-y-4"
      >
        {/* ETAPA 1 */}

        {etapa === 0 && (
          <>
            <div className="rounded-lg bg-slate-100 p-3">
              <p className="text-sm text-slate-600">
                Informe seu e-mail. Enviaremos um código de
                verificação para confirmar que ele pertence a você.
              </p>
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Endereço de e-mail</span>

              <input
                className={campo}
                type="email"
                placeholder="seuemail@exemplo.com"
                required
                autoComplete="email"
                value={email}
                disabled={busy}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </>
        )}

        {/* ETAPA 2 */}

        {etapa === 1 && (
          <>
            <div className="rounded-lg border border-lime-200 bg-lime-50 p-4">
              <p className="text-sm font-semibold text-green-800">
                Verifique seu e-mail
              </p>

              <p className="mt-1 break-all text-sm text-green-700">
                Enviamos um código para {email}.
              </p>
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Código de verificação</span>

              <input
                className={`${campo} text-center text-2xl font-bold tracking-[0.4em]`}
                required
                pattern="[0-9]{6}"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={codigo}
                disabled={busy}
                onChange={(e) =>
                  setCodigo(
                    e.target.value.replace(/\D/g, "").slice(0, 6)
                  )
                }
              />
            </label>

            <p className="text-xs leading-relaxed text-slate-500">
              O código é válido por 10 minutos. Caso não encontre
              o e-mail, confira a caixa de spam.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={reenviarCodigo}
              className="text-sm font-medium text-green-700 transition-colors hover:text-green-900 hover:underline disabled:opacity-50"
            >
              Reenviar código
            </button>
          </>
        )}

        {/* ETAPA 3 */}

        {etapa === 2 && (
          <>
            <div className="rounded-lg border border-green-200 bg-green-50 p-3">
              <p className="text-sm font-semibold text-green-700">
                ✓ E-mail verificado
              </p>

              <p className="mt-1 break-all text-xs text-green-600">
                {email}
              </p>
            </div>

            {/* Nome de usuário */}

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Nome de usuário</span>

              <input
                className={campo}
                placeholder="Escolha seu nome de usuário"
                required
                minLength={2}
                maxLength={40}
                autoComplete="username"
                value={nome}
                disabled={busy}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>

            {/* Senha */}

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Senha</span>

              <input
                className={campo}
                type={mostrarSenha ? "text" : "password"}
                placeholder="Escolha sua senha"
                required
                minLength={6}
                autoComplete="new-password"
                value={senha}
                disabled={busy}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>

            {/* Medidor de força */}

            <div className="space-y-2">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((item) => (
                  <span
                    key={item}
                    className="h-1.5 flex-1 rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor:
                        item <= pontos
                          ? cores[pontos]
                          : "#e2e8f0",
                    }}
                  />
                ))}
              </div>

              <p
                aria-live="polite"
                className="text-xs font-semibold"
                style={{
                  color: pontos === 0 ? "#64748b" : cores[pontos],
                }}
              >
                {niveis[pontos]}
              </p>

              <p className="text-xs text-slate-500">
                Mínimo de 6 caracteres. O medidor é apenas
                informativo. Você não precisa usar símbolos,
                números ou letras maiúsculas.
              </p>
            </div>

            {/* Confirmar senha */}

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Confirmar senha</span>

              <input
                className={campo}
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha novamente"
                required
                autoComplete="new-password"
                value={confirmar}
                disabled={busy}
                onChange={(e) => setConfirmar(e.target.value)}
              />
            </label>

            {confirmar && (
              <p
                className={`text-xs ${
                  senha === confirmar
                    ? "text-green-600"
                    : "text-red-500"
                }`}
              >
                {senha === confirmar
                  ? "✓ As senhas coincidem"
                  : "As senhas não coincidem"}
              </p>
            )}

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={mostrarSenha}
                onChange={(e) =>
                  setMostrarSenha(e.target.checked)
                }
                className="accent-lime-500"
              />

              Mostrar senhas
            </label>
          </>
        )}
      </div>

      {/* Mensagens de erro */}

      {erro && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {erro}
        </div>
      )}

      {/* Mensagens de sucesso */}

      {sucesso && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {sucesso}
        </div>
      )}

      {/* Botão principal */}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-lime-300 py-3 font-bold text-slate-900 transition-all duration-200 hover:bg-lime-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" />
        )}

        {busy
          ? "Aguarde..."
          : [
              "Enviar código",
              "Verificar código",
              "Criar conta",
            ][etapa]}
      </button>

      {/* Alterar e-mail */}

      {etapa > 0 && (
        <button
          type="button"
          disabled={busy}
          onClick={alterarEmail}
          className="block w-full text-center text-sm text-slate-500 transition-colors hover:text-slate-900 hover:underline disabled:opacity-50"
        >
          Alterar e-mail
        </button>
      )}

      {/* Voltar para o login */}

      <div className="border-t border-slate-200 pt-4 text-center">
        <p className="text-sm text-slate-500">
          Já possui uma conta?{" "}
          <button
            type="button"
            disabled={busy}
            onClick={voltar}
            className="font-semibold text-green-700 transition-colors hover:text-green-900 hover:underline disabled:opacity-50"
          >
            Entrar
          </button>
        </p>
      </div>

      {/* Animação suave entre as etapas */}

      <style jsx>{`
        .cadastro-etapa {
          animation: cadastroEntrada 250ms ease-out both;
        }

        @keyframes cadastroEntrada {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .cadastro-etapa {
            animation: none;
          }
        }
      `}</style>
    </form>
  );
}
