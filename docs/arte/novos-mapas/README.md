# Novas plantas de Grünwald e Vadronia

## Grünwald

O caminho principal atravessa a praça e se divide entre a horta e a trilha da ruína. Estalagem, forja e casa da guarda ficam a oeste. Ao leste, a curandeira tem um jardim e a fazenda tem canteiros, cercas e entradas próprias. A pedra marcada fica no caminho da margem aberta. O píer e a ponte aparecem no noroeste. A floresta do leste abriga o acampamento, e a cripta fica atrás de uma trilha fora da vila.

[Desenho de Grünwald](village.png) · [Captura no motor](village-in-game.png)

## Vadronia

O portão das caravanas abre para a avenida central, que chega ao adro e à escadaria dos Morigan. A guilda fica a oeste, acima do mercado coberto e da padaria. As oficinas abrem para a travessa leste, e o armazém e a carroça identificam o pátio de carga. Travessas conectam os dois mercados à avenida. Árvores e jardineiras contornam as passagens.

[Desenho de Vadronia](city.png) · [Captura no motor](city-in-game.png)

## Arte e colisão

As imagens de conceito foram desenhadas primeiro. O terreno, as posições, os pontos de apoio e os elementos de cada fachada foram então ajustados à escala do jogo. As casas, árvores, moradores e inimigos usam sprites novos. O protagonista tem frente, costas, perfil esquerdo e perfil direito, com duas poses alternadas de passo por direção. Os moradores secundários usam poses base. A cripta ganhou chão, criaturas e objetos novos, aproveitando as plantas de expedição.

As colisões usam a base das casas e dos móveis grandes, o pé das árvores, as cercas da horta e o contorno da água. A abertura da ponte e as soleiras de viagem permanecem transitáveis. As missões, os portões e as rotinas usam os mesmos pontos, ajustados à circulação. A referência ao organizar a leitura e a colisão em camadas foi a documentação do RPG de ação aberto Flare. [Formato de mapas do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

[Instruções de geração da arte](fontes/PROMPTS.md) · [Planta da versão jogável](../../../motor/game/data/districts.js) · [Código de colisões](../../../motor/game/regions.js)

## Reproduzir as prévias

```powershell
npm --prefix motor ci
npm --prefix motor run art:prepare
npm --prefix motor run art:preview
npm --prefix motor test
```

A prévia é gravada em `local-artifacts/novos-mapas/`. Ela usa `createMapRuntime` com Canvas e carregamento de imagens local. [Entrada do motor](../../../motor/game/runtime.js).
