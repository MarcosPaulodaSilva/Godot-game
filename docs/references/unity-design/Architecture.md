# Architecture

**O que este documento responde:** estrutura de pastas/assemblies, princípios, dependências permitidas.

## Estrutura
```
Assets/_Project/
  Scripts/
    Core/          Game.Core        StableId, PixelViewportConfig, PlaceholderVisual
    PlayerInput/   Game.PlayerInput PlayerInputFrame, IPlayerInputSource, adaptador Input System, provider
    Combat/        Game.Combat      AttackDefinition, DamageInfo
    Player/        Game.Player      PlayerLocomotion, PlayerAimer, IsoCameraFollow, Direction8
    Editor/        Game.Editor      Ferramentas de editor (cena de teste do Slice A)
    Save/          Game.Save        SaveEnvelope, AtomicFileWriter, migrações
  Tests/EditMode/  Game.Tests.EditMode
  Data/            ScriptableObjects de conteúdo
  Art/ Prefabs/ Scenes/
```
Novos módulos entram como novo assembly em `Scripts/<Modulo>/`.

## Dependências permitidas
`Core` ← todos. `Combat`, `PlayerInput`, `Save` não dependem entre si. Quem integra (Player, IA) referencia vários; nunca o contrário. Dependência circular = erro de design.

## Princípios
- Composição em vez de herança; interfaces para relação direta; eventos só quando o desacoplamento é real.
- Código separado de conteúdo (ScriptableObjects/JSON). Adicionar item/inimigo/quest não altera código central.
- Estado mutável de save fora de ScriptableObject; referenciado por `StableId`.
- Sem alocações por frame em gameplay. Pooling só para projéteis/partículas/entidades frequentes.
- Addressables: não usar até haver problema real (D-007).
- Input via Input System package, escondido atrás de `IPlayerInputSource`.

## Restrições conhecidas
- Código escrito sem acesso ao Editor. Fundação validada (22 testes EditMode). Slice A (input/player/câmera) ainda não validado no Unity.
- Requer o pacote Input System e Active Input Handling = Input System (ou Both).
- Câmera/pixel art: sem Pixel Perfect Camera ainda; exibir em múltiplos de 360 px de altura (1080p = 3x).
