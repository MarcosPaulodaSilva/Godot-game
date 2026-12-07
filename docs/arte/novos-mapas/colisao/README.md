# Colisão traçada sobre as pinturas

Desde a versão 0.10.14, Grünwald e Vadronia usam as pinturas aprovadas sem alteração. A colisão é uma máscara do mesmo tamanho de cada pintura: 1672 × 941 em Grünwald e 1920 × 1080 em Vadronia, que foi redesenhada na 0.10.22. Branco bloqueia, preto é chão.

| Arquivo | Conteúdo |
|---|---|
| [village-mascara.png](village-mascara.png) · [city-mascara.png](city-mascara.png) | Máscara final usada pelo motor |
| [village-malha.jpg](village-malha.jpg) · [city-malha.jpg](city-malha.jpg) | Máscara sobre a pintura. Vermelho é contorno traçado, azul é bolsão fechado, amarelo é a borda e ciano marca os pontos de interação, rotina e inimigos |
| [Ajustes manuais](../../../../tools/colisao/ajustes.json) | Portões, ponte, ancoradouro, corredores e peças pequenas, com uma descrição por linha |
| [Amostras do classificador](../../../../tools/colisao/rotulos.json) | Retângulos de chão e de sólido usados no treino |
| [motor/game/data/colisao-village.json](../../../../motor/game/data/colisao-village.json) · [colisao-city.json](../../../../motor/game/data/colisao-city.json) | Retângulos exportados da máscara, em pixels da pintura |

## Como a máscara é feita

1. Um classificador de floresta aleatória separa chão de objetos pela cor e pela textura local de cada pixel. Ele aprende com as amostras manuais e com o traçado da 0.10.3, usado só longe das bordas.
2. Os ajustes manuais corrigem o que a cor não resolve. Exemplos são a ponte, o tabuado do ancoradouro, a viela entre a estalagem e a forja, os corredores da lavoura e o acampamento.
3. Vadronia não passa pelo classificador. O chão começa livre, e os retângulos de `ajustes.json` marcam muralha, torres, prédios, árvores, fonte, canteiros e a base dos lampiões. As ruas da pintura nova são mais largas que o corpo, então nenhum sólido perde borda.
4. Áreas de chão sem ligação com a chegada viram sólido. O cálculo considera o raio do corpo. Isso fecha frestas sob copas, pátios cercados e vielas mais estreitas que o corpo.
5. Degraus de 1 a 2 px são arredondados para o corpo deslizar sem travar em quinas que não aparecem na pintura.
6. A máscara é exportada como faixas horizontais. O motor aplica a mesma transformação da pintura em `regions.js`.
7. No motor, um passo reto que esbarra na ponta de um contorno desliza de lado até 60% do raio do corpo para contorná-lo, como a correção de quinas dos RPGs de visão de cima. Sem isso, um degrau de um pixel na máscara parava o personagem em área aberta. O teste [movement.mjs](../../../../motor/tests/movement.mjs) procura esses pontos de travar nos dois mapas. Na varredura fina da 0.10.16, o total caiu de 1.492 para 22 em Grünwald e de 1.262 para 6 em Vadronia.

Telhados, paredes, copas, troncos, cercas, água, canteiros e objetos sólidos bloqueiam pelo contorno que ocupam na tela. Baú, caixote, livro de registro e pedra marcada são desenhados sobre a pintura e também bloqueiam. O ponto de interação de cada um fica à frente do objeto.

## Decisões sobre a pintura

