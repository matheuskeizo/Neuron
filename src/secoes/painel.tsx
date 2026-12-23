"use client";

import { useInView, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMaite } from "@/marca/logos";
import {
  avancar,
  confirmar,
  cronometro,
  type Estado,
  type Evento,
  eventos,
  MESAS_INICIAIS,
  type Mesa,
  type MesaNoSalao,
  pendencias,
  relogio,
} from "@/salao/simulacao";
import { Segmentado } from "./segmentado";

const Salao3D = dynamic(() => import("@/salao/salao3d"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-sm text-texto-claro">
      Montando o salão…
    </p>
  ),
});

const SETORES = [
  { nome: "Janela", mesas: [0, 4] },
  { nome: "Centro", mesas: [4, 8] },
  { nome: "Varanda", mesas: [8, 12] },
];

export const ESTADOS: Record<
  Estado,
  { nome: string; legenda: string; cor: string }
> = {
  atendimento: {
    nome: "Em atendimento",
    legenda: "em atendimento",
    cor: "bg-oceano text-porcelana border-oceano",
  },
  espera: {
    nome: "Aguarda o primeiro atendimento",
    legenda: "à espera",
    cor: "bg-glacial text-noite border-glacial",
  },
  limpar: {
    nome: "Aguarda limpeza",
    legenda: "para limpar",
    cor: "listrado text-noite border-oceano",
  },
  livre: {
    nome: "Livre e limpa",
    legenda: "livres",
    cor: "bg-porcelana text-noite border-[#8ba3bb]",
  },
};

// Intervalo real em ms e segundos simulados por passo.
const RITMOS = { 1: [1000, 1], 5: [200, 1], 20: [100, 2] } as const;
type Ritmo = keyof typeof RITMOS;

// O que aconteceu antes de o visitante chegar.
const HISTORICO: Evento[] = [
  {
    id: "a",
    quando: -31,
    numero: 7,
    texto: "recebeu clientes",
    fonte: "Câmera",
  },
  {
    id: "b",
    quando: -85,
    numero: 4,
    texto: "ficou vazia",
    fonte: "Câmera",
  },
  {
    id: "c",
    quando: -95,
    numero: 6,
    texto: "foi limpa e liberada",
    fonte: "Equipe",
  },
  {
    id: "d",
    quando: -402,
    numero: 10,
    texto: "teve o primeiro atendimento",
    fonte: "Equipe",
  },
];

const inicial = { agora: 0, mesas: MESAS_INICIAIS, historico: HISTORICO };

