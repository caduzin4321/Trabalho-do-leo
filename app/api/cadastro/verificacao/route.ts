import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { randomInt, randomBytes, createHmac, createHash } from "node:crypto";
import { Resend } from "resend";
import { garantirTabela, listarUsuarios } from "@/lib/db";
export const runtime = "nodejs";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export async function POST(req: Request) {
 const fail = (error: string, status = 400) => NextResponse.json({error}, {status});
 try {
  const {email: raw, codigo, acao} = await req.json();
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail("E-mail inválido.");
  if (!process.env.DATABASE_URL || !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !process.env.CADASTRO_SECRET) return fail("Envio de e-mail não configurado.",503);
  const sql = neon(process.env.DATABASE_URL);
  await garantirTabela();
  await sql`CREATE TABLE IF NOT EXISTS nexo_cadastro_email (email text PRIMARY KEY, codigo_hash text, enviado_em timestamptz NOT NULL DEFAULT now(), expira_em timestamptz NOT NULL, tentativas int NOT NULL DEFAULT 0, token_hash text)`;
  const digest = (c: string) => createHmac("sha256", process.env.CADASTRO_SECRET!).update(email + ":" + c).digest("hex");
  if (acao === "enviar") {
   if ((await listarUsuarios()).some(u => u.email?.toLowerCase() === email)) return fail("E-mail já cadastrado.",409);
   const code = String(randomInt(0,1000000)).padStart(6,"0");
   const rows = await sql`INSERT INTO nexo_cadastro_email(email,codigo_hash,expira_em) VALUES (${email},${digest(code)},now()+interval '10 minutes') ON CONFLICT(email) DO UPDATE SET codigo_hash=excluded.codigo_hash, expira_em=excluded.expira_em,enviado_em=now(),tentativas=0,token_hash=NULL WHERE nexo_cadastro_email.enviado_em < now()-interval '60 seconds' RETURNING email`;
   if (!rows.length) return fail("Aguarde 60 segundos para reenviar.",429);
   const {error} = await new Resend(process.env.RESEND_API_KEY).emails.send({from:process.env.EMAIL_FROM,to:[email],subject:"Nexo — código de cadastro",text:`Seu código de cadastro é ${code}. Válido por 10 minutos. Se não solicitou, ignore.`});
   if (error) return fail("Não foi possível enviar o e-mail. Confira o remetente no Resend.",502);
   return NextResponse.json({ok:true});
  }
  if (acao !== "verificar" || typeof codigo !== "string" || !/^\d{6}$/.test(codigo)) return fail("Informe os seis dígitos.");
  const token = randomBytes(32).toString("hex");
  const rows = await sql`UPDATE nexo_cadastro_email SET tentativas=tentativas+1, token_hash=CASE WHEN codigo_hash=${digest(codigo)} THEN ${hash(token)} ELSE NULL END, codigo_hash=CASE WHEN codigo_hash=${digest(codigo)} THEN NULL ELSE codigo_hash END, expira_em=CASE WHEN codigo_hash=${digest(codigo)} THEN now()+interval '10 minutes' ELSE expira_em END WHERE email=${email} AND codigo_hash IS NOT NULL AND expira_em>now() AND tentativas<5 RETURNING token_hash`;
  if (rows[0]?.token_hash !== hash(token)) return fail("Código inválido, expirado ou limite de tentativas atingido.");
  return NextResponse.json({ok:true,token});
 } catch { return fail("Erro no servidor de verificação.",500); }
}
