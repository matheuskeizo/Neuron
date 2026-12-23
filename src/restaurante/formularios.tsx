"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { CAMERAS } from "@/candidatura/esquema";
import { Entrada, Erro, Escolha } from "@/formulario/campos";
import {
  criarConta,
  entrar,
  pedirRecuperacao,
  type Resultado,
  redefinirSenha,
  salvarDados,
  salvarMesas,
} from "./acoes";
import { formatarCnpj, formatarTelefone } from "./registro";
import type { Restaurante } from "./sessao";

type Acao = (anterior: Resultado, form: FormData) => Promise<Resultado>;

function useFormulario(acao: Acao) {
  const [resultado, enviar, enviando] = useActionState(acao, {
    situacao: "inicial",
  } as Resultado);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resultado.situacao === "invalido")
      form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    // Recarrega de verdade: o Next guarda páginas visitadas, inclusive o
    // redirecionamento ao login, e o repetiria aqui.
    if (resultado.situacao === "entrou") location.assign("/restaurante");
  }, [resultado]);
  const campo = (nome: string, atual?: string) => ({
    nome,
    erro: resultado.erros?.[nome]?.[0],
    valor: resultado.valores?.[nome] ?? atual,
  });
  return {
    campo,
    enviando: enviando || resultado.situacao === "entrou",
    resultado,
    props: { ref: form, action: enviar, noValidate: true },
  };
}

const botao =
  "rounded-md bg-noite px-6 py-3.5 font-medium text-porcelana transition-colors hover:bg-oceano disabled:opacity-70";
const link = "text-oceano underline underline-offset-2";

function Aviso({ situacao, mensagem }: Resultado) {
  return (
    <output
      className={`block empty:hidden ${situacao === "salvo" ? "text-oceano" : "text-erro"}`}
    >
      {mensagem}
    </output>
  );
}

export function FormularioEntrar() {
  const { campo, enviando, resultado, props } = useFormulario(entrar);
  return (
    <form {...props} className="space-y-5">
      <Entrada
        {...campo("email")}
        rotulo="E-mail"
        type="email"
        autoComplete="username"
      />
      <Entrada
        {...campo("senha")}
        rotulo="Senha"
        type="password"
        autoComplete="current-password"
      />
      <Aviso {...resultado} />
      <button type="submit" disabled={enviando} className={`${botao} w-full`}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-texto-claro">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className={link}>
          Cadastrar restaurante
        </Link>
      </p>
      <p>
        <Link href="/recuperar" className={link}>
          Esqueci a senha
        </Link>
      </p>
    </form>
  );
}

export function FormularioRecuperar() {
  const { campo, enviando, resultado, props } = useFormulario(pedirRecuperacao);
  return (
    <form {...props} className="space-y-5">
      <Entrada
        {...campo("email")}
        rotulo="E-mail da conta"
        type="email"
        autoComplete="username"
      />
      <Aviso {...resultado} />
      <button type="submit" disabled={enviando} className={`${botao} w-full`}>
        {enviando ? "Enviando…" : "Enviar link"}
      </button>
      <p>
        <Link href="/entrar" className={link}>
          Voltar para o login
        </Link>
      </p>
    </form>
  );
}

export function FormularioNovaSenha() {
  const { campo, enviando, resultado, props } = useFormulario(redefinirSenha);
  // O código vem depois do #: essa parte do endereço não vai para registros de acesso.
  const enviar = (form: FormData) => {
    form.set("codigo", location.hash.slice(1));
    props.action(form);
  };
  return (
    <form {...props} action={enviar} className="space-y-5">
      <Entrada
        {...campo("senha")}
        rotulo="Nova senha, com pelo menos 10 caracteres"
        type="password"
        autoComplete="new-password"
      />
      <Aviso {...resultado} />
      <button type="submit" disabled={enviando} className={`${botao} w-full`}>
        {enviando ? "Salvando…" : "Salvar senha e entrar"}
      </button>
      <p>
        <Link href="/recuperar" className={link}>
          Pedir outro link
        </Link>
      </p>
    </form>
  );
}

