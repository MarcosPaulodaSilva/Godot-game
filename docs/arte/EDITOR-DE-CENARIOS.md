# Editor de cenários

O editor monta cenários com o chão pintado em células, as construções, árvores e objetos já pintados para o jogo, criaturas e itens. O que se monta nele vale no jogo: em Grünwald, Vadronia, no Salão Morigan, no Arquivo e na Cripta do Marco Partido, por cima do lugar e na jornada normal; num cenário novo, num lugar próprio chamado **Oficina**, aonde se chega pelo Laboratório ou por uma passagem colocada no mapa.

## Como abrir

- **Pelo jogo.** Abra `Jogar Projeto R.exe` e, na tela de título, escolha **Editor de cenários**. O editor abre na mesma janela. **Voltar ao jogo**, no canto superior direito, retorna ao título.
- **Pelo endereço.** Com o jogo aberto pelo executável, o editor também fica em `http://127.0.0.1:47615/motor/editor/`.
- **Sem o executável.** Qualquer servidor de arquivos na raiz do repositório serve, por exemplo `npx http-server` e o endereço `/motor/editor/`. Nesse caso, os cenários ficam guardados no navegador.

## Como usar

1. Escolha o cenário na lista do alto: **Grünwald**, **Vadronia**, **Salão Morigan**, **Arquivo** e **Cripta** editam uma camada por cima do lugar (a mobília do castelo aparece como fundo); **Clareira de exemplo** é um lugar inteiro montado no editor; **Novo** cria um lugar vazio com o tamanho e o chão escolhidos.
2. Na paleta da esquerda, escolha uma aba (**Chão**, **Construções**, **Natureza**, **Objetos**, **Castelo e interiores**, **Criaturas**, **Itens**) e clique numa peça.
3. Clique no mapa para colocar. Com uma textura de **Chão**, clique e arraste para pintar; **Apagar chão** remove a pintura e o que está embaixo volta a aparecer.
4. Em **Mover**, clique num objeto para selecionar e arraste para mudar de lugar. Para mexer em vários de uma vez, segure **Shift** e clique em cada um, ou arraste uma caixa a partir de um lugar vazio; arrastar qualquer escolhido leva o grupo junto. O painel da direita muda o tamanho, espelha, liga ou desliga a colisão, duplica e apaga. **Leva para** transforma o objeto numa passagem (veja abaixo).
5. **▶ Testar** abre o jogo dentro do editor, com o herói no ponto que está no centro da vista. No alto do teste, **Hora** troca entre manhã, tarde, pôr do sol e noite para ver as luzes. É uma partida de Laboratório só na memória e não mexe nas jornadas. **F2** volta ao editor.
6. **Salvar** grava para o jogo usar e confere os caminhos: se algum objeto fechar o caminho a pé de um morador, de uma passagem ou de um item, o ponto isolado aparece com um X vermelho e o aviso diz o que fazer. **Conferir caminhos**, no painel, faz a mesma conferência sem salvar. Se o jogo estiver aberto em outra janela, aperte **F5** nele para carregar a versão nova.

Atalhos: roda do mouse aproxima e afasta; botão direito, ou espaço e arrastar, move a vista; **Delete** apaga; **Ctrl+D** duplica; **Ctrl+C**, **Ctrl+X** e **Ctrl+V** copiam, recortam e colam (a cópia cai onde está o mouse, também em outro cenário); **Ctrl+A** escolhe tudo; **Shift+clique** soma ou tira um objeto do grupo; **F** espelha; **[** e **]** diminuem e aumentam; setas ajustam a posição (com Shift, de 8 em 8); **Ctrl+Z** e **Ctrl+Y** desfazem e refazem; **G** mostra a grade; **Esc** solta a peça da mão.

