"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { banco } from "@/candidatura/banco";
import { textos } from "@/formulario/textos";
import { type Estado, PROXIMO } from "@/salao/simulacao";
import { enviarRecuperacao } from "./email";
import {
  cadastro,
  cnpjValido,
  dados,
  faixaDeMesas,
  login,
  novaSenha,
  pedido,
  planta,
} from "./esquema";
import { conferirSenha, guardarSenha } from "./senha";
import { abrirSessao, restauranteAtual, resumo } from "./sessao";

// shortcut: limites por e-mail e global, somar limite por IP se houver ataque real.
const TENTATIVAS = 10;
const CONTAS_POR_HORA = 60;
const RECUPERACOES_POR_HORA = 3;

export type Resultado = {
  situacao: "inicial" | "entrou" | "salvo" | "invalido" | "falha";
  mensagem?: string;
  erros?: Record<string, string[] | undefined>;
  valores?: Record<string, string>;
};

const falha = (erro: unknown, valores: Record<string, string>): Resultado => {
  console.error("Área do restaurante:", erro);
  return {
    situacao: "falha",
    mensagem:
      "Nosso servidor não respondeu e o pedido não foi concluído. Tente de novo em alguns minutos.",
    valores,
  };
};

const invalido = (
  erro: z.ZodError,
  valores: Record<string, string>,
): Resultado => ({
  situacao: "invalido",
  erros: z.flattenError(erro).fieldErrors,
  valores,
});

export async function criarConta(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  // A senha nunca volta para a página.
  const { senha: _, ...valores } = textos(form);
  const lido = cadastro.safeParse(textos(form));
  if (!lido.success) return invalido(lido.error, valores);

  const { nome, responsavel, email, senha } = lido.data;
  try {
    const sql = banco();
    const [{ total }] = await sql<{ total: number }[]>`
      select count(*)::int as total from restaurantes
      where criado_em > now() - interval '1 hour'`;
    if (total >= CONTAS_POR_HORA) throw new Error("teto de contas por hora");
    const [conta] = await sql<{ id: string }[]>`
      insert into restaurantes ${sql({ nome, responsavel, email, senha: await guardarSenha(senha) })}
      on conflict (email) do nothing returning id`;
    if (!conta)
      return {
        situacao: "invalido",
        erros: { email: ["Já existe uma conta com este e-mail."] },
        valores,
      };
    await abrirSessao(conta.id);
  } catch (erro) {
    return falha(erro, valores);
  }
  return { situacao: "entrou" };
}

export async function entrar(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { senha: _, ...valores } = textos(form);
  const lido = login.safeParse(textos(form));
  if (!lido.success) return invalido(lido.error, valores);

  const { email, senha } = lido.data;
  try {
    const sql = banco();
    // Registra antes de conferir: pedidos simultâneos também contam.
    await sql`delete from tentativas_login where criado_em < now() - interval '15 minutes'`;
    await sql`insert into tentativas_login (email) values (${email})`;
    const [{ total }] = await sql<{ total: number }[]>`
      select count(*)::int as total from tentativas_login where email = ${email}`;
    if (total > TENTATIVAS)
      return {
        situacao: "falha",
        mensagem: "Muitas tentativas com este e-mail. Aguarde 15 minutos.",
        valores,
      };
    const [conta] = await sql<{ id: string; senha: string }[]>`
      select id, senha from restaurantes where email = ${email}`;
    if (!(await conferirSenha(senha, conta?.senha)))
      return {
        situacao: "falha",
        mensagem: "E-mail ou senha incorretos.",
        valores,
      };
    await sql`delete from tentativas_login where email = ${email}`;
    await abrirSessao(conta.id);
  } catch (erro) {
    return falha(erro, valores);
  }
  return { situacao: "entrou" };
}

export async function pedirRecuperacao(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  const valores = textos(form);
  const lido = pedido.safeParse(valores);
  if (!lido.success) return invalido(lido.error, valores);
  const { email } = lido.data;
  try {
    if (!process.env.SMTP_URL) throw new Error("SMTP_URL não definida");
    const sql = banco();
    await sql`delete from recuperacoes where criado_em < now() - interval '1 hour'`;
    const [conta] = await sql<{ id: string }[]>`
      select r.id from restaurantes r where email = ${email} and (
        select count(*) from recuperacoes where restaurante_id = r.id
      ) < ${RECUPERACOES_POR_HORA}`;
    if (conta) {
      const codigo = randomBytes(32).toString("base64url");
      await sql`insert into recuperacoes (codigo, restaurante_id)
        values (${resumo(codigo)}, ${conta.id})`;
      // Depois da resposta: a demora do envio revelaria que a conta existe.
      after(() =>
        enviarRecuperacao(email, codigo).catch((erro) =>
          console.error("E-mail de recuperação não enviado:", erro),
        ),
      );
    }
  } catch (erro) {
    return falha(erro, valores);
  }
  return {
    situacao: "salvo",
    mensagem: `Se houver uma conta com ${email}, o link chega em alguns minutos. Ele vale por 30 minutos.`,
  };
}

