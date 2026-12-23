# Site da Maitê: desenho aprovado

**Intenção.** Conseguir os primeiros restaurantes para o piloto da Maitê, a IA da Neuron para restaurantes. Público: donos e gestores. Ação principal: candidatar o restaurante ao piloto.

**Limites.** O produto ainda não foi validado em campo. O site não promete precisão, resultado nem cliente. Telas e números são identificados como simulação.

**Página, em ordem.** Abertura; painel interativo com 12 mesas; uma noite na mesa 12, guiada pela rolagem; relatório mensal; como funciona e privacidade; piloto, equipe e formulário. Página separada de privacidade.

**Marca.** Azul-noite #020A17, azul glacial #AAD6FA, branco porcelana #FEFDFB, azul oceano #174F83. Inter, com números tabulares nos cronômetros. Logos em curvas originais, sem efeitos. Voz: mesa, tempo e próxima ação, nunca culpa.

**Ideia visual.** A foto da abertura aparece como a Maitê a lê: mesas contornadas, com estado e tempo. O resto da página fica quieto.

**Fora desta versão.** Login, pagamento, painel real, leitura das câmeras, aviso por e-mail.

## Caminhos considerados
- **Piloto (escolhido):** combina com a fase do produto e traz parceiros de validação.
- **Demonstração agendada:** exige algo funcionando para mostrar.
- **Contratação:** exige preço e produto pronto.

## Construção
Next.js, React, TypeScript, Tailwind e Motion. Uma Server Action valida com Zod e grava em Postgres; campo-isca e teto por hora contra spam.

## Revisão de 23/12/2026
O retorno foi que "Da câmera ao aviso" parecia feita por IA e que painel e relatório estavam básicos.
- Painel: salão em 3D (Three.js), com a planta como alternativa e padrão no celular.
- Da câmera ao aviso: uma cena guiada pela rolagem, da foto à planta, que termina numa pergunta.
- Relatório: exploração por dia, indicador, setor e horário.
- `/piloto`: landing page de conversão. O formulário saiu da página principal; os botões levam até ela.
