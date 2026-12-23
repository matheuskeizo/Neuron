import { z } from "zod";

export const FAIXAS_MESAS = ["Até 15", "16 a 30", "31 a 60", "Mais de 60"];
export const CAMERAS = ["Sim", "Não", "Não sei"];

export const texto = (mensagem: string, max = 120) =>
  z.string().trim().min(2, mensagem).max(max, `Use até ${max} caracteres.`);

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Use até 254 caracteres.")
  .pipe(z.email("Confira o e-mail. Exemplo: nome@restaurante.com.br"));

export const telefone = z
  .string()
  .transform((v) => v.replace(/\D/g, ""))
  .pipe(z.string().regex(/^\d{10,13}$/, "Informe o número com DDD."));

export const candidatura = z.object({
  nome: texto("Informe seu nome."),
  restaurante: texto("Informe o nome do restaurante."),
  cidade: texto("Informe a cidade."),
  email,
  whatsapp: telefone,
  mesas: z.enum(FAIXAS_MESAS, "Escolha uma faixa."),
  cameras: z.enum(CAMERAS, "Escolha uma opção."),
  /** De qual link de divulgação a pessoa veio. Valor estranho não barra o envio. */
  origem: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .catch("site"),
  aceite: z.literal("on", "Autorize o contato para enviar a candidatura."),
});

export type Campo = keyof z.infer<typeof candidatura>;
