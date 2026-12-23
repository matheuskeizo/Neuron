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
    plural: string;
    em: string;
    porHora: number[];
    noites: { data: string; clientes: number }[];
    proxima: string;
  }
> = {
  sexta: {
    nome: "sexta",
    plural: "sextas",
    em: "na sexta",
    porHora: [14, 27, 36, 27, 14],
    noites: noites(["06/11", "13/11", "20/11", "27/11"], [110, 124, 116, 122]),
    proxima: "04/12",
  },
  sabado: {
    nome: "sábado",
    plural: "sábados",
    em: "no sábado",
    porHora: [18, 34, 42, 31, 17],
    noites: noites(["07/11", "14/11", "21/11", "28/11"], [128, 146, 138, 156]),
    proxima: "05/12",
  },
  domingo: {
    nome: "domingo",
    plural: "domingos",
    em: "no domingo",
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
    faixa: [number, number];
    valores: Record<Dia, number[][]>;
  }
> = {
  espera: {
    nome: "Primeiro atendimento",
    descricao: "Minutos entre o grupo se sentar e ser atendido",
    faixa: [3, 10],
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
    nome: "Início da limpeza",
    descricao: "Minutos entre o grupo sair e a limpeza começar",
    faixa: [3, 10],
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
    nome: "Permanência",
    descricao: "Minutos entre o grupo se sentar e sair",
    faixa: [44, 92],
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

/** Tom de 0 (claro) a 6 (escuro), fixo por métrica para comparar os dias. */
export function tom(metrica: Metrica, valor: number) {
  const [min, max] = METRICAS[metrica].faixa;
  return Math.round(((valor - min) / (max - min)) * 6);
}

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

export function sugestao(metrica: Metrica, dia: Dia, c: Celula) {
  const valor = METRICAS[metrica].valores[dia][c.setor][c.hora];
  const setor = SETORES[c.setor].toLowerCase();
  const local = setor === "centro" ? "o centro" : `a ${setor}`;
  const quando = DIAS[dia].em;
  const janela = `das ${HORAS[c.hora] - 1}h às ${HORAS[c.hora] + 1}h`;
  if (metrica === "permanencia")
    return `Ao reservar ${local} ${quando} às ${HORAS[c.hora]}h, conte com ${valor} minutos de mesa ocupada, mais a limpeza.`;
  if (tom(metrica, valor) < 3)
    return "Nenhum ajuste sugerido neste horário. Use-o como referência para comparar os outros.";
  return metrica === "espera"
    ? `Considere reforçar ${local} ${quando}, ${janela}. Depois compare a espera com a destas quatro noites.`
    : `Considere avisar a limpeza mais cedo para ${local} ${quando}, ${janela}. Depois compare com estas quatro noites.`;
}
