# Colisão traçada sobre as pinturas

Desde a versão 0.10.14, Grünwald e Vadronia usam as pinturas aprovadas sem alteração. A colisão é uma máscara do mesmo tamanho de cada pintura (1672 × 941). Branco bloqueia, preto é chão.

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
3. Em Vadronia, sólidos grandes perdem 4 px de borda. A pintura da capital está em escala 0,61, e várias ruas têm a largura exata do corpo. Postes, lampiões e barris ficam intactos.
4. Áreas de chão sem ligação com a chegada viram sólido. O cálculo considera o raio do corpo. Isso fecha frestas sob copas, pátios cercados e vielas mais estreitas que o corpo.
5. Degraus de 1 a 2 px são arredondados para o corpo deslizar sem travar em quinas que não aparecem na pintura.
6. A máscara é exportada como faixas horizontais. O motor aplica a mesma transformação da pintura em `regions.js`.
7. No motor, um passo reto que esbarra na ponta de um contorno desliza de lado até 60% do raio do corpo para contorná-lo, como a correção de quinas dos RPGs de visão de cima. Sem isso, um degrau de um pixel na máscara parava o personagem em área aberta. O teste [movement.mjs](../../../../motor/tests/movement.mjs) procura esses pontos de travar nos dois mapas. Eram 1.492 em Grünwald e 1.262 em Vadronia na varredura fina, e agora são 22 e 6, todos em pontas largas e visíveis.

Telhados, paredes, copas, troncos, cercas, água, canteiros e objetos sólidos bloqueiam pelo contorno que ocupam na tela. Baú, caixote, livro de registro e pedra marcada são desenhados sobre a pintura e também bloqueiam. O ponto de interação de cada um fica à frente do objeto.

## Decisões sobre a pintura

- **Regra geral (edição 3).** O que parece chão deve ser chão. Cada bolsão fechado foi revisto contra a pintura. Pátios, margens e ruas que o jogador vê como acessíveis ganharam ligação, mesmo quando a passagem pintada é estreita ou um objeto a estreita. Mesas, muros baixos e cercas bloqueiam pela base, onde tocam o chão, e não pelo desenho inteiro. Assim cabe um corredor entre eles.
- **Pátio da estalagem.** O pátio é transitável, e o portão funciona como abertura. As duas mesas e o barril bloqueiam pela base. Baú da jornada, reserva da estalagem, Otto e a reunião sob chuva continuam na estrada, diante do portão.
- **Quintal da fazenda.** O terreiro de terra diante da casa e do galpão é transitável a partir da porteira. A carroça e os fardos bloqueiam, e a cerca sul bloqueia pela base.
- **Outras aberturas em Grünwald.** O caminho atrás das bancas do mercado leva até as casas do norte. A margem oeste do riacho, entre o lago e o riacho, é acessível pelas pedras ao lado da cabeceira oeste da ponte. A faixa de grama a leste da cerca do trigal liga a estrada leste à faixa sul. O entulho e o pilar da ruína e os barris do ancoradouro bloqueiam onde estão desenhados.
- **Viela da estalagem.** O caminho pintado entre a estalagem e a forja leva à margem do lago. Ele foi alargado para 30 a 36 px da pintura, o bastante para o corpo e para as rotas dos moradores.
- **Ponte do ancoradouro.** O tabuleiro tem 31 px entre os guarda-corpos. A cabeceira oeste desce para a trilha de areia, que passa ao norte dos barris até o ancoradouro.
- **Lavoura.** Os corredores pintados têm 15 a 18 px, menos que o corpo. A colisão abre três corredores de 30 px sobre os caminhos de terra. São o eixo norte, a faixa transversal e o eixo sul até a porteira. Os canteiros e a cerca continuam fechados.
- **Fazenda.** O quintal com feno, carroça e telheiro fica cercado. A entrada pelo vão sudeste leva à porta e à faixa de grama ao sul, que liga a estrada sul à porteira da lavoura.
- **Forja.** O telheiro com o rebolo é sólido. O chão diante da fornalha e da bigorna é transitável a partir da praça.
- **Campo ao norte da ponte.** O gramado florido entre as pedras do riacho e as copas, a leste do riacho, é transitável a partir da cabeceira leste da ponte. A margem oeste do riacho continua fechada, porque a pintura não liga esse gramado a nenhum caminho.
- **Sem sobreposição de telhados.** A colisão fecha todo o chão sob telhados e copas, então nenhum desenho precisa passar por cima do personagem. A sobreposição antiga do guarda-corpo da ponte cobria o personagem no tabuleiro e foi retirada, assim como as dos telhados.
- **Acampamento.** A passagem entre o toco e a fogueira foi alargada para o corpo alcançar o centro.
- **Vadronia.** Avenida, adro, escadaria, rua oeste, rua leste, pátio da Guilda, praça da esquina do mercado e pátio de cargas são transitáveis. A rua diagonal e o jardim do bairro nordeste, a escadaria do bairro noroeste, a pracinha ajardinada a oeste e a rua leste até a torre também são transitáveis. Os corredores entre as bancas do mercado continuam fechados por serem mais estreitos que o corpo. A muralha fecha o campo fora dela, e o portão continua até a linha de viagem.

## Regenerar

Requer Python 3 com numpy, scipy, scikit-learn, opencv-python e Pillow.

```powershell
node tools/colisao/pontos.mjs                                 # pontos em ciano para a malha de revisão
python tools/colisao/gerar_mascara.py                         # reclassifica e aplica os ajustes
python tools/colisao/gerar_mascara.py --sem-classificador     # só reaplica os ajustes
npm --prefix motor test
npm --prefix motor run art:walk
```

Para corrigir uma área, acrescente uma linha em `ajustes.json` com o retângulo, o polígono ou a faixa em pixels da pintura. A base classificada também pode ser pintada num editor de imagem. Substitua `tools/colisao/<zona>-classificada.png` e rode com `--sem-classificador`: os ajustes, o fechamento de bolsões, o arredondamento e a exportação são refeitos.
