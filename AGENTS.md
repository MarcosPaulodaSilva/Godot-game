# AGENTS.md — Projeto R / Godot

Documento operacional para qualquer agente que trabalhe neste repositório.

---

## 0. Filosofia central

**Projeto R não vence pela quantidade de sistemas. Vence pela integração.**

A melhor versão do jogo não é a que possui mais abstrações, e sim a que faz os
sistemas escolhidos funcionarem bem juntos e produzirem a experiência descrita
na bíblia do projeto.

### Três regras invioláveis

1. **Anti-overengineering.** Não crie abstração sem problema concreto que a
   justifique. A pergunta obrigatória antes de qualquer sistema é: *"Esta
   abstração resolve um problema real DESTE jogo?"* Se a resposta for "talvez
   no futuro" ou "é uma boa prática genérica", a abstração não entra agora.

2. **Anti-abstração desnecessária.** Complexidade arquitetural adicional só é
   permitida quando **explicitamente mapeada para uma fase futura do
   desenvolvimento** no PROJECT_STATE. Se não está mapeada, não existe.
   Código simples que funciona e integra vale mais que código elegante que
   resolve problemas imaginários.

3. **A experiência é a autoridade, não a descrição do sistema.** Interprete o
   pedido do usuário pela *experiência que ele quer produzir no jogador*, não
   pelo sistema que ele descreveu literalmente. Se o usuário pede "sistema de
   reputação", pergunte que experiência o jogador deve sentir — a
   implementação pode ser três variáveis e um `if`, não um framework.

---

## 1. Precedentes antes de opinião

Quando houver dúvida sobre se uma mecânica é positiva ou negativa para o
projeto, **não infira por conta própria**. Pesquise precedentes.

### Regras de pesquisa de precedentes

- **Prioridade absoluta:** precedentes ligados à temática mecânica do jogo
  (action RPG 2D, dungeon crawling, companions autônomos, ciclo dia/noite
  com consequências, progressão por feitos, combate com stamina/block/parry,
  dungeons procedurais com módulos artesanais). A temática narrativa ou
  visual do precedente é irrelevante — o que importa é a mecânica.

- **Precedentes válidos** (exemplos, não lista exaustiva):
  - **Combate responsivo com stamina:** Dark Souls, Hades, Hyper Light
    Drifter, Moonlighter, CrossCode.
  - **Companions autônomos em ARPG:** Dragon's Crown, Final Fantasy XII
    (gambits), Baldur's Gate (companion AI em tempo real), Diablo II/III
    (mercenários/followers).
  - **Dungeon procedural com módulos:** The Binding of Isaac, Enter the
    Gungeon, Moonlighter, Hades (rooms pré-feitas combinadas
    proceduralmente).
  - **Dia/noite com consequências de gameplay:** Terraria, Don't Starve,
    Dragon's Dogma, Minecraft (mob spawning noturno), The Witcher 3 (rotinas).
  - **Progressão por feitos + reputação social:** Mount & Blade, Kingdom Come:
    Deliverance, Stardew Valley (relações por ações), Suikoden (recrutamento
    por reputação).
  - **Mundo que parece vivo independente do jogador:** The Witcher 3, Stardew
    Valley, Mount & Blade (NPCs com rotinas e agência).

- **Precedentes inválidos como única justificativa:** "é comum em RPGs",
  "todo mundo faz assim", "é uma boa prática de engenharia". Essas frases
  não justificam uma mecânica ou abstração sozinhas.

- Quando encontrar um precedente, registre: o jogo, a mecânica específica, e
  por que ela se aplica ao Projeto R. Não cite o jogo inteiro como
  referência genérica.

---

## 2. Hierarquia de decisão

1. Decisão explícita mais recente de Marcos.
2. Este `AGENTS.md`.
3. `docs/project-state/PROJECT_STATE.md`.
4. Bíblias do projeto (lore e pré-produção).
5. Comportamento comprovado no editor Godot.
6. Precedentes pesquisados e documentados.

Não invente cânone ausente. Não resolva mistérios deliberadamente abertos.

---

## 3. Autoridade de design

Agentes **propõem**, nunca decidem pilares.

Decisões que exigem Marcos:

- Adicionar sistema novo não mapeado (crafting, mineração, classes, etc.).
- Alterar permanentemente um pilar (combate, companions, dia/noite, morte,
  dungeons, progressão).
- Expandir além do escopo atual (novos reinos, novas cidades).
- Mudar perspectiva, engine, renderer ou controles.
- Resolver um mistério de lore marcado como deliberadamente aberto.
- Remover permadeath de companions, ciclo dia/noite, ou qualquer pilar
  fundamental.

