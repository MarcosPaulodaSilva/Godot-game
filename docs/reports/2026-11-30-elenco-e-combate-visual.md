# Grünwald · Elenco e animações de combate

## Elenco

Os 17 personagens ganharam novas silhuetas e retratos. Os perfis têm troncos mais estreitos, e o elenco se distingue pelo desenho do rosto, pelos penteados, pelos acessórios e pelas roupas de cada função. A paleta humana usa pele muito clara, com sombras em rosa acinzentado e rubor suave. Eliza e Nicasia são loiras, seguindo os sprites nomeados do snapshot Unity. Todos usam células de 24 × 32 pixels e o mesmo ponto de contato dos pés com o chão. Os NPCs usam uma pose estática por direção.

## Protagonista e equipamentos

- O protagonista usa quatro quadros de caminhada e quatro de corrida para cada direção. A distância percorrida determina a troca de quadros. A esquiva, a guarda, o impacto e as ações de espada e arco usam poses próprias.
- Espada, espadão, adaga, arco e escudo têm sprites desenhados para o mundo do jogo. A posição de cada empunhadura vem do quadro do personagem. As lâminas ficam na mão esquerda e sua ordem de desenho muda de acordo com a vista.
- O golpe de espada tem preparação, corte e recuperação. A lâmina, o rastro e a área de dano conservam a direção escolhida no começo do ataque. O rastro acompanha a ponta na janela de impacto e o contato produz faíscas. A adaga tem um rastro curto de estocada.
- O arco tem pose de disparo e flecha com ponta e penas. O escudo sobe na guarda e brilha durante a janela de aparo. O Pulso Arcano usa um anel curto sincronizado à duração do efeito.
- A seta dourada de mira foi retirada. A câmera antecipa o deslocamento do protagonista. Os controles continuam em WASD e Shift, Espaço para esquiva, esquerdo para atacar, direito para defender, Q para alternar arma e R para o Pulso.

## Referências e manutenção

O snapshot Unity vincula a espada à empunhadura e descreve como preservar o lado anatômico quando troca a vista. O demo da GDQuest mostra estágios de ataque legíveis. Pixel Origins separa caminhada, corrida e janela de colisão. Foram consultados para comparar comportamento e leitura do golpe. [Snapshot Unity do Projeto R](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56/blob/main/PROJECT_STATE.md) · [Repositório histórico](https://github.com/MarcosPaulodaSilva/Projeto-R) · [Demo A-RPG da GDQuest](https://github.com/gdquest-demos/godot-make-pro-2d-games) · [Pixel Origins V2](https://github.com/Blue-Shell-Studios/Pixel-Origins-V2).

O desenho original do elenco e das armas fica em [draw_cast.py](../../tools/art/draw_cast.py). O script gera as texturas e as coordenadas das mãos no mesmo passo. Para regenerar a partir da raiz do projeto, execute o comando abaixo com Python e Pillow disponíveis.

~~~powershell
$env:PYTHONDONTWRITEBYTECODE = "1"
python tools/art/draw_grunwald.py
~~~

## Validação

- Importação de uma cópia limpa com o Godot 4.7.2.
- Regressão de jornada para as quatro vistas dos NPCs e retenção da pose parada. Regressão jogável para os ciclos de passada, esquiva, direção do golpe sob mudança de mira, colisão real, escudo e aparo, disparo e Pulso.
- Inspeção no renderizador OpenGL e captura da caminhada, corrida e combate com entradas do jogo.
