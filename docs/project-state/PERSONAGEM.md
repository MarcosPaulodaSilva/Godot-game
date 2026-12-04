# Personagem, habilidades e inventário

Abra o inventário com I para comparar e equipar peças, usar tônicos e consultar os atributos. Em **Habilidades no R**, treine e escolha o poder ativo. Q alterna a arma corpo a corpo equipada e o arco. O botão esquerdo executa o ataque básico. O direito depende do equipamento em uso.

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

A mochila, os espaços equipados, o baú e o comércio mostram ícones por família de arma, tipo de armadura e itens como tônicos, folha-prata e o Fragmento do Guardião. Peças da mesma família compartilham a silhueta e usam bordas de raridade, com o nome e a raridade escritos no detalhe. A comparação, o uso e a troca de equipamento ficam no inventário. A indicação visual por tipo segue a referência de espaços equipáveis do Flare. [Captura no jogo](../arte/novos-mapas/inventory-icons-in-game.jpg) · [Espaços e ícones no Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference).

O catálogo tem 70 itens. São 22 armas, 41 peças de proteção ou acessórios, 3 consumíveis, 1 material e 3 itens de missão. Há pelo menos cinco opções por família de arma ou tipo de equipamento. As armaduras ocupam cabeça, torso, mãos, pernas e pés. Também há colar, dois espaços para anel e escudo.

- A mochila pode ser filtrada por categoria e ordenada por tipo, raridade ou peso. A ficha mostra os bônus de cada peça e o efeito da troca.
- A capacidade inicial é de 28 kg. Acima dela, você ainda pode recolher itens, mas se move mais devagar, gasta mais fôlego para correr e esquivar e demora mais a recuperá-lo.
- Os baús de Grünwald e Vadronia são independentes dentro de cada jornada. Peças equipadas e itens de missão ficam na mochila. Em caso de dois anéis iguais, cada espaço exige uma cópia.
- Brunna, Otto e Mathilde vendem peças e suprimentos. Os baús da cripta sorteiam peças comuns, incomuns e raras no caminho principal, raras ou épicas no desvio, e podem oferecer uma lendária no relicário a partir do nível 5.

O catálogo está em [equipment.json](../../motor/game/data/equipment.json) e as fórmulas estão em [progression.js](../../motor/game/progression.js). O Flare serviu como precedente para espaços de equipamento, requisitos, custos e graduações. [Atributos e inventário do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference) · [Definição dos poderes](https://github.com/flareteam/flare-engine/wiki/Power-Definitions).

## Validação

Rode `npm --prefix motor test`. A campanha automatizada percorre os três capítulos e os dois finais. Os cenários preparados cobrem as quatro armas, raridade, a tecla R, carga, anéis, baús e save. Um save da versão 0.7.0 com um par equipado manteve duas lâminas individuais e o peso do conjunto. Carregar de novo preserva as quantidades. A avaliação visual e humana do equilíbrio fica pendente.
