import { maite, neuron } from "./curvas";

type Props = { className?: string; claro?: boolean };

/** `claro`: versão oficial para fundo claro. */
export function LogoNeuron({ className, claro }: Props) {
  return (
    <svg
      viewBox={neuron.viewBox}
      className={className}
      role="img"
      aria-label="Neuron"
    >
      <path
        d={neuron.simbolo}
        fill="none"
        strokeWidth={neuron.larguraFilete}
        className={claro ? "stroke-oceano" : "stroke-glacial"}
      />
      <path
        d={neuron.nome}
        fillRule="evenodd"
        className={claro ? "fill-noite" : "fill-porcelana"}
      />
    </svg>
  );
}

export function SimboloNeuron({ className }: Props) {
  return (
    <svg viewBox="0 0 113 100" className={className} aria-hidden="true">
      <path
        d={neuron.simbolo}
        fill="none"
        strokeWidth={neuron.larguraFilete}
        className="stroke-glacial"
      />
    </svg>
  );
}

export function LogoMaite({ className, claro }: Props) {
  return (
    <svg
      viewBox={maite.viewBox}
      className={className}
      role="img"
      aria-label="Maitê"
    >
      <path
        d={maite.simbolo}
        className={claro ? "fill-oceano" : "fill-glacial"}
      />
      <path
        d={maite.nome}
        fillRule="evenodd"
        className={claro ? "fill-noite" : "fill-porcelana"}
      />
    </svg>
  );
}

export function Andorinha({ className }: { className?: string }) {
  return (
    <svg
      viewBox={maite.viewBoxSimbolo}
      className={className}
      aria-hidden="true"
    >
      <path d={maite.simbolo} fill="currentColor" />
    </svg>
  );
}
