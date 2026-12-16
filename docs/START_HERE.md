# Projeto R — encontre a área da tarefa

Este é o índice de navegação, não uma lista de leitura obrigatória. Se já sabe onde está o problema, pule o índice. As regras permanentes estão em [AGENTS.md](../AGENTS.md).

## Atalhos na raiz (Node 22+)

- `node r.mjs area cripta` mostra caminhos e testes sugeridos a partir da tabela. Sem tema, lista as áreas.
- `node r.mjs busca nearestInteraction` busca texto literal no JS/MJS rastreado, até quatro linhas por pasta. Para dados, arquivos novos ou mais resultados, use `rg` no caminho relevante.
- `node r.mjs teste crypt crypt-motion` executa apenas os testes indicados durante a edição. Para validar a entrega, `node r.mjs teste` roda a suíte completa. Para mapas, `node r.mjs mapas` já inclui instalação limpa, suíte e caminhada, nessa ordem.
- Cada etapa sobrescreve seu último log em `local-artifacts/resumos/` e devolve o código de saída. Em caso de falha, procure o erro no arquivo indicado. Os comandos npm originais continuam disponíveis.

## Roteiro mínimo

1. Confira Git (`git status -sb`, `git fetch origin`, `git rev-list --left-right --count HEAD...origin/main`). Consulte o histórico se houver divergência ou dúvida sobre a mudança.
2. Escolha uma linha da tabela. Procure primeiro o símbolo, mensagem, item ou comportamento no código/testes e depois o título no guia indicado.
3. Leia apenas a função e seus chamadores, o teste relacionado e a seção necessária. Amplie quando a correção depender de outras áreas.
4. Consulte [estado geral](project-state/PROJECT_STATE.md) só para versão, revisão transversal ou situação não esclarecida pelo guia específico; [central](CONTEXTO-DO-PROJETO.md) para histórico, fontes e decisões compartilhadas. Para trabalho paralelo, [colaboração](COLABORACAO.md).

## Mapa por tarefa

Na tabela, **G** = `motor/game/`, **E** = `motor/engine/`, **D** = `docs/project-state/`. Abra só a linha pertinente; os termos são chaves de busca, não novos arquivos.

| Área | Código inicial | Guia / termos de busca | Testes focados |
|---|---|---|---|
| Campanha, fama, missões, escolhas, cartas | G/campaign.js, G/session.js | [Campanha](project-state/CAMPANHA-E-CANONE.md): capítulo, recompensas, conferência | campaign-delivery progression |
| Inventário, comércio, baú, itens no chão, cinto | G/session.js, G/menus.js, G/menu-canvas.js, G/item-context.js | [Personagem](project-state/PERSONAGEM.md): Equipamento e carga, Manusear itens, Ações e sentido; `setBelt`, `drop`, `pickUp`, `noticeLoad`, `contextActions` | inventory handling equipment |
| Atributos, habilidades, armas, combate | G/combat.js, G/session.js | [Personagem](project-state/PERSONAGEM.md): Atributos e habilidades, Controles por equipamento | combat combat-depth |
| Interface, HUD, teclado, mouse, controle, som, teclas remapeáveis | G/runtime.js, G/menus.js, G/menu-canvas.js, G/controls.js, G/keybindings.js, G/sound.js | [Motor](project-state/MOTOR-E-VALIDACAO.md): Entrada, desenho e áudio | interface menus keybindings |
| Áudio e sensação de jogo, impacto, pausa no acerto, tremor, partículas, música e efeitos | G/impact.js, G/sound.js, G/controls.js, G/runtime.js, `Session.cue`, motor/art-tools/sound-effects.mjs, motor/tests/game-feel.mjs | [Motor](project-state/MOTOR-E-VALIDACAO.md): Som e sensação de impacto | game-feel effects |
| NPCs, Nicácia, reputação, relações e dia/noite | G/residents.js, G/routes.js, G/social.js, G/bonds.js, G/community.js | [Vida social](project-state/VIDA-SOCIAL.md): Rotinas por personagem, Ciclo do dia, Vínculos, Reações | resident-routines social living-world |
| Viagem, cura, resgate e simulação | G/session.js, G/regions.js | [Regras do mundo](project-state/LOGICA-DO-MUNDO.md): Ao viajar ou recuar, Cura e resgate, Rastreio | world-logic passages |
| Cripta, dungeon, portões, encontros | G/session.js, G/regions.js, G/combat.js, G/crypt-art.js, G/crypt-effects.js | [Cripta](project-state/CRIPTA.md): Rotas e encontros, Retomada e testes | crypt crypt-motion |
| Mapas, casas, movimento e colisão | G/data/districts.js, G/regions.js, G/map-art.js, G/data/colisao-*.json, E/ | [Mapas](arte/novos-mapas/README.md), [malha](arte/novos-mapas/colisao/README.md) | movement houses passages |
| Saves, migrações e Laboratório | E/save.js, E/file-storage.js, G/journey-format.js, G/laboratory.js, motor/tests/fixtures/saves/ | [Motor](project-state/MOTOR-E-VALIDACAO.md): Saves e cobertura dos testes | save-compat storage |
| Motor, câmera, desempenho e testes | E/, G/runtime.js, motor/tests/, motor/bench/ | [Motor](project-state/MOTOR-E-VALIDACAO.md): Organização, Desempenho; [comandos](../motor/package.json) | engine-runtime render |
| Cânone, personagens e lore | G/campaign.js, G/data/reference.json | [Mundo e elenco](world/WORLD_AND_CAST_REFERENCE.md), [Campanha](project-state/CAMPANHA-E-CANONE.md) | reference |
| Editor de cenários: chão em células, objetos, criaturas, itens e passagens sobre os mapas, o castelo e na Oficina | motor/editor/, G/scenes.js, G/scene-art.js, G/data/scene-pieces.js, G/data/cenarios/ | [Editor de cenários](arte/EDITOR-DE-CENARIOS.md): Como usar, Passagens, Onde o jogo usa cada coisa, Para quem programa | scenes |
| Arte, animações, sprites, retratos, sons e ícones | motor/assets/, G/map-art.js, G/item-art.js, motor/art-tools/ | [Mídia](../motor/assets/README.md), [originais](arte/README.md) | render animation |
| Executável Windows / atualização | tools/jogar/ | [Jogar](../tools/jogar/README.md) | — |

## Como buscar sem carregar o arquivo inteiro

No terminal da raiz, por exemplo:

```powershell
git grep -n -e noticeLoad -e contextActions -- motor/game motor/tests
git grep -n "^#" -- docs/project-state/PERSONAGEM.md
git log -5 --oneline origin/main -- motor/game/session.js
```

Use `rg -n` (se disponível), leitura por intervalo de linhas ou busca equivalente da ferramenta remota. No GitHub/Cloud, procure pelo caminho/símbolo e peça intervalos, não a árvore inteira nem todos os documentos. Se a busca não encontrar o termo, procure sinônimos, dados e chamadores; não conclua que a funcionalidade inexiste sem verificar.

## Referências opcionais

[Motor e exemplos de validação](../motor/README.md) · [Central de contexto](CONTEXTO-DO-PROJETO.md) · [Cloud Base HTML](COMPARACAO-HTML.md) · [Super Master Prompt](world/SUPER-MASTER-PROMPT.txt).

As origens [Projeto R](https://github.com/MarcosPaulodaSilva/Projeto-R) e [Vadronia Demo](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56) são históricas; o desenvolvimento ocorre aqui. Materiais locais e verificações ficam em `local-artifacts/`, ignorada pelo Git.
