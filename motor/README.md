# Projeto R no motor JavaScript

Para localizar código ou testes por tarefa sem carregar este guia inteiro, use o [índice seletivo](../docs/START_HERE.md#mapa-por-tarefa). Os exemplos de simulação abaixo são referências de validações anteriores.

O motor usa módulos JavaScript e Node.js 22 ou superior. A sessão em `game/session.js` conecta regras, dados, colisões e saves. A apresentação do mundo e os painéis Canvas usam esse mesmo estado. Os [mapas da vila e da capital](../docs/arte/novos-mapas/README.md) têm capturas e um teste de caminhada reproduzível.

```powershell
npm --prefix motor ci
npm --prefix motor test
npm --prefix motor run art:walk
npm --prefix motor run bench:view
npm --prefix motor run bench:frame
```

`bench:view` mede a preparação dos dados da cena. `bench:frame` inclui o desenho no Canvas. Os testes de save usam diretórios temporários. O integrador escolhe onde guardar os saves reais.

| Assunto | Arquivo |
|---|---|
| Sessão e comandos de simulação | [Regras do mundo](../docs/project-state/LOGICA-DO-MUNDO.md) e game/session.js |
| Ciclo, entrada e integração da tela | [game/runtime.js](game/runtime.js) e [guia do motor](../docs/project-state/MOTOR-E-VALIDACAO.md) |
| Serviços do motor: ciclo, câmera, colisão, cache de pinturas, texto e depuração (F1) | engine/ e [organização do motor](../docs/project-state/MOTOR-E-VALIDACAO.md#organização) |
| Missões, fama, diálogos e desfechos | game/campaign.js |
| Estradas, portal, colisões e pontos de interação | game/regions.js, game/data/districts.js e a [máscara de colisão](../docs/arte/novos-mapas/colisao/README.md) (game/data/colisao-*.json) |
| Arte de Grünwald e Vadronia | [Plantas e sprites novos](../docs/arte/novos-mapas/README.md) e game/map-art.js |
| Rotinas, navegação e poses lógicas | game/residents.js, game/routes.js e game/combat.js |
| Personagem, habilidades e equipamentos | [Guia de progressão](../docs/project-state/PERSONAGEM.md) |
| Inventário, cinto e ícones dos itens | game/menus.js, game/menu-canvas.js, game/item-art.js e art-tools/item-icons.mjs (`npm --prefix motor run art:items`) |
| Arrastar, cinto configurável, itens no chão e aviso de sobrecarga | `Session.setBelt`, `drop`, `pickUp` e `noticeLoad` em game/session.js, `Menus.place` em game/menus.js e `press`, `move` e `release` em game/menu-canvas.js |
| Ações do item, Serve para e Onde achar | `Menus.contextActions` em game/menus.js e `itemContext` em game/item-context.js |
| Painéis, comandos e áudio | game/menus.js, game/menu-canvas.js, game/controls.js e game/sound.js |
| Impacto (pausa no acerto, tremor, faíscas, números) e efeitos sintetizados | game/impact.js, `Session.cue` e art-tools/sound-effects.mjs (`npm --prefix motor run audio:prepare`) |
| Comunidade e diálogos de referência | game/community.js e game/data/reference.json |
| Slots e teste repetível | engine/save.js, engine/file-storage.js e game/laboratory.js |

`Session.journal()` fornece capítulo, objetivo, fama de Grünwald e Vadronia e missões disponíveis, em andamento, bloqueadas ou concluídas. `Session.step()` recebe os comandos do jogo e detecta cruzamentos em movimento. `respondToTravel()` confirma a viagem pendente. `interact()` valida a proximidade e devolve texto e escolhas à interface. O Laboratório usa o mesmo estado e permite visitar pontos, mudar o horário, avançar a simulação e repetir um marco sem alterar jornadas normais.

A campanha automatizada parte de uma jornada vazia e usa comandos de movimento, combate, conversa, viagem e save. Percorre a vila, vence os encontros da cripta em ordem, passa pela audiência, registra a remessa e trata da travessia. Os testes também conferem a continuidade de jornadas antigas e a aproximação opcional com Nicasia. O simulador `npm --prefix motor run playtest -- medio 1` chega à sucessão e conta as travessias da Estrada Real. O controlador usa rotas calculadas e mira automatizada. Os testes focados de combate usam posições preparadas.

A cripta abre a primeira passagem após a sentinela e a segunda após o capitão. O Guardião libera a saída ao norte. A passagem de volta à vila fica atrás da entrada durante toda a expedição. Os portões reabrem corretamente ao carregar o save. Em Grünwald, Vadronia e no salão, um ponto de espera permite pular até as 7h quando os moradores se recolhem. As sombras sobreviventes voltam ao revisitar a vila na mesma noite. A navegação continua coberta por 36 mil passos com posições iniciais reproduzíveis.

`Session.view()` retorna uma cópia de personagem, inventário, objetos próximos, diário e confirmação de viagem para a interface. A escolha do capítulo 3 tem consequência material. O abrigo recupera fôlego e a lanterna reduz a velocidade das sombras no entorno da travessia. Fechar o registro no Arquivo abre o tratado. As escolhas pessoais com Nicasia seguem por conversas opcionais. Os painéis ESC e I são desenhados pelo Canvas, com ações via controle do jogo.

Na ronda noturna, as sombras avançam para a praça mesmo com o jogador longe. Konrad intercepta, pode ficar ferido até amanhecer e pode receber ordens de seguir, esperar ou voltar ao posto. A ideia de separar a ronda do estado de companheiro também aparece nesta [discussão do Flare](https://github.com/flareteam/flare-game/discussions/993). O Canvas trazido no ZIP permanece como fonte de referência para a apresentação.

O ponto de entrada para uma tela existente é `createGameRuntime(canvas, opções)`. Em **Jogar**, uma jornada vazia mostra a abertura e uma jornada salva continua do ponto registrado. O Laboratório abre direto. Opções volta ao título. A separação entre a abertura e a ação do jogador segue a referência de cenas acionadas por evento do Flare. [Eventos de cena](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference).

Para estruturar o diário, a referência consultada foi o uso de estados de campanha como condição de acesso e conclusão em um RPG de ação aberto. [Documentação do QuestLog do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference#questlog).

O vínculo entre encontros e portões segue o mesmo princípio de eventos de mapa condicionados ao progresso, documentado pelo [Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).
