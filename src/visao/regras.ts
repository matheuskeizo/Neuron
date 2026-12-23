import type { Estado } from "../salao/simulacao.ts";

/** Esquerda, topo, direita e base, de 0 a 1 em relação à imagem. */
export type Caixa = [x0: number, y0: number, x1: number, y1: number];
export type Tipo = "Pessoa" | "Mesa" | "Cadeira" | "Louça";
export type Deteccao = { tipo: Tipo; caixa: Caixa; certeza: number };
export type Traco = Deteccao & { id: number; visto: number };

/** Nomes do modelo que interessam a um salão. */
export const TIPOS: Record<string, Tipo> = {
  person: "Pessoa",
  "dining table": "Mesa",
  chair: "Cadeira",
  cup: "Louça",
  "wine glass": "Louça",
  bottle: "Louça",
  bowl: "Louça",
  fork: "Louça",
  knife: "Louça",
  spoon: "Louça",
};

const area = ([x0, y0, x1, y1]: Caixa) => (x1 - x0) * (y1 - y0);
const comum = (a: Caixa, b: Caixa) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const sobreposicao = (a: Caixa, b: Caixa) => {
  const c = comum(a, b);
  return c && c / (area(a) + area(b) - c);
};

/** Junta leituras de recortes diferentes: a mesma coisa vista duas vezes conta uma. */
export function semRepetir(vistos: Deteccao[]) {
  const ficam: Deteccao[] = [];
  for (const d of [...vistos].sort((a, b) => b.certeza - a.certeza)) {
    const repete = ficam.some(
      (f) =>
        f.tipo === d.tipo &&
        (sobreposicao(f.caixa, d.caixa) > 0.45 ||
          comum(f.caixa, d.caixa) >
            0.75 * Math.min(area(f.caixa), area(d.caixa))),
    );
    if (!repete) ficam.push(d);
  }
  return ficam;
}

const SOME_APOS = 700;

/** Liga as detecções de um quadro às do anterior: a marca não pisca nem treme. */
export function rastrear(antes: Traco[], vistos: Deteccao[], agora: number) {
  const livres = antes.filter((t) => agora - t.visto <= SOME_APOS);
  let id = Math.max(0, ...antes.map((t) => t.id));
  const atuais = vistos.map((d): Traco => {
    let par = -1;
    let melhor = 0.25;
    livres.forEach((t, i) => {
      const s = t.tipo === d.tipo ? sobreposicao(t.caixa, d.caixa) : 0;
      if (s > melhor) [par, melhor] = [i, s];
    });
    if (par < 0) return { ...d, id: ++id, visto: agora };
    const [t] = livres.splice(par, 1);
    const caixa = t.caixa.map((v, i) => (v + d.caixa[i]) / 2) as Caixa;
    return { ...d, caixa, id: t.id, visto: agora };
  });
  return [...atuais, ...livres];
}

/** Quantas pessoas há em cada área marcada. Cada uma conta só na área em que mais está. */
export function contarPorArea(
  areas: [numero: number, Caixa][],
  pessoas: Caixa[],
) {
  const total = new Map(areas.map(([n]) => [n, 0]));
  for (const p of pessoas) {
    let onde: number | undefined;
    let melhor = 0.4;
    for (const [n, a] of areas) {
      const parte = comum(a, p) / area(p);
      if (parte >= melhor) [onde, melhor] = [n, parte];
    }
    if (onde !== undefined) total.set(onde, (total.get(onde) ?? 0) + 1);
  }
  return total;
}

export const CHEGOU_APOS = 8_000;
export const SAIU_APOS = 30_000;
export type Suspeita = { mudanca: "chegou" | "saiu"; desde: number };

/**
 * A câmera só marca chegada e saída, e só depois de ver a mesma coisa por um tempo:
 * quem passa ao lado não ocupa a mesa. Atendimento e limpeza são da equipe.
 */
export function observar(
  estado: Estado,
  pessoas: number,
  antes: Suspeita | undefined,
  agora: number,
): { suspeita?: Suspeita; confirmou: boolean } {
  const mudanca =
    estado === "livre" && pessoas > 0
      ? "chegou"
      : (estado === "espera" || estado === "atendimento") && pessoas === 0
        ? "saiu"
        : undefined;
  if (!mudanca) return { confirmou: false };
  const suspeita: Suspeita =
    antes?.mudanca === mudanca ? antes : { mudanca, desde: agora };
  const espera = mudanca === "chegou" ? CHEGOU_APOS : SAIU_APOS;
  return agora - suspeita.desde >= espera
    ? { confirmou: true }
    : { suspeita, confirmou: false };
}
