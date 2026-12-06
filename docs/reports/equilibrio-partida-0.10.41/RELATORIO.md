# Equilíbrio de uma partida completa — 0.10.41

Rodada de 06/12/2026 sobre a `main` no commit `5ca3c42`, a mesma que o `Jogar Projeto R.exe` baixa. A validação usou **automação**: um jogador simulado percorre a campanha inteira pela mesma `Session` do jogo, com reação atrasada, mira imprecisa e esquiva falível. Não houve partida manual no executável. Controlar uma luta em tempo real por capturas de tela teria reação de vários segundos e mediria o controle remoto, não o jogo.

## Resumo

- **Dificuldade.** Só o Guardião testa o jogador. Em 24 campanhas completas com perfis hábil, médio e iniciante, ninguém caiu e o maior gasto foi de 3 tônicos. O perfil "ruim", que quase não esquiva e não distribui pontos, caiu 1 ou 2 vezes, quase sempre no Guardião.
- **Economia.** Todo o dinheiro vem do capítulo 1. Os capítulos 2 e 3 não pagam nada, e não há em que gastar depois das compras do capítulo 1. Quem não compra termina com cerca de 250 coroas paradas.
- **Ritmo.** A luta ocupa cerca de 15% da partida e se concentra no capítulo 1. Os capítulos 2 e 3, que somam cerca de 45% do tempo de jogo, são caminhada e conversa, sem combate obrigatório. O nível sobe de 2 para 5 de uma vez ao entregar as missões da vila, e do 8 ao 9 durante os dois últimos capítulos.

## Como a partida foi jogada

O script [`motor/bench/playtest.mjs`](../../../motor/bench/playtest.mjs) parte de uma jornada vazia. Ele aceita as cinco missões da vila, colhe as ervas, limpa a estrada, entrega as missões, compra equipamento com Brunna e tônicos com Otto e entra na cripta. Depois vence Sentinela, sala lateral, Colosso e Guardião, segue os capítulos 2 e 3 até a conferência e termina com a amizade de Nicasia. Entre as lutas, cura-se com Elsbeth ou Otto quando tem menos de 60% da vida. Os pontos vão para Vitalidade, Força e Vigor, e os de habilidade para o Pulso.

Na luta, o jogador decide a cada intervalo de reação e mantém a decisão até a próxima. Ele vê o preparo do golpe inimigo, as técnicas da cripta e os projéteis, e responde com esquiva ou escudo segundo a sua chance de acerto. A mira tem erro aleatório.

| Perfil | Reação | Responde a um ataque visto | Erro de mira | Bebe tônico abaixo de |
|---|---|---|---|---|
| Hábil | 0,20 s | 80% | ±5 | 35% da vida |
| Médio | 0,30 s | 50% | ±10 | 40% |
| Iniciante | 0,42 s | 22% | ±16 | 45% |
| Ruim | 0,50 s | 5% | ±22 | 30% |

Rodadas: 6 sementes de cada perfil com compras, 3 de médio e iniciante sem compras, 4 do perfil ruim com e sem compras, e 12 com a cripta antes da estrada, ainda no nível 1. No total, 46 partidas.

```powershell
npm --prefix motor run playtest -- medio 1                            # perfil e semente
npm --prefix motor run playtest -- iniciante 2 noshop                 # sem compras
npm --prefix motor run playtest -- ruim 3 noshop cripta sempontos     # cripta primeiro, sem distribuir pontos
```

A saída é um JSON com os marcos da campanha (dia, hora, nível, vida, coroas e tônicos), cada luta (vida perdida, duração e nível) e os gastos.

## Dificuldade

Vida perdida por luta vencida, média das partidas com compras:

| Inimigo | Hábil | Médio | Iniciante | Pior caso |
|---|---|---|---|---|
| Lobo | 1 | 2 | 3 | 9 |
| Bandido | 3 | 6 | 21 | 60 |
| Veterano | 0 | 6 | 6 | 18 |
| Arqueira | 4 | 4 | 2 | 8 |
| Sentinela dos Glifos | 13 | 11 | 11 | 28 |
| Colosso de Basalto | 11 | 8 | 22 | 37 |
| **Guardião Sem Nome** | **53** | **41** | **65** | **94** |
| Sombra noturna | 0 | 1 | 0 | 2 |

