import { NextResponse } from 'next/server';
import { garantirTabela, identificar, listarHistorico } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try { await garantirTabela(); const {usuario} = await identificar(req);
    if (!usuario?.isAdmin) return NextResponse.json({error:'Acesso restrito.'},{status:403});
    return NextResponse.json(await listarHistorico());
  } catch { return NextResponse.json({error:'Falha ao consultar histórico.'},{status:500}); }
}