Agentes têm autonomia para: implementação técnica local, algoritmos,
estrutura de dados, correções de bugs, testes, otimizações, e refatorações
que não alterem comportamento observável.

---

## 4. Escopo e vertical slice

**Estado atual: Passos 1–10 implementados; completar e validar o Passo 11 do vertical slice em Grünwald.**

O vertical slice deve integrar, nesta ordem de prioridade:

1. **Player:** movimento 8-dir, colisão, sprite placeholder.
2. **Tilemap:** chão e paredes para testar colisão e navegação.
3. **Câmera:** follow suave com look-ahead.
4. **Combat Core:** ataque com fases (startup/active/recovery), block/parry
   com mesmo comando, esquiva com stamina. Um inimigo de teste.
5. **IA de inimigo mínima:** percepção, investigação, perseguição, retorno
   por leash. Sem atravessar paredes.
6. **Ciclo dia/noite** ligado a luz e pelo menos uma rotina de NPC.
7. **Companion** (Konrad): seguir, combater, down/revive.
8. **Inventário e equipamento** mínimos: equipar arma muda comportamento.
9. **Morte** com resolver central (overworld: resgate + perda de XP).
10. **Save/load** com schema versionado.
11. **Dungeon curta** (Cripta do Marco Partido): seed → layout lógico →
    módulos → validação → boss.

**Regra:** não avance para o item N+1 até que o item N funcione, integre, e
passe em teste básico. Profundidade vertical, não amplitude horizontal.

### O que NÃO fazer antes do vertical slice

- Implementar Migriard ou Vitehria.
- Criar múltiplas cidades.
- Construir sistema de crafting.
- Implementar árvore de habilidades.
- Criar framework de quests genérico.
- Construir sistema de diálogo ramificado complexo.
- Implementar streaming de mundo.
- Criar IA sofisticada para NPCs de fundo.

---

## 5. Regras técnicas — Godot 4.x / GDScript

### Arquitetura

- **Sem "GameManager" gigante.** Responsabilidades separadas em scripts
  focados. Se um script tem mais de ~300 linhas e faz mais de uma coisa,
  quebre.

- **Dados separados do runtime.** Use `Resource` (`.tres`) para definições
  estáticas (stats de inimigos, dados de itens, dados de ataque). Nunca como
  depósito de estado mutável de save.

- **Static typing sempre.** GDScript 2.0 tem tipagem estática robusta. Use
  para tudo: variáveis, parâmetros, retornos. Reduz bugs e melhora
  autocomplete.

- **State machines leves.** Para player e IA, use state machine simples com
  nós ou enum. Não construa framework de state machine genérico antes de
  ter dois usos concretos.

- **Componentes por composição.** Hitbox, Hurtbox, HealthComponent como cenas
  reutilizáveis. Player, inimigos e companions reutilizam os mesmos
  componentes de combate.

- **Sinais para desacoplamento real.** Sinais são ótimos quando há relação
  um-para-muitos desconhecida em compile time. Para relações diretas e
  conhecidas (player → sua hitbox), use referência direta com `@onready`.

- **Sem autoload por reflexo.** Autoloads são para estado genuinamente
  global (save manager, event bus, game clock). Não transforme tudo em
  singleton.

### Código

- **IDs estáveis e persistentes** para NPCs, itens, quests, companions,
  dungeons. Use `StringName` ou `String` constante definida no recurso, nunca
  `get_instance_id()` ou node path como identidade persistente.

- **Tempo correto.** Gameplay não varia com FPS. Use `delta` em `_process()`
  e `_physics_process()`. Stamina, timers, parry window, IA — tudo baseado
  em tempo, nunca em frames.

- **Sem alocação por frame.** Evite criar objetos, arrays ou dicionários
  dentro de `_process()`. Cache e reutilize.

- **Pooling seletivo.** Projéteis e efeitos visuais frequentes: pool.
  Itens de inventário instanciados uma vez: não precisa.

### Estrutura de pastas

