# Editor de cenários

O editor monta cenários com o chão pintado em células, as construções, árvores e objetos já pintados para o jogo, criaturas e itens. O que se monta nele vale no jogo: em Grünwald e Vadronia, por cima da pintura e na jornada normal; num cenário novo, num lugar próprio chamado **Oficina**.

## Como abrir

- **Pelo jogo.** Abra `Jogar Projeto R.exe` e, na tela de título, escolha **Editor de cenários**. O editor abre na mesma janela. **Voltar ao jogo**, no canto superior direito, retorna ao título.
- **Pelo endereço.** Com o jogo aberto pelo executável, o editor também fica em `http://127.0.0.1:47615/motor/editor/`.
- **Sem o executável.** Qualquer servidor de arquivos na raiz do repositório serve, por exemplo `npx http-server` e o endereço `/motor/editor/`. Nesse caso, os cenários ficam guardados no navegador.

## Como usar

1. Escolha o cenário na lista do alto: **Grünwald** e **Vadronia** editam uma camada por cima da pintura; **Clareira de exemplo** é um lugar inteiro montado no editor; **Novo** cria um lugar vazio com o tamanho e o chão escolhidos.
2. Na paleta da esquerda, escolha uma aba (**Chão**, **Construções**, **Natureza**, **Objetos**, **Castelo e interiores**, **Criaturas**, **Itens**) e clique numa peça.
3. Clique no mapa para colocar. Com uma textura de **Chão**, clique e arraste para pintar; **Apagar chão** remove a pintura e o que está embaixo volta a aparecer.
4. Em **Mover**, clique num objeto para selecionar e arraste para mudar de lugar. O painel da direita muda o tamanho, espelha, liga ou desliga a colisão, duplica e apaga.
5. **▶ Testar** abre o jogo dentro do editor, com o herói no ponto que está no centro da vista. É uma partida de Laboratório só na memória e não mexe nas jornadas. **F2** volta ao editor.
6. **Salvar** grava para o jogo usar. Se o jogo estiver aberto em outra janela, aperte **F5** nele para carregar a versão nova.

Atalhos: roda do mouse aproxima e afasta; botão direito, ou espaço e arrastar, move a vista; **Delete** apaga; **Ctrl+D** duplica; **F** espelha; **[** e **]** diminuem e aumentam; setas ajustam a posição (com Shift, de 8 em 8); **Ctrl+Z** e **Ctrl+Y** desfazem e refazem; **G** mostra a grade; **Esc** solta a peça da mão.

**Colisão** mostra em vermelho o que já bloqueia na pintura, em laranja o que o cenário acrescenta e, em azul, os pontos que nada pode prender: chegadas, passagens, postos e paradas dos moradores e pontos de interação. Um objeto sólido em cima de um desses pontos aparece com contorno tracejado e não bloqueia no jogo, para ninguém ficar preso; o painel avisa quando isso acontece.

## Onde o jogo usa cada coisa

| O que | Grünwald e Vadronia | Cenário novo (Oficina) |
|---|---|---|
| Chão pintado | Por cima da pintura | Chão do lugar |
| Objetos | Sim, com colisão na base | Sim, com colisão na base |
| Água pintada | Bloqueia | Bloqueia |
| Criaturas | Ficam guardadas, mas não entram no jogo | Aparecem a cada visita |
| Itens | O herói recolhe uma vez por jornada | Voltam a cada visita |
| Lanterna, braseiro, lareira e castiçal | Acendem à noite | Sem ciclo de noite na Oficina |

A Oficina joga o último cenário novo salvo. No jogo, abra o Laboratório e use **ESC · Laboratório · Visitar Oficina**. As jornadas normais não levam até ela por enquanto; ligar um cenário novo ao mapa com uma passagem é o próximo passo natural.

## Onde os cenários ficam

Com o executável, cada cenário salvo é um arquivo `cenario-<nome>.json`, e a lista dos cenários novos fica em `cenarios-indice.json`, na mesma pasta dos saves (`%APPDATA%\Projeto R\saves`). O editor só lê e grava esses arquivos e nunca abre as jornadas. Sem o executável, ficam no armazenamento do navegador. **Versão do jogo** apaga a sua versão e volta à que vem com o jogo.

Para um cenário vir junto com o jogo para todo mundo, use **Exportar** e entregue o `.json` ao Claude ou ao Codex. Ele entra em `motor/game/data/cenarios/` e é registrado em `builtInScenes` de [scenes.js](../../motor/game/scenes.js). A versão salva pelo jogador continua tendo precedência no computador dele.

## Para quem programa

- Formato, validação, colisão e pontos protegidos: [scenes.js](../../motor/game/scenes.js). O cenário é JSON (formato 1) com `chao.tipos` e `chao.linhas` compactos (um caractere por célula de 16 unidades), `objetos`, `criaturas` e `itens`, em unidades do mundo com (0,0) no centro do mapa. A separação de chão, objetos e colisão segue o [formato de mapas do Tiled](https://doc.mapeditor.org/en/stable/reference/json-map-format/).
- Desenho, compartilhado entre o jogo e o editor: [scene-art.js](../../motor/game/scene-art.js). O chão é pintado em blocos de 128 unidades guardados no cache de superfícies. Os chãos naturais ganham borda irregular; calçamento, lajes, assoalho e piso da cripta ficam retos.
- Paleta (peça, largura no mundo e base que bloqueia): [scene-pieces.js](../../motor/game/data/scene-pieces.js). Uma peça nova precisa do PNG em `motor/assets/new-world/prop/` e de uma linha nessa lista.
- Texturas de chão: `npm --prefix motor run art:tiles` grava `motor/assets/cenario/chao/` (128 × 128, repetem sem emenda, semente fixa).
- A sessão aplica o cenário em `Session.collisionIn`, `scenePiles` e `place`. A camada de Grünwald que vem com o jogo está em [village.json](../../motor/game/data/cenarios/village.json). Testes em [scenes.mjs](../../motor/tests/scenes.mjs).

## Primeira revisão (0.10.71)

- Grünwald ganhou lanternas na praça, na estrada oeste e na estrada leste, um banco e um canteiro junto à forja, e uma carroça com barris na entrada do acampamento. As lanternas acendem à noite.
- A Clareira de exemplo mostra o que dá para montar só com o editor: lagoa com areia e píer, estradas de terra, praça calçada com poço e bancas, estalagem, forja, casa da curandeira, mata nas bordas, dois lobos, um bandido e dois itens.

[Clareira no jogo](cenarios/clareira-no-jogo.jpg) · [Clareira no editor, com a colisão à mostra](cenarios/editor-clareira.jpg) · [Editor com Grünwald](cenarios/editor-grunwald.jpg) · [Grünwald à noite com as lanternas](cenarios/grunwald-lanternas-noite.jpg)
