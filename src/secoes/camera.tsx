"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import Image from "next/image";
import { useRef, useState } from "react";
import salao from "@/imagens/salao-inteiro.jpg";

type P = [number, number];

// Cantos na foto e na planta, na mesma ordem: o contorno se endireita sem torcer.
const MESAS: { nome: string; foto: P[]; planta: P[] }[] = [
  {
    nome: "Mesa 04",
    foto: [
      [115, 612],
      [400, 521],
      [571, 724],
      [268, 836],
    ],
    planta: [
      [120, 395],
      [520, 395],
      [520, 670],
      [120, 670],
    ],
  },
  {
    nome: "Mesa 12",
    foto: [
      [636, 446],
      [918, 358],
      [1113, 546],
      [795, 640],
    ],
    planta: [
      [870, 395],
      [1270, 395],
      [1270, 670],
      [870, 670],
    ],
  },
];

// Caixa na foto (x, y, largura, altura) e posição na planta, para quem fica na cena.
const PESSOAS: {
  id: string;
  caixa: [number, number, number, number];
  planta?: P;
}[] = [
  { id: "cliente-1", caixa: [690, 188, 212, 238], planta: [1170, 318] },
  { id: "cliente-2", caixa: [790, 398, 318, 520], planta: [970, 750] },
  { id: "garcom", caixa: [1050, 98, 242, 722], planta: [1410, 560] },
  { id: "outro-1", caixa: [1238, 4, 224, 250] },
  { id: "outro-2", caixa: [1318, 130, 214, 275] },
  { id: "outro-3", caixa: [1105, 858, 232, 162] },
  { id: "outro-4", caixa: [1255, 698, 250, 292] },
  { id: "outro-5", caixa: [725, 880, 172, 140] },
  { id: "outro-6", caixa: [38, 4, 175, 405] },
];

const ETAPAS = [
  {
    titulo: "Cada mesa ganha um contorno",
    texto:
      "Na instalação, a área das mesas é marcada na imagem das câmeras. Se uma câmera mudar de posição, o mapa é revisto.",
  },
  {
    titulo: "A visão computacional localiza pessoas",
    texto:
      "Ela detecta que há alguém ali e acompanha o movimento ao longo do vídeo. Não precisa saber quem é.",
  },
  {
    titulo: "A imagem sai de cena",
    texto:
      "O painel trabalha com posições e horários. Nomes e rostos não aparecem para a equipe.",
  },
  {
    titulo: "O salão vira um mapa",
    texto:
      "Presença, duração e posição ajudam a estimar se o grupo chegou, foi atendido ou saiu.",
  },
  {
    titulo: "Na dúvida, ela pergunta",
    texto:
      "Um garçom perto da mesa pode só estar de passagem. Em vez de adivinhar, a Maitê pede confirmação. Responda você.",
  },
];
// A última etapa entra perto do fim: rolar sem nada mudar parece página travada.
const INICIOS = [0, 0.2, 0.4, 0.6, 0.88];

const rampa = (v: number, de: number, ate: number) => {
  const t = Math.min(1, Math.max(0, (v - de) / (ate - de)));
  return t * t * (3 - 2 * t);
};
const entre = (a: number, b: number, t: number) => a + (b - a) * t;

