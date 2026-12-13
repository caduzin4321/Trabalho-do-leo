
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import DispositivosConfig from "@/components/DispositivosConfig";

import {
  PontosRedeTab,
  PatchPanelsTab,
  SwitchesTab,
} from "@/components/InventarioCompleto";

import Cabeamento from "@/app/cabeamento/page";
import CertificacaoPage from "@/app/certificacao/page";

import { salasStore, type Sala } from "@/lib/salas";
import { sessaoStore, usuariosStore, type Sessao } from "@/lib/users";
import { atualizarConta } from "@/lib/conta";
import { lerTema, salvarTema, type Tema } from "@/lib/tema";
import { Input, Label, Button } from "@/components/ui";

type Aba =
  | "infraestrutura"
  | "equipamentos"
  | "dispositivos"
  | "rede"
  | "qualidade"
  | "sistema";

type Aviso = {
  tipo: "ok" | "erro";
  texto: string;
} | null;

const ABAS: {
  id: Aba;
  nome: string;
  icone: string;
}[] = [
  { id: "infraestrutura", nome: "Infraestrutura", icone: "▦" },
  { id: "equipamentos", nome: "Equipamentos", icone: "▤" },
  { id: "dispositivos", nome: "Dispositivos", icone: "▣" },
  { id: "rede", nome: "Rede", icone: "⌘" },
  { id: "qualidade", nome: "Qualidade", icone: "✓" },
  { id: "sistema", nome: "Sistema", icone: "⚙" },
];

const painel =
  "rounded-xl border border-white/10 bg-[#111D2A] p-5";

