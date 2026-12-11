# Personagem, habilidades e inventário

Abra o inventário com I para comparar e equipar peças, usar tônicos, arrumar o cinto, largar itens no chão e consultar os atributos. As teclas 1, 2 e 3 usam os três espaços do cinto durante o jogo. Em **Habilidades no R**, treine e escolha o poder ativo. Q alterna a arma corpo a corpo equipada e o arco. O botão esquerdo executa o ataque básico. O direito depende do equipamento em uso.

## Atributos e habilidades

Cada nível dá 2 pontos de atributo e 1 ponto de habilidade. Os níveis 1 a 12 custam 100 XP cada, como desde as primeiras versões, para que os saves mantenham o nível. A partir do 12, cada nível pede 25 XP a mais (125, 150, 175…), para os capítulos futuros não inflarem a ficha; a curva fica em `levelInfo` de [progression.js](../../motor/game/progression.js), que HUD, ficha, título dos saves e resgate usam. Ao subir de nível, o HUD avisa "Nível N! +2 pontos de atributo e +1 de habilidade" e os 6 PV do nível entram também na vida atual. Os atributos começam em 5 e chegam a 25. É possível redistribuir os dois grupos de pontos gratuitamente. A recuperação após derrota reduz apenas o XP acumulado desde o último nível.

Desde a 0.10.67, enquanto houver pontos de atributo ou de habilidade por gastar, o quadro do nível no HUD mostra uma marca dourada com o total ("+3"), até que sejam usados na ficha do personagem. Antes, só o aviso de subida de nível, que some em segundos, lembrava deles.

| Atributo | Efeito por ponto acima de 5 |
|---|---|
| Vitalidade | +4 PV (eram 2) e mais cura de tônicos |
| Força | +4% de dano com espada, +5% com espadão e 2 kg de carga |
| Destreza | +4% de dano com adagas e arco, golpes e esquivas mais baratos e aparo mais tolerante |
| Inteligência | Pulso mais forte, +1,2% de proteção arcana e mais cura de tônicos |
| Vigor | Mais fôlego, recuperação, capacidade de carga e bloqueio mais barato |

Cada família usa um atributo: espada e espadão a Força, adagas e arco a Destreza. Até a 0.10.48, as adagas também usavam Força, e o bônus era 0,55 de dano por ponto arredondado, então metade dos pontos não mudava o golpe. Agora o bônus multiplica o dano da arma, e um ponto quase sempre aparece no número.

### Armadura e proteção arcana

A armadura desvia uma fração do golpe: armadura ÷ (armadura + 12), no máximo 70%. 2 pontos tiram 14%, 7 tiram 37%, 14 tiram 54%. Até a 0.10.48 ela era subtraída do golpe, e um conjunto épico deixava lobos, bandidos e sombras em 1 de dano, enquanto o Guardião continuava perigoso. A ficha mostra "Armadura 7 (−37%)".

As criaturas da cripta (Sentinela, Colosso, Guardião, estilhaços, fagulhas e tudo o que acorda lá dentro) e as sombras da noite são antigas: contra elas a armadura vale metade, e a **proteção arcana** cobre o resto, até 50%. Antes, a proteção só valia contra as orbes. Assim, ferro serve na estrada, e peças com proteção arcana, como a Coifa da Cripta, o Fecho do Guardião e o Amuleto Antigo, servem na cripta e de noite. A conta fica em `mitigate` de [progression.js](../../motor/game/progression.js) e o tipo de inimigo em `isArcane` de [combat.js](../../motor/game/combat.js).

Vida e fôlego máximos contam tudo o que o herói veste, qualquer que seja a arma na mão. Até a 0.10.48, trocar para o arco com Q descontava a vida dada pela espada ou pelo escudo, e os PV cortados não voltavam ao trocar de novo.

