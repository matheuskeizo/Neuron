# Neuron: site da Maitê

Next.js, React, TypeScript, Tailwind, Motion, Three.js (React Three Fiber) e Postgres. Requer Node 22.18+ e Docker.

```bash
npm install
cp .env.example .env.local
npm run db:up      # Postgres local na porta 5433
npm run db:setup   # cria a tabela de candidaturas
npm run dev        # http://localhost:3000
```

`npm test`, `npm run lint` e `npm run build` verificam o projeto.

## Ler as candidaturas

```bash
docker compose exec db psql -U neuron -c "select * from candidaturas order by criado_em desc"
```

## Links de divulgação

`/instagram`, `/whatsapp` e `/qr` levam a `/piloto` e gravam a origem na candidatura. Novos endereços entram em `next.config.ts`. Também funciona `/piloto?origem=qualquer-nome`.

## Publicar

Defina `DATABASE_URL` (Postgres gerenciado) e `SITE_URL` na hospedagem e rode `db/schema.sql` nesse banco uma vez.

## Onde mexer

- `src/secoes/`: cada parte da página, com seus textos.
- `src/salao/simulacao.ts`: regras do painel. `salao3d.tsx` desenha o salão em 3D.
- `src/salao/relatorio.ts`: dados simulados e sugestões do relatório.
- `src/candidatura/`: formulário, validação e gravação.
- `src/marca/curvas.ts`: logos oficiais extraídos do manual. Não editar.

<!-- teste de commit -->
