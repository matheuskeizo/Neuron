"use client";

import { useRef, useState, useTransition } from "react";
import {
  type Celula,
  type Lado,
  MAX_COLUNAS,
  MAX_LINHAS,
  organizar,
  portaCabe,
  type Sala,
} from "@/salao/planta";
import { salvarPlanta } from "./acoes";
import type { Mesa } from "./salao";

const LADOS: [Lado, string][] = [
  ["fundo", "no fundo"],
  ["direita", "à direita"],
  ["frente", "na frente"],
  ["esquerda", "à esquerda"],
];
const dois = (n: number) => String(n).padStart(2, "0");
const casas = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Posição de um ponto de entrada em volta da grade, em porcentagem. */
export function lugarDaPorta(sala: Sala) {
  const { portaLado: lado, portaPos: pos, colunas, linhas } = sala;
  const lateral = lado === "esquerda" || lado === "direita";
  return {
    left: lateral
      ? lado === "esquerda"
        ? "-1.25rem"
        : "calc(100% + 1.25rem)"
      : `${(pos / colunas) * 100}%`,
    top: lateral
      ? `${(pos / linhas) * 100}%`
      : lado === "fundo"
        ? "-1.25rem"
        : "calc(100% + 1.25rem)",
  };
}

export function Planejar(props: {
  setor: string;
  parte: number;
  mesas: Mesa[];
  sala: Sala;
  celulas: Celula[];
  aoFechar: () => void;
}) {
  const { setor, parte, aoFechar } = props;
  // Cópia: o painel se atualiza sozinho e não pode mexer na planta em edição.
  const [mesas] = useState(props.mesas);
  const [sala, setSala] = useState(props.sala);
  const [lugares, setLugares] = useState(props.celulas);
  const [pega, setPega] = useState<number>();
  const [arrasto, setArrasto] = useState<{ i: number; x: number; y: number }>();
  const origem = useRef<{ x: number; y: number }>(undefined);
  const arrastou = useRef(false);
  const [falhou, setFalhou] = useState(false);
  const [salvando, salvar] = useTransition();

  const redimensionar = (medida: Partial<Sala>) => {
    const nova = { ...sala, ...medida };
    if (!portaCabe(nova))
      nova.portaPos =
        nova.portaLado === "esquerda" || nova.portaLado === "direita"
          ? nova.linhas
          : nova.colunas;
    setSala(nova);
    setLugares(
      organizar(
        lugares.map(([coluna, linha]) => ({ coluna, linha })),
        nova,
      ),
    );
    setPega(undefined);
  };

  /** Casa ocupada: as duas mesas trocam de lugar. */
  const mover = (i: number, [c, l]: Celula) => {
    const antes = lugares[i];
    setLugares(
      lugares.map((lugar, k) =>
        k === i ? [c, l] : lugar[0] === c && lugar[1] === l ? antes : lugar,
      ),
    );
    setPega(undefined);
  };

  const soltar = (i: number, x: number, y: number) => {
    const alvo = document
      .elementsFromPoint(x, y)
      .find((e) => e instanceof HTMLElement && e.dataset.casa) as
      | HTMLElement
      | undefined;
    if (alvo?.dataset.casa)
      mover(i, alvo.dataset.casa.split(",").map(Number) as Celula);
  };

  const medida = (
    rotulo: string,
    chave: "colunas" | "linhas",
    maximo: number,
  ) => (
    <label className="flex items-center gap-3">
      {rotulo}
      <select
        aria-label={rotulo}
        value={sala[chave]}
        onChange={(e) => redimensionar({ [chave]: Number(e.target.value) })}
        className="seta h-10 rounded-md border border-[#7d92a8] pl-3 pr-9 font-medium"
      >
        {casas(maximo).map((i) => (
          <option
            key={i}
            value={i + 1}
            disabled={
              (i + 1) * (chave === "colunas" ? sala.linhas : sala.colunas) <
              mesas.length
            }
          >
            {i + 1}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-fio-claro bg-[#eef5fb]">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-b border-fio-claro bg-porcelana px-5 py-5">
        <div className="max-w-[34rem]">
          <h2 className="text-2xl font-medium tracking-tight">
            Planta: {setor}
            {parte > 0 && ` ${parte + 1}`}
          </h2>
          <p className="mt-1.5 text-texto-claro">
            Arraste as mesas, ou toque em uma e depois no lugar novo. Os pontos
            em volta escolhem onde fica a entrada.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 text-[0.9375rem]">
          {medida("Colunas", "colunas", MAX_COLUNAS)}
          {medida("Linhas", "linhas", MAX_LINHAS)}
        </div>
      </div>

      <div className="px-11 py-12 sm:px-16">
        <div
          className="relative mx-auto grid"
          style={{
            gridTemplateColumns: `repeat(${sala.colunas}, minmax(0, 1fr))`,
            maxWidth: `${sala.colunas * 9}rem`,
          }}
        >
          {casas(sala.linhas).flatMap((l) =>
            casas(sala.colunas).map((c) => {
              const i = lugares.findIndex((p) => p[0] === c && p[1] === l);
              const mesa = mesas[i];
              const movendo = mesa && arrasto?.i === i;
              return (
                <div
                  key={`${c},${l}`}
                  data-casa={`${c},${l}`}
                  className={`relative -ml-px -mt-px h-20 border border-dashed border-[#a9bfd4] p-1.5 sm:h-24 sm:p-2.5 ${movendo ? "z-20" : ""}`}
                >
                  {mesa ? (
                    <button
                      type="button"
                      aria-pressed={pega === i}
                      aria-label={`Mesa ${mesa.numero}, linha ${l + 1}, coluna ${c + 1}`}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        origem.current = { x: e.clientX, y: e.clientY };
                        arrastou.current = false;
                      }}
                      onPointerMove={(e) => {
                        if (!origem.current) return;
                        const x = e.clientX - origem.current.x;
                        const y = e.clientY - origem.current.y;
                        if (Math.hypot(x, y) > 6) arrastou.current = true;
                        if (arrastou.current) setArrasto({ i, x, y });
                      }}
                      onPointerUp={(e) => {
                        origem.current = undefined;
                        setArrasto(undefined);
                        if (arrastou.current) soltar(i, e.clientX, e.clientY);
                      }}
                      onPointerCancel={() => {
                        origem.current = undefined;
                        setArrasto(undefined);
                      }}
                      onClick={() => {
                        if (arrastou.current) arrastou.current = false;
                        else if (pega === undefined) setPega(i);
                        else if (pega === i) setPega(undefined);
                        else mover(pega, [c, l]);
                      }}
                      style={
                        movendo
                          ? {
                              transform: `translate(${arrasto.x}px, ${arrasto.y}px)`,
                            }
                          : undefined
                      }
                      className={`flex size-full touch-none cursor-grab select-none flex-col items-center justify-center rounded-md border leading-tight active:cursor-grabbing ${pega === i || movendo ? "border-noite bg-noite text-porcelana" : "border-[#7d92a8] bg-porcelana hover:border-noite"}`}
                    >
                      <span className="font-semibold sm:text-lg">
                        {dois(mesa.numero)}
                      </span>
                      <span className="text-xs">{mesa.lugares} lug.</span>
                    </button>
                  ) : (
                    pega !== undefined && (
                      <button
                        type="button"
                        aria-label={`Colocar na linha ${l + 1}, coluna ${c + 1}`}
                        onClick={() => mover(pega, [c, l])}
                        className="size-full rounded-md bg-glacial/50 hover:bg-glacial"
                      />
                    )
                  )}
                </div>
              );
            }),
          )}
          {LADOS.flatMap(([lado, nome]) =>
            casas(
              (lado === "fundo" || lado === "frente"
                ? sala.colunas
                : sala.linhas) + 1,
            ).map((pos) => {
              const ativa = sala.portaLado === lado && sala.portaPos === pos;
              return (
                <button
                  key={`${lado}${pos}`}
                  type="button"
                  aria-pressed={ativa}
                  aria-label={`Entrada ${nome}, posição ${pos + 1}`}
                  onClick={() =>
                    setSala({ ...sala, portaLado: lado, portaPos: pos })
                  }
                  style={lugarDaPorta({
                    ...sala,
                    portaLado: lado,
                    portaPos: pos,
                  })}
                  className={`group absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center ${ativa ? "z-10" : "size-6"}`}
                >
                  {ativa ? (
                    <SeloEntrada
                      vertical={lado === "esquerda" || lado === "direita"}
                    />
                  ) : (
                    <span className="size-2.5 rounded-full border border-[#7d92a8] bg-porcelana group-hover:bg-oceano" />
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 border-t border-fio-claro bg-porcelana px-5 py-5">
        <button
          type="button"
          disabled={salvando}
          onClick={() =>
            salvar(async () => {
              setFalhou(false);
              try {
                await salvarPlanta({
                  ...sala,
                  setor,
                  parte,
                  mesas: mesas.map((m, i) => ({
                    numero: m.numero,
                    coluna: lugares[i][0],
                    linha: lugares[i][1],
                  })),
                });
                aoFechar();
              } catch {
                setFalhou(true);
              }
            })
          }
          className="rounded-md bg-noite px-6 py-3 font-medium text-porcelana transition-colors hover:bg-oceano disabled:opacity-70"
        >
          {salvando ? "Salvando…" : "Salvar planta"}
        </button>
        <button
          type="button"
          onClick={aoFechar}
          className="font-medium underline decoration-fio-claro decoration-2 underline-offset-[6px] hover:decoration-oceano"
        >
          Cancelar
        </button>
        {falhou && (
          <p role="alert" className="text-erro">
            A planta não foi salva. Tente de novo.
          </p>
        )}
      </div>
    </div>
  );
}

export function SeloEntrada({ vertical }: { vertical: boolean }) {
  return (
    <span
      className={`whitespace-nowrap rounded bg-oceano text-xs font-medium text-porcelana ${vertical ? "px-0.5 py-2 [writing-mode:vertical-rl]" : "px-2 py-0.5"}`}
    >
      Entrada
    </span>
  );
}