| Arma (exemplo, incomum) | Dano com atributo 5 → 15 | Ciclo | Dano por segundo | Alcance | Diferencial |
|---|---|---|---|---|---|
| Espada de Ferro | 22 → 31 | 0,30 s | 73 → 103 | 55 | Escudo ou golpe forte |
| Espadão da Forja | 35 → 53 | 0,66 s | 53 → 80 | 74 | Alcance, vários alvos e interrupção já no golpe básico |
| Par de Adagas de Brunna | 13 → 18 | 0,13 s alternando | 104 → 144 | 39 | Mais dano, mas 46–56 de fôlego por segundo |
| Arco de Teixo | 22 → 31 | 0,41 s | 54 → 76 | 225 | Distância e disparo carregado |

O espadão passou de 27 para 30 de dano base e interrompe 0,1 s no golpe básico; antes rendia menos que a espada sem compensação.

| Habilidade | Desbloqueio | Efeito |
|---|---|---|
| Pulso Arcano | Inicial | Atinge e interrompe inimigos ao redor |
| Ruptura | Nível 2 e Força 7 | O personagem se vira para a mira e golpeia nessa direção |
| Amparo | Nível 2 e Vigor 7 | Reduz o dano recebido por um período curto |
| Passo ligeiro | Nível 2 e Destreza 7 | Esquiva na direção do movimento ou da mira e fortalece o próximo ataque |
| Segundo fôlego | Nível 2 e Vigor 6 | Recuperação passiva de fôlego |
| Disciplina | Nível 2 e Destreza 6 | Amplia o aparo e devolve fôlego quando ele funciona |

Os poderes ativos têm até três graduações e compartilham o intervalo de uso no R. As passivas têm até duas graduações e funcionam assim que treinadas. O painel mostra os custos, os requisitos e as estatísticas calculadas a partir da arma e da armadura atuais.

## Controles por equipamento

| Equipamento em uso | Botão esquerdo | Botão direito |
|---|---|---|
| Espada e escudo | Golpe de espada | Ergue o escudo enquanto pressionado. Acertar o início da defesa permite aparar. |
| Espada sozinha | Golpe de espada | Golpe forte com preparação e custo maiores. |
| Uma adaga | Golpe rápido | Sem ação secundária. |
| Duas adagas | Golpe com a adaga principal | Golpe com a segunda adaga. Alternar as mãos encurta o intervalo após o impacto. Um toque até 0,16 s antes de a segunda mão ficar livre fica na fila. |
| Arco | Disparo rápido | Segure para carregar e solte para disparar. A carga aumenta dano e alcance até 0,9 s. |
| Espadão | Golpe de duas mãos | Golpe mais pesado com maior dano e preparação mais longa. |

Selecione uma adaga no inventário e escolha a mão. Cada golpe usa o dano da lâmina que atacou. A segunda mão aceita uma adaga quando a principal também usa uma adaga. O escudo acompanha a espada. Ao trocar a arma principal, uma peça incompatível da segunda mão volta à mochila. O espadão ocupa as duas mãos e alternar para o arco com Q guarda o conjunto corpo a corpo enquanto você mira. O arco exige linha de visão. A esquiva comum e o Passo ligeiro cancelam a carga do arco, assim como trocar de arma ou abrir um menu.

O desenho mostra as armas em uso e ergue o escudo enquanto o jogador defende. Nas adagas, acompanha a mão que golpeia. O arco mostra a flecha durante a carga e o disparo. Golpes corpo a corpo mostram a extensão e a abertura do ataque no instante do impacto. Os testes de controle verificam os estados usados para desenhar a guarda e a segunda adaga. Os [testes de combate](../../motor/tests/combat.mjs) verificam o corpo do Guardião ao alcance da espada, a separação dos corpos, o recuo da arqueira e o despertar da cripta.

### Corpo, alcance e contato

Desde a 0.10.45, cada inimigo tem um corpo que recebe golpes do tamanho do desenho. O Guardião Sem Nome tem 18 unidades de raio, o Colosso de Basalto 14, a Sentinela dos Glifos 12, o veterano 9 e os demais 7, como o herói. Um golpe acerta quando o arco da arma toca esse corpo, e não só o ponto dos pés. Assim a espada alcança o Guardião a cerca de 66 unidades do centro, enquanto um lobo à mesma distância continua fora do alcance. A flecha devolvida pelo aparo usa o mesmo corpo. O raio de movimento continua pequeno, para os chefes caberem nos portões da cripta e para os saves antigos carregarem sem mudança.

