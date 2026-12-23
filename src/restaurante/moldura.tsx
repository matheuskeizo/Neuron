import Image from "next/image";
import Link from "next/link";
import salao from "@/imagens/salao.jpg";
import { LogoNeuron } from "@/marca/logos";

/** Página dividida de login e cadastro. */
export function Moldura({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-svh bg-noite lg:grid lg:grid-cols-[1fr_minmax(32rem,42%)]">
      <div className="relative overflow-hidden px-[clamp(1.25rem,4vw,3.5rem)] py-6 text-porcelana">
        <Image
          src={salao}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="(min-width: 64rem) 58vw, 100vw"
          className="object-cover opacity-60"
        />
        <Link href="/" className="relative inline-block rounded-sm">
          <LogoNeuron className="h-8 w-auto" />
        </Link>
        <p className="absolute bottom-0 right-0 hidden bg-noite px-3 py-1.5 text-xs text-texto-escuro lg:block">
          Cena ilustrativa gerada por IA
        </p>
      </div>
      <div className="flex min-h-[calc(100svh-5rem)] bg-porcelana lg:min-h-svh lg:items-center">
        <div className="mx-auto w-full max-w-[34rem] px-[clamp(1.25rem,4vw,3.5rem)] py-12">
          <h1 className="mb-8 text-3xl font-medium tracking-tight">{titulo}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
