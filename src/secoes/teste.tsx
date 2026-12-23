"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import foto from "@/imagens/salao-inteiro.jpg";
import { useCameraComVisao } from "@/visao/camera";
import { carregarVisao, detectar } from "@/visao/detector";
import { Marcas } from "@/visao/marcas";
import { rastrear, type Tipo, type Traco } from "@/visao/regras";

const PLURAL: [Tipo, string][] = [
  ["Pessoa", "Pessoas"],
  ["Mesa", "Mesas"],
  ["Cadeira", "Cadeiras"],
  ["Louça", "Louça e talheres"],
];

type Fonte = "exemplo" | "foto" | "camera";

export function Teste() {
  const [fonte, setFonte] = useState<Fonte>("exemplo");
  const [enviada, setEnviada] = useState<string>();
  const [tracos, setTracos] = useState<Traco[]>([]);
  const [ms, setMs] = useState<number>();
  const [minimo, setMinimo] = useState(35);
  const [ocupada, setOcupada] = useState(false);
  const [falha, setFalha] = useState<string>();
  const imagem = useRef<HTMLImageElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const analise = useRef(0);
  const camera = useCameraComVisao(80, (vistos, tempo) => {
    setTracos((antes) => rastrear(antes, vistos, performance.now()));
    setMs(tempo);
  });

  useEffect(
    () => () => {
      if (enviada) URL.revokeObjectURL(enviada);
    },
    [enviada],
  );

  const limpar = () => {
    analise.current++;
    setTracos([]);
    setMs(undefined);
    setFalha(undefined);
    setOcupada(false);
  };

  const analisar = async () => {
    const esta = ++analise.current;
    setFalha(undefined);
    setOcupada(true);
    try {
      const ia = await carregarVisao();
      await imagem.current?.decode();
      if (esta !== analise.current || !imagem.current) return;
      const lido = detectar(ia, imagem.current, true);
      setTracos(rastrear([], lido.vistos, 0));
      setMs(lido.ms);
    } catch (erro) {
      if (esta !== analise.current) return;
      console.error("Teste da visão:", erro);
      setFalha(
        "A IA não abriu neste navegador. Confira a conexão e tente de novo.",
      );
    }
    if (esta === analise.current) setOcupada(false);
  };

  const mostrados = tracos.filter((t) => t.certeza * 100 >= minimo);
  const leu = ms !== undefined;
  const aviso = falha ?? camera.erro;
  const opcao = (ativa: boolean) =>
    `rounded-md px-3.5 py-2.5 text-left text-[0.9375rem] font-medium transition-colors ${ativa ? "bg-glacial text-noite" : "bg-[#13233a] hover:bg-fio-escuro"}`;

  return (
    <section id="teste" className="bg-noite text-porcelana">
      <div className="margem respiro">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <h2 className="text-titulo">
            Veja o que uma câmera entende do salão
          </h2>
          <p className="max-w-[36rem] text-lg leading-relaxed text-texto-escuro">
            A IA abaixo roda de verdade, dentro do seu navegador. Teste com a
            nossa foto, com uma do seu restaurante ou com a sua câmera. A imagem
            não é enviada para ninguém.
          </p>
        </div>

        <div className="mt-12 grid overflow-hidden rounded-2xl border border-fio-escuro lg:grid-cols-[1fr_21rem]">
          <div className="grid min-h-64 place-items-center overflow-hidden bg-[#06101f]">
            <div className="relative w-full">
              {fonte === "exemplo" && (
                <Image
                  ref={imagem}
                  src={foto}
                  // Sem versões reduzidas: nelas o tamanho declarado difere do real e as marcas saem do lugar.
                  unoptimized
                  alt="Salão de restaurante visto do alto, com clientes sentados e um garçom de pé"
                  sizes="(min-width: 64rem) 58rem, 100vw"
                  className="w-full"
                />
              )}
              {fonte === "foto" && enviada && (
                // biome-ignore lint/performance/noImgElement: foto local, sem servidor para otimizar
                <img
                  ref={imagem}
                  src={enviada}
                  alt="Foto que você escolheu"
                  onLoad={analisar}
                  onError={() => {
                    limpar();
                    setFalha(
                      "Este arquivo não abriu. Escolha uma foto JPG ou PNG.",
                    );
                  }}
                  className="mx-auto w-full"
                />
              )}
              <video
                ref={camera.video}
                muted
                playsInline
                className={fonte === "camera" ? "w-full" : "hidden"}
              />
              <Marcas tracos={mostrados} suave={fonte === "camera"} />
              {fonte !== "camera" && !leu && (
                <div className="absolute inset-0 grid place-items-center bg-noite/45 p-4">
                  <button
                    type="button"
                    disabled={ocupada}
                    onClick={analisar}
                    className="rounded-md bg-porcelana px-6 py-3.5 font-medium text-noite transition-colors hover:bg-glacial disabled:hover:bg-porcelana"
                  >
                    {ocupada ? "Abrindo a IA…" : "Analisar esta foto"}
                  </button>
                </div>
              )}
              {camera.situacao === "ligando" && (
                <p className="grid min-h-64 place-items-center p-6 text-texto-escuro">
                  Abrindo a câmera e a IA…
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-7 border-t border-fio-escuro p-5 lg:border-l lg:border-t-0">
            <fieldset className="grid gap-2">
              <legend className="mb-2 font-medium">Imagem</legend>
              <button
                type="button"
                aria-pressed={fonte === "exemplo"}
                className={opcao(fonte === "exemplo")}
                onClick={() => {
                  camera.desligar();
                  limpar();
                  setFonte("exemplo");
                }}
              >
                Foto de exemplo
              </button>
              <button
                type="button"
                aria-pressed={fonte === "foto"}
                className={opcao(fonte === "foto")}
                onClick={() => arquivo.current?.click()}
              >
                Escolher uma foto minha
              </button>
              <input
                ref={arquivo}
                type="file"
                accept="image/*"
                className="hidden"
                aria-label="Escolher uma foto"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  camera.desligar();
                  limpar();
                  setEnviada(URL.createObjectURL(f));
                  setFonte("foto");
                }}
              />
              <button
                type="button"
                aria-pressed={fonte === "camera"}
                className={opcao(fonte === "camera")}
                onClick={() => {
                  limpar();
                  if (fonte === "camera") {
                    camera.desligar();
                    setFonte("exemplo");
                  } else {
                    setFonte("camera");
                    camera.ligar();
                  }
                }}
              >
                {fonte === "camera" ? "Desligar a câmera" : "Usar minha câmera"}
              </button>
            </fieldset>

            {aviso && (
              <p role="alert" className="text-[0.9375rem] leading-relaxed">
                {aviso}
              </p>
            )}

            <dl aria-live={fonte === "camera" ? "off" : "polite"}>
              {PLURAL.map(([tipo, nome]) => (
                <div
                  key={tipo}
                  className="flex items-baseline justify-between border-t border-fio-escuro py-2.5"
                >
                  <dt className="text-texto-escuro">{nome}</dt>
                  <dd className="text-xl font-semibold tabular-nums">
                    {leu
                      ? mostrados.filter((t) => t.tipo === tipo).length
                      : "–"}
                  </dd>
                </div>
              ))}
            </dl>

            <label className="block">
              <span className="flex items-baseline justify-between">
                <span className="font-medium">Certeza mínima</span>
                <span className="font-semibold tabular-nums">{minimo}%</span>
              </span>
              <input
                type="range"
                min={20}
                max={90}
                value={minimo}
                onChange={(e) => setMinimo(Number(e.target.value))}
                className="mt-3 w-full accent-glacial"
              />
              <span className="mt-1.5 block text-sm leading-relaxed text-texto-escuro">
                Baixa, ela acha mais e erra mais. Alta, só mostra o que tem
                quase certeza.
              </span>
            </label>

            <p className="mt-auto text-sm leading-relaxed text-texto-escuro">
              {leu
                ? `Imagem analisada neste aparelho em ${ms} ms.`
                : "Na primeira vez, baixa cerca de 9 MB."}{" "}
              Modelo aberto do Google, ainda sem treino em restaurantes.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
