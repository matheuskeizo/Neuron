import type { ObjectDetector } from "@mediapipe/tasks-vision";
import { type Caixa, type Deteccao, semRepetir, TIPOS } from "./regras";

let carregando: Promise<ObjectDetector> | undefined;

/** Baixa a IA uma vez, só quando alguém pede. */
export function carregarVisao() {
  carregando ??= import("@mediapipe/tasks-vision")
    .then(async ({ FilesetResolver, ObjectDetector }) =>
      ObjectDetector.createFromOptions(
        await FilesetResolver.forVisionTasks("/visao"),
        {
          baseOptions: {
            modelAssetPath: "/visao/efficientdet_lite0.tflite",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          scoreThreshold: 0.2,
          maxResults: 40,
          categoryAllowlist: Object.keys(TIPOS),
        },
      ),
    )
    .catch((erro) => {
      carregando = undefined;
      throw erro;
    });
  return carregando;
}

type Fonte = HTMLImageElement | HTMLVideoElement;
const INTEIRA: Caixa = [0, 0, 1, 1];
// Quadrantes com folga: o modelo reduz a imagem, e de perto ele acha gente pequena.
const RECORTES: Caixa[] = [
  INTEIRA,
  [0, 0, 0.6, 0.6],
  [0.4, 0, 1, 0.6],
  [0, 0.4, 0.6, 1],
  [0.4, 0.4, 1, 1],
];

let quadro: HTMLCanvasElement | undefined;
let ultimo = 0;

function lerRecorte(ia: ObjectDetector, fonte: Fonte, recorte: Caixa) {
  const [w, h] =
    fonte instanceof HTMLVideoElement
      ? [fonte.videoWidth, fonte.videoHeight]
      : [fonte.naturalWidth, fonte.naturalHeight];
  const [x0, y0] = recorte;
  const [lw, lh] = [recorte[2] - x0, recorte[3] - y0];
  quadro ??= document.createElement("canvas");
  const escala = Math.min(1, 640 / Math.max(lw * w, lh * h));
  quadro.width = Math.round(lw * w * escala);
  quadro.height = Math.round(lh * h * escala);
  quadro
    .getContext("2d", { willReadFrequently: true })
    ?.drawImage(
      fonte,
      x0 * w,
      y0 * h,
      lw * w,
      lh * h,
      0,
      0,
      quadro.width,
      quadro.height,
    );
  // O detector exige horários sempre crescentes.
  ultimo = Math.max(ultimo + 1, performance.now());
  return ia
    .detectForVideo(quadro, ultimo)
    .detections.flatMap((d): Deteccao[] => {
      const c = d.categories[0];
      const b = d.boundingBox;
      if (!b || !quadro) return [];
      const x = (v: number) =>
        x0 + Math.min(1, Math.max(0, v / (quadro?.width ?? 1))) * lw;
      const y = (v: number) =>
        y0 + Math.min(1, Math.max(0, v / (quadro?.height ?? 1))) * lh;
      return [
        {
          tipo: TIPOS[c.categoryName],
          certeza: c.score,
          caixa: [
            x(b.originX),
            y(b.originY),
            x(b.originX + b.width),
            y(b.originY + b.height),
          ],
        },
      ];
    });
}

export function detectar(ia: ObjectDetector, fonte: Fonte, detalhar: boolean) {
  const inicio = performance.now();
  const vistos = semRepetir(
    (detalhar ? RECORTES : [INTEIRA]).flatMap((r) => lerRecorte(ia, fonte, r)),
  );
  return { vistos, ms: Math.round(performance.now() - inicio) };
}
