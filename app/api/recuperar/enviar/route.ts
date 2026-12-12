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

// Traduz o erro do Resend para algo que quem administra o site consiga corrigir.
function explicarFalhaEnvio(erro?: string): string {
  const e = (erro ?? "").toLowerCase();
  if (e.includes("only send testing emails") || e.includes("verify a domain") || e.includes("own email")) {
    return "O Resend só envia para o e-mail dono da conta enquanto não houver um domínio verificado. Verifique um domínio no Resend e defina EMAIL_FROM com um endereço desse domínio.";
  }
  if (e.includes("domain is not verified") || e.includes("not verified")) {
    return "O domínio do remetente (EMAIL_FROM) ainda não foi verificado no Resend.";
  }
  if (e.includes("api key") || e.includes("unauthorized") || e.includes("restricted")) {
    return "A chave RESEND_API_KEY é inválida ou não tem permissão para enviar e-mails.";
  }
  if (e.includes("invalid") && e.includes("from")) {
    return "O remetente EMAIL_FROM está em formato inválido. Use: Nexo <nao-responda@seudominio.com.br>";
  }
  return "Não foi possível enviar o e-mail agora. Tente novamente em instantes.";
}

// Passo 1: recebe o e-mail, confere se está cadastrado e envia o código de 6 dígitos.
export async function POST(req: Request) {
  if (!dbAtivo()) {
    return NextResponse.json(
      { error: "Recuperação indisponível: o banco de dados (DATABASE_URL) não está configurado no servidor." },
      { status: 503 }
    );
  }
  if (!emailConfigurado()) {
    return NextResponse.json(
      { error: "Recuperação indisponível: a variável RESEND_API_KEY não está configurada no servidor (Vercel > Settings > Environment Variables)." },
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
      return NextResponse.json({ error: explicarFalhaEnvio(envio.erro) }, { status: 502 });
    }

    return NextResponse.json({ ok: true, validadeMin: VALIDADE_CODIGO_MIN });
  } catch (e) {
    console.error("POST /api/recuperar/enviar", e);
    return NextResponse.json({ error: "Erro no servidor." }, { status: 500 });
  }
}
