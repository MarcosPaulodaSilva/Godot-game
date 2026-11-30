# Contracts

**O que este documento responde:** quais APIs públicas existem entre módulos hoje.
Manter pequeno. Cada contrato: dono, tipo, regra de uso.

| Contrato | Assembly | Dono | Regra |
|---|---|---|---|
| `StableId` | Game.Core | Arquitetura | Chave de persistência. Formato `[a-z0-9._-]+`. Nunca gerar em runtime para conteúdo autoral. |
| `PlayerInputFrame` + `IPlayerInputSource` | Game.PlayerInput | Player/Input | Direções em espaço de tela. Dead zone já aplicada. Com mouse: `AimIsPointer=true`, `AimDirection` zero, usar `PointerScreenPosition` (D-009). |
| `PlayerInputProvider` | Game.PlayerInput | Player/Input | Único que chama `Poll()` (uma vez por frame, ordem -100). Consumidores leem `Current`. |
| `PlayerAimer` | Game.Player | Player/Input | Expõe `Facing`, `Facing8`, `AimActive`, `AimOffset` (0..1, para câmera). |
| `PixelViewportConfig` | Game.Core | Arquitetura | 640×360, 16 PPU. Única fonte da resolução interna (D-002). |
| `AttackDefinition` (ScriptableObject) | Game.Combat | Combate | Tempos em segundos. Hit times relativos ao início da janela ativa. `TryValidate` deve passar. |
| `DamageInfo` | Game.Combat | Combate | Struct imutável de dano. |
| `SaveEnvelope`, `ISaveMigration`, `SaveMigrator` | Game.Save | Save | `schemaVersion` sempre gravado. Migração `N → N+1` para cada mudança incompatível. |
| `AtomicFileWriter` | Game.Save | Save | Todo save passa por ele (tmp → replace, mantém `.bak`). |

## Conceitos de input (nomes fixos)
MoveDirection, AimDirection, FacingDirection (derivado), CameraLookDirection (derivado), Attack, Block, Dodge, Ability, Interact.

## Eventos
Nenhum evento global definido ainda. Adicionar aqui quando surgir necessidade real.

## Controles padrão (remapeamento pendente)
| Ação | Teclado/mouse | Gamepad |
|---|---|---|
| Mover | WASD | Analógico esquerdo |
| Mirar | Mouse | Analógico direito |
| Ataque | Botão esquerdo | X (west) |
| Block/Parry | Botão direito | LB |
| Dodge | Espaço | B (east) |
| Interagir | E | A (south) |
| Habilidade 0 / 1 | Q / R | RB / RT |
