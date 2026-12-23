import Link from "next/link";
import { LogoNeuron, SimboloNeuron } from "@/marca/logos";

export function Neuron() {
  return (
    <footer className="overflow-hidden bg-noite text-porcelana">
      <div className="margem respiro relative">
        <SimboloNeuron className="mb-14 h-56 w-auto lg:absolute lg:right-14 lg:top-1/2 lg:mb-0 lg:h-[27rem] lg:-translate-y-1/2" />
        <div className="max-w-[36rem]">
          <h2 className="text-titulo">Ver a tempo de agir.</h2>
          <p className="mt-6 text-lg leading-relaxed text-texto-escuro">
            A Neuron usa visão computacional para ajudar empresas a entender a
            própria operação e decidir com base em dados. A Maitê é o nosso
            primeiro produto, e os restaurantes, o ponto de partida.
          </p>
          <p className="mt-8 text-lg">
            Fundada por Gabriel, Matheus Keizo e David Carvalho, que desenvolvem
            o software.
          </p>
        </div>
      </div>
      <div className="margem">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-fio-escuro py-8 text-[0.9375rem] text-texto-escuro">
          <LogoNeuron className="h-7 w-auto" />
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-7 gap-y-2">
            <Link href="/#painel" className="hover:text-porcelana">
              Painel
            </Link>
            <Link href="/#funcionamento" className="hover:text-porcelana">
              Como funciona
            </Link>
            <Link href="/piloto" className="hover:text-porcelana">
              Piloto
            </Link>
            <Link href="/restaurante" className="hover:text-porcelana">
              Área do restaurante
            </Link>
            <Link href="/privacidade" className="hover:text-porcelana">
              Privacidade
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
