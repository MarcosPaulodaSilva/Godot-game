# Personagem, habilidades e inventário

Abra o inventário com I para comparar e equipar peças, usar tônicos e consultar os atributos. As teclas 1, 2 e 3 bebem os tônicos do cinto durante o jogo. Em **Habilidades no R**, treine e escolha o poder ativo. Q alterna a arma corpo a corpo equipada e o arco. O botão esquerdo executa o ataque básico. O direito depende do equipamento em uso.

## Atributos e habilidades

A cada 100 XP, o personagem recebe 2 pontos de atributo e 1 ponto de habilidade. Os atributos começam em 5 e chegam a 25. É possível redistribuir os dois grupos de pontos gratuitamente. A recuperação após derrota reduz apenas o XP acumulado desde o último nível.

| Atributo | Efeito |
|---|---|
| Vitalidade | Mais PV e maior cura de tônicos |
| Força | Mais dano corpo a corpo e capacidade de carga |
| Destreza | Mais dano com o arco, aparo mais tolerante e esquiva mais barata |
| Inteligência | Pulso mais forte, proteção contra orbes e maior cura de tônicos |
| Vigor | Mais fôlego, recuperação, capacidade de carga e bloqueio mais barato |

| Habilidade | Desbloqueio | Efeito |
|---|---|---|
| Pulso Arcano | Inicial | Atinge e interrompe inimigos ao redor |
| Ruptura | Nível 2 e Força 7 | Golpe concentrado à frente |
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
| Duas adagas | Golpe com a adaga principal | Golpe com a segunda adaga. Alternar as mãos encurta o intervalo após o impacto. |
| Arco | Disparo rápido | Segure para carregar e solte para disparar. A carga aumenta dano e alcance até 0,9 s. |
| Espadão | Golpe de duas mãos | Golpe mais pesado com maior dano e preparação mais longa. |

Selecione uma adaga no inventário e escolha a mão. Cada golpe usa o dano da lâmina que atacou. A segunda mão aceita uma adaga quando a principal também usa uma adaga. O escudo acompanha a espada. Ao trocar a arma principal, uma peça incompatível da segunda mão volta à mochila. O espadão ocupa as duas mãos e alternar para o arco com Q guarda o conjunto corpo a corpo enquanto você mira. O arco exige linha de visão. Esquivar, trocar de arma e abrir um menu cancelam a carga.

O desenho mostra as armas em uso e ergue o escudo enquanto o jogador defende. Nas adagas, acompanha a mão que golpeia. O arco mostra a flecha durante a carga e o disparo. Golpes corpo a corpo mostram a extensão e a abertura do ataque no instante do impacto. Os testes de controle verificam os estados usados para desenhar a guarda e a segunda adaga.