export function FormularioCadastro() {
  const { campo, enviando, resultado, props } = useFormulario(criarConta);
  return (
    <form {...props} className="space-y-5">
      <Entrada
        {...campo("nome")}
        rotulo="Restaurante"
        autoComplete="organization"
      />
      <Entrada
        {...campo("responsavel")}
        rotulo="Seu nome"
        autoComplete="name"
      />
      <Entrada
        {...campo("email")}
        rotulo="E-mail"
        type="email"
        autoComplete="username"
      />
      <Entrada
        {...campo("senha")}
        rotulo="Senha, com pelo menos 10 caracteres"
        type="password"
        autoComplete="new-password"
      />
      <div>
        <label className="flex items-start gap-3 text-[0.9375rem] leading-relaxed">
          <input
            type="checkbox"
            name="aceite"
            defaultChecked={resultado.valores?.aceite === "on"}
            aria-invalid={!!resultado.erros?.aceite}
            aria-describedby="erro-aceite"
            className="mt-1 size-4 shrink-0 accent-oceano"
          />
          <span>
            Autorizo a Neuron a guardar estes dados para manter minha conta,
            conforme a{" "}
            <Link href="/privacidade" target="_blank" className={link}>
              política de privacidade
            </Link>
            .
          </span>
        </label>
        <Erro id="erro-aceite">{resultado.erros?.aceite?.[0]}</Erro>
      </div>
      <Aviso {...resultado} />
      <button type="submit" disabled={enviando} className={`${botao} w-full`}>
        {enviando ? "Criando conta…" : "Criar conta"}
      </button>
      <p className="text-texto-claro">
        Já tem conta?{" "}
        <Link href="/entrar" className={link}>
          Entrar
        </Link>
      </p>
    </form>
  );
}

export function FormularioDados({ atual }: { atual: Restaurante }) {
  const { campo, enviando, resultado, props } = useFormulario(salvarDados);
  return (
    <form {...props}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Entrada {...campo("nome", atual.nome)} rotulo="Restaurante" />
        <Entrada
          {...campo("responsavel", atual.responsavel)}
          rotulo="Responsável"
        />
        <Entrada
          {...campo("telefone", formatarTelefone(atual.telefone))}
          rotulo="Telefone com DDD"
          type="tel"
          required={false}
        />
        <Entrada
          {...campo("cnpj", formatarCnpj(atual.cnpj))}
          rotulo="CNPJ"
          required={false}
        />
        <Entrada
          {...campo("endereco", atual.endereco)}
          rotulo="Endereço"
          autoComplete="street-address"
          required={false}
        />
        <Entrada
          {...campo("cidade", atual.cidade)}
          rotulo="Cidade"
          autoComplete="address-level2"
          required={false}
        />
        <Entrada
          {...campo("horario", atual.horario)}
          rotulo="Horário de funcionamento"
          placeholder="Ter a dom, 18h às 23h"
          required={false}
        />
        <div>
          <Escolha
            {...campo("cameras", atual.cameras)}
            rotulo="Já tem câmeras no salão?"
            opcoes={CAMERAS}
          />
        </div>
        <Entrada
          {...campo("limite", String(atual.limite))}
          rotulo="Limite de espera, em minutos"
          type="number"
          inputMode="numeric"
          min={1}
          max={60}
        />
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={enviando} className={botao}>
          {enviando ? "Salvando…" : "Salvar dados"}
        </button>
        <Aviso {...resultado} />
      </div>
    </form>
  );
}

export function FormularioMesas() {
  const { campo, enviando, resultado, props } = useFormulario(salvarMesas);
  const numero = { type: "number", inputMode: "numeric", min: 1 } as const;
  return (
    <form {...props}>
      <div className="grid grid-cols-2 gap-5">
        <Entrada {...campo("de")} rotulo="Da mesa" {...numero} />
        <Entrada
          {...campo("ate")}
          rotulo="Até a mesa"
          {...numero}
          required={false}
        />
        <Entrada {...campo("setor")} rotulo="Setor" placeholder="Varanda" />
        <Entrada {...campo("lugares")} rotulo="Lugares por mesa" {...numero} />
      </div>
      <p className="mt-4 text-[0.9375rem] text-texto-claro">
        Para uma mesa só, deixe “Até a mesa” vazio. Se o número já existir, a
        mesa é atualizada.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={enviando} className={botao}>
          {enviando ? "Salvando…" : "Salvar mesas"}
        </button>
        <Aviso {...resultado} />
      </div>
    </form>
  );
}
