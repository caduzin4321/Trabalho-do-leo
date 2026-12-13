import { NextResponse } from "next/server";
import {
  CHAVES_PERMITIDAS,
  CHAVE_USUARIOS,
  dbAtivo,
  garantirTabela,
  gravar,
  identificar,
  lerTudo,
  registrarHistorico,
  type UsuarioDb,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const naoAtivo = () =>
  NextResponse.json({ error: "Banco de dados não configurado." }, { status: 503 });

// Lê todos os dados salvos. Exige usuário logado (cadastrado no banco).
export async function GET(req: Request) {
  if (!dbAtivo()) return naoAtivo();
  try {
    await garantirTabela();
    const { usuario } = await identificar(req);
    if (!usuario) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }
    return NextResponse.json({ dados: await lerTudo() });
  } catch (e) {
    console.error("GET /api/db", e);
    return NextResponse.json({ error: "Erro ao ler o banco." }, { status: 500 });
  }
}

// Grava uma lista inteira (uma "chave") no banco.
export async function PUT(req: Request) {
  if (!dbAtivo()) return naoAtivo();
  try {
    const body = (await req.json()) as { chave?: string; valor?: unknown };
    const { chave, valor } = body;

    if (!chave || !CHAVES_PERMITIDAS.includes(chave) || !Array.isArray(valor)) {
      return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
    }

    await garantirTabela();
    const { usuario, usuarios, semUsuarios } = await identificar(req);

    if (semUsuarios) {
      // Banco ainda vazio: só aceita a criação do primeiro usuário (o administrador).
      if (chave !== CHAVE_USUARIOS) {
        return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
      }
    } else {
      if (!usuario) {
        return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
      }
      // Somente administradores mexem na lista de usuários.
      if (chave === CHAVE_USUARIOS && !usuario.isAdmin) {
        return NextResponse.json({ error: "Somente administradores." }, { status: 403 });
      }
    }

    let paraGravar: unknown[] = valor;
    if (chave === CHAVE_USUARIOS && !semUsuarios) {
      // Nome, e-mail e senha são alterados só pelo próprio usuário
      // (/api/db/conta) ou pela recuperação por e-mail. Uma lista antiga enviada por um admin
      // não pode desfazer essas mudanças.
      const noBanco = new Map(usuarios.map((u) => [u.id, u]));
      paraGravar = (valor as UsuarioDb[]).map((u) => {
        const atual = noBanco.get(u.id);
        return atual
          ? { ...u, nomeUsuario: atual.nomeUsuario, senha: atual.senha, email: atual.email }
          : u;
      });
    }

    if (chave === "inv:maquinas" && !usuario?.isAdmin) return NextResponse.json({error: "Somente administradores."}, {status:403});
    const anterior = chave !== CHAVE_USUARIOS ? (await lerTudo())[chave] : undefined;
    await gravar(chave, paraGravar);
    if (chave !== CHAVE_USUARIOS && usuario) await registrarHistorico(chave, anterior, paraGravar, usuario.nomeUsuario);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("PUT /api/db", e);
    return NextResponse.json({ error: "Erro ao gravar no banco." }, { status: 500 });
  }
}
