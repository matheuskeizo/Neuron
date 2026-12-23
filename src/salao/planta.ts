/** Planta de um setor: mesas em uma grade, com corredores entre todas as casas. */
export type Lado = "esquerda" | "direita" | "fundo" | "frente";
export type Sala = {
  colunas: number;
  linhas: number;
  portaLado: Lado;
  /** Corredor em que a porta fica, contado a partir do canto do fundo à esquerda. */
  portaPos: number;
};
export type Celula = [coluna: number, linha: number];
export type Ponto = [x: number, z: number];

export const MAX_COLUNAS = 6;
export const MAX_LINHAS = 5;
export const LARGURA = 3;
export const FUNDO = 3.7;
/** Piso além do último corredor. */
export const MARGEM = 1;

export const salaPadrao = (mesas: number): Sala => {
  const colunas = mesas > 4 * MAX_LINHAS ? MAX_COLUNAS : 4;
  const linhas = Math.max(3, Math.ceil(mesas / colunas));
  return { colunas, linhas, portaLado: "esquerda", portaPos: linhas };
};

export const portaCabe = (s: Sala) =>
  s.portaPos <=
  (s.portaLado === "esquerda" || s.portaLado === "direita"
    ? s.linhas
    : s.colunas);

/** Respeita os lugares escolhidos; quem não tem um válido vai para a primeira casa livre. */
export function organizar(
  mesas: { coluna?: number | null; linha?: number | null }[],
  sala: Sala,
): Celula[] {
  const ocupadas = new Set<string>();
  const ocupar = (c: number, l: number) => {
    const chave = `${c},${l}`;
    if (ocupadas.has(chave)) return false;
    ocupadas.add(chave);
    return true;
  };
  const lugares = mesas.map(({ coluna: c, linha: l }) =>
    c != null &&
    l != null &&
    c < sala.colunas &&
    l < sala.linhas &&
    ocupar(c, l)
      ? ([c, l] as Celula)
      : null,
  );
  let livre = 0;
  return lugares.map((lugar) => {
    if (lugar) return lugar;
    let c: number;
    let l: number;
    do {
      c = livre % sala.colunas;
      l = Math.floor(livre / sala.colunas);
      livre++;
    } while (!ocupar(c, l));
    return [c, l];
  });
}

export const corredorX = (s: Sala, i: number) => (i - s.colunas / 2) * LARGURA;
export const corredorZ = (s: Sala, j: number) => (j - s.linhas / 2) * FUNDO;

export const centro = (s: Sala, [c, l]: Celula): Ponto => [
  corredorX(s, c + 0.5),
  corredorZ(s, l + 0.5),
];

/** Soleira da porta e o ponto do corredor logo à frente dela. */
export function porta(s: Sala): { fora: Ponto; dentro: Ponto } {
  const lateral = s.portaLado === "esquerda" || s.portaLado === "direita";
  const i = lateral ? (s.portaLado === "esquerda" ? 0 : s.colunas) : s.portaPos;
  const j = lateral ? s.portaPos : s.portaLado === "fundo" ? 0 : s.linhas;
  const [x, z] = [corredorX(s, i), corredorZ(s, j)];
  const passo = {
    esquerda: [-MARGEM, 0],
    direita: [MARGEM, 0],
    fundo: [0, -MARGEM],
    frente: [0, MARGEM],
  }[s.portaLado];
  return { dentro: [x, z], fora: [x + passo[0], z + passo[1]] };
}

/** Da porta até a cadeira, só por corredores. Cada pessoa chega pelo seu lado da mesa. */
export function caminhoCliente(s: Sala, celula: Celula, lado: 1 | -1): Ponto[] {
  const { fora, dentro } = porta(s);
  const [x, z] = centro(s, celula);
  const cx = corredorX(s, lado === 1 ? celula[0] + 1 : celula[0]);
  const cadeira = z + lado * 0.95;
  return [
    fora,
    dentro,
    [cx, dentro[1]],
    [cx, cadeira],
    [x + lado * 0.38, cadeira],
  ];
}

/** Onde o garçom para: no corredor em frente à mesa. */
export const frente = (s: Sala, celula: Celula): Ponto => [
  centro(s, celula)[0],
  corredorZ(s, celula[1] + 1),
];

export function caminhoGarcom(s: Sala, [x, z]: Ponto, alvo: Ponto): Ponto[] {
  if (Math.abs(z - alvo[1]) < 0.05) return [alvo];
  const i = Math.round(x / LARGURA + s.colunas / 2);
  const cx = corredorX(s, Math.max(0, Math.min(s.colunas, i)));
  return [[cx, z], [cx, alvo[1]], alvo];
}
