"use client";

import { useId } from "react";

/** Escolha única em linha, com teclado e leitor de tela nativos do rádio. */
export function Segmentado<T extends string | number>(props: {
  legenda: string;
  opcoes: readonly (readonly [valor: T, nome: string])[];
  valor: T;
  aoMudar: (valor: T) => void;
}) {
  const nome = useId();
  return (
    <fieldset className="flex rounded-lg bg-noite/[0.06] p-1 text-sm font-medium">
      <legend className="sr-only">{props.legenda}</legend>
      {props.opcoes.map(([valor, rotulo]) => (
        <label
          key={valor}
          className="flex-1 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 sm:px-3 text-center text-texto-claro transition-colors hover:text-noite has-checked:bg-porcelana has-checked:text-noite has-focus-visible:outline-2 has-focus-visible:outline-oceano"
        >
          <input
            type="radio"
            name={nome}
            className="sr-only"
            checked={valor === props.valor}
            onChange={() => props.aoMudar(valor)}
          />
          {rotulo}
        </label>
      ))}
    </fieldset>
  );
}
