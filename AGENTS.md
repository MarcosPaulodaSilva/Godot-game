# Projeto R — instruções essenciais

RPG de ação 2D em JavaScript ES + Canvas. Código ativo: `motor/`. Repositório comum: `origin/main` de Godot-game (nome histórico).

## Contexto sob demanda

- Vá direto ao trecho e teste relevantes. Para localizar arquivos, use `node r.mjs area <tema>` (índice em [START_HERE](docs/START_HERE.md)) ou `node r.mjs busca <texto>`. Evite reler guias, históricos e saídas completas.
- Ao retomar, confira o diff e reutilize resultados ainda válidos. Em trabalho paralelo, compartilhe caminhos e conclusões curtas. Amplie a leitura para conferir dependências, cânone e riscos de regressão.
- Confira estado local e remoto antes de editar; [colaboração](docs/COLABORACAO.md) para trabalho paralelo, divergências ou worktrees. Preserve trabalho não publicado e histórico; compare versões concorrentes.

## Regras permanentes

- Codex e Claude têm igual autonomia dentro do pedido de Marcos: podem revisar/refazer código, mecânicas, interface, mapas, arte e conteúdo. Vá da investigação à implementação, testes, documentação e publicação; decida rotinas pelo pedido, cânone e evidências.
- Priorize a experiência do jogador, soluções diretas e abstrações com uso concreto ou fase futura mapeada. Pesquise precedentes próximos (projetos abertos/fontes primárias) quando pertinentes e registre referências.
- Serviços em `motor/engine/`, regras em `motor/game/`, dados em `motor/game/data/`. [Cânone](docs/world/WORLD_AND_CAST_REFERENCE.md) e [Cloud Base histórico](docs/COMPARACAO-HTML.md) (inventário/estatísticas como referência visual) só conforme a tarefa; desenvolva no motor atual.
- Node 22+. Na edição, `node r.mjs teste <nomes>` para testes focados. Antes de entregar, use `node r.mjs teste` (npm test) ou, para mapas, `node r.mjs mapas` (npm ci + teste completo + art:walk). Consulte só os erros relevantes no log indicado. Distinga automação, encontros preparados e partida manual.
- Preserve saves pessoais: teste no Laboratório ou armazenamento temporário. Mudou o formato do save? Migre em `motor/game/journey-format.js` e capture a versão anterior em `motor/tests/fixtures/saves/`. Gere executáveis/pacotes Windows só a pedido; [Jogar Projeto R.exe](tools/jogar/README.md) fica fora do Git e joga a main em `local-artifacts/jogo`, sem alterar pastas de trabalho.
- Mídia em `motor/assets/`, originais em `docs/arte/`, verificações locais em `local-artifacts/`. Atualize a documentação afetada no mesmo commit.
