import Link from "next/link";
import { LogoNeuron } from "@/marca/logos";

const link =
  "text-texto-escuro transition-colors hover:text-porcelana whitespace-nowrap";

export default function LayoutRestaurante({
  children,
}: LayoutProps<"/restaurante">) {
  return (
    <>
      <header className="bg-noite text-porcelana">
        <div className="margem flex flex-wrap items-center justify-between gap-x-5 gap-y-4 py-6">
          <Link href="/restaurante" className="rounded-sm">
            <LogoNeuron className="h-8 w-auto" />
          </Link>
          <nav
            aria-label="Área do restaurante"
            className="flex items-center gap-5 text-[0.9375rem] sm:gap-8"
          >
            <Link href="/restaurante" className={link}>
              Salão
            </Link>
            <Link href="/restaurante/camera" className={link}>
              Câmera
            </Link>
            <Link href="/restaurante/cadastro" className={link}>
              Cadastro
            </Link>
            <form action="/restaurante/sair" method="post">
              <button type="submit" className={link}>
                Sair
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="min-h-[85svh] bg-porcelana">
        <div className="margem py-[clamp(2rem,4vw,3.5rem)]">{children}</div>
      </main>
    </>
  );
}
