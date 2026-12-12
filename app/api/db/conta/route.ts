import { NextResponse } from "next/server";
import { CHAVE_USUARIOS, dbAtivo, garantirTabela, gravar, identificar } from "@/lib/db";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Cada pessoa altera o PRÓPRIO nome, e-mail e senha (exige a senha atual).
export async function POST(req: Request) {
  if (!dbAtivo()) {
    return NextResponse.json({ error: "Banco não configurado." }, { status: 503 });
  }
  try {
    const body = (await req.json()) as {
      senhaAtual?: string;
      nomeUsuario?: string;
      email?: string;
      novaSenha?: string;
    };
    await garantirTabela();
    const { usuarios, usuario } = await identificar(req);
    if (!usuario) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }
    if (!body.senhaAtual || body.senhaAtual !== usuario.senha) {
      return NextResponse.json({ error: "Senha atual incorreta." }, { status: 403 });
    }

    const outros = usuarios.filter((u) => u.id !== usuario.id);

    if (body.nomeUsuario !== undefined) {
      const nome = body.nomeUsuario.trim();
      if (nome.length < 2 || nome.length > 40) {
        return NextResponse.json({ error: "O nome de usuário deve ter de 2 a 40 caracteres." }, { status: 400 });
      }
      if (outros.some((u) => u.nomeUsuario.toLowerCase() === nome.toLowerCase())) {
        return NextResponse.json({ error: "Esse nome de usuário já existe." }, { status: 409 });
      }
      usuario.nomeUsuario = nome;
    }

    if (body.email !== undefined) {
      const email = body.email.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        return NextResponse.json({ error: "Digite um e-mail válido." }, { status: 400 });
      }
      if (outros.some((u) => (u.email ?? "").toLowerCase() === email)) {
        return NextResponse.json({ error: "Esse e-mail já está cadastrado em outra conta." }, { status: 409 });
      }
      usuario.email = email;
    }

    if (body.novaSenha !== undefined) {
      if (body.novaSenha.length < 6) {
        return NextResponse.json({ error: "A nova senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
      }
      usuario.senha = body.novaSenha;
    }

    await gravar(CHAVE_USUARIOS, usuarios);
    return NextResponse.json({ ok: true, usuario });
  } catch (e) {
    console.error("POST /api/db/conta", e);
    return NextResponse.json({ error: "Erro no servidor." }, { status: 500 });
  }
}
