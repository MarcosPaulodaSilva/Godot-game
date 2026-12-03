# Motor e validação

## Entrada, desenho e áudio

O ponto de entrada JavaScript recebe um Canvas do aplicativo. O mesmo ciclo coordena controles, simulação, câmera, áudio e painéis. A simulação avança em passos de 1/60 de segundo, independentemente da frequência de desenho. Após uma interrupção, cada quadro processa até seis passos de recuperação para evitar um salto de tempo na partida. O teclado e o mouse retêm os comandos entre dois passos de simulação e limpam as ações ao perder foco. O controle também opera o título e os painéis.

```js
import { createGameRuntime } from "./motor/game/runtime.js";

const game = createGameRuntime(canvas, { storage, drawWorld, createVoice, getGamepad });
game.start();
// Ao encerrar a tela:
game.dispose();
```

`storage` fornece `getItem` e `setItem`. O padrão é memória temporária. `drawWorld(ctx, view, { assets, camera, alpha })` recebe uma cópia dos dados de desenho e trabalha em coordenadas do mundo. Os painéis são desenhados em seguida. `createVoice` e `getGamepad` são opcionais. A trilha tenta iniciar uma vez e aguarda uma interação de teclado ou mouse se o aplicativo bloquear a reprodução automática. Para simular tempo sem iniciar um agendador, use `game.advance(segundos)`. A frequência de quadros varia com a tela, e o agendamento depende do aplicativo. [Documentação do requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

## Desempenho

Com 32 obstáculos ou mais, as consultas buscam os candidatos nas células próximas e ainda conferem as formas reais. As rotas reaproveitam ligações já verificadas para o raio do personagem. Adicionar um obstáculo invalida essas ligações. Os painéis fechados devolvem apenas o estado de abertura, e o desenho do mundo recebe posições, poses, ataques e ambiente sem montar a mochila ou o diário. A filtragem de candidatos antes do teste de geometria também é usada no motor 2D Box2D. [Documentação de colisão do Box2D](https://box2d.org/documentation/md_collision.html).

Comparação local com o Node v26.13.1. Cada linha é a mediana de três execuções após aquecimento, com os mesmos dados e resultados nas duas versões.

| Cenário | 0.8.0 | 0.9.0 |
|---|---:|---:|
| 80 mil consultas de colisão | 42,74 ms | 13,24 ms |
| 96 buscas de rota em Grünwald | 631,81 ms | 21,96 ms |
| Dois minutos de simulação em Grünwald | 73,16 ms | 57,80 ms |
| 2 mil leituras sem painel aberto | 372,68 ms | 0,13 ms |

```powershell
npm --prefix motor run bench
npm --prefix motor test
```

## Saves e cobertura dos testes

Ao gravar um save novo por cima de um registro válido, o jogo guarda a geração anterior no mesmo slot. Se o próximo carregamento encontrar um registro danificado, lê a cópia válida e informa a recuperação no menu. O registro danificado é mantido até o próximo salvamento. Um save de versão desconhecida permanece protegido contra substituição.

A suíte cobre a campanha completa, os dois desfechos, as quatro famílias de armas e 36 mil passos de navegação. Os novos testes cobrem equivalência entre 60 e 144 Hz, perda de foco, controle, mira com mouse, colisões indexadas, mudança de geometria e recuperação. Um save criado com a 0.8.0 foi aberto e recuperado em um diretório temporário, com posição, equipamento e progresso conferidos. A revisão foi executada com simulação e Canvas de teste. A tela final do mundo e o desempenho visual serão avaliados na integração.
