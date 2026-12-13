import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { CHAVE_USUARIOS, dbAtivo, garantirTabela, listarUsuarios, type UsuarioDb } from "@/lib/db";

export const dynamic = "force-dynamic";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Cadastro público: o servidor define as permissões; o navegador nunca escolhe isAdmin.
export async function POST(req: Request) {
  if (!dbAtivo()) return NextResponse.json({ error: "Banco não configurado." }, { status: 503 });
  try {
    const body = await req.json() as { nomeUsuario?: string; senha?: string; email?: string; token?: string };
    const nomeUsuario = (body.nomeUsuario ?? "").trim();
    const senha = body.senha ?? "";
    const email = (body.email ?? "").trim().toLowerCase();
    if (nomeUsuario.length < 2 || nomeUsuario.length > 40)
      return NextResponse.json({ error: "O usuário deve ter de 2 a 40 caracteres." }, { status: 400 });
    if (senha.length < 6)
      return NextResponse.json({ error: "A senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
    if (!EMAIL_RE.test(email) || typeof body.token !== "string")
      return NextResponse.json({ error: "Digite um e-mail válido." }, { status: 400 });

    await garantirTabela();
    const usuarios = await listarUsuarios();
    if (usuarios.some(u => u.nomeUsuario.toLowerCase() === nomeUsuario.toLowerCase()))
      return NextResponse.json({ error: "Esse nome de usuário já existe." }, { status: 409 });
    if (email && usuarios.some(u => (u.email ?? "").toLowerCase() === email))
      return NextResponse.json({ error: "Esse e-mail já está cadastrado em outra conta." }, { status: 409 });

    const novo: UsuarioDb = {
      id: crypto.randomUUID(), nomeUsuario, senha, email: email || undefined,
      criadoEm: new Date().toISOString(), isAdmin: false,
    };
    const sql = neon(process.env.DATABASE_URL!);
    const tokenHash = createHash("sha256").update(body.token).digest("hex");
    const rows = await sql`WITH verificado AS (DELETE FROM nexo_cadastro_email WHERE email=${email} AND token_hash=${tokenHash} AND expira_em>now() RETURNING email) INSERT INTO kv_store(chave,valor) SELECT ${CHAVE_USUARIOS}, ${JSON.stringify([novo])}::jsonb FROM verificado ON CONFLICT(chave) DO UPDATE SET valor=kv_store.valor || excluded.valor, atualizado_em=now() WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(kv_store.valor) u WHERE lower(u->>'nomeUsuario')=lower(${nomeUsuario}) OR lower(u->>'email')=${email}) RETURNING chave`;
    if (!rows.length) return NextResponse.json({error:"Verificação expirada ou conta já existente. Reinicie o cadastro."},{status:400});
    return NextResponse.json({ ok: true, usuario: novo });
  } catch (e) {
    console.error("POST /api/db/cadastro", e);
    return NextResponse.json({ error: "Erro ao criar a conta." }, { status: 500 });
  }
}
