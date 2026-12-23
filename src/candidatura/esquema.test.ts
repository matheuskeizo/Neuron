import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { candidatura } from "./esquema.ts";

const valida = {
  nome: "Ana Souza",
  restaurante: "Cantina da Ana",
  cidade: "São Paulo",
  email: " Ana@Cantina.com.br ",
  whatsapp: "(11) 98765-4321",
  mesas: "16 a 30",
  cameras: "Sim",
  aceite: "on",
};

test("normaliza e-mail e telefone", () => {
  const r = candidatura.parse(valida);
  assert.equal(r.email, "ana@cantina.com.br");
  assert.equal(r.whatsapp, "11987654321");
});

test("aponta cada campo inválido", () => {
  const r = candidatura.safeParse({
    ...valida,
    nome: "  ",
    email: "ana@",
    whatsapp: "98765",
    mesas: "mil",
    aceite: null,
  });
  assert.ok(!r.success);
  assert.deepEqual(Object.keys(z.flattenError(r.error).fieldErrors).sort(), [
    "aceite",
    "email",
    "mesas",
    "nome",
    "whatsapp",
  ]);
});

test("origem desconhecida vira site e não barra o envio", () => {
  const origem = (o?: string) =>
    candidatura.parse({ ...valida, origem: o }).origem;
  assert.equal(origem("instagram"), "instagram");
  assert.equal(origem("<script>"), "site");
  assert.equal(origem(), "site");
});
