import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { banco } from "@/candidatura/banco";

const COOKIE = "sessao";
const DIAS = 30;

export type Restaurante = {
  id: string;
  email: string;
  nome: string;
  responsavel: string;
  telefone: string;
  cnpj: string;
  endereco: string;
  cidade: string;
  horario: string;
  cameras: string;
  /** Minutos de espera até a mesa passar do limite. */
  limite: number;
};

/** O banco guarda só este resumo dos códigos de sessão e de recuperação. */
export const resumo = (codigo: string) =>
  createHash("sha256").update(codigo).digest("hex");

export async function abrirSessao(restauranteId: string) {
  const codigo = randomBytes(32).toString("base64url");
  const expira = new Date(Date.now() + DIAS * 24 * 60 * 60 * 1000);
  const sql = banco();
  await sql`delete from sessoes where expira_em < now()`;
  await sql`insert into sessoes (codigo, restaurante_id, expira_em)
    values (${resumo(codigo)}, ${restauranteId}, ${expira})`;
  (await cookies()).set(COOKIE, codigo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expira,
    path: "/",
  });
}

export async function fecharSessao() {
  const guardados = await cookies();
  const codigo = guardados.get(COOKIE)?.value;
  if (codigo)
    await banco()`delete from sessoes where codigo = ${resumo(codigo)}`;
  guardados.delete(COOKIE);
}

/** Dono da sessão, ou volta ao login. Toda leitura e gravação da área parte daqui. */
export const restauranteAtual = cache(async () => {
  const codigo = (await cookies()).get(COOKIE)?.value;
  if (!codigo) redirect("/entrar");
  const [restaurante] = await banco()<Restaurante[]>`
    select r.id, r.email, r.nome, r.responsavel, r.telefone, r.cnpj,
      r.endereco, r.cidade, r.horario, r.cameras, r.limite
    from sessoes s join restaurantes r on r.id = s.restaurante_id
    where s.codigo = ${resumo(codigo)} and s.expira_em > now()`;
  if (!restaurante) redirect("/entrar");
  return restaurante;
});
