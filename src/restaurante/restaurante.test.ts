import assert from "node:assert/strict";
import { test } from "node:test";
import { cnpjValido, dados, faixaDeMesas } from "./esquema.ts";
import { montarRegistro } from "./registro.ts";
import { conferirSenha, guardarSenha } from "./senha.ts";

test("CNPJ numérico e alfanumérico", () => {
  assert.ok(cnpjValido("11222333000181"));
  assert.ok(cnpjValido("12ABC34501DE35"));
  assert.ok(!cnpjValido("11222333000182"));
  assert.ok(!cnpjValido("00000000000000"));
});

test("dados opcionais podem ficar vazios", () => {
  const vazios = { telefone: "", cnpj: "", endereco: "", cidade: "" };
  const base = {
    nome: "Cantina",
    responsavel: "Ana",
    horario: "",
    cameras: "",
    limite: "10",
  };
  assert.ok(dados.safeParse({ ...base, ...vazios }).success);
  const { cameras: _, ...semCameras } = base;
  assert.equal(dados.parse({ ...semCameras, ...vazios }).cameras, "");
  assert.ok(!dados.safeParse({ ...base, ...vazios, cnpj: "123" }).success);
  // CNPJ de teste, com dígitos que não conferem, pode ser salvo.
  assert.ok(
    dados.safeParse({ ...base, ...vazios, cnpj: "12.345.678/0001-00" }).success,
  );
  assert.ok(!dados.safeParse({ ...base, ...vazios, telefone: "98" }).success);
});

test("faixa de mesas", () => {
  const faixa = { de: "3", ate: "", setor: "Varanda", lugares: "4" };
  assert.equal(faixaDeMesas.parse(faixa).ate, 3);
  assert.equal(faixaDeMesas.parse({ ...faixa, ate: "12" }).ate, 12);
  for (const erro of [
    { ate: "2" },
    { de: "" },
    { ate: "1000" },
    { lugares: "0" },
  ])
    assert.ok(!faixaDeMesas.safeParse({ ...faixa, ...erro }).success);
});

test("senha confere só com a original", async () => {
  const guardada = await guardarSenha("mesa posta às 19h");
  assert.ok(!guardada.includes("mesa"));
  assert.ok(await conferirSenha("mesa posta às 19h", guardada));
  assert.ok(!(await conferirSenha("mesa posta às 20h", guardada)));
  assert.ok(!(await conferirSenha("qualquer uma")));
});

test("registro escapa aspas e fórmulas", () => {
  const r = {
    id: "1",
    email: "ana@cantina.com.br",
    nome: 'Cantina "da Ana"; centro',
    responsavel: "=1+1",
    telefone: "11987654321",
    cnpj: "11222333000181",
    endereco: "",
    cidade: "",
    horario: "",
    cameras: "Sim",
    limite: 10,
  };
  const csv = montarRegistro(
    r,
    [{ numero: 7, setor: "Varanda", lugares: 4, estado: "livre", desde: 0 }],
    [
      {
        numero: 7,
        estado: "espera",
        fonte: "camera",
        inicio: new Date("2026-12-23T21:00:00Z"),
        fim: new Date("2026-12-23T21:04:30Z"),
      },
    ],
    new Date("2026-12-23T22:00:00Z"),
  );
  assert.ok(csv.startsWith('\uFEFF"Restaurante";"Cantina ""da Ana""; centro"'));
  assert.ok(csv.includes(`"Responsável";"'=1+1"`));
  assert.ok(csv.includes('"CNPJ";"11.222.333/0001-81"'));
  assert.ok(csv.includes('"7";"Varanda";"4"'));
  assert.ok(csv.includes("23/12/2026, 19:00:00"));
  assert.ok(
    csv.includes(
      '"7";"Espera sem atendimento marcado";"23/12/2026, 18:00:00";"23/12/2026, 18:04:30";"4,5";"Câmera"',
    ),
  );
});
