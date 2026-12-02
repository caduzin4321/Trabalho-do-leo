import { NextResponse } from "next/server";
import { CHAVE_USUARIOS, dbAtivo, garantirTabela, gravar, listarUsuarios, type UsuarioDb } from "@/lib/db";

export const dynamic = "force-dynamic";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Cadastro público: o servidor define as permissões; o navegador nunca escolhe isAdmin.
export async function POST(req: Request) {
  if (!dbAtivo()) return NextResponse.json({ error: "Banco não configurado." }, { status: 503 });
  try {
    const body = await req.json() as { nomeUsuario?: string; senha?: string; email?: string };
    const nomeUsuario = (body.nomeUsuario ?? "").trim();
    const senha = body.senha ?? "";
    const email = (body.email ?? "").trim().toLowerCase();
    if (nomeUsuario.length < 2 || nomeUsuario.length > 40)
      return NextResponse.json({ error: "O usuário deve ter de 2 a 40 caracteres." }, { status: 400 });
    if (senha.length < 6)
      return NextResponse.json({ error: "A senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
    if (email && !EMAIL_RE.test(email))
      return NextResponse.json({ error: "Digite um e-mail válido." }, { status: 400 });

    await garantirTabela();
    const usuarios = await listarUsuarios();
    if (usuarios.some(u => u.nomeUsuario.toLowerCase() === nomeUsuario.toLowerCase()))
      return NextResponse.json({ error: "Esse nome de usuário já existe." }, { status: 409 });
    if (email && usuarios.some(u => (u.email ?? "").toLowerCase() === email))
      return NextResponse.json({ error: "Esse e-mail já está cadastrado em outra conta." }, { status: 409 });

    const novo: UsuarioDb = {
      id: crypto.randomUUID(), nomeUsuario, senha, email: email || undefined,
      criadoEm: new Date().toISOString(), isAdmin: usuarios.length === 0,
    };
    await gravar(CHAVE_USUARIOS, [...usuarios, novo]);
    return NextResponse.json({ ok: true, usuario: novo });
  } catch (e) {
    console.error("POST /api/db/cadastro", e);
    return NextResponse.json({ error: "Erro ao criar a conta." }, { status: 500 });
  }
}
