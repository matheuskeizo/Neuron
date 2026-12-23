import assert from "node:assert/strict";
import { test } from "node:test";
import {
  avancar,
  confirmar,
  cronometro,
  eventos,
  MESAS_INICIAIS,
  pendencias,
  relogio,
} from "./simulacao.ts";

const conta = (mesas: typeof MESAS_INICIAIS, estado: string) =>
  mesas.filter((m) => m.estado === estado).length;

test("cronômetro passa para horas e dias", () => {
  assert.equal(cronometro(3599), "59:59");
  assert.equal(cronometro(3900), "1h05");
  assert.equal(cronometro(3 * 86400 + 5), "3 d");
});

test("às 19:09:47 o salão bate com a apresentação", () => {
  const agora = 167;
  const mesas = avancar(MESAS_INICIAIS, agora);
  assert.equal(relogio(agora), "19:09:47");
  assert.equal(conta(mesas, "atendimento"), 6);
  assert.equal(conta(mesas, "espera"), 2);
  assert.equal(conta(mesas, "limpar"), 1);
  assert.equal(conta(mesas, "livre"), 3);
  const fila = pendencias(mesas, agora);
  assert.deepEqual(
    fila.map((p) => [p.numero, cronometro(p.tempo), p.alerta]),
    [
      [12, "09:47", true],
      [4, "04:12", false],
      [7, "03:18", false],
    ],
  );
  assert.equal(fila[0].resta, 13);
});

test("confirmar registra o tempo e só vale para ações da equipe", () => {
  const mesas = confirmar(avancar(MESAS_INICIAIS, 167), 12, 167);
  const m12 = mesas[11];
  assert.equal(m12.estado, "atendimento");
  assert.equal(m12.ultimos.espera, 587);
  assert.equal(confirmar(mesas, 12, 170)[11], m12);
});

test("um salto longo equivale a avançar aos poucos", () => {
  let aosPoucos = MESAS_INICIAIS;
  for (let t = 0; t <= 20000; t += 50) aosPoucos = avancar(aosPoucos, t);
  assert.deepEqual(avancar(MESAS_INICIAIS, 20000), aosPoucos);
});

test("o relógio vira o dia", () => {
  assert.equal(relogio(5 * 3600), "00:07:00");
});

test("eventos descreve só o que mudou, com a fonte", () => {
  const antes = avancar(MESAS_INICIAIS, 167);
  assert.deepEqual(eventos(antes, avancar(antes, 168)), []);
  const [e, ...resto] = eventos(antes, confirmar(antes, 12, 168));
  assert.equal(resto.length, 0);
  assert.deepEqual(
    [e.numero, e.quando, e.texto, e.fonte],
    [12, 168, "teve o primeiro atendimento", "Equipe"],
  );
});

test("o limite escolhido muda quem entra em alerta", () => {
  const mesas = avancar(MESAS_INICIAIS, 167);
  const alertas = (limite: number) =>
    pendencias(mesas, 167, limite * 60)
      .filter((p) => p.alerta)
      .map((p) => p.numero);
  assert.deepEqual(alertas(5), [12, 7]);
  assert.deepEqual(alertas(15), []);
});
