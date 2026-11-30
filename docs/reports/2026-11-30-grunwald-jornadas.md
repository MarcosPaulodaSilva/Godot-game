# Projeto R · Grünwald e jornadas

A versão local integra a nova jornada no Godot 4.7.2. A composição da vila usa um terreno contínuo, materiais de estrada e de praça com bordas suaves e os recortes revisados de casas e árvores. A primeira versão mostrava listras de estrada se repetindo na grama e fragmentos de outros objetos perto das copas. Os recortes e a composição foram refeitos a partir das imagens exportadas pelo jogo.

## Comparação com os repositórios anteriores

| Fonte | O que foi recuperado |
| --- | --- |
| [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R) | O índice de referências, o acervo visual e a base do Unity foram cruzados com a bíblia e com o estado atual. |
| [Projeto-R-2026-10-06_00-13-56](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56) | Os códigos de interação, elenco e serviços e os atlases usados pelo Unity orientaram as funções da vila, o poço, o descanso, o treino, a apresentação das ferramentas e os equipamentos. |
| Protótipo HTML | A versão executável não apareceu nas árvores principais dos dois repositórios consultados. O conteúdo narrativo e os sistemas legados documentados no prompt mestre e nos snapshots preservados em docs/references serviram de fonte. |

Os telhados azuis, as roupas dos moradores e a silhueta do protagonista vêm dos materiais anteriores. As animações foram recortadas e reorganizadas em folhas menores, com a caminhada avançando pela distância percorrida. Os retratos identificados usam os nomes antigos, com Konrad escrito com K. Gerda, Elsbeth, Brunna e Helga preservam as funções do jogo e usam variações baseadas nos atlases anteriores.

O catálogo abre as coleções visuais do protagonista, da vila, dos Morigan e do castelo. Os retratos da realeza e as referências do castelo servem à consulta. Essas personagens só entram no jogo quando a história chegar lá.

## Jornada e sistemas jogáveis

- Menu inicial com Jogar, Opções e Sair. Três jornadas normais e Laboratório. A primeira jornada mantém compatibilidade com o arquivo legado e o laboratório tem arquivo próprio. Salvar e carregar ficam no ESC.
- Konrad patrulha a praça antes do convite. A confiança é calculada pelos feitos registrados. Com três feitos distintos, falar com ele o transforma em companheiro. Eliza pede a entrega da colheita, Henning aceita ferro, Helga recupera vida e fôlego, Marta indica as ervas e Bran orienta sobre a floresta. O poço recupera fôlego e o treino informa o dano dos golpes.
- A noite tem seis janelas de incursão de sombras e um limite de quatro simultâneas. Os moradores mantêm as rotinas de abrigo e as sombras somem ao amanhecer. A origem da ameaça continua em aberto.
- O catálogo consulta todos os 73 itens mesmo fora do inventário. O Gerente de inventário continua usando os identificadores existentes. A cripta entrega um fragmento único e Brunna libera a Lâmina do Marco após a vitória.
- O Laboratório oferece relógio, pausa, coordenadas, teleporte, vida, stamina, moedas, itens e controle do recrutamento. A ferramenta só está disponível quando o slot de testes é o ativo.
- As músicas originais foram convertidas para Ogg para execução no Godot. Há quatro faixas ligadas ao título, à vila, à cripta e ao Guardião e seis efeitos de combate, aparo e baú. A tela de opções ajusta música e efeitos de forma independente.

## Validação e limites

- Importação no Godot 4.7.2, smoke de combate, regressão jogável e regressão de jornadas. A regressão de jornadas executa uma partida de teste isolada, confirma a criação dos slots, o bloqueio do painel dev nas jornadas normais, o recrutamento e o carregamento pelo menu inicial.
- A versão gráfica foi inspecionada em capturas do título, seleção de slots, vila, catálogo, diálogo com Konrad e ferramentas do Laboratório. O roteiro gráfico usa entradas encenadas por código.
- Cutscenes foram adiadas por decisão de Marcos. Capitais, reinos posteriores e sistemas mais profundos de relações civis, ferimentos e companions permanecem como expansão de roteiro. Ícones são feitos por famílias e raridades, e algumas variantes compartilham visual.

## Referências externas

[CodingQuests/godot-save-system](https://github.com/CodingQuests/godot-save-system) para seleção de slots e formato persistente. [GodotGameDemo](https://github.com/MikaSwissRoll/GodotGameDemo) para organizar a entrada na vila, o comércio e os encontros de ação em cenas distintas. [JaiGod/rpg-pixel-pack](https://github.com/JaiGod/rpg-pixel-pack) para comparar a leitura de edifícios, personagens e galeria de equipamentos. Os gráficos executados vieram do acervo do Projeto R ou foram compostos para este jogo.