**Colisão** mostra em vermelho o que já bloqueia na pintura, em laranja o que o cenário acrescenta e, em azul, os pontos que nada pode prender: chegadas, passagens, postos e paradas dos moradores e pontos de interação. Um objeto sólido em cima de um desses pontos aparece com contorno tracejado e não bloqueia no jogo, para ninguém ficar preso; o painel avisa quando isso acontece.

## Passagens

Qualquer objeto pode virar uma passagem: selecione-o e escolha em **Leva para** um cenário novo. No jogo, ao chegar perto da base do objeto, aparece "E · Entrar em <nome>"; apertar E leva o herói à chegada desse cenário. Dentro do cenário novo, um objeto com **Leva para · de volta para onde o herói veio** devolve o herói ao ponto exato de onde saiu. Assim uma porta, um arco ou a ruína de Grünwald podem levar a um lugar montado no editor, e o lugar a outro. O save guarda em que cenário o herói está e o caminho de volta (`campaign.flags.workshop`). Uma passagem para um cenário que não existe mais só avisa "Esta passagem ainda não leva a lugar nenhum".

## Onde o jogo usa cada coisa

| O que | Grünwald, Vadronia, Salão, Arquivo e Cripta | Cenário novo (Oficina) |
|---|---|---|
| Chão pintado | Por cima da pintura | Chão do lugar |
| Objetos | Sim, com colisão na base | Sim, com colisão na base |
| Água pintada | Bloqueia | Bloqueia |
| Criaturas | Ficam guardadas, mas não entram no jogo | Aparecem a cada visita |
| Itens | O herói recolhe uma vez por jornada | Voltam a cada visita |
| Lanterna, braseiro, lareira e castiçal | Acendem à noite | Acendem à noite (a Oficina tem dia, noite, chuva e névoa) |

Pelo Laboratório (**ESC · Laboratório · Visitar Oficina**), a Oficina joga o último cenário novo salvo. Na jornada normal, chega-se a um cenário novo pelas passagens. O mapa da pausa mostra o nome do cenário aberto e posiciona o herói e os marcadores na escala definida no editor. A cripta muda de planta a cada expedição: o editor mostra as cinco câmaras (desde a 0.10.96, cada uma é um mapa pequeno separado, com o nome em cima) na primeira planta, e a colisão e a conferência de caminhos valem para as três plantas, câmara por câmara, a partir da escada de cada uma.

## Onde os cenários ficam

Com o executável, cada cenário salvo é um arquivo `cenario-<nome>.json`, e a lista dos cenários novos fica em `cenarios-indice.json`, na mesma pasta dos saves (`%APPDATA%\Projeto R\saves`). O editor só lê e grava esses arquivos e nunca abre as jornadas. Sem o executável, ficam no armazenamento do navegador. **Versão do jogo** apaga a sua versão e volta à que vem com o jogo.

Para um cenário vir junto com o jogo para todo mundo, use **Exportar** e entregue o `.json` ao Claude ou ao Codex. Ele entra em `motor/game/data/cenarios/` e é registrado em `builtInScenes` de [scenes.js](../../motor/game/scenes.js). A versão salva pelo jogador continua tendo precedência no computador dele.

## Para quem programa

