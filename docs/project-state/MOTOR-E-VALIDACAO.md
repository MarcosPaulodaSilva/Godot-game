# Motor e validação

## Organização

`motor/engine/` guarda os serviços sem regra de jogo. Nenhum arquivo dessa pasta importa `game/`. A ligação entre os dois lados fica em `game/runtime.js`.

| Arquivo | Responsabilidade |
|---|---|
| `engine/engine.js` | Ciclo: Canvas, densidade de pixels, câmera, passo fixo e os ganchos `onUpdate(dt)` e `onDraw(ctx, w, h, alpha)` |
| `engine/frame-clock.js` | Passo fixo de 1/60 s com até seis passos de recuperação por quadro |
| `engine/frame-stats.js` | FPS e tempo médio de lógica e de desenho, usados pelo painel F1 |
| `engine/camera.js` | Câmera com suavização, limites do mapa e arredondamento ao pixel real |
| `engine/collision.js` | Corpos circulares contra retângulos e círculos, com grade espacial |
| `engine/surface-cache.js` | Pinturas reaproveitadas entre quadros, na densidade de pixels da tela |
| `engine/text-layout.js` | Quebra de linhas com memória, usada pelo HUD e pelos painéis |
| `engine/save.js` e `engine/file-storage.js` | Slots com cópia de segurança e gravação atômica em disco |

`engine/index.js` exporta tudo isso num só lugar.

`game/version.js` lê a versão de `motor/package.json` (módulo JSON) para o título e a Pausa; é a única importação fora de `engine/` e `game/` aceita pelo teste de arquitetura, além de `engine/file-storage.js`.

Do lado do jogo, `game/session.js` é a jornada em andamento e `game/journey-format.js` é a jornada gravada: limites (pilhas no chão, baús), validação de um save e as migrações de edições antigas. `Session.restore` chama `readJourney` e depois só recoloca moradores.

O teste `tests/architecture.mjs` confere essas fronteiras a cada execução: `engine/` não importa `game/`, `game/data/` não importa regras, só `engine/file-storage.js` usa módulos do Node, não há ciclos de import nem import sem uso.

### Como estender

- **Desenho que se repete.** Use `frame.surfaces.draw(ctx, chave, x, y, w, h, pintar, frame.scale)` no `drawWorld`. A pintura roda uma vez por chave e densidade de pixels. Depois cada quadro faz só um `drawImage`. A chave precisa mudar sempre que o desenho mudar. A alvenaria da cripta usa a posição e o tamanho do bloco como chave. Sem fábrica de superfícies, o cache pinta direto no Canvas com o mesmo resultado.
- **Brilhos e halos.** Use `drawGlow(ctx, x, y, raio, "r,g,b", alfa, {surfaces, scale, stops})`, em `game/atmosphere.js`. O gradiente é pintado uma vez com intensidade total. O alfa escala o brilho, o que equivale a escalar cada parada de cor.
- **Texto com quebra.** Use `wrapText(ctx, texto, largura)` com a fonte já definida. O resultado fica guardado para a mesma fonte, largura e texto.
- **Novos obstáculos.** Use `CollisionWorld.addRect` e `addCircle`. A grade e as rotas em cache se atualizam sozinhas pela `revision`.
- **Ferramentas em Node.** Use `createNodeGame({width, height, pixelRatio, ...})`, em `motor/art-tools/node-host.mjs`, para abrir o jogo completo num Canvas de `@napi-rs/canvas`. Ele já lê as imagens do disco, usa o slot "laboratorio" e liga o cache de superfícies como o navegador. Desde a 0.10.40, `art:preview`, `art:review`, `art:walk` e `bench:frame` usam esse host em vez de montar cada um o seu Canvas falso. As capturas do `art:preview` ficaram iguais às anteriores, com uma exceção: na cripta, as bordas de alguns tijolos se deslocam menos de um pixel, porque agora eles vêm do cache, como no navegador.
- **Campo novo no save.** Valide o campo em `validateJourney`, aceite a ausência dele (saves antigos) e, se a forma mudar, migre em `readJourney`. Antes de integrar, capture a versão publicada anterior em [fixtures/saves](../../motor/tests/fixtures/saves/README.md); o teste `save-compat` abre todas as épocas.
- **Depuração.** F1 mostra FPS, tempo de lógica e de desenho, pior quadro, passos, densidade de pixels, tamanho do cache e a malha de colisão sobre o mapa. O host também pode ligar o painel com `game.debug = true` ou com a opção `debug: true`. A tecla não chega aos controles do jogo.

## Entrada, desenho e áudio

### Movimento e resposta na 0.10.139

A câmera usa a densidade física do Canvas. Uma linha e uma coluna extras no terreno permitem ajustar o recorte sem suavizar os pixels. O corpo, as mãos e o equipamento usam a mesma origem na tela. Na cripta, a influência do chefe sobre a câmera diminui perto das laterais. Durante uma travessia, o primeiro quadro prepara o destino e o restante da saída reutiliza a imagem anterior até escurecer.

A janela para registrar o próximo ataque principal passou de 160 para 200 ms. Um toque ainda executa um golpe. Nos painéis com rolagem, Page Up e Page Down preservam uma linha de contexto. O inventário mantém a rolagem dos detalhes. A correnteza reutiliza o percurso da espuma, o áudio compara distâncias ao quadrado e os painéis reutilizam o cálculo de nível durante cada leitura.

