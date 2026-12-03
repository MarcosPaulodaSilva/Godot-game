# Cripta do Marco Partido

O portal fica ao nordeste de Grünwald. A primeira vitória sobre o Guardião entrega o broche e encerra a missão que contribui para o convite dos Morigan. O diário acompanha os encontros enquanto a jornada está na cripta.

## Rotas e encontros

| Planta | Primeiro portão | Segundo portão |
|---|---|---|
| Nave do Marco | Centro | Centro |
| Passagens da Vigília | Leste | Oeste |
| Claustro Partido | Oeste | Leste |

A semente escolhe a planta, os obstáculos e o inimigo do desvio opcional. Uma nova expedição evita repetir a última planta disponível. O desvio da primeira sala dá acesso a um baú próprio. Depois da Sentinela, o primeiro portão abre. Depois do Capitão, o segundo abre e o altar pode ser usado para descanso. O Guardião libera o relicário e a saída ao norte.

A Pedra Marcada perto da entrada dá pistas sobre os encontros sem traduzir as inscrições. O Capitão prepara uma investida em linha com direção fixa. Um passo lateral tira o jogador da faixa, e o escudo pode bloquear ou aparar. A onda do Guardião atinge uma área ao redor dele. Abaixo de metade da vida, a área cresce e o aviso fica mais curto. Recuar ou esquivar no impacto evita a onda. Entre as técnicas, os dois voltam a se mover e usar seus ataques normais.

O diário mostra o encontro atual. O motor fornece à apresentação a posição, direção, tempo restante e dimensões dos avisos. Os portões condicionados às vitórias seguem o modelo de eventos de mapa do RPG Flare. [Eventos e requisitos de mapa](https://github.com/flareteam/flare-engine/wiki/Map-Files).

## Retomada e testes

Sair pela entrada permite voltar à mesma expedição. O save preserva a planta, os encontros vencidos, os baús usados e os golpes em preparação. As expedições iniciadas antes da 0.7.2 mantêm os portões centrais até serem concluídas.

Rode `npm --prefix motor test`. Os casos de cripta verificam todas as rotas, o bloqueio dos portões, a investida, o aparo, a esquiva da onda e a retomada de um aviso ativo. A campanha automatizada vai da vila aos dois finais. Um save real da 0.7.1 manteve a posição do jogador ao carregar no portão central. A integração dos efeitos visuais e o ajuste de equilíbrio numa partida manual permanecem pendentes.

Arquivos principais [mapa e portões](../../motor/game/regions.js), [estado da expedição](../../motor/game/session.js), [combate](../../motor/game/combat.js) e [testes](../../motor/tests/crypt.mjs).
