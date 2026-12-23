// Copia o motor da IA para o próprio site: nada é baixado de terceiros.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/visao", { recursive: true });
for (const arquivo of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"])
  copyFileSync(
    `node_modules/@mediapipe/tasks-vision/wasm/${arquivo}`,
    `public/visao/${arquivo}`,
  );
