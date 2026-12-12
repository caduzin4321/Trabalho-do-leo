// lib/email.ts  (SOMENTE SERVIDOR)
// Envio de e-mails pelo Resend. Variáveis de ambiente:
//   RESEND_API_KEY  chave da conta no Resend (obrigatória)
//   EMAIL_FROM      remetente, ex.: "Nexo <nao-responda@seudominio.com.br>"
//                   (sem ela usa o remetente de testes do Resend, que só
//                   entrega para o e-mail dono da conta do Resend)

import { Resend } from "resend";

export function emailConfigurado(): boolean {
  return !!process.env.RESEND_API_KEY;
}

export async function enviarCodigoRecuperacao(
  para: string,
  nomeUsuario: string,
  codigo: string
): Promise<{ ok: boolean; erro?: string }> {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const de = process.env.EMAIL_FROM || "Nexo <onboarding@resend.dev>";

  try {
    const { error } = await resend.emails.send({
      from: de,
      to: [para],
      subject: `${codigo} é o seu código de recuperação do Nexo`,
      text: `Olá, ${nomeUsuario}!\n\nSeu código de verificação do Nexo é: ${codigo}\n\nEle vale por 10 minutos. Se você não pediu a recuperação de senha, ignore este e-mail.`,
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a">
          <h2 style="margin:0 0 12px">Recuperação de senha</h2>
          <p>Olá, <strong>${escaparHtml(nomeUsuario)}</strong>! Use o código abaixo para continuar:</p>
          <p style="font-size:36px;letter-spacing:10px;font-weight:700;background:#f1f5f9;border-radius:10px;padding:16px;text-align:center;margin:20px 0">${codigo}</p>
          <p style="color:#475569;font-size:14px">O código vale por <strong>10 minutos</strong>. Se você não pediu a recuperação de senha, ignore este e-mail: sua senha continua a mesma.</p>
        </div>`,
    });
    if (error) {
      console.error("Resend:", error.message);
      return { ok: false, erro: error.message };
    }
    return { ok: true };
  } catch (e) {
    console.error("Resend (exceção):", e);
    return { ok: false, erro: "Falha ao enviar o e-mail." };
  }
}

function escaparHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  );
}
