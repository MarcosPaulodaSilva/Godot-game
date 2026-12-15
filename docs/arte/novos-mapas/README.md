# Novas plantas de Grünwald e Vadronia

## Cripta na 0.10.132

As gravuras foscas de `motor/game/crypt-art.js` diferenciam as salas pela pedra central, pelos três raios da Sentinela, pelos losangos do Ossuário, pelas setas do Colosso e pelas duas incrustações laterais da nave. O tapete central fica livre.

As marcas de combate em `motor/game/crypt-effects.js` usam o chão como referência. As esferas azuis deixam uma cauda e mudam para verde após aparo. A faixa de investida tem setas, a onda abre um círculo e a runa dourada tem dois quadrados entrelaçados. O contorno em movimento alcança a borda no instante do golpe.

## Detalhes desenhados na 0.10.130

As esquadrias e placas de Grünwald e Vadronia estão em `motor/game/data/facades.js`. Os centros usam a grade do distrito a partir do canto superior esquerdo. As luzes noturnas em `lights.js` usam os pixels da pintura de origem. Ao mover uma janela, confira a posição nas duas escalas. A caneca identifica a estalagem, a balança marca o comércio e a bigorna distingue a forja de Vadronia.

O módulo `motor/game/interior-detail.js` desenha arandelas, urnas e os livros dentro da moldura original de cada estante. A disposição depende da posição da estante e permanece estável entre visitas. Os fundos pintados e sprites originais continuam no projeto.

## Fachadas na 0.10.129

As duas localidades voltam a usar as casas pintadas no terreno. As oito fachadas avulsas da 0.10.125 saíram dos mapas de campanha. Os sprites seguem disponíveis no editor.

Em Vadronia, a loja de palha acompanha a linha da feira e o lote truncado a sudoeste usa uma construção do próprio mercado, espelhada e com janelas voltadas à muralha. Os recortes ficam em `district-props.js` e são compartilhados entre jogo, mapa de pausa e editor. A fumaça e a iluminação usam as coordenadas das pinturas em `ambient.js` e `lights.js`. A máscara de circulação permanece intacta.

## Personagens na 0.10.128

A grade de 480 × 270 continua no fundo. Herói, moradores e inimigos usam os sprites de origem na resolução lógica da câmera, sem a redução de paleta do terreno. Um contorno escuro de um pixel e luz nas bordas superiores ajudam a distinguir as silhuetas. A escala física e o enquadramento permanecem os da 0.10.127.

Ao revisar uma pose, confira também a mão sobre o equipamento e a passagem atrás dos móveis. A composição por profundidade ocorre depois da ampliação do chão e antes da iluminação ambiente.

## Escala e cor na 0.10.127

Em 960 × 540 o mundo usa uma grade de 480 × 270. A câmera usa zoom 2 na vila, cidade e castelo. A cripta mantém a visão de combate com zoom base 1,5. O movimento da câmera acompanha a grade. Para comparar a arte, use PNG na resolução original.

O módulo `pixel-art.js` reduz as pinturas e sprites por tamanho, escolhe as cores da paleta comum e guarda o resultado antes da iluminação. Os originais continuam disponíveis para retratos e para o mapa de pausa. Os tapetes recebem a trama depois da conversão do piso para manter as linhas contínuas.

No exterior a altura dos adultos fica próxima à das portas. As mesas do salão têm largura 66 e as do arquivo 64 em unidades do mundo. As cadeiras ficam 22 unidades atrás das mesas.

## Revisão pela câmera do jogador na 0.10.126

- Em Grunwald, o abrigo deixa o banco visível e a luz noturna acompanha a lanterna da margem. Confira a ponte também sob chuva.
- Ao se aproximar do portão sul de Vadronia, o jogador vê o caminho de pedra liberado sob a grade. Confira a passagem nos dois sentidos.
- Nos interiores pequenos, a câmera ajusta o enquadramento. Verifique os cantos do salão e a leitura junto às estantes.
- Na cripta, degraus iluminados indicam as passagens abertas. O altar usado perde o brilho. Os avisos devem deixar visíveis o herói e os chefes, incluindo o rosto do Colosso.

## Composição dos cenários na 0.10.125

