# Capítulo 5 — O herdeiro de Vadronia (proposta, implementada na 0.10.55)

Proposta de 06/12/2026, escrita pela rotina automática. Marcos decidiu no Capítulo 4 que o herdeiro só seria escolhido no Capítulo 5 ([Campanha](CAMPANHA-E-CANONE.md#o-tratado-do-rei-capítulo-4)). Pela regra do projeto, a rotina segue a recomendação mais coerente com a [bíblia](../world/biblia-historia-mundo-lore-projeto-r.txt) e registra cada escolha aqui. Marcos pode trocar qualquer decisão; a implementação vem em etapas pequenas, uma por rodada.

## O que o cânone exige

- A disputa entre Henry e Julian "precisa receber resolução coerente" (bíblia, seção 46). Nenhum dos dois é vilão; os dois podem amar a família e ainda disputar a sucessão (seções 11 e 12).
- A ascensão do protagonista "não apaga o direito, a personalidade ou a história dos dois irmãos". Uma coroa para ele seria "situação extraordinária produzida por muitos acontecimentos" (seção 46). Por isso o Capítulo 5 não dá a coroa ao protagonista; a rota da coroa por Nicasia e uma Casa aliada (seção 46) fica para depois, e o mundo continua aberto depois do anúncio (seção 50).
- Continuam abertos: a aflição de Heinrich, a civilização antiga, a ameaça noturna e a sucessão de Vitehria (seção 53). O capítulo não resolve nenhum deles.
- O gancho já está no jogo: no fim do Conselho, Beatrice diz «Ouvi as Casas. Ainda não ouvi o reino inteiro, e a decisão não sai hoje.»

## Decisões recomendadas

| Tema | Recomendação | Por quê |
|---|---|---|
| Tema do capítulo | Beatrice ouve o reino inteiro antes de escrever um nome no livro da Coroa. | Continua a fala do Conselho e mantém Beatrice como regente que decide, não como prêmio do jogador. |
| Quem decide | Beatrice. O jogador influencia, mas não escolhe sozinho. | A bíblia pede uma resolução política, não uma votação do jogador. |
| Como o resultado é calculado | Saldo = posições das Casas no Capítulo 4 (+1 Julian, −1 Henry) + vozes do reino + irmão acompanhado na prova (±1) + relato final. Positivo: Julian. Negativo: Henry. Zero: Henry, pela continuidade, com Julian ao lado. | Reaproveita `houseStances` e as escolhas já gravadas; empate segue a tradição do primogênito descrita na seção 11. |
| O irmão que não herda | Julian vira Marechal da Estrada Real; Henry vira Chanceler do Tesouro. Os dois assinam juntos o pacto de sucessão. | "Não apaga o direito, a personalidade ou a história dos dois irmãos." |
| O protagonista | Recebe o título de Guardião da Estrada Real, um posto, não uma coroa. Casamento ou amizade com Nicasia não mudam o resultado, só as falas. | Seção 46: a coroa não é recompensa automática. |
| Nicasia | Recusa-se a votar e guarda o registro da decisão no Arquivo. | Mantém o papel dela de arquivista e não a reduz a recompensa (seção 52). |
| Kian | Apresenta a planta da estrada para Nebelheim como trabalho do novo reinado. Nebelheim continua sem mapa. | Retoma a planta do Capítulo 4 sem exigir pintura nova. |
| Mapas | Só Grünwald, Vadronia, salão, Arquivo e cripta. | Pintura nova não é gerada no cloud. |

## Missões propostas

| Id | Quem | O que acontece | Recompensa |
|---|---|---|---|
| `crown_letter` | Beatrice | Carta: ela quer ouvir o reino antes do nome. | 10 XP |
| `realm_voices` | Konrad, Otto, Elsbeth, Signe, Rikard | Cinco moradores dizem o que viram de Henry e de Julian. Cada fala depende do tratado, da escolta e das obras. Contam como vozes do reino. | 25 XP, 15 coroas |
| `brothers_trial` | Henry ou Julian | Beatrice dá uma tarefa a cada irmão; o jogador acompanha um. Henry abastece o Armazém Comunal para o inverno (entrega de itens). Julian monta a ronda noturna de Grünwald (luta contra sombras com Konrad). O outro irmão cumpre a sua sem o jogador, com resultado modesto, nunca humilhante. | 35 XP, 25 coroas |
| `kian_road` | Kian | A planta de Nebelheim vira o primeiro projeto do reinado. | 15 XP |
| `nicasia_record` | Nicasia | Ela explica por que não vota e prepara o livro. | 15 XP |
| `crown_council` | Beatrice | Relato final do jogador (Henry, Julian ou os dois) e o anúncio. | 50 XP, 40 coroas |
| `after_crown` | Henry e Julian | Cena dos dois irmãos assinando o pacto, com fala diferente conforme o herdeiro. | 20 XP |

Total: 170 XP e 80 coroas, menos que o Capítulo 4, porque o herói já chega no nível 14 e as obras ainda absorvem coroas.

## Etapas de implementação

As etapas ficam no [PR 37](https://github.com/MarcosPaulodaSilva/Godot-game/pull/37) e só entram na main juntas, quando o capítulo puder ser jogado do começo ao fim; assim a main nunca mostra um capítulo pela metade.

1. Feita: missões, carta e falas de `crown_letter`, `realm_voices`, `kian_road` e `nicasia_record` em `campaign.js` e [succession.js](../../motor/game/data/succession.js), com marcadores no mapa e [testes](../../motor/tests/succession.mjs). Cada voz vem do plano da escolta (Konrad, Elsbeth) ou da promessa do tratado (Otto, Signe, Rikard) e se inclina para Henry, Julian ou os dois (`flags.realmVoices`).
2. Feita: `brothers_trial`. Henry pede duas peles de lobo para Otto (que mantém o menu de sempre); Julian pede duas sombras derrotadas depois da escolha.
3. Feita: `crown_council`, a regra do saldo (`decideHeir`, em campaign.js), o Diário com o herdeiro e `after_crown`.
4. Feita: a partida simulada joga até o fim do Capítulo 5 ([relatório](../reports/equilibrio-capitulo-4/RELATORIO.md#capítulo-5-01055)).

Saves: as missões novas são identificadores novos em `campaign.quests` e `campaign.flags` (`heir`, `trialBrother`, `realmVoices`). Saves do Capítulo 4 abrem sem migração. O cartão do fim da campanha passa a "O reino segue".
