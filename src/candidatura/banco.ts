import postgres from "postgres";

let conexao: postgres.Sql | undefined;

export function banco() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não definida");
  conexao ??= postgres(process.env.DATABASE_URL, {
    max: 5,
    connect_timeout: 5,
    prepare: false, // Compatível com poolers como Supabase e PgBouncer.
  });
  return conexao;
}
