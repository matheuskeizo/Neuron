import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PainelDoRestaurante } from "@/restaurante/painel";
import {
  hojeAtual,
  mesasAtuais,
  type Periodo,
  salasAtuais,
  ultimosPeriodos,
} from "@/restaurante/salao";
import { restauranteAtual } from "@/restaurante/sessao";
import { cronometro } from "@/salao/simulacao";

export const metadata: Metadata = {
  title: "Salão",
  robots: { index: false },
};

const FIM_DA_ETAPA: Record<Periodo["estado"], string> = {
  livre: "recebeu clientes",
  espera: "teve o primeiro atendimento",
  atendimento: "ficou vazia",
  limpar: "foi limpa e liberada",
};

export default function PaginaRestaurante() {
  return (
    <Suspense fallback={<p className="text-texto-claro">Abrindo o salão…</p>}>
      <Salao />
    </Suspense>
  );
}

async function Salao() {
  const restaurante = await restauranteAtual();
  const [mesas, salas, hoje, ultimos] = await Promise.all([
    mesasAtuais(),
    salasAtuais(),
    hojeAtual(),
    ultimosPeriodos(),
  ]);
  const tempo = (s: number | null) => (s === null ? "–" : cronometro(s));

  return (
    <>
      <h1 className="text-titulo break-words">{restaurante.nome}</h1>
      <p className="mb-8 mt-3 max-w-[44rem] text-lg text-texto-claro">
        {mesas.length === 0
          ? "Seu salão ainda está vazio. Cadastre as mesas para começar a acompanhar o turno."
          : "Toque em uma mesa e marque o que aconteceu. Os tempos contam sozinhos e aparecem para toda a equipe conectada."}
      </p>

      <PainelDoRestaurante
        mesas={[...mesas]}
        salas={[...salas]}
        limite={restaurante.limite}
        agora={Math.floor(Date.now() / 1000)}
      />
      <p className="mt-3 text-sm text-texto-claro">
        O desenho segue a planta que você montou, sem medidas reais. A equipe
        marca cada etapa, e a página Câmera pode marcar chegadas e saídas.
      </p>

      {mesas.length > 0 && (
        <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          <section>
            <h2 className="text-2xl font-medium tracking-tight">Hoje</h2>
            <dl className="mt-5 border-t border-fio-claro">
              {[
                ["Grupos atendidos", String(hoje.grupos)],
                ["Espera média até o atendimento", tempo(hoje.espera)],
                ["Tempo médio na mesa", tempo(hoje.atendimento)],
                ["Tempo médio de limpeza", tempo(hoje.limpar)],
              ].map(([nome, valor]) => (
                <div
                  key={nome}
                  className="flex items-baseline justify-between gap-6 border-b border-fio-claro py-3.5"
                >
                  <dt>{nome}</dt>
                  <dd className="text-2xl font-medium tabular-nums tracking-tight">
                    {valor}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className="text-2xl font-medium tracking-tight">
              Últimos registros
            </h2>
            {ultimos.length === 0 ? (
              <p className="mt-5 border-t border-fio-claro pt-4 text-texto-claro">
                O que a equipe ou a câmera marcar aparece aqui
              </p>
            ) : (
              <ol className="mt-5 border-t border-fio-claro">
                {ultimos.map((p) => (
                  <li
                    key={p.id}
                    className="grid grid-cols-[3.5rem_1fr_auto] gap-x-3 border-b border-fio-claro py-2.5 tabular-nums"
                  >
                    <span className="text-texto-claro">
                      {p.fim.toLocaleTimeString("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span>
                      <b className="font-medium">
                        Mesa {String(p.numero).padStart(2, "0")}
                      </b>{" "}
                      {p.estado === "espera" && p.fonte === "camera"
                        ? "ficou vazia sem atendimento marcado"
                        : FIM_DA_ETAPA[p.estado]}
                    </span>
                    <span className="text-texto-claro">
                      {p.fonte === "camera" ? "Câmera" : "Equipe"}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}

      {mesas.length > 0 && (
        <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-4">
          <a
            href="/restaurante/registro"
            download
            className="rounded-md bg-glacial px-6 py-3.5 font-medium transition-colors hover:bg-nevoa"
          >
            Baixar registro (planilha)
          </a>
          <Link
            href="/restaurante/cadastro"
            className="font-medium underline decoration-fio-claro decoration-2 underline-offset-[6px] hover:decoration-oceano"
          >
            Editar mesas e dados
          </Link>
        </div>
      )}
    </>
  );
}
