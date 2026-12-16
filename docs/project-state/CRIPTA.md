# Cripta do Marco Partido

Na 0.10.136, a indicação de interação mostra quando a guarda bloqueia o acesso, quando é possível saquear e quando o baú está vazio. O relicário continua examinável após o saque. O altar guarda a carga se vida e fôlego estiverem completos, inclusive se o fôlego voltar enquanto a confirmação está aberta. Se faltar apenas fôlego, a opção indica essa recuperação.

O portal fica na ruína ao nordeste de Grünwald. A luz rúnica pulsa dentro do arco e ilumina a soleira. Andar até o vão pela trilha pede confirmação de entrada por toda a largura transitável. Ao cancelar, o jogador fica diante da soleira. A primeira vitória sobre o Guardião Sem Nome entrega o fecho e o fragmento único e encerra a missão que contribui para o convite dos Morigan. O diário acompanha os encontros enquanto a jornada está na cripta. [Portal na câmera de jogo](../arte/novos-mapas/crypt-portal-in-game.png).

## Câmaras separadas (0.10.96)

Desde a 0.10.96 a cripta não é mais uma sala só dividida por portões. São cinco mapas pequenos, cada um com muralhas próprias, e a câmera fica presa na câmara onde o herói está. O chefe da próxima sala só aparece depois de atravessar a porta, com o escurecer de sempre e o nome da câmara no meio da tela. Entre uma câmara e outra não há pergunta de viagem.

| Câmara | Tamanho | Quem está lá | Portas |
|---|---|---|---|
| Escadaria do Marco | 760 × 460 | Estilhaço e Fagulha, inscrições | Escada para a vila (fechada durante a expedição) · porta norte |
| Salão da Sentinela | 880 × 540 | Sentinela dos Glifos, Estilhaço, Baú da Sentinela | Grade principal (abre com a Sentinela) · arco do ossuário (livre) · escada de volta |
| Ossuário do Desvio | 680 × 420 | criatura do desvio, Baú do desvio | escada de volta ao Salão |
| Galeria do Colosso | 900 × 540 | Colosso de Basalto, Fagulha, altar | Grade (abre com o Colosso) · escada de volta |
| Nave do Guardião | 840 × 600 | Guardião Sem Nome, Estilhaço, Fagulha, relicário | Saída norte para a vila (abre com o Guardião) · escada de volta |

Quem desce numa expedição só sai depois de derrotar o Guardião, pela saída norte ou pela escada da entrada. Até lá a grade da escada aparece fechada e o HUD explica por quê; o portal de Grünwald avisa antes de entrar. Cair numa luta continua levando à vila (resgate). As câmaras guardam as criaturas como o herói as deixou: voltar uma câmara e retornar encontra o inimigo ferido no mesmo lugar (ele recupera um pouco enquanto ninguém luta, pela regra de volta ao posto).

Dados em [crypt-chambers.js](../../motor/game/data/crypt-chambers.js) (coordenadas locais); `regions.js` transforma em coordenadas globais (`cryptChamberRect`, `cryptDoors`, `cryptPerimeter`, `cryptWay`). As câmaras ficam afastadas no plano da cripta, com rocha entre elas, então posições salvas continuam globais. O chão de cada câmara é `terrain/crypt-<n>.png`, gerado por `art-tools/crypt-terrain.py`. Um save feito na cripta antiga continua: a expedição mantém semente, vitórias e baús, e o herói volta na câmara do próximo encontro (`readJourney`). [Câmaras no jogo](../arte/cripta-camaras-0.10.96.jpg).

## Luz e peças das câmaras (0.10.100)

A câmara fica escura e a luz vem do herói, dos braseiros, das velas, das tochas da parede norte (`cryptSconces`), das portas, das criaturas rúnicas, das esferas e dos itens no chão (`crypt-light.js`). Os blocos de obstáculo de cada planta (`obstacles` em `data/crypt-chambers.js`) são desenhados conforme a forma (`obstacleShape`): alto vira coluna, baixo e curto vira túmulo, comprido continua muro. A colisão é a mesma. O chão ganha detalhes fixos por câmara (`drawCryptDecor`).

## Rotas e encontros

| Planta | Grade da Sentinela | Grade do Colosso | Arco do ossuário |
|---|---|---|---|
| Nave do Marco | Centro | Centro | Oeste |
| Passagens da Vigília | Leste | Oeste | Oeste |
| Claustro Partido | Oeste | Leste | Leste |

