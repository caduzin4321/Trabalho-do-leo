import { NextResponse } from "next/server";
import { createHash, randomBytes, randomInt } from "node:crypto";
import {
  dbAtivo,
  garantirTabela,
  garantirTabelaRecuperacao,
  apagarRecuperacao,
  lerRecuperacao,
  listarUsuarios,
  salvarCodigo,
} from "@/lib/db";
import { emailConfigurado, enviarCodigoRecuperacao } from "@/lib/email";

export const dynamic = "force-dynamic";

const ESPERA_ENTRE_ENVIOS_S = 60;
const VALIDADE_CODIGO_MIN = 10;

// Passo 1: recebe o e-mail, confere se está cadastrado e envia o código de 6 dígitos.
export async function POST(req: Request) {
  if (!dbAtivo() || !emailConfigurado()) {
    return NextResponse.json(
      { error: "A recuperação por e-mail ainda não está configurada no servidor." },
      { status: 503 }
    );
  }
  try {
    const { email } = (await req.json()) as { email?: string };
    const alvo = (email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(alvo)) {
      return NextResponse.json({ error: "Digite um e-mail válido." }, { status: 400 });
    }

    await garantirTabela();
    await garantirTabelaRecuperacao();

    const usuario = (await listarUsuarios()).find(
      (u) => (u.email ?? "").toLowerCase() === alvo
    );
    if (!usuario) {
      return NextResponse.json({ error: "Esse e-mail não está cadastrado." }, { status: 404 });
    }

    const anterior = await lerRecuperacao(alvo);
    if (anterior?.enviado_em) {
      const decorrido = (Date.now() - new Date(anterior.enviado_em).getTime()) / 1000;
      if (decorrido < ESPERA_ENTRE_ENVIOS_S) {
        const faltam = Math.ceil(ESPERA_ENTRE_ENVIOS_S - decorrido);
        return NextResponse.json(
          { error: `Aguarde ${faltam}s para pedir um novo código.`, espera: faltam },
          { status: 429 }
        );
      }
    }

    const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const salt = randomBytes(16).toString("hex");
    const hash = createHash("sha256").update(salt + codigo).digest("hex");
    await salvarCodigo(alvo, hash, salt, new Date(Date.now() + VALIDADE_CODIGO_MIN * 60_000));

    const envio = await enviarCodigoRecuperacao(alvo, usuario.nomeUsuario, codigo);
    if (!envio.ok) {
      await apagarRecuperacao(alvo);
      return NextResponse.json(
        { error: "Não foi possível enviar o e-mail agora. Tente novamente em instantes." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, validadeMin: VALIDADE_CODIGO_MIN });
  } catch (e) {
    console.error("POST /api/recuperar/enviar", e);
    return NextResponse.json({ error: "Erro no servidor." }, { status: 500 });
  }
}
