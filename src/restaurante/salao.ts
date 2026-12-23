import { banco } from "@/candidatura/banco";
import type { Sala } from "@/salao/planta";
import type { Estado, MesaNoSalao } from "@/salao/simulacao";
import { restauranteAtual } from "./sessao";

export type Mesa = MesaNoSalao & {
  setor: string;
  lugares: number;
  coluna?: number | null;
  linha?: number | null;
};
/** Setores com mais de 30 mesas têm mais de uma parte. */
export type SalaDoSetor = Sala & { setor: string; parte: number };
export type Periodo = {
  numero: number;
  estado: Estado;
  inicio: Date;
  fim: Date;
  fonte: "equipe" | "camera";
};
/** Médias em segundos; nulas enquanto a etapa não aconteceu hoje. */
export type Hoje = {
  grupos: number;
  espera: number | null;
  atendimento: number | null;
  limpar: number | null;
};

/** Mesas com "desde" em segundos, como o painel espera. */
export async function mesasAtuais() {
  const { id } = await restauranteAtual();
  return banco()<Mesa[]>`
    select numero, setor, lugares, estado, coluna, linha, extract(epoch from desde)::int as desde
    from mesas where restaurante_id = ${id} order by numero`;
}

export async function salasAtuais() {
  const { id } = await restauranteAtual();
  return banco()<SalaDoSetor[]>`
    select setor, parte, colunas, linhas,
      porta_lado as "portaLado", porta_pos as "portaPos"
    from salas where restaurante_id = ${id}`;
}

/**
 * O dia vira às 5h, para o fim da noite contar no mesmo turno.
 * Espera encerrada pela câmera é grupo que saiu sem atendimento marcado: fica fora da média.
 */
export async function hojeAtual() {
  const { id } = await restauranteAtual();
  const [hoje] = await banco()<Hoje[]>`
    select
      (count(*) filter (where estado = 'espera' and fonte = 'equipe'))::int as grupos,
      (avg(extract(epoch from fim - inicio)) filter (where estado = 'espera' and fonte = 'equipe'))::int as espera,
      (avg(extract(epoch from fim - inicio)) filter (where estado = 'atendimento'))::int as atendimento,
      (avg(extract(epoch from fim - inicio)) filter (where estado = 'limpar'))::int as limpar
    from periodos where restaurante_id = ${id} and fim >= (
      date_trunc('day', now() at time zone 'America/Sao_Paulo' - interval '5 hours')
      + interval '5 hours') at time zone 'America/Sao_Paulo'`;
  return hoje;
}

export async function ultimosPeriodos() {
  const { id } = await restauranteAtual();
  return banco()<(Periodo & { id: string })[]>`
    select id, numero, estado, inicio, fim, fonte from periodos
    where restaurante_id = ${id} order by fim desc, id desc limit 6`;
}

export async function periodosDoMes() {
  const { id } = await restauranteAtual();
  return banco()<Periodo[]>`
    select numero, estado, inicio, fim, fonte from periodos
    where restaurante_id = ${id} and fim > now() - interval '30 days'
    order by fim, id`;
}