function mudar(s: typeof inicial, agora: number, mesas: Mesa[]) {
  const novos = eventos(s.mesas, mesas);
  return {
    agora,
    mesas,
    historico: novos.length
      ? [...novos, ...s.historico].slice(0, 5)
      : s.historico,
  };
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function Painel() {
  const [salao, setSalao] = useState(inicial);
  const [selecionada, setSelecionada] = useState(12);
  const [pausaManual, setPausaManual] = useState<boolean>();
  const [ritmo, setRitmo] = useState<Ritmo>(5);
  const [limite, setLimite] = useState(10);
  const [vista, setVista] = useState<"3d" | "planta">("planta");
  const quadro = useRef<HTMLDivElement>(null);
  const visivel = useInView(quadro, { amount: 0.1 });
  const perto = useInView(quadro, { once: true, margin: "900px" });
  const movimentoReduzido = useReducedMotion() ?? false;
  const pausado = pausaManual ?? movimentoReduzido;

  // O 3D só é baixado em telas largas com WebGL, ou se a pessoa pedir.
  useEffect(() => {
    if (
      perto &&
      matchMedia("(min-width: 48rem)").matches &&
      document.createElement("canvas").getContext("webgl2")
    )
      setVista("3d");
  }, [perto]);

  useEffect(() => {
    if (pausado || !visivel) return;
    const [ms, passo] = RITMOS[ritmo];
    const id = setInterval(
      () =>
        setSalao((s) =>
          mudar(s, s.agora + passo, avancar(s.mesas, s.agora + passo)),
        ),
      ms,
    );
    return () => clearInterval(id);
  }, [pausado, visivel, ritmo]);

  const escolher = useCallback((n: number) => setSelecionada(n), []);
  const usarPlanta = useCallback(() => setVista("planta"), []);
  const { agora, mesas, historico } = salao;
  const fila = pendencias(mesas, agora, limite * 60);
  const mesa = mesas[selecionada - 1];
  const ultimoDaEquipe = historico.find((e) => e.fonte === "Equipe");
  // O garçom vai à mesa mais urgente; sem pendência, fica na última atendida.
  const destino = fila[0]?.alerta
    ? fila[0].numero
    : (ultimoDaEquipe?.numero ?? 7);

  return (
    <section id="painel" className="respiro">
      <div className="margem">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <h2 className="text-titulo">Uma mesa vazia nem sempre está livre</h2>
          <p className="max-w-[36rem] text-lg leading-relaxed text-texto-claro">
            O grupo saiu, mas a louça ficou. Escolha uma mesa, confirme o que a
            equipe fez e mude o limite de espera para ver quando a Maitê avisa.
          </p>
        </div>
      </div>

      <div
        ref={quadro}
        className="mx-auto mt-12 max-w-[94rem] sm:px-[clamp(0rem,2vw,2rem)] lg:mt-16"
      >
        <div className="overflow-hidden border-y border-fio-claro bg-porcelana sm:rounded-2xl sm:border">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-fio-claro px-5 py-3">
            <div className="flex items-center gap-5">
              <LogoMaite claro className="h-7 w-auto" />
              <span className="text-lg font-semibold tabular-nums">
                {relogio(agora)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmentado
                legenda="Velocidade da simulação"
                opcoes={[
                  [1, "1×"],
                  [5, "5×"],
                  [20, "20×"],
                ]}
                valor={ritmo}
                aoMudar={setRitmo}
              />
              <button
                type="button"
                onClick={() => setPausaManual(!pausado)}
                className="w-24 rounded-lg bg-noite py-2 text-sm font-medium text-porcelana transition-colors hover:bg-oceano"
              >
                {pausado ? "Continuar" : "Pausar"}
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1fr_23rem]">
            <div className="relative bg-[#eef5fb]">
              <div className="absolute left-4 top-4 z-10">
                <Segmentado
                  legenda="Modo de exibição"
                  opcoes={[
                    ["3d", "3D"],
                    ["planta", "Planta"],
                  ]}
                  valor={vista}
                  aoMudar={setVista}
                />
              </div>
              <div className="h-[34rem] overflow-hidden lg:h-[41rem]">
                {vista === "3d" ? (
                  <Salao3D
                    mesas={mesas}
                    agora={agora}
                    selecionada={selecionada}
                    alertas={fila.filter((p) => p.alerta).map((p) => p.numero)}
                    destino={destino}
                    ativo={visivel}
                    movimentoReduzido={movimentoReduzido}
                    aoEscolher={escolher}
                    aoFicarLento={usarPlanta}
                  />
                ) : (
                  <Planta
                    mesas={mesas}
                    agora={agora}
                    selecionada={selecionada}
                    aoEscolher={escolher}
                  />
                )}
              </div>
              <ul className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                {Object.entries(ESTADOS).map(([estado, e]) => (
                  <li key={estado} className="flex items-center gap-2">
                    <span
                      className={`size-3.5 rounded-[3px] border ${e.cor}`}
                    />
                    <span className="tabular-nums">
                      {mesas.filter((m) => m.estado === estado).length}{" "}
                      {e.legenda}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col border-t border-fio-claro lg:border-l lg:border-t-0">
              <DetalheMesa
                mesa={mesa}
                tempo={agora - mesa.desde}
                limite={limite * 60}
                aoConfirmar={() =>
                  setSalao((s) =>
                    mudar(s, s.agora, confirmar(s.mesas, selecionada, s.agora)),
                  )
                }
              />
              <div className="min-h-64 flex-1 px-5 py-5">
                <h3 className="font-medium">Atenção da equipe</h3>
                {fila.length === 0 && (
                  <p className="mt-3 text-texto-claro">
                    Nenhuma mesa aguarda a equipe agora
                  </p>
                )}
                <ul className="mt-1 divide-y divide-fio-claro">
                  {fila.slice(0, 4).map((p) => (
                    <li key={p.numero}>
                      <button
                        type="button"
                        onClick={() => setSelecionada(p.numero)}
                        className="grid w-full grid-cols-[1fr_auto] gap-x-4 py-2.5 text-left hover:text-oceano"
                      >
                        <span className="font-medium">
                          Mesa {doisDigitos(p.numero)}
                        </span>
                        <span className="font-semibold tabular-nums text-oceano">
                          {cronometro(p.tempo)}
                        </span>
                        <span className="col-span-2 text-sm text-texto-claro">
                          {p.alerta
                            ? avisoLimite(p.resta, limite)
                            : ESTADOS[p.estado].nome}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="grid border-t border-fio-claro lg:grid-cols-[21rem_1fr]">
            <label className="block border-b border-fio-claro px-5 py-5 lg:border-b-0 lg:border-r">
              <span className="flex items-baseline justify-between">
                <span className="font-medium">Limite de espera</span>
                <span className="text-lg font-semibold tabular-nums">
                  {limite} min
                </span>
              </span>
              <input
                type="range"
                min={5}
                max={15}
                value={limite}
                onChange={(e) => setLimite(Number(e.target.value))}
                className="mt-3 w-full accent-oceano"
              />
              <span className="mt-1.5 block text-sm text-texto-claro">
                O aviso chega 2 minutos antes
              </span>
            </label>
            <div className="px-5 py-5">
              <h3 className="font-medium">Últimos registros</h3>
              <ol className="mt-3 grid gap-x-10 gap-y-2 text-[0.9375rem] md:grid-cols-2">
                {historico.slice(0, 4).map((e) => (
                  <li
                    key={e.id}
                    className="grid grid-cols-[4.25rem_1fr_auto] gap-x-3 tabular-nums"
                  >
                    <span className="text-texto-claro">
                      {relogio(e.quando)}
                    </span>
                    <span className="truncate">
                      <b className="font-medium">
                        Mesa {doisDigitos(e.numero)}
                      </b>{" "}
                      {e.texto}
                    </span>
                    <span className="text-texto-claro">{e.fonte}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
        <p className="mt-3 px-5 text-sm text-texto-claro sm:px-0">
          Simulação com dados fictícios. O produto em desenvolvimento pode ter
          outra aparência.
        </p>
      </div>
    </section>
  );
}

export function avisoLimite(resta: number, limite: number) {
  const alvo = `limite de ${limite} min`;
  return resta > 0
    ? `Faltam ${resta >= 60 ? `${cronometro(resta)} min` : `${resta} s`} para o ${alvo}`
    : `A espera passou do ${alvo}`;
}

function Planta(props: {
  mesas: Mesa[];
  agora: number;
  selecionada: number;
  aoEscolher: (n: number) => void;
}) {
  return (
    <div className="flex h-full flex-col justify-center gap-5 px-5 pb-14 pt-16 sm:px-10">
      {SETORES.map((setor) => (
        <fieldset key={setor.nome}>
          <legend className="mb-2 text-sm text-texto-claro">
            {setor.nome}
          </legend>
          <div className="grid grid-cols-4 gap-3 sm:gap-7">
            {props.mesas.slice(...setor.mesas).map((m) => (
              <BotaoMesa
                key={m.numero}
                mesa={m}
                tempo={props.agora - m.desde}
                ativa={m.numero === props.selecionada}
                aoEscolher={() => props.aoEscolher(m.numero)}
              />
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function BotaoMesa(props: {
  mesa: MesaNoSalao;
  tempo: number;
  ativa: boolean;
  aoEscolher: () => void;
}) {
  const { mesa, tempo, ativa, aoEscolher } = props;
  const ocupada = mesa.estado === "espera" || mesa.estado === "atendimento";
  const cadeiras = (
    <span className="flex justify-center gap-[12%]" aria-hidden="true">
      {["a", "b"].map((c) => (
        <span
          key={c}
          className={`h-1.5 w-[28%] rounded-full transition-colors duration-500 ${ocupada ? "bg-[#7f9cb8]" : "bg-fio-claro"}`}
        />
      ))}
    </span>
  );
  return (
    <button
      type="button"
      aria-pressed={ativa}
      onClick={aoEscolher}
      className={`group relative w-full space-y-1.5 rounded-lg p-1 outline-offset-2 ${ativa ? "outline-2 outline-noite" : ""}`}
    >
      {cadeiras}
      <span
        className={`flex h-14 flex-col items-center justify-center rounded-md border leading-tight transition-colors duration-500 group-hover:border-noite sm:h-20 ${ESTADOS[mesa.estado].cor}`}
      >
        <span className="font-semibold sm:text-lg">
          <span className="sr-only">Mesa </span>
          {doisDigitos(mesa.numero)}
        </span>
        <span className="text-xs font-medium tabular-nums">
          {cronometro(tempo)}
        </span>
        <span className="sr-only">, {ESTADOS[mesa.estado].nome}</span>
      </span>
      {cadeiras}
    </button>
  );
}

function DetalheMesa(props: {
  mesa: Mesa;
  tempo: number;
  limite: number;
  aoConfirmar: () => void;
}) {
  const { mesa, tempo, limite, aoConfirmar } = props;
  const acao = {
    espera: "Confirmar atendimento",
    limpar: "Confirmar mesa limpa",
    atendimento: null,
    livre: null,
  }[mesa.estado];

  return (
    <div className="bg-noite px-5 py-6 text-porcelana">
      <div className="flex items-baseline justify-between">
        <h3 className="text-2xl font-medium tracking-tight">
          Mesa {doisDigitos(mesa.numero)}
        </h3>
        <span className="text-4xl font-semibold tabular-nums tracking-tight text-glacial">
          {cronometro(tempo)}
        </span>
      </div>
      <p className="mt-1" aria-live="polite">
        {ESTADOS[mesa.estado].nome}
      </p>
      <div
        aria-hidden="true"
        className={`mt-4 h-1.5 overflow-hidden rounded-full bg-[#13233a] ${mesa.estado === "espera" ? "" : "invisible"}`}
      >
        <div
          className="h-full origin-left bg-glacial"
          style={{ transform: `scaleX(${Math.min(1, tempo / limite)})` }}
        />
      </div>
      <div className="mt-4 flex min-h-12 items-center">
        {acao ? (
          <button
            type="button"
            onClick={aoConfirmar}
            className="w-full rounded-lg bg-glacial py-3 font-medium text-noite transition-colors hover:bg-porcelana"
          >
            {acao}
          </button>
        ) : (
          <p className="text-[0.9375rem] leading-snug text-texto-escuro">
            {mesa.estado === "livre"
              ? "Pronta para receber o próximo grupo"
              : "A Maitê avisa a equipe quando o grupo sair"}
          </p>
        )}
      </div>
      <dl className="mt-5 space-y-1.5 border-t border-fio-escuro pt-4 text-sm text-texto-escuro">
        {(
          [
            ["Última espera", mesa.ultimos.espera],
            ["Último atendimento", mesa.ultimos.atendimento],
            ["Última limpeza", mesa.ultimos.limpar],
          ] as const
        ).map(([nome, valor]) => (
          <div key={nome} className="flex justify-between">
            <dt>{nome}</dt>
            <dd className="font-semibold tabular-nums text-porcelana">
              {cronometro(valor)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
