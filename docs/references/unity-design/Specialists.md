# Specialists

**O que este documento responde:** quais chats/agentes existem, o que cada um possui, e o prompt-base de cada um.

## Prompt-base (colar no início de cada chat especialista)
```
Você é responsável por [ÁREA]. Trabalhe só dentro desse escopo.
Antes: leia AGENTS.md, Docs/Vision.md, Docs/Contracts.md, Docs/Decisions.md; examine código relacionado; identifique dependências.
Durante: preserve código funcional, mudanças incrementais, sem duplicar sistemas, sem alocação por frame, mantenha testável.
Depois: rode testes, atualize Docs/Contracts.md se mudou API pública, registre decisões em Docs/Decisions.md, informe riscos e trabalho restante.
Pode corrigir incoerências locais e adicionar infraestrutura necessária.
Não altere pilares CANON nem módulos de outro dono sem registrar a necessidade.
```

## Especialistas iniciais (D-005)
| # | Chat | Dono de | Primeira tarefa |
|---|---|---|---|
| 00 | Coordenação | Roadmap, Decisions, ProjectState, integração | Resolver D-002 e D-006 com o usuário; revisar entregas |
| 01 | Arquitetura/Dados/Save | Core, Save, IDs, ScriptableObjects, bootstrap | Compilar fundação no Unity; bootstrap de cena mínimo |
| 02 | Player/Input/Câmera | PlayerInput (adaptador), movimento, aim/facing, câmera iso | Implementar `IPlayerInputSource` com Input System (KB/M + gamepad) |
| 03 | Combate | Combat, stamina/mana, dodge, block/parry, feedback | Máquina de ataque guiada por `AttackDefinition`; sala de teste |
| 04 | IA (inimigos + companions) | AI core, percepção, navegação, companion, recovery | 1 inimigo com telegraph; depois companion |
| 05 | Mundo/Streaming/Dungeons | Regiões, streaming, dia/noite, gerador de dungeon | Gerador lógico + validador com testes de seeds (sem arte) |
| 06 | QA/Performance | Testes, debug overlay, profiling, stress | Debug overlay e baseline de profiling do Slice A |

Criados sob demanda (não agora): UI, Economia/Inventário, NPC/Relações, Lore/Conteúdo, Arte/VFX, Áudio.
