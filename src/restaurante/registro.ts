import type { Mesa, Periodo } from "./salao";
import type { Restaurante } from "./sessao";

const ETAPAS: Record<Periodo["estado"], string> = {
  livre: "Livre",
  espera: "Espera",
  atendimento: "Atendimento",
  limpar: "Limpeza",
};

const hora = (d: Date) =>
  d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

/** Protege a planilha: texto iniciado por = + - @ seria executado como fórmula. */
const celula = (valor: string | number) => {
  const texto = String(valor);
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return `"${seguro.replaceAll('"', '""')}"`;
};

/** CSV com ponto e vírgula e BOM, como o Excel em português espera. */
export function montarRegistro(
  r: Restaurante,
  mesas: Mesa[],
  periodos: Periodo[],
  agora: Date,
) {
  const linhas: (string | number)[][] = [
    ["Restaurante", r.nome],
    ["Responsável", r.responsavel],
    ["E-mail", r.email],
    ["Telefone", formatarTelefone(r.telefone)],
    ["CNPJ", formatarCnpj(r.cnpj)],
    ["Endereço", r.endereco],
    ["Cidade", r.cidade],
    ["Horário de funcionamento", r.horario],
    ["Câmeras no salão", r.cameras],
    ["Total de mesas", mesas.length],
    ["Total de lugares", mesas.reduce((t, m) => t + m.lugares, 0)],
    ["Limite de espera (min)", r.limite],
    ["Registro gerado em", hora(agora)],
    [],
    ["Mesa", "Setor", "Lugares"],
    ...mesas.map((m) => [m.numero, m.setor, m.lugares]),
    [],
    ["Movimento dos últimos 30 dias"],
    ["Mesa", "Etapa", "Início", "Fim", "Minutos", "Marcado por"],
    ...periodos.map((p) => [
      p.numero,
      p.estado === "espera" && p.fonte === "camera"
        ? "Espera sem atendimento marcado"
        : ETAPAS[p.estado],
      hora(p.inicio),
      hora(p.fim),
      ((p.fim.getTime() - p.inicio.getTime()) / 60000)
        .toFixed(1)
        .replace(".", ","),
      p.fonte === "camera" ? "Câmera" : "Equipe",
    ]),
  ];
  return `\uFEFF${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`;
}

export const formatarCnpj = (v: string) =>
  v.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");

export const formatarTelefone = (v: string) =>
  v.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
