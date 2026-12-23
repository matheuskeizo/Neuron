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
  plano,
  porNoite,
  SETORES,
  teto,
} from "./relatorio.ts";

test("os totais do relatório fecham entre si", () => {
  assert.equal(media(DIAS.sabado.noites.map((n) => n.clientes)), 142);
  for (const d of Object.values(DIAS))
    assert.equal(
      d.porHora.reduce((a, b) => a + b),
      media(d.noites.map((n) => n.clientes)),
    );
});

test("toda célula cabe na escala e tem média igual à das quatro noites", () => {
  for (const m of Object.keys(METRICAS) as Metrica[])
    for (const d of Object.keys(DIAS) as Dia[])
      METRICAS[m].valores[d].forEach((linha, setor) => {
        assert.equal(linha.length, HORAS.length);
        linha.forEach((v, hora) => {
          assert.ok(v > 0 && v <= teto(m));
          const noites = porNoite(m, v, { setor, hora });
          assert.equal(media(noites), v);
          assert.ok(Math.min(...noites) > 0);
        });
      });
});

test("o plano parte do pior horário, como na apresentação", () => {
  const c = piorCelula("espera", "sabado");
  assert.deepEqual([SETORES[c.setor], HORAS[c.hora]], ["Varanda", 20]);
  const [equipe, limpeza, reservas] = plano("sabado");
  assert.equal(equipe.acao, "Reforçar a equipe na varanda, das 19h às 21h");
  assert.match(equipe.motivo, /é de 10 min.*é de 5,2 min/);
  assert.match(limpeza.motivo, /Às 20h.*8 min/);
  assert.match(reservas.motivo, /92 min/);
  assert.match(plano("domingo")[0].acao, /das 18h às 20h/);
});
