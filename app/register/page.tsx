"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usuariosStore, sessaoStore, emailValido, type Usuario } from "@/lib/users";
import { statusRemoto, cadastrarRemoto } from "@/lib/sync";

export default function RegisterPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState(false);

  useEffect(() => { setPronto(true); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario || !senha) {
      setErro("Preencha usuário e senha.");
      return;
    }
    if (!emailValido(email)) {
      setErro("Digite um e-mail válido.");
      return;
    }
    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }
    const status = await statusRemoto();
    let novo: Usuario;
    if (status.ativo) {
      const resultado = await cadastrarRemoto(usuario, senha, email);
      if (!resultado.ok) { setErro(resultado.erro); return; }
      novo = resultado.usuario as Usuario;
    } else {
      if (usuariosStore.existe(usuario)) { setErro("Esse nome de usuário já existe."); return; }
      if (usuariosStore.emailExiste(email)) { setErro("Esse e-mail já está cadastrado em outra conta."); return; }
      novo = usuariosStore.criar(usuario, senha, email);
    }
    sessaoStore.set(novo);
    router.push("/dashboard");
  }

  if (!pronto) return null;

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center px-5">
      <div className="w-full max-w-[450px] rounded-2xl border-2 border-gray-400 p-10 text-white">
        <h1 className="text-center text-4xl font-bold mb-10">Criar Conta</h1>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="flex items-center rounded-full border-2 border-gray-400 px-5 h-[55px]">
            <input
              type="text"
              placeholder="Usuário"
              required
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              className="w-full bg-transparent outline-none text-white placeholder-white"
            />
          </div>

          <div className="flex items-center rounded-full border-2 border-gray-400 px-5 h-[55px]">
            <input
              type="email"
              placeholder="E-mail (usado para recuperar a senha)"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent outline-none text-white placeholder-white"
            />
          </div>

          <div className="flex items-center rounded-full border-2 border-gray-400 px-5 h-[55px]">
            <input
              type="password"
              placeholder="Senha (mínimo 6 caracteres)"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full bg-transparent outline-none text-white placeholder-white"
            />
          </div>

          <div className="flex items-center rounded-full border-2 border-gray-400 px-5 h-[55px]">
            <input
              type="password"
              placeholder="Confirmar Senha"
              required
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              className="w-full bg-transparent outline-none text-white placeholder-white"
            />
          </div>

          {erro && <p className="text-center text-sm text-red-300">{erro}</p>}

          <button
            type="submit"
            className="w-full rounded-full bg-lime-300 py-3 font-bold text-[#101810] transition-colors hover:bg-lime-200"
          >
            Criar Conta
          </button>

          <p className="text-center text-sm">
            Já tem uma conta?{" "}
            <Link href="/" className="font-bold hover:underline">Fazer login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
