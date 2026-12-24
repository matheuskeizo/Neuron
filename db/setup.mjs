import { fileURLToPath } from "node:url";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { onnotice: () => {} });
// fileURLToPath: com .pathname o caminho quebra no Windows e em pastas com espaço.
await sql.file(fileURLToPath(new URL("./schema.sql", import.meta.url)));
await sql.end();
console.log("Tabelas prontas.");
