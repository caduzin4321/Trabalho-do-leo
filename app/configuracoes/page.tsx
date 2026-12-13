"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DispositivosConfig from "@/components/DispositivosConfig";
import Link from "next/link";
import Locais from "@/app/locais/page";
import Cabeamento from "@/app/cabeamento/page";
import Certificacao from "@/app/certificacao/page";
import { PontosRedeTab, PatchPanelsTab, SwitchesTab } from "@/components/InventarioCompleto";
import { sessaoStore, usuariosStore, type Sessao } from "@/lib/users";
import { atualizarConta } from "@/lib/conta";
import { lerTema, salvarTema, type Tema } from "@/lib/tema";
import { Input, Label, Button } from "@/components/ui";

type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

function MensagemAviso({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;
  return (
    <p
      role={aviso.tipo === "erro" ? "alert" : "status"}
      className={`mt-3 text-sm ${aviso.tipo === "erro" ? "text-red-400" : "text-green-400"}`}
    >
      {aviso.texto}
    </p>
  );
}

export default function ConfiguracoesPage() {
  const router = useRouter();
  const [aba, setAba] = useState("infraestrutura");
  const [equip, setEquip] = useState("switches");
  const [rede, setRede] = useState("pontos");
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [emailAtual, setEmailAtual] = useState("");
  const [tema, setTema] = useState<Tema>("escuro");

  // Dados da conta
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senhaDados, setSenhaDados] = useState("");
  const [avisoDados, setAvisoDados] = useState<Aviso>(null);
  const [salvandoDados, setSalvandoDados] = useState(false);

  // Senha
  const [senhaAntiga, setSenhaAntiga] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [avisoSenha, setAvisoSenha] = useState<Aviso>(null);
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  function carregar() {
    const s = sessaoStore.get();
    if (!s) {
      router.replace("/");
      return;
    }
    setSessao(s);
    const eu = usuariosStore.list().find((u) => u.id === s.id);
    setEmailAtual(eu?.email ?? "");
    setNome(s.nomeUsuario);
    setEmail(eu?.email ?? "");
  }

  useEffect(() => {
    carregar();
    setTema(lerTema());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function escolherTema(t: Tema) {
    setTema(t);
    salvarTema(t);
  }

  async function salvarDados(e: React.FormEvent) {
    e.preventDefault();
    setAvisoDados(null);
    if (!sessao) return;

    const mudancas: { nomeUsuario?: string; email?: string } = {};
    if (nome.trim() !== sessao.nomeUsuario) mudancas.nomeUsuario = nome.trim();
    if (email.trim().toLowerCase() !== emailAtual.toLowerCase()) mudancas.email = email.trim();
    if (!mudancas.nomeUsuario && !mudancas.email) {
      setAvisoDados({ tipo: "erro", texto: "Você não alterou nenhum dado." });
      return;
    }
    if (!senhaDados) {
      setAvisoDados({ tipo: "erro", texto: "Digite sua senha atual para confirmar." });
      return;
    }

    setSalvandoDados(true);
    const r = await atualizarConta(senhaDados, mudancas);
    setSalvandoDados(false);

    if (!r.ok) {
      setAvisoDados({ tipo: "erro", texto: r.erro });
      return;
    }
    setSenhaDados("");
    carregar();
    setAvisoDados({ tipo: "ok", texto: "Dados atualizados com sucesso." });
  }

  async function salvarSenha(e: React.FormEvent) {
    e.preventDefault();
    setAvisoSenha(null);
    if (!senhaAntiga) {
      setAvisoSenha({ tipo: "erro", texto: "Digite sua senha atual." });
      return;
    }
    if (novaSenha.length < 6) {
      setAvisoSenha({ tipo: "erro", texto: "A nova senha precisa ter pelo menos 6 caracteres." });
      return;
    }
    if (novaSenha !== confirmar) {
      setAvisoSenha({ tipo: "erro", texto: "As senhas não coincidem." });
      return;
    }

    setSalvandoSenha(true);
    const r = await atualizarConta(senhaAntiga, { novaSenha });
    setSalvandoSenha(false);

    if (!r.ok) {
      setAvisoSenha({ tipo: "erro", texto: r.erro });
      return;
    }
    setSenhaAntiga("");
    setNovaSenha("");
    setConfirmar("");
    setAvisoSenha({ tipo: "ok", texto: "Senha alterada com sucesso." });
  }

  if (!sessao) return null;

  return (
    <div className="min-h-screen px-5 py-16">
      <div className="mx-auto max-w-none">
        <div className="mb-8">
          <p className="mb-2 text-sm text-lime-300">Sistema / Configurações</p>
          <h1 className="text-3xl font-bold text-white">Configurações</h1>
          <p className="mt-2 text-slate-400">
            Gerencie suas informações e preferências do sistema.
          </p>
        </div>

        <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-white/10" aria-label="Configurações">
          {(sessao.isAdmin ? ["Infraestrutura", "Equipamentos", "Dispositivos", "Rede", "Qualidade", "Sistema"] : ["Sistema"]).map(nome => <button key={nome} type="button" onClick={() => setAba(nome.toLowerCase())} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm ${ (sessao.isAdmin ? aba : "sistema") === nome.toLowerCase() ? "border-lime-300 bg-lime-300/10 text-lime-300" : "border-transparent text-slate-400"}`}>{nome}</button>)}
        </nav>
        {sessao.isAdmin && aba === "infraestrutura" && <Locais />}
        {sessao.isAdmin && aba === "equipamentos" && <div className="space-y-4"><div className="flex gap-3"><Button onClick={() => setEquip("switches")}>Switches</Button><Button onClick={() => setEquip("patch")}>Patch Panels</Button></div>{equip === "switches" ? <SwitchesTab /> : <PatchPanelsTab />}</div>}
        {sessao.isAdmin && aba === "dispositivos" && <DispositivosConfig />}
        {sessao.isAdmin && aba === "rede" && <div className="space-y-4"><div className="flex gap-3"><Button onClick={() => setRede("pontos")}>Pontos de rede</Button><Button onClick={() => setRede("cabos")}>Cabeamento</Button></div>{rede === "pontos" ? <PontosRedeTab /> : <Cabeamento />}</div>}
        {sessao.isAdmin && aba === "qualidade" && <Certificacao />}
        {(!sessao.isAdmin || aba === "sistema") && <>
        {/* Perfil */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111D2A] p-6">
          <h2 className="mb-5 text-xl font-semibold text-white">Perfil do usuário</h2>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-lime-300 text-2xl font-bold text-[#101810]">
              {sessao.nomeUsuario.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-semibold text-white">{sessao.nomeUsuario}</h3>
              <p className="truncate text-sm text-slate-400">
                {emailAtual || "Nenhum e-mail cadastrado"}
              </p>
              <p className="text-sm text-slate-400">
                {sessao.isAdmin ? "Administrador" : "Usuário comum"}
              </p>
            </div>
          </div>
        </section>

        {/* Dados da conta */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111D2A] p-6">
          <h2 className="mb-1 text-xl font-semibold text-white">Dados da conta</h2>
          <p className="mb-5 text-sm text-slate-400">
            Altere seu nome de usuário e o e-mail usado para recuperar a senha.
            {!emailAtual && " Cadastre um e-mail para poder recuperar sua senha depois."}
          </p>

          <form onSubmit={salvarDados} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Nome de usuário</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={40}
                autoComplete="username"
                required
              />
            </div>
            <div>
              <Label>E-mail</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="sm:col-span-2 sm:max-w-sm">
              <Label>Senha atual (para confirmar)</Label>
              <Input
                type="password"
                value={senhaDados}
                onChange={(e) => setSenhaDados(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={salvandoDados} className="disabled:opacity-60">
                {salvandoDados ? "Salvando..." : "Salvar dados"}
              </Button>
              <MensagemAviso aviso={avisoDados} />
            </div>
          </form>
        </section>

        {/* Segurança */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111D2A] p-6">
          <h2 className="mb-1 text-xl font-semibold text-white">Alterar senha</h2>
          <p className="mb-5 text-sm text-slate-400">
            Escolha uma senha nova com pelo menos 6 caracteres.
          </p>

          <form onSubmit={salvarSenha} className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Senha atual</Label>
              <Input
                type="password"
                value={senhaAntiga}
                onChange={(e) => setSenhaAntiga(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <div>
              <Label>Nova senha</Label>
              <Input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div>
              <Label>Confirmar nova senha</Label>
              <Input
                type="password"
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={salvandoSenha} className="disabled:opacity-60">
                {salvandoSenha ? "Salvando..." : "Alterar senha"}
              </Button>
              <MensagemAviso aviso={avisoSenha} />
              <p className="mt-4 text-sm text-slate-400">
                Esqueceu a senha atual?{" "}
                <Link href="/forgot-password" className="font-medium text-lime-300 hover:text-lime-200">
                  Recuperar por e-mail
                </Link>
              </p>
            </div>
          </form>
        </section>

        {/* Preferências */}
        <section className="mb-6 rounded-xl border border-white/10 bg-[#111D2A] p-6">
          <h2 className="mb-3 text-xl font-semibold text-white">Preferências do sistema</h2>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 py-4">
            <div>
              <p className="font-medium text-white">Tema visual</p>
              <p className="text-sm text-slate-400">
                Escolha entre o tema escuro e o tema claro. Vale neste navegador.
              </p>
            </div>

            <div role="group" aria-label="Tema visual" className="flex gap-2">
              <button
                type="button"
                aria-pressed={tema === "escuro"}
                onClick={() => escolherTema("escuro")}
                className={`rounded-lg px-4 py-2 text-sm transition-colors ${
                  tema === "escuro"
                    ? "bg-lime-300 font-bold text-[#101810]"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                Escuro
              </button>
              <button
                type="button"
                aria-pressed={tema === "claro"}
                onClick={() => escolherTema("claro")}
                className={`rounded-lg px-4 py-2 text-sm transition-colors ${
                  tema === "claro"
                    ? "bg-lime-300 font-bold text-[#101810]"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                Claro
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium text-white">Menu lateral</p>
              <p className="text-sm text-slate-400">
                Você pode recolher ou expandir o menu pelo botão lateral.
              </p>
            </div>
            <span className="text-sm text-green-400">Disponível</span>
          </div>
        </section>


        {/* Sobre */}
        <section className="rounded-xl border border-white/10 bg-[#111D2A] p-6">
          <h2 className="mb-3 text-xl font-semibold text-white">Sobre o sistema</h2>
          <p className="text-sm leading-7 text-slate-400">
            Nexo, sistema de gerenciamento de rede, desenvolvido para auxiliar na organização
            das salas, inventário de cabeamento, identificação dos equipamentos e testes de
            certificação da infraestrutura de rede.
          </p>
          <p className="mt-4 text-xs text-slate-400">Versão 1.0</p>
        </section>

        </>}
        <div className="mt-8">
          <Link href="/dashboard" className="text-sm font-medium text-lime-300 hover:text-lime-200">
            ← Voltar ao painel principal
          </Link>
        </div>
      </div>
    </div>
  );
}
