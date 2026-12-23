"use client";

import { useId, useState } from "react";
import {
  type Celula,
  DIAS,
  type Dia,
  HORAS,
  METRICAS,
  type Metrica,
  media,
  NO_SETOR,
  piorCelula,
  plano,
  porNoite,
  SETORES,
  teto,
} from "@/salao/relatorio";
import { Segmentado } from "./segmentado";

const PICO = Math.max(...Object.values(DIAS).flatMap((d) => d.porHora));
const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const clientes = (dia: Dia) => media(DIAS[dia].noites.map((n) => n.clientes));

export function Relatorio() {
  const [dia, setDia] = useState<Dia>("sabado");
  const [metrica, setMetrica] = useState<Metrica>("espera");
  const [celula, setCelula] = useState<Celula>(piorCelula("espera", "sabado"));
  const grupo = useId();

  return (
    <section id="relatorio" className="respiro">
      <div className="margem">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <h2 className="text-titulo">
            Sexta, sábado e domingo pedem equipes diferentes
          </h2>
          <p className="max-w-[36rem] text-lg leading-relaxed text-texto-claro">
            Compare as três noites e escolha uma para ver onde os clientes mais
            esperam e o que preparar. São médias de quatro semanas, com números
            simulados.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-2xl border border-fio-claro lg:mt-16">
          <fieldset className="grid divide-fio-claro max-md:divide-y md:grid-cols-3 md:divide-x">
            <legend className="sr-only">Noite</legend>
            {(Object.keys(DIAS) as Dia[]).map((d) => (
              <label
                key={d}
                className="group grid cursor-pointer grid-cols-[1fr_9.5rem] items-end gap-x-5 p-5 transition-colors hover:bg-nevoa/60 has-checked:bg-nevoa has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-oceano md:block md:p-7"
              >
                <input
                  type="radio"
                  name={grupo}
                  className="sr-only"
                  aria-label={maiuscula(DIAS[d].nome)}
                  checked={d === dia}
                  onChange={() => {
                    setDia(d);
                    setCelula(piorCelula(metrica, d));
                  }}
                />
                <Noite dia={d} />
              </label>
            ))}
          </fieldset>

          <div className="grid grid-cols-[minmax(0,1fr)] border-t border-fio-claro lg:grid-cols-[1.6fr_1fr]">
            <Esperas
              dia={dia}
              metrica={metrica}
              celula={celula}
              aoEscolher={setCelula}
              aoMudar={(m) => {
                setMetrica(m);
                setCelula(piorCelula(m, dia));
              }}
            />
            <Plano dia={dia} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Noite({ dia }: { dia: Dia }) {
  const { nome, porHora } = DIAS[dia];
  const pior = piorCelula("espera", dia);
  const maior = Math.max(...porHora);
  return (
    <>
      <span className="block">
        <span className="flex items-center gap-2.5 text-xl font-medium tracking-tight">
          <span
            aria-hidden="true"
            className="grid size-[1.125rem] place-items-center rounded-full border-2 border-[#7d92a8] group-has-checked:border-oceano"
          >
            <span className="size-2 rounded-full group-has-checked:bg-oceano" />
          </span>
          {maiuscula(nome)}
        </span>
        <span className="mt-3 block text-[2.75rem] font-medium leading-none tracking-[-0.04em] tabular-nums md:text-6xl">
          {clientes(dia)}
        </span>
        <span className="mt-1.5 block text-[0.9375rem] text-texto-claro">
          clientes por noite
        </span>
      </span>
      <span className="block md:mt-7">
        <span className="mb-2 hidden text-[0.9375rem] text-texto-claro md:block">
          Chegadas por hora
        </span>
        <span className="flex h-24 items-end gap-1 md:h-28 md:gap-2">
          {porHora.map((n, i) => (
            <span
              key={HORAS[i]}
              className="flex h-full flex-1 flex-col justify-end text-center text-xs font-semibold tabular-nums md:text-sm"
            >
              {n}
              <span
                style={{ height: `${(n / PICO) * 76}%` }}
                className={`mt-1 rounded-t-[4px] ${n === maior ? "bg-oceano" : "bg-[#a9c4dd]"}`}
              />
            </span>
          ))}
        </span>
        <span className="flex gap-1 border-t border-noite pt-1.5 text-center text-xs text-texto-claro tabular-nums md:gap-2 md:text-sm">
          {HORAS.map((h) => (
            <span key={h} className="flex-1">
              {h}h
            </span>
          ))}
        </span>
      </span>
      <span className="col-span-2 mt-4 block text-[0.9375rem] md:mt-5">
        Maior espera:{" "}
        <b className="font-semibold">
          {METRICAS.espera.valores[dia][pior.setor][pior.hora]} min
        </b>{" "}
        {NO_SETOR[SETORES[pior.setor]]}, às {HORAS[pior.hora]}h
      </span>
    </>
  );
}

function Esperas(props: {
  dia: Dia;
  metrica: Metrica;
  celula: Celula;
  aoEscolher: (c: Celula) => void;
  aoMudar: (m: Metrica) => void;
}) {
  const { dia, metrica, celula } = props;
  const { em, noites } = DIAS[dia];
  const { valores, descricao, pior: frase } = METRICAS[metrica];
  const linhas = valores[dia];
  const pior = piorCelula(metrica, dia);
  const valor = linhas[celula.setor][celula.hora];
  const topo = teto(metrica);

  return (
    <div className="flex flex-col p-5 sm:p-8">
      <h3 className="max-w-[34rem] text-2xl font-medium leading-tight tracking-tight sm:text-[1.75rem]">
        {maiuscula(em)}, {frase} {linhas[pior.setor][pior.hora]} min{" "}
        {NO_SETOR[SETORES[pior.setor]]}
      </h3>
      <div className="mt-5 grid justify-items-start gap-3">
        <Segmentado
          legenda="Indicador"
          opcoes={(Object.keys(METRICAS) as Metrica[]).map(
            (m) => [m, METRICAS[m].nome] as const,
          )}
          valor={metrica}
          aoMudar={props.aoMudar}
        />
        <p className="text-[0.9375rem] text-texto-claro">{descricao}</p>
      </div>

      <div className="mt-8 grid gap-x-7 gap-y-7 sm:grid-cols-3">
        {linhas.map((linha, setor) => (
          <fieldset key={SETORES[setor]} className="min-w-0">
            <legend className="font-medium">{SETORES[setor]}</legend>
            <div className="mt-1 flex h-32 gap-1 border-b border-noite sm:h-48">
              {linha.map((v, hora) => {
                const ativa = celula.setor === setor && celula.hora === hora;
                return (
                  <button
                    key={HORAS[hora]}
                    type="button"
                    aria-pressed={ativa}
                    aria-label={`${SETORES[setor]}, ${HORAS[hora]}h: ${v} minutos`}
                    onClick={() => props.aoEscolher({ setor, hora })}
                    className="group flex h-full flex-1 flex-col justify-end text-center text-[0.9375rem] font-semibold tabular-nums"
                  >
                    {v}
                    <span
                      style={{ height: `${(v / topo) * 80}%` }}
                      className={`mt-1 block rounded-t-[4px] transition-[height,background-color] duration-300 ${ativa ? "bg-oceano" : "bg-[#a9c4dd] group-hover:bg-[#7fa6ca]"}`}
                    />
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="flex gap-1 pt-1.5 text-center text-sm text-texto-claro tabular-nums"
            >
              {HORAS.map((h) => (
                <span key={h} className="flex-1">
                  {h}h
                </span>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div
        aria-live="polite"
        className="mt-auto flex flex-wrap items-end justify-between gap-x-10 gap-y-4 pt-8"
      >
        <p>
          <span className="block font-medium">
            {SETORES[celula.setor]} às {HORAS[celula.hora]}h: {valor} min em
            média
          </span>
          <span className="block text-[0.9375rem] text-texto-claro">
            Toque em outra barra para ver as noites dela
          </span>
        </p>
        <dl className="flex gap-5 tabular-nums sm:gap-7">
          {porNoite(metrica, valor, celula).map((n, i) => (
            <div key={noites[i].data}>
              <dt className="text-sm text-texto-claro">{noites[i].data}</dt>
              <dd className="font-semibold">{n} min</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Plano({ dia }: { dia: Dia }) {
  const { proximo, proxima, noites } = DIAS[dia];
  return (
    <div className="bg-noite p-5 text-porcelana sm:p-8">
      <h3 className="text-2xl font-medium leading-tight tracking-tight sm:text-[1.75rem]">
        O que testar {proximo.startsWith("próxima") ? "na" : "no"} {proximo},{" "}
        {proxima}
      </h3>
      <ol className="mt-6">
        {plano(dia).map((p) => (
          <li key={p.acao} className="border-t border-fio-escuro py-4">
            <p className="text-lg font-medium leading-snug">{p.acao}</p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-texto-escuro">
              {p.motivo}
            </p>
          </li>
        ))}
      </ol>
      <div className="border-t border-fio-escuro pt-4">
        <p className="text-lg font-medium text-glacial">
          {clientes(dia)} clientes previstos
        </p>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-texto-escuro">
          Média das quatro últimas noites:{" "}
          {noites.map((n) => n.clientes).join(", ")}. Confira também reservas,
          feriados e eventos por perto.
        </p>
      </div>
    </div>
  );
}
