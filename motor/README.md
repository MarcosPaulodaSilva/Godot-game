# Projeto R no motor JavaScript

O fundamento atual está no motor próprio trazido no ZIP de Marcos. Esta etapa trabalha o código e os testes no Node 22 ou superior. A interface, os sprites finais e a revisão visual ficam para a próxima etapa.

```powershell
cd motor
npm test
```

| Assunto | Arquivo |
|---|---|
| Sessão e comandos de simulação | game/session.js |
| Missões, fama, diálogos e desfechos | game/campaign.js |
| Estradas, portal, colisões e pontos de interação | game/regions.js e game/data/grunwald.json |
| Rotinas, navegação e poses lógicas | game/residents.js, game/routes.js e game/combat.js |
| Equipamentos | game/equipment.js e game/data/equipment.json |
| Slots e teste repetível | engine/save.js, engine/file-storage.js e game/laboratory.js |

`Session.journal()` fornece capítulo, objetivo, fama de Grünwald e Vadronia e missões disponíveis, em andamento, bloqueadas ou concluídas. `Session.step()` recebe os comandos do jogo e detecta cruzamentos em movimento. `respondToTravel()` confirma a viagem pendente. `interact()` valida a proximidade e devolve texto e escolhas para a futura tela. O Laboratório usa o mesmo estado e permite visitar pontos, mudar o horário, avançar a simulação e repetir um marco sem alterar jornadas normais.

A campanha valida a passagem da vila para a capital, a conferência com Beatrice, a entrega da primeira remessa, a obra na travessia e a decisão com Nicasia. Os testes usam posições preparadas para isolar encontros e diálogos. Cruzamentos usam movimento e o combate usa as regras da simulação. O teste de navegação verifica a possibilidade de chegar aos pontos do cenário. O smoke original executa 36 mil passos no mapa da vila.

As regiões novas têm geometria de simulação. O casamento está no desfecho narrativo da campanha. A cerimônia visível e o menu ESC dependem da interface futura. O Canvas trazido no ZIP permanece como fonte de referência para a apresentação. O fluxo histórico da Godot permanece acessível no Git.

Para estruturar o diário, a referência consultada foi o uso de estados de campanha como condição de acesso e conclusão em um RPG de ação aberto. [Documentação do QuestLog do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference#questlog).
