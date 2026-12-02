import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import {
  CHAVE_USUARIOS,
  apagarRecuperacao,
  dbAtivo,
  garantirTabelaRecuperacao,
  gravar,
  lerRecuperacao,
  listarUsuarios,
} from "@/lib/db";

export const dynamic = "force-dynamic";

// Passo 3: com o token do passo 2, grava a nova senha.
export async function POST(req: Request) {
  if (!dbAtivo()) {
    return NextResponse.json({ error: "Banco não configurado." }, { status: 503 });
  }
  try {
    const { email, token, novaSenha } = (await req.json()) as {
      email?: string;
      token?: string;
      novaSenha?: string;
    };
    const alvo = (email ?? "").trim().toLowerCase();

    if (!novaSenha || novaSenha.length < 6) {
      return NextResponse.json({ error: "A senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
    }

    await garantirTabelaRecuperacao();
    const linha = await lerRecuperacao(alvo);
    if (!linha || !linha.token_hash || !linha.token_expira_em || !token ||
        new Date(linha.token_expira_em).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "A verificação expirou. Comece de novo." },
        { status: 400 }
      );
    }
    const enviado = createHash("sha256").update(token).digest();
    const esperado = Buffer.from(linha.token_hash, "hex");
    if (enviado.length !== esperado.length || !timingSafeEqual(enviado, esperado)) {
      return NextResponse.json({ error: "Verificação inválida. Comece de novo." }, { status: 400 });
    }

    const usuarios = await listarUsuarios();
    const usuario = usuarios.find((u) => (u.email ?? "").toLowerCase() === alvo);
    if (!usuario) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }
    usuario.senha = novaSenha;
    await gravar(CHAVE_USUARIOS, usuarios);
    await apagarRecuperacao(alvo);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("POST /api/recuperar/redefinir", e);
    return NextResponse.json({ error: "Erro no servidor." }, { status: 500 });
  }
}
