# Neuron: site da Maitê

Next.js, React, TypeScript, Tailwind, Motion, Three.js (React Three Fiber) e Postgres. Requer Node 22.18+ e Docker.

```bash
npm install
cp .env.example .env.local
npm run db:up      # Postgres local na porta 5433
npm run db:setup   # cria as tabelas; rode de novo quando db/schema.sql mudar
npm run dev        # http://localhost:3000
```

`npm test`, `npm run lint` e `npm run build` verificam o projeto.

## Ler as candidaturas

```bash
docker compose exec db psql -U neuron -c "select * from candidaturas order by criado_em desc"
```

## Área do restaurante

`/cadastro` cria a conta, `/entrar` faz login e `/restaurante` é a área de cada um. `/restaurante/registro` baixa tudo em CSV. A página inicial mostra o salão com as mesas cadastradas, e a equipe marca cada etapa. Os dados e as mesas ficam em `/restaurante/cadastro`.

`/recuperar` envia o link de nova senha. Em desenvolvimento os e-mails caem em http://localhost:8026 (`npm run db:up` liga essa caixa). Ainda não há confirmação de e-mail no cadastro.

## Visão no navegador

A seção "Testar a IA" e `/restaurante/camera` rodam o EfficientDet-Lite0 (Google, Apache 2.0) com MediaPipe no aparelho da pessoa. O modelo fica em `public/visao/`; o motor é copiado de `node_modules` no `npm install`. A câmera só abre em `localhost` ou HTTPS.

## Links de divulgação

`/instagram`, `/whatsapp` e `/qr` levam a `/piloto` e gravam a origem na candidatura. Novos endereços entram em `next.config.ts`. Também funciona `/piloto?origem=qualquer-nome`.

## Publicar

Defina `DATABASE_URL` (Postgres gerenciado), `SITE_URL`, `SMTP_URL` (use `smtps://`) e `EMAIL_REMETENTE` na hospedagem e rode `db/schema.sql` nesse banco uma vez.

## Onde mexer

- `src/secoes/`: cada parte da página, com seus textos.
- `src/salao/simulacao.ts`: regras do painel. `salao3d.tsx` desenha o salão em 3D.
- `src/salao/relatorio.ts`: dados simulados e sugestões do relatório.
- `src/candidatura/`: formulário, validação e gravação.
- `src/restaurante/`: contas, sessão, dados do restaurante e registro em CSV.
- `src/marca/curvas.ts`: logos oficiais extraídos do manual. Não editar.
