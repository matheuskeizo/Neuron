"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useRef, useState } from "react";

const EVENTOS = [
  { min: 0, texto: "Clientes se sentam", fonte: "Estimativa da câmera" },
  { min: 10, texto: "Primeiro atendimento", fonte: "Equipe" },
  { min: 13, texto: "Garçom sai da mesa", fonte: "Estimativa da câmera" },
  { min: 14, texto: "Pedido registrado", fonte: "Sistema de vendas" },
  { min: 32, texto: "Pedido entregue", fonte: "Equipe" },
  { min: 63, texto: "Clientes saem", fonte: "Estimativa da câmera" },
  { min: 67, texto: "Limpeza começa", fonte: "Equipe" },
  { min: 70, texto: "Mesa limpa e liberada", fonte: "Equipe" },
];

const TRECHOS = [
  { ate: 10, nome: "Espera pelo primeiro atendimento", cor: "bg-glacial" },
  { ate: 32, nome: "Do pedido à entrega", cor: "bg-[#5f9bd0]" },
  { ate: 63, nome: "Refeição", cor: "bg-oceano" },
  { ate: 67, nome: "Espera pela limpeza", cor: "bg-glacial" },
  { ate: 70, nome: "Limpeza", cor: "bg-porcelana" },
];

const TOTAL = 70;
const hora = (min: number) =>
  `${19 + Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

export function Noite() {
  const trilho = useRef<HTMLDivElement>(null);
  const [minuto, setMinuto] = useState(0);
  const { scrollYProgress } = useScroll({
    target: trilho,
    offset: ["start start", "end end"],
  });
  // Termina um pouco antes do fim da rolagem, para dar tempo de ler.
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setMinuto(Math.min(TOTAL, Math.round(v * 1.08 * TOTAL))),
  );

  const trecho = TRECHOS.find((t) => minuto < t.ate) ?? TRECHOS[4];
  const atual = EVENTOS.findLastIndex((e) => e.min <= minuto);

  return (
    <section className="bg-noite text-porcelana">
      <div ref={trilho} className="h-[300vh]">
        <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden py-6">
          <div className="margem">
            <div className="grid items-center gap-x-16 gap-y-5 lg:grid-cols-[1.15fr_1fr]">
              <div>
                <h2 className="text-[clamp(1.5rem,1.1rem+1.6vw,2.5rem)] font-medium leading-tight tracking-[-0.03em]">
                  Uma noite na mesa 12
                </h2>
                <div className="mt-3 flex items-center gap-6 lg:mt-10 lg:block">
                  <p
                    aria-hidden="true"
                    className="text-[clamp(4rem,1rem+13vw,13rem)] font-medium leading-[0.9] tracking-[-0.055em] tabular-nums"
                  >
                    {hora(minuto)}
                  </p>
                  <MesaDeCima minuto={minuto} />
                </div>
              </div>

              <ol>
                {EVENTOS.map((e, i) => (
                  <li
                    key={e.min}
                    aria-current={i === atual ? "step" : undefined}
                    className={`grid grid-cols-[3.5rem_1fr] items-baseline gap-x-4 border-t border-fio-escuro py-1.5 transition-opacity duration-300 sm:grid-cols-[4rem_1fr_auto] lg:py-[clamp(0.4rem,1.5svh,0.9rem)] ${i <= atual ? "" : "opacity-75"}`}
                  >
                    <span
                      className={`font-semibold tabular-nums ${i <= atual ? "text-glacial" : ""}`}
                    >
                      {hora(e.min)}
                    </span>
                    <span className={i === atual ? "font-medium" : undefined}>
                      {e.texto}
                    </span>
                    <span className="hidden text-sm text-texto-escuro sm:block">
                      {e.fonte}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div aria-hidden="true" className="mt-6 lg:mt-12">
              <p className="mb-2.5 text-[0.9375rem] text-texto-escuro">
                {minuto >= TOTAL ? "Pronta para o próximo grupo" : trecho.nome}
              </p>
              <div className="flex h-9 gap-[3px] lg:h-11">
                {TRECHOS.map((t, i) => {
                  const de = TRECHOS[i - 1]?.ate ?? 0;
                  const dura = t.ate - de;
                  const cheio = Math.min(1, Math.max(0, (minuto - de) / dura));
                  return (
                    <div
                      key={t.nome}
                      style={{ flexGrow: dura, flexBasis: 0 }}
                      className="relative overflow-hidden rounded-[3px] bg-[#13233a]"
                    >
                      <div
                        style={{ transform: `scaleX(${cheio})` }}
                        className={`absolute inset-0 origin-left ${t.cor}`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-[3px] text-sm tabular-nums text-texto-escuro">
                {TRECHOS.map((t, i) => {
                  const dura = t.ate - (TRECHOS[i - 1]?.ate ?? 0);
                  return (
                    <span
                      key={t.nome}
                      style={{ flexGrow: dura, flexBasis: 0 }}
                      className="min-w-0"
                    >
                      {dura}
                      <span className="hidden lg:inline"> min</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="margem grid gap-x-16 gap-y-6 pb-[clamp(5rem,10vw,9.5rem)] lg:grid-cols-[1.15fr_1fr] lg:items-end">
        <p className="text-titulo">
          Dos 7 minutos até liberar a mesa, 4 foram de espera.
        </p>
        <p className="max-w-[34rem] text-lg leading-relaxed text-texto-escuro">
          A limpeza levou só 3. Com os dois tempos separados, o gestor sabe o
          que testar: um aviso mais cedo, não uma limpeza mais corrida. Este
          atendimento é uma simulação.
        </p>
      </div>
    </section>
  );
}

/** A mesa vista de cima acompanha o relógio: gente, pratos, louça, limpeza. */
function MesaDeCima({ minuto }: { minuto: number }) {
  const comGente = minuto < 63;
  const comPratos = minuto >= 32 && minuto < 70;
  const suja = minuto >= 63 && minuto < 70;
  const some = "transition-opacity duration-500";
  return (
    <svg
      viewBox="38 0 224 150"
      className="w-24 shrink-0 sm:w-36 lg:mt-10 lg:w-56"
      aria-hidden="true"
    >
      {[95, 205].map((x) => (
        <g key={x}>
          <rect
            x={x - 26}
            y={2}
            width={52}
            height={9}
            rx={4.5}
            className="fill-fio-escuro"
          />
          <rect
            x={x - 26}
            y={139}
            width={52}
            height={9}
            rx={4.5}
            className="fill-fio-escuro"
          />
        </g>
      ))}
      <rect
        x={40}
        y={30}
        width={220}
        height={90}
        rx={8}
        strokeWidth={2}
        className={`stroke-glacial transition-colors duration-500 ${comGente ? (minuto < 10 ? "fill-glacial" : "fill-oceano") : "fill-noite"}`}
      />
      {[
        [95, 14, 52],
        [205, 136, 98],
      ].map(([x, pessoa, prato]) => (
        <g key={x}>
          <circle
            cx={x}
            cy={pessoa}
            r={13}
            className={`fill-porcelana ${some} ${comGente ? "" : "opacity-0"}`}
          />
          <g className={`${some} ${comPratos ? "" : "opacity-0"}`}>
            <circle cx={x} cy={prato} r={14} className="fill-porcelana" />
            <circle
              cx={x}
              cy={prato}
              r={9}
              fill="none"
              className="stroke-fio-claro"
            />
            {suja && (
              <path
                d={`M${x - 5} ${prato + 2}q4-6 9-2M${x - 1} ${prato + 5}l6-2`}
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                className="stroke-oceano"
              />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}
