"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { enviarCandidatura, type Resultado } from "./enviar";
import { CAMERAS, type Campo, FAIXAS_MESAS } from "./esquema";

const inicial: Resultado = { situacao: "inicial" };

export function Formulario() {
  const [resultado, acao, enviando] = useActionState(
    enviarCandidatura,
    inicial,
  );
  const caixa = useRef<HTMLDivElement>(null);
  const { situacao, erros, valores } = resultado;

  useEffect(() => {
    if (resultado.situacao === "invalido")
      caixa.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    if (resultado.situacao === "enviado") caixa.current?.focus();
  }, [resultado]);

  // Links de divulgação chegam como /piloto?origem=instagram.
  const enviar = (form: FormData) => {
    const origem = new URLSearchParams(location.search).get("origem");
    if (origem) form.set("origem", origem);
    acao(form);
  };

  const campo = (nome: Campo) => ({
    nome,
    erro: erros?.[nome]?.[0],
    valor: valores?.[nome],
  });

  return (
    <div
      ref={caixa}
      tabIndex={-1}
      className="mx-auto w-full max-w-[40rem] px-[clamp(1.25rem,4vw,3.5rem)] py-10 outline-none"
    >
      {situacao === "enviado" ? (
        <div className="py-10">
          <h2 className="text-3xl font-medium tracking-tight">
            Candidatura recebida
          </h2>
          <p className="mt-4 max-w-[28rem] text-lg leading-relaxed text-texto-claro">
            Vamos ler suas respostas e entrar em contato por e-mail ou WhatsApp
            para conversar sobre o piloto.
          </p>
        </div>
      ) : (
        <form action={enviar} noValidate>
          <h2 className="text-2xl font-medium tracking-tight">
            Candidatar meu restaurante
          </h2>
          <div className="mt-7 grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <Entrada {...campo("nome")} rotulo="Seu nome" autoComplete="name" />
            <Entrada
              {...campo("restaurante")}
              rotulo="Restaurante"
              autoComplete="organization"
            />
            <Entrada
              {...campo("email")}
              rotulo="E-mail"
              type="email"
              autoComplete="email"
            />
            <Entrada
              {...campo("whatsapp")}
              rotulo="WhatsApp com DDD"
              type="tel"
              autoComplete="tel"
            />
            <Entrada
              {...campo("cidade")}
              rotulo="Cidade"
              autoComplete="address-level2"
            />
            <Escolha
              {...campo("mesas")}
              rotulo="Mesas no salão"
              opcoes={FAIXAS_MESAS}
            />
            <Escolha
              {...campo("cameras")}
              rotulo="Já tem câmeras no salão?"
              opcoes={CAMERAS}
            />
          </div>

          <div className="hidden" aria-hidden="true">
            <label>
              Não preencha
              <input name="site" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <label className="mt-6 flex items-start gap-3 text-[0.9375rem] leading-relaxed">
            <input
              type="checkbox"
              name="aceite"
              defaultChecked={valores?.aceite === "on"}
              aria-invalid={!!erros?.aceite}
              aria-describedby="erro-aceite"
              className="mt-1 size-4 shrink-0 accent-oceano"
            />
            <span>
              Autorizo a Neuron a usar estes dados para falar comigo sobre o
              piloto, conforme a{" "}
              <Link
                href="/privacidade"
                target="_blank"
                className="text-oceano underline underline-offset-2"
              >
                política de privacidade
              </Link>
              .
            </span>
          </label>
          <Erro id="erro-aceite">{erros?.aceite?.[0]}</Erro>

          <button
            type="submit"
            disabled={enviando}
            className="mt-7 w-full rounded-md bg-noite py-3.5 font-medium text-porcelana transition-colors hover:bg-oceano disabled:opacity-70"
          >
            {enviando ? "Enviando…" : "Enviar candidatura"}
          </button>
          <p role="alert" className="mt-4 text-erro empty:hidden">
            {situacao === "falha" &&
              "A candidatura não foi enviada por uma falha no nosso servidor. Suas respostas continuam aqui; tente de novo em alguns minutos."}
          </p>
        </form>
      )}
    </div>
  );
}

type CampoProps = {
  nome: Campo;
  rotulo: string;
  erro?: string;
  valor?: string;
};

const estilo =
  "mt-1.5 h-12 w-full rounded-md border border-[#7d92a8] bg-white px-3.5 aria-invalid:border-erro focus-visible:outline-oceano";

function Entrada({
  nome,
  rotulo,
  erro,
  valor,
  ...resto
}: CampoProps & React.ComponentProps<"input">) {
  return (
    <div>
      <label htmlFor={nome} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      <input
        id={nome}
        name={nome}
        defaultValue={valor}
        required
        aria-invalid={!!erro}
        aria-describedby={`erro-${nome}`}
        className={estilo}
        {...resto}
      />
      <Erro id={`erro-${nome}`}>{erro}</Erro>
    </div>
  );
}

function Escolha({
  nome,
  rotulo,
  erro,
  valor,
  opcoes,
}: CampoProps & { opcoes: string[] }) {
  return (
    <div className="last:sm:col-span-2">
      <label htmlFor={nome} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      {/* A chave refaz o campo após o envio: o React limpa selects não controlados. */}
      <select
        key={valor}
        id={nome}
        name={nome}
        defaultValue={valor ?? ""}
        required
        aria-invalid={!!erro}
        aria-describedby={`erro-${nome}`}
        className={`${estilo} seta`}
      >
        <option value="" disabled>
          Escolha
        </option>
        {opcoes.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Erro id={`erro-${nome}`}>{erro}</Erro>
    </div>
  );
}

function Erro({ id, children }: { id: string; children?: string }) {
  return (
    <p id={id} className="mt-1.5 text-sm text-erro empty:hidden">
      {children}
    </p>
  );
}
