// Dados simulados. A espera dos sábados e o total de clientes por sábado são os da apresentação.
export const HORAS = [18, 19, 20, 21, 22];
export const SETORES = ["Janela", "Centro", "Varanda"] as const;

export type Dia = "sexta" | "sabado" | "domingo";
export type Metrica = "espera" | "limpeza" | "permanencia";
export type Setor = (typeof SETORES)[number];

export const DIAS: Record<
  Dia,
  {
    nome: string;
    em: string;
    proximo: string;
    porHora: number[];
    noites: { data: string; clientes: number }[];
    proxima: string;
  }
> = {
  sexta: {
    nome: "sexta",
    em: "na sexta",
    proximo: "próxima sexta",
    porHora: [14, 27, 36, 27, 14],
    noites: noites(["06/11", "13/11", "20/11", "27/11"], [110, 124, 116, 122]),
    proxima: "04/12",
  },
  sabado: {
    nome: "sábado",
    em: "no sábado",
    proximo: "próximo sábado",
    porHora: [18, 34, 42, 31, 17],
    noites: noites(["07/11", "14/11", "21/11", "28/11"], [128, 146, 138, 156]),
    proxima: "05/12",
  },
  domingo: {
    nome: "domingo",
    em: "no domingo",
    proximo: "próximo domingo",
    porHora: [22, 30, 25, 13, 6],
    noites: noites(["08/11", "15/11", "22/11", "29/11"], [92, 101, 90, 101]),
    proxima: "06/12",
  },
};

function noites(datas: string[], clientes: number[]) {
  return datas.map((data, i) => ({ data, clientes: clientes[i] }));
}

export const METRICAS: Record<
  Metrica,
  {
    nome: string;
    descricao: string;
    /** Completa "No sábado, …" com o pior valor da noite. */
    pior: string;
    valores: Record<Dia, number[][]>;
  }
> = {
  espera: {
    nome: "Atendimento",
    descricao: "Minutos entre o grupo se sentar e ser atendido",
    pior: "a espera por atendimento chega a",
    valores: {
      sexta: [
        [3, 4, 6, 5, 3],
        [3, 5, 6, 5, 4],
        [4, 6, 8, 7, 4],
      ],
      sabado: [
        [3, 5, 6, 4, 3],
        [4, 6, 7, 5, 3],
        [4, 8, 10, 6, 4],
      ],
      domingo: [
        [4, 5, 4, 3, 3],
        [5, 6, 5, 3, 3],
        [6, 7, 5, 4, 3],
      ],
    },
  },
  limpeza: {
    nome: "Limpeza",
    descricao: "Minutos entre o grupo sair e a limpeza começar",
    pior: "a mesa vazia espera pela limpeza até",
    valores: {
      sexta: [
        [3, 3, 4, 4, 3],
        [3, 4, 5, 5, 4],
        [3, 4, 6, 6, 5],
      ],
      sabado: [
        [3, 4, 5, 5, 4],
        [3, 5, 7, 6, 5],
        [4, 6, 8, 8, 6],
      ],
      domingo: [
        [3, 4, 4, 3, 3],
        [4, 5, 5, 4, 3],
        [4, 6, 5, 4, 3],
      ],
    },
  },
  permanencia: {
    nome: "Na mesa",
    descricao: "Minutos entre o grupo se sentar e sair",
    pior: "os grupos ocupam a mesa por até",
    valores: {
      sexta: [
        [58, 66, 74, 70, 52],
        [62, 70, 78, 72, 55],
        [66, 75, 86, 80, 60],
      ],
      sabado: [
        [60, 68, 76, 74, 56],
        [64, 72, 82, 78, 58],
        [70, 80, 92, 88, 64],
      ],
      domingo: [
        [64, 66, 58, 50, 44],
        [68, 70, 60, 52, 46],
        [74, 76, 66, 56, 48],
      ],
    },
  },
};

export type Celula = { setor: number; hora: number };

export const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** Maior valor entre os três dias: a escala não muda ao trocar o dia. */
export const teto = (metrica: Metrica) =>
  Math.max(...Object.values(METRICAS[metrica].valores).flat(2));

/** As quatro noites que formam a média da célula. */
export function porNoite(metrica: Metrica, valor: number, c: Celula) {
  const passo = metrica === "permanencia" ? 4 : 1;
  const desvios = [-1, 1, -2, 2];
  const giro = (c.setor + c.hora) % 4;
  return desvios.map((_, i) => valor + desvios[(i + giro) % 4] * passo);
}

export function piorCelula(metrica: Metrica, dia: Dia): Celula {
  const linhas = METRICAS[metrica].valores[dia];
  const maior = Math.max(...linhas.flat());
  const setor = linhas.findIndex((l) => l.includes(maior));
  return { setor, hora: linhas[setor].indexOf(maior) };
}

export const NO_SETOR: Record<Setor, string> = {
  Janela: "na janela",
  Centro: "no centro",
  Varanda: "na varanda",
};

/** O que testar na próxima noite, a partir do pior horário de cada indicador. */
export function plano(dia: Dia) {
  const pior = (metrica: Metrica) => {
    const linhas = METRICAS[metrica].valores[dia];
    const c = piorCelula(metrica, dia);
    return {
      valor: linhas[c.setor][c.hora],
      media: media(linhas.flat()),
      onde: NO_SETOR[SETORES[c.setor]],
      hora: HORAS[c.hora],
    };
  };
  const [e, l, p] = [pior("espera"), pior("limpeza"), pior("permanencia")];
  const media1 = e.media.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  return [
    {
      acao: `Reforçar a equipe ${e.onde}, das ${e.hora - 1}h às ${e.hora + 1}h`,
      motivo: `Às ${e.hora}h, a espera por atendimento é de ${e.valor} min. A média da noite é de ${media1} min.`,
    },
    {
      acao: `Avisar a limpeza mais cedo ${l.onde}, a partir das ${l.hora - 1}h`,
      motivo: `Às ${l.hora}h, a mesa vazia espera ${l.valor} min até a limpeza começar.`,
    },
    {
      acao: `Dar mais folga às reservas das ${p.hora}h ${p.onde}`,
      motivo: `Cada grupo ocupa a mesa por ${p.valor} min, e ainda falta limpar.`,
    },
  ];
}
