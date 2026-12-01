# Ronda de Grünwald · 0.2.1

## Combate

Golpes comuns de bandidos e sombras causam dano sem arremessar o jogador. O recuo de inimigos comuns atingidos pelas armas do jogador é curto. Capitão e Guardião empurram o protagonista por cerca de 28 a 34 pixels em terreno livre. Paredes encerram o impulso. Os golpes pesados continuam anunciados e podem ser defendidos ou aparados.

## Vila

Os dez moradores circulam pelos postos de trabalho de dia. Às 18h, deixam os postos e seguem para pontos distintos da praça. Só a partir das 20h caminham para casa. Às 6h, voltam a sair, inclusive quem caiu durante a incursão. Os destinos reaproveitam a planta atual do mapa e os atores contornam paredes, árvores e construções. [Navegação em grade na Godot](https://github.com/godotengine/godot/blob/master/doc/classes/AStarGrid2D.xml)

Konrad percorre os acessos à praça antes do recrutamento e quando recebe a ordem de voltar à ronda. À noite, intercepta e golpeia sombras próximas. A ordem de esperar continua sendo pessoal. Quando está acompanhando o jogador fora da vila, o posto fica temporariamente sem Konrad.

## Incursão noturna

As sombras entram por três lados e avançam para a praça, mesmo com o jogador fora de vista. Encontrando alguém perto, podem atacar um morador, a ronda, um companheiro ou o jogador. Quando perdem o alvo, voltam a percorrer a vila. As quatro janelas noturnas preservam o limite de quatro invasores simultâneos. Os sobreviventes se dissipam ao amanhecer.

## Validação

As regressões de combate, mapa, campanha e vigília verificam o impacto no jogador e nos inimigos comuns, a parada na parede, as dez rotinas, a ronda sem recrutamento, as três entradas da invasão com o jogador longe, o combate de Konrad e a limpeza ao amanhecer.
