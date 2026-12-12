# Regras do mundo e retomada

## Ao viajar ou recuar

A pergunta "Continuar para…" fica só nas viagens de verdade: Grünwald ↔ Vadronia, Vadronia ↔ Salão Morigan e a entrada da cripta. Salas vizinhas do mesmo lugar levam direto, sem painel (desde a 0.10.96): a porta entre o Salão e o Arquivo e as portas entre as câmaras da cripta. Essas saídas têm `direct:true` em `regions.js`; uma porta direta fechada avisa no HUD e não abre painel. Dentro de uma expedição, a cripta só deixa sair depois do Guardião ([Cripta](CRIPTA.md#câmaras-separadas-01096)).

Voltar à vila ou à cripta durante a mesma incursão conserva a posição e a vida dos inimigos sobreviventes, além das vitórias e dos baús abertos. Os ataques em preparação param quando você sai do mapa. Um save feito dentro do encontro guarda também o tempo do aviso. Se os dados de um ataque especial estiverem incompletos, o jogo tenta carregar uma cópia de segurança válida. As sombras sobreviventes permanecem na mesma noite. Ao amanhecer, a estrada volta a receber inimigos ao revisitar a vila.

As condições de abertura dos portões e o registro de prêmios seguem o uso de eventos ligados ao progresso da campanha. [Eventos de mapa do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

## Cura e resgate na vila

Elsbeth cobra 1 coroa a cada 4 PV que faltam, com mínimo de 12. O descanso de Otto custa 8 coroas e sete horas. Cair fora da cripta leva o jogador à vila com a vida cheia e cobra 10% das coroas, com mínimo de 10, além de até 8 de XP do nível atual. Até a 0.10.41, o tratamento custava sempre 12 e o resgate na vila custava 4 coroas, a cura mais barata do jogo. [Relatório de equilíbrio](https://github.com/MarcosPaulodaSilva/Godot-game/pull/16).

Uma esquiva que cruza uma passagem para na borda, sem abrir a pergunta de viagem. Andar até a passagem continua oferecendo a travessia. Antes, recuar com uma esquiva na luta da Sentinela, perto da entrada da cripta, abria "voltar à vila?" e pausava o combate.

## Ao perder a luta na cripta

A derrota ainda cobra coroas e parte do XP acumulado no nível atual. Para cada material ou consumível recém-adquirido, some o que está em risco na mochila e no chão da cripta. O resgate retira metade desse total, arredondada para baixo. O espólio restante fica protegido nessa incursão. Objetos de missão e peças permanentes ficam com o jogador. Consumir um tônico encontrado reduz o espólio em risco. Chegar à vila pela entrada ou vencer e usar a saída também protege o espólio nos dois lugares.

Depois de um resgate, inimigos sobreviventes da cripta voltam à vida cheia. As vitórias e os baús da mesma incursão continuam registrados. O Guardião libera a saída normal e os prêmios únicos continuam ligados à primeira vitória.

## Combate e interação

Inimigos comuns seguem quem conseguem ver ou investigam ruídos próximos de corrida, dash e ataque. Quando perdem a pista, procuram a última posição conhecida por um intervalo curto e voltam ao posto. Reaproveitam rotas enquanto se movem ao redor de obstáculos. Arranques, projéteis, compra, venda e interações com baús ou moradores respeitam as barreiras do mapa.

## Rastreio

Selecione **Rastrear** no diário e abra **ESC → Mapa**. O marcador acompanha o ponto de coleta, a pessoa da entrega, a área dos inimigos ou a próxima passagem. Quando o único morador indicado pela missão já se recolheu e há um ponto de espera na região, o HUD e o mapa indicam que é possível esperar até as 7h. A partir das 19h30, a espera avança para a manhã seguinte.

## Validação

Rode `npm --prefix motor test`. Os testes foram feitos na simulação e nos painéis Canvas. Eles incluem a campanha inteira com os dois finais, rastreio e bloqueios por parede, investigação de ruído, retirada, resgate e persistência. Um save real da 0.7.7 manteve moedas, baú e vida da Sentinela ao sair, salvar e reentrar. [Testes das regras do mundo](../../motor/tests/world-logic.mjs).