Para conferir a caminhada, rode `node r.mjs teste render passages`. O teste de alinhamento percorre uma reta após contornar o obstáculo da vila nas densidades 1×, 1,5× e 2×. A velocidade, as colisões e a frequência de simulação permanecem inalteradas. Como a câmera detecta movimentos menores, compare também a contagem de quadros em movimento ao interpretar `bench:frame`.

### Polimento da jornada na 0.10.138

- **Mundo e interação.** A fumaça e a névoa acompanham o crepúsculo e os fogos oscilam em ritmos próprios. Um morador que cobre o herói fica parcialmente transparente. A tecla de interação respeita as bordas da câmera e um arco dourado destaca a base do alvo quando há espaço.
- **Rotinas e diário.** Konrad volta ao posto depois da escolta, inclusive após recarregar a jornada. Quando há um único contato em outra região, o objetivo pode indicar o local. Instruções específicas da missão continuam prioritárias.
- **Combate.** A Sentinela indica as três trajetórias e o anel de carga se fecha antes do disparo. A cauda da esfera acompanha sua direção, inclusive ao ser rebatida. Uma barra dourada junto à vida mostra o tempo de contra-ataque restante depois da esquiva perfeita. Em telas estreitas, a barra ocupa temporariamente a faixa de experiência. O primeiro golpe consome a oportunidade.
- **Menus e som.** Rodapés longos podem ocupar duas linhas. O volume dos efeitos em andamento responde aos ajustes e conserva a atenuação por distância. Silenciar interrompe os efeitos ativos.
- **Motor.** Cada consulta a `worldView()` monta uma única lista de itens no chão para decidir o alvo, descrever a ação e desenhar os itens. A lista é renovada na consulta seguinte.
- **Validação.** Use `node r.mjs mapas` e `node motor/bench/playtest.mjs medio 1`. As simulações com os perfis médio (1), hábil (7) e iniciante (42) concluíram o capítulo 5. A revisão visual usou o Canvas do laboratório em 640 × 360 e 960 × 540. A verificação do áudio usou vozes simuladas.

### Fluidez e esquiva na 0.10.137

- O jogo em pixel art reutiliza o quadro quando a tela atualiza entre dois passos de lógica. O relógio continua a 60 Hz. Entrada, foco e redimensionamento solicitam novo desenho. Sem foco, o mundo fica parado após o último desenho. O avanço manual do laboratório e o motor com renderização interpolada continuam desenhando a cada chamada.
- A cripta reúne o terreno e os detalhes fixos numa camada do cache. Com piso personalizado, mantém a ordem de pintura do editor. A iluminação reutiliza o halo do fogo e limita a poeira às luzes visíveis. As urnas reaproveitam o desenho na resolução original.
- A esquiva retém a direção do toque inicial se a tecla ou o analógico voltar ao neutro antes de o comando sair. Uma direção ainda ativa prevalece. Abrir um painel ou perder o foco limpa o comando.
- Em `npm --prefix motor run bench:frame -- 480`, a mediana dos 91 quadros em movimento na cripta caiu de 4,13 para 3,02 ms em Canvas no Node. Na série completa após aquecimento, o percentil 95 caiu de 4,86 para 3,48 ms e o percentil 99 subiu de 143,66 para 150,48 ms. Os picos persistem no laboratório. O teste de 60, 120 e 144 Hz usa agendamento simulado.

### Caminhada na 0.10.136

O cache de superfícies agora guarda o terreno e as fachadas nas coordenadas fixas de cada distrito. Essa camada substitui a cópia da câmera parada da versão anterior e entra na conta dos 32 MiB (cerca de 3,38 MiB na vila e 2,85 MiB na capital). Portão, telhados que encobrem personagens, iluminação e atores mantêm o desenho dinâmico.

Use `npm --prefix motor run bench:frame -- 480`. Após 20 quadros de aquecimento, `movingFrames` conta os quadros em que a câmera mudou de posição e `movingMedianMs` informa a mediana desse grupo, ou `null` se ficou parada. O teste em `tests/render.mjs` compara os pixels da mesma rua após deslocar a câmera e reconstruir a camada.

### Desempenho e memória na 0.10.135

- `npm --prefix motor run bench:view` mede 3.000 consultas a `worldView()` por rodada. Na máquina de desenvolvimento, a mediana caiu de 82,29 para 47,01 ms na vila, de 51,14 para 29,89 ms na capital e de 135,84 para 87,62 ms na cripta. A sessão compartilha os objetivos entre os painéis durante a consulta. O leitor de cenas evita normalizações repetidas.
- Com a câmera parada, a vila e a capital reaproveitam uma camada do terreno e dos prédios. Luz, personagens e passagem do portão continuam dinâmicos. No Canvas em Node a 960 × 540, em 80 quadros com descarte dos 10 iniciais, a mediana por quadro caiu de 4,00 para 2,64 ms na vila e de 4,82 para 2,03 ms na capital. Meça a caminhada separadamente.
- O cache de superfícies mantém até 192 entradas e 32 MiB estimados de pixels RGBA, considerando a escala física. F1 mostra a estimativa. A camada da câmera e as imagens originais ficam fora dessa conta.
- O fluxo Testes no GitHub seleciona `motor` e `tools/jogar` no checkout. O teste do contrato do lançador lê o arquivo Go. Ao criar dependências fora dessas pastas, atualize também `.github/workflows/testes.yml`.

### Revisão em tempo real na 0.10.134

