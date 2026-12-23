export type Estado = "livre" | "espera" | "atendimento" | "limpar";

export type Mesa = {
  numero: number;
  estado: Estado;
  /** Segundo da simulação em que o estado começou. Negativo: antes da abertura da tela. */
  desde: number;
  duracao: number;
  /** Duração, em segundos, da última passagem por cada estado. */
  ultimos: Record<Exclude<Estado, "livre">, number>;
};

/** O que o painel precisa saber de uma mesa, simulada ou real. */
export type MesaNoSalao = Pick<Mesa, "numero" | "estado" | "desde">;

export const INICIO = 19 * 3600 + 7 * 60;
export const LIMITE_ESPERA = 10 * 60;
const AVISO_ANTES = 2 * 60;

export const PROXIMO: Record<Estado, Estado> = {
  livre: "espera",
  espera: "atendimento",
  atendimento: "limpar",
  limpar: "livre",
};

const DURACAO_BASE: Record<Estado, number> = {
  livre: 6 * 60,
  espera: 5 * 60,
  atendimento: 48 * 60,
  limpar: 4 * 60,
};

function mesa(
  numero: number,
  estado: Estado,
  decorrido: number,
  duracao: number,
): Mesa {
  const v = (numero * 47) % 180;
  return {
    numero,
    estado,
    desde: -decorrido,
    duracao,
    ultimos: { espera: 240 + v, atendimento: 3000 + v * 4, limpar: 200 + v },
  };
}

// Às 19:09:47 reproduz a tela da apresentação institucional.
export const MESAS_INICIAIS: Mesa[] = [
  mesa(1, "livre", 312, 900),
  mesa(2, "atendimento", 2790, 3050),
  mesa(3, "atendimento", 1260, 3400),
  mesa(4, "limpar", 85, 330),
  mesa(5, "atendimento", 640, 3100),
  mesa(6, "livre", 95, 315),
  mesa(7, "espera", 31, 390),
  mesa(8, "atendimento", 1985, 2420),
  mesa(9, "livre", 540, 1230),
  mesa(10, "atendimento", 402, 3300),
  mesa(11, "atendimento", 2210, 2990),
  mesa(12, "espera", 420, 625),
];

function transitar(m: Mesa, quando: number): Mesa {
  const estado = PROXIMO[m.estado];
  return {
    ...m,
    estado,
    desde: quando,
    // Variação fixa por mesa: o salão não muda todo de uma vez.
    duracao: DURACAO_BASE[estado] + ((m.numero * 53) % 240),
    ultimos:
      m.estado === "livre"
        ? m.ultimos
        : { ...m.ultimos, [m.estado]: quando - m.desde },
  };
}

export function avancar(mesas: Mesa[], agora: number): Mesa[] {
  return mesas.map((m) => {
    let atual = m;
    while (agora - atual.desde >= atual.duracao)
      atual = transitar(atual, atual.desde + atual.duracao);
    return atual;
  });
}

/** A câmera estima chegadas e saídas; atendimento e limpeza dependem da equipe. */
export function confirmar(mesas: Mesa[], numero: number, agora: number) {
  return mesas.map((m) =>
    m.numero === numero && (m.estado === "espera" || m.estado === "limpar")
      ? transitar(m, agora)
      : m,
  );
}

export type Evento = {
  id: string;
  quando: number;
  numero: number;
  texto: string;
  fonte: "Câmera" | "Equipe";
};

const ENTRADA: Record<Estado, Pick<Evento, "texto" | "fonte">> = {
  espera: { texto: "recebeu clientes", fonte: "Câmera" },
  atendimento: { texto: "teve o primeiro atendimento", fonte: "Equipe" },
  limpar: { texto: "ficou vazia", fonte: "Câmera" },
  livre: { texto: "foi limpa e liberada", fonte: "Equipe" },
};

/** Mudanças de estado entre dois instantes, da mais recente para a mais antiga. */
export function eventos(antes: Mesa[], depois: Mesa[]): Evento[] {
  return depois
    .filter((m, i) => m !== antes[i])
    .map((m) => ({
      id: `${m.numero}-${m.desde}-${m.estado}`,
      quando: m.desde,
      numero: m.numero,
      ...ENTRADA[m.estado],
    }))
    .sort((a, b) => b.quando - a.quando);
}

export function pendencias(
  mesas: MesaNoSalao[],
  agora: number,
  limite = LIMITE_ESPERA,
) {
  return mesas
    .filter((m) => m.estado === "espera" || m.estado === "limpar")
    .map((m) => {
      const tempo = agora - m.desde;
      const resta = limite - tempo;
      const alerta = m.estado === "espera" && resta <= AVISO_ANTES;
      return { numero: m.numero, estado: m.estado, tempo, resta, alerta };
    })
    .sort((a, b) => Number(b.alerta) - Number(a.alerta) || b.tempo - a.tempo);
}

const dois = (n: number) => String(n).padStart(2, "0");

/** 09:47, 1h05 ou 3 d. */
export function cronometro(s: number) {
  if (s >= 86400) return `${Math.floor(s / 86400)} d`;
  if (s >= 3600)
    return `${Math.floor(s / 3600)}h${dois(Math.floor((s % 3600) / 60))}`;
  return `${dois(Math.floor(s / 60))}:${dois(s % 60)}`;
}

export function relogio(agora: number) {
  const s = (INICIO + agora) % 86400;
  return `${dois(Math.floor(s / 3600))}:${cronometro(s % 3600)}`;
}