Os corpos não se sobrepõem. Dois lobos ou duas fagulhas se afastam em vez de virar um só desenho, e o herói não atravessa os inimigos. Os leves dão passagem e o Colosso e o Guardião empurram o herói, como num Action RPG de vista de cima. A esquiva atravessa os corpos durante os quadros de invulnerabilidade. A arqueira da estrada e as Fagulhas Rúnicas recuam quando o herói chega a um braço de distância e voltam a atirar depois de 1,2 s ou quando uma parede ou o limite do posto as segura. O painel F1 desenha os corpos em amarelo sobre a malha de colisão. [combat.js](../../motor/game/combat.js).

### Postura, combo e esquiva perfeita

Desde a 0.10.58, apertar ataque sem parar deixou de vencer tudo. Inimigos leves (lobos, bandidos, arqueira, sombras e as formas menores da cripta) continuam interrompidos por qualquer golpe. O morto-vivo, o veterano, o Colosso de Basalto e o Guardião têm **postura** (20, 30, 48 e 80, multiplicada pela força do encontro): golpes leves não interrompem o ataque deles, só enchem a barra clara que aparece sob a vida. Golpes fortes contam 1,5×, o Pulso Arcano e a Ruptura 2,5×, o aparo enche 50% a 60% da postura e a flecha devolvida também conta. A barra esvazia depois de 1,4 s sem golpes. Quando ela enche, a postura quebra: o inimigo cambaleia por 1,15 s, perde o ataque ou a técnica em preparo, aparecem "Postura quebrada!" e três faíscas girando na cabeça, e cada golpe nesse intervalo tira 30% a mais.

Golpes básicos de espada, espadão, adagas e mãos vazias formam um **combo de três**: o próximo golpe continua a sequência se sair até 0,5 s depois do anterior terminar, com a mesma arma. O segundo corta do outro lado e o terceiro é um golpe final com 1,5× de dano, alcance +6, um pouco mais de preparação e de recuperação e mais impacto (conta como golpe forte para empurrar e quebrar a postura). Trocar de arma ou esperar recomeça a sequência.

Uma esquiva que atravessa um golpe, um projétil ou uma técnica da cripta é uma **esquiva perfeita**: "Esquiva perfeita!", devolve 14 de fôlego e abre 1,1 s de contra-ataque, em que o próximo golpe tira 40% a mais. Vale uma vez por esquiva, também pelo Passo ligeiro. A flecha atravessa quem esquiva em vez de sumir.

