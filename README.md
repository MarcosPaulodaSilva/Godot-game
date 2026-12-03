# Projeto R — Vadronia

O desenvolvimento atual está no [motor próprio em JavaScript](motor/README.md). A etapa atual roda e é testada pelo Node. A documentação abaixo descreve a última versão publicada em Godot.

## Referência Godot 0.4.0

Action RPG 2D em Godot 4.7.2, GL Compatibility. A jornada principal adapta nativamente a campanha HTML 0.25.9, preservando o mundo e a arte Godot. Os dois capítulos anteriores, incluindo a capital Vadronia, continuam acessíveis em Jornadas anteriores.

## Abrir e jogar

1. Abra project.godot no Godot 4.7.2 e execute com F5. A tela inicial mostra a versão 0.4.0.
2. Em Jogar, escolha Jornada de Marcos, Jornada II, Jornada III ou Laboratório. A nova campanha usa arquivos separados dos saves anteriores.
3. Converse com Konrad, Elsbeth, Brunna, Gerda e Otto. Cumpra seus pedidos, equipe-se e explore a ruína pela trilha nordeste. Para continuar um save antigo ou os dois capítulos anteriores, escolha Jornadas anteriores na seleção de jornadas.

## Onde encontrar cada coisa

- [Comece aqui: mapa curto de arquivos e três repositórios](docs/START_HERE.md).
- [Estado atual e próximos ganhos](docs/project-state/PROJECT_STATE.md).
- [Relatórios e evidências por assunto](docs/reports/README.md).
- [Comandos, testes, arte e publicação](docs/workflow/README.md).
- [História, personagens e referências preservadas](docs/references/README.md).
- [Regras para agentes](AGENTS.md).

## Controles

WASD/setas movem; Shift corre; Espaço esquiva. Botão esquerdo ataca ou dispara, direito bloqueia/apara. Q alterna arma/arco; R usa o pulso; E interage.

I reúne inventário e equipamento. ESC reúne diário, história, mapa, opções, catálogo e salvar/carregar. Ferramentas de desenvolvimento ficam no Laboratório.

No diário, **Vida da vila, crônicas e bestiário** reúne obras, pedidos diários, necessidades, ferimentos, memórias e títulos. As conversas também oferecem acesso contextual. No inventário, Personagem reúne cinco atributos, estatísticas e redistribuição de pontos. [Port nativo, evidências e limites](docs/reports/2026-12-02-port-html-godot.md).

## Continuar o projeto

O código atual fica neste repositório. As origens anteriores estão preservadas como referência e encaminham para cá. Consulte o guia antes de buscar documentos grandes. Não gerar executáveis ou pacotes Windows sem pedido explícito de Marcos.
