import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Formulario } from "@/candidatura/formulario";
import salao from "@/imagens/salao.jpg";
import { LogoMaite, LogoNeuron } from "@/marca/logos";

export const metadata: Metadata = {
  title: "Participe do piloto da Maitê",
  description:
    "Candidate seu restaurante ao primeiro teste da Maitê, a IA da Neuron que acompanha o estado e o tempo de espera de cada mesa.",
};

const PERGUNTAS = [
  {
    pergunta: "A mesa está ocupada?",
    como: "Comparamos a leitura da câmera com a situação que alguém da equipe vê no salão.",
    medida: "Erros por estado e tempo sem leitura confiável",
  },
  {
    pergunta: "Houve atendimento?",
    como: "Separamos a passagem de um garçom de uma conversa com o grupo.",
    medida: "Atendimentos não detectados e avisos indevidos",
  },
  {
    pergunta: "A mesa ficou pronta?",
    como: "Anotamos a saída, o início da limpeza e a liberação em cada troca.",
    medida: "Diferença entre os tempos observados e os estimados",
  },
  {
    pergunta: "O aviso foi útil?",
    como: "Revisamos os avisos com a equipe ao fim do turno.",
    medida: "Avisos úteis, tardios ou repetidos",
  },
];

export default function PaginaPiloto() {
  return (
    <>
      <main>
        <div className="bg-noite text-porcelana lg:grid lg:min-h-svh lg:grid-cols-[1fr_minmax(34rem,46%)]">
          <div className="relative flex flex-col overflow-hidden px-[clamp(1.25rem,4vw,3.5rem)] py-6">
            <Image
              src={salao}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(min-width: 64rem) 54vw, 100vw"
              className="object-cover object-[30%_50%] opacity-35"
            />
            <div className="relative flex items-center justify-between">
              <Link href="/" className="rounded-sm">
                <LogoNeuron className="h-8 w-auto" />
              </Link>
              <Link
                href="/"
                className="text-[0.9375rem] underline decoration-texto-escuro underline-offset-[5px] hover:decoration-porcelana"
              >
                Conhecer a Maitê
              </Link>
            </div>
            <div className="relative my-auto max-w-[38rem] py-14">
              <LogoMaite className="h-12 w-auto" />
              <h1 className="mt-8 text-[clamp(2.5rem,1.4rem+3.6vw,4.75rem)] font-medium leading-[1.02] tracking-[-0.038em]">
                Teste a Maitê em um setor do seu salão
              </h1>
              <p className="mt-6 text-lg leading-relaxed">
                Ela usa as câmeras para mostrar o estado de cada mesa e há
                quanto tempo os clientes esperam. No piloto, medimos juntos onde
                ela acerta e onde erra, em turnos calmos e cheios.
              </p>
            </div>
            <p className="relative text-xs text-texto-escuro">
              Produto em desenvolvimento. Imagem ilustrativa gerada por IA.
            </p>
          </div>
          <div className="flex bg-porcelana text-noite lg:items-center">
            <Formulario />
          </div>
        </div>

        <section className="margem respiro">
          <h2 className="max-w-[46rem] text-titulo">
            Quatro perguntas que o piloto precisa responder
          </h2>
          <table className="mt-12 block w-full text-left md:table">
            <thead className="sr-only text-texto-claro md:not-sr-only md:table-header-group">
              <tr>
                <th scope="col" className="pb-4 font-normal">
                  Pergunta
                </th>
                <th scope="col" className="pb-4 font-normal">
                  Como verificamos
                </th>
                <th scope="col" className="pb-4 font-normal">
                  O que medimos
                </th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group">
              {PERGUNTAS.map((p) => (
                <tr
                  key={p.pergunta}
                  className="block border-t border-fio-claro py-6 align-top md:table-row [&>*]:block md:[&>*]:table-cell md:[&>*]:py-6 md:[&>*]:pr-10"
                >
                  <th
                    scope="row"
                    className="text-xl font-medium tracking-tight md:w-[30%]"
                  >
                    {p.pergunta}
                  </th>
                  <td className="mt-2 leading-relaxed text-texto-claro">
                    {p.como}
                  </td>
                  <td className="mt-2 leading-relaxed md:w-[28%]">
                    {p.medida}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
      <footer className="border-t border-fio-claro">
        <div className="margem flex flex-wrap items-center justify-between gap-4 py-7 text-[0.9375rem] text-texto-claro">
          <LogoNeuron claro className="h-7 w-auto" />
          <Link href="/privacidade" className="hover:text-noite">
            Política de privacidade
          </Link>
        </div>
      </footer>
    </>
  );
}
