# Decisions

Formato: ID · Data · Área · Decisão · Motivo · Impacto. Status: ACEITA / PENDENTE / PROPOSTA.

| ID | Data | Área | Decisão | Motivo | Impacto | Status |
|---|---|---|---|---|---|---|
| D-001 | 2026-09-30 | Escopo | Vertical slice dividido em **Slice A** (combate) e **Slice B** (sistemas). | Seção 88 lista quase o jogo todo; validar diversão antes. | Roadmap | ACEITA |
| D-002 | 2026-09-30 | Render | **Resolução interna 640×360** (escala inteira 3x em 1080p), 16 pixels por unidade. Constantes em `PixelViewportConfig`. | Decidido pelo usuário; escala inteira evita pixels irregulares. | Câmera, UI, arte | ACEITA |
| D-003 | 2026-09-30 | Performance | Meta "2 GB de RAM total" reescrita: processo do jogo < ~700 MB (valor a medir) em PC de 4 GB com GPU integrada; 2 GB total permanece aspiracional. | Windows sozinho consome ~1,5–2 GB. | PerformanceBudgets | PROPOSTA |
| D-004 | 2026-09-30 | Progressão | Level-down: equipamento com requisito não cumprido **continua equipado** com penalidade leve; nada é desequipado. XP é a fonte de verdade; level e pontos são derivados. | Seção 18 não cobria o caso. | Progressão, Equipamento | PROPOSTA |
| D-005 | 2026-09-30 | Processo | Começar com 7 especialistas (ver `Specialists.md`) e subdividir sob demanda, não 16 áreas. | Overhead de coordenação. | Organização | ACEITA |
| D-006 | 2026-09-30 | Lore | Rota real de Vitehria exige mudança sucessória legítima ainda **não definida**. | Decisão narrativa do autor. | Conteúdo | PENDENTE (usuário) |
| D-007 | 2026-09-30 | Arquitetura | Sem Addressables, ECS, DI próprio. IDs de persistência são strings (`StableId`). | Seções 54 e 99. Strings legíveis facilitam debug de save. | Core, Save | ACEITA |
| D-008 | 2026-09-30 | Tooling | Unity 6000.6.3f1 (confirmada instalada no Hub do usuário); projeto criado pelo Hub e arquivos copiados por cima. | Não é possível gerar ProjectSettings/manifest sem o Editor. | Setup | ACEITA |
| D-009 | 2026-09-30 | Input | `PlayerInputFrame` ganhou `PointerScreenPosition`. Com mouse, `AimDirection` fica zero e o consumidor (`PlayerAimer`) converte o ponteiro em direção. | O input não conhece a posição do jogador na tela. | PlayerInput, Player | ACEITA |
| D-010 | 2026-09-30 | Player | Movimento em espaço de tela (W = cima); Y comprimido por `isoYScale` 0,5 (iso 2:1). Câmera alinha posição à grade de pixels; Pixel Perfect Camera fica para a pipeline de arte. | Simples e previsível para teclado e gamepad. | Player, Câmera | ACEITA |
| D-011 | 2026-09-30 | Arte | Placeholders gerados em runtime (`PlaceholderVisual`), sem assets. Só visíveis em Play. | Não bloquear desenvolvimento esperando arte (seção 89). | Cena de teste | ACEITA |
