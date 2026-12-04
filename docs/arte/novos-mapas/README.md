# Novas plantas de Grünwald e Vadronia

## Grünwald

A jornada nova começa na estrada sul, de onde se chega à praça. O caminho principal se divide entre a horta e a trilha da ruína. Estalagem, forja e casa da guarda ficam a oeste. Ao leste, a curandeira tem um jardim e a fazenda tem canteiros, cercas e entradas próprias. A pedra marcada fica no caminho da margem aberta. A vistoria de Nicasia segue esse caminho até o ponto diante da ponte. O abrigo ou a lanterna aparece junto à cabeceira após a decisão do terceiro capítulo. A estrada leste termina no acampamento.

[Desenho de Grünwald](village.png) · [Captura no motor](village-in-game.png) · [Colisões na revisão 0.10.3](village-hitboxes.png)

Na 0.10.5, a Pedra Marcada ganhou um contorno maior e um ponto de exame em solo livre no lado leste. Um sinal curto aparece durante a busca de Gerda quando o caminho até o ponto está visível e próximo. O sinal desaparece depois do exame. Um teste de entrada percorreu a margem e examinou a pedra com E. A caminhada automatizada na janela nativa verificou que a base bloqueia o personagem e permite recuar. [Captura no jogo](marked-stone-in-game.png) · [Referência de interações locais do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

## Vadronia

O portão das caravanas abre para a avenida central, que chega ao adro dos Morigan. A escrivã trabalha perto do livro da Guilda. Mathilde circula entre a padaria e o mercado coberto, e Rikard faz a ronda das cargas entre a carroça e o armazém. O vão de cada arco corresponde ao ponto de viagem. No salão, a abertura para o Arquivo acompanha a conclusão da audiência.

[Desenho de Vadronia](city.png) · [Captura no motor](city-in-game.png) · [Colisões sobre o desenho](city-hitboxes.png)

Signe, Mathilde e Rikard têm frente, costas e perfis próprios nas dimensões dos moradores da capital. O motor mostrou as 12 poses nos locais de trabalho. O sprite muda conforme a direção da rotina ou da conversa. [Capturas e poses](city-residents-in-game.jpg) · [Atlas original](fontes/city-residents.png).

Konrad, Nicasia e Beatrice receberam as quatro direções com a capa e a ombreira, o livro e as vestes da regente preservados como referência de identidade. O novo atlas foi conferido na ronda, no Arquivo e no salão. [Capturas e poses](story-residents-in-game.jpg) · [Atlas original](fontes/story-residents.png).

## Interiores Morigan

O salão tem um corredor de audiência entre o trono, as mesas de conselho e a lareira. A Sala dos Relatórios concentra as estantes e os pontos de leitura nas bordas, com espaço para chegar à mesa de Nicasia. O atlas de mobiliário e as bases marcadas no mapa controlam o desenho e a colisão. Testes automatizados cobriram o acesso às estações dos moradores, o bloqueio da porta lateral antes da audiência, a ida e a volta do Arquivo e a recuperação de uma posição salva que passou a ocupar um móvel. [Salão e Arquivo na câmera de jogo](castle-interiors-in-game.jpg) · [Atlas](fontes/palace-furnishings.png) · [Planta interna](../../../motor/game/data/castle-interiors.js).

## Arte e colisão

O protagonista tem frente, costas, perfil esquerdo e perfil direito. A caminhada alterna os dois passos com uma pose intermediária. A corrida tem dois passos próprios, e a esquiva baixa a postura sem mudar o ponto de apoio dos pés. A animação acompanha o movimento efetivo, inclusive nas paredes. Seis moradores usam as quatro vistas próprias descritas acima. A cripta distingue as câmaras pelo piso, pelos braseiros e pelos selos. [Corrida e esquiva](hero-motion-in-game.jpg) · [Arte e validação da cripta](../../project-state/CRIPTA.md).

Desde a versão 0.10.2, os PNGs de 1672 × 941 são os próprios cenários externos. O preparo copia os arquivos para a pasta do motor. A câmera reduz as imagens proporcionalmente, com a capital em escala menor. Trechos dos mesmos PNGs cobrem quem caminha atrás de telhados, e os personagens mantêm as folhas de sprites.

Na versão 0.10.4, jogador, moradores, inimigos e seus equipamentos usam a proporção da planta. O recorte dos telhados reaproveita os contornos traçados para a malha, mantendo o chão ao redor fora da sobreposição. Os arcos de passagem têm contornos de desenho próprios. A cor e a forma da arte continuam no PNG. Essa edição de contornos segue o princípio das camadas de objetos do Tiled. [Objetos e colisões no Tiled](https://docs.mapeditor.org/en/stable/manual/objects/).

As colisões foram traçadas em coordenadas dos PNGs. A malha cobre bases, telhados, troncos, copas, móveis grandes, cercas, canteiros e água. Os pontos dos moradores e dos inimigos foram conferidos em diferentes horários. O motor mantém aberta a entrada lateral da forja, os dois eixos entre os canteiros, o vão da cerca do quintal e a passagem pela margem. A distinção entre arte, profundidade e colisão segue a documentação do RPG de ação aberto Flare. [Formato de mapas do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

O mapa do ESC usa a planta do cenário para desenhar caminhos e água. Os símbolos indicam quais passagens estão abertas. A cripta mostra os portões no mesmo lugar em que bloqueiam o corpo. Os portões mudam com as vitórias. Baús abertos e avisos de área dos chefes ficam visíveis durante a expedição.

[Instruções de geração da arte](fontes/PROMPTS.md) · [Planta da versão jogável](../../../motor/game/data/districts.js) · [Código de colisões](../../../motor/game/regions.js)

## Reproduzir as prévias

```powershell
npm --prefix motor ci
npm --prefix motor run art:prepare
npm --prefix motor run art:preview
npm --prefix motor test
```

A prévia é gravada em `local-artifacts/novos-mapas/`. Os arquivos com sufixo `-hitboxes.png` mostram as colisões efetivamente usadas pelo motor sobre a arte. A entrada é `createMapRuntime`. [Entrada do motor](../../../motor/game/runtime.js).

Saves anteriores conservam inventário, missões e estado dos encontros. Ao carregar uma jornada antiga salva do lado de fora, o jogo usa uma chegada segura no cenário redesenhado. O controle de versões dos mapas migra coordenadas externas uma vez e mantém os dados da cripta e dos interiores.

## Caminhada e contato com a malha

A 0.10.3 foi validada no jogo com comandos de controle automatizados e uma janela nativa criada em segundo plano. A prova percorreu 110 pontos em 17 trajetos e pressionou 13 obstáculos, com recuo depois de cada contato. Uma segunda varredura, em células de quatro unidades do mapa, executou 217.792 tentativas de movimento e 21.754 testes adicionais na velocidade do dash. Nenhum deles invadiu um obstáculo. As 793 paradas em diagonais livres detectadas na primeira rodada deixaram de ocorrer.

O piso da entrada norte da lavoura liga aos dois corredores. A capital tem passagem entre as bancas, acesso à rua residencial oeste e uma faixa transitável entre as oficinas, os canteiros e o telhado do armazém. A caminhada usa o Laboratório com os inimigos removidos durante o trajeto para isolar colisões. Combate e viagens continuam validados pela suíte da campanha.

```powershell
npm --prefix motor run art:walk
```

Os PNGs e relatórios JSON ficam em `local-artifacts/collision-walk/`. As linhas verdes mostram os percursos e o âmbar mostra bolsões fora da área alcançada pela varredura, inclusive terreno do outro lado da muralha. Para apresentar os quadros em SDL, a mesma tarefa aceita como argumento o caminho do módulo nativo.
