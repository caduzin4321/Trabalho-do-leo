"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Cable,
  School,
  ClipboardCheck,
  Tags,
  Users,
  Wrench,
  LogIn,
  CirclePlay,
  X,
  Menu,
} from "lucide-react";
import Link from "next/link";
import { usuariosStore, sessaoStore } from "@/lib/users";
import { statusRemoto, loginRemoto, aplicarDados } from "@/lib/sync";
import type { Usuario } from "@/lib/users";
import CadastroVerificado from "@/components/CadastroVerificado";
import ApresentacaoCarousel from "@/components/ApresentacaoCarousel";

const inputClasse =
  "my-2 w-full rounded-lg bg-gray-100 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 outline-none focus:ring-2 focus:ring-gray-400";

const botaoClasse =
  "mt-3 rounded-lg bg-black px-11 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-gray-800";

const botaoPainelClasse =
  "mt-3 rounded-lg border border-white bg-transparent px-11 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/10";

export default function Home() {
  const router = useRouter();

  const [existemUsuarios, setExistemUsuarios] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [ativo, setAtivo] = useState(false); // false = Entrar | true = Criar conta

  // Dados do login
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erroLogin, setErroLogin] = useState("");

  useEffect(() => {
    setExistemUsuarios(usuariosStore.list().length > 0);

    // Com o banco permanente ligado, "existem usuários" também vale para
    // quem abre o site num navegador novo (sem dados locais).
    void statusRemoto().then((s) => {
      if (s.ativo && s.temUsuarios) setExistemUsuarios(true);
    });
  }, []);

  // Fecha a janela com ESC e bloqueia a rolagem do fundo.
  useEffect(() => {
    if (!modalAberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function fecharComEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModalAberto(false);
      }
    }

    window.addEventListener("keydown", fecharComEsc);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", fecharComEsc);
    };
  }, [modalAberto]);

  const podeCadastrar = true;

  function abrirLogin() {
    setAtivo(false);
    setErroLogin("");
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
    setErroLogin("");
  }

  function trocar(paraCadastro: boolean) {
    setErroLogin("");
    setAtivo(paraCadastro);
  }

  // Autenticação original do projeto
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // 1) Tenta no banco permanente (restaura os dados em qualquer navegador).
    const remoto = await loginRemoto(usuario, senha);
    if (remoto.tipo === "negado") {
      setErroLogin("Usuário ou senha incorretos.");
      return;
    }
    if (remoto.tipo === "ok") {
      aplicarDados(remoto.dados);
      sessaoStore.set(remoto.usuario as Usuario);
      router.push("/dashboard");
      return;
    }

    // 2) Banco indisponível/vazio: login local original do projeto.
    const encontrado = usuariosStore.autenticar(usuario, senha);

    if (!encontrado) {
      setErroLogin("Usuário ou senha incorretos.");
      return;
    }

    sessaoStore.set(encontrado);
    router.push("/dashboard");
  }

  const [tour, setTour] = useState(false);
  const [menu, setMenu] = useState(false);
  function cadastro() {
    abrirLogin();
    setAtivo(true);
  }
  const recursos = [
    [
      Cable,
      "Cabeamento",
      "Identifique pontos de rede e confira as portas de cada switch e patch panel.",
    ],
    [
      School,
      "Salas e equipamentos",
      "Localize os equipamentos de cada sala e organize os ambientes por bloco.",
    ],
    [
      ClipboardCheck,
      "Certificação",
      "Registre testes e consulte os resultados de cada conexão.",
    ],
    [
      Tags,
      "Etiquetas",
      "Gere etiquetas para identificar cabos e pontos de rede.",
    ],
    [
      Users,
      "Usuários",
      "Defina quem pode consultar e alterar os dados da escola.",
    ],
    [
      Wrench,
      "Manutenção",
      "Acompanhe as intervenções e o histórico dos equipamentos.",
    ],
  ] as const;
  return (
    <main className="nexo" id="inicio">
      <header>
        <div className="wrap bar">
          <a className="brand" href="#inicio">
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
              <path
                fill="currentColor"
                d="M1 33V3h8l18 19V3h8v30h-8L9 14v19Z"
              />
            </svg>
            Nexo
          </a>
          <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
            <a href="#inicio">Início</a>
            <a href="#recursos">Recursos</a>
            <a href="#sobre">Sobre</a>
          </nav>
          <div className="actions">
            <button onClick={abrirLogin}>Entrar</button>
            <button className="cta" onClick={cadastro}>
              Criar conta
            </button>
            <button
              className="menu"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <section className="wrap hero">
        <div>
          <h1>
            Toda sua rede.
            <br />
            <span>Em um só lugar.</span>
          </h1>
          <p>
            Organize salas, equipamentos e conexões da sua escola em um único
            painel de gestão de rede.
          </p>
          <div className="actions">
            <button className="cta" onClick={abrirLogin}>
              Acessar sistema
              <LogIn size={19} />
            </button>
            <button className="outlineBtn" onClick={() => setTour(true)}>
              <CirclePlay size={20} />
              Ver tour
            </button>
          </div>
        </div>
        <div
          className="device"
          role="img"
          aria-label="Três switches interligados na rede escolar"
        />
      </section>
      <section id="recursos">
        <div className="wrap">
          <h2>Recursos do Nexo</h2>
          <div className="features">
            {recursos.map(([Icon, title, desc]) => (
              <article key={title}>
                <Icon size={30} strokeWidth={1.6} />
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="sobre" className="wrap">
        <h2>Sobre o Nexo</h2>
        <p>
          O Nexo reúne o inventário e a documentação da rede escolar para que a
          equipe técnica possa rastrear uma conexão da sala até o rack.
        </p>
        <button className="cta" onClick={cadastro}>
          Criar conta
        </button>
      </section>
      <footer className="wrap">
        © {new Date().getFullYear()} Nexo — Sistema de gerenciamento de rede
      </footer>
      {tour && (
        <dialog
          aria-label="Tour do Nexo"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => setTour(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setTour(false);
          }}
        >
          <div className="relative">
            <ApresentacaoCarousel />
            <button
              className="closeTour"
              aria-label="Fechar tour"
              onClick={() => setTour(false)}
            >
              <X />
            </button>
          </div>
        </dialog>
      )}
      {modalAberto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-8 "
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fecharModal();
            }
          }}
        >
          <style>{`
            @keyframes move {
              0%, 49.99% { opacity: 0; z-index: 1; }
              50%, 100% { opacity: 1; z-index: 5; }
            }
          `}</style>

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Entrar ou criar conta"
            className="relative my-auto min-h-[580px] w-[768px] max-w-full overflow-hidden rounded-[30px] bg-white shadow-[0_5px_15px_rgba(0,0,0,0.35)]"
          >
            {/* Botão fechar */}
            <button
              type="button"
              onClick={fecharModal}
              aria-label="Fechar janela"
              className="absolute right-4 top-4 z-[1100] flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 transition hover:bg-gray-200"
            >
              ×
            </button>

            {/* ---------- Criar conta ---------- */}
            <div
              className={`absolute left-0 top-0 h-full w-full transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none md:w-1/2 ${
                ativo
                  ? "z-[5] opacity-100 md:translate-x-full"
                  : "z-[1] opacity-0 pointer-events-none invisible"
              }`}
            >
              <div className="flex h-full items-center justify-center overflow-y-auto bg-white px-6 py-10">
                <CadastroVerificado voltar={() => trocar(false)} />
              </div>
            </div>

            {/* ---------- Entrar ---------- */}
            <div
              className={`absolute left-0 top-0 z-[2] h-full w-full transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none md:w-1/2 ${
                ativo
                  ? "md:translate-x-full opacity-0 pointer-events-none invisible"
                  : ""
              }`}
            >
              <form
                onSubmit={handleLogin}
                className="flex h-full flex-col items-center justify-center bg-white px-10"
              >
                <h1 className="mb-4 text-3xl font-bold text-gray-900">
                  Entrar
                </h1>
                <span className="mb-2 text-xs text-gray-500">
                  use seu usuário e senha
                </span>

                <input
                  type="text"
                  placeholder="Usuário"
                  required
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  className={inputClasse}
                />
                <input
                  type="password"
                  placeholder="Senha"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className={inputClasse}
                />

                <Link
                  href="/forgot-password"
                  onClick={fecharModal}
                  className="mb-1 mt-3 text-sm text-gray-700 hover:underline"
                >
                  Esqueceu a senha?
                </Link>

                {erroLogin && (
                  <p className="mt-1 text-center text-sm text-red-500">
                    {erroLogin}
                  </p>
                )}

                <button type="submit" className={botaoClasse}>
                  Entrar
                </button>

                {podeCadastrar && (
                  <button
                    type="button"
                    onClick={() => trocar(true)}
                    className="mt-4 text-sm text-gray-600 hover:underline md:hidden"
                  >
                    Criar uma conta
                  </button>
                )}
              </form>
            </div>

            {/* ---------- Painel que desliza (só no computador/tablet) ---------- */}
            <div
              className={`absolute left-1/2 top-0 z-[1000] hidden h-full w-1/2 overflow-hidden transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none md:block ${
                ativo
                  ? "-translate-x-full rounded-[0_150px_100px_0]"
                  : "rounded-[150px_0_0_100px]"
              }`}
            >
              <div
                className={`relative -left-full h-full w-[200%] bg-gradient-to-r from-gray-700 to-black text-white transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
                  ativo ? "translate-x-1/2" : "translate-x-0"
                }`}
              >
                {/* Painel esquerdo: aparece em "Criar conta" */}
                <div
                  className={`absolute top-0 flex h-full w-1/2 flex-col items-center justify-center px-8 text-center transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
                    ativo ? "translate-x-0" : "-translate-x-[200%]"
                  }`}
                >
                  <h1 className="text-3xl font-bold">Bem-vindo de volta!</h1>
                  <p className="my-5 text-sm leading-5 tracking-wide">
                    Já tem uma conta? Entre com seus dados para acessar o
                    sistema.
                  </p>
                  <button
                    type="button"
                    onClick={() => trocar(false)}
                    className={botaoPainelClasse}
                  >
                    Entrar
                  </button>
                </div>

                {/* Painel direito: aparece em "Entrar" */}
                <div
                  className={`absolute right-0 top-0 flex h-full w-1/2 flex-col items-center justify-center px-8 text-center transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
                    ativo ? "translate-x-[200%]" : "translate-x-0"
                  }`}
                >
                  {podeCadastrar ? (
                    <>
                      <h1 className="text-3xl font-bold">
                        {existemUsuarios ? "Olá, amigo!" : "Primeiro acesso"}
                      </h1>
                      <p className="my-5 text-sm leading-5 tracking-wide">
                        {existemUsuarios
                          ? "Cadastre um novo usuário para usar o sistema."
                          : "Crie a conta do administrador para começar a usar o sistema."}
                      </p>
                      <button
                        type="button"
                        onClick={() => trocar(true)}
                        className={botaoPainelClasse}
                      >
                        Criar conta
                      </button>
                    </>
                  ) : (
                    <>
                      <h1 className="text-3xl font-bold">Novo por aqui?</h1>
                      <p className="my-5 text-sm leading-5 tracking-wide">
                        Crie sua própria conta para acessar o sistema.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