O jogador chega ao Guardião no nível 6 com cerca de 150 PV e o vence no nível 8, com 162 PV. A luta dura de 8 a 23 segundos e leva entre um quarto e dois terços da vida. É a única luta que pede atenção, e o número parece certo para um chefe.

O resto é fácil demais para quem joga de forma mediana:

- **Estrada.** Os lobos e o veterano quase não causam dano. A estrada tira em média 6 PV do perfil médio. Para uma primeira missão, a facilidade é aceitável. Mas só o bandido comum cobra algo de um iniciante.
- **Cripta antes da estrada.** O portal fica aberto desde o início. Os perfis médio e iniciante vencem a cripta inteira no nível 1, com a espada enferrujada, caindo 1 vez em 8 tentativas. O Guardião tira de 105 a 146 PV, porque o jogador sobe de nível dentro da cripta. O perfil ruim, sem pontos distribuídos, cai 7 ou 8 vezes no Guardião. Funciona como desafio opcional, mas a cripta não pede o equipamento da estrada.
- **Capítulos 2 e 3.** Não têm luta obrigatória. As sombras da vila à noite morrem em menos de um segundo. Os pontos de atributo, as habilidades e o equipamento comprado depois da cripta não fazem diferença no resto da campanha.
- **Tônicos.** Nas 24 campanhas, o máximo foi de 3 tônicos bebidos, e a maioria terminou com 0 ou 1. O jogador começa com 2, ganha 1 de Elsbeth e só precisa comprar se quiser.

## Economia

Coroas ao longo da campanha (perfil médio, com e sem compras):

| Marco | Com compras | Sem compras |
|---|---|---|
| Início | 32 | 32 |
| Estrada limpa | 56 | 56 |
| Missões da vila entregues | 47 a 59 (depois de comprar) | 148 |
| Fim da cripta | 137 a 149 | 238 |
| Início do capítulo 2 | 179 (antes da feira de Mathilde) | 238 a 250 |
| Início do capítulo 3 | 43 | 238 a 250 |
| Final | 47 a 64 | 247 a 259 |

- **Entrada de dinheiro.** As missões da vila pagam 90 coroas, os inimigos da estrada 24 e as peles 14. A cripta rende cerca de 100 coroas, mais os baús. As 18 missões dos capítulos 2 e 3 não pagam coroas nem dão XP. A única entrada depois da cripta são os pedidos do quadro de Otto e as entregas, que a campanha não exige.
- **Saída de dinheiro.** Com compras, o perfil médio gasta cerca de 385 coroas em 6 peças: Sabre da Estrada, Elmo da Ronda, Lâmina do Guardião, perneiras, Cota da Estrada e botas. Depois disso, as lojas não têm nada melhor, e as peças épicas e lendárias só saem dos baús da cripta, em novas expedições. Não há em que usá-las, porque os capítulos 2 e 3 não têm luta.
- **Cura.** O tratamento completo de Elsbeth custa 12 coroas e o descanso de Otto custa 8. Um Tônico Rubro custa 14 e cura 40 PV. Cair na vila custa só 4 coroas, devolve toda a vida e tira no máximo 8 de XP. Para um jogador que percebe isso, cair na vila é a cura mais barata do jogo, e o tônico só vale a pena no meio da luta.

## Ritmo

Tempo ativo da campanha (movimento, luta e travessias, sem contar leitura de diálogos e menus), em quadros de 60 por segundo, média das 3 partidas médias:

| Trecho | Tempo ativo | Luta | Dia e hora no jogo |
|---|---|---|---|
| Capítulo 1: vila, com as compras | ~64 s | ~9 s | dia 1, 8h → 11h |
| Capítulo 1: cripta | ~26 s | ~18 s | 11h → 12h20 |
| Volta à vila, compras e convite | ~12 s | 0 | 12h20 → 12h50 |
| Capítulo 2 | ~27 s | 0 | 12h50 → 20h ou 7h do dia 2 |
| Capítulo 3 | ~60 s | ~1 s | até 15h30 ou 19h do dia 2 |

