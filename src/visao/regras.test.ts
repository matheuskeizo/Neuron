import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type Caixa,
  contarPorArea,
  type Deteccao,
  observar,
  rastrear,
  type Suspeita,
  semRepetir,
} from "./regras.ts";

const pessoa = (caixa: Caixa, certeza = 0.8): Deteccao => ({
  tipo: "Pessoa",
  caixa,
  certeza,
});

test("a mesma pessoa mantém a marca entre quadros e some depois", () => {
  const a = rastrear([], [pessoa([0.1, 0.1, 0.3, 0.5])], 0);
  const b = rastrear(a, [pessoa([0.12, 0.1, 0.32, 0.5])], 100);
  assert.equal(b.length, 1);
  assert.equal(b[0].id, a[0].id);
  assert.equal(rastrear(b, [], 500).length, 1);
  assert.equal(rastrear(b, [], 900).length, 0);
});

test("recortes não duplicam nem juntam vizinhos", () => {
  const vistos = [
    pessoa([0.1, 0.1, 0.3, 0.6], 0.9),
    pessoa([0.11, 0.12, 0.29, 0.4], 0.5),
    pessoa([0.32, 0.1, 0.5, 0.6], 0.6),
  ];
  assert.equal(semRepetir(vistos).length, 2);
});

test("cada pessoa conta em uma única mesa", () => {
  const areas: [number, Caixa][] = [
    [4, [0, 0, 0.5, 1]],
    [12, [0.45, 0, 1, 1]],
  ];
  const total = contarPorArea(areas, [
    [0.1, 0.2, 0.2, 0.6],
    [0.4, 0.2, 0.6, 0.6],
  ]);
  assert.deepEqual(
    [...total],
    [
      [4, 1],
      [12, 1],
    ],
  );
});

test("passar ao lado não ocupa a mesa; ficar 8 s ocupa", () => {
  let s: Suspeita | undefined;
  const ler = (n: number, t: number) => {
    const r = observar("livre", n, s, t);
    s = r.suspeita;
    return r.confirmou;
  };
  assert.ok(!ler(1, 0));
  assert.ok(!ler(1, 5000));
  assert.ok(!ler(0, 6000));
  assert.ok(!ler(2, 7000));
  assert.ok(!ler(2, 14000));
  assert.ok(ler(2, 15000));
});

test("a saída pede 30 s sem ninguém, e a limpeza fica com a equipe", () => {
  const s: Suspeita = { mudanca: "saiu", desde: 0 };
  assert.ok(!observar("atendimento", 0, s, 29000).confirmou);
  assert.ok(observar("atendimento", 0, s, 30000).confirmou);
  assert.ok(!observar("limpar", 0, undefined, 99000).confirmou);
  assert.ok(!observar("limpar", 2, undefined, 99000).confirmou);
});
