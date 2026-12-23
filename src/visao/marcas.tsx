import type { Caixa, Tipo, Traco } from "./regras";

const ESTILO: Record<Tipo, string> = {
  Pessoa: "border-2 border-porcelana",
  Mesa: "border-2 border-glacial",
  Cadeira: "border border-porcelana/55",
  Louça: "border border-glacial/80 rounded-full",
};

export const posicao = ([x0, y0, x1, y1]: Caixa) => ({
  left: `${x0 * 100}%`,
  top: `${y0 * 100}%`,
  width: `${(x1 - x0) * 100}%`,
  height: `${(y1 - y0) * 100}%`,
});

/** O que a IA achou, sobre a imagem. A lista em texto fica fora, para leitores de tela. */
export function Marcas({
  tracos,
  suave,
}: {
  tracos: Traco[];
  suave?: boolean;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {tracos.map((t) => (
        <div
          key={t.id}
          style={posicao(t.caixa)}
          className={`marca absolute rounded-[3px] ${ESTILO[t.tipo]} ${suave ? "transition-[left,top,width,height] duration-150" : ""}`}
        >
          {(t.tipo === "Pessoa" || t.tipo === "Mesa") && (
            <span
              className={`absolute left-0 top-0 whitespace-nowrap rounded-br-[3px] px-1.5 py-0.5 text-[0.6875rem] font-medium leading-none tabular-nums text-noite ${t.tipo === "Mesa" ? "bg-glacial" : "bg-porcelana"}`}
            >
              {t.tipo} {Math.round(t.certeza * 100)}%
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
