# Grünwald · Vila, fazenda e Ruína do Marco Partido

## Percurso

- A praça é a chegada do jogador e cruza as estradas principais. A Guilda fica ao norte, a forja a oeste, as bancas voltadas para o poço e a estalagem no pátio oeste. Os caminhos chegam à frente das construções e os moradores aparecem perto dos seus serviços.
- A estrada leste se divide depois da vila. A placa indica a subida ao nordeste para o Marco Partido e a trilha ao sudeste para a clareira dos bandidos. O acampamento fica atrás da faixa de árvores ao lado da fazenda.
- A fazenda tem um ramal da estrada, casa, área de carga, cerca com passagem, quatro canteiros de cores distintas e um corredor central. Eliza fica perto da caixa da colheita. As árvores se concentram nas bordas, no pomar e no bosque.
- O portal fica sob o arco da ruína, com paredes parcialmente desmoronadas, degraus, piso quebrado e luz violeta. A entrada com E exige os três relatos da vila. A saída da cripta devolve o jogador ao ponto usado na entrada. Um save antigo que cair dentro de uma nova colisão volta à praça. Uma jornada antiga salva na cripta retorna pela nova trilha.

## Arte e manutenção

Os novos gráficos jogáveis foram desenhados do zero em uma paleta compartilhada. Cada personagem tem quatro poses estáticas de 24 × 28 pixels e o mesmo ponto de contato com o chão. Movimento e mira escolhem a direção conforme o personagem, com a pose mantida enquanto está parado. O catálogo ganhou ícones para os 73 itens e a cripta ganhou pisos, paredes, baús e braseiros com a mesma escala visual.

[As posições do terreno e das estruturas](../../tools/art/grunwald_layout.py) são usadas pela cena, pelo fundo do menu e pelo mapa do ESC. A cena gerada é editável no Godot, mas alterações persistentes de posição devem ir na fonte de arte. Os NPCs, as missões e a interação do portal são editados em [scenes/main.tscn](../../scenes/main.tscn). Os PNGs e a cena estão no Git. Para regenerar a arte com Python e Pillow disponíveis e a partir da raiz do projeto, execute o comando abaixo.

~~~powershell
$env:PYTHONDONTWRITEBYTECODE = "1"
python tools/art/draw_grunwald.py
~~~

O acervo original de personagens, mundo e direção de arte segue como fonte de contexto. [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R) · [Snapshot anterior](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56) · [Referências preservadas](../references/README.md).

Precedentes de RPG 2D consultados para o uso de serviços junto às fachadas, caminhos entre áreas urbanas e exteriores e consistência de escala dos sprites. [Godot Town Demo](https://github.com/odylic/godot-town-demo) · [Little Adventure](https://github.com/imikado/dupotLittleAdventure) · [RPG Pixel Pack](https://github.com/JaiGod/rpg-pixel-pack).

## Validação

- Importação de uma cópia do índice Git sem cache no Godot 4.7.2 e regressão de combate em modo headless. Seis imagens históricas estavam nomeadas como PNG, embora fossem JPEG. As extensões e os links da galeria foram corrigidos.
- Regressão jogável percorrendo praça, bosque, fazenda e trilha com entradas de movimento. Pressionar E nos três relatos desbloqueia o portal na própria ruína. A regressão também verifica portões, chefe e retorno em quatro seeds. As vitórias da cripta são assistidas pelo teste.
- Regressão das jornadas com renderização OpenGL para conferir menu, praça, fazenda e ruína. Verifica seleção das quatro direções, permanência da pose, reputação, isolamento dos slots, e recuperação de save quando uma construção nova ocupa a posição antiga.
