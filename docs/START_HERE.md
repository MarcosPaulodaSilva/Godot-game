# Comece aqui — mapa curto do projeto

Leia este guia e [o estado atual](project-state/PROJECT_STATE.md); depois abra somente o assunto da tarefa. Regras: [AGENTS](../AGENTS.md). História antiga não substitui o comportamento comprovado na Godot.

## Projeto e repositórios

| Papel | Onde |
|---|---|
| Jogo atual, código e estado | [Godot-game](https://github.com/MarcosPaulodaSilva/Godot-game), main |
| Origem histórica e referências | [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R), começar por CONTINUE_IN_GODOT.md |
| Snapshot Unity e contratos antigos | [Projeto-R-2026-10-06_00-13-56](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56), começar por CONTINUE_IN_GODOT.md |
| Pasta editável deste PC | C:/Users/Marcos/Documents/Antigravity/Godot-game |
| Entregas locais e índice | C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/outputs/README.md |
| Materiais originais locais | C:/Users/Marcos/Downloads/Projeto R/LEIA-PRIMEIRO.md |

Consulte os três repositórios, sem reler tudo. Verifique o encaminhamento e se a revisão mudou; só expanda a busca quando a tarefa precisar de material histórico. Não copiar o jogo atual para os repositórios antigos.

## Onde procurar por assunto

| Preciso de | Abrir primeiro | Implementação/detalhes |
|---|---|---|
| Estado e próximos passos | [PROJECT_STATE](project-state/PROJECT_STATE.md) | [Últimos relatórios](reports/README.md) |
| Campanha principal HTML nativa e missões | scripts/world/reference_campaign.gd | resources/reference/content.json; resources/reference/items; [port e limites](reports/2026-12-02-port-html-godot.md) |
| Extração reproduzível da referência | tools/reference/export_html_data.cjs | tools/reference/import_html_items.py; original preservado em Downloads/Projeto R/Projeto R GPT |
| Testar a jornada nova e os menus | scripts/tests/reference_campaign_run.gd | reference_campaign_regression.gd; reference_ui_review.gd em scripts/tests |
| História, mundo e família Morigan | [Mundo e elenco](world/WORLD_AND_CAST_REFERENCE.md) | [Bíblia de lore](references/previous-godot/docs/lore/biblia-historia-mundo-lore-projeto-r.txt); buscar nome/tema |
| Intenção e regras do projeto antigo | [Referências](references/README.md) | [Pré-produção](references/previous-godot/docs/design/biblia-projeto-r-pre-producao-unity-pos-auditoria.txt), [master prompt](references/previous-godot/docs/prompts/super-master-prompt-projeto-r-base-v0.15-cloud.txt) |
| Rostos, NPCs e castelo de referência | [Índice visual](references/CHARACTER_VISUAL_INDEX.md) | assets/vadronia/actors e portraits são a arte integrada |
| Missões de vila e capítulo 1 | scenes/main.gd | scripts/world/grunwald_chapter.gd; scenes/main.tscn |
| Capital, audiência e capítulo 2 | scripts/world/morigan_chapter.gd | scenes/levels/capital_district.gd; tools/art/draw_capital_ground.py |
| Vila, caminhos, árvores e cercas | tools/art/grunwald_layout.py | tools/art/draw_grunwald.py; tools/art/write_grunwald_scene.py; scenes/levels/test_arena.tscn |
| Arte e proporções aprovadas | [Composição do mundo](design/world-polish/README.md) | [Restauração das casas](reports/2026-12-01-restauracao-casas.md); assets/vadronia/sources |
| Combate e armas | scenes/player/player.gd | scripts/combat; scenes/components; resources/attacks |
| Inimigos e Konrad | scenes/enemies; scenes/npcs/konrad_companion.gd | scripts/world/village_routes.gd |
| Rotinas, noite e luz | scenes/npcs/villager_npc.gd | scripts/autoload/game_clock.gd; scripts/world/day_night_visuals.gd; scenes/levels/night_watch.gd |
| Comunidade, diárias, ferimentos e crônicas | scripts/world/village_community.gd; scripts/world/travel_chronicle.gd | scenes/ui/community_page.gd; scripts/tests/community_regression.gd |
| Criaturas e clima da referência HTML | scenes/enemies/ruin_creature.gd | scripts/combat/ruin_orb.gd; scripts/world/local_atmosphere.gd |
| Itens e equipamento | resources/items; scripts/data/item_data.gd | scenes/components/inventory_component.gd; tools/analyze_run_gear.py |
| Menus e inventário | scenes/ui/pause_menu.gd | scenes/ui/character_page.gd; scenes/ui/title_screen.gd; scenes/ui/hud.gd |
| Dungeons, salas e portas | scenes/levels/crypt_dungeon.gd | scripts/world/crypt_layout.gd |
| Saves e morte | scripts/autoload/save_manager.gd | scripts/systems/death_resolver.gd; cenas do player |
| Áudio e faixas por área | scripts/autoload/game_audio.gd | assets/audio; [relatório](reports/2026-12-01-audio-por-area.md) |
| Testes, comandos e publicação | [Fluxo de trabalho](workflow/README.md) | scripts/tests; tools/maintenance/git_payload.py |
| Alteração anterior e evidência | [Índice dos relatórios](reports/README.md) | abrir só a entrega relevante; logs/JSON não são leitura inicial |

Os caminhos sem link são relativos à raiz e servem como alvos de rg. Se um diretório não existir, confirme no código antes de criar outro: os nomes reais constam do inventário Git.

## Busca econômica

```powershell
rg -n "morigan_order|chapter_two_complete" scripts/world/morigan_chapter.gd
rg -n "Konrad|Beatrice" docs/world/WORLD_AND_CAST_REFERENCE.md
rg --files scenes | rg "konrad|companion|hud|night"
git log -5 --oneline
git status --short
```

Abra trechos ao redor dos resultados. Não varrer Downloads, caches, vídeos, JSONs de run ou todas as bíblias para uma mudança pequena.
