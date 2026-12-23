import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CameraDoSalao } from "@/restaurante/camera";
import { mesasAtuais } from "@/restaurante/salao";
import { restauranteAtual } from "@/restaurante/sessao";
import { CHEGOU_APOS, SAIU_APOS } from "@/visao/regras";

export const metadata: Metadata = {
  title: "Câmera",
  robots: { index: false },
};

export default function PaginaCamera() {
  return (
    <>
      <h1 className="text-titulo">Câmera do salão</h1>
      <p className="mb-8 mt-3 max-w-[46rem] text-lg text-texto-claro">
        Aponte este celular ou computador para as mesas. Quando alguém fica{" "}
        {CHEGOU_APOS / 1000} segundos, a mesa passa a aguardar atendimento;
        depois de {SAIU_APOS / 1000} segundos sem ninguém, passa a aguardar
        limpeza. A equipe confirma o resto.
      </p>
      <Suspense fallback={<p className="text-texto-claro">Carregando…</p>}>
        <Camera />
      </Suspense>
      <p className="mt-3 max-w-[46rem] text-sm leading-relaxed text-texto-claro">
        Recurso em teste: pouca luz e gente encoberta causam erros. Deixe esta
        página aberta e o aparelho na tomada. Avise clientes e equipe de que há
        uma câmera.
      </p>
    </>
  );
}

async function Camera() {
  const { id } = await restauranteAtual();
  const mesas = await mesasAtuais();
  return mesas.length ? (
    <CameraDoSalao conta={id} mesas={[...mesas]} />
  ) : (
    <p className="text-lg">
      Antes,{" "}
      <Link href="/restaurante" className="text-oceano underline">
        cadastre suas mesas
      </Link>
      .
    </p>
  );
}