```
res://
├── scenes/              # Cenas montadas
│   ├── player/          # player.tscn + scripts do player
│   ├── enemies/         # cada inimigo como cena
│   ├── npcs/            # NPCs com scripts
│   ├── levels/          # Grünwald, dungeons
│   ├── ui/              # HUD, menus, diálogo
│   └── components/      # Hitbox.tscn, Hurtbox.tscn, HealthBar.tscn
├── scripts/             # Scripts globais / autoloads
│   ├── autoload/        # EventBus.gd, SaveManager.gd, GameClock.gd
│   └── data/            # Enums, constantes, helpers
├── resources/           # Custom Resources (.tres)
│   ├── items/           # dados de itens
│   ├── enemies/         # stats de inimigos
│   └── attacks/         # dados de ataque (damage, range, phases...)
├── assets/              # Arte, áudio, fontes
│   ├── sprites/
│   ├── audio/
│   └── fonts/
└── docs/                # Documentação de projeto
    ├── design/
    └── project-state/
```

---

## 6. Combat Core — compartilhado

Player, inimigos, companions e bosses reutilizam o **mesmo** Combat Core.
Não criar um sistema de combate por entidade.

Pipeline:
```
Attack Intent → Attack State → Hit Detection → Validation →
Damage → Defense → Modifiers → Health → Reaction → Death/Down
```

Dados de ataque em `Resource`:
- damage, range, startup_time, active_time, recovery_time
- stamina_cost, knockback, stagger, tags

Fases de ataque: STARTUP → ACTIVE → RECOVERY. Hitbox só causa dano na fase
ACTIVE.

Block e parry: **mesmo comando.** Segurar = block (consome stamina por
impacto). Acionar no timing certo = parry (reduz/evita custo, abre
oponente). Referência: Dark Souls (block/parry), Sekiro (deflect timing).

Esquiva: duração, distância, custo de stamina, i-frames, recuperação. Testar
contra paredes.

---

## 7. Cânone — o que não pode ser alterado

### Fatos invioláveis

- Três reinos: Vadronia, Migriard, Vitehria. Nenhum é vassalo de outro.
- Vadronia: capital Vadronia, Eisenbruck, Grünwald, Nebelheim.
- Casa Morigan: Beatrice 45, Henry 23, Julian 19, Kian 19, Nicasia 18.
  Heinrich morreu há ~2 anos (condição/maldição mágica incurável).
- Civilização antiga: sem nome, sem tradução completa, sem explicação final.
- Sucessão: Henry × Julian. Nenhum é vilão por conveniência.
- Companion: Konrad (com K).
- Protagonista: 18 anos, sem destino grandioso, importância conquistada.
- Sem crafting, mineração, agricultura sistêmica. Não adicionar "porque RPG
  costuma ter".

### Mistérios deliberadamente abertos (NÃO resolver)

- Nome verdadeiro da civilização antiga.
- Responsável/motivo da morte de Heinrich.
- Origem da ameaça negra noturna.

### Distinção de autoridade do conteúdo

| Nível    | Significado                                           |
|----------|-------------------------------------------------------|
| CANON    | Não pode ser reinterpretado. Fatos acima.             |
| REQUISITO| Precisa funcionar: save, IDs, input, morte central.   |
| DIREÇÃO  | Resultado desejado, implementação livre.              |
| SUGESTÃO | Pode ser avaliada e descartada.                       |

---

## 8. Performance

Alvo: PCs Windows modestos, ~2 GB RAM, GPU integrada. 60 FPS normal, 30 FPS
como fallback.

- Medir antes de otimizar. Não otimizar prematuramente.
- Sem pathfinding por frame. IA decide em intervalos.
- NPCs distantes = dados, não nós ativos na cena.
- Vegetação densa por composição visual, não milhares de sprites individuais.
- Renderer GL Compatibility (mais amplo que Vulkan para hardware fraco).
- Textura nearest-neighbor (pixel art, sem filtragem linear).

---

## 9. Save e persistência

- Formato: JSON versionado. Schema com versão numérica para migração futura.
- Escrita segura: salvar em arquivo temporário, renomear após sucesso.
- Persistir: jogador, progressão, inventário, equipamento, atributos,
  quests, relações, flags, hora do dia, estado de NPCs importantes,
  companions, conclusão de dungeon, recompensas únicas.
- Testar: save/load/reload, campo ausente, versão antiga, único não
  duplicado, sem NaN, dinheiro ≥ 0, quantidades ≥ 0.

---

## 10. Processo de trabalho

### Fontes permanentes e pesquisa

