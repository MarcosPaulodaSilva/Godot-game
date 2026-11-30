# Roadmap

**O que este documento responde:** ordem de construção e critérios de saída de cada marco.

Regra: não multiplicar conteúdo se o marco atual não estiver saudável.

## Marco 0 — Fundação (esta entrega)
- [x] Estrutura de pastas, docs, AGENTS.md
- [x] Contratos: `StableId`, `IPlayerInputSource`/`PlayerInputFrame`, `AttackDefinition`, save atômico/versionado
- [x] Testes EditMode dos itens acima
- [x] Projeto criado, 22 testes EditMode passando
- [x] Resolução interna definida: 640×360 (D-002)

## Slice A — "O combate é bom?" (validar diversão primeiro)
- [~] Adaptador de input (Input System): teclado/mouse + gamepad, dead zone — escrito, aguardando playtest
- [~] Player: movimento e facing/aim separados — escrito, aguardando playtest; state machine pendente
- [~] Câmera isométrica fixa: follow e look-ahead escritos; limites pendentes
- [ ] Combate mínimo: ataque, stamina, dodge, block/parry, hit reaction, hit-stop
- [ ] 1 inimigo com telegraph; sala de teste
- [ ] Debug overlay (FPS, frame time, GC)
- **Saída:** playtest do usuário aprova a sensação. Senão, iterar aqui.

## Slice B — "A arquitetura aguenta?"
- [ ] Inventário + equipamento + loot básico; XP/level (com recálculo, ver D-004)
- [ ] 1 companion (brain, follow, recovery/teleport seguro, incapacitação)
- [ ] Pequeno overworld + assentamento + NPCs com rotina simples
- [ ] Streaming por regiões (full/reduced/data)
- [ ] Dia/noite + iluminação
- [ ] Dungeon pequena: gerador lógico → validação → módulos → boss simples
- [ ] Morte + resgate; save/load manual + autosave; UI essencial
- [ ] Stress test + orçamentos medidos (`PerformanceBudgets.md`)
- **Saída:** checklist da seção 105 do Prompt Mestre.

## Expansão (somente após Slice B)
Relações/reputação, guildas, primeiro reino, depois os demais.
