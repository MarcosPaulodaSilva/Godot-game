# Personagem, habilidades e inventário

Abra o inventário com I para comparar e equipar peças, usar tônicos e consultar os atributos. Em **Habilidades no R**, treine e escolha o poder ativo. Q alterna a arma corpo a corpo equipada e o arco. Ataque com o botão esquerdo e defenda com o direito. Espadões, adagas em par e arcos deixam o escudo guardado enquanto estão em uso.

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

## Equipamento e carga

O catálogo tem 70 itens. São 22 armas, 41 peças de proteção ou acessórios, 3 consumíveis, 2 materiais e 2 itens de missão. Há pelo menos cinco opções por família de arma ou tipo de equipamento. As armaduras ocupam cabeça, torso, mãos, pernas e pés. Também há colar, dois espaços para anel e escudo.

- A espada permite usar escudo. O espadão tem alcance e impacto maiores, com preparação mais longa. As adagas dão dois golpes de perto. O arco alcança inimigos longe e exige linha de visão.
- A mochila pode ser filtrada por categoria e ordenada por tipo, raridade ou peso. A ficha mostra os bônus de cada peça e o efeito da troca.
- A capacidade inicial é de 28 kg. Acima dela, você ainda pode recolher itens, mas se move mais devagar, gasta mais fôlego para correr e esquivar e demora mais a recuperá-lo.
- Os baús de Grünwald e Vadronia são independentes dentro de cada jornada. Peças equipadas e itens de missão ficam na mochila. Em caso de dois anéis iguais, cada espaço exige uma cópia.
- Brunna, Otto e Mathilde vendem peças e suprimentos. Os baús da cripta sorteiam peças comuns, incomuns e raras no caminho principal, raras ou épicas no desvio, e podem oferecer uma lendária no relicário a partir do nível 5.

O catálogo está em [equipment.json](../../motor/game/data/equipment.json) e as fórmulas estão em [progression.js](../../motor/game/progression.js). O Flare serviu como precedente para espaços de equipamento, requisitos, custos e graduações. [Atributos e inventário do Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference) · [Definição dos poderes](https://github.com/flareteam/flare-engine/wiki/Power-Definitions).

## Validação

Rode `npm --prefix motor test`. A campanha automatizada percorre os três capítulos e os dois finais. Os cenários preparados cobrem as quatro armas, raridade, a tecla R, carga, anéis, baús e save. Um save gerado com a versão 0.6.2 foi carregado e gravado de novo em armazenamento isolado. A avaliação visual e humana do equilíbrio fica pendente.
