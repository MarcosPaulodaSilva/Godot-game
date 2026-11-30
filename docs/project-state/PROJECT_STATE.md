# PROJECT_STATE — Projeto R / Godot

**Versão:** 0.0.4 — Passos 1–7 (inclui Companion Konrad)
**Data:** 2026-11-30
**Engine:** Godot 4.7.2, 2D, GL Compatibility

## FEITO

- **Passos 1–3 (Base):** Player 8-dir/360° + corrida + mira independente, `TestArena` (chão, praça, paredes, casa, poço, árvores), `FollowCamera` com look-ahead e zoom `3x`
- **Passo 4 (Combat Core compartilhado):**
  - `AttackData` (`scripts/combat/attack_data.gd`), `HealthComponent`, `StaminaComponent`, `Hitbox` (single-hit por janela, times), `Hurtbox` (i-frames)
  - `Player`: estados `MOVE / ATTACK / BLOCK / DODGE / STAGGER / DEAD`, ataque em fases `STARTUP -> ACTIVE -> RECOVERY` com input buffering, **Block e Parry no mesmo comando** (janela de parry `0.18s` sem custo de stamina + stun no atacante + janela de `RIPOSTE!` `1.35s` com `+35%` de dano), Guard Break ao zerar stamina, esquiva com i-frames e colisão por `move_and_slide()`
  - `HUD` (`scenes/ui/hud.tscn`): barras de HP/Stamina, feedback de combate (`PARRY!`, `BLOCK`, `RIPOSTE!`, `GUARD BREAK!`), relógio e caixa de diálogo
- **Passo 5 (IA de inimigo mínima):**
  - `BanditDummy` (`scenes/enemies/bandit_dummy.tscn`): reutiliza o mesmo Combat Core, estados `IDLE / CHASE / WINDUP / ATTACK / RECOVER / STAGGER / RETURN / DEAD`, percepção com raio + linha de visão (`PhysicsRayQueryParameters2D`, sem atravessar paredes), leash para spawn, telegraph visível antes do golpe e reação a parry (`on_parried`)
- **Passo 6 (Ciclo Dia/Noite + Luz + Rotina de NPC):**
  - `GameClock` (autoload): ciclo de 24h com fases `Amanhecer / Dia / Entardecer / Noite` (atalho `F6` avança `+3h` para teste)
  - `DayNightVisuals` (`CanvasModulate`) + 2 lanternas `PointLight2D` que acendem ao entardecer/noite
  - `VillagerNPC` (`Gerda`): vai para a praça de dia, retorna para casa ao entardecer/noite e entra em abrigo seguro (`is_sheltered = true`, invulnerável), diálogo contextual com `E`
- **Passo 7 (Companion Konrad):**
  - `KonradCompanion` (`scenes/npcs/konrad_companion.tscn`): segue o jogador sem bloquear passagem (`collision_layer = 4`), combate inimigos próximos usando o mesmo Combat Core, recuperação automática se ficar preso ou distante (`> 220px`), estado `INCAPACITATED` com resgate via `E`
- **Testes automatizados:** `scripts/tests/combat_smoke_test.gd` passando em headless (`--quit-after 5` e `--script`, exit code 0)

## ATUAL

Passos 1–7 do vertical slice implementados e validados em headless. Projeto registrado no `projects.cfg` do launcher da Godot.

## PRÓXIMO

1. **Passo 8 — Inventário e equipamento mínimos** (trocar arma muda comportamento)
2. **Passo 9 — Morte do jogador com resolver central** (resgate em cidade + perda controlada de XP)
3. **Passo 10 — Save/Load JSON versionado**
4. **Passo 11 — Dungeon curta (Cripta do Marco Partido)**

## BUGS CONHECIDOS

- `git push` para `origin/main` pendente por autenticação no terminal.

## DECISÕES IMPORTANTES

- Engine: Godot 4.7.2, 2D top-down (`MOTION_MODE_FLOATING`), `gl_compatibility`, `1920x1080` com `Camera2D` zoom `3x`
- Combat Core compartilhado entre Player e Inimigos via composição (`HealthComponent`, `StaminaComponent`, `Hitbox`, `Hurtbox`, `AttackData`)
- `GameClock` como autoload global leve para sincronizar iluminação, rotinas de NPC e HUD
