# Estado anterior à organização — registro histórico

Snapshot de 01/12/2026. O estado atual está em [PROJECT_STATE](../project-state/PROJECT_STATE.md). As afirmações abaixo descrevem entregas em momentos diferentes.

# PROJECT_STATE — Projeto R / Godot

**Versão:** 0.3.3 — Polimento de Grünwald e Vadronia

O [polimento do mundo](../reports/2026-12-01-polimento-mundo.md) atualiza a vegetação, a ruína, as portas, os terrenos da fazenda, o pavimento da capital, os mercados e a luz dos interiores. A navegação inicial dos NPCs passa a ser preparada com orçamento por quadro. As [referências de composição](../design/world-polish/README.md) distinguem as imagens conceituais das capturas do jogo.

As seis trilhas do manifesto estão associadas a menu, vila, cidade, castelo, cripta e Guardião. As transições reduzem o volume antes de trocar a faixa. Após a vitória sobre o Guardião, a cripta retoma a música de exploração. [Revisão do áudio](../reports/2026-12-01-audio-por-area.md)

As sete casas usam novamente os desenhos aprovados de Grünwald, recuperados da revisão e8c7839. As duas casas menores e a casa de Elsbeth passaram a 124 pixels de largura, com ampliação uniforme. As casas pequenas da capital usam o mesmo mínimo. [Correção das casas](../reports/2026-12-01-restauracao-casas.md)

O [Capítulo 1](../reports/2026-12-01-capitulo-1-grunwald.md) liga três favores entre quatro moradores, os relatos da praça e a vitória na cripta ao convite dos Morigan. Brunna chancela o relato, e o convite chega pelo posto da Estrada Real. O diário acompanha a campanha.

O [Capítulo 2](../reports/2026-12-01-capitulo-2-vadronia.md) abre a capital de Vadronia, a feira de alimentos, a Rua dos Ofícios, o pátio de cargas, o salão e a Sala dos Relatórios. A audiência decide o formato da primeira remessa para Grünwald e o estoque da banca que surge no desfecho. O save guarda a área atual e o progresso da audiência.

**Data:** 2026-12-01
**Engine:** Godot 4.7.2, 2D, GL Compatibility

## FEITO

- **Passos 1–3 (Base):** Player 8-dir/360° + corrida + mira independente, `TestArena` (chão, praça, paredes, casa, poço, árvores), `FollowCamera` com antecipação curta e enquadramento distinto para vila e cripta
- **Passo 4 (Combat Core compartilhado):** `AttackData`, `HealthComponent`, `StaminaComponent`, `Hitbox` (single-hit por janela, times), `Hurtbox` (i-frames), ataque em fases (`STARTUP -> ACTIVE -> RECOVERY`), input buffering, Block/Parry no mesmo comando (`0.18s` parry -> `RIPOSTE!` `1.35s` `+35%` dano), Guard Break e esquiva com i-frames
- **Passo 5 (IA de inimigos):** `BanditDummy` com percepção por raio + linha de visão (`PhysicsRayQueryParameters2D`), leash, telegraph em `WINDUP`, reação a parry (`on_parried`) e recompensa de `+35 XP` ao morrer
- **Passo 6 (Ciclo Dia/Noite + Luz + Rotina de NPC):** `GameClock` (ciclo contínuo de tempo), `DayNightVisuals` (`CanvasModulate` e lanternas `PointLight2D`), `VillagerNPC` (`Gerda` com rotina praça ↔ abrigo seguro invulnerável à noite + diálogo `E`)
- **Passo 7 (Companion Konrad):** `KonradCompanion` segue sem bloquear passagem (`collision_layer = 4`), combate no mesmo Combat Core, recuperação automática de stuck/distância e estado `INCAPACITATED` com resgate (`E`)
- **Inventário e equipamento:** 73 Resources no catálogo; pelo menos cinco variantes por tipo de arma (espada, espada grande, adaga, arco), por slot (cabeça, peito, mãos, pernas, pés, colar, anel) e cinco consumíveis distintos; raridades Comum, Incomum, Raro, Épico e Lendário. Itens alteram HP, stamina, dano, defesa, crítico e custo de esquiva. Consumíveis restauram HP e/ou stamina. Inventário em `I`.
- **Passo 9 (Progressão e Morte Central):** `ProgressionComponent` (pontos obtidos/disponíveis/investidos separados, `level_down` seguro) e `DeathResolver` centralizado (resgate na praça junto a Gerda + perda controlada de XP, sem perda de equipamento)
- **Passo 10 (Save/Load JSON versionado):** `SaveManager` (`user://grunwald-save-v1.json`, `schema_version = 1`, escrita atômica `.tmp` + rename, invariantes sem NaN/negativos, salvar/carregar pelo menu ESC)
- **Testes automatizados:** `scripts/tests/combat_smoke_test.gd` passando em headless (boot e `--script`, exit code 0)

## ATUAL