Os inimigos também ganharam variedade: lobos e cães saltam até 20 a 22 unidades no fim da mordida, então recuar um passo não basta e é preciso esquivar para o lado; o veterano emenda um segundo corte com 60% da preparação antes de recuar. Na partida simulada (quatro perfis, sementes 1 e 2), o jogador hábil perdeu o mesmo que antes, e os perfis iniciante e ruim passaram a perder mais vida no Colosso e no Guardião, como se espera quando ler o ataque importa. Testes: [combat-depth.mjs](../../motor/tests/combat-depth.mjs). A postura segue o precedente do [Veloren](https://github.com/veloren/veloren/blob/master/common/src/comp/poise.rs), em que golpes acumulam dano de postura até derrubar o alvo.

**Revezamento.** Desde a 0.10.63, no máximo dois inimigos corpo a corpo preparam golpe contra o herói ao mesmo tempo. Um terceiro que chega ao alcance espera 0,3 s e tenta de novo, parado no lugar. Arqueiros, sentinelas e outros atiradores, golpes encadeados do veterano, o Colosso e o Guardião não entram na fila, e golpes contra Konrad não contam. Antes, quatro bandidos colados no herói preparavam os quatro golpes no mesmo quadro, e a tela virava um muro de "!". É a mesma ideia das fichas de ataque de jogos de ação em grupo, como Doom (2016) e a série Batman: Arkham.

**Recuperação ao voltar ao posto.** Desde a 0.10.64, um inimigo que perde o herói de vista e volta ao posto recupera um quinto da vida por segundo, até encher; quem está lutando não se recupera. Antes, o arco (alcance 225) acertava de fora da visão dos inimigos (175), e bastava sair da área deles para que voltassem ao posto feridos, prontos para outra flechada. A ideia é a mesma do "evade" de MMOs como World of Warcraft.

A carga que aumenta até o limite e o disparo no momento em que o botão é solto seguem um precedente do Veloren. [Código do disparo carregado](https://github.com/veloren/veloren/blob/master/common/src/states/charged_ranged.rs).

## Equipamento e carga

O inventário tem três colunas. A mochila é uma grade de ícones com a quantidade no canto e a borda na cor da raridade. Peças vestidas saem da grade e aparecem na figura do equipamento, que segue o arranjo do Flare: mãos, anéis e armas nas laterais, armadura de cima a baixo no centro. A ficha mostra raridade, tipo, descrição, cada bônus com a diferença em verde ou vermelho em relação à peça que seria trocada, o golpe resultante, o peso e quanto a peça vale e para quem vender. [Captura no jogo](../arte/novos-mapas/inventario-no-jogo.jpg) · [Arranjo do inventário no Flare](https://github.com/flareteam/flare-game/blob/c641d2ac2801617f6be3e327454de39250d489b9/mods/fantasycore/menus/inventory.txt).

| Ação | Teclado e mouse | Controle |
|---|---|---|
| Escolher na grade | Setas ou clique | Direcional para cima e para baixo |
| Equipar, desequipar ou usar | E, botão da ficha ou arrastar até o espaço da figura | X |
| Pôr um consumível no cinto | 1, 2 ou 3 com o item escolhido, ou arrastar até o espaço | Y e escolher o espaço na lista |
| Largar no chão | Delete, botão **Largar no chão** ou arrastar para fora do painel | Tab até o botão e A |
| Mudar a quantidade a largar | − e +, ou os botões da ficha | Tab até os botões e A |
| Ações do item | Botão direito no item, ou F com o item escolhido; o número ou as setas e Enter escolhem a ação | Y abre, o direcional escolhe, A confirma e B fecha |
| Ver a peça vestida | Clique no espaço da figura | Tab e A |
| Ver o que serve num espaço vazio | Clique no espaço vazio | Tab e A |
| Rolar a mochila ou a ficha | Roda do mouse sobre a coluna, Page Up e Page Down | — |
| Beber do cinto durante o jogo | 1, 2 e 3 | Direcional esquerda, cima e direita |
| Recolher um monte do chão | E perto do monte | B |
| Escolher entre dois alvos próximos | Vire o personagem para o alvo antes do E | Idem |

Uma jornada nova começa com Tônico Rubro, Tônico da Ronda e Infusão de Folha-prata nos espaços 1, 2 e 3. O cinto guarda atalhos, não itens: ele lê a quantidade da mochila. No inventário, cada espaço mostra quanto resta no canto, inclusive 1, como na tela de jogo. Quando a mochila fica sem o item, o espaço aparece apagado, com um 0 em vermelho e a borda sem a cor da raridade, e some da tela de jogo. Até a 0.10.35, o inventário só mostrava o número a partir de 2, e um espaço com a última cópia parecia igual a um espaço vazio. Os outros espaços continuam no mesmo lugar, com o 1 à esquerda, o 2 no meio e o 3 à direita, como o direcional do controle. Clicar num espaço sem estoque diz onde conseguir mais, com a primeira linha do Onde achar, como "Sem Tônico da Ronda na mochila. À venda com Otto por 12 coroas." Cada gole tem intervalo de 0,9 s e não acontece durante esquiva ou golpe. Desde a 0.10.68, a tecla apertada durante a esquiva, o golpe ou o intervalo não se perde: o gole espera até 0,45 s pelas mãos livres e acontece assim que dá. Antes, o aperto era ignorado sem aviso, justo na hora do aperto. Quando a vida ou o fôlego já estão cheios, o tônico fica na mochila e o HUD explica o motivo. O HUD também mostra por alguns segundos os itens e as coroas recebidos em combate, baús e recompensas. Compras, vendas, a venda de peles em lote a Otto e transferências do baú já aparecem na interface em uso. O HUD continua avisando sobre itens recolhidos assim que você volta ao jogo. A barra de números com consumíveis segue a barra de ação do Flare. [Barra de ação do Flare](https://github.com/flareteam/flare-game/blob/c641d2ac2801617f6be3e327454de39250d489b9/mods/fantasycore/menus/actionbar.txt).

### Manusear itens

Peças, tônicos e pilhas podem ser arrastados com o botão esquerdo. Um toque curto continua escolhendo o item. Ao arrastar, o ícone acompanha o ponteiro e o espaço que vai receber fica com a borda verde.

| Origem | Destino | Resultado |
|---|---|---|
| Mochila | Espaço da figura | Equipa ali, se a peça servir. Caso contrário, a ficha explica o motivo. |
| Espaço da figura | Mochila | Desequipa. |
| Espaço da figura | Outro espaço | Troca as peças, como os dois anéis ou duas adagas. O escudo não vai para a mão principal. |
| Consumível | Espaço do cinto | Põe o atalho no espaço. Se o item já estava em outro espaço, os dois trocam de lugar. O aviso diz qual atalho saiu ou trocou. |
| Espaço do cinto | Outro espaço ou fora dele | Troca os atalhos ou esvazia o espaço. Os tônicos continuam na mochila. |
| Mochila ou figura | Fora do painel | Larga no chão a quantidade escolhida. Uma peça vestida sai do corpo e vai junto. |

Soltar fora da janela do jogo cancela o arrasto, para que um item não caia num lugar que o jogador não viu. A ficha de cada item mostra **Quantidade** com −, + e Tudo quando há mais de uma cópia livre, e o botão **Largar no chão** usa esse número. A quantidade começa na pilha livre inteira e vale também para arrastar. Ela acompanha a pilha quando a pilha muda com o inventário fechado: Tudo continua sendo a pilha inteira depois de recolher mais, e um número menor escolhido pelo jogador fica, mas nunca passa do que está livre. Até a 0.10.36, beber um tônico pelo cinto deixava a ficha com o número antigo, e o Delete recusava com "Só 2 estão livres na mochila." Itens de missão e peças únicas, como o Fragmento do Guardião, não podem ser largados.

O monte aparece à frente do personagem, ou aos pés quando há uma parede na frente, com sombra e um anel quando está ao alcance. Largar um item soma as quantidades se o ponto de queda estiver perto de um monte do mesmo item que o personagem possa alcançar. Cada mapa aceita até 24 montes. Ao atingir o limite, ainda é possível acrescentar itens a um monte existente. Os montes ficam no save até serem recolhidos com E, e o HUD avisa o que entrou na mochila. Passar do limite de peso deixa o herói mais lento e mais cansado. No momento em que isso acontece, seja ao recolher um monte, comprar ou receber espólio, o HUD avisa "Sobrecarga · 28,2 de 28 kg · mais lento e cansa mais", e avisa de novo quando a carga volta ao normal, como as mensagens de carga do [NetHack](https://nethackwiki.com/wiki/Burdened). Carregar um save não repete o aviso. Na cripta, o espólio largado continua em risco num resgate. Uma nova expedição desenha uma nova cripta, e o que ficou no chão da anterior se perde. [Inventário com o cinto](../arte/novos-mapas/manuseio-inventario.jpg) · [Arrastando para fora do painel](../arte/novos-mapas/manuseio-arrastar.jpg) · [Monte no chão](../arte/novos-mapas/manuseio-chao.jpg).

Precedentes. A troca de atalhos entre espaços e o arrasto direto para a barra seguem as barras de ação de RPGs de ação abertos, como a do Flare citada acima. A pilha inteira por padrão e a escolha de uma parte seguem o [inventário do Luanti](https://docs.luanti.org/inventory), que separa a pilha inteira de uma unidade. O cancelamento ao soltar fora da tela responde a um problema registrado no [OpenMW](https://bugs.openmw.org/issues/3099), onde um item arrastado só podia ir para o chão e ficava difícil de achar.

### Ações e sentido de cada item

O botão direito num item da mochila, numa peça da figura ou num espaço do cinto abre a lista de ações que fazem sentido para ele. A mesma lista abre com F para o item escolhido. Pelo F ou pelo Y do controle, ela aparece ao lado do quadro do item, como o Shift+F10 abre o menu de contexto junto do elemento em foco no Windows, e não cobre a ficha. Um anel mostra Equipar em anel esquerdo e em anel direito, e uma adaga mostra as duas mãos. Um tônico mostra Usar, os outros espaços do cinto e Tirar do espaço. Desde a 0.10.33, um espaço ocupado não é sobrescrito em silêncio: a linha diz "Pôr no espaço 2 · sai Tônico da Ronda" quando o atalho que está lá deixa o cinto, ou "Trocar com o espaço 1" quando o tônico escolhido já está noutro espaço. Depois da escolha, pela lista, pelo 1, 2 e 3 ou pelo arrastar, o aviso confirma, como "Infusão de Folha-prata no espaço 2 do cinto, no lugar de Tônico da Ronda." ou "Tônico da Ronda no espaço 1 do cinto; Tônico Rubro passou para o 2." Uma pilha mostra "Largar 1 no chão" e "Largar a pilha (3)", e uma cópia única mostra só "Largar no chão", o mesmo nome do botão da ficha. Até a 0.10.34, a lista dizia "Largar todas (2)" também para dois tônicos, e "Largar 1 no chão" mesmo quando era a última cópia. Cada ação faz o mesmo que o gesto de arrastar correspondente. O número ao lado ou as setas com Enter escolhem a ação, e ESC fecha a lista sem sair do inventário. No controle, Y abre a lista, o direcional escolhe, A confirma e B fecha. Assim o controle também põe tônicos no cinto, troca anéis e larga itens. Desde a 0.10.32, F, E, Delete, 1, 2 e 3 (e Y e X no controle) sem um item escolhido, por exemplo logo ao abrir o inventário ou depois de largar a última cópia, mostram "Escolha um item primeiro: setas, direcional ou clique." em vez de não fazer nada. Numa aba vazia, o aviso diz que não há nada nela. O inventário não escolhe um item sozinho, para que um Delete apressado não largue a espada. Desde a 0.10.34, o rodapé lista só as teclas que fazem algo com o item escolhido: um tônico mostra "E · usar", "1 2 3 · cinto" e "Delete · largar"; uma espada mostra "E · equipar" ou "E · desequipar"; desde a 0.10.38, uma pilha com mais de uma cópia livre mostra também "− + · quantidade", as teclas que mudam quanto o Delete larga, e uma cópia única não mostra; a Pele de Lobo não mostra o E; e o Fragmento do Guardião, que não tem ação, mostra só as setas e o ESC. O E num item que não se usa nem se veste avisa "Pele de Lobo não se usa nem se veste. Veja na ficha para que serve.", e o F ou o botão direito num item sem ações avisa que ele fica com você, em vez de não fazer nada. [Lista de ações](../arte/novos-mapas/manuseio-menu.jpg).

A ficha de um tônico mostra quanto ele recupera agora. Vitalidade e Inteligência aumentam toda cura, então, com atributos acima do inicial, a linha "Recupera 45 PV" vem com "40 de base + 5 de Vitalidade e Inteligência", o mesmo valor que o gole dá no jogo. As descrições dos três consumíveis não trazem números. Até a 0.10.38, o Tônico Rubro dizia "Recupera 40 PV." logo acima de "Recupera 45 PV", e o jogador não sabia qual valia.

A ficha mostra **Serve para** e **Onde achar**. As linhas são lidas das regras que movem os itens: as missões que pedem o item, as reservas, obras e pedidos possíveis do quadro de Otto, o cuidado de feridos, as lojas com o preço atual, os baús da cripta, os favores de Gerda e Brunna e o que cada inimigo deixa. Uma missão entregue sai da lista. Desde a 0.10.27, todo item tem um Onde achar: a Espada de Viagem, o escudo redondo e o tônico vermelho dizem que vieram com o viajante, a Lâmina do Marco avisa que Brunna só a vende depois que o Guardião Sem Nome cair, e uma recompensa única já recebida, como o Amuleto Antigo, mostra a missão em que foi entregue. Um item sem pedido aberto mostra "Nenhum pedido aberto usa este item agora", sem prometer um uso futuro que o jogo ainda não tem. [Ficha da Folha-prata](../arte/novos-mapas/manuseio-ficha.jpg) · [item-context.js](../../motor/game/item-context.js).

Quando há dois alvos ao alcance do E, como um monte no chão e um morador, vale o que está à frente do personagem. Um alvo à frente conta como até 14 unidades mais perto, e um alvo atrás, como 14 unidades mais longe.

O comércio separa o que o vendedor oferece do que você pode vender. Cada oferta mostra quantas cópias você já tem e o ganho ou a perda no principal bônus do espaço. A coluna de venda mostra o valor de cada peça e deixa de fora as cópias vestidas. No baú, cada linha guarda ou retira uma unidade e o botão Tudo move a pilha livre.

Cada peça de equipamento tem ícone próprio. As armas e os escudos são desenhados por [item-icons.mjs](../../motor/art-tools/item-icons.mjs). Adagas apontam para o lado oposto das espadas e espadões têm lâmina e cabo mais longos. As armaduras, colares e anéis partem da pintura de cada tipo e recebem o material da peça, como linho, couro escuro, ferro, bronze, ouro, pedra ou aço rúnico. Peças épicas e lendárias têm um halo na cor da raridade. [Folha com os 63 ícones](../arte/novos-mapas/item-icons-sheet.png). Para regerar, rode `npm --prefix motor run art:items`. A aparência de cada peça fica em [item-looks.mjs](../../motor/art-tools/item-looks.mjs).

O catálogo tem 70 itens. São 22 armas, 41 peças de proteção ou acessórios, 3 consumíveis, 1 material e 3 itens de missão. Há pelo menos cinco opções por família de arma ou tipo de equipamento. As armaduras ocupam cabeça, torso, mãos, pernas e pés. Também há colar, dois espaços para anel e escudo.

- A mochila pode ser filtrada por categoria ou pelo espaço escolhido na figura e ordenada por tipo, raridade ou peso. A ordem por tipo segue as armas, a segunda mão, a armadura de cima a baixo, as joias e os suprimentos.
- Nenhuma descrição e nenhum nome se repetem no catálogo. A adaga épica passou a se chamar Adaga Sombria e as botas épicas, Botas Silenciosas, para não repetir o nome Vigília de outras três peças.
- A capacidade inicial é de 28 kg. Acima dela, você ainda pode recolher itens, mas se move mais devagar, gasta mais fôlego para correr e esquivar e demora mais a recuperá-lo.
- Os baús de Grünwald e Vadronia são independentes dentro de cada jornada. Peças equipadas e itens de missão ficam na mochila. Em caso de dois anéis iguais, cada espaço exige uma cópia.
- Brunna, Otto e Mathilde vendem peças e suprimentos. Os baús da cripta sorteiam peças comuns, incomuns e raras no caminho principal, raras ou épicas no desvio, e podem oferecer uma lendária no relicário a partir do nível 5.

Revisão do catálogo na 0.10.49: dentro de cada família ou espaço, nenhuma peça de raridade maior perde em todos os bônus para uma de raridade menor (há um teste para isso). A Lâmina Rúnica (rara) passou de 9 de dano para 7 e 4% de proteção arcana, e a Espada do Selo Morigan (épica) de 9 para 10. O Amuleto Antigo ganhou 4% de proteção arcana, pelo símbolo que não é de Vadronia. O Fecho do Guardião passou a épico, as Luvas do Vigia ganharam 1 de armadura, o Arco Curto ganhou 1 de dano e o Anel da Vigília ganhou vida e mais proteção. As adagas custam mais (Adaga de Brunna 32, Adaga dos Carregadores 58, Adaga Sombria 96, Adaga do Eco 150), mas ainda cerca de metade de uma espada da mesma raridade, porque o estilo pede duas. Na cripta, cada inimigo paga coroas e XP na proporção do despertar da expedição (+12% por retorno).

### Forja de Brunna

Desde a 0.10.52, Brunna aprimora peças em **Outros assuntos › Aprimorar peças na forja**. A lista mostra as peças da mochila, as vestidas primeiro, com o próximo nível, o ganho e o preço. Peças comuns aceitam um aprimoramento, incomuns dois e as demais três. Cada nível soma o traço principal: +1 de dano numa arma, +1 de bloqueio num escudo, +1 de armadura numa peça com armadura e +3 PV em joias e roupas sem armadura. O preço de cada passo é 35% do valor da peça vezes o nível seguinte (o valor mínimo vai de 20 coroas na comum a 250 na lendária, para as peças sem preço de loja, como o Fecho do Guardião). Uma Espada de Viagem custa 7 coroas; a Espada do Juramento do Rio custa 101, 203 e 304.

O aprimoramento vale para todas as cópias do mesmo item, como as duas adagas de um par ou dois anéis iguais. A ficha mostra "+N" no nome, "Aprimorada por Brunna · N de M" e os bônus já somados. Vender uma peça aprimorada rende o preço normal mais 20% do que a forja custou. Vender a última cópia, contando os baús, apaga o trabalho, e uma peça comprada de novo começa sem aprimoramento. O save guarda `campaign.upgrades` (item → nível); o campo é opcional, então saves antigos carregam sem mudança, e um nível acima do limite da peça é recusado. No playtest, o jogador simulado gastou de 4 a 6 aprimoramentos e cerca de 150 coroas que antes sobravam no fim da campanha. A regra fica em `itemStats` e `refineCost` de [equipment.js](../../motor/game/equipment.js) e os testes em [refine.mjs](../../motor/tests/refine.mjs).

O catálogo está em [equipment.json](../../motor/game/data/equipment.json) e as fórmulas estão em [progression.js](../../motor/game/progression.js). O Flare serviu como precedente para espaços de equipamento, requisitos, custos e graduações. [Atributos e inventário do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference) · [Definição dos poderes](https://github.com/flareteam/flare-engine/wiki/Power-Definitions).

## Validação

Rode `npm --prefix motor test`. A campanha automatizada percorre os quatro capítulos e os dois finais do Capítulo 3. Os cenários preparados cobrem as quatro armas, raridade, a tecla R, carga, anéis, baús e save. Os testes de [manuseio](../../motor/tests/handling.mjs) cobrem também a lista de ações pelo botão direito, pelo F e pelos números, a posição da lista ao lado do item quando aberta sem ponteiro, as linhas de Serve para e Onde achar, a garantia de que nenhum dos 70 itens fica sem Onde achar, a escolha do alvo à frente pelo E, o aviso de onde achar mais quando um espaço do cinto está sem estoque, o número de cada espaço do cinto no inventário, inclusive 1 e 0, o aviso de sobrecarga ao passar do limite de peso e ao voltar dele, os nomes de largar uma cópia ou a pilha, a quantidade da ficha que acompanha a pilha quando ela muda, com o Delete largando o que a ficha mostra, a cura do tônico com o extra dos atributos e as descrições sem números, os nomes do atalho que sai ou troca de lugar ao pôr um tônico num espaço ocupado do cinto, e o rodapé com as teclas de cada item, inclusive o − e o + só para pilhas, com o aviso do E e do F num item sem ação. Eles cobrem o arrasto entre mochila, figura e cinto, a troca dos anéis, a recusa de peças em espaços errados, o toque curto, o cancelamento fora da janela, o cinto configurado no save, largar parte de uma pilha, juntar e recolher montes, o risco do espólio na cripta e a validação do chão no save. A [verificação visual](../arte/novos-mapas/manuseio-inventario.jpg) usou o renderizador do jogo em 960 × 540, com ponteiro automatizado e saves só na memória. Os testes de [inventário](../../motor/tests/inventory.mjs) cobrem a grade e a figura, as setas e o E, o cinto pelo teclado e pelo direcional, a posição fixa de cada espaço do cinto na tela de jogo, os avisos do HUD, o comércio, o botão Tudo do baú e a existência de um ícone diferente para cada peça. O inventário, o comércio, o baú e o cinto também foram abertos no Chrome com o jogo real na câmera de 960 × 540, com script e saves só na memória. Um save da versão 0.7.0 com um par equipado manteve duas lâminas individuais e o peso do conjunto. Carregar de novo preserva as quantidades. A avaliação visual e humana do equilíbrio fica pendente.
