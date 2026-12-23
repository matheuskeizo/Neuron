import type { Metadata } from "next";
import { Suspense } from "react";
import { removerMesa } from "@/restaurante/acoes";
import { FormularioDados, FormularioMesas } from "@/restaurante/formularios";
import { mesasAtuais } from "@/restaurante/salao";
import { restauranteAtual } from "@/restaurante/sessao";

export const metadata: Metadata = {
  title: "Cadastro do restaurante",
  robots: { index: false },
};

export default function PaginaCadastroDoRestaurante() {
  return (
    <Suspense fallback={<p className="text-texto-claro">Carregando…</p>}>
      <Area />
    </Suspense>
  );
}

async function Area() {
  const restaurante = await restauranteAtual();
  const mesas = await mesasAtuais();
  const lugares = mesas.reduce((total, m) => total + m.lugares, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-titulo break-words">{restaurante.nome}</h1>
          <p className="mt-3 text-texto-claro">{restaurante.email}</p>
        </div>
        <a
          href="/restaurante/registro"
          download
          className="rounded-md bg-glacial px-6 py-3.5 font-medium transition-colors hover:bg-nevoa"
        >
          Baixar registro (planilha)
        </a>
      </div>

      <section className="mt-12 grid gap-x-16 gap-y-6 border-t border-fio-claro pt-10 lg:grid-cols-[16rem_1fr]">
        <h2 className="text-2xl font-medium tracking-tight">
          Dados do restaurante
        </h2>
        <FormularioDados atual={restaurante} />
      </section>

      <section className="mt-14 grid gap-x-16 gap-y-6 border-t border-fio-claro pt-10 lg:grid-cols-[16rem_1fr]">
        <div>
          <h2 className="text-2xl font-medium tracking-tight">Mesas</h2>
          <p className="mt-2 text-texto-claro">
            {mesas.length === 0
              ? "Nenhuma mesa cadastrada"
              : `${mesas.length} ${mesas.length === 1 ? "mesa" : "mesas"}, ${lugares} ${lugares === 1 ? "lugar" : "lugares"}`}
          </p>
        </div>
        <div className="grid gap-12 xl:grid-cols-2">
          <FormularioMesas />
          {mesas.length > 0 && (
            <table className="w-full self-start text-left tabular-nums">
              <thead className="text-texto-claro">
                <tr className="[&>th]:pb-3 [&>th]:font-normal">
                  <th scope="col">Mesa</th>
                  <th scope="col">Setor</th>
                  <th scope="col">Lugares</th>
                  <th scope="col">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {mesas.map((m) => (
                  <tr
                    key={m.numero}
                    className="border-t border-fio-claro [&>*]:py-2.5"
                  >
                    <th scope="row" className="font-medium">
                      {String(m.numero).padStart(2, "0")}
                    </th>
                    <td className="break-words">{m.setor}</td>
                    <td>{m.lugares}</td>
                    <td className="text-right">
                      <form action={removerMesa.bind(null, m.numero)}>
                        <button
                          type="submit"
                          aria-label={`Remover mesa ${m.numero}`}
                          className="px-2 py-1 text-[0.9375rem] text-texto-claro hover:text-erro"
                        >
                          Remover
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
