import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DIAS,
  type Dia,
  HORAS,
  METRICAS,
  type Metrica,
  media,
  piorCelula,
  porNoite,
  SETORES,
  sugestao,
  tom,
} from "./relatorio.ts";

test("os totais do relatório fecham entre si", () => {
  assert.equal(media(DIAS.sabado.noites.map((n) => n.clientes)), 142);
  for (const d of Object.values(DIAS))
    assert.equal(
      d.porHora.reduce((a, b) => a + b),
      media(d.noites.map((n) => n.clientes)),
    );
});

test("toda célula tem tom válido e média igual à das quatro noites", () => {
  for (const m of Object.keys(METRICAS) as Metrica[])
    for (const d of Object.keys(DIAS) as Dia[])
      METRICAS[m].valores[d].forEach((linha, setor) => {
        assert.equal(linha.length, HORAS.length);
        linha.forEach((v, hora) => {
          assert.ok(tom(m, v) >= 0 && tom(m, v) <= 6);
          const noites = porNoite(m, v, { setor, hora });
          assert.equal(media(noites), v);
          assert.ok(Math.min(...noites) > 0);
        });
      });
});

test("a sugestão parte do pior horário, como na apresentação", () => {
  const c = piorCelula("espera", "sabado");
  assert.deepEqual([SETORES[c.setor], HORAS[c.hora]], ["Varanda", 20]);
  assert.match(
    sugestao("espera", "sabado", c),
    /reforçar a varanda no sábado, das 19h às 21h/,
  );
  assert.match(
    sugestao("espera", "sabado", { setor: 0, hora: 0 }),
    /Nenhum ajuste/,
  );
});
