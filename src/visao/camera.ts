"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { carregarVisao, detectar } from "./detector";
import type { Deteccao } from "./regras";

const ERROS: Record<string, string> = {
  NotAllowedError:
    "O navegador bloqueou a câmera. Libere o acesso nas permissões do site e tente de novo.",
  NotFoundError: "Nenhuma câmera foi encontrada neste aparelho.",
  NotReadableError:
    "Outro programa está usando a câmera. Feche-o e tente de novo.",
};

/** Liga a câmera e entrega o que a IA vê. A imagem não sai da página. */
export function useCameraComVisao(
  intervalo: number,
  aoVer: (vistos: Deteccao[], ms: number) => void,
) {
  const video = useRef<HTMLVideoElement>(null);
  const [situacao, setSituacao] = useState<"desligada" | "ligando" | "ligada">(
    "desligada",
  );
  const [erro, setErro] = useState<string>();
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const fluxo = useRef<MediaStream>(undefined);
  const pedido = useRef(0);
  const ver = useRef(aoVer);
  useEffect(() => {
    ver.current = aoVer;
  });

  const desligar = useCallback(() => {
    pedido.current++;
    for (const t of fluxo.current?.getTracks() ?? []) t.stop();
    fluxo.current = undefined;
    setSituacao("desligada");
  }, []);
  useEffect(() => desligar, [desligar]);

  const ligar = useCallback(
    async (deviceId?: string) => {
      desligar();
      const este = ++pedido.current;
      setErro(undefined);
      setSituacao("ligando");
      try {
        if (!navigator.mediaDevices)
          throw new DOMException("sem câmera", "NotFoundError");
        const novo = await navigator.mediaDevices.getUserMedia({
          video: deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: "environment", width: { ideal: 1280 } },
        });
        // A pessoa saiu da página ou desligou enquanto o navegador pedia permissão.
        if (este !== pedido.current || !video.current) {
          for (const t of novo.getTracks()) t.stop();
          return;
        }
        fluxo.current = novo;
        novo.getVideoTracks()[0].onended = () => {
          desligar();
          setErro("A câmera foi desconectada.");
        };
        video.current.srcObject = novo;
        await video.current.play();
        await carregarVisao();
        if (este !== pedido.current) return;
        const todos = await navigator.mediaDevices.enumerateDevices();
        setCameras(todos.filter((d) => d.kind === "videoinput"));
        setSituacao("ligada");
      } catch (e) {
        if (este !== pedido.current) return;
        console.error("Câmera:", e);
        desligar();
        setErro(
          ERROS[e instanceof Error ? e.name : ""] ??
            "A câmera ou a IA não abriu. Confira a conexão e tente de novo.",
        );
      }
    },
    [desligar],
  );

  useEffect(() => {
    if (situacao !== "ligada") return;
    let ativo = true;
    let espera: ReturnType<typeof setTimeout>;
    const ler = async () => {
      const ia = await carregarVisao();
      if (!ativo) return;
      if (video.current && video.current.readyState >= 2) {
        const { vistos, ms } = detectar(ia, video.current, false);
        ver.current(vistos, ms);
      }
      espera = setTimeout(ler, intervalo);
    };
    ler();
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [situacao, intervalo]);

  return { video, situacao, erro, cameras, ligar, desligar };
}
