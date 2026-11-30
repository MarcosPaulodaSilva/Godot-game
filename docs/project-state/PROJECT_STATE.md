# PROJECT_STATE — Projeto R / Godot

**Versão:** 0.0.6 — Passo 11 em integração (Cripta do Marco Partido)
**Data:** 2026-11-30
**Engine:** Godot 4.7.2, 2D, GL Compatibility

## FEITO

- **Passos 1–3 (Base):** Player 8-dir/360° + corrida + mira independente, `TestArena` (chão, praça, paredes, casa, poço, árvores), `FollowCamera` com look-ahead e zoom `3x`
- **Passo 4 (Combat Core compartilhado):** `AttackData`, `HealthComponent`, `StaminaComponent`, `Hitbox` (single-hit por janela, times), `Hurtbox` (i-frames), ataque em fases (`STARTUP -> ACTIVE -> RECOVERY`), input buffering, Block/Parry no mesmo comando (`0.18s` parry -> `RIPOSTE!` `1.35s` `+35%` dano), Guard Break e esquiva com i-frames
- **Passo 5 (IA de inimigo mínima):** `BanditDummy` com percepção por raio + linha de visão (`PhysicsRayQueryParameters2D`), leash, telegraph em `WINDUP`, reação a parry (`on_parried`) e recompensa de `+35 XP` ao morrer
- **Passo 6 (Ciclo Dia/Noite + Luz + Rotina de NPC):** `GameClock` (`F6` avança `+3h`), `DayNightVisuals` (`CanvasModulate` + 2 `PointLight2D`), `VillagerNPC` (`Gerda` com rotina praça ↔ abrigo seguro invulnerável à noite + diálogo `E`)
- **Passo 7 (Companion Konrad):** `KonradCompanion` segue sem bloquear passagem (`collision_layer = 4`), combate no mesmo Combat Core, recuperação automática de stuck/distância e estado `INCAPACITATED` com resgate (`E`)
- **Passo 8 (Inventário e Equipamento):** `ItemData`, `InventoryComponent` (único não duplica, quantidades `>= 0`), 3 armas com comportamento distinto (`iron_sword` `1`, `scout_dagger` `2`, `steel_greatsword` `3`) + consumível `healing_tonic`; abrir inventário em `I`.
- **Passo 9 (Progressão e Morte Central):** `ProgressionComponent` (pontos obtidos/disponíveis/investidos separados, `level_down` seguro) e `DeathResolver` centralizado (resgate na praça junto a Gerda + perda controlada de XP, sem perda de equipamento)
- **Passo 10 (Save/Load JSON versionado):** `SaveManager` (`user://grunwald-save-v1.json`, `schema_version = 1`, escrita atômica `.tmp` + rename, invariantes sem NaN/negativos, `F5` salva / `F9` carrega)
- **Testes automatizados:** `scripts/tests/combat_smoke_test.gd` passando em headless (`--quit-after 5` e `--script`, exit code 0)

## ATUAL

Passos 1–10 do vertical slice estão implementados. O Passo 11 já tem geração determinística de salas, geometria com portas, encontros, baú, área de descanso, Guardião Sem Nome com segunda fase e retorno para Grünwald. A integração de entrada/saída, morte dentro da cripta e relatos locais está no repositório, mas ainda precisa de validação no editor Godot. Nesta revisão, o menu ESC, o caderno por capítulos condicionados aos fatos da sessão, o mapa textual, configurações e inventário em I foram iniciados. Q dispara uma flecha que consome stamina; R dispara um Pulso Arcano em área com recarga de 7 s. As duas habilidades usam o Hitbox/Hurtbox atual. Tudo aguarda validação visual/interativa no editor. O material informativo dos projetos anteriores está reunido em `docs/references/` e resumido em `docs/world/WORLD_AND_CAST_REFERENCE.md`; esses arquivos não indicam conteúdo já jogável.

## PRÓXIMO

1. **Validação visual/interativa** no editor Godot: menu ESC, capítulos, mapa, inventário, ataque/defesa, flecha e pulso; depois percorrer a cripta e checar portas, combate, chefe, saída e morte.
2. Corrigir problemas observados na validação e confirmar o inventário e as habilidades dentro/fora da cripta.
3. Depois da validação das mecânicas, iniciar importação seletiva de arte/animações e música integrada ao jogo.

## BUGS CONHECIDOS

- A autenticação do Git pela CLI não está disponível nesta sessão; a branch de trabalho foi publicada pela conexão GitHub e sincronizada localmente. Se essa conexão não estiver disponível em uma sessão futura, verificar a autenticação antes de prometer publicação.
- O Passo 11 não foi validado visualmente nesta retomada; a cena do Guardião tinha uma declaração de recurso malformada, corrigida nesta sessão.

## DECISÕES IMPORTANTES

- Engine: Godot 4.7.2, 2D top-down (`MOTION_MODE_FLOATING`), `gl_compatibility`, `1920x1080` com `Camera2D` zoom `3x`
- Autoloads acessados com `get_node_or_null(^"/root/...")` nos scripts acoplados para manter compatibilidade tanto no jogo quanto em testes `--script` headless
