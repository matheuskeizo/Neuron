import Image from "next/image";
import Link from "next/link";
import salao from "@/imagens/salao.jpg";
import { LogoMaite, LogoNeuron } from "@/marca/logos";

const MESAS_NA_FOTO = [
  {
    nome: "Mesa 04",
    estado: "Livre há 3 min",
    pontos: "55,612 340,521 511,724 208,836",
    etiqueta: { x: 210, y: 850 },
  },
  {
    nome: "Mesa 12",
    estado: "Em atendimento há 12 min",
    pontos: "576,446 858,358 1053,546 735,640",
    etiqueta: { x: 470, y: 655 },
  },
];

const LINKS = [
  ["#teste", "Testar a IA"],
  ["#painel", "Painel"],
  ["#relatorio", "Relatório"],
  ["#funcionamento", "Como funciona"],
];

export function Abertura() {
  return (
    <header className="relative bg-noite text-porcelana lg:min-h-[min(100svh,50rem)]">
      <div className="margem relative z-10 flex items-center justify-between gap-6 py-6 lg:absolute lg:inset-x-0 lg:top-0">
        <LogoNeuron className="h-8 w-auto" />
        <nav
          aria-label="Principal"
          className="flex items-center gap-4 text-[0.9375rem] sm:gap-8 lg:rounded-md lg:bg-noite lg:py-1.5 lg:pl-6 lg:pr-1.5"
        >
          {LINKS.map(([href, nome]) => (
            <a
              key={href}
              href={href}
              className="hidden text-texto-escuro transition-colors hover:text-porcelana md:block"
            >
              {nome}
            </a>
          ))}
          <Link
            href="/restaurante"
            className="text-texto-escuro transition-colors hover:text-porcelana"
          >
            Entrar
          </Link>
          <Link
            href="/piloto"
            className="rounded-md bg-porcelana px-4 py-2 font-medium text-noite transition-colors hover:bg-glacial"
          >
            <span className="sm:hidden">Piloto</span>
            <span className="max-sm:hidden">Participar do piloto</span>
          </Link>
        </nav>
      </div>

      <div className="margem flex lg:min-h-[min(100svh,50rem)] lg:items-center">
        <div className="pb-14 pt-10 lg:w-[37%] lg:pb-12 lg:pt-28">
          <LogoMaite className="h-12 w-auto sm:h-14" />
          <h1 className="mt-9 text-[clamp(2.5rem,1.2rem+4vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.038em]">
            O ritmo do salão,{" "}
            <span className="block text-glacial">mesa a mesa.</span>
          </h1>
          <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-texto-escuro">
            A Maitê, a IA da Neuron para restaurantes, usa as câmeras do salão
            para mostrar quais mesas precisam de atenção e há quanto tempo os
            clientes esperam.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-5">
            <Link
              href="/piloto"
              className="rounded-md bg-glacial px-6 py-3.5 font-medium text-noite transition-colors hover:bg-porcelana"
            >
              Candidatar meu restaurante
            </Link>
            <a
              href="#teste"
              className="font-medium underline decoration-fio-escuro decoration-2 underline-offset-[6px] transition-colors hover:decoration-glacial"
            >
              Testar a IA agora
            </a>
          </div>
          <p className="mt-9 max-w-[30rem] text-[0.9375rem] text-texto-escuro">
            Produto em desenvolvimento. Estamos selecionando restaurantes para o
            primeiro piloto.
          </p>
        </div>
      </div>

      <figure className="relative aspect-[1180/1024] overflow-hidden lg:absolute lg:inset-y-0 lg:left-[max(40%,50%-8.5rem)] lg:right-0 lg:aspect-auto">
        <Image
          src={salao}
          alt="Salão de restaurante visto do alto, como por uma câmera. Uma mesa posta está vazia; na outra, um garçom anota o pedido de um casal."
          fill
          preload
          fetchPriority="high"
          placeholder="blur"
          sizes="(min-width: 64rem) 60vw, 100vw"
          className="object-cover"
        />
        <svg
          viewBox="0 0 1180 1024"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          {MESAS_NA_FOTO.map((m) => (
            <g key={m.nome}>
              <polygon
                points={m.pontos}
                pathLength={1}
                fill="none"
                strokeWidth={4}
                strokeLinejoin="round"
                className="contorno stroke-glacial"
              />
              <foreignObject
                {...m.etiqueta}
                width={700}
                height={140}
                className="etiqueta"
              >
                <span className="inline-block whitespace-nowrap rounded-[0.25em] bg-noite px-[0.7em] py-[0.4em] leading-snug">
                  <b className="mr-[0.6em] font-semibold">{m.nome}</b>
                  <span className="text-glacial">{m.estado}</span>
                </span>
              </foreignObject>
            </g>
          ))}
        </svg>
        <figcaption className="absolute bottom-0 right-0 bg-noite px-3 py-1.5 text-xs text-texto-escuro">
          Cena ilustrativa gerada por IA
        </figcaption>
      </figure>
    </header>
  );
}
