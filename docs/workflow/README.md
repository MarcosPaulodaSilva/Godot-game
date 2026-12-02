# Fluxo de trabalho — abrir só o necessário

Comece pelo [guia de caminhos](../START_HERE.md). Execute comandos a partir da raiz. Neste PC, o editor é `C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe`; o projeto está em `C:/Users/Marcos/Documents/Antigravity/Godot-game`.

## Testes por assunto

| Mudança | Suíte em scripts/tests |
|---|---|
| Combate, dano, defesa, equipamento | combat_smoke_test.gd |
| Caminhada, inventário, cripta, recompensas e saves | playable_regression.gd |
| Título, jornadas e capítulo 1 | journey_regression.gd |
| Rotinas e incursões noturnas | village_watch_regression.gd |
| Capital, audiência e capítulo 2 | capital_regression.gd |
| Cercas, navegação e luz | world_polish_regression.gd |
| Música por área e transições | audio_regression.gd, com renderização e áudio |
| Campanha por comandos e menus | full_campaign_run.gd, com pasta de saída |
| Comparação com save real | gear_trial.gd, com saída, save e modo/arma |

Exemplos locais:

```powershell
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --headless --path . --editor --import --quit
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --headless --path . --script res://scripts/tests/combat_smoke_test.gd
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --path . --script res://scripts/tests/audio_regression.gd
```

Leia o relatório da suíte para seus limites. Algumas regressões antigas eliminam encontros por script; a run completa usa entradas e dano normal. As suítes de combate/cripta usam seeds e posições controladas. Proteja saves pessoais e confira o isolamento da suíte antes de executá-la.

Para saídas descartáveis novas, use uma pasta ignorada pelo Git e pela Godot:

```powershell
New-Item -ItemType Directory -Force local-artifacts/run | Out-Null
New-Item -ItemType File -Force local-artifacts/.gdignore | Out-Null
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --path . --fixed-fps 60 --script res://scripts/tests/full_campaign_run.gd -- local-artifacts/run
```

## Arte, sem restaurar uma etapa antiga por acidente

- Vila: editar `tools/art/grunwald_layout.py`; regenerar terreno e cena pelos geradores atuais. Eles mantêm título e posições alinhados.
- Capital: posições em `scenes/levels/capital_district.gd`; piso em `tools/art/draw_capital_ground.py`, chamado por `draw_vadronia.capital()`.
- Elenco/animação: `tools/art/draw_cast.py`; conferir `scenes/player/player_art.gd` e `scripts/world/actor_art.gd` antes de regenerar.
- Atlas de natureza: original em `assets/vadronia/sources/`; extração em `tools/art/import_world_atlas.py`. O material de recorte está em `assets/vadronia/world/cutout.tres`.
- Os geradores precisam de Pillow. A cópia já usada neste PC fica em `C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/work/python`. Não reinstalar dependências sem necessidade.
- Não executar todos os geradores para uma alteração pequena. Alguns regeneram elenco, ícones e castelo além do mapa. O antigo aplicador visual foi descontinuado.

Exemplo restrito à vila, com o ambiente Python/Pillow configurado:

```powershell
$env:PYTHONPATH='C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/work/python;tools/art'
$env:PYTHONDONTWRITEBYTECODE='1'
python -c 'from draw_grunwald import world_assets; from write_grunwald_scene import write_scene; world_assets(); write_scene()'
```

Inspecione o diff dos PNGs e rode a Godot após regenerar. As seis músicas estão corretas; organização não exige remapeá-las ou convertê-las.

## GitHub e manutenção

1. Leia git status/diff e confirme owner/repo/branch. Não incluir alterações preexistentes de outra tarefa.
2. Verifique a mudança, atualize estado e índice de relatórios e revise os links.
3. Use Git autenticado se disponível. Como alternativa, a integração GitHub pode publicar blobs, árvore, commit e ref com proteção pelo SHA anterior.
4. Para essa alternativa, `python tools/maintenance/git_payload.py manifest` descreve o índice staged. `chunk OID INDEX` retorna blocos base64 de 18.000 bytes do blob Git exato. Valide o SHA retornado e compare a árvore remota com git write-tree antes de mover a ref.
5. Confira o HEAD remoto e sincronize a cópia local por fast-forward, preservando alterações locais. Sem força ou reescrita de histórico.
6. Nos dois repositórios antigos, atualize apenas o encaminhamento e os índices históricos. Não republicar o jogo/arte Godot ali.

## Pastas e memória

- Estado atual: um único PROJECT_STATE; fatos antigos permanecem nos relatórios.
- Novo relatório: docs/reports/data-assunto.md e entrada em docs/reports/README.md.
- Evidência durável: subpasta do relatório, só resultados aprovados e seus limites.
- Experimentos, quadros de vídeo e logs intermediários: local-artifacts ou arquivo de trabalho externo. Não versionar caches.
- docs/.gdignore impede que a Godot importe mídia documental; a galeria usa colagens integradas em assets/vadronia/portraits.
- Não mover cenas, Resources ou sprites por estética de pastas. Esses caminhos são contratos do runtime. Mudanças de caminho exigem atualização de consumidores e validação.