As pinturas de base continuam intactas. A versão jogável combina as pinturas com as fachadas, copas e objetos de [district-props.js](../../../motor/game/data/district-props.js). O jogo, a miniatura no mapa e o editor usam a mesma composição. Para revisar casas cortadas, confira o conjunto renderizado. Abrir só o PNG de terreno mostra o desenho anterior.

Em Vadronia, a Guilda fica a oeste da avenida do castelo. As lojas ficam ao sul da praça, o sobrado fica junto à muralha e o armazém acompanha o pátio de cargas de Rikard. Em Grünwald, a casa diante da forja tem fachada completa. O cais, a feira e a fazenda receberam provisões. As bases ficam sobre áreas sólidas existentes. As chaminés das peças usam a mesma proporção dos sprites no editor. As demais fontes de luz e fumaça usam os pontos das pinturas em `lights.js` e `ambient.js`.

No castelo, as passadeiras acompanham a soleira e os tapetes menores seguem os centros das mesas. O Arquivo tem doze estantes em duas fileiras, com um corredor central. Os obstáculos das cinco câmaras da cripta usam a textura da alvenaria e o mesmo desenho no jogo e na prévia do editor. A prévia exibe uma planta fixa.

## Grünwald

A jornada nova começa na estrada sul, de onde se chega à praça. O caminho principal se divide entre a horta e a trilha da ruína. Estalagem, forja e casa da guarda ficam a oeste. Ao leste, a curandeira tem um jardim e a fazenda tem canteiros, cercas e entradas próprias. A pedra marcada fica no caminho da margem aberta. A vistoria de Nicasia segue esse caminho até o ponto diante da ponte. O abrigo ou a lanterna aparece junto à cabeceira após a decisão do terceiro capítulo. A estrada leste termina no acampamento.

[Desenho de Grünwald](village.png) · [Captura no motor](village-in-game.png) · [Colisões na revisão 0.10.3](village-hitboxes.png)

