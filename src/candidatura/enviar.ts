"use server";

import { z } from "zod";
import { banco } from "./banco";
import { type Campo, candidatura } from "./esquema";

// shortcut: teto global por hora, trocar por limite por IP se houver ataque real.
const TETO_POR_HORA = 60;

export type Resultado = {
  situacao: "inicial" | "enviado" | "invalido" | "falha";
  erros?: Partial<Record<Campo, string[]>>;
  valores?: Record<string, string>;
};

export async function enviarCandidatura(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  // Campo invisível para pessoas: só robôs preenchem.
  if (form.get("site")) return { situacao: "enviado" };

  const valores = Object.fromEntries(
    [...form].filter(
      (par): par is [string, string] =>
        typeof par[1] === "string" && !par[0].startsWith("$"),
    ),
  );
  const lido = candidatura.safeParse(valores);
  if (!lido.success)
    return {
      situacao: "invalido",
      erros: z.flattenError(lido.error).fieldErrors,
      valores,
    };

  const { aceite: _, ...dados } = lido.data;
  try {
    const sql = banco();
    const [{ total }] = await sql<{ total: number }[]>`
      select count(*)::int as total from candidaturas
      where criado_em > now() - interval '1 hour'`;
    if (total >= TETO_POR_HORA) throw new Error("teto por hora atingido");
    await sql`insert into candidaturas ${sql(dados)} on conflict do nothing`;
    return { situacao: "enviado" };
  } catch (erro) {
    console.error("Candidatura não gravada:", erro);
    return { situacao: "falha", valores };
  }
}
