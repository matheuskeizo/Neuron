import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type Celula,
  caminhoCliente,
  caminhoGarcom,
  centro,
  frente,
  organizar,
  type Ponto,
  porta,
  portaCabe,
  type Sala,
  salaPadrao,
} from "./planta.ts";

const LADOS = ["esquerda", "direita", "fundo", "frente"] as const;

/** O caminho cruza o tampo de alguma mesa? */
function cruza(s: Sala, caminho: Ponto[]) {
  for (let i = 1; i < caminho.length; i++)
    for (let t = 0; t <= 1; t += 0.02) {
      const x = caminho[i - 1][0] + (caminho[i][0] - caminho[i - 1][0]) * t;
      const z = caminho[i - 1][1] + (caminho[i][1] - caminho[i - 1][1]) * t;
      for (let c = 0; c < s.colunas; c++)
        for (let l = 0; l < s.linhas; l++) {
          const [mx, mz] = centro(s, [c, l]);
          if (Math.abs(x - mx) < 0.875 && Math.abs(z - mz) < 0.525) return true;
        }
    }
  return false;
}

test("clientes entram pela porta e ninguém atravessa mesas", () => {
  for (const portaLado of LADOS)
    for (let portaPos = 0; portaPos <= 5; portaPos++) {
      const s: Sala = { colunas: 5, linhas: 3, portaLado, portaPos };
      if (!portaCabe(s)) continue;
      for (let c = 0; c < 5; c++)
        for (let l = 0; l < 3; l++) {
          for (const lado of [1, -1] as const) {
            const caminho = caminhoCliente(s, [c, l], lado);
            assert.deepEqual(caminho[0], porta(s).fora);
            assert.ok(
              !cruza(s, caminho),
              `${portaLado} ${portaPos}: ${c},${l}`,
            );
          }
          const de = frente(s, [0, 0]);
          assert.ok(
            !cruza(s, [de, ...caminhoGarcom(s, de, frente(s, [c, l]))]),
          );
        }
    }
});

test("organizar mantém os lugares válidos e nunca repete uma casa", () => {
  const s = salaPadrao(4);
  const casas = organizar(
    [
      {},
      { coluna: 0, linha: 0 },
      { coluna: 0, linha: 0 },
      { coluna: 9, linha: 0 },
      { coluna: 3, linha: 2 },
    ],
    s,
  );
  assert.deepEqual(casas[1], [0, 0] satisfies Celula);
  assert.deepEqual(casas[4], [3, 2] satisfies Celula);
  assert.equal(new Set(casas.map(String)).size, 5);
});

test("a sala padrão comporta até 30 mesas", () => {
  for (let n = 0; n <= 30; n++) {
    const s = salaPadrao(n);
    assert.ok(s.colunas * s.linhas >= n && s.linhas <= 5 && portaCabe(s));
  }
});
