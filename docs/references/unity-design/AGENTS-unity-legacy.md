# AGENTS.md

Instruções para agentes de código (Codex, Claude Code etc.).

## Contexto mínimo
Action RPG isométrico pixel art, Unity 6000.6.3f1, Windows. Leia `Docs/Vision.md` e `Docs/Decisions.md` antes de mudar qualquer coisa estrutural.

## Regras
- Pesquise o projeto antes de criar manager/service. Não duplique responsabilidades.
- Sem God Objects, sem `GameManager` gigante, sem event bus global.
- Gameplay nunca lê teclas direto: usa `IPlayerInputSource` (`Docs/Contracts.md`).
- Ataques usam `AttackDefinition`; o AnimationClip não é autoridade lógica.
- Persistência por `StableId`, nunca por referência a GameObject de cena.
- ScriptableObject = dados estáticos. Estado de save nunca vive em ScriptableObject.
- Sem alocação por frame em código de gameplay (`Update`, IA, combate).
- Mudanças pequenas e revisáveis. Não mexa em módulo de outro dono sem registrar em `Docs/Decisions.md`.
- Pilares CANON só mudam com aprovação do usuário (lista em `Docs/Vision.md`).

## Definition of Done
Ver `Docs/Testing.md`.

## Comandos
- Testes: Unity Test Runner → EditMode (ou `Unity -runTests -batchmode -projectPath . -testPlatform EditMode -testResults results.xml`).