- No navegador, o Laboratório rodou com o motor de mapas, áudio HTML e armazenamento em memória. O percurso usou atalhos de visita entre áreas e controles de movimento, ataque, guarda, pulso e esquiva. Cobriu Grünwald, Vadronia, salão, arquivos, Oficina e as cinco câmaras da cripta. A saída de som do sistema também incluía áudio externo. A conferência usou trechos gravados e a leitura do tempo e volume das faixas em reprodução.
- A chuva passa a entrar e sair em quatro segundos nas mudanças do tempo. Seu ganho caiu de 0,45 para 0,24. O ganho dos tambores passou de 0,55 para 0,40. Ao deixar a luta por outra sala, eles saem em até 0,6 segundo. Na mesma sala, a pausa entre ataques continua preservando a música de combate. Tapetes usam o novo som sintetizado `step-rug.wav`.
- A troca entre caminhada e corrida preserva a fase da passada. Ao mudar de lugar o herói volta à pose de repouso e o aviso local do clima fica para trás. A animação esquece os corpos da câmara anterior. A barra de um inimigo em primeiro plano e o número de dano se afastam do herói em combate próximo. A posição final foi conferida em encontro preparado no Ossuário.
- Os 435 testes passaram, incluindo `motor/tests/live-play.mjs`. A simulação de campanha com o perfil médio e a semente 1 chegou ao fim do capítulo 5 sem resgate. O teste de caminhada não encontrou travamentos de canto em Grünwald e Vadronia.

### Movimento, clima e som na 0.10.133

- A passada do herói acompanha o tempo dos quadros de caminhada e corrida. A defesa, a esquiva, o recuo do arco e o fim do combo usam poses próprias. Os moradores variam o ritmo e fazem um cumprimento curto quando o jogador se aproxima.
- As magias crescem até o alcance do golpe. A guarda indica de onde veio o ataque e o aparo usa dois arcos dourados. Na cripta, a orientação de combate tem prioridade sobre a missão e a carta durante a luta.
- Nas travessias com uma imagem anterior disponível, o jogo escurece a cena de saída por 100 ms e abre a de chegada em 360 ms. Esperar ou dormir no mesmo local preserva a passagem de tempo sem repetir o nome do mapa. Chuva e névoa mudam ao longo de cinco segundos. Os respingos ficam na camada do piso e as luzes do castelo acompanham o horário.
- Os temas regionais mantêm o ponto de reprodução. A transição preserva o equilíbrio entre as faixas durante trocas rápidas de mapa. A percussão de combate tem oito compassos em 20 segundos. Esquiva perfeita, quebra de postura, marca de runa e onda de pedra têm sons próprios. Para reproduzir os arquivos de áudio sintetizados, use `npm --prefix motor run audio:prepare`.
- No Laboratório, os 431 testes passaram. A caminhada automática cobriu 92.672 movimentos em Grünwald e 64.040 em Vadronia sem travamento de canto. Uma campanha simulada com perfil médio e semente 1 passou pelas cinco câmaras e concluiu o capítulo 5. As capturas de movimento, clima e combate incluem situações preparadas. Os testes de mixagem usaram vozes simuladas.

### Cripta do Marco Partido na 0.10.132

- As novas expedições usam `encounterVersion:3`. Nas três plantas, a Escadaria tem quatro inimigos, a Sentinela cinco, o Ossuário quatro, o Colosso seis e o Guardião seis. A rota lateral continua opcional. Expedições das versões 1 e 2 conservam sua formação. A Sentinela passa a ter 76 PV de base e 32 de postura, o Colosso tem 135 PV de base. O primeiro especial do Colosso e do Guardião chega mais cedo e espera o golpe comum terminar.
- `combat.js` e `crypt-effects.js` compartilham os ângulos da salva. A marca da investida e a das runas ficam fixas na posição anunciada. `actor-motion.js` acompanha a técnica, a postura e o recuo. `impact.js` segura brevemente a imagem do golpe após sua resolução, inclusive quando erra. Esses efeitos são transitórios.
- Na nave, o relicário ainda fechado tem prioridade sobre uma missão externa após a vitória. A leitura das inscrições ensina o aparo das esferas. Os avisos de combate indicam a reação e o número da runa.
- Validação no Laboratório com `npm --prefix motor test`, `npm --prefix motor run art:walk` (exteriores) e `node motor/bench/playtest.mjs medio 1` e `iniciante 1`. Ambos os perfis concluíram o capítulo 5 sem resgate. O teste de percurso a pé passou a usar o altar também na segunda visita. A revisão de câmera usou uma campanha automatizada e encontros preparados em 960 × 540. A dificuldade percebida ainda depende de partida humana.

### Exploração, combate e interface na 0.10.131

- O Diário abre o mapa quando há um destino marcado. Esc retorna à missão. Moradores parados olham para o jogador ao serem selecionados, e a tecla de interação substitui o losango sobre o mesmo morador.
- Quando o espaço de formação fica dentro de uma parede, Konrad procura um caminho até o herói e para quando há passagem livre entre os dois.
- Na cripta, apenas os projéteis mágicos iluminam o chão. A câmera antecipa a chegada aos chefes ao norte. O título de entrada procura uma faixa livre e desaparece se faltar espaço.
- O áudio escolhe a instância mais audível de um mesmo efeito no quadro após considerar a distância e o volume individual.

