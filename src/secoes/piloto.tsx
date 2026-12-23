import Link from "next/link";

export function Piloto() {
  return (
    <section className="bg-glacial">
      <div className="margem respiro grid items-end gap-x-20 gap-y-10 lg:grid-cols-[1.4fr_1fr]">
        <h2 className="text-[clamp(2.5rem,1.2rem+5vw,5.75rem)] font-medium leading-[1] tracking-[-0.042em]">
          O primeiro teste pode ser no seu salão
        </h2>
        <div>
          <p className="max-w-[30rem] text-lg leading-relaxed">
            A Maitê ainda precisa provar em campo o que promete no papel.
            Procuramos restaurantes dispostos a testar, medir e opinar com a
            gente.
          </p>
          <Link
            href="/piloto"
            className="mt-7 inline-block rounded-lg bg-noite px-6 py-3.5 font-medium text-porcelana transition-colors hover:bg-oceano"
          >
            Candidatar meu restaurante
          </Link>
        </div>
      </div>
    </section>
  );
}