A semente escolhe a planta, os blocos de cada câmara e a criatura do desvio opcional. O ossuário do desvio tem um baú próprio. As novas expedições têm dez inimigos distribuídos entre as salas e o desvio. Estilhaços Despertos avançam de perto, e Fagulhas Rúnicas atacam à distância e recuam quando o herói chega perto. Desde a 0.10.45, o Estilhaço tem 34 PV e a Fagulha 30, e nenhum dos dois cai com um único golpe da espada inicial melhorada. A cada nova expedição, a cripta desperta um pouco mais: vida e dano dos inimigos crescem 12% por retorno, até 48% a partir da quinta expedição. A primeira expedição continua igual. Os corpos do Guardião, do Colosso e da Sentinela têm o tamanho do desenho, recebem golpes por todo o contorno e não podem ser atravessados. [Corpo, alcance e contato](PERSONAGEM.md#corpo-alcance-e-contato).

O piso, as marcas esculpidas e os braseiros distinguem a antecâmara, a galeria e a sala do Guardião. Cada porta usa a posição calculada para a planta atual. Um selo fechado mostra a grade de ferro com a runa da câmara, enquanto o aberto revela a soleira de pedra e os dentes da grade erguida (desde a 0.10.83). Desde a 0.10.46, paredes e blocos mostram tampo, face e sombra para não serem confundidos com piso, e o desgaste de cada câmara fica rente ao chão, sem parecer obstáculo. [Antes e depois](../arte/novos-mapas/revisao-arte-0.10.46.jpg). Baús, inscrições, altar e braseiros têm base sólida e espaço para interagir ao lado. A montagem visual usa a mesma geometria da colisão, seguindo a relação entre terreno e passagem das referências de mapa do Flare. [Três plantas antes e depois de abrir a primeira porta](../arte/novos-mapas/crypt-interiors-in-game.jpg) · [Camadas e colisão no Flare](https://github.com/flareteam/flare-engine/wiki/Creating-a-Map-in-Tiled).

Desde a 0.10.81 o chão e as muralhas são gerados com relevo por `motor/art-tools/crypt-terrain.py`. O contorno tem muralha que bloqueia o corpo (`cryptPerimeter` em `regions.js`): 20 unidades nas laterais, 43 ao norte (com a porta do Guardião livre) e 28 ao sul (com a escada livre). As divisórias e os blocos de cada planta usam as texturas de `terrain/crypt-wall.png` cortadas na posição do bloco (`drawCryptMasonry`).

| Encontro | Comportamento |
|---|---|
| Sentinela dos Glifos | Anéis de pedra flutuando ao redor de um núcleo que dispara um leque de orbes. A vitória abre o primeiro portão. |
| Colosso de Basalto | Braços rúnicos que preparam uma investida em linha. Saia de lado, bloqueie ou apare. A vitória abre o segundo portão e libera o altar. |
| Guardião Sem Nome | Máscara fendida e fragmentos suspensos. Na segunda fase, alterna uma onda mais ampla com duas runas de chão em sequência. A vitória libera o relicário e a saída ao norte. |

A Pedra Marcada dá pistas sobre os encontros sem traduzir as inscrições. Cada runa marca um local fixo antes de explodir. Saia do círculo e observe onde a segunda marca aparece. Konrad tenta sair da área antes do impacto. O Fragmento do Guardião fica reservado à história após a primeira vitória.

O diário mostra o encontro atual. O motor fornece à apresentação os cinco sprites novos, os pontos de vida dos inimigos e a geometria dos avisos em preparação. Os portões condicionados às vitórias seguem o modelo de eventos de mapa do RPG Flare. [Eventos e requisitos de mapa](https://github.com/flareteam/flare-engine/wiki/Map-Files).

## Quedas acalmam a cripta

Cada expedição desperta a cripta um pouco mais (12% de vida e dano por expedição, até +48%), e a expedição que leva o Fragmento ao relicário vem no despertar máximo. Desde a 0.10.66, cada queda na mesma expedição acalma a cripta um passo (12% a menos), até o despertar da primeira expedição; o HUD avisa ("A cripta se acalma um pouco depois da sua queda"). A contagem fica em `campaign.expedition.falls`, campo opcional, e uma expedição nova começa sem quedas. Antes, um jogador que não comprava equipamento nem distribuía pontos podia cair sem fim diante do Guardião do Capítulo 4: na partida simulada `ruim 2 noshop cripta sempontos`, foram 13 resgates e a partida desistiu; agora termina o Capítulo 5 com 6. Quem vence de primeira não vê diferença.

## Retomada e testes

Até a 0.10.94, sair pela entrada no meio da expedição era permitido; desde a 0.10.96 a escada só abre depois do Guardião. Sair (pela escada ou pela saída norte) depois da vitória encerra a expedição e deixa o espólio em segurança. Ao perder a luta, os inimigos sobreviventes recuperam a vida e os encontros vencidos continuam registrados. Um save feito dentro da cripta preserva inclusive golpes em preparação. [Regras de retomada e espólio](LOGICA-DO-MUNDO.md). As expedições iniciadas antes da 0.7.2 mantêm os portões centrais. Expedições que já estavam em andamento antes da 0.7.3 conservam a quantidade de inimigos até serem concluídas.

Rode `npm --prefix motor test`. Os casos de cripta verificam todas as rotas, o bloqueio dos portões, os sprites das cinco formas rúnicas, os orbes, o aparo, a esquiva, as duas runas, a fuga de Konrad e a retomada de um aviso ativo. A campanha automatizada vai da vila aos dois finais. Um teste atravessa as duas bordas do vão e confirma ou cancela a entrada. Um save real da 0.7.1 manteve a posição do jogador ao carregar no portão central. O equilíbrio numa partida manual permanece pendente.

Arquivos principais [mapa e portões](../../motor/game/regions.js), [estado da expedição](../../motor/game/session.js), [combate](../../motor/game/combat.js) e [testes](../../motor/tests/crypt.mjs).
