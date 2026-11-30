# PROJECT_STATE — Projeto R / Godot

**Versão:** 0.0.5 — Passos 1–10 (Inventário, Progressão, Morte Central e Save/Load JSON)
**Data:** 2026-11-30
**Engine:** Godot 4.7.2, 2D, GL Compatibility

## FEITO

- **Passos 1–3 (Base):** Player 8-dir/360° + corrida + mira independente, `TestArena` (chão, praça, paredes, casa, poço, árvores), `FollowCamera` com look-ahead e zoom `3x`
- **Passo 4 (Combat Core compartilhado):** `AttackData`, `HealthComponent`, `StaminaComponent`, `Hitbox` (single-hit por janela, times), `Hurtbox` (i-frames), ataque em fases (`STARTUP -> ACTIVE -> RECOVERY`), input buffering, Block/Parry no mesmo comando (`0.18s` parry -> `RIPOSTE!` `1.35s` `+35%` dano), Guard Break e esquiva com i-frames
- **Passo 5 (IA de inimigo mínima):** `BanditDummy` com percepção por raio + linha de visão (`PhysicsRayQueryParameters2D`), leash, telegraph em `WINDUP`, reação a parry (`on_parried`) e recompensa de `+35 XP` ao morrer
- **Passo 6 (Ciclo Dia/Noite + Luz + Rotina de NPC):** `GameClock` (`F6` avança `+3h`), `DayNightVisuals` (`CanvasModulate` + 2 `PointLight2D`), `VillagerNPC` (`Gerda` com rotina praça ↔ abrigo seguro invulnerável à noite + diálogo `E`)
- **Passo 7 (Companion Konrad):** `KonradCompanion` segue sem bloquear passagem (`collision_layer = 4`), combate no mesmo Combat Core, recuperação automática de stuck/distância e estado `INCAPACITATED` com resgate (`E`)
- **Passo 8 (Inventário e Equipamento):** `ItemData`, `InventoryComponent` (único não duplica, quantidades `>= 0`), 3 armas com comportamento distinto (`iron_sword` `1`, `scout_dagger` `2`, `steel_greatsword` `3`) + consumível `healing_tonic` (`H`)
- **Passo 9 (Progressão e Morte Central):** `ProgressionComponent` (pontos obtidos/disponíveis/investidos separados, `level_down` seguro) e `DeathResolver` centralizado (resgate na praça junto a Gerda + perda controlada de XP, sem perda de equipamento)
- **Passo 10 (Save/Load JSON versionado):** `SaveManager` (`user://grunwald-save-v1.json`, `schema_version = 1`, escrita atômica `.tmp` + rename, invariantes sem NaN/negativos, `F5` salva / `F9` carrega)
- **Testes automatizados:** `scripts/tests/combat_smoke_test.gd` passando em headless (`--quit-after 5` e `--script`, exit code 0)

## ATUAL

Passos 1–10 do vertical slice implementados e validados em headless. Falta apenas o Passo 11 (Dungeon curta: Cripta do Marco Partido) e a validação visual/interativa no editor por Marcos.

## PRÓXIMO

1. **Passo 11 — Dungeon curta (Cripta do Marco Partido):** geração por seed (layout lógico -> módulos -> validação -> boss **Guardião Sem Nome** com fases e telegraph)
2. **História local de Grünwald:** Mural de Avisos, Banca da Praça e Placa da Guilda ("Vozes da vila") integrados ao diálogo de Konrad
3. **Playtest visual/interativo** no editor Godot e polimento de game feel

## BUGS CONHECIDOS

- `git push origin main` precisa ser executado em terminal interativo por Marcos para autenticar no GitHub.

## DECISÕES IMPORTANTES

- Engine: Godot 4.7.2, 2D top-down (`MOTION_MODE_FLOATING`), `gl_compatibility`, `1920x1080` com `Camera2D` zoom `3x`
- Autoloads acessados com `get_node_or_null(^"/root/...")` nos scripts acoplados para manter compatibilidade tanto no jogo quanto em testes `--script` headless
