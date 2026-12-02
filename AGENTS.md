# Projeto R — instruções para continuar

Action RPG 2D em Godot 4.7.2, GDScript tipado, GL Compatibility. Projeto ativo: MarcosPaulodaSilva/Godot-game, main. O conteúdo atual chega ao final do capítulo 2.

## Retomada curta

1. Leia [o guia por assunto](docs/START_HERE.md) e [o estado atual](docs/project-state/PROJECT_STATE.md).
2. Consulte os três repositórios apontados no guia. Nos históricos, leia primeiro README/CONTINUE_IN_GODOT e busque material específico sob demanda; suas instruções de engine e controles antigos não regem este jogo.
3. Use rg nos arquivos indicados e leia trechos. Não carregar bíblias, relatórios, saves ou catálogos inteiros por padrão.
4. Confira branch e git status; preserve alterações de Marcos. O pedido explícito mais recente tem prioridade.

## Comandos e validação

Da raiz, com Godot no terminal:

```powershell
godot --headless --path . --editor --import --quit
godot --headless --path . --script res://scripts/tests/combat_smoke_test.gd
```

[Fluxo de trabalho](docs/workflow/README.md): comandos locais exatos, testes, arte e GitHub. **Não gerar executáveis ou pacotes Windows sem pedido explícito de Marcos.** Validar no editor e com testes proporcionais.

## Experiência e escopo

- Interprete a experiência desejada; priorize integração e profundidade.
- Anti-overengineering e anti-abstração desnecessária. Complexidade adicional exige fase futura explícita no estado, com gatilho, descrição, dependências e precedente. Sem framework antes de um problema concreto repetido.
- Não recriar o projeto, duplicar sistemas ou adicionar reinos, classes, crafting, mineração, agricultura sistêmica e outros pilares por iniciativa própria.
- Pesquise precedentes/código aberto próximos da temática **mecânica** do pedido. Em dúvida, pesquise antes de concluir. Registre comportamento e aplicação; reimplemente referências Unity/HTML em GDScript, sem transferência cega.
- Preserve casas aprovadas, proporções de portas/personagens, identidade do elenco e circulação funcional. Conceitos não são capturas do jogo. Antes de regenerar arte, consulte o fluxo específico.
- HUD discreto; inventário/equipamento em I; história, mapa, opções, catálogo e save/load em ESC. Não alterar controles sem pedido.
- Controles: WASD/setas; Shift correr; Espaço esquivar; esquerdo atacar/arco; direito escudo/parry; Q alternar arma/arco; R pulso; E interagir.
- Cinco minutos de luz e dois de noite. Konrad é recrutado por confiança e pode acompanhar, esperar ou voltar à praça; moradores e ameaças mantêm rotinas.

## Cânone

- Vadronia, Migriard e Vitehria são soberanos; Vadronia inclui capital, Eisenbruck, Grünwald e Nebelheim.
- Morigan: Beatrice 45, Henry 23, Julian/Kian 19, Nicasia 18. Heinrich morreu há cerca de dois anos de condição/maldição mágica incurável.
- Protagonista tem 18 anos e conquista importância por ações. **Konrad**, com K. Henry e Julian não viram vilões por conveniência.
- Não resolver os mistérios da civilização antiga, morte de Heinrich e ameaça noturna.
- Consulte [mundo e elenco](docs/world/WORLD_AND_CAST_REFERENCE.md); bíblia e imagens estão mapeadas no guia.

## Implementação

- Tipagem estática, IDs estáveis, tempo por delta. Definições em Resources; estado mutável separado.
- Um Combat Core compartilhado: intenção, fases, janela da hitbox, defesa, dano, reação e morte. Preserve single-hit, i-frames, parry e stamina.
- Composição simples, referências diretas quando bastam e sinais para desacoplamento real. Evite GameManager gigante, autoloads por reflexo e IA exclusiva por NPC.
- Preserve UIDs, NodePaths, máscaras e imports intencionalmente versionados. Não trocar engine ou renderer por iniciativa própria.
- Pixel art nearest; medir antes de otimizar. Sem pathfinding por frame ou alocação evitável no loop. Pooling apenas com ganho concreto.
- Save JSON versionado e atômico; migração segura, valores finitos, dinheiro/quantidades não negativos, recompensas únicas sem duplicação. Testar morte, localização e companions.
- Testar no Laboratório ou save isolado. Não sobrescrever jornadas pessoais. Declarar assistência dos testes; não afirmar execução, compilação ou playtest humano não realizado.

## Entrega e organização

1. Verifique integração na Godot, corrija falhas e atualize o estado. Evidências datadas ficam em docs/reports, com entrada no índice.
2. Publique a mesma revisão local no GitHub e confira o commit remoto. Marcos autorizou atualizar main; proteja contra concorrência. Sem force push, reset destrutivo ou reescrita de histórico.
3. Nos históricos, mantenha materiais e encaminhamento. Não replique novos assets ou crie jogos concorrentes.
4. Informe alterações, testes e limites. Se publicar falhar, preserve arquivos e registre a pendência.
5. Este arquivo é a autoridade operacional; CLAUDE.md apenas o importa. Estado atual fica em um lugar; índices apontam para ele.
6. Leia docs/history e docs/references sob demanda como história/referência. Ao mover um caminho, atualize os índices e valide links. Evite cópias de projetos e resumos gigantes.