Os 414 testes passaram. As campanhas automatizadas com semente 2 nos perfis iniciante, médio e hábil concluíram o capítulo 5 sem resgates. Uma execução adicional de perfil médio com semente 1 produziu 109 capturas da câmera. O percurso de arte registrou 156.712 movimentos sem travamentos em quinas. As verificações de áudio usaram vozes simuladas.

### Detalhes dos cenários na 0.10.130

O percurso de arte registrou 92.672 movimentos em Grünwald e 64.040 em Vadronia sem travamentos em quinas. A retirada do pedestal sem interação em Vadronia também libera sua colisão. O manifesto do pátio de cargas permanece em [1360, 860] na pintura.

Os 408 testes passaram. A verificação das estantes compara o conteúdo de cada uma e a repetibilidade da disposição. A revisão visual usou posições preparadas de dia e à noite e uma campanha automatizada de perfil médio com semente 1. O comparativo local seleciona oito vistas preparadas e treze pontos equivalentes da campanha.

### Fachadas na 0.10.129

Revisão de Grünwald e Vadronia com duas vistas gerais preparadas, cinco posições de câmera no laboratório e repetição automatizada da campanha de perfil médio, semente 1. Os 407 testes passaram. O percurso de arte verificou 92.672 movimentos na vila e 63.608 na cidade sem travamentos em quinas.

### Personagens na 0.10.128

A câmera amplia o fundo antes de desenhar os personagens e os objetos que podem encobri-los. O teste em 1× e 2× isola o piso dos efeitos atmosféricos e verifica que o herói mantém detalhes menores que os blocos do chão. Os 407 testes passaram. A campanha automatizada de perfil médio e semente 1 permitiu comparar 110 pares de PNGs com enquadramento idêntico.

### Grade de pixels na 0.10.127

O jogo compõe o mundo em meia resolução lógica e amplia sem interpolação. O teste de renderização valida blocos uniformes de 2 × 2 e 4 × 4 em duas densidades de tela. A interface, os comandos e os balões de fala usam a resolução do dispositivo.

A campanha automatizada de perfil médio e semente 1 gerou 110 pares de PNGs nos mesmos instantes da versão anterior. Os 407 testes passaram e o percurso de arte registrou 156.280 movimentos sem travamentos nas quinas.

### Câmera e exploração na 0.10.126

A campanha automatizada de perfil médio e semente 1 completou o capítulo 5 sem resgates. A comparação usou 110 pares de capturas do jogo a 960 × 540 em Grunwald, Vadronia, salão, arquivo e cinco salas da cripta, incluindo o desvio opcional. Percursos adicionais com comandos de teclado simulados e estados preparados conferiram as entradas, a ponte e os interiores sem usar saves pessoais.

Os 406 testes passaram. O percurso de arte registrou 156.280 movimentos sem travamentos em quinas. A suíte de legibilidade cobre câmera, marcadores de interação e interface.

### Cenários na 0.10.125

A [composição dos mapas](../arte/novos-mapas/README.md) preserva o formato de jornada e as máscaras externas. Os testes verificam as bases das peças sobre as áreas sólidas, os tapetes em relação às mesas e à entrada e os efeitos de Vadronia.

Validação local com 403 testes aprovados, 92.672 movimentos em Grünwald e 63.608 em Vadronia sem travamentos nos cantos, sete simulações até o fim do capítulo 5 e abertura das cinco regiões no editor em perfil isolado do Edge. Revisão visual de nove vistas preparadas do Laboratório, incluindo as cinco câmaras da cripta, mais capturas em escala de jogo. Sem partida manual integral.

### Interações na 0.10.124

A posição para caminhar até um banco fica separada do ponto onde a tecla aparece. `waitingPlaces` em `regions.js` associa os dois ao mesmo móvel. O mapa usa o acesso livre e a interação exige proximidade do banco. Os baús, as caixas, a bigorna e o comprovante têm referências visuais próprias. A tecla sobe quando encobriria o rosto do herói.

A espera consulta o objetivo acompanhado e só avança após confirmação. O menu salva após a passagem do tempo. O formato da jornada permanece igual. Validação local em armazenamento de teste com 400 testes, sete simulações até o capítulo 5, rejeição de perfil inválido, capturas em 640 × 360 e caminhada automatizada em Grünwald e Vadronia sem travamentos nos cantos. Sem partida manual integral.

### Exploração na 0.10.123

- M abre o mapa e L abre o Diário. Repita a tecla para voltar ao mundo ou alterne entre os dois painéis. ESC mantém o caminho pela pausa. Um atalho atribuído a outra ação nas opções continua pertencendo àquela ação.
- Tab e Shift+Tab percorrem os botões do Diário e rolam a lista até a seleção. No controle, use o direcional para cima e para baixo. Confirmar uma missão traz a orientação atualizada de volta ao topo.
- O mapa mantém a legenda junto à região e mostra os passos da missão em uma coluna separada a partir de 640 × 360. Passe o mouse pelos marcadores para ler nomes, atividades e condições de acesso. A lista adicional das passagens aparece quando há altura suficiente.
- O relógio usa a mesma hora do mapa e dá lugar à carta ou à barra de chefe. A habilidade mostra os segundos restantes e o custo quando falta fôlego. Durante a pausa, a percussão do combate baixa de volume sem esgotar o tempo de combate.
- A travessia de três horas prevê a chegada com o mesmo cálculo usado na viagem. A previsão avisa quando os moradores estarão recolhidos. Cancelar preserva a hora.

