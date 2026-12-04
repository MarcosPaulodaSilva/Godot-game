# Motor e validação

## Entrada, desenho e áudio

O ponto de entrada JavaScript recebe um Canvas do aplicativo. O mesmo ciclo coordena controles, simulação, câmera, áudio e painéis. A simulação avança em passos de 1/60 de segundo, independentemente da frequência de desenho. Cada quadro processa até seis passos de recuperação. Perder o foco pausa a simulação e o áudio, cancela ataques carregados e limpa a entrada. Na retomada, o controle precisa voltar à posição neutra antes de mover ou atacar. Os comandos de combate pressionados no menu não chegam ao jogo quando o painel fecha entre quadros.

```js
import { createGameRuntime } from "./motor/game/runtime.js";

const game = createGameRuntime(canvas, { storage, drawWorld, createVoice, getGamepad });
game.start();
// Ao encerrar a tela:
game.dispose();
```

`storage` fornece `getItem` e `setItem`. O padrão é memória temporária. `drawWorld(ctx, view, { assets, camera, alpha })` recebe uma cópia dos dados de desenho e trabalha em coordenadas do mundo. Os painéis são desenhados em seguida. `createVoice` e `getGamepad` são opcionais. A trilha tenta iniciar uma vez e aguarda uma interação de teclado ou mouse se o aplicativo bloquear a reprodução automática. Para simular tempo sem iniciar um agendador, use `game.advance(segundos)`. A frequência de quadros varia com a tela, e o agendamento depende do aplicativo. [Documentação do requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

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

```powershell
npm --prefix motor run bench
npm --prefix motor test
```

## Saves e cobertura dos testes

Ao gravar um save novo por cima de um registro válido, o jogo guarda a geração anterior no mesmo slot. Se o arquivo principal sumir ou apresentar dano, o jogo procura a cópia válida e informa a recuperação no menu. A sessão em andamento é substituída depois da validação e da preparação do save. O registro danificado é mantido até o próximo salvamento. Um save de versão desconhecida permanece protegido contra substituição.

A suíte cobre a campanha completa, os dois desfechos, as quatro famílias de armas e 36 mil passos de navegação. A segunda revisão acrescentou testes de retorno de foco, ações entre quadros, retomada após erro de desenho, interação sem reconstruir menus e recuperação com o arquivo principal ausente ou danificado. Saves criados pelas versões 0.8.0 e 0.9.0 foram abertos durante um combate na cripta, avançaram a simulação e foram gravados em diretórios temporários. As medições acima usaram simulação e Canvas de teste. As imagens da integração estão em [novas plantas](../arte/novos-mapas/README.md).
