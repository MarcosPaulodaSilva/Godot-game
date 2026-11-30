# Projeto R — Godot

Action RPG 2D top-down em Godot 4.7.2, com renderizador GL Compatibility. O
vertical slice atual integra a arena de Grünwald, combate, ciclo dia/noite,
Konrad, inventário, progressão, save/load e a Cripta do Marco Partido.

## Abrir

1. Abra `project.godot` no Godot 4.7.2.
2. Execute a cena principal com **F6** ou o projeto com **F5**.

## Controles

- **WASD** ou setas: mover; **Shift**: correr.
- **Botão direito**: atacar; **botão esquerdo**: bloquear/parry.
- **Espaço**: esquivar; **Shift**: correr; **Q**: arco; **R**: Pulso Arcano.
- **E**: interagir; **I**: inventário.
- **ESC**: menu com história, mapa, configurações e controles.
- **F5**: salvar; **F9**: carregar; **F6**: avançar o relógio em 3 horas.

## Estado do projeto

Leia [`docs/project-state/PROJECT_STATE.md`](docs/project-state/PROJECT_STATE.md)
para o estado detalhado do vertical slice e os próximos critérios de validação.
O Passo 11 está implementado localmente e aguarda playtest visual/interativo no
editor. Não gere builds ou pacotes Windows sem pedido explícito do Marcos.

Para continuar o trabalho, siga [`AGENTS.md`](AGENTS.md). O contexto de mundo e
personagens está em [`docs/world/WORLD_AND_CAST_REFERENCE.md`](docs/world/WORLD_AND_CAST_REFERENCE.md),
com os documentos e referências visuais anteriores organizados em
[`docs/references/`](docs/references/README.md).
