"use client";

import { useState } from "react";
import { Andorinha } from "@/marca/logos";
import {
  type Celula,
  DIAS,
  type Dia,
  HORAS,
  METRICAS,
  type Metrica,
  media,
  piorCelula,
  porNoite,
  SETORES,
  sugestao,
  tom,
} from "@/salao/relatorio";
import { Segmentado } from "./segmentado";

const TONS = [
  "bg-nevoa",
  "bg-[#d3e9fd]",
  "bg-glacial",
  "bg-[#86bbe9]",
  "bg-[#3b73a9] text-porcelana",
  "bg-oceano text-porcelana",
  "bg-noite text-porcelana",
];
const COLUNAS =
  "grid grid-cols-[4rem_repeat(5,1fr)] gap-1 sm:grid-cols-[6rem_repeat(5,1fr)] sm:gap-1.5";

const numero = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export function Relatorio() {
  const [dia, setDia] = useState<Dia>("sabado");
  const [metrica, setMetrica] = useState<Metrica>("espera");
  const [celula, setCelula] = useState<Celula>(piorCelula("espera", "sabado"));

  const { porHora } = DIAS[dia];
  const linhas = METRICAS[metrica].valores[dia];
  const pico = Math.max(...Object.values(DIAS).flatMap((d) => d.porHora));

  return (
    <section id="relatorio" className="respiro">
      <div className="margem">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <h2 className="text-titulo">
            A escala do próximo sábado começa neste mês
          </h2>
          <p className="max-w-[36rem] text-lg leading-relaxed text-texto-claro">
            Troque o dia e o indicador, depois escolha um horário. O relatório
            mostra as noites por trás da média e o que vale testar.
          </p>
        </div>

        <div className="mt-12 flex flex-wrap gap-3 lg:mt-16">
          <Segmentado
            legenda="Dia da semana"
            opcoes={[
              ["sexta", "Sextas"],
              ["sabado", "Sábados"],
              ["domingo", "Domingos"],
            ]}
            valor={dia}
            aoMudar={(d) => {
              setDia(d);
              setCelula(piorCelula(metrica, d));
            }}
          />
          <Segmentado
            legenda="Indicador"
            opcoes={[
              ["espera", "Atendimento"],
              ["limpeza", "Limpeza"],
              ["permanencia", "Permanência"],
            ]}
            valor={metrica}
            aoMudar={(m) => {
              setMetrica(m);
              setCelula(piorCelula(m, dia));
            }}
          />
        </div>

        <div className="mt-6 grid overflow-hidden rounded-2xl border border-fio-claro lg:grid-cols-[1.55fr_1fr]">
          <div className="p-5 sm:p-8">
            <h3 className="text-xl font-medium tracking-tight">
              Clientes por hora de chegada
            </h3>
            <p className="text-[0.9375rem] text-texto-claro">
              Média das quatro noites, salão inteiro
            </p>
            <div className={`${COLUNAS} mt-5 h-32 items-end`}>
              <span />
              {porHora.map((c, i) => (
                <div
                  key={HORAS[i]}
                  className="flex h-full flex-col justify-end text-center"
                >
                  <span className="mb-1 text-sm font-semibold tabular-nums">
                    {c}
                  </span>
                  <span
                    className={`mx-auto w-full max-w-10 origin-bottom rounded-t-[4px] transition-colors ${i === celula.hora ? "bg-oceano" : "bg-[#b9cde0]"}`}
                    style={{ height: `${(c / pico) * 78}%` }}
                  />
                </div>
              ))}
            </div>
            <div
              className={`${COLUNAS} border-t border-noite pt-1.5 text-center text-sm text-texto-claro`}
            >
              <span />
              {HORAS.map((h, i) => (
                <span
                  key={h}
                  className={
                    i === celula.hora ? "font-semibold text-noite" : ""
                  }
                >
                  {h}h
                </span>
              ))}
            </div>

            <h3 className="mt-9 text-xl font-medium tracking-tight">
              {METRICAS[metrica].nome}
            </h3>
            <p className="text-[0.9375rem] text-texto-claro">
              {METRICAS[metrica].descricao}
            </p>
            <div className="mt-5 space-y-1 sm:space-y-1.5">
              {linhas.map((linha, setor) => (
                <fieldset
                  key={SETORES[setor]}
                  className={`${COLUNAS} items-center`}
                >
                  <legend className="sr-only">{SETORES[setor]}</legend>
                  <span
                    aria-hidden="true"
                    className="text-sm font-medium sm:text-base"
                  >
                    {SETORES[setor]}
                  </span>
                  {linha.map((v, hora) => {
                    const ativa =
                      celula.setor === setor && celula.hora === hora;
                    return (
                      <button
                        key={HORAS[hora]}
                        type="button"
                        aria-pressed={ativa}
                        aria-label={`${SETORES[setor]}, ${HORAS[hora]}h: ${v} minutos`}
                        onClick={() => setCelula({ setor, hora })}
                        className={`h-14 rounded-md text-lg font-semibold tabular-nums transition-colors duration-300 sm:h-[4.5rem] ${TONS[tom(metrica, v)]} ${
                          ativa
                            ? "outline-2 -outline-offset-[5px] outline-current"
                            : "hover:outline-1 hover:-outline-offset-[5px] hover:outline-current"
                        }`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </fieldset>
              ))}
            </div>
          </div>

          <Leitura dia={dia} metrica={metrica} celula={celula} />
        </div>

        <Previsao dia={dia} />
      </div>
    </section>
  );
}

function Leitura(props: { dia: Dia; metrica: Metrica; celula: Celula }) {
  const { dia, metrica, celula } = props;
  const linhas = METRICAS[metrica].valores[dia];
  const valor = linhas[celula.setor][celula.hora];
  const diferenca = valor - media(linhas.flat());
  const valores = porNoite(metrica, valor, celula);
  const teto = Math.max(...valores) * 1.15;
  const y = (n: number) => 120 - (n / teto) * 100;

  return (
    <div
      className="flex flex-col bg-noite p-5 text-porcelana sm:p-8"
      aria-live="polite"
    >
      <p className="text-texto-escuro">
        {SETORES[celula.setor]}, {DIAS[dia].plural} às {HORAS[celula.hora]}h
      </p>
      <p className="mt-2 text-6xl font-medium tracking-[-0.04em]">
        {valor}
        <span className="ml-2 text-2xl tracking-tight text-texto-escuro">
          min
        </span>
      </p>
      <p className="mt-2 text-[0.9375rem] text-texto-escuro">
        {Math.abs(diferenca) < 0.05
          ? "Igual à média do salão no mês"
          : `${numero(Math.abs(diferenca))} min ${diferenca > 0 ? "acima" : "abaixo"} da média do salão no mês`}
      </p>

      <figure className="mt-7">
        <figcaption className="text-[0.9375rem]">As quatro noites</figcaption>
        <svg viewBox="0 0 320 150" className="mt-2 w-full">
          <title>
            {DIAS[dia].noites
              .map((n, i) => `${n.data}: ${valores[i]} min`)
              .join("; ")}
          </title>
          <line
            x1={0}
            x2={320}
            y1={120}
            y2={120}
            className="stroke-fio-escuro"
          />
          <line
            x1={0}
            x2={320}
            y1={y(valor)}
            y2={y(valor)}
            strokeDasharray="3 5"
            className="stroke-texto-escuro"
          />
          {DIAS[dia].noites.map((n, i) => {
            const x = 40 + i * 80;
            return (
              <g key={n.data} className="tabular-nums">
                <line
                  x1={x}
                  x2={x}
                  y1={120}
                  y2={y(valores[i])}
                  strokeWidth={2}
                  className="stroke-glacial"
                />
                <circle
                  cx={x}
                  cy={y(valores[i])}
                  r={6}
                  className="fill-glacial"
                />
                <text
                  x={x}
                  y={y(valores[i]) - 13}
                  textAnchor="middle"
                  paintOrder="stroke"
                  strokeWidth={5}
                  className="stroke-noite fill-porcelana text-[13px] font-semibold"
                >
                  {valores[i]}
                </text>
                <text
                  x={x}
                  y={140}
                  textAnchor="middle"
                  className="fill-texto-escuro text-[12px]"
                >
                  {n.data}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>

      <div className="mt-auto flex gap-4 border-t border-fio-escuro pt-6">
        <Andorinha className="mt-1 h-6 w-auto shrink-0 text-glacial" />
        <p className="min-h-[6.5rem] leading-relaxed">
          {sugestao(metrica, dia, celula)}
        </p>
      </div>
    </div>
  );
}

function Previsao({ dia }: { dia: Dia }) {
  const { noites, plural, proxima } = DIAS[dia];
  const previsto = media(noites.map((n) => n.clientes));
  const pontos = [...noites, { data: proxima, clientes: previsto }];
  const y = (n: number) => 130 - ((n - 60) / 100) * 110;
  const x = (i: number) => 50 + i * 175;
  return (
    <div className="mt-14 grid items-center gap-x-16 gap-y-8 lg:mt-20 lg:grid-cols-[1fr_1.7fr]">
      <div>
        <h3 className="text-2xl font-medium tracking-tight">
          {previsto} clientes previstos para {proxima}
        </h3>
        <p className="mt-3 max-w-[30rem] leading-relaxed text-texto-claro">
          É a média das quatro últimas noites de {DIAS[dia].nome}. Antes de
          fechar a escala, o gestor confere reservas, feriados e eventos por
          perto. Todos os números desta seção são simulados.
        </p>
      </div>
      <figure>
        <figcaption className="sr-only">
          Clientes nos quatro últimos {plural} e previsão
        </figcaption>
        <svg viewBox="0 0 800 175" className="hidden w-full sm:block">
          <title>
            {pontos.map((p) => `${p.data}: ${p.clientes} clientes`).join("; ")}
          </title>
          <polyline
            points={noites.map((n, i) => `${x(i)},${y(n.clientes)}`).join(" ")}
            fill="none"
            strokeWidth={2.5}
            strokeLinejoin="round"
            className="stroke-oceano"
          />
          <line
            x1={x(3)}
            y1={y(noites[3].clientes)}
            x2={x(4)}
            y2={y(previsto)}
            strokeWidth={2.5}
            strokeDasharray="2 7"
            strokeLinecap="round"
            className="stroke-oceano"
          />
          {pontos.map((p, i) => (
            <g key={p.data} className="tabular-nums">
              <circle
                cx={x(i)}
                cy={y(p.clientes)}
                r={7}
                strokeWidth={2.5}
                className={
                  i === 4
                    ? "fill-porcelana stroke-oceano"
                    : "fill-oceano stroke-porcelana"
                }
              />
              <text
                x={x(i)}
                y={y(p.clientes) - 16}
                textAnchor="middle"
                className="fill-noite text-[17px] font-semibold"
              >
                {p.clientes}
              </text>
              <text
                x={x(i)}
                y={168}
                textAnchor="middle"
                className="fill-texto-claro text-[14px]"
              >
                {p.data}
                {i === 4 && ", previsão"}
              </text>
            </g>
          ))}
        </svg>
        <ul className="divide-y divide-fio-claro sm:hidden">
          {pontos.map((p, i) => (
            <li key={p.data} className="flex justify-between py-2 tabular-nums">
              <span className="text-texto-claro">
                {p.data}
                {i === 4 && ", previsão"}
              </span>
              <span className="font-semibold">{p.clientes}</span>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  );
}