Passos 1–10 estão implementados. O Passo 11 agora garante uma rota de oito salas: entrada, dois combates, miniboss, descanso, combate, tesouro e Guardião Sem Nome. Portas de progressão bloqueiam avanço até limpar cada encontro; o descanso e a sala de tesouro são atravessados automaticamente depois que o combate anterior é vencido. O capitão da cripta tem mais vida e dano, recompensa com coroas e item; inimigos comuns podem render ferro. Derrotar o Guardião ativa a saída e permite retornar à vila. Grünwald tem praça de serviços, fazenda, pomar, bosque e ruína acessível por uma trilha ao nordeste. O portal do Marco Partido fica sob o arco e abre após os três relatos. Outra trilha segue para o acampamento dos bandidos. O terreno, as construções e os sprites direcionais são descritos no [relatório de Grünwald](../reports/2026-11-30-grunwald-vila-e-ruina.md). Menu ESC, caderno por capítulos condicionados aos fatos da sessão, mapa da vila, configurações e inventário em I estão integrados. Q alterna a arma corpo a corpo e arco; R dispara Pulso Arcano em área com recarga de 7 s. Baús sorteiam itens por raridade usando seed da dungeon. A regressão simula entradas do jogador no mundo renderizado e verifica a passagem pelas portas com o corpo físico. A eliminação dos encontros da cripta é assistida no teste.

O [relatório de polimento](../reports/2026-11-30-grunwald-polimento.md) cobre o ancoradouro, o diário de missões, os horários de luz e noite, o reaparecimento ao amanhecer e as ordens persistentes de Konrad.

O [relatório de elenco e combate visual](../reports/2026-11-30-elenco-e-combate-visual.md) cobre os perfis renovados, as poses do protagonista, a empunhadura, o corte e a retirada da seta de mira.

A [revisão final de Grünwald](../reports/2026-12-01-revisao-final-grunwald.md) registra os treze pontos interativos, as origens dos itens e as validações de combate, saves e animação.

## PRÓXIMO

A [run completa dos dois capítulos](../reports/2026-12-01-run-completa.md) foi concluída com entradas e combate normais, zero mortes, save/load pelo ESC e quatro comparações de arma no mesmo checkpoint. A análise recomenda revisar o Guardião com Konrad, a variedade dos favores e as fontes de equipamento. A conclusão automatizada não substitui o playtest humano de ritmo.

1. Sessão humana completa para ajustar o ritmo da cripta, a pressão dos dois bandidos e o equilíbrio entre armas.
2. Revisar balanceamento de itens e distribuição de raridades após playtest.
3. Cutscenes e capítulos fora de Grünwald ficam para uma etapa posterior, conforme pedido de Marcos.

## BUGS CONHECIDOS

- O combate por toda a cripta ainda pede um playtest humano de balanceamento. O percurso automatizado elimina inimigos por script para isolar a progressão física das portas.

## DECISÕES IMPORTANTES

- Engine: Godot 4.7.2, 2D top-down (`MOTION_MODE_FLOATING`), `gl_compatibility`, `1920x1080` de referência. Câmera com zoom 2,2× e limites na vila, 3× na cripta
- Autoloads acessados com `get_node_or_null(^"/root/...")` nos scripts acoplados para manter compatibilidade tanto no jogo quanto em testes `--script` headless

## INVENTÁRIO E LOOT — 30/11/2026

