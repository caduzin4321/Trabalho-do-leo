// lib/conta.ts  (NAVEGADOR)
// Cada pessoa altera o PRÓPRIO nome de usuário, e-mail e senha.
// Com o banco ligado, quem confere a senha atual e grava é o servidor.
// Sem banco, a alteração vale só neste navegador (como antes).

import { usuariosStore, sessaoStore, emailValido, type Usuario } from "./users";

export interface MudancasConta {
  nomeUsuario?: string;
  email?: string;
  novaSenha?: string;
}

export type ResultadoConta = { ok: true } | { ok: false; erro: string };

export async function atualizarConta(
  senhaAtual: string,
  mudancas: MudancasConta
): Promise<ResultadoConta> {
  const sessao = sessaoStore.get();
  if (!sessao) return { ok: false, erro: "Sua sessão expirou. Entre novamente." };

  let r: Response;
  try {
    r = await fetch("/api/db/conta", {
      method: "POST",
      headers: { "content-type": "application/json", "x-sessao-id": sessao.id },
      body: JSON.stringify({ senhaAtual, ...mudancas }),
    });
  } catch {
    return { ok: false, erro: "Sem conexão com o servidor. Tente de novo." };
  }

  if (r.status !== 503) {
    const dados = (await r.json().catch(() => ({}))) as { error?: string; usuario?: Usuario };
    if (!r.ok || !dados.usuario) {
      return { ok: false, erro: dados.error ?? "Não foi possível salvar." };
    }
    const u = dados.usuario;
    // O servidor já gravou no banco; aqui só atualizamos este navegador.
    usuariosStore.atualizarPerfil(
      u.id,
      { nomeUsuario: u.nomeUsuario, email: u.email ?? "", senha: u.senha },
      false
    );
    sessaoStore.set(u);
    return { ok: true };
  }

  // Banco não configurado: tudo local.
  const lista = usuariosStore.list();
  const eu = lista.find((u) => u.id === sessao.id);
  if (!eu) return { ok: false, erro: "Usuário não encontrado." };
  if (eu.senha !== senhaAtual) return { ok: false, erro: "Senha atual incorreta." };

  const patch: { nomeUsuario?: string; email?: string; senha?: string } = {};
  if (mudancas.nomeUsuario !== undefined) {
    const nome = mudancas.nomeUsuario.trim();
    if (nome.length < 2 || nome.length > 40) {
      return { ok: false, erro: "O nome de usuário deve ter de 2 a 40 caracteres." };
    }
    if (lista.some((u) => u.id !== eu.id && u.nomeUsuario.toLowerCase() === nome.toLowerCase())) {
      return { ok: false, erro: "Esse nome de usuário já existe." };
    }
    patch.nomeUsuario = nome;
  }
  if (mudancas.email !== undefined) {
    if (!emailValido(mudancas.email)) return { ok: false, erro: "Digite um e-mail válido." };
    if (usuariosStore.emailExiste(mudancas.email, eu.id)) {
      return { ok: false, erro: "Esse e-mail já está cadastrado em outra conta." };
    }
    patch.email = mudancas.email.trim().toLowerCase();
  }
  if (mudancas.novaSenha !== undefined) {
    if (mudancas.novaSenha.length < 6) {
      return { ok: false, erro: "A nova senha precisa ter pelo menos 6 caracteres." };
    }
    patch.senha = mudancas.novaSenha;
  }

  const atualizado = usuariosStore.atualizarPerfil(eu.id, patch, true);
  if (atualizado) sessaoStore.set(atualizado);
  return { ok: true };
}