export async function redefinirSenha(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  const lido = novaSenha.safeParse(textos(form));
  if (!lido.success) return invalido(lido.error, {});
  const { senha, codigo } = lido.data;
  try {
    const id = await banco().begin(async (sql) => {
      const [pedido] = await sql<{ id: string }[]>`
        delete from recuperacoes where codigo = ${resumo(codigo)}
          and criado_em > now() - interval '30 minutes'
        returning restaurante_id as id`;
      if (!pedido) return;
      const [{ email }] = await sql<{ email: string }[]>`
        update restaurantes set senha = ${await guardarSenha(senha)}
        where id = ${pedido.id} returning email`;
      // Quem estava conectado com a senha antiga sai.
      await sql`delete from sessoes where restaurante_id = ${pedido.id}`;
      await sql`delete from recuperacoes where restaurante_id = ${pedido.id}`;
      await sql`delete from tentativas_login where email = ${email}`;
      return pedido.id;
    });
    if (!id)
      return {
        situacao: "falha",
        mensagem: "Este link venceu ou já foi usado. Peça um novo.",
      };
    await abrirSessao(id);
  } catch (erro) {
    return falha(erro, {});
  }
  return { situacao: "entrou" };
}

/** Passa a mesa para a etapa seguinte e guarda quanto durou a anterior. */
export async function avancarMesa(numero: number, de: Estado, camera = false) {
  const { id } = await restauranteAtual();
  const mesa = z.int().parse(numero);
  const atual = z.enum(["livre", "espera", "atendimento", "limpar"]).parse(de);
  // A câmera vê chegada e saída; atendimento e limpeza só a equipe confirma.
  if (camera && atual === "limpar") return;
  const para = camera && atual === "espera" ? "limpar" : PROXIMO[atual];
  // Se outra pessoa já avançou esta mesa, "antes" vem vazio e nada muda.
  await banco()`
    with antes as (
      select estado, desde from mesas
      where restaurante_id = ${id} and numero = ${mesa} and estado = ${atual}
      for update
    ), muda as (
      update mesas m set estado = ${para}, desde = now() from antes
      where m.restaurante_id = ${id} and m.numero = ${mesa}
    )
    insert into periodos (restaurante_id, numero, estado, inicio, fim, fonte)
    select ${id}::bigint, ${mesa}::int, estado, desde, now(),
      ${camera ? "camera" : "equipe"} from antes`;
  refresh();
}

/** Volta a mesa para a etapa anterior, como se o toque não tivesse acontecido. */
export async function desfazerMesa(numero: number) {
  const { id } = await restauranteAtual();
  const mesa = z.int().parse(numero);
  await banco()`
    with ultimo as (
      delete from periodos p using mesas m
      where p.restaurante_id = ${id} and p.numero = ${mesa}
        and m.restaurante_id = p.restaurante_id and m.numero = p.numero
        and p.fim = m.desde
      returning p.estado, p.inicio
    )
    update mesas m set estado = ultimo.estado, desde = ultimo.inicio from ultimo
    where m.restaurante_id = ${id} and m.numero = ${mesa}`;
  refresh();
}

export async function salvarPlanta(entrada: z.input<typeof planta>) {
  const { id } = await restauranteAtual();
  const p = planta.parse(entrada);
  await banco().begin(async (sql) => {
    await sql`
      insert into salas (restaurante_id, setor, parte, colunas, linhas, porta_lado, porta_pos)
      select ${id}::bigint, ${p.setor}, ${p.parte}::int, ${p.colunas}::int,
        ${p.linhas}::int, ${p.portaLado}, ${p.portaPos}::int
      where exists (select from mesas where restaurante_id = ${id} and setor = ${p.setor})
      on conflict (restaurante_id, setor, parte) do update set
        colunas = excluded.colunas, linhas = excluded.linhas,
        porta_lado = excluded.porta_lado, porta_pos = excluded.porta_pos`;
    await sql`
      update mesas m set coluna = d.coluna, linha = d.linha
      from jsonb_to_recordset(${sql.json(p.mesas)}) as d(numero int, coluna int, linha int)
      where m.restaurante_id = ${id} and m.setor = ${p.setor} and m.numero = d.numero`;
  });
  refresh();
}

export async function salvarDados(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { id } = await restauranteAtual();
  const valores = textos(form);
  const lido = dados.safeParse(valores);
  if (!lido.success) return invalido(lido.error, valores);
  try {
    const sql = banco();
    await sql`update restaurantes
      set ${sql(lido.data)}, atualizado_em = now() where id = ${id}`;
  } catch (erro) {
    return falha(erro, valores);
  }
  refresh();
  const { cnpj } = lido.data;
  return {
    situacao: "salvo",
    mensagem:
      cnpj && !cnpjValido(cnpj)
        ? "Dados salvos. Os dígitos finais do CNPJ não conferem; corrija se não for um teste."
        : "Dados salvos.",
  };
}

export async function salvarMesas(
  _anterior: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { id } = await restauranteAtual();
  const valores = textos(form);
  const lido = faixaDeMesas.safeParse(valores);
  if (!lido.success) return invalido(lido.error, valores);
  const { de, ate, setor, lugares } = lido.data;
  try {
    await banco()`
      insert into mesas (restaurante_id, numero, setor, lugares)
      select ${id}::bigint, n, ${setor}, ${lugares}::int
      from generate_series(${de}::int, ${ate}::int) n
      on conflict (restaurante_id, numero)
      do update set setor = excluded.setor, lugares = excluded.lugares`;
  } catch (erro) {
    return falha(erro, valores);
  }
  refresh();
  return {
    situacao: "salvo",
    mensagem: de === ate ? `Mesa ${de} salva.` : `Mesas ${de} a ${ate} salvas.`,
  };
}

export async function removerMesa(numero: number) {
  const { id } = await restauranteAtual();
  const mesa = z.int().parse(numero);
  await banco()`delete from mesas
    where restaurante_id = ${id} and numero = ${mesa}`;
  refresh();
}
