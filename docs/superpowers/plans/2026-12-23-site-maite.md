# Site da Maitê: plano

**Spec:** `docs/superpowers/specs/2026-12-23-site-maite-design.md`. Execução direta, na mesma sessão.

- [x] **Simulação** `src/salao/simulacao.ts`: `avancar(mesas, agora)`, `confirmar(mesas, numero, agora)`, `pendencias(mesas, agora)`. Teste: às 19:09:47 há 6 em atendimento, 2 à espera, 1 para limpar, 3 livres; mesa 12 em 09:47.
- [x] **Candidatura** `src/candidatura/`: esquema, Server Action, SQL. Testes: dados válidos, e-mail e telefone inválidos, sem consentimento.
- [x] **Página**: abertura, painel, noite, relatório, funcionamento, piloto, rodapé, privacidade.
- [x] **Verificação**: testes, lint, build, envio real ao Postgres, telas em 390 e 1440 px, teclado e movimento reduzido.

## Pontos de atenção
- Banco fora do ar: o formulário avisa e mantém o que foi digitado.
- Mesmo restaurante enviado duas vezes: não duplica nem gera erro.
- Robô preenche o campo-isca: nada é gravado.
- Aba parada por muito tempo: a simulação continua coerente.
- Movimento reduzido: o relógio do painel começa pausado.