No inventário compacto, a mensagem de sobrecarga ocupa a largura da mochila e desloca os filtros e a grade. O rodapé divide os atalhos entre duas linhas quando necessário. Avisos temporários têm prioridade na primeira linha. O menu de ações fica acima dessa faixa.

O ponto de entrada JavaScript recebe um Canvas do aplicativo. O mesmo ciclo coordena controles, simulação, câmera, áudio e painéis. A simulação avança em passos de 1/60 de segundo, independentemente da frequência de desenho. Cada quadro processa até seis passos de recuperação. Perder o foco pausa a simulação e o áudio, cancela ataques carregados e limpa a entrada. Na retomada, o controle precisa voltar à posição neutra antes de mover ou atacar. Os comandos de combate pressionados no menu não chegam ao jogo quando o painel fecha entre quadros.

```js
import { createGameRuntime } from "./motor/game/runtime.js";

const game = createGameRuntime(canvas, { storage, drawWorld, createVoice, getGamepad, createSurface });
game.start();
// Ao encerrar a tela:
game.dispose();
```

`storage` fornece `getItem` e `setItem`. O padrão é memória temporária. `drawWorld(ctx, view, { camera, alpha, atmosphere, surfaces, scale })` recebe uma cópia dos dados de desenho e trabalha em coordenadas do mundo. `scale` é a ampliação total do mundo em pixels reais, ou seja, o zoom da câmera vezes a densidade do Canvas. `createSurface(w, h)` é opcional. No navegador, o motor usa `OffscreenCanvas`. Em Node, as ferramentas passam `createCanvas` de `@napi-rs/canvas`. No navegador, a densidade do Canvas é recalculada quando a janela ou o Canvas mudam de tamanho, e não mais a cada quadro. Os painéis são desenhados em seguida. `createVoice` e `getGamepad` são opcionais. A trilha tenta iniciar uma vez e aguarda uma interação de teclado ou mouse se o aplicativo bloquear a reprodução automática. Para simular tempo sem iniciar um agendador, use `game.advance(segundos)`. A frequência de quadros varia com a tela, e o agendamento depende do aplicativo. [Documentação do requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

A trilha guarda uma voz por arquivo durante a sessão. Ao trocar de cena, as músicas se cruzam em 1,8 s. A faixa anterior continua avançando enquanto seu volume baixa e pausa ao chegar a zero. Se você voltar durante a transição, o volume volta a subir na mesma voz. Depois da transição, a faixa retoma do ponto em que pausou. Uma faixa que ainda carrega espera para subir. O menu de pausa abaixa o volume, o mudo e a perda de foco pausam as faixas, e fechar o motor descarta as vozes da sessão. Ambiente e tambores têm volumes e transições próprios. [Crossfade de potência constante](https://web.dev/articles/webaudio-intro).

### Teclas, tela cheia e conforto visual

Ao combinar o analógico com o mouse, mantenha o analógico inclinado para andar e use o mouse para mirar. A leitura contínua do analógico preserva a mira do clique. Um novo movimento a partir do centro ou um botão de ação do controle volta a selecionar a mira do controle.

Desde a 0.10.59, Opções lista as 15 ações do teclado (mover, correr, esquivar, atacar e ação da arma sem mouse, trocar de arma, habilidade, interagir, inventário e os três espaços do cinto) com a tecla de cada uma. Clicar ou apertar Enter numa linha espera a tecla nova; ESC cancela, e ESC, F1, F5, F11 e Tab ficam reservados. Uma tecla já usada troca de lugar com a ação que a tinha, como no remapeamento do [Flare](https://github.com/flareteam/flare-engine). As escolhas ficam nas preferências (`keys`, só as teclas mudadas), fora do save da jornada, e "Restaurar as teclas originais" volta ao padrão. `game/keybindings.js` traduz a tecla física para o código que o jogo já lia (KeyW, Space, KeyE...), então menus, simulação e testes continuam com os mesmos nomes; as setas, o ESC e os atalhos dos painéis não mudam. O HUD, o aviso de item no chão e a ficha do cinto mostram a tecla escolhida e, depois de um botão do controle, os botões do controle (B, Y e o direcional).

Desde a 0.10.115, atacar sem mouse (teclado ou controle) mira o inimigo mais próximo à frente, porque o herói só olha para quatro lados: a lâmina procura até 90 unidades e 70° da direção do herói, o arco até 225 unidades e 45°, sempre com linha de visão; sem ninguém ali, o golpe sai para a frente como antes (`softAim` em `game/combat.js`). Com o mouse nada muda. É a mira suave de jogos de ação jogados no controle, como Hades e Diablo III.

J ataca e K faz a ação da arma sem o mouse: o golpe vai para onde o herói olha até o mouse se mexer de novo. O controle também mira pela direção do herói. F11 ou Opções liga a tela cheia quando a janela permite (a janela do `Jogar Projeto R.exe` é um aplicativo Chromium). Opções também desliga os clarões (o corpo que brilha ao ser atingido e a borda vermelha ao apanhar; com pouca vida a borda fica fixa, sem piscar) e os números de dano; "Aparo!" e o aviso de nível continuam. Teste: `motor/tests/keybindings.mjs`.

Desde a 0.10.65, o analógico do controle tem zona morta redonda: o herói só anda quando o comprimento do empurrão passa de 0,2, e aí segue o ângulo inteiro do analógico. Antes, cada eixo tinha a própria zona morta, e um empurrão quase horizontal (como 0,9 para o lado e 0,17 para baixo) perdia o eixo menor e andava preso ao horizontal. [Doing thumbstick dead zones right](https://www.gamedeveloper.com/business/doing-thumbstick-dead-zones-right).

### Leitura da tela

Desde a 0.10.60, o que o jogador precisa ver sem ler o manual é desenhado por `map-art.js` com dados de `Session.worldView()`:

- **Inimigos.** A até 230 unidades do herói (`foeSight`), cada inimigo tem uma marca vermelha aos pés e uma barra de vida com borda; longe, a marca fica fraca e a barra só aparece com dano ou golpe em preparo. O golpe em preparo (`windup`) deixa a marca e um "!" âmbar. Desde a 0.10.106, o chão que o golpe vai alcançar fica marcado: um círculo do tamanho do alcance (o mesmo `reach + 5` do teste de acerto, `blowReach` em `combat.js`) que se enche do inimigo para fora enquanto o golpe carrega e clareia logo antes de sair; arqueiros e sentinelas puxam uma linha tracejada de mira até o herói (`drawBlowWarning` em `map-art.js`). Desde a 0.10.112, o inimigo que avista o herói solta um losango vermelho com "!" sobre a barra, que salta e some em menos de um segundo, no máximo uma vez a cada 5 s; lobos chamados pela matilha também mostram (`cue("alert")` em `combat.js`, `drawSpotted` em `map-art.js`). Inimigos grandes com nome (`name`, só na cripta: Colosso de Basalto e Guardião Sem Nome) ganham faixa com nome e vida no alto da tela, à direita dos painéis do HUD.
- **Objetivo.** `view.guide` traz os pontos de `questMarkers` na região atual (o morador, o lugar, o inimigo ou a próxima passagem). O mais perto vira um losango sobre o lugar, ou uma seta na borda da tela quando está fora dela. Moradores-alvo já têm o losango próprio.
- **Tecla E.** `view.interactionPoint` é a posição do alvo de `nearestInteraction`. A tecla de interação escolhida em Opções (E por padrão, B no controle) flutua sobre o alvo com uma ponta voltada para ele.
- **Painel aberto.** `controls.worldView()` marca `panel`; com título, diálogo ou menu aberto, seta, losangos e E não aparecem.
- **HUD.** A moldura de vida cresce para acomodar os números. A seta do objetivo fora da câmera mantém a direção e aparece no ponto livre mais próximo da borda, evitando o painel da missão, a interação, o cinto, as cartas e os avisos. A borda do painel pulsa com a vida em 30% ou menos. O fôlego abaixo de 25% fica âmbar. O nome da habilidade do R aparece ao lado do espaço quando cabe antes do aviso do E.
- **Painéis longos.** A figura do inventário, o cinto e o resumo formam uma coluna com rolagem própria (`inventory:doll`). Nas conversas, Tab e Shift+Tab passam pelas respostas e rolam o painel até mostrar a opção selecionada. Fora das conversas, colunas e páginas com conteúdo abaixo mostram "▼ mais abaixo".

Teste: [legibility.mjs](../../motor/tests/legibility.mjs). [Antes e depois](../arte/novos-mapas/legibilidade-0.10.60.jpg).

### Som e sensação de impacto

Desde a 0.10.51, o combate e a simulação avisam o que aconteceu por `Session.cue(tipo, dados)`: `strike` (golpe do herói que acertou, com dano, direção, se foi pesado e se abateu), `hurt` e `block` (o herói apanhou ou bloqueou), `parry`, `dash`, `telegraph` (Veterano, Colosso e Guardião preparam um golpe pesado), `shot` (projétil inimigo), `treasure` e `rest` (baú e altar da cripta). Os sinais não entram no save e só os 48 últimos esperam leitura. `controls.tick` os recolhe, acrescenta `levelUp` quando a experiência sobe em jogo (carregar uma jornada não conta) e entrega a `GameSound` e, por `controls.drainFeedback()`, ao runtime.

`game/impact.js` (`ImpactFeedback`) transforma os sinais em apresentação: pausa no acerto de 0,035 a 0,11 s (o runtime não avança a lógica nesse intervalo, mas o tremor e as faíscas continuam), tremor na direção do golpe, flash claro no corpo atingido (`frame.flash(id)` em `drawWorld`), faíscas por material (carne, pedra rúnica, sombra, aço no bloqueio e no aparo), poeira na esquiva, brilho dourado no baú e na subida de nível, números de dano, "Aparo!", "Postura quebrada!", "Contra-ataque!" e "Esquiva perfeita!" (0.10.58), e a borda vermelha quando o herói apanha ou está abaixo de 30% de vida. O tremor segue a opção "Tremor de impacto", que passou a começar em 50%; preferências já salvas mantêm o valor escolhido. A pausa no acerto não depende dessa opção.

Golpes do herói empurram inimigos leves 3 unidades (7 nos golpes pesados) mais a interrupção da arma; o Colosso e o Guardião não se movem. Um ataque apertado até 0,16 s antes de o herói ficar livre sai assim que possível, e o mesmo vale para a esquiva. Desde a 0.10.69, a troca de arma (Q) e a habilidade (R) esperam até 0,35 s pelo fim do golpe ou da esquiva; antes, apertadas no meio do golpe, eram ignoradas. Desde a 0.10.70, uma esquiva recusada por falta de fôlego avisa: a barra de fôlego ganha um contorno vermelho por 0,5 s e toca o som de recusa, uma vez por aperto. Antes, o herói simplesmente não esquivava. A esquiva pode cortar a recuperação de um golpe que já acertou, nunca a preparação.

`GameSound` mistura música, clima, sons locais e tambores de combate. Os tambores entram quando um inimigo a até 230 unidades caça o herói. A música baixa na pausa, à noite ao ar livre e sob os tambores. Em Grünwald, o som da água cresce perto do córrego e da ponte e some conforme o personagem se afasta. Os passos distinguem a terra, a pedra da praça, a madeira da ponte e do Arquivo e os tapetes do castelo. No editor, vale o material pintado sob os pés. A distância reduz o volume de efeitos com posição no mundo. Opções oferece controles separados para música e para efeitos e ambiente. [Testes de som](../../motor/tests/game-feel.mjs).

### Animação dos personagens

Desde a 0.10.57, inimigos e moradores, que têm um único quadro pintado por direção, se movem por transformações desse quadro em `game/actor-motion.js` (só apresentação, fora do save). `actorPose` dá a pose: salto a cada passo com balanço e achatamento ao pousar (bípedes, os pesados com passo mais lento, lobos e cães em galope), respiração parada com fase própria por personagem, flutuação das criaturas de runa e das sombras com a sombra no chão encolhendo, agachamento e tremor crescente durante a preparação do golpe (`windup`) com o corpo avermelhando nos últimos dois terços, avanço quando o golpe sai, recuo contra o herói ao apanhar e, na morte, queda de lado (lobos, cães, bandidos, veteranos, arqueiras) ou dissolução para cima (sombras, criaturas rúnicas, Sentinela, Colosso e Guardião) em 0,62 s. `MotionTracker`, um por renderizador, lembra entre quadros a velocidade, a passada, o início da preparação e os corpos que saíram da view; esvazia ao trocar de região. O herói, que tem quadros pintados de andar, correr e esquivar, ganhou só respiração parada, o avanço do golpe e o recuo ao apanhar. Uma troca de região abre de um fade do preto de 0,38 s (`runtime.arrival`). Referência: antecipação e "squash and stretch" dos princípios de animação (Thomas e Johnston, *The Illusion of Life*). Validação: `motor/tests/animation.mjs` e capturas quadro a quadro, sem partida manual.

Se um quadro agendado falhar, o motor encerra o ciclo e entrega a exceção ao aplicativo. A transformação do Canvas é restaurada. O aplicativo pode chamar `start()` após corrigir a causa, ou `dispose()` para soltar a entrada.

## Desempenho

Com 32 obstáculos ou mais, as consultas buscam os candidatos nas células próximas e ainda conferem as formas reais. As rotas reaproveitam ligações já verificadas para o raio do personagem. Adicionar um obstáculo invalida essas ligações. Os painéis fechados devolvem apenas o estado de abertura, e o desenho do mundo recebe posições, poses, ataques e ambiente sem montar a mochila ou o diário. A filtragem de candidatos antes do teste de geometria também é usada no motor 2D Box2D. [Documentação de colisão do Box2D](https://box2d.org/documentation/md_collision.html).

As medições locais usam Node v26.13.1 e a mediana de três execuções após aquecimento. Os dados e resultados são iguais em cada comparação.

Primeira revisão.

| Cenário | 0.8.0 | 0.9.0 |
|---|---:|---:|
| 80 mil consultas de colisão | 42,74 ms | 13,24 ms |
| 96 buscas de rota em Grünwald | 631,81 ms | 21,96 ms |
| Dois minutos de simulação em Grünwald | 73,16 ms | 57,80 ms |
| 2 mil leituras sem painel aberto | 372,68 ms | 0,13 ms |

Segunda revisão. Ao pressionar **E**, a busca usa apenas a posição e a visibilidade dos alvos próximos. As rotas também reaproveitam a fila de busca de cada mapa.

| Cenário | 0.9.0 | 0.9.1 |
|---|---:|---:|
| 2 mil buscas de interação próximas de Konrad | 365,73 ms | 5,96 ms |
| 96 buscas de rota em Grünwald | 22,69 ms | 18,64 ms |
| Dois minutos de simulação em Grünwald | 62,32 ms | 61,52 ms |

Terceira revisão, na 0.10.25. As medições abaixo contam operações e não dependem da velocidade do computador.

| Cenário | 0.10.24 | 0.10.25 |
|---|---:|---:|
| Testes exatos de colisão por consulta em Grünwald, 80 mil consultas | 36,7 | 6,6 |
| Testes exatos de colisão por consulta em Vadronia | 6,9 | 4,9 |
| Chamadas ao Canvas por quadro na cripta, em 1920 × 1080 | 1.847 | 543 |

A máscara de Grünwald tem 3.564 faixas horizontais com cerca de uma unidade de altura. Cada célula da grade guarda dezenas dessas faixas empilhadas. Agora as faixas de cada célula ficam ordenadas pelo topo, e a consulta usa busca binária para testar apenas as que cruzam a altura do corpo. Foram comparadas 200 mil consultas aleatórias em cada um dos cinco mapas, sem nenhuma diferença de resultado. Na cripta, cada bloco de alvenaria era desenhado tijolo por tijolo a cada quadro. Agora ele é pintado uma vez e copiado. Os halos de lampiões, braseiros e da lanterna da ponte usam o mesmo cache. As capturas dos seis cenários conferidos, entre eles a vila de dia e de noite, a cidade à noite, o salão, o Arquivo e a cripta, diferem no máximo 2 de 255 por canal em relação à 0.10.24. O quadro também deixou de consultar o tamanho do Canvas na página, o que forçava o navegador a recalcular o layout.

Na 0.10.41, os portões da cripta e as marcas rúnicas do piso também passaram a usar o cache, com uma pintura para cada estado do portão. A cripta caiu de 419 para 114 chamadas ao Canvas por quadro. Em cinco posições da cripta, as capturas diferem no máximo 6 de 255 por canal.

Os módulos herdados da primeira cena, `engine/scene.js`, `engine/assets.js`, `engine/input.js`, `game/world.js`, `game/entities.js` e `game/player.js`, junto com `game/data/grunwald.json` e `game/data/npcs.json`, saíram do motor. Nenhum arquivo do jogo os usava, e o histórico Git os conserva. O campo `walls` da leitura do mundo também saiu, porque o desenho não o usava.

```powershell
npm --prefix motor run bench
npm --prefix motor run bench:frame
npm --prefix motor test
```

`bench:frame` desenha 600 quadros por mapa num Canvas real e informa a média, os percentis 95 e 99 e o máximo após descartar os 20 quadros de aquecimento. A opção `-- --sem-cache` desliga o cache de superfícies para comparação. Os tempos de parede do Canvas em Node variam entre execuções e têm pausas internas da biblioteca. Por isso, as contagens acima são a referência principal. Na 0.10.40, `art:preview` voltou a gerar as capturas. A ferramenta abria o mapa contando quatro Tabs no menu de pausa, e o menu ganhou opções desde então. Agora ela procura a opção `map` pelo nome. O teste de rotas do `bench` passou a usar os pontos reais da vila e falha se nenhuma rota for encontrada. Antes, as coordenadas antigas caíam fora do mapa e a medição registrava zero passos.

`npm --prefix motor run playtest -- <perfil> <semente>` joga a campanha inteira com um jogador simulado de reação, mira e esquiva imperfeitas (`habil`, `medio`, `iniciante` ou `ruim`) e imprime um JSON com vida, nível, coroas e cada luta. A simulação cobre os capítulos 1 a 5. Com `SEM_CAP4=1`, termina no capítulo 3. A aproximação exige alcance e linha livre. Falhas deixam o erro no JSON e devolvem código 1 ao terminal. O teste inclui a rota `medio 1 noshop cripta sempontos` pela forja. [Relatório de equilíbrio da 0.10.41](../reports/equilibrio-partida-0.10.41/RELATORIO.md). · [Capítulo 4](../reports/equilibrio-capitulo-4/RELATORIO.md).

## Saves e cobertura dos testes

Desde a 0.10.47, a jornada salva sozinha depois de cada travessia confirmada, ao aceitar ou entregar uma missão, antes de trocar de jornada e quando a janela perde o foco ou fecha. O título e a abertura nunca salvam. O HUD mostra "Jornada salva" e, se a gravação falhar, avisa em vermelho. A tela de saves lê cada slot com `SaveSlots.peek`, sem carregar nem marcar recuperação, e mostra capítulo, dia, nível e região, "Vazia · nova jornada" ou "Save danificado". O formato do save não mudou.

Ao gravar um save novo por cima de um registro válido, o jogo guarda a geração anterior no mesmo slot. Se o arquivo principal sumir ou apresentar dano, o jogo procura a cópia válida e informa a recuperação no menu. A sessão em andamento é substituída depois da validação e da preparação do save. O registro danificado é mantido até o próximo salvamento. Um save de versão desconhecida permanece protegido contra substituição.

Desde a 0.10.48, a compatibilidade é testada com saves reais. Em `motor/tests/fixtures/saves/` há slots gravados pelas versões 0.7.3, 0.8.0, 0.10.0, 0.10.19, 0.10.22, 0.10.40 e 0.10.47, cada uma na vila, em Vadronia e dentro da cripta. O teste `save-compat` abre cada arquivo com o motor atual, confere zona, moedas, itens e posição livre, joga três segundos, grava e reabre com o mesmo estado, e a geração antiga fica como cópia de segurança. Os arquivos foram capturados com `capture.mjs` a partir dos commits das versões, sem edição manual.

Desde a 0.10.50, `tests/render.mjs` desenha as cinco regiões com a arte real, às 10h e às 23h, pelo mesmo runtime do navegador (`createNodeGame`), e falha se o quadro sair vazio, de uma cor só ou se a noite não escurecer a vila. Antes, o desenho dos mapas e da cripta só rodava nas ferramentas de arte. `npm --prefix motor run coverage` mostra a cobertura por arquivo de `engine/` e `game/`: 96% das linhas na 0.10.50 (`map-art.js` passou de 32% para 78% e `crypt-art.js` de 46% para 100%). O GitHub roda `npm test` e `art:walk` em cada pull request ([fluxo Testes](../../.github/workflows/testes.yml)).

A suíte cobre a campanha completa, os dois desfechos, as quatro famílias de armas e 36 mil passos de navegação. A segunda revisão acrescentou testes de retorno de foco, ações entre quadros, retomada após erro de desenho, interação sem reconstruir menus e recuperação com o arquivo principal ausente ou danificado. Saves criados pelas versões 0.8.0 e 0.9.0 foram abertos durante um combate na cripta, avançaram a simulação e foram gravados em diretórios temporários. As medições acima usaram simulação e Canvas de teste. As imagens da integração estão em [novas plantas](../arte/novos-mapas/README.md).
