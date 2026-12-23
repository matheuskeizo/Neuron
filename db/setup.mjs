import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { onnotice: () => {} });
await sql.file(new URL("./schema.sql", import.meta.url).pathname);
await sql.end();
console.log("Tabela de candidaturas pronta.");
