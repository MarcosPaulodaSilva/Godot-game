# Projeto R — Godot

Action RPG 2D top-down em Godot 4.7.2, com renderizador GL Compatibility. O
vertical slice atual integra a vila de Grünwald expandida, combate, ciclo
dia/noite, Konrad, inventário com loot por raridade, progressão, save/load e a
Cripta do Marco Partido com encontros progressivos e chefe final.

## Abrir

1. Abra `project.godot` no Godot 4.7.2.
2. Execute o projeto com **F5**. Na praça, aproxime-se das placas para ler os três relatos e siga a estrada leste até o Marco Partido. A trilha sudeste leva ao acampamento no bosque.

## Controles

- **WASD** ou setas: mover; **Shift**: correr.
- **Botão esquerdo**: atacar com a arma ativa ou disparar o arco. **Botão direito**: usar o escudo para bloquear ou aparar.
- **Espaço**: esquivar; **Q**: alternar entre a arma corpo a corpo equipada e o arco; **R**: Pulso Arcano.
- **E**: interagir; **I**: inventário.
- **ESC**: menu com história, mapa, configurações e controles.
- Salvar e carregar ficam no menu **ESC**; o relógio avança pelo ciclo normal.

## Estado do projeto

Leia [`docs/project-state/PROJECT_STATE.md`](docs/project-state/PROJECT_STATE.md)
para o estado detalhado do vertical slice e os próximos critérios de validação.
O [relatório da revisão](docs/reports/2026-11-30-revisao-e-combate.md) descreve as correções e os testes.
A regressão cobre a travessia do bosque, combate, equipamento e retorno da
cripta. A edição de equipamento fica em **I**, com atributos à vista. Carregar
um save feito na cripta reinicia os encontros na entrada da mesma seed e
mantém as recompensas já coletadas. Não gere builds ou pacotes Windows sem
pedido explícito do Marcos.

Com o Godot do projeto disponível no terminal, use:

```powershell
godot --headless --editor --path . --quit
godot --headless --path . --script res://scripts/tests/combat_smoke_test.gd
godot --headless --path . --fixed-fps 60 --script res://scripts/tests/playable_regression.gd
```

Para continuar o trabalho, siga [`AGENTS.md`](AGENTS.md). O contexto de mundo e
personagens está em [`docs/world/WORLD_AND_CAST_REFERENCE.md`](docs/world/WORLD_AND_CAST_REFERENCE.md),
com os documentos e referências visuais anteriores organizados em
[`docs/references/`](docs/references/README.md).
