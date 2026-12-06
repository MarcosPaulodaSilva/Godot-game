# Projeto R — instruções essenciais

RPG de ação 2D em JavaScript ES + Canvas. Código ativo: `motor/`. Repositório comum: `origin/main` de Godot-game (nome histórico).

## Contexto sob demanda

- Leia este arquivo e use [START_HERE](docs/START_HERE.md) para escolher somente a área da tarefa. Se já conhece o caminho, vá direto ao código e ao teste. Não leia a central, o estado geral, o histórico ou documentos longos por padrão.
- Busque símbolos, títulos e termos antes de abrir arquivos; leia o trecho relevante e seus contratos/testes. Amplie a busca quando houver dependências, dúvidas de cânone ou risco de regressão. Não economize contexto necessário à correção.
- Confira estado local e remoto antes de editar; [colaboração](docs/COLABORACAO.md) para trabalho paralelo, divergências ou worktrees. Preserve trabalho não publicado e histórico; compare versões concorrentes.

## Regras permanentes

- Codex e Claude têm igual autonomia dentro do pedido de Marcos: podem revisar/refazer código, mecânicas, interface, mapas, arte e conteúdo. Vá da investigação à implementação, testes, documentação e publicação; decida rotinas pelo pedido, cânone e evidências.
- Priorize a experiência do jogador, soluções diretas e abstrações com uso concreto ou fase futura mapeada. Pesquise precedentes próximos (projetos abertos/fontes primárias) quando pertinentes e registre referências.
- Serviços em `motor/engine/`, regras em `motor/game/`, dados em `motor/game/data/`. [Cânone](docs/world/WORLD_AND_CAST_REFERENCE.md) e [Cloud Base histórico](docs/COMPARACAO-HTML.md) (inventário/estatísticas como referência visual) só conforme a tarefa; desenvolva no motor atual.
- Node >=22: `npm --prefix motor test`; mapas: também `npm --prefix motor ci` e `npm --prefix motor run art:walk`. Distinga automação, encontros preparados e partida manual.
- Preserve saves pessoais: teste no Laboratório ou armazenamento temporário. Mudou o formato do save? Migre em `motor/game/journey-format.js` e capture a versão anterior em `motor/tests/fixtures/saves/`. Gere executáveis/pacotes Windows só a pedido; [Jogar Projeto R.exe](tools/jogar/README.md) fica fora do Git e joga a main em `local-artifacts/jogo`, sem alterar pastas de trabalho.
- Mídia em `motor/assets/`, originais em `docs/arte/`, verificações locais em `local-artifacts/`. Atualize a documentação afetada no mesmo commit.