- Formato, validação, colisão e pontos protegidos: [scenes.js](../../motor/game/scenes.js). O cenário é JSON (formato 1) com `chao.tipos` e `chao.linhas` compactos (um caractere por célula de 16 unidades), `objetos`, `criaturas` e `itens`, em unidades do mundo com (0,0) no centro do mapa. A separação de chão, objetos e colisão segue o [formato de mapas do Tiled](https://doc.mapeditor.org/en/stable/reference/json-map-format/).
- Desenho, compartilhado entre o jogo e o editor: [scene-art.js](../../motor/game/scene-art.js). O chão é pintado em blocos de 128 unidades guardados no cache de superfícies. Os chãos naturais ganham borda irregular; calçamento, lajes, assoalho e piso da cripta ficam retos.
- Paleta (peça, largura no mundo e base que bloqueia): [scene-pieces.js](../../motor/game/data/scene-pieces.js). Uma peça nova precisa do PNG em `motor/assets/new-world/prop/` e de uma linha nessa lista.
- Peças desenhadas para o editor (sarcófago, coluna quebrada, entulho, ossos, velas, urna, pilha de livros): `npm --prefix motor run art:props` (art-tools/scene-props.mjs, pixel art ampliada 3×, semente fixa).
- Texturas de chão: `npm --prefix motor run art:tiles` grava `motor/assets/cenario/chao/` (128 × 128, repetem sem emenda, semente fixa). Os chãos de pedra marcados com `kit:true` em `scene-pieces.js` (paralelepípedos, lajes da capital, os três pisos da cripta e pedra com musgo) vêm de `python3 art-tools/stone-tiles.py`, com o mesmo relevo do chão novo da cripta e de Vadronia; o `art:tiles` os pula.
- A sessão aplica o cenário em `Session.collisionIn`, `scenePiles`, `useDoor` e `place`; `cutOffPoints` (scenes.js) faz a conferência de caminhos do editor. As camadas que vêm com o jogo estão em [cenarios/](../../motor/game/data/cenarios/). Testes em [scenes.mjs](../../motor/tests/scenes.mjs).

## Primeira revisão (0.10.71)

- Grünwald ganhou lanternas na praça, na estrada oeste e na estrada leste, um banco e um canteiro junto à forja, e uma carroça com barris na entrada do acampamento. As lanternas acendem à noite.
- A Clareira de exemplo mostra o que dá para montar só com o editor: lagoa com areia e píer, estradas de terra, praça calçada com poço e bancas, estalagem, forja, casa da curandeira, mata nas bordas, dois lobos, um bandido e dois itens.

[Clareira no jogo](cenarios/clareira-no-jogo.jpg) · [Clareira no editor, com a colisão à mostra](cenarios/editor-clareira.jpg) · [Editor com Grünwald](cenarios/editor-grunwald.jpg) · [Grünwald à noite com as lanternas](cenarios/grunwald-lanternas-noite.jpg)

## Segunda revisão (0.10.72)

- Passagens entre os lugares do jogo e os cenários novos, com volta ao ponto de saída e save no meio do caminho.
- Salão Morigan e Arquivo editáveis.
- Conferência de caminhos ao salvar. Foi ela que mostrou que dois bancos dos lados da fonte de Vadronia fechavam a avenida para Signe e o portão do castelo; ficaram de fora.
- Vadronia ganhou uma banca de feira com barris e caixote na rua oeste, onde Mathilde já atende ao meio-dia.

[Vadronia com a banca](cenarios/vadronia-banca.jpg) · [Salão no editor, com uma passagem nos barris](cenarios/editor-salao.jpg)

## Terceira revisão (0.10.73)

- A cripta aceita camada. A camada que vem com o jogo põe sarcófagos, colunas quebradas, entulho, ossos, urnas, velas e pedra com musgo nas três câmaras, longe dos portões, dos chefes e da saída; vale nas três plantas.
- Salão Morigan: tapete verde sob a mesa do conselho, urnas ao lado do trono, estandarte, braseiros e pilha de livros. Arquivo: duas estantes novas, tapete vinho sob a mesa de leitura, urnas, velas e livros.
- Paleta: aba **Cripta** e sete peças novas; chãos **Tapete vinho**, **Tapete verde** e **Pedra com musgo**. As velas no chão acendem à noite como os castiçais.

[Cripta, Arquivo e Salão no jogo](cenarios/cripta-e-castelo-0.10.73.jpg)

## Quarta revisão (0.10.74)

- Vários de uma vez: Shift+clique, caixa de seleção, Ctrl+A. Mover, setas, F, [ e ], Duplicar e Apagar valem para o grupo todo.
- Copiar e colar (Ctrl+C, Ctrl+X, Ctrl+V): a cópia mantém a arrumação e cai no mouse. Dá para montar uma barraca com barris e caixotes uma vez e repetir em outro canto ou em outro cenário.
- A Oficina passou a ter dia, noite e tempo, como Grünwald e Vadronia, e toca a música de Grünwald. Lanternas, braseiros e velas dos cenários novos acendem à noite. A noite da Oficina não traz os ataques noturnos da vila.
- No teste do editor, o seletor **Hora** troca a hora na hora.

## Quinta revisão (0.10.75): segunda passada em Grünwald e Vadronia

- Grünwald: lanternas na saída sul, no caminho da ruína e no canto da lavoura, para as estradas não ficarem no escuro à noite; coluna quebrada e entulho na clareira da ruína; canteiro e pedra na estrada sul.
- Vadronia: barris e caixote ao lado da casa azul do leste, banco junto ao poço e canteiro no pátio oeste.

![Grünwald à noite: saída sul, caminho da ruína e lavoura](cenarios/grunwald-noite-segunda-passada.jpg)

- Tudo conferido com a conferência de caminhos e o teste de rotas (art:walk). Uma carroça na rua oeste foi descartada porque cobria um ponto protegido, e um banco que caía na porta da Guilda mudou para junto do poço.

## Sexta revisão (0.10.81): chão novo da cripta e de Vadronia

Marcos pediu a base refeita, não enfeites por cima. Agora o próprio chão é outro:

- **Cripta**: lajes irregulares com relevo e luz do noroeste, rejunte fundo, lascas, rachaduras, terra e musgo na antecâmara, poças na galeria e frestas de luz violeta na nave do Guardião, que ganhou um corredor de lajes grandes até a saída. Muralhas de verdade no contorno (topo, face com pilastras ao norte, sombra no chão) e as divisórias montadas com a mesma pedra. As muralhas bloqueiam o corpo (`cryptPerimeter` em `regions.js`); as manchas quadradas de "pedra com musgo" da camada saíram, e as peças junto às paredes foram puxadas para dentro.
- **Vadronia**: todo o chão por onde se anda foi refeito seguindo a malha de colisão. A avenida do castelo virou paralelepípedos em fiadas, a praça ganhou uma roda de pedras em volta da fonte, as ruas laterais e os pátios viraram lajes irregulares, com musgo só nas juntas, meio-fio escuro junto às paredes e sombra de casas, postes e canteiros no chão. Casas, muralha, fonte, canteiros e faixas de grama continuam da pintura.
- **Editor**: as mesmas pedras viraram chão de pintar. **Paralelepípedos**, **Lajes da capital**, **Piso da cripta** e **Pedra com musgo** foram trocados pela pedra nova (os cenários salvos continuam valendo), e há dois chãos novos: **Cripta úmida** e **Cripta com terra**.
- Geradores (rodar a partir de `motor/`, precisam de Python com numpy e Pillow): `art-tools/crypt-terrain.py` (chão e `crypt-wall.png`), `art-tools/stone-tiles.py`; as peças comuns estão em `art-tools/stone_kit.py`. O `art:prepare` não grava mais o chão da cripta nem o de Vadronia.

[Antes e depois](cenarios-antes-depois-0.10.81.jpg)

## Sétima revisão (0.10.82): peças da cripta com volume

Sarcófago (com a figura deitada em relevo na tampa), coluna quebrada (fuste com caneluras e quebra clara), entulho, urna de barro, ossos e velas foram refeitos por `python3 art-tools/crypt-props.py`, pintados 9 vezes maiores com luz do noroeste e reduzidos com filtro, no mesmo tamanho das antigas (a largura no mundo e a colisão não mudaram). O `art:props` agora só grava a pilha de livros.

[Antes e depois das peças](pecas-cripta-0.10.82.jpg)

## Oitava revisão (0.10.83): portões da cripta

Os portões viraram grades de ferro entre dois batentes de pedra, como as muralhas: fechados mostram as barras sobre um vão escuro, com a placa da runa da câmara acesa no meio; abertos mostram a soleira e só os dentes da grade erguida no alto. Desenho em `paintGate` (`motor/game/crypt-art.js`), sem gradientes, para funcionar em qualquer canvas. [Antes e depois](portoes-cripta-0.10.83.jpg)

## Nona revisão (0.10.84): Vadronia mais nítida

O calçamento novo ganhou o mesmo acabamento da pintura (bordas nítidas e menos tons), e o chão velho que sobrava dentro dos retângulos bloqueados (cantos em volta dos telhados, alpendres e canteiros) também foi trocado por lajes: `city-terrain.py` procura o bege liso da pintura antiga encostado no chão andável. Casas, muralha e grama continuam da pintura. [Antes e depois](vadronia-0.10.84.jpg)

## Décima revisão (0.10.85): vida ambiente nas peças

Algumas peças soltam vida sozinhas quando o cenário é jogado (Testar ou Oficina), sem nada a configurar:

- Casa de campo, estalagem, forja, casa da fazenda, sobrado e padaria: fumaça saindo da chaminé (espelhar a peça troca a chaminé de lado).
- Forja, braseiro e lareira de pedra: faíscas subindo; o braseiro também solta fumaça.
- Canteiro florido: borboletas de dia, quando não chove.
- Poste de lanterna: mariposas em volta da luz à noite.

As chaminés estão marcadas em `motor/game/data/ambient.js` (`pieceAmbient`); uma peça nova com chaminé ganha fumaça com uma linha ali. A opção de efeitos do jogo desliga tudo.

## Décima primeira revisão (0.10.89): moradores

A aba **Moradores** põe figurantes de pé: trabalhador, carregadora, escrivão, mensageiro, guarda, nobre e três viajantes. Escolha um na paleta e clique no mapa. No painel da direita:

- **Fala**: o que ele diz num balão quando o herói chega perto (até 140 letras). Em branco, ele só fica ali.
- **Espelhar**: para que lado ele olha quando o herói está longe. De perto ele vira para o herói.

Moradores não bloqueiam a passagem e valem em todos os cenários, inclusive nas camadas de Grünwald, Vadronia, Salão, Arquivo e cripta. Os personagens da história não estão na lista, para não aparecerem duas vezes. O limite é 24 por cenário, e eles entram no copiar e colar, na caixa de seleção e no Ctrl+A como os outros.

## Décima segunda revisão (0.10.90): peças de campo

Peças novas na paleta: **Fogueira** e **Lenha empilhada**, **Monte de feno** e **Placa de caminho** (aba Objetos) e **Arbusto** (aba Natureza). A fogueira solta faíscas e fumaça e acende uma luz à noite, como o braseiro. Para refazer os desenhos: `python3 art-tools/outdoor-props.py` dentro de `motor/`.

## Décima terceira revisão (0.10.92): casas, muralha e grama de Vadronia

A pintura inteira da capital foi redesenhada no SpriteCook, mantendo a planta: a pintura original foi cortada em 9 pedaços sobrepostos e cada um foi editado pedindo a mesma cidade mais nítida (telhas em fiadas, enxaimel limpo, muralha com rejunte e luz do noroeste, grama com tufos e flores). `art-tools/city-hd.py` alinha os pedaços à pintura (desvios de até 4 px medidos por correlação) e junta os 9 sem emendas em `docs/arte/novos-mapas/city-hd.png`; os ids no SpriteCook e o prompt ficam em `docs/arte/novos-mapas/spritecook-vadronia.json`. `art-tools/city-terrain.py` passou a usar essa versão como base e repavimenta o chão andável por cima, com as máscaras de chão e grama ainda tiradas da pintura original. A colisão (`colisao-city.json`) não mudou. [Antes e depois](vadronia-casas-0.10.92.jpg)