export function Camera() {
  const trilho = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(0);
  const [resposta, setResposta] = useState<"atendeu" | "passou">();
  const { scrollYProgress } = useScroll({
    target: trilho,
    offset: ["start start", "end end"],
  });
  useMotionValueEvent(scrollYProgress, "change", setV);

  const etapa = INICIOS.findLastIndex((i) => v >= i);
  const contorno = rampa(v, 0.02, 0.17);
  const deteccao = rampa(v, 0.2, 0.36);
  const some = rampa(v, 0.4, 0.57);
  const planta = rampa(v, 0.6, 0.86);
  const pergunta = etapa === 4;

  return (
    <section id="funcionamento" className="bg-noite text-porcelana">
      <div ref={trilho} className="h-[380vh]">
        <div className="sticky top-0 flex h-svh flex-col justify-center gap-6 overflow-hidden lg:block">
          <div className="relative aspect-[3/2] w-full shrink-0 overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:my-auto lg:w-[min(68vw,150svh)]">
            <Image
              src={salao}
              alt="Salão visto do alto por uma câmera, com duas mesas em primeiro plano"
              fill
              sizes="(min-width: 64rem) 68vw, 100vw"
              className="object-cover"
              style={{ opacity: (1 - some) * (1 - deteccao * 0.35) }}
            />
            <svg
              viewBox="0 0 1536 1024"
              className="absolute inset-0 size-full"
              aria-hidden="true"
            >
              {/* Sofá e piso surgem com a planta */}
              <g opacity={planta}>
                <rect
                  x={40}
                  y={210}
                  width={1456}
                  height={76}
                  rx={14}
                  className="fill-[#12294a]"
                />
                <path
                  d="M1510 1010C1500 900 1470 820 1435 740S1410 640 1410 604"
                  fill="none"
                  strokeWidth={4}
                  strokeDasharray="4 16"
                  strokeLinecap="round"
                  className="stroke-porcelana"
                />
                {[220, 420, 1170].map((x) => (
                  <rect
                    key={x}
                    x={x - 46}
                    y={722}
                    width={92}
                    height={44}
                    rx={10}
                    className="fill-fio-escuro"
                  />
                ))}
              </g>

              {MESAS.map((m, i) => {
                const pontos = m.foto.map(
                  ([x, y], k): P => [
                    entre(x, m.planta[k][0], planta),
                    entre(y, m.planta[k][1], planta),
                  ],
                );
                const meio = [0, 1].map(
                  (eixo) => pontos.reduce((a, p) => a + p[eixo], 0) / 4,
                );
                const cor =
                  i === 0
                    ? "fill-porcelana"
                    : resposta === "atendeu" && pergunta
                      ? "fill-oceano"
                      : "fill-glacial";
                return (
                  <g key={m.nome}>
                    <polygon
                      points={pontos.join(" ")}
                      fillOpacity={planta}
                      strokeWidth={5}
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - contorno}
                      className={`stroke-glacial transition-[fill] duration-500 ${cor}`}
                    />
                    {pontos.map(([x, y], k) => (
                      <circle
                        key={m.planta[k].join()}
                        cx={x}
                        cy={y}
                        r={10}
                        opacity={contorno * (1 - planta)}
                        strokeWidth={5}
                        className="fill-noite stroke-glacial"
                      />
                    ))}
                    <text
                      x={meio[0]}
                      y={meio[1]}
                      opacity={planta}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`text-[64px] font-semibold tabular-nums transition-[fill] duration-500 lg:text-[60px] ${
                        cor === "fill-oceano" ? "fill-porcelana" : "fill-noite"
                      }`}
                    >
                      {m.nome.slice(-2)}
                    </text>
                  </g>
                );
              })}

              {PESSOAS.map(({ id, caixa: [x, y, w, h], planta: destino }) => {
                // A caixa encolhe até virar ponto; quem não é das duas mesas some.
                const raio = 36;
                const cx = entre(x + w / 2, destino?.[0] ?? x + w / 2, planta);
                const cy = entre(y + h / 2, destino?.[1] ?? y + h / 2, planta);
                const lw = entre(w, raio * 2, some);
                const lh = entre(h, raio * 2, some);
                const garcom = id === "garcom";
                return (
                  <g key={id} opacity={deteccao * (destino ? 1 : 1 - planta)}>
                    <rect
                      x={cx - lw / 2}
                      y={cy - lh / 2}
                      width={lw}
                      height={lh}
                      rx={entre(8, raio, some)}
                      strokeWidth={4}
                      fillOpacity={some}
                      className={
                        garcom
                          ? "fill-noite stroke-porcelana"
                          : "fill-porcelana stroke-porcelana"
                      }
                    />
                    {garcom && (
                      <text
                        x={cx}
                        y={cy}
                        opacity={planta}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="fill-porcelana text-[40px] font-semibold"
                      >
                        {resposta && pergunta ? "" : "?"}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="margem lg:flex lg:h-full lg:items-center">
            <div className="relative z-10 lg:w-[27%]">
              <h2 className="font-medium text-glacial">Da câmera ao aviso</h2>
              <div
                aria-hidden="true"
                className="mt-3 h-1 overflow-hidden rounded-full bg-[#13233a]"
              >
                <div
                  className="h-full origin-left bg-glacial"
                  style={{ transform: `scaleX(${v})` }}
                />
              </div>
              <div className="mt-3 grid lg:mt-5">
                {ETAPAS.map((e, i) => (
                  <div
                    key={e.titulo}
                    className={`[grid-area:1/1] transition-[opacity,transform] duration-300 ${
                      i === etapa
                        ? "opacity-100"
                        : `opacity-0 ${i < etapa ? "-translate-y-3" : "translate-y-3"}`
                    }`}
                  >
                    <h3 className="text-[clamp(1.75rem,1.1rem+1.9vw,2.875rem)] font-medium leading-[1.08] tracking-[-0.03em]">
                      {e.titulo}
                    </h3>
                    <p className="mt-4 text-[1.0625rem] leading-relaxed text-texto-escuro">
                      {e.texto}
                    </p>
                  </div>
                ))}
              </div>
              <div
                inert={!pergunta}
                className={`mt-5 min-h-36 transition-opacity duration-300 ${pergunta ? "" : "opacity-0"}`}
              >
                <div
                  className="rounded-xl bg-porcelana p-4 text-noite"
                  aria-live="polite"
                >
                  {resposta ? (
                    <>
                      <p className="font-medium">
                        {resposta === "atendeu"
                          ? "Mesa 12 em atendimento desde 19:10"
                          : "Mesa 12 aguarda há 09:47"}
                      </p>
                      <p className="mt-1 text-[0.9375rem] text-texto-claro">
                        {resposta === "atendeu"
                          ? "Horário registrado com a equipe como fonte"
                          : "Faltam 13 s para o limite de 10 min. A equipe recebe o aviso."}
                      </p>
                      <button
                        type="button"
                        onClick={() => setResposta(undefined)}
                        className="mt-2 text-[0.9375rem] font-medium text-oceano underline underline-offset-4"
                      >
                        Responder de novo
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="font-medium">O garçom atendeu a mesa 12?</p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setResposta("atendeu")}
                          className="rounded-lg bg-noite py-2.5 font-medium text-porcelana transition-colors hover:bg-oceano"
                        >
                          Atendeu
                        </button>
                        <button
                          type="button"
                          onClick={() => setResposta("passou")}
                          className="rounded-lg border border-[#8ba3bb] py-2.5 font-medium transition-colors hover:border-noite"
                        >
                          Só passou
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
