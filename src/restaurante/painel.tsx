"use client";

import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { MAX_COLUNAS, MAX_LINHAS, organizar, salaPadrao } from "@/salao/planta";
import { cronometro, type Estado, pendencias } from "@/salao/simulacao";
import { avisoLimite, BotaoMesa, ESTADOS } from "@/secoes/painel";
import { Segmentado } from "@/secoes/segmentado";
import { avancarMesa, desfazerMesa } from "./acoes";
import { FormularioMesas } from "./formularios";
import { lugarDaPorta, Planejar, SeloEntrada } from "./planejar";
import type { Mesa, SalaDoSetor } from "./salao";

const Salao3D = dynamic(() => import("@/salao/salao3d"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-sm text-texto-claro">
      Montando o salão…
    </p>
  ),
});

const ACAO: Record<Estado, { botao: string; feito: string }> = {
  livre: { botao: "Clientes chegaram", feito: "clientes na mesa" },
  espera: { botao: "Confirmar atendimento", feito: "atendimento confirmado" },
  atendimento: { botao: "Clientes saíram", feito: "aguarda limpeza" },
  limpar: { botao: "Confirmar mesa limpa", feito: "livre de novo" },
};
const POR_VISTA = MAX_COLUNAS * MAX_LINHAS;
const ATUALIZAR_A_CADA = 10_000;

const dois = (n: number) => String(n).padStart(2, "0");

/** Um setor por vista; os muito grandes se dividem em partes. */
function separar(mesas: Mesa[], salas: SalaDoSetor[]) {
  return [...Map.groupBy(mesas, (m) => m.setor)].flatMap(([setor, lista]) =>
    Array.from({ length: Math.ceil(lista.length / POR_VISTA) }, (_, parte) => {
      const daVista = lista.slice(parte * POR_VISTA, (parte + 1) * POR_VISTA);
      const salva = salas.find((s) => s.setor === setor && s.parte === parte);
      // Mesas novas podem não caber na sala que foi salva.
      const sala =
        salva && salva.colunas * salva.linhas >= daVista.length
          ? salva
          : salaPadrao(daVista.length);
      return {
        nome: parte ? `${setor} ${parte + 1}` : setor,
        setor,
        parte,
        mesas: daVista,
        planta: { sala, celulas: organizar(daVista, sala) },
      };
    }),
  );
}
const VAZIA = { sala: salaPadrao(0), celulas: [] };

/** Relógio do servidor: um celular com a hora errada não muda os tempos. */
function useAgora(servidor: number) {
  const [agora, setAgora] = useState(servidor);
  useEffect(() => {
    const diferenca = servidor - Date.now() / 1000;
    const marcar = () => setAgora(Math.floor(Date.now() / 1000 + diferenca));
    const id = setInterval(marcar, 1000);
    return () => clearInterval(id);
  }, [servidor]);
  return Math.max(agora, servidor);
}