A carga que aumenta até o limite e o disparo no momento em que o botão é solto seguem um precedente do Veloren. [Código do disparo carregado](https://github.com/veloren/veloren/blob/master/common/src/states/charged_ranged.rs).

## Equipamento e carga

O inventário tem três colunas. A mochila é uma grade de ícones com a quantidade no canto e a borda na cor da raridade. Peças vestidas saem da grade e aparecem na figura do equipamento, que segue o arranjo do Flare: mãos, anéis e armas nas laterais, armadura de cima a baixo no centro. A ficha mostra raridade, tipo, descrição, cada bônus com a diferença em verde ou vermelho em relação à peça que seria trocada, o golpe resultante, o peso e quanto a peça vale e para quem vender. [Captura no jogo](../arte/novos-mapas/inventario-no-jogo.jpg) · [Arranjo do inventário no Flare](https://github.com/flareteam/flare-game/blob/c641d2ac2801617f6be3e327454de39250d489b9/mods/fantasycore/menus/inventory.txt).

| Ação | Teclado e mouse | Controle |
|---|---|---|
| Escolher na grade | Setas ou clique | Direcional para cima e para baixo |
| Equipar, desequipar ou usar | E ou botão da ficha | X |
| Ver a peça vestida | Clique no espaço da figura | Tab e A |
| Ver o que serve num espaço vazio | Clique no espaço vazio | Tab e A |
| Rolar a mochila ou a ficha | Roda do mouse sobre a coluna, Page Up e Page Down | — |
| Beber do cinto durante o jogo | 1 Tônico Rubro, 2 Tônico da Ronda, 3 Infusão de Folha-prata | Direcional esquerda, cima e direita |

O cinto lê a mochila e não precisa de preparo. Cada gole tem intervalo de 0,9 s e não acontece durante esquiva ou golpe. Quando a vida ou o fôlego já estão cheios, o tônico fica na mochila e o HUD explica o motivo. O HUD também mostra por alguns segundos os itens e as coroas recebidos em combate, baús e recompensas. Compras, vendas e o baú não geram aviso, porque o jogador acabou de fazê-las. A barra de números com consumíveis segue a barra de ação do Flare. [Barra de ação do Flare](https://github.com/flareteam/flare-game/blob/c641d2ac2801617f6be3e327454de39250d489b9/mods/fantasycore/menus/actionbar.txt).

O comércio separa o que o vendedor oferece do que você pode vender. Cada oferta mostra quantas cópias você já tem e o ganho ou a perda no principal bônus do espaço. A coluna de venda mostra o valor de cada peça e deixa de fora as cópias vestidas. No baú, cada linha guarda ou retira uma unidade e o botão Tudo move a pilha livre.

Cada peça de equipamento tem ícone próprio. As armas e os escudos são desenhados por [item-icons.mjs](../../motor/art-tools/item-icons.mjs). Adagas apontam para o lado oposto das espadas e espadões têm lâmina e cabo mais longos. As armaduras, colares e anéis partem da pintura de cada tipo e recebem o material da peça, como linho, couro escuro, ferro, bronze, ouro, pedra ou aço rúnico. Peças épicas e lendárias têm um halo na cor da raridade. [Folha com os 63 ícones](../arte/novos-mapas/item-icons-sheet.png). Para regerar, rode `npm --prefix motor run art:items`. A aparência de cada peça fica em [item-looks.mjs](../../motor/art-tools/item-looks.mjs).

O catálogo tem 70 itens. São 22 armas, 41 peças de proteção ou acessórios, 3 consumíveis, 1 material e 3 itens de missão. Há pelo menos cinco opções por família de arma ou tipo de equipamento. As armaduras ocupam cabeça, torso, mãos, pernas e pés. Também há colar, dois espaços para anel e escudo.

- A mochila pode ser filtrada por categoria ou pelo espaço escolhido na figura e ordenada por tipo, raridade ou peso. A ordem por tipo segue as armas, a segunda mão, a armadura de cima a baixo, as joias e os suprimentos.
- Nenhuma descrição e nenhum nome se repetem no catálogo. A adaga épica passou a se chamar Adaga Sombria e as botas épicas, Botas Silenciosas, para não repetir o nome Vigília de outras três peças.
- A capacidade inicial é de 28 kg. Acima dela, você ainda pode recolher itens, mas se move mais devagar, gasta mais fôlego para correr e esquivar e demora mais a recuperá-lo.
- Os baús de Grünwald e Vadronia são independentes dentro de cada jornada. Peças equipadas e itens de missão ficam na mochila. Em caso de dois anéis iguais, cada espaço exige uma cópia.
- Brunna, Otto e Mathilde vendem peças e suprimentos. Os baús da cripta sorteiam peças comuns, incomuns e raras no caminho principal, raras ou épicas no desvio, e podem oferecer uma lendária no relicário a partir do nível 5.

O catálogo está em [equipment.json](../../motor/game/data/equipment.json) e as fórmulas estão em [progression.js](../../motor/game/progression.js). O Flare serviu como precedente para espaços de equipamento, requisitos, custos e graduações. [Atributos e inventário do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference) · [Definição dos poderes](https://github.com/flareteam/flare-engine/wiki/Power-Definitions).

## Validação

Rode `npm --prefix motor test`. A campanha automatizada percorre os três capítulos e os dois finais. Os cenários preparados cobrem as quatro armas, raridade, a tecla R, carga, anéis, baús e save. Os testes de [inventário](../../motor/tests/inventory.mjs) cobrem a grade e a figura, as setas e o E, o cinto pelo teclado e pelo direcional, os avisos do HUD, o comércio, o botão Tudo do baú e a existência de um ícone diferente para cada peça. O inventário, o comércio, o baú e o cinto também foram abertos no Chrome com o jogo real na câmera de 960 × 540, com script e saves só na memória. Um save da versão 0.7.0 com um par equipado manteve duas lâminas individuais e o peso do conjunto. Carregar de novo preserva as quantidades. A avaliação visual e humana do equilíbrio fica pendente.