function MensagemAviso({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;

  return (
    <p
      role={aviso.tipo === "erro" ? "alert" : "status"}
      className={`mt-3 text-sm ${
        aviso.tipo === "erro"
          ? "text-red-400"
          : "text-lime-300"
      }`}
    >
      {aviso.texto}
    </p>
  );
}

function Infraestrutura() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [modal, setModal] = useState(false);
  const [id, setId] = useState("");
  const [nome, setNome] = useState("");
  const [bloco, setBloco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [pesquisa, setPesquisa] = useState("");
  const [aviso, setAviso] = useState<Aviso>(null);

  function carregar() {
    setSalas(salasStore.list());
  }

  useEffect(carregar, []);

  function adicionar() {
    setId("");
    setNome("");
    setBloco("");
    setDescricao("");
    setAviso(null);
    setModal(true);
  }

  function editar(sala: Sala) {
    setId(sala.id);
    setNome(sala.nome);
    setBloco(sala.bloco || "");
    setDescricao(sala.descricao || sala.desc || "");
    setAviso(null);
    setModal(true);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();

    if (!sessaoStore.get()?.isAdmin) return;

    if (!nome.trim()) {
      setAviso({
        tipo: "erro",
        texto: "Informe o nome do local.",
      });
      return;
    }

    if (
      salas.some(
        (s) =>
          s.id !== id &&
          s.nome.toLowerCase() === nome.trim().toLowerCase()
      )
    ) {
      setAviso({
        tipo: "erro",
        texto: "Já existe um local com esse nome.",
      });
      return;
    }

    const dados = {
      nome: nome.trim(),
      bloco: bloco.trim(),
      descricao: descricao.trim(),
    };

    if (id) {
      salasStore.atualizar(id, dados);
    } else {
      salasStore.criar(dados);
    }

    carregar();
    setModal(false);

    setAviso({
      tipo: "ok",
      texto: "Local salvo com sucesso.",
    });
  }

  const filtradas = salas.filter((s) =>
    `${s.nome} ${s.bloco || ""} ${s.descricao || s.desc || ""}`
      .toLowerCase()
      .includes(pesquisa.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <section className={painel}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Locais
            </h2>

            <p className="text-sm text-slate-400">
              Ambientes da escola por onde a rede passa.
            </p>
          </div>

          <Button onClick={adicionar}>
            + Adicionar local
          </Button>
        </div>

        <div className="mb-5 max-w-sm">
          <Input
            placeholder="Pesquisar local..."
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
          />
        </div>

        {!modal && <MensagemAviso aviso={aviso} />}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                <th className="p-3">Nome</th>
                <th className="p-3">Bloco / Andar</th>
                <th className="p-3">Descrição</th>
                <th className="p-3">Ações</th>
              </tr>
            </thead>

            <tbody>
              {filtradas.map((sala) => (
                <tr
                  key={sala.id}
                  className="border-b border-white/5 hover:bg-white/5"
                >
                  <td className="p-3 font-medium text-white">
                    {sala.nome}
                  </td>

                  <td className="p-3 text-slate-400">
                    {sala.bloco || "—"}
                  </td>

                  <td className="p-3 text-slate-400">
                    {sala.descricao || sala.desc || "—"}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/salas/${sala.slug || sala.id}`}
                        className="text-lime-300 hover:underline"
                      >
                        Abrir
                      </Link>

                      <button
                        type="button"
                        onClick={() => editar(sala)}
                        className="text-slate-300 hover:text-white"
                      >
                        Editar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtradas.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="p-8 text-center text-slate-400"
                  >
                    Nenhum local encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          {salas.length} locais cadastrados.
        </p>
      </section>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setModal(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={id ? "Editar local" : "Adicionar local"}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-white/10 bg-[#111D2A] p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                {id ? "Editar local" : "Adicionar local"}
              </h2>

              <button
                type="button"
                onClick={() => setModal(false)}
                className="text-xl text-slate-400 hover:text-white"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={salvar} className="space-y-4">
              <div>
                <Label>Nome do local</Label>
                <Input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Laboratório LEI 1"
                />
              </div>

              <div>
                <Label>Bloco / Andar</Label>
                <Input
                  value={bloco}
                  onChange={(e) => setBloco(e.target.value)}
                  placeholder="Ex.: Térreo"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <textarea
                  rows={4}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0C141F] p-3 text-sm text-white outline-none focus:border-lime-300"
                  placeholder="Descrição do ambiente"
                />
              </div>

              <MensagemAviso aviso={aviso} />

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setModal(false)}
                >
                  Cancelar
                </Button>

                <Button type="submit">
                  {id ? "Salvar alterações" : "Adicionar local"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function Equipamentos() {
  const [aba, setAba] = useState<"switches" | "patchpanels">(
    "switches"
  );

  return (
    <div className="space-y-5">
      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Equipamentos de rede
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Gerencie os switches e patch panels da infraestrutura.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAba("switches")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              aba === "switches"
                ? "bg-lime-300 text-[#101810]"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            Switches
          </button>

          <button
            type="button"
            onClick={() => setAba("patchpanels")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              aba === "patchpanels"
                ? "bg-lime-300 text-[#101810]"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            Patch Panels
          </button>
        </div>
      </section>

      {aba === "switches" && <SwitchesTab />}
      {aba === "patchpanels" && <PatchPanelsTab />}
    </div>
  );
}

function Rede() {
  const [aba, setAba] = useState<"pontos" | "cabos">("pontos");

  return (
    <div className="space-y-5">
      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Configurações de rede
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Gerencie os pontos de rede e as conexões do cabeamento.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAba("pontos")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              aba === "pontos"
                ? "bg-lime-300 text-[#101810]"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            Pontos de Rede
          </button>

          <button
            type="button"
            onClick={() => setAba("cabos")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              aba === "cabos"
                ? "bg-lime-300 text-[#101810]"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            Cabeamento
          </button>
        </div>
      </section>

      {aba === "pontos" && <PontosRedeTab />}

      {aba === "cabos" && (
        <div className="[&>main]:!max-w-none [&>main]:!p-0">
          <Cabeamento />
        </div>
      )}
    </div>
  );
}

function Qualidade() {
  return (
    <div className="space-y-5">
      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Qualidade da infraestrutura
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Gerencie os testes de certificação e acompanhe a
          qualidade do cabeamento da escola.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#0C141F] p-4">
            <p className="text-xs text-slate-400">
              Categoria padrão
            </p>
            <p className="mt-2 text-xl font-bold text-lime-300">
              CAT 5e
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0C141F] p-4">
            <p className="text-xs text-slate-400">
              Canal Ethernet
            </p>
            <p className="mt-2 text-xl font-bold text-white">
              Até 100 m
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0C141F] p-4">
            <p className="text-xs text-slate-400">
              Resultados dos testes
            </p>
            <p className="mt-2 text-xl font-bold text-white">
              PASS / FAIL
            </p>
          </div>
        </div>
      </section>

      <div className="[&>main]:!max-w-none [&>main]:!p-0">
        <CertificacaoPage />
      </div>
    </div>
  );
}

function Sistema({ sessaoInicial }: { sessaoInicial: Sessao }) {
  const [sessao, setSessao] = useState(sessaoInicial);
  const [emailAtual, setEmailAtual] = useState("");
  const [tema, setTema] = useState<Tema>("escuro");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senhaDados, setSenhaDados] = useState("");
  const [avisoDados, setAvisoDados] = useState<Aviso>(null);
  const [salvandoDados, setSalvandoDados] = useState(false);

  const [senhaAntiga, setSenhaAntiga] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [avisoSenha, setAvisoSenha] = useState<Aviso>(null);
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  function carregar() {
    const s = sessaoStore.get();

    if (!s) return;

    setSessao(s);

    const usuario = usuariosStore
      .list()
      .find((u) => u.id === s.id);

    setEmailAtual(usuario?.email || "");
    setNome(s.nomeUsuario);
    setEmail(usuario?.email || "");
  }

  useEffect(() => {
    carregar();
    setTema(lerTema());
  }, []);

  function escolherTema(t: Tema) {
    setTema(t);
    salvarTema(t);
  }

  async function salvarDados(e: React.FormEvent) {
    e.preventDefault();
    setAvisoDados(null);

    const mudancas: {
      nomeUsuario?: string;
      email?: string;
    } = {};

    if (nome.trim() !== sessao.nomeUsuario) {
      mudancas.nomeUsuario = nome.trim();
    }

    if (
      email.trim().toLowerCase() !== emailAtual.toLowerCase()
    ) {
      mudancas.email = email.trim();
    }

    if (!mudancas.nomeUsuario && !mudancas.email) {
      setAvisoDados({
        tipo: "erro",
        texto: "Nenhum dado foi alterado.",
      });
      return;
    }

    if (!senhaDados) {
      setAvisoDados({
        tipo: "erro",
        texto: "Digite sua senha atual para confirmar.",
      });
      return;
    }

    setSalvandoDados(true);

    try {
      const resultado = await atualizarConta(
        senhaDados,
        mudancas
      );

      if (!resultado.ok) {
        setAvisoDados({
          tipo: "erro",
          texto: resultado.erro,
        });
        return;
      }

      setSenhaDados("");
      carregar();

      setAvisoDados({
        tipo: "ok",
        texto: "Dados atualizados com sucesso.",
      });
    } catch {
      setAvisoDados({
        tipo: "erro",
        texto: "Não foi possível atualizar os dados.",
      });
    } finally {
      setSalvandoDados(false);
    }
  }

  async function salvarSenha(e: React.FormEvent) {
    e.preventDefault();
    setAvisoSenha(null);

    if (!senhaAntiga) {
      setAvisoSenha({
        tipo: "erro",
        texto: "Informe sua senha atual.",
      });
      return;
    }

    if (novaSenha.length < 6) {
      setAvisoSenha({
        tipo: "erro",
        texto: "A nova senha precisa ter pelo menos 6 caracteres.",
      });
      return;
    }

    if (novaSenha !== confirmar) {
      setAvisoSenha({
        tipo: "erro",
        texto: "As senhas não coincidem.",
      });
      return;
    }

    setSalvandoSenha(true);

    try {
      const resultado = await atualizarConta(
        senhaAntiga,
        { novaSenha }
      );

      if (!resultado.ok) {
        setAvisoSenha({
          tipo: "erro",
          texto: resultado.erro,
        });
        return;
      }

      setSenhaAntiga("");
      setNovaSenha("");
      setConfirmar("");

      setAvisoSenha({
        tipo: "ok",
        texto: "Senha alterada com sucesso.",
      });
    } catch {
      setAvisoSenha({
        tipo: "erro",
        texto: "Não foi possível alterar a senha.",
      });
    } finally {
      setSalvandoSenha(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Perfil do usuário */}

      <section className={painel}>
        <h2 className="mb-5 text-lg font-semibold text-white">
          Perfil do usuário
        </h2>

        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-lime-300 text-2xl font-bold text-[#101810]">
            {sessao.nomeUsuario.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-white">
              {sessao.nomeUsuario}
            </h3>

            <p className="truncate text-sm text-slate-400">
              {emailAtual || "Nenhum e-mail cadastrado"}
            </p>

            <p className="text-sm text-lime-300">
              {sessao.isAdmin
                ? "Administrador"
                : "Usuário comum"}
            </p>
          </div>
        </div>
      </section>

      {/* Dados da conta */}

      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Dados da conta
        </h2>

        <p className="mb-5 mt-1 text-sm text-slate-400">
          Gerencie seu nome de usuário e e-mail.
        </p>

        <form
          onSubmit={salvarDados}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div>
            <Label>Nome de usuário</Label>

            <Input
              required
              maxLength={40}
              autoComplete="username"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>

          <div>
            <Label>E-mail</Label>

            <Input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 sm:max-w-sm">
            <Label>Senha atual (para confirmar)</Label>

            <Input
              required
              type="password"
              autoComplete="current-password"
              value={senhaDados}
              onChange={(e) => setSenhaDados(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={salvandoDados}>
              {salvandoDados ? "Salvando..." : "Salvar dados"}
            </Button>

            <MensagemAviso aviso={avisoDados} />
          </div>
        </form>
      </section>

      {/* Alteração de senha */}

      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Alterar senha
        </h2>

        <p className="mb-5 mt-1 text-sm text-slate-400">
          Atualize a senha de acesso à sua conta.
        </p>

        <form
          onSubmit={salvarSenha}
          className="grid gap-4 sm:grid-cols-3"
        >
          <div>
            <Label>Senha atual</Label>

            <Input
              required
              type="password"
              autoComplete="current-password"
              value={senhaAntiga}
              onChange={(e) => setSenhaAntiga(e.target.value)}
            />
          </div>

          <div>
            <Label>Nova senha</Label>

            <Input
              required
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
            />
          </div>

          <div>
            <Label>Confirmar nova senha</Label>

            <Input
              required
              type="password"
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
            />
          </div>

          <div className="sm:col-span-3">
            <Button type="submit" disabled={salvandoSenha}>
              {salvandoSenha
                ? "Salvando..."
                : "Alterar senha"}
            </Button>

            <MensagemAviso aviso={avisoSenha} />

            <p className="mt-4 text-sm text-slate-400">
              Esqueceu a senha atual?{" "}
              <Link
                href="/forgot-password"
                className="font-medium text-lime-300 hover:underline"
              >
                Recuperar por e-mail
              </Link>
            </p>
          </div>
        </form>
      </section>

      {/* Configurações do sistema */}

      <section className={painel}>
        <h2 className="text-lg font-semibold text-white">
          Configurações do sistema
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Personalize a aparência e as preferências do Nexo.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 py-5">
          <div>
            <p className="font-medium text-white">
              Tema visual
            </p>

            <p className="text-sm text-slate-400">
              Escolha a aparência do sistema neste navegador.
            </p>
          </div>

          <div className="flex gap-2">
            {(["escuro", "claro"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tema === t}
                onClick={() => escolherTema(t)}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  tema === t
                    ? "bg-lime-300 text-[#101810]"
                    : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {t === "escuro" ? "☾ Escuro" : "☀ Claro"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-white/10 py-5">
          <div>
            <p className="font-medium text-white">
              Menu lateral
            </p>

            <p className="text-sm text-slate-400">
              Utilize o botão lateral para recolher ou expandir
              o menu.
            </p>
          </div>

          <span className="text-sm text-lime-300">
            Disponível
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 py-5">
          <div>
            <p className="font-medium text-white">
              Idioma
            </p>

            <p className="text-sm text-slate-400">
              Idioma padrão da interface.
            </p>
          </div>

          <span className="rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300">
            Português (Brasil)
          </span>
        </div>
      </section>

      {/* Sobre o sistema */}

      <section className={painel}>
        <h2 className="mb-5 text-lg font-semibold text-white">
          Sobre o sistema
        </h2>

        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-lime-300/20 bg-lime-300/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="Logo Nexo"
              className="h-12 w-12 object-contain"
            />
          </div>

          <div>
            <h3 className="text-xl font-bold text-white">
              Nexo
            </h3>

            <p className="text-sm text-slate-400">
              Sistema de gerenciamento de rede
            </p>
          </div>
        </div>

        <p className="mb-5 text-sm leading-7 text-slate-400">
          O Nexo foi desenvolvido para auxiliar na organização,
          documentação e gerenciamento da infraestrutura de rede
          da EEEP Rita Aguiar Barbosa, permitindo o controle de
          equipamentos, dispositivos, pontos de rede, cabeamento,
          manutenção e testes de certificação.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Sistema", "Nexo"],
            ["Versão", "1.0"],
            ["Instituição", "EEEP Rita Aguiar Barbosa"],
            ["Curso", "Redes de Computadores"],
            ["Banco de dados", "Neon PostgreSQL"],
            ["Hospedagem", "Vercel"],
            ["Tecnologia", "Next.js e TypeScript"],
            ["Categoria de cabeamento", "CAT 5e"],
          ].map(([titulo, valor]) => (
            <div
              key={titulo}
              className="rounded-lg border border-white/5 bg-[#0C141F] p-4"
            >
              <p className="text-xs text-slate-400">
                {titulo}
              </p>

              <p className="mt-1 text-sm font-medium text-white">
                {valor}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-500">
          © {new Date().getFullYear()} Nexo — Gerenciamento de rede.
        </p>
      </section>
    </div>
  );
}

export default function ConfiguracoesPage() {
  const router = useRouter();

  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [aba, setAba] = useState<Aba>("infraestrutura");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const s = sessaoStore.get();

    if (!s) {
      router.replace("/");
      return;
    }

    setSessao(s);

    if (!s.isAdmin) {
      setAba("sistema");
    }

    setCarregando(false);
  }, [router]);

  if (carregando || !sessao) {
    return (
      <div className="p-8 text-sm text-slate-400">
        Carregando configurações...
      </div>
    );
  }

  const abasDisponiveis = sessao.isAdmin
    ? ABAS
    : ABAS.filter((item) => item.id === "sistema");

  return (
    <main className="min-h-screen w-full px-4 py-6 text-white sm:px-6 lg:px-8">
      {/* Cabeçalho */}

      <header className="mb-6">
        <p className="mb-2 text-xs font-medium text-lime-300">
          Sistema / Configurações
        </p>

        <h1 className="text-2xl font-bold tracking-tight">
          Configurações
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Painel de gerenciamento e administração do Nexo.
        </p>
      </header>

      {/* Navegação horizontal */}

      <nav
        aria-label="Abas de configurações"
        className="mb-6 overflow-x-auto border-b border-white/10"
      >
        <div className="flex min-w-max items-center gap-2">
          {abasDisponiveis.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={aba === item.id ? "page" : undefined}
              onClick={() => setAba(item.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-t-lg border-b-2 px-4 py-3 text-sm font-medium transition-all ${
                aba === item.id
                  ? "border-lime-300 bg-lime-300/10 text-lime-300"
                  : "border-transparent text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span
                aria-hidden="true"
                className="text-base"
              >
                {item.icone}
              </span>

              {item.nome}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo das abas */}

      <div className="w-full">
        {sessao.isAdmin && aba === "infraestrutura" && (
          <Infraestrutura />
        )}

        {sessao.isAdmin && aba === "equipamentos" && (
          <Equipamentos />
        )}

        {sessao.isAdmin && aba === "dispositivos" && (
          <DispositivosConfig />
        )}

        {sessao.isAdmin && aba === "rede" && (
          <Rede />
        )}

        {sessao.isAdmin && aba === "qualidade" && (
          <Qualidade />
        )}

        {aba === "sistema" && (
          <Sistema sessaoInicial={sessao} />
        )}
      </div>
    </main>
  );
}
