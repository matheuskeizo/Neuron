import nodemailer from "nodemailer";

export async function enviarRecuperacao(para: string, codigo: string) {
  // O endereço vem da configuração: o do pedido poderia ser forjado.
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const link = `${site}/recuperar/nova#${codigo}`;
  const aviso =
    "O link vale por 30 minutos e só funciona uma vez. Se você não pediu, ignore este e-mail: sua senha continua a mesma.";
  await nodemailer
    .createTransport({
      url: process.env.SMTP_URL,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    })
    .sendMail({
      from: process.env.EMAIL_REMETENTE,
      to: para,
      subject: "Crie uma nova senha na Neuron",
      text: `Para criar uma nova senha, abra:\n${link}\n\n${aviso}`,
      html: `<div style="font:16px/1.6 sans-serif;color:#020a17;max-width:480px">
<p>Recebemos um pedido para trocar a senha da sua área do restaurante.</p>
<p><a href="${link}" style="display:inline-block;background:#020a17;color:#fefdfb;padding:12px 22px;border-radius:6px;text-decoration:none">Criar nova senha</a></p>
<p style="color:#43586f">${aviso}</p></div>`,
    });
}
