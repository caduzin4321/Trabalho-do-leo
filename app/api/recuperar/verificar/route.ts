import { NextResponse } from "next/server";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  dbAtivo,
  garantirTabelaRecuperacao,
  lerRecuperacao,
  salvarToken,
  somarTentativa,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_TENTATIVAS = 5;

// Passo 2: confere o código de 6 dígitos e devolve um token para trocar a senha.
export async function POST(req: Request) {
  if (!dbAtivo()) {
    return NextResponse.json({ error: "Banco não configurado." }, { status: 503 });
  }
  try {
    const { email, codigo } = (await req.json()) as { email?: string; codigo?: string };
    const alvo = (email ?? "").trim().toLowerCase();
    const digitado = (codigo ?? "").trim();
    if (!/^\d{6}$/.test(digitado)) {
      return NextResponse.json({ error: "O código tem 6 números." }, { status: 400 });
    }

    await garantirTabelaRecuperacao();
    const linha = await lerRecuperacao(alvo);

    if (!linha || !linha.codigo_hash || !linha.salt || !linha.expira_em ||
        new Date(linha.expira_em).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Código expirado ou inexistente. Peça um novo código." },
        { status: 400 }
      );
    }
    if (linha.tentativas >= MAX_TENTATIVAS) {
      return NextResponse.json(
        { error: "Muitas tentativas. Peça um novo código." },
        { status: 429 }
      );
    }

    const hash = createHash("sha256").update(linha.salt + digitado).digest();
    const esperado = Buffer.from(linha.codigo_hash, "hex");
    if (hash.length !== esperado.length || !timingSafeEqual(hash, esperado)) {
      await somarTentativa(alvo);
      const restantes = MAX_TENTATIVAS - (linha.tentativas + 1);
      return NextResponse.json(
        { error: `Código incorreto. ${restantes > 0 ? `Restam ${restantes} tentativa(s).` : "Peça um novo código."}` },
        { status: 400 }
      );
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await salvarToken(alvo, tokenHash, new Date(Date.now() + 10 * 60_000));
    return NextResponse.json({ ok: true, token });
  } catch (e) {
    console.error("POST /api/recuperar/verificar", e);
    return NextResponse.json({ error: "Erro no servidor." }, { status: 500 });
  }
}
