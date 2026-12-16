# Guia de estilo dos mapas

Desde a 0.10.95, todo mapa do jogo segue a pintura de **Grünwald** (`motor/assets/new-world/terrain/village.png`). Marcos aprovou essa pintura e reclamou que a cidade, o castelo e a cripta pareciam outro jogo. Antes de pintar ou gerar um mapa novo, confira cada item abaixo.

## Acabamento na 0.10.140

- Em Grünwald, as bandeirolas acompanham as bordas dos toldos da feira. Em Vadronia, os estandartes azul-petróleo e ouro ficam nas faces das torres do portão sul. São desenhos estáticos em coordenadas do mundo, integrados ao cache do distrito. Não alteram colisões.
- Os tapetes do Salão e do Arquivo usam filetes e bordados distribuídos a partir dos eixos centrais. A cripta mantém a silhueta das colunas, com lascas, relevos e luz nas runas.
- A direção das sombras externas acompanha a hora. Sob chuva ou neblina, a projeção perde força. À noite, uma faixa de luz de um pixel dentro do sprite fica voltada para a fonte mais próxima. Sem uma fonte próxima, a borda superior recebe luz fria. As máscaras acompanham cada pose e são reutilizadas. Desligar a atmosfera animada mantém apenas a iluminação básica e as sombras de contato.
- O marcador de objetivo mantém o mesmo tamanho na tela entre mapas. Os painéis usam ardósia escura, metal envelhecido e rebites, com as dimensões anteriores.
- Para revisar o acabamento, confira a praça de manhã, o portão ao entardecer, a leitura dos personagens às 21h e a simetria dos interiores. Rode `node r.mjs mapas` para validar renderização e circulação.

## Referência

A referência é o recorte da praça, das casas e da mata de Grünwald, de (600, 440) a (2600, 1560) na pintura de 3344 × 1882. Ele é o `grunwald_reference()` de [unify-paint.py](../../motor/art-tools/unify-paint.py) e está no SpriteCook como `estilo-grunwald` (asset `81fbd58a-f5c5-4b11-b6e7-e5bad4fbfad8`), para servir de `style_asset_ids` em toda geração.

## Regras

| Aspecto | Regra |
|---|---|
| Câmera | Vista de cima em 3/4, alta. Telhados e topo dos muros aparecem de cima, e a fachada da frente aparece embaixo. Não use planta reta nem isometria. |
| Escala | Uma casa tem de 3 a 4 vezes a altura do herói, e uma porta tem a altura de uma pessoa. Em pixels da pintura, isso dá de 130 a 180 px de largura por casa em Grünwald (escala 0,75) e de 160 a 230 px em Vadronia (escala 0,6). Pedras de calçamento e tábuas são pequenas, com 1/4 a 1/3 da altura do herói. |
| Traço | Pintura à mão com acabamento de pixel art, contorno marrom-escuro suave (nunca preto puro), volume com 3 ou 4 tons por material e nada de gradiente liso. |
| Luz | Fim de tarde, vinda de cima à esquerda. A sombra cai para baixo e para a direita, e as janelas ficam acesas em âmbar. |
| Paleta | Terrosa e um pouco dessaturada: oliva `#8b883f`, musgo `#6a6e31`, mata `#303326`, terra `#4e462d`, madeira `#6c4e36` e `#866142`, pedra quente `#a08361` e `#b39273`, palha `#cda37d` e `#c8955e`, telha `#a67445`, água `#497172`. Não use verde-limão, azul-piscina nem vermelho puro. |
| Materiais | Telhados de barro gasto, ardósia escura ou palha. Paredes em enxaimel com base de pedra. Muralhas e castelo em pedra cinza-quente com musgo no rejunte. Ruas de pedras miúdas e irregulares, sem padrão repetido. |
| Detalhe | Há sempre vida entre as construções: vasos, barris, cercas, canteiros, flores, árvores frondosas. Nenhuma área grande fica lisa, exceto o chão onde se anda. |
| Chão andável | O que parece chão é chão. Ruas, praças e pátios são largos o bastante para o corpo (14 unidades do mundo mais folga) e a colisão segue a pintura. |

## Como fazer um mapa novo

1. **Guia.** Monte uma colagem no tamanho final, com a planta já certa: muralhas, ruas e quarteirões nos lugares onde a colisão e os moradores precisam deles, e casas recortadas de Grünwald na escala certa. Para Vadronia, as casas foram coladas em 1,25 × o tamanho da vila. O guia de Vadronia está em [vadronia-guia-0.10.95.jpg](novos-mapas/fontes/vadronia-guia-0.10.95.jpg).
2. **Geração.** No SpriteCook, use `edit_asset_id` = guia e `style_asset_ids` = `estilo-grunwald`, com `gpt-image-2`, qualidade `low`, 16:9, `pixel:false` e `bg_mode:"include"` (2 créditos). O prompt pede para manter a planta e repintar no estilo da referência, e lista os materiais da tabela acima. Guarde o original em `docs/arte/originais/`.
3. **Acabamento.** Rode `python3 motor/art-tools/unify-paint.py <zona>`. Ele cobre os respingos azuis que o gerador deixa entre as casas e puxa a cor 60% para a de Grünwald (média e contraste de cada canal Lab).
4. **Colisão.** Trace os retângulos em `tools/colisao/ajustes.json` e depois rode `node tools/colisao/pontos.mjs`, `python tools/colisao/gerar_mascara.py <zona>`, `npm --prefix motor test` e `npm --prefix motor run art:walk`.
   Em salas com planta fixa, a geração tende a mudar a proporção. Nesse caso, recorte o chão e as paredes da geração e monte a sala na planta exata, como faz `castle-rooms.py`.
5. **Conferência.** Capture o mapa novo e Grünwald na câmera do jogo e ponha os dois lados a lado. Se não parecerem o mesmo jogo, o mapa não está pronto.

## Situação por mapa

| Mapa | Estado |
|---|---|
| Grünwald | Referência. |
| Vadronia | Repintada na 0.10.95 sobre a mesma rede de ruas, com casas do tamanho das da vila. [Antes e depois](vadronia-unificada-0.10.95.jpg) |
| Salão e Arquivo | Repintados na 0.10.97 (`art-tools/castle-rooms.py`): lajes com sol das janelas em arco no salão e tábuas no Arquivo. A parede do fundo ganhou fachada e passou a ter 54 unidades de fundo. [Antes e depois](castelo-unificado-0.10.97.jpg) |
| Cripta | Repintada na 0.10.98 (`art-tools/crypt-terrain.py`). As câmaras usam a mesma pedra quente do salão, com juntas marrons, e a muralha norte tem arcos e tochas. Cada estilo leva um tom por cima: terra e musgo, umidade fria ou runas violeta. A cripta fica mais escura que a vila. [Antes e depois](cripta-unificada-0.10.98.jpg) |
