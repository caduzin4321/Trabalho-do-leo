import { notificarMudanca } from "./sync";

export interface Usuario {
  id: string;
  nomeUsuario: string;
  senha: string;
  criadoEm: string;
  isAdmin: boolean;
}

export interface Sessao {
  id: string;
  nomeUsuario: string;
  isAdmin: boolean;
}

const KEY = "auth:usuarios";
const SESSION_KEY = "auth:sessao";

function readAll(): Usuario[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const items = JSON.parse(raw) as Usuario[];
    // Migração: corrige usuários antigos que não tinham o campo isAdmin
    let precisaSalvar = false;
    items.forEach((u, i) => {
      if (u.isAdmin === undefined) {
        u.isAdmin = i === 0; // o primeiro da lista vira admin
        precisaSalvar = true;
      }
    });
    if (precisaSalvar) writeAll(items);
    return items;
  } catch {
    return [];
  }
}

function writeAll(items: Usuario[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
  notificarMudanca(KEY); // espelha no banco permanente
}

export const usuariosStore = {
  list(): Usuario[] {
    return readAll();
  },
  existe(nomeUsuario: string): boolean {
    return readAll().some((u) => u.nomeUsuario.toLowerCase() === nomeUsuario.toLowerCase());
  },
  criar(nomeUsuario: string, senha: string): Usuario {
    const items = readAll();
    const novo: Usuario = {
      id: crypto.randomUUID(),
      nomeUsuario,
      senha,
      criadoEm: new Date().toISOString(),
      isAdmin: items.length === 0, // o primeiro usuário cadastrado vira admin
    };
    items.push(novo);
    writeAll(items);
    return novo;
  },
  autenticar(nomeUsuario: string, senha: string): Usuario | null {
    const usuario = readAll().find(
      (u) => u.nomeUsuario.toLowerCase() === nomeUsuario.toLowerCase() && u.senha === senha
    );
    return usuario ?? null;
  },
  redefinirSenha(nomeUsuario: string, novaSenha: string): boolean {
    const items = readAll();
    const alvo = items.find(
      (u) => u.nomeUsuario.toLowerCase() === nomeUsuario.toLowerCase()
    );
    if (!alvo) return false;
    alvo.senha = novaSenha;
    writeAll(items);
    return true;
  },
  remover(id: string) {
    const items = readAll().filter((u) => u.id !== id);
    writeAll(items);
  },
  // Promove (ou rebaixa) um usuário. Sempre deve restar ao menos um administrador.
  definirAdmin(id: string, admin: boolean): { ok: boolean; erro?: string } {
    const items = readAll();
    const alvo = items.find((u) => u.id === id);
    if (!alvo) return { ok: false, erro: "Usuário não encontrado." };
    if (!admin && items.filter((u) => u.isAdmin).length <= 1 && alvo.isAdmin) {
      return { ok: false, erro: "O sistema precisa ter pelo menos um administrador." };
    }
    alvo.isAdmin = admin;
    writeAll(items);
    return { ok: true };
  },
};

export const sessaoStore = {
  set(usuario: Usuario) {
    if (typeof window === "undefined") return;
    const sessao: Sessao = {
      id: usuario.id,
      nomeUsuario: usuario.nomeUsuario,
      isAdmin: usuario.isAdmin,
    };
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(sessao));
  },
  get(): Sessao | null {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const sessao = JSON.parse(raw) as Sessao;
      // Mantém o perfil (admin ou comum) sempre igual ao da lista de usuários,
      // para que uma promoção feita por outro administrador passe a valer.
      const atual = readAll().find((u) => u.id === sessao.id);
      if (atual && atual.isAdmin !== sessao.isAdmin) {
        sessao.isAdmin = atual.isAdmin;
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(sessao));
      }
      return sessao;
    } catch {
      return null;
    }
  },
  clear() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(SESSION_KEY);
  },
};
