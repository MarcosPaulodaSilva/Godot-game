# Projeto R — Godot

Action RPG 2D top-down em Godot 4.7.2, com renderizador GL Compatibility. O
vertical slice atual integra a vila de Grünwald expandida, combate, ciclo
dia/noite, Konrad, inventário com loot por raridade, progressão, save/load e a
Cripta do Marco Partido com encontros progressivos e chefe final.

## Abrir

1. Abra `project.godot` na raiz deste repositório no Godot 4.7.2. A tela inicial mostra **Versão 0.3.3**.
2. Execute com **F5**. Em **Jogar**, escolha **Jornada de Marcos**, **Jornada II**, **Jornada III** ou **Laboratório**. A Jornada de Marcos usa o mesmo arquivo do save antigo. Cada outro slot tem seu próprio arquivo.
3. Na praça, converse com os moradores. Leia os três relatos e siga a trilha nordeste do bosque até o portal sob a ruína do Marco Partido. Ajude três vezes a vila e fale com Konrad para convidá-lo. Depois, use **E** perto dele para pedir que espere, volte à praça ou acompanhe você.

## Controles

- **WASD** ou setas: mover; **Shift**: correr.
- **Botão esquerdo**: atacar com a arma ativa ou disparar o arco. **Botão direito**: usar o escudo para bloquear ou aparar.
- **Espaço**: esquivar; **Q**: alternar entre a arma corpo a corpo equipada e o arco; **R**: Pulso Arcano.
- **E**: interagir; **I**: inventário.
- **ESC**: menu com o diário de missões, história, mapa, configurações e controles.
- Salvar, carregar, catálogo e mapa ficam no menu **ESC**. As ferramentas de teste aparecem em **ESC** quando a jornada ativa é o **Laboratório**.

## Estado do projeto

O [polimento do mundo](docs/reports/2026-12-01-polimento-mundo.md) reúne as referências visuais, as capturas reais, a revisão das cercas, os mercados e a medição da navegação dos NPCs.

Leia [`docs/project-state/PROJECT_STATE.md`](docs/project-state/PROJECT_STATE.md)
para o estado detalhado do vertical slice e os próximos critérios de validação.
A [revisão final de Grünwald](docs/reports/2026-12-01-revisao-final-grunwald.md) reúne a verificação das mecânicas, dos sprites e dos pontos interativos. Em **ESC → Catálogo de itens**, procure por nome, raridade ou local.
O [relatório do elenco e do combate visual](docs/reports/2026-11-30-elenco-e-combate-visual.md) descreve as quatro vistas, as animações do protagonista e a empunhadura.
O [relatório de polimento](docs/reports/2026-11-30-grunwald-polimento.md) descreve o lago, as missões, o relógio e as ordens de Konrad.
O [relatório da ronda de Grünwald](docs/reports/2026-12-01-ronda-grunwald.md) descreve os novos trajetos, os ataques à vila e o ajuste dos empurrões.
No [Capítulo 2](docs/reports/2026-12-01-capitulo-2-vadronia.md), use o convite dos Morigan para viajar pela Estrada Real, visitar Vadronia e devolver a primeira remessa a Grünwald.
O [relatório de Grünwald, fazenda e ruína](docs/reports/2026-11-30-grunwald-vila-e-ruina.md) descreve o mapa, a arte jogável e a validação.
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
godot --headless --path . --fixed-fps 60 --script res://scripts/tests/journey_regression.gd
```

Para continuar o trabalho, siga [`AGENTS.md`](AGENTS.md). O contexto de mundo e
personagens está em [`docs/world/WORLD_AND_CAST_REFERENCE.md`](docs/world/WORLD_AND_CAST_REFERENCE.md),
com os documentos e referências visuais anteriores organizados em
[`docs/references/`](docs/references/README.md).