- **Regra geral (edição 3).** O que parece chão deve ser chão. Cada bolsão fechado foi revisto contra a pintura. Pátios, margens e ruas que o jogador vê como acessíveis ganharam ligação, mesmo quando a passagem pintada é estreita ou um objeto a estreita. Mesas e muros baixos bloqueiam pela base, onde tocam o chão, e não pelo desenho inteiro. Assim cabe um corredor entre eles. Cercas bloqueiam do topo dos postes à base, para que o personagem nunca apareça em cima delas.
- **Pátio da estalagem.** O pátio é transitável, e o portão funciona como abertura. As duas mesas e o barril bloqueiam pela base. Baú da jornada, reserva da estalagem, Otto e a reunião sob chuva continuam na estrada, diante do portão.
- **Quintal da fazenda.** A entrada pelo vão sudeste leva ao terreiro diante da casa. A faixa de grama ao sul liga a estrada sul à porteira da lavoura. Como a faixa pintada entre a casa e a cerca é mais estreita que o corpo, o chão encosta na base de pedra da casa. A carroça e os fardos bloqueiam, e o canto atrás da carroça continua fechado, porque a própria carroça o tapa na pintura.
- **Outras aberturas em Grünwald.** O caminho atrás das bancas do mercado leva até as casas do norte. A margem oeste do riacho, entre o lago e o riacho, é acessível pela fileira de pedras ao lado da cabeceira oeste da ponte. A passagem tem só a largura das pedras e não pisa na água. O cantinho de grama ao sul dos barris do ancoradouro também é transitável. A faixa de grama a leste da cerca do trigal liga a estrada leste à faixa sul. O entulho e o pilar da ruína e os barris do ancoradouro bloqueiam onde estão desenhados.
- **Viela da estalagem.** O caminho pintado entre a estalagem e a forja leva à margem do lago. Ele foi alargado para 30 a 36 px da pintura, o bastante para o corpo e para as rotas dos moradores.
- **Ponte do ancoradouro.** O tabuleiro tem 31 px entre os guarda-corpos. A cabeceira oeste desce para a trilha de areia, que passa ao norte dos barris até o ancoradouro.
- **Lavoura.** Os corredores pintados têm 15 a 18 px, menos que o corpo. A colisão abre três corredores de 30 px sobre os caminhos de terra. São o eixo norte, a faixa transversal e o eixo sul até a porteira. Os canteiros e a cerca continuam fechados.
- **Forja.** O telheiro com o rebolo é sólido. O chão diante da fornalha e da bigorna é transitável a partir da praça.
- **Campo ao norte da ponte.** O gramado florido entre as pedras do riacho e as copas, a leste do riacho, é transitável a partir da cabeceira leste da ponte.
- **Sem sobreposição de telhados.** A colisão fecha todo o chão sob telhados e copas, então nenhum desenho precisa passar por cima do personagem. A sobreposição antiga do guarda-corpo da ponte cobria o personagem no tabuleiro e foi retirada, assim como as dos telhados.
- **Acampamento.** A passagem entre o toco e a fogueira foi alargada para o corpo alcançar o centro.
- **Vadronia (0.10.95).** Na pintura no estilo de Grünwald, tudo bloqueia e os ajustes liberam só o que é chão pintado: a escadaria, a avenida, a rua leste-oeste com a praça da fonte, o largo do mercado com a rua oeste e o pátio de cargas do sudeste, ligado à avenida por uma laje. A fonte e as bancas bloqueiam. Os quarteirões, com casas, quintais e jardins, ficam fechados.
- **Vadronia (0.10.22 a 0.10.94).** A cidade compacta era traçada à mão. A avenida, a praça em volta da fonte, a escadaria, a rua transversal, o terraço da Guilda pelos degraus do meio, a rua oeste ao lado do mercado, a faixa de grama entre a padaria e a avenida, o gramado sob a oficina e a frente do armazém são transitáveis. Os lampiões bloqueiam só a base do poste. O quintal murado do noroeste, o pátio de cargas cercado e o jardim murado do sudeste não têm entrada desenhada e ficam fechados. O portão continua até a linha de viagem.

## Regenerar

Requer Python 3 com numpy, scipy, scikit-learn, opencv-python e Pillow.

```powershell
node tools/colisao/pontos.mjs                                 # pontos em ciano para a malha de revisão
python tools/colisao/gerar_mascara.py                         # reclassifica e aplica os ajustes
python tools/colisao/gerar_mascara.py --sem-classificador     # só reaplica os ajustes
npm --prefix motor test
npm --prefix motor run art:walk
```

`npm --prefix motor run art:preview` grava em `local-artifacts/novos-mapas/` uma captura de cada mapa com a malha em vermelho e os corpos dos inimigos em amarelo. Desde a 0.10.45, a sobreposição usa a mesma câmera do mundo, inclusive no salão, no Arquivo e na cripta. Antes, nos mapas maiores que a tela, ela saía deslocada do desenho.

Para corrigir uma área, acrescente uma linha em `ajustes.json` com o retângulo, o polígono ou a faixa em pixels da pintura. A base classificada também pode ser pintada num editor de imagem. Substitua `tools/colisao/<zona>-classificada.png` e rode com `--sem-classificador`: os ajustes, o fechamento de bolsões, o arredondamento e a exportação são refeitos.
