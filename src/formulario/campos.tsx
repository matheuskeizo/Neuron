import { useId } from "react";

type CampoProps = {
  nome: string;
  rotulo: string;
  erro?: string;
  valor?: string;
};

const estilo =
  "mt-1.5 h-12 w-full rounded-md border border-[#7d92a8] bg-white px-3.5 aria-invalid:border-erro focus-visible:outline-oceano";

export function Entrada({
  nome,
  rotulo,
  erro,
  valor,
  ...resto
}: CampoProps & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      <input
        id={id}
        name={nome}
        defaultValue={valor}
        required
        aria-invalid={!!erro}
        aria-describedby={`erro-${id}`}
        className={estilo}
        {...resto}
      />
      <Erro id={`erro-${id}`}>{erro}</Erro>
    </div>
  );
}

export function Escolha({
  nome,
  rotulo,
  erro,
  valor,
  opcoes,
}: CampoProps & { opcoes: string[] }) {
  const id = useId();
  return (
    <div className="last:sm:col-span-2">
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      {/* A chave refaz o campo após o envio: o React limpa selects não controlados. */}
      <select
        key={valor}
        id={id}
        name={nome}
        defaultValue={valor ?? ""}
        required
        aria-invalid={!!erro}
        aria-describedby={`erro-${id}`}
        className={`${estilo} seta`}
      >
        <option value="" disabled>
          Escolha
        </option>
        {opcoes.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Erro id={`erro-${id}`}>{erro}</Erro>
    </div>
  );
}

export function Erro({ id, children }: { id: string; children?: string }) {
  return (
    <p id={id} className="mt-1.5 text-sm text-erro empty:hidden">
      {children}
    </p>
  );
}
