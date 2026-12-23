"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cronometro } from "@/salao/simulacao";
import { ESTADOS } from "@/secoes/painel";
import { useCameraComVisao } from "@/visao/camera";
import { Marcas, posicao } from "@/visao/marcas";
import {
  type Caixa,
  contarPorArea,
  observar,
  rastrear,
  type Suspeita,
  type Traco,
} from "@/visao/regras";
import { avancarMesa } from "./acoes";
import type { Mesa } from "./salao";

const CERTEZA = 0.35;
const dois = (n: number) => String(n).padStart(2, "0");
const seletor =
  "seta h-11 max-w-56 rounded-md border border-[#7d92a8] pl-3 pr-9 font-medium";

function lerAreas(chave: string): [number, Caixa][] {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? "[]");
  } catch {
    return [];
  }
}

export function CameraDoSalao({
  conta,
  mesas,
}: {
  conta: string;
  mesas: Mesa[];
}) {
  // As áreas são desta câmera, então ficam neste aparelho.
  const chave = `areas-${conta}`;
  const [areas, setAreas] = useState<[number, Caixa][]>([]);
  const [numero, setNumero] = useState(mesas[0].numero);
  const [rascunho, setRascunho] = useState<Caixa>();
  const [tracos, setTracos] = useState<Traco[]>([]);
  const [pessoas, setPessoas] = useState(new Map<number, number>());
  const [falhou, setFalhou] = useState(false);
  const suspeitas = useRef(new Map<number, Suspeita>());
  const inicio = useRef<[number, number]>(undefined);
  const router = useRouter();

  useEffect(() => setAreas(lerAreas(chave)), [chave]);
  const guardar = (novas: [number, Caixa][]) => {
    setAreas(novas);
    localStorage.setItem(chave, JSON.stringify(novas));
  };
  const validas = areas.filter(([n]) => mesas.some((m) => m.numero === n));

  const camera = useCameraComVisao(400, (vistos) => {
    const agora = performance.now();
    const certos = vistos.filter(
      (d) => d.tipo === "Pessoa" && d.certeza >= CERTEZA,
    );
    const novos = rastrear(tracos, certos, agora);
    setTracos(novos);
    const total = contarPorArea(
      validas,
      novos.map((t) => t.caixa),
    );
    setPessoas(total);
    for (const [n, quantas] of total) {
      const mesa = mesas.find((m) => m.numero === n);
      if (!mesa) continue;
      const lido = observar(
        mesa.estado,
        quantas,
        suspeitas.current.get(n),
        agora,
      );
      if (lido.suspeita) suspeitas.current.set(n, lido.suspeita);
      else suspeitas.current.delete(n);
      if (lido.confirmou)
        avancarMesa(n, mesa.estado, true).then(
          () => setFalhou(false),
          () => setFalhou(true),
        );
    }
  });
  const ligada = camera.situacao === "ligada";

  // Mantém a tela acesa: com ela apagada, o navegador para a câmera.
  useEffect(() => {
    if (!ligada) return;
    let trava: WakeLockSentinel | undefined;
    let ativo = true;
    const pedir = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock?.request("screen").then(
        (t) => {
          if (ativo) trava = t;
          else t.release();
        },
        () => {},
      );
    };
    pedir();
    document.addEventListener("visibilitychange", pedir);
    const id = setInterval(() => router.refresh(), 10_000);
    return () => {
      ativo = false;
      trava?.release();
      document.removeEventListener("visibilitychange", pedir);
      clearInterval(id);
    };
  }, [ligada, router]);

  const ponto = (e: React.PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const limite = (v: number) => Math.min(1, Math.max(0, v));
    return [
      limite((e.clientX - r.left) / r.width),
      limite((e.clientY - r.top) / r.height),
    ];
  };
  const marcar = (caixa: Caixa) => {
    const novas: [number, Caixa][] = [
      ...validas.filter(([n]) => n !== numero),
      [numero, caixa],
    ];
    guardar(novas);
    suspeitas.current.delete(numero);
    const proxima = mesas.find((m) => !novas.some(([n]) => n === m.numero));
    if (proxima) setNumero(proxima.numero);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-fio-claro bg-porcelana lg:grid lg:grid-cols-[1fr_23rem]">
      <div className="grid min-h-72 place-items-center bg-noite text-porcelana">
        <div
          className={`relative w-full ${ligada ? "touch-none cursor-crosshair select-none" : "hidden"}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            inicio.current = ponto(e);
          }}
          onPointerMove={(e) => {
            if (!inicio.current) return;
            const [ax, ay] = inicio.current;
            const [bx, by] = ponto(e);
            setRascunho([
              Math.min(ax, bx),
              Math.min(ay, by),
              Math.max(ax, bx),
              Math.max(ay, by),
            ]);
          }}
          onPointerUp={() => {
            inicio.current = undefined;
            setRascunho(undefined);
            if (
              rascunho &&
              rascunho[2] - rascunho[0] > 0.05 &&
              rascunho[3] - rascunho[1] > 0.05
            )
              marcar(rascunho);
          }}
          onPointerCancel={() => {
            inicio.current = undefined;
            setRascunho(undefined);
          }}
        >
          <video ref={camera.video} muted playsInline className="w-full" />
          <Marcas tracos={tracos} suave />
          {[...validas, ...(rascunho ? [[numero, rascunho] as const] : [])].map(
            ([n, caixa], i) => (
              <div
                key={i < validas.length ? n : "rascunho"}
                style={posicao(caixa)}
                className="pointer-events-none absolute rounded-md border-2 border-dashed border-glacial bg-glacial/10"
              >
                <span className="absolute bottom-0 left-0 rounded-tr-md bg-glacial px-2 py-0.5 text-sm font-semibold text-noite">
                  Mesa {dois(n)}
                </span>
              </div>
            ),
          )}
        </div>
        {!ligada && (
          <div className="max-w-[30rem] p-8 text-center">
            <button
              type="button"
              disabled={camera.situacao === "ligando"}
              onClick={() => camera.ligar()}
              className="rounded-md bg-glacial px-6 py-3.5 font-medium text-noite transition-colors hover:bg-porcelana disabled:opacity-70"
            >
              {camera.situacao === "ligando"
                ? "Abrindo a câmera e a IA…"
                : "Ligar câmera"}
            </button>
            <p role="alert" className="mt-5 leading-relaxed empty:hidden">
              {camera.erro}
            </p>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-texto-escuro">
              A imagem é analisada neste aparelho e não é enviada nem gravada.
              Só a chegada e a saída de cada mesa vão para o seu salão.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6 border-t border-fio-claro p-5 lg:border-l lg:border-t-0">
        <div>
          <h2 className="text-xl font-medium tracking-tight">
            Marcar uma mesa
          </h2>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-texto-claro">
            Escolha a mesa e arraste na imagem para cercar a mesa com as
            cadeiras.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <select
              aria-label="Mesa"
              value={numero}
              onChange={(e) => setNumero(Number(e.target.value))}
              className={seletor}
            >
              {mesas.map((m) => (
                <option key={m.numero} value={m.numero}>
                  Mesa {dois(m.numero)}, {m.setor}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!ligada}
              onClick={() => marcar([0, 0, 1, 1])}
              className="h-11 rounded-md border border-[#7d92a8] px-3.5 text-[0.9375rem] font-medium hover:border-noite disabled:opacity-60"
            >
              Usar a imagem toda
            </button>
          </div>
        </div>

        <div>
          <h2 className="font-medium">Mesas nesta câmera</h2>
          {validas.length === 0 ? (
            <p className="mt-2 text-texto-claro">Nenhuma mesa marcada ainda</p>
          ) : (
            <ul className="mt-2 divide-y divide-fio-claro border-y border-fio-claro">
              {validas.map(([n]) => {
                const mesa = mesas.find((m) => m.numero === n);
                const suspeita = ligada && suspeitas.current.get(n);
                const quantas = pessoas.get(n) ?? 0;
                return (
                  <li
                    key={n}
                    className="grid grid-cols-[1fr_auto] gap-x-4 py-3"
                  >
                    <span className="font-medium">Mesa {dois(n)}</span>
                    <button
                      type="button"
                      aria-label={`Tirar a mesa ${n} desta câmera`}
                      onClick={() => guardar(validas.filter(([x]) => x !== n))}
                      className="text-[0.9375rem] text-texto-claro hover:text-erro"
                    >
                      Tirar
                    </button>
                    <span className="col-span-2 text-[0.9375rem] text-texto-claro">
                      {mesa && ESTADOS[mesa.estado].nome}
                      {ligada &&
                        `. ${suspeita ? (suspeita.mudanca === "chegou" ? "Alguém chegou, confirmando" : `Ninguém há ${cronometro(Math.floor((performance.now() - suspeita.desde) / 1000))}`) : quantas === 1 ? "1 pessoa" : `${quantas} pessoas`}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <p role="alert" className="mt-3 text-erro empty:hidden">
            {falhou &&
              "Uma mudança não foi salva. A câmera vai tentar de novo."}
          </p>
        </div>

        {ligada && (
          <div className="mt-auto flex flex-wrap items-center gap-3">
            {camera.cameras.length > 1 && (
              <select
                aria-label="Trocar de câmera"
                defaultValue=""
                onChange={(e) => camera.ligar(e.target.value)}
                className={seletor}
              >
                <option value="" disabled>
                  Trocar de câmera
                </option>
                {camera.cameras.map((c, i) => (
                  <option key={c.deviceId} value={c.deviceId}>
                    {c.label || `Câmera ${i + 1}`}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                camera.desligar();
                setTracos([]);
                suspeitas.current.clear();
              }}
              className="h-11 rounded-md bg-noite px-5 font-medium text-porcelana hover:bg-oceano"
            >
              Desligar câmera
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