- Q equipa alternadamente o arco disponível e a última arma corpo a corpo; ataque dispara flecha no modo arco. R permanece habilidade de área.
- Na revisão anterior, o catálogo contava 71 arquivos `.tres`, com pelo menos cinco itens por tipo de arma e por slot de armadura/joia, além de cinco consumíveis; todos mantêm os cinco níveis de raridade suportados.
- Cada peça pode alterar vida máxima, stamina máxima, dano, defesa, chance crítica e custo de esquiva; o equipamento persistido em JSON mantém slots e IDs, com saves antigos compatíveis.
- Baús da cripta sorteiam item do catálogo com pesos por raridade e seed da dungeon; mensagem informa nome e raridade.
- Referências de implementação consultadas: [RunTheLi/Inventory_system](https://github.com/RunTheLi/Inventory_system), [CodingQuests/godot-inventory-system](https://github.com/CodingQuests/godot-inventory-system) e [OctoD/godot-gameplay-systems equipment](https://github.com/OctoD/godot-gameplay-systems/blob/main/docs/inventory/equipment.md). Foram usados como precedentes para Resources de itens, slots e integração de equipamento; sem importar plugins ou dependências.
- A revisão dos 71 itens encontrou nove armas corpo a corpo sem `AttackData`. Todos os nove recursos agora apontam para o golpe da família correspondente.

## CRIPTA E GRÜNWALD EXPANDIDAS — 30/11/2026

- A rota principal garantida contém oito salas com dois encontros iniciais, capitão miniboss, descanso, combate, tesouro e chefe final. Portas físicas controlam avanço; a saída só funciona após a morte do Guardião.
- A expansão mecânica usa módulos fixos conectados por portas e limpeza de sala antes de avançar. Precedentes consultados: [MikaSwissRoll/GodotGameDemo](https://github.com/MikaSwissRoll/GodotGameDemo), que usa salas de combate e batalha elite, e [xlljc/GunfireDungeon](https://github.com/xlljc/GunfireDungeon), que condiciona avanço ao clear de cada sala. Isso atende a progressão desejada com comportamento simples e verificável.
- Vila: posição dos pontos e moradores se mantém coerente com a leitura dos caminhos. O nome do interlocutor aparece somente ao se aproximar e usa fonte da HUD, em resolução de tela. O acampamento tem tendas, fogueira e cobertura com colisão.
- O inventário ordena por categoria e compara a seleção com a peça em uso. Permite retirar armaduras e acessórios, limita pilhas a 999 e recupera o arco escolhido na última troca com Q. Baús excluem itens iniciais e da banca. O capitão entrega equipamento raro ou melhor quando há candidato.
- Paredes e portões interceptam flechas e bloqueiam contato dos golpes. Flechas param no primeiro alvo. O capitão tem ataque mais lento e pesado. O Guardião só mira com linha de visão. Os encontros iniciam quando sua sala é visitada.
- Salvar na cripta preserva a seed, inventário e recompensas. Carregar reabre a cripta pela entrada, restaura as portas e evita repetir loot/XP dos mesmos inimigos na mesma seed. A recompensa da primeira vitória é única entre seeds.
- Precedentes adicionais: [Grim Delver](https://github.com/blackopsrepl/grim-delver) documenta a seleção de itens no inventário e testa a colisão/progressão separadamente. O [GodotGameDemo](https://github.com/MikaSwissRoll/GodotGameDemo) organiza a jornada em vila, combates sucessivos e encontro de elite. Serviram de referência para a leitura da jornada e o foco dos testes.
- Verificação: importação e smoke no Godot 4.7.2, regressão com 128 seeds de geração e quatro percursos de portas físicas, além da execução renderizada com capturas. Os vazamentos de colisão eram filhos duplicados de cenas instanciadas de Hitbox/Hurtbox no Guardião e deixaram de aparecer após a correção.

## CONTROLES E IMPACTO — 30/11/2026

- Botão esquerdo ataca com a arma ativa ou dispara o arco. Botão direito usa o escudo e abre a janela de aparo. O arco visível do golpe acompanha a fase ativa da arma corpo a corpo.
- Bandidos comuns ainda causam dano e interrupção, mas não arremessam. O capitão e o Guardião movem o jogador por cerca de 45 a 60 pixels do mundo em espaço livre. O impacto para imediatamente ao atingir uma parede.
- A suíte exercitou os botões reais do Input Map, a visibilidade do arco na janela de dano, o bloqueio e o limite de deslocamento. A validação passou em headless e no renderizador OpenGL.
- Referência para separar leitura do golpe e reação ao impacto: [Godot Enemy AI](https://github.com/CodingQuests/godot-enemy-ai). A colisão usa o percurso de `move_and_collide()` descrito na [documentação do Godot](https://github.com/godotengine/godot-docs/blob/master/tutorials/physics/using_character_body_2d.rst).
- [Relatório da revisão e dos ajustes](../reports/2026-11-30-revisao-e-combate.md).

## GRÜNWALD E JORNADAS — 30/11/2026

- O jogo começa em um menu com Jogar, Opções e Sair. Jornada de Marcos preserva o caminho legado, enquanto Jornada II, Jornada III e Laboratório usam arquivos independentes.
- ESC abre o catálogo dos 73 itens e as coleções de referências. O Laboratório inclui hora e pausa do relógio, pontos de teleporte, coordenadas com validação de colisão, restauração, moeda, recrutamento e entrega de itens.
- Konrad começa na ronda da praça. Qualquer combinação de três feitos distintos entre relatos, ervas, ferro, colheita, defesa do acampamento e vitória na cripta autoriza o convite pela conversa. O save registra o recrutamento por jornada.
- A colheita de Eliza, o ferro de Henning, o descanso com Helga, a água do poço e o boneco de treino agora têm efeito jogável. Brunna entrega uma Lâmina do Marco após a cripta e o Guardião dá um fragmento narrativo único.
- A noite tem quatro janelas de incursão, com até quatro sombras simultâneas. Elas seguem pelas estradas até a praça e atacam alvos próximos. Konrad defende Grünwald quando está na ronda. Os moradores se reúnem às 18h, buscam abrigo às 20h e saem de casa ao amanhecer. [Ronda de Grünwald](../reports/2026-12-01-ronda-grunwald.md)
- O terreno contínuo da vila foi composto a partir dos recursos aprovados, com transições graduais entre estrada, praça, jardim e floresta. Foram integradas animações e retratos do elenco da vila, arte de construções, ícones dos itens e pisos da cripta. A galeria no catálogo preserva as 31 referências, incluindo os Morigan e o castelo.
- Quatro faixas do material original tocam em laço no título, na vila, na cripta e no Guardião. As opções independentes de música e efeitos persistem. As outras duas faixas ficam no arquivo de referências.
- [Relatório desta etapa](../reports/2026-11-30-grunwald-jornadas.md).