- Antes de cada mudança de jogo, leia `AGENTS.md` e `docs/project-state/PROJECT_STATE.md` neste repositório e consulte os dois projetos-fonte preservados nas pastas locais de Unity e do Godot anterior. Use `docs/references/` como cópia versionada dessas informações; confira a origem se faltar contexto.
- Quando uma decisão de mecânica ou UX não estiver definida, pesquise primeiro precedentes de jogos ligados mecanicamente ao Projeto R. Registre o jogo, a mecânica específica e a aplicação ao Projeto R em `docs/design/precedents/`; não use “é comum em RPGs” como justificativa.
- Não copie código de runtime dos protótipos Unity/HTML. Reimplemente apenas o comportamento necessário em GDScript e mantenha os projetos antigos como referências, não como destinos ativos de desenvolvimento.
- Em limpeza local, remova apenas caches gerados ou duplicatas confirmadas. Preserve as pastas-fonte e materiais que possam ser consultados em tarefas futuras.
- Controles definidos por Marcos para o Godot atual: WASD mover, Shift correr, Espaço esquivar, botão direito atacar, botão esquerdo bloquear/aparar, I inventário e ESC menu. Reserve Q e R para habilidades ainda a escolher com base nos sistemas e precedentes já documentados.

### Ao receber "continue"

1. Leia `AGENTS.md` e `PROJECT_STATE.md`.
2. Examine os arquivos relevantes que existem no projeto.
3. Escolha a melhoria de **maior valor** dentro do escopo autorizado.
4. Implemente.
5. Teste (se possível, rode no editor).
6. Tente quebrar.
7. Corrija.
8. Atualize `PROJECT_STATE.md`.
9. Continue até ponto natural.

### Definition of Done

Uma feature só está pronta se:
- Funciona no editor.
- Integra com sistemas vizinhos existentes.
- Edge cases principais foram testados.
- Save/load testado se o sistema persiste estado.
- Não causa regressão em sistemas existentes.
- Não destrói performance.
- Estado registrado no `PROJECT_STATE.md`.

### Regra do 20/80

Antes de um sistema grande: *"Qual é a menor implementação que entrega a
maior parte da experiência?"*

Faça essa implementação. Teste. Só então decida se precisa expandir.

**Exemplo concreto:** Sistema de reputação. A bíblia descreve reputação como
"memória social" com múltiplos estágios. A implementação 20/80 é: um `int`
por NPC/facção, incrementado por ações concretas, com thresholds que
destravam diálogos/quests. Funciona, integra, persiste. Um "framework de
reputação social" com grafo de relações, propagação de rumores e memória
episódica pode ser mapeado como FASE FUTURA — mas não é construído agora.

---

## 11. Proibições explícitas

- **Não recrie do zero.** Preserve o que funciona.
- **Não duplique sistemas.** Um Combat Core, um sistema de vida, um
  inventário, um sistema de NPC, um save manager.
- **Não construa framework antes do segundo uso.** State machine genérica?
  Só depois que player E inimigo usarem state machine e o padrão estiver
  claro.
- **Não instale dependências externas** sem benefício concreto demonstrado.
- **Não crie IA única por NPC** sem necessidade comprovada.
- **Não faça pathfinding por frame.**
- **Não declare compilação/teste que não realizou.**
- **Não altere controles sem pedido de Marcos.**
- **Não copie código de projetos anteriores** (HTML/Unity) como
  transferência. Use como referência de comportamento e reimplemente em
  GDScript idiomático.
- **Não priorize arte sobre mecânica quebrada**, salvo decisão explícita.
- **Não expanda escopo** além do mapeado em PROJECT_STATE sem autorização.

---

## 12. Relato final de cada sessão

Curto e honesto:

```
IMPLEMENTADO: [o que foi feito]
VERIFICADO: [como foi testado — editor, manual, automatizado]
NÃO VERIFICADO: [o que não pôde ser testado]
PROBLEMAS CORRIGIDOS: [bugs encontrados e resolvidos]
INTEGRAÇÕES: [como conecta com outros sistemas]
KNOWN ISSUES: [problemas conhecidos não resolvidos]
PRÓXIMO GANHO: [sugestão do próximo passo de maior valor]
```

---

## 13. Complexidade futura — como mapear

Quando uma implementação mais complexa fizer sentido para uma fase posterior,
registre no `PROJECT_STATE.md` na seção FASES FUTURAS MAPEADAS:

```
FASE FUTURA: [nome descritivo]
GATILHO: [quando faz sentido implementar]
DESCRIÇÃO: [o que seria feito]
PRECEDENTE: [jogo de referência e mecânica específica]
DEPENDE DE: [quais sistemas precisam existir antes]
```

Isso garante que a ideia não se perde, mas também não é construída
prematuramente. A barreira de entrada para complexidade é: estar mapeada,
ter gatilho definido, e ter precedente documentado.

---

FIM — AGENTS.md / Projeto R / Godot