O controlador anda pela rota calculada e não lê os diálogos. Uma pessoa deve levar várias vezes mais, mas a proporção entre os trechos deve se manter. São cerca de 3,1 minutos de jogo ativo, menos de dois dias no relógio do jogo.

- **Nível.** O jogador entrega as cinco missões da vila de uma vez e sobe do nível 2 para o 5 na mesma conversa, com 6 pontos de atributo e 3 de habilidade. A cripta leva ao nível 8. Os capítulos 2 e 3 dão 42 a 56 XP no total, e o jogo termina no nível 9.
- **Capítulo 3.** São quatro idas e voltas entre a vila e o castelo, cada estrada valendo 3 horas no relógio, para conversar com uma pessoa por vez. É o trecho mais longo, sem risco nem recompensa material.

## Problemas encontrados durante a partida

- **Otto ferido toda noite sem defesa.** Com o jogador longe da praça, uma sombra fere Otto a caminho de casa às 20h20 do dia 1, e de novo no dia 3. O ferimento tem gravidade 2 e Otto fica recolhido o dia seguinte inteiro. Sem Otto, ficam fechados os tônicos, o descanso, a venda de peles, o quadro e a entrega de "Vozes da vila". Isso continua na 0.10.41, mesmo com a fuga dos moradores que entrou no #2. Reproduzido com o jogador parado na praça por três dias. Quem passa a noite na estrada para Vadronia, como no capítulo 2, deve encontrar a mesma situação.
- **Retorno da cripta no meio da luta com a Sentinela.** A Sentinela fica a cerca de 100 unidades da chegada, e a faixa de retorno à vila está 30 unidades atrás do jogador. Em 10 das 24 partidas, uma esquiva para trás durante a luta abriu a pergunta "voltar à vila?" e pausou o combate. O jogador pode usar isso para escapar dos orbes.

## Sugestões, por prioridade

1. **Dar recompensa aos capítulos 2 e 3.** Coroas e XP nas missões de Vadronia e da travessia, ou uma luta curta na Estrada Real ou na inspeção noturna da margem. Assim o dinheiro e os pontos ganhos no capítulo 1 voltam a valer.
2. **Espalhar o XP do capítulo 1.** Reduzir em cerca de um terço o XP das missões da vila, ou dar parte dele ao concluir cada objetivo, para que o nível 5 chegue perto da cripta e não numa única conversa.
3. **Arrumar a escada de preços da cura.** Cobrar o tratamento de Elsbeth pela vida que falta, por exemplo 1 coroa a cada 5 PV com mínimo de 12, e cobrar o resgate na vila em proporção às coroas, como já acontece na cripta, por exemplo 10% com mínimo de 10.
4. **Um destino para o dinheiro depois da cripta.** Liberar com a fama de Vadronia parte das peças épicas na feira de Mathilde, ou abrir uma obra cara da vila, para que as 200 a 250 coroas acumuladas tenham uso.
5. **Proteger Otto, ou avisar o jogador.** Deixar Otto voltar para casa antes de as sombras chegarem, ou baixar a gravidade do ferimento para 1 e avisar no HUD quando um morador for ferido.
6. **Afastar a Sentinela da faixa de retorno**, ou a faixa da chegada, para que recuar na luta não abra a viagem.
7. **Endurecer um pouco a estrada.** Os lobos poderiam atacar em dupla de verdade, com menos tempo de preparo, e o veterano poderia bater mais forte, para que o primeiro tônico faça falta.

## Limites da rodada

- O jogador simulado não erra o caminho, não lê os diálogos e conhece a ordem das missões. O tempo real de uma pessoa é maior.
- Ele não usa o arco, as adagas, o montante nem o aparo de propósito. Usa espada, escudo e Pulso.
- A sensação de controle, a leitura dos ataques na tela e o retorno sonoro precisam de uma partida manual. Esta rodada mede números.