export function PainelDoRestaurante(props: {
  mesas: Mesa[];
  salas: SalaDoSetor[];
  limite: number;
  agora: number;
}) {
  const { mesas, salas, limite } = props;
  const agora = useAgora(props.agora);
  const [escolhida, setEscolhida] = useState<number>();
  const [ultima, setUltima] = useState<{ numero: number; feito: string }>();
  const [falhou, setFalhou] = useState(false);
  const [modo, setModo] = useState<"3d" | "planta">("planta");
  const [planejando, setPlanejando] = useState(false);
  const [salvando, salvar] = useTransition();
  const movimentoReduzido = useReducedMotion() ?? false;
  const router = useRouter();

  useEffect(() => {
    if (
      matchMedia("(min-width: 48rem)").matches &&
      document.createElement("canvas").getContext("webgl2")
    )
      setModo("3d");
  }, []);

  // Mostra o que outro aparelho da equipe marcou.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  }, [router]);

  const usarPlanta = useCallback(() => setModo("planta"), []);
  const escolher = useCallback((n: number) => setEscolhida(n), []);

  const fila = pendencias(mesas, agora, limite * 60);
  const mesa =
    mesas.find((m) => m.numero === escolhida) ??
    mesas.find((m) => m.numero === fila[0]?.numero) ??
    mesas[0];
  const vistas = useMemo(() => separar(mesas, salas), [mesas, salas]);
  const vista = vistas.find((v) => v.mesas.includes(mesa));
  const visiveis = vista?.mesas ?? [];
  const planta = vista?.planta ?? VAZIA;

  const executar = (acao: () => Promise<void>, depois: typeof ultima) =>
    salvar(async () => {
      try {
        setFalhou(false);
        await acao();
        setUltima(depois);
      } catch {
        setFalhou(true);
      }
    });

  if (planejando && vista)
    return (
      <Planejar
        {...vista}
        sala={planta.sala}
        celulas={planta.celulas}
        aoFechar={() => setPlanejando(false)}
      />
    );

  return (
    <div className="overflow-hidden rounded-2xl border border-fio-claro bg-porcelana lg:grid lg:grid-cols-[1fr_23rem]">
      <div className="relative flex flex-col bg-[#eef5fb]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
          <Segmentado
            legenda="Modo de exibição"
            opcoes={[
              ["3d", "3D"],
              ["planta", "Planta"],
            ]}
            valor={modo}
            aoMudar={setModo}
          />
          {vista && (
            <button
              type="button"
              onClick={() => {
                // Fixa a mesa: a fila mudar não troca o setor durante a edição.
                setEscolhida(mesa.numero);
                setPlanejando(true);
              }}
              className="mr-auto rounded-md border border-[#7d92a8] bg-porcelana px-3.5 py-2 text-sm font-medium hover:border-noite"
            >
              Planejar planta
            </button>
          )}
          {vistas.length > 1 && vista && (
            <label className="flex items-center gap-3 text-sm">
              Setor
              <select
                aria-label="Setor"
                value={vista.nome}
                onChange={(e) =>
                  setEscolhida(
                    vistas.find((v) => v.nome === e.target.value)?.mesas[0]
                      .numero,
                  )
                }
                className="seta h-10 max-w-48 rounded-md border border-[#7d92a8] pl-3 pr-9 font-medium"
              >
                {vistas.map((v) => (
                  <option key={v.nome}>{v.nome}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div
          className={
            modo === "3d" ? "h-[30rem] lg:h-[36rem]" : "min-h-72 flex-1"
          }
        >
          {modo === "3d" ? (
            <Salao3D
              // Outro setor ou outra planta é outro desenho: ninguém caminha entre eles.
              key={JSON.stringify([visiveis.map((m) => m.numero), planta])}
              mesas={visiveis}
              planta={planta}
              agora={agora}
              selecionada={mesa?.numero ?? 0}
              alertas={fila.filter((p) => p.alerta).map((p) => p.numero)}
              destino={ultima?.numero ?? mesa?.numero ?? 0}
              ativo
              movimentoReduzido={movimentoReduzido}
              aoEscolher={escolher}
              aoFicarLento={usarPlanta}
            />
          ) : (
            <div className="px-10 py-10 sm:px-14">
              <div
                className="relative mx-auto grid"
                style={{
                  gridTemplateColumns: `repeat(${planta.sala.colunas}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${planta.sala.linhas}, minmax(5.5rem, auto))`,
                  maxWidth: `${planta.sala.colunas * 9}rem`,
                }}
              >
                {visiveis.map((m, i) => (
                  <div
                    key={m.numero}
                    className="p-0.5 sm:p-2"
                    style={{
                      gridColumn: planta.celulas[i][0] + 1,
                      gridRow: planta.celulas[i][1] + 1,
                    }}
                  >
                    <BotaoMesa
                      mesa={m}
                      tempo={agora - m.desde}
                      ativa={m === mesa}
                      aoEscolher={() => setEscolhida(m.numero)}
                    />
                  </div>
                ))}
                {vista && (
                  <span
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={lugarDaPorta(planta.sala)}
                  >
                    <SeloEntrada
                      vertical={
                        planta.sala.portaLado === "esquerda" ||
                        planta.sala.portaLado === "direita"
                      }
                    />
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
        {mesas.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 px-5 pb-4 text-sm">
            {Object.entries(ESTADOS).map(([estado, e]) => (
              <li key={estado} className="flex items-center gap-2">
                <span className={`size-3.5 rounded-[3px] border ${e.cor}`} />
                <span className="tabular-nums">
                  {mesas.filter((m) => m.estado === estado).length} {e.legenda}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-fio-claro lg:border-l lg:border-t-0">
        {!mesa ? (
          <div className="px-5 py-6">
            <h2 className="text-2xl font-medium tracking-tight">
              Coloque suas mesas no salão
            </h2>
            <p className="mb-6 mt-2 text-texto-claro">
              Elas aparecem aqui assim que você salvar.
            </p>
            <FormularioMesas />
          </div>
        ) : (
          <>
            <div className="bg-noite px-5 py-6 text-porcelana">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-2xl font-medium tracking-tight">
                  Mesa {dois(mesa.numero)}
                </h2>
                <span className="text-4xl font-semibold tabular-nums tracking-tight text-glacial">
                  {cronometro(agora - mesa.desde)}
                </span>
              </div>
              <p className="mt-1" aria-live="polite">
                {ESTADOS[mesa.estado].nome}
              </p>
              <p className="mt-1 text-[0.9375rem] text-texto-escuro">
                {mesa.setor}, {mesa.lugares}{" "}
                {mesa.lugares === 1 ? "lugar" : "lugares"}
              </p>
              <button
                type="button"
                disabled={salvando}
                onClick={() =>
                  executar(() => avancarMesa(mesa.numero, mesa.estado), {
                    numero: mesa.numero,
                    feito: ACAO[mesa.estado].feito,
                  })
                }
                className="mt-5 w-full rounded-lg bg-glacial py-3 font-medium text-noite transition-colors hover:bg-porcelana disabled:opacity-70"
              >
                {ACAO[mesa.estado].botao}
              </button>
              <div className="mt-3 flex min-h-6 justify-between gap-4 text-[0.9375rem] text-texto-escuro">
                {falhou ? (
                  <p role="alert">Não foi salvo. Tente de novo.</p>
                ) : (
                  ultima && (
                    <>
                      <p>
                        Mesa {dois(ultima.numero)}: {ultima.feito}
                      </p>
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() =>
                          executar(() => desfazerMesa(ultima.numero), undefined)
                        }
                        className="font-medium text-porcelana underline underline-offset-4"
                      >
                        Desfazer
                      </button>
                    </>
                  )
                )}
              </div>
            </div>
            <div className="px-5 py-5">
              <h3 className="font-medium">Atenção da equipe</h3>
              {fila.length === 0 && (
                <p className="mt-3 text-texto-claro">
                  Nenhuma mesa aguarda a equipe agora
                </p>
              )}
              <ul className="mt-1 max-h-72 divide-y divide-fio-claro overflow-y-auto">
                {fila.map((p) => (
                  <li key={p.numero}>
                    <button
                      type="button"
                      onClick={() => setEscolhida(p.numero)}
                      className="grid w-full grid-cols-[1fr_auto] gap-x-4 py-2.5 text-left hover:text-oceano"
                    >
                      <span className="font-medium">Mesa {dois(p.numero)}</span>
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
          </>
        )}
      </div>
    </div>
  );
}
