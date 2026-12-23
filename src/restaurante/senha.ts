import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const CUSTO = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const derivar = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, falha) =>
    scrypt(senha.normalize("NFKC"), sal, 32, CUSTO, (erro, chave) =>
      erro ? falha(erro) : ok(chave),
    ),
  );

export async function guardarSenha(senha: string) {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(senha, sal)).toString("hex")}`;
}

/** Sem conta, faz o mesmo cálculo: o tempo de resposta não revela quais e-mails existem. */
export async function conferirSenha(senha: string, guardada?: string) {
  const [sal, chave] = (guardada ?? `${"0".repeat(32)}:${"0".repeat(64)}`)
    .split(":")
    .map((parte) => Buffer.from(parte, "hex"));
  const igual = timingSafeEqual(await derivar(senha, sal), chave);
  return igual && guardada !== undefined;
}