Na 0.10.5, a Pedra Marcada ganhou um contorno maior e um ponto de exame em solo livre no lado leste. Um sinal curto aparece durante a busca de Gerda quando o caminho até o ponto está visível e próximo. O sinal desaparece depois do exame. Um teste de entrada percorreu a margem e examinou a pedra com E. A caminhada automatizada na janela nativa verificou que a base bloqueia o personagem e permite recuar. [Captura no jogo](marked-stone-in-game.png) · [Referência de interações locais do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

## Vadronia

Na 0.10.22, Vadronia foi redesenhada como uma cidade compacta de 1920 × 1080 pixels. Cerca de 14 construções aparecem na mesma escala dos personagens: uma casa tem cerca de três vezes a altura do herói, e as portas têm a altura de uma pessoa. A pintura entra no mundo em escala 0,6, o que dá 1152 × 648 unidades, quase o tamanho de Grünwald na tela. Os personagens mantêm o tamanho que têm na vila. Antes, a capital ficava em escala 0,61 e os personagens eram reduzidos a 81%, e mesmo assim tinham a altura das casas.

O portão sul abre para a avenida, que passa pela praça da fonte e chega à escadaria do castelo. A rua transversal liga a Guilda, o mercado coberto, a padaria, a oficina e a casa do nordeste. Signe trabalha no terraço da Guilda, ao lado do livro. Mathilde fica entre a padaria e a avenida, com os sacos de farinha e o baú da jornada. Rikard cuida da frente do armazém, ao lado do pátio de cargas cercado. A passagem do castelo fica no alto da escadaria.

Na 0.10.95, a cidade foi repintada no estilo de Grünwald, seguindo o [guia de estilo](../GUIA-DE-ESTILO.md). As ruas, a praça, o portão e a escadaria continuam nos mesmos lugares, mas as casas agora têm o tamanho das casas da vila, com mais construções por quarteirão. O mercado ficou num largo a oeste e o pátio de cargas no sudeste. [Antes e depois](../vadronia-unificada-0.10.95.jpg) · [Guia da geração](fontes/vadronia-guia-0.10.95.jpg).

[Desenho de Vadronia](city.png) · [Cidade nova no jogo, em 1920 × 1080](vadronia-compacta-no-jogo.jpg) · [Malha de colisão](colisao/city-malha.jpg) · [Prompt do desenho](fontes/PROMPTS.md#vadronia-compacta)

Signe, Mathilde e Rikard têm frente, costas e perfis próprios. O sprite muda conforme a direção da rotina ou da conversa. A captura mostra os três nos postos da cidade compacta, ao lado do herói em 1920 × 1080: Signe no terraço da Guilda, Mathilde entre a padaria e a avenida, e Rikard na frente do armazém. [Moradores na cidade nova](city-residents-in-game.jpg) · [Atlas original](fontes/city-residents.png).

Konrad, Nicasia e Beatrice receberam as quatro direções com a capa e a ombreira, o livro e as vestes da regente preservados como referência de identidade. O novo atlas foi conferido na ronda, no Arquivo e no salão. [Capturas e poses](story-residents-in-game.jpg) · [Atlas original](fontes/story-residents.png).

## Interiores Morigan

O Salão Morigan preserva o corredor de audiência. Os postos retomam o sprite original das mesas de conselho, com 76 unidades em vez de 100 e colisão reduzida na mesma proporção. Cada posto tem assento de trabalho, castiçal e um banco de espera junto à circulação. As arandelas ficam na parede do fundo, junto às lareiras.

No Arquivo, as estantes originais formam o acervo de fundo e duas alas de consulta com corredores abertos. O posto central reúne o atendimento e os registros de Nicasia. Cada ala tem um atril de consulta e uma mesa de leitura com cadeira. Os pontos de contato dos móveis definem suas colisões. As rotas permitem chegar à frente das estantes e das mesas, e a porta lateral continua ligada à audiência.

A entrada, o tapete principal e o trono compartilham o eixo x = 0. O Salão coloca as mesas em x = ±184 na mesma linha, com cadeiras, bancos e castiçais espelhados. No Arquivo, o balcão de consulta fica no eixo central, as estantes usam colunas separadas por 60 unidades e suas frentes ficam em duas linhas. Os postos de leitura ficam em x = ±173, com mesas, assentos, tapetes, atris e castiçais alinhados. A lateral do Salão usa o mesmo intervalo para a pedra da soleira e o vão na colisão. As duas passagens reutilizam recortes da alvenaria próxima para fazer a junção com a pintura.

Os tapetes vinham inclinados na perspectiva da pintura, e o recorte da soleira cortava o último ornamento. O motor prolonga as lajes e tábuas das faixas vizinhas por baixo da antiga área do tapete. Os novos tapetes vermelho e verde usam textura da pintura, mas têm bordas e losangos desenhados no eixo da entrada. Ambos acabam antes da soleira.

A chegada de Grünwald tem um poste de madeira ao lado da Estrada Real. No portão sul de Vadronia, um quadro de avisos com brasão azul e base de pedra fica junto à margem da avenida. Ambos usam a camada de objetos posicionáveis, com colisão na base e a pista livre. As pinturas externas e as coordenadas de viagem continuam sendo a referência do terreno.

[Planta interna](../../../motor/game/data/castle-interiors.js) · [Preparo do mobiliário](../../../motor/art-tools/furniture-props.mjs) · [Objeto, camada e colisão no formato de mapas do Tiled](https://doc.mapeditor.org/en/stable/reference/json-map-format/).

Na 0.10.97, os pisos foram repintados no estilo de Grünwald por `motor/art-tools/castle-rooms.py`, e a parede do fundo passou a ter 54 unidades. [Antes e depois](../castelo-unificado-0.10.97.jpg).

## Arte e colisão

O protagonista tem frente, costas, perfil esquerdo e perfil direito. A caminhada alterna os dois passos com uma pose intermediária. A corrida tem dois passos próprios, e a esquiva baixa a postura sem mudar o ponto de apoio dos pés. A animação acompanha o movimento efetivo, inclusive nas paredes. Seis moradores usam as quatro vistas próprias descritas acima. A cripta distingue as câmaras pelo piso, pelos braseiros e pelos selos. [Corrida e esquiva](hero-motion-in-game.jpg) · [Arte e validação da cripta](../../project-state/CRIPTA.md).

Desde a versão 0.10.2, as pinturas são os próprios cenários externos: Grünwald tem 1672 × 941 pixels e, desde a 0.10.22, Vadronia tem 1920 × 1080. O preparo copia os arquivos para a pasta do motor. A câmera reduz as imagens proporcionalmente. Os telhados e as copas dos dois mapas bloqueiam o movimento pela máscara de colisão.

Desde a 0.10.19, o Canvas acompanha a resolução real da janela, até 3 pixels por ponto da tela lógica de 960 × 540. A câmera amplia o mundo 1,5 vez e mostra 640 × 360 unidades. O preparo recorta personagens com 168 pixels de altura, objetos com 240 pixels e o castelo com 420 pixels. Esses tamanhos ficam acima do tamanho em que os sprites aparecem na tela. Na vila, cada pixel da pintura ocupa cerca de 2,3 pixels de uma tela de 1920 × 1080. [Captura em 1920 × 1080](camera-nativa-vila.jpg) · [Câmera](../../../motor/engine/camera.js) · [Resolução do Canvas](../../../motor/engine/engine.js).

Os arcos de passagem têm contornos de interação próprios. A cor e a forma da arte continuam no PNG. A edição desses contornos segue o princípio das camadas de objetos do Tiled. [Objetos e colisões no Tiled](https://docs.mapeditor.org/en/stable/manual/objects/).

Desde a 0.10.14, a colisão é uma máscara traçada pixel a pixel sobre as próprias pinturas, com um classificador de cor e textura e ajustes manuais. Telhados, paredes, copas, troncos, cercas, água, canteiros e objetos bloqueiam pelo contorno que ocupam na tela. Chão, trilhas, tabuados, portões abertos e corredores pintados são transitáveis. Quando um corredor pintado é mais estreito que o corpo, a colisão o alarga até caber. O que parece chão é chão. Pátios, margens e ruas que se veem acessíveis têm ligação com o resto do mapa. Ficam fechadas só as frestas sob copas e as áreas que a pintura isola de verdade, como as pedras do lago. A arte, a ordem de desenho e a colisão continuam em camadas separadas, como no formato de mapas do Flare. [Formato de mapas do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files) · [Como a máscara é feita e as decisões sobre a pintura](colisao/README.md).

O mapa do ESC mostra as pinturas externas em miniatura. A legenda distingue passagens abertas e fechadas. Na cripta, o mapa mostra os portões nos pontos em que bloqueiam o corpo. Os portões mudam com as vitórias. Baús abertos e avisos de área dos chefes ficam visíveis durante a expedição.

[Instruções de geração da arte](fontes/PROMPTS.md) · [Planta da versão jogável](../../../motor/game/data/districts.js) · [Código de colisões](../../../motor/game/regions.js) · [Máscaras e ajustes](colisao/README.md)

## Revisão de arte da 0.10.23

[Antes e depois na câmera do jogo](revisao-arte-antes-depois.jpg).

- **Escala.** Uma porta da vila mede cerca de 25 unidades, e os moradores tinham 38. Agora os moradores têm 34 e o herói 36, com variação de porte por personagem (`residentBuild` em [map-art.js](../../../motor/game/map-art.js)). Vadronia usa a escala própria da pintura compacta (`actorScale` em [districts.js](../../../motor/game/data/districts.js)).
- **Quadros do herói.** As folhas `hero` e `hero-motion` são recortadas numa escala única por folha, e a altura de cada quadro acompanha a pose. A folha de movimento foi pintada maior, e o fator 0,88 iguala as cabeças, medidas nas vistas de frente (48 px contra 55 px).
- **Armas na mão.** O herói desenha o ícone do item equipado. Os ícones de lâminas dividem uma escala única em [item-icons.mjs](../../../motor/art-tools/item-icons.mjs): o montante ocupa o quadro, a espada 85% e as facas 60%. O capuz ganhou desenho próprio, e a calça de capitão ficou em aço escuro.
- **Objetos provisórios.** O baú aberto passou a ser o baú pintado escurecido. O livro da Guilda virou o atril do Arquivo, o altar virou a pedra marcada, o abrigo da ponte virou a barraca e as flores da cerimônia usam o canteiro pintado.
- **Noite.** O véu noturno passou de 32% para 56%. Os seis lampiões de Vadronia, as tochas do castelo, o forno da padaria e as fogueiras e janelas de Grünwald foram marcados à mão sobre as pinturas em [lights.js](../../../motor/game/data/lights.js).
- **Interiores.** O preparo desenha lajes de tamanhos variados, com duas unidades de textura por unidade do mundo, e paredes com topo iluminado e sombra no chão.
- **Interface.** O mapa do ESC usa a pintura em miniatura, sem as listras da malha de colisão. O diálogo mostra o rosto de quem fala, recortado da vista de frente. O título deixa Grünwald visível atrás do nome do jogo.

## Resolução do vilarejo e dos retratos (0.10.24)

A pintura de Grünwald é desenhada a partir de uma versão com o dobro da resolução, 3344 × 1882 ([village-hd.jpg](village-hd.jpg)). Antes, cada pixel da pintura ocupava cerca de 2,3 pixels de uma tela de 1920 × 1080 e saía borrado. A versão ampliada foi feita com o modelo geral do Real-ESRGAN, que preserva a textura das pedras, telhados e madeira, e depois reduzida com Lanczos. A pintura original de 1672 × 941 continua sendo a referência das coordenadas, da colisão e das ferramentas de máscara. O `art:prepare` converte a versão ampliada para o cenário.

Os rostos das conversas saem dos recortes em tamanho original das folhas de personagens. Eles são ampliados com o modelo de anime do Real-ESRGAN, sobre a cor do painel, e gravados com 360 × 420 pixels em `motor/assets/new-world/portrait/`. O quadro do retrato chega a 120 × 140 pontos. Em uma tela de 640 × 360, ele se reduz para caber ao lado da conversa.

[Ferramenta de ampliação](../../../tools/arte/ampliar.py) · [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN).

## Revisão de arte periódica

`npm --prefix motor run art:review` grava em `local-artifacts/revisao-arte/` as capturas usadas na revisão de arte. Elas mostram cada zona de dia, Grünwald e Vadronia às 22h, uma conversa com retrato e a tela de título, todas na câmera do jogo em 1920 × 1080. Para comparar duas versões, rode o script também num `git worktree` do commit anterior e veja as imagens lado a lado.

## Reproduzir as prévias

```powershell
npm --prefix motor ci
npm --prefix motor run art:prepare
npm --prefix motor run art:preview
npm --prefix motor test
```

A prévia é gravada em `local-artifacts/novos-mapas/`. Os arquivos com sufixo `-hitboxes.png` mostram as colisões efetivamente usadas pelo motor sobre a arte. A entrada é `createMapRuntime`. [Entrada do motor](../../../motor/game/runtime.js).

Saves anteriores conservam inventário, missões e estado dos encontros. Ao carregar uma jornada antiga salva do lado de fora, o jogo usa uma chegada segura no cenário redesenhado. O controle de versões dos mapas migra coordenadas externas uma vez e mantém os dados da cripta e dos interiores.

A migração da pintura de Vadronia mantém as posições dos inimigos e o posto de Konrad em saves de Grünwald feitos na malha imediatamente anterior. A varredura de quinas usa as dimensões de cada pintura. [Teste de migração](../../../motor/tests/smoke.mjs) · [Varredura](../../../motor/tests/movement.mjs).

## Caminhada e contato com a malha

A 0.10.14 foi validada sobre a máscara nova. O teste de caminhada percorre 87 pontos em 17 trajetos com o controle automatizado e pressiona 16 obstáculos, com recuo depois de cada contato. A varredura em células de quatro unidades executou 122 mil tentativas de movimento e 13 mil testes na velocidade do dash. Nenhum deles invadiu um obstáculo, e nenhuma diagonal livre parou o corpo. A auditoria de quinas amostra o trajeto a cada meio pixel. Na contagem antiga, uma diagonal que roçava a quina de um retângulo de 1 px podia passar entre duas amostras.

[Relatório da 0.10.14, com antes e depois e a rodada no navegador](../../reports/colisao-sobre-pinturas/RELATORIO.md).

Os trajetos cobrem a viela até a margem, o ancoradouro, a ponte, a forja, o portão do pátio, a lavoura, a fazenda, o acampamento, a ruína e a estrada real. Em Vadronia, cobrem a avenida com a praça e a escadaria, o terraço da Guilda, a rua oeste ao lado do mercado, a beira da avenida junto à padaria, a rua leste até a casa azul e a frente do armazém.

```powershell
npm --prefix motor run art:walk
```

Os PNGs e relatórios JSON ficam em `local-artifacts/collision-walk/`. As linhas verdes mostram os percursos e o âmbar mostra bolsões fora da área alcançada pela varredura, inclusive terreno do outro lado da muralha. Para apresentar os quadros em SDL, a mesma tarefa aceita como argumento o caminho do módulo nativo.
