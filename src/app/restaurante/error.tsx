"use client";

export default function ErroRestaurante() {
  return (
    <main className="margem py-24">
      <h1 className="text-titulo">Não foi possível abrir seus dados</h1>
      <p className="mt-5 text-lg text-texto-claro">
        Nosso servidor não respondeu. O que você já salvou continua guardado.
      </p>
      <a
        href="/restaurante"
        className="mt-8 inline-block rounded-md bg-noite px-6 py-3.5 font-medium text-porcelana hover:bg-oceano"
      >
        Tentar de novo
      </a>
    </main>
  );
}
