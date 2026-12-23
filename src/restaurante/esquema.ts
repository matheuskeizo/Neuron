import { z } from "zod";
import { CAMERAS, email, telefone, texto } from "../candidatura/esquema.ts";
import { MAX_COLUNAS, MAX_LINHAS, portaCabe } from "../salao/planta.ts";

/** Aceita o CNPJ só com números e o alfanumérico, emitido desde julho de 2026. */
export function cnpjValido(cnpj: string) {
  if (!/^[A-Z\d]{12}\d{2}$/.test(cnpj) || /^(.)\1+$/.test(cnpj)) return false;
  const digito = (base: string) => {
    const soma = [...base].reduceRight(
      (total, c, i) =>
        total + (c.charCodeAt(0) - 48) * (2 + ((base.length - 1 - i) % 8)),
      0,
    );
    return soma % 11 < 2 ? 0 : 11 - (soma % 11);
  };
  const um = digito(cnpj.slice(0, 12));
  return cnpj.endsWith(`${um}${digito(cnpj.slice(0, 12) + um)}`);
}

const livre = z.string().trim().max(160, "Use até 160 caracteres.");
const vazio = z.literal("");

const senhaNova = z
  .string()
  .min(10, "Use pelo menos 10 caracteres.")
  .max(128, "Use até 128 caracteres.");

export const pedido = z.object({ email });

export const novaSenha = z.object({ senha: senhaNova, codigo: z.string() });

export const cadastro = z.object({
  nome: texto("Informe o nome do restaurante."),
  responsavel: texto("Informe seu nome."),
  email,
  senha: senhaNova,
  aceite: z.literal("on", "Autorize o uso dos dados para criar a conta."),
});

export const login = z.object({
  email,
  senha: z.string().min(1, "Informe a senha.").max(128, "Confira a senha."),
});

export const dados = z.object({
  nome: texto("Informe o nome do restaurante."),
  responsavel: texto("Informe o responsável."),
  telefone: z.union([vazio, telefone], "Informe o número com DDD."),
  cnpj: z
    .string()
    .transform((v) => v.toUpperCase().replace(/[^A-Z\d]/g, ""))
    // Dígitos que não conferem viram aviso ao salvar, não bloqueio.
    .refine(
      (v) => !v || /^[A-Z\d]{12}\d{2}$/.test(v),
      "O CNPJ tem 14 caracteres. Confira se falta algum.",
    ),
  endereco: livre,
  cidade: livre,
  horario: livre,
  // Sem escolha, o navegador nem envia o campo.
  cameras: z.union([vazio, z.enum(CAMERAS)], "Escolha uma opção.").default(""),
  limite: z.coerce
    .number("Use de 1 a 60 minutos.")
    .int("Use um número inteiro.")
    .min(1, "Use de 1 a 60 minutos.")
    .max(60, "Use de 1 a 60 minutos."),
});

const numero = z.coerce
  .number("Use um número de 1 a 999.")
  .int("Use um número inteiro.")
  .min(1, "Use um número de 1 a 999.")
  .max(999, "Use um número de 1 a 999.");

export const faixaDeMesas = z
  .object({
    de: numero,
    ate: z.union([vazio, numero], "Use um número de 1 a 999."),
    setor: texto("Informe o setor.", 40),
    lugares: z.coerce
      .number("Use um número de 1 a 50.")
      .int("Use um número inteiro.")
      .min(1, "Use um número de 1 a 50.")
      .max(50, "Use um número de 1 a 50."),
  })
  .transform((m) => ({ ...m, ate: m.ate || m.de }))
  .refine((m) => m.ate >= m.de, {
    path: ["ate"],
    message: "Use um número maior que o da primeira mesa.",
  });

export const planta = z
  .object({
    setor: z.string(),
    parte: z.int().min(0).max(40),
    colunas: z.int().min(1).max(MAX_COLUNAS),
    linhas: z.int().min(1).max(MAX_LINHAS),
    portaLado: z.enum(["esquerda", "direita", "fundo", "frente"]),
    portaPos: z.int().min(0),
    mesas: z
      .array(
        z.object({
          numero: z.int(),
          coluna: z.int().min(0),
          linha: z.int().min(0),
        }),
      )
      .max(MAX_COLUNAS * MAX_LINHAS),
  })
  .refine(portaCabe)
  .refine(
    (p) =>
      p.mesas.every((m) => m.coluna < p.colunas && m.linha < p.linhas) &&
      new Set(p.mesas.map((m) => `${m.coluna},${m.linha}`)).size ===
        p.mesas.length,
  );
