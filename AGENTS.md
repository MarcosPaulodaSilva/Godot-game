# Instruções do Projeto R

Projeto R é um RPG de ação 2D desenvolvido em JavaScript com módulos ES e Canvas. O projeto ativo fica em `motor/`. Comece pelo [guia de arquivos](docs/START_HERE.md) e pelo [estado atual](docs/project-state/PROJECT_STATE.md).

## Autonomia de Codex e Claude

- Os dois têm a mesma autonomia dentro do pedido de Marcos. Qualquer um pode revisar, corrigir, substituir ou refazer código, mecânicas, interface, mapas, arte e conteúdo quando isso melhorar a experiência. Alterações anteriores dos dois agentes podem ser debatidas e substituídas.
- Avance da investigação à implementação, aos testes, à documentação e à publicação no GitHub. Resolva escolhas de implementação pelo pedido, pelo cânone e pelas evidências do jogo, com liberdade para tomar decisões de rotina.
- Confira o estado local e o GitHub antes de editar ou integrar. Se outro agente mudou os mesmos arquivos, leia as duas versões e decida o que integrar ou substituir. Preserve trabalho ainda em edição e o histórico Git. Use o [guia de colaboração](docs/COLABORACAO.md) quando houver trabalho em paralelo.

## Desenvolvimento e validação

- Interprete o pedido pela experiência do jogador. Prefira soluções diretas e só adicione abstrações para uma necessidade concreta ou para uma fase futura explicitamente mapeada.
- Pesquise precedentes próximos da mecânica ou experiência, priorizando projetos abertos e fontes primárias. Avalie os efeitos no contexto do jogo e registre as referências que orientaram decisões.
- Use `motor/engine/` para serviços, `motor/game/` para regras e `motor/game/data/` para dados. Use o [mundo e elenco](docs/world/WORLD_AND_CAST_REFERENCE.md) como índice narrativo. O [Cloud Base](docs/COMPARACAO-HTML.md) é referência histórica, com o layout de inventário e estatísticas como referência visual. Desenvolva no motor JavaScript com Canvas.
- Use Node.js 22 ou superior. Rode `npm --prefix motor test`. Para mapas, use também `npm --prefix motor ci` e `npm --prefix motor run art:walk`. Declare quando a validação usou automação, encontros preparados ou uma partida manual.
- Preserve os slots pessoais. Use o Laboratório ou armazenamento temporário para testes. Gere executáveis e pacotes Windows somente mediante pedido explícito de Marcos. Marcos pediu o `Jogar Projeto R.exe`, gerado por [tools/jogar](tools/jogar/README.md) e mantido fora do Git. Ele joga o `main` do GitHub a partir de uma cópia própria em `local-artifacts/jogo` e nunca altera a pasta de trabalho.
- Guarde mídia do jogo em `motor/assets/`, originais em `docs/arte/` e verificações locais em `local-artifacts/`. Atualize a documentação afetada no mesmo commit da mudança.
