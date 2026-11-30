# Projeto R · Revisão de 30/11/2026

A revisão foi aplicada ao Projeto R no Godot 4.7.2 com GL Compatibility. As capturas de validação foram feitas com o jogo em execução no renderizador OpenGL.

## Problemas encontrados e corrigidos

| Achado | Correção |
| --- | --- |
| Nove armas corpo a corpo estavam sem recurso de ataque e podiam manter o golpe da arma anterior. | Cada recurso agora referencia o ataque de sua família. A auditoria executada pelo Godot verificou IDs, nomes, raridade, armaduras, armas e consumíveis nos 71 itens. |
| O Q podia escolher outro arco ao voltar do modo corpo a corpo. | A troca guarda o último arco e a última arma corpo a corpo. Se uma delas saiu do inventário, procura uma arma compatível que o jogador ainda possui. |
| Os bônus anunciados por armas podiam divergir do que o jogador recebia. | Arma ativa e peças vestidas entram no mesmo cálculo. Equipar e retirar aplica os limites de vida e stamina sem preencher a barra. |
| O save recriava portas e encontros, mas podia devolver a posição de uma sala posterior. | O carregamento da cripta começa na entrada da mesma seed. Recompensas recebidas por sala e inimigo ficam registradas. O chefe ainda precisa ser derrotado para abrir a saída da tentativa reconstruída. |
| A vila continuava com moradores e bandidos ativos durante a cripta. | A transição desativa as entidades da vila e restaura seu estado na volta. O save conserva quais bandidos do acampamento já foram derrotados. |
| As placas de nome ampliadas pela câmera poluíam o quadro. A borda do acampamento mostrava uma faixa cinza. | Identificação por proximidade na interface e enquadramento limitado ao terreno da vila. As capturas antes e depois da correção mostraram a diferença de enquadramento. |
| Dois nós de colisão da cena do Guardião vazavam no encerramento. | Os componentes de colisão existentes recebem as formas do Guardião, evitando duplicar filhos instanciados. Os avisos desapareceram nas execuções finais. |

## Experiência resultante

- **Grünwald.** Quatro casas, seis moradores, 50 árvores, uma praça com poço e caminhos para a banca, os relatos, o Marco Partido e a clareira do bosque. A trilha do acampamento leva a duas tendas com colisão, fogueira e dois bandidos com perseguição limitada à área. Os moradores têm cores distintas e o nome do alvo de interação só aparece perto dele.
- **Inventário.** Em I ficam as armas, armaduras, joias, consumíveis e itens de missão. Selecionar mostra raridade, atributos e comparação com a peça em uso. Armaduras e joias podem ser retiradas. Pilhas têm limite de 999 e consumíveis de restauração ficam indisponíveis quando não fariam efeito.
- **Combate.** Golpes verificam linha de visão. Flechas têm representação visível e param em paredes ou no primeiro alvo atingido. O Pulso tem uma indicação visual de alcance. O buffer expira. O capitão tem preparação e recuperação mais longas e bate mais forte que um bandido comum.
- **Cripta.** As salas se revelam ao entrar. Portas físicas bloqueiam o avanço até limpar os encontros. O braseiro cura uma vez quando há vida faltando. Os baús excluem o estoque inicial e a banca. O capitão sorteia equipamento raro ou superior quando existe candidato. A derrota do Guardião libera o retorno pelo selo com E.
- **Persistência.** O menu ESC continua sendo a entrada de salvar e carregar. A regressão usa um arquivo temporário próprio. As recompensas da mesma seed são preservadas, com uma recompensa única pela primeira vitória no Guardião.

## Validação

- A importação em modo editor headless e a suíte combat_smoke_test.gd terminaram com código 0.
- playable_regression.gd terminou com zero falhas em headless e na execução renderizada. A regressão gera 128 seeds, verifica links e percorre portas com colisões físicas em quatro dungeons. Também verifica a trava de saída, baú, descanso, retorno e persistência de recompensas.
- Na execução gráfica, o roteiro usou entradas do jogo para caminhar, interagir, abrir inventário, trocar armas, esquivar, usar arco e Pulso, acertar um golpe, aparar e bloquear um golpe com contato real. Leu os relatos e abriu a cripta pelo Marco. A morte foi provocada e o resgate verificado. O roteiro derrotou os encontros da cripta por script para isolar a verificação de portas e retorno. Foi um playtest automatizado com inspeção das capturas.
- As capturas da revisão inicial mostram chegada, inventário, conversa na praça, acampamento e entrada da cripta. Em particular, a vila já se lê como uma praça com trilhas e o acampamento tem limite visual claro. NPCs e cenário ainda usam formas provisórias.

## Arquivos de referência

- scenes/main.gd, scenes/main.tscn, scenes/levels/test_arena.tscn e scenes/levels/grunwald_details.gd organizam a vila, interações e transições.
- scenes/components/inventory_component.gd, scenes/ui/pause_menu.gd e resources/items/ contêm as regras, a tela e os dados do inventário.
- scenes/player/player.gd, scenes/components/hitbox.gd, scenes/components/hurtbox.gd e scenes/player/player_ability_hitbox.gd contêm as mudanças no combate.
- scenes/levels/crypt_dungeon.gd e scripts/autoload/save_manager.gd contêm progressão de salas e persistência.
- scripts/tests/playable_regression.gd contém o roteiro reproduzível. README.md e docs/project-state/PROJECT_STATE.md registram o estado da versão local.

## Avaliação e próxima passagem

A leitura visual melhorou com trilhas, enquadramento, cores e interação contextual. A aparência é de protótipo. Vale fazer uma partida humana do começo ao selo azul para avaliar duração das lutas, resposta do arco, consumo de stamina e pressão do capitão e do Guardião antes de fechar o balanceamento e iniciar a arte final.

Os precedentes consultados foram [GodotGameDemo](https://github.com/MikaSwissRoll/GodotGameDemo), pela progressão vila a encontros e elite, e [Grim Delver](https://github.com/blackopsrepl/grim-delver), pela seleção explícita de inventário e pela verificação separada de colisão e progressão.

## Ajuste de combate posterior à revisão

- O botão esquerdo ataca com a arma ativa ou dispara o arco. O botão direito aciona o escudo e o aparo. A ajuda no ESC e o README mostram a mesma configuração do Input Map.
- O efeito do golpe corpo a corpo ganhou um arco com borda clara e animação na direção da mira. Sua escala acompanha o alcance da arma e o efeito aparece durante a janela que causa dano.
- A reação ao golpe usa um deslocamento separado do controle normal. O impacto perde força ao longo do tempo e termina na primeira colisão. Bandidos comuns não deslocam o jogador. Capitão e Guardião produzem um empurrão visível com limite de aproximadamente 60 pixels do mundo e força reduzida quando o escudo segura o golpe.
- O smoke test e a regressão passaram. O roteiro enviou eventos de mouse para espada, arco e escudo, conferiu o efeito durante a janela de dano e mediu os impactos de capitão e Guardião em espaço livre e contra a parede da cripta. A versão renderizada também capturou o novo arco da espada.
