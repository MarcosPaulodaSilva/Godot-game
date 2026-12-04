# Codex e Claude no Projeto R

`origin/main` é o ponto comum. Os dois agentes seguem [as mesmas instruções](../AGENTS.md) e podem refazer qualquer parte do jogo dentro da tarefa. Use o [índice](START_HERE.md) para localizar a área e o [estado atual](project-state/PROJECT_STATE.md) para saber o que está jogável e validado.

## Onde trabalhar

No computador de Marcos, a pasta principal é `Downloads/Projeto R/Projeto R Motor`. Se os dois estiverem trabalhando ao mesmo tempo, abra o Claude Code em `.worktrees/claude`, dentro dessa pasta. É uma segunda pasta de trabalho do mesmo Git, com histórico compartilhado e arquivos próprios. O Codex pode continuar na pasta principal. Se estiver trabalhando sozinho, o Claude também pode abrir a pasta principal.

```powershell
git status -sb
git worktree list
git fetch origin
git log -5 --oneline origin/main
```

Na pasta separada, a branch local `codex/claude-local` parte de `main`. Em uma tarefa que envolva edição em paralelo, use um branch próprio para a revisão. Se outro agente estiver na mesma parte do jogo, compare as mudanças antes de integrar. Uma solução anterior pode ser substituída deliberadamente. Registre o motivo e verifique o comportamento que precisa continuar funcionando.

## Onde encontrar o trabalho já feito

- **História e elenco.** Comece por [Mundo e elenco](world/WORLD_AND_CAST_REFERENCE.md), que aponta para a bíblia e para o Super Master Prompt. Confira o que entrou nos três capítulos em [Campanha e cânone](project-state/CAMPANHA-E-CANONE.md).
- **Mapa e movimento.** O [guia de Grünwald e Vadronia](arte/novos-mapas/README.md) reúne desenhos, capturas, colisões e o teste de caminhada. A revisão de referência é a [0.10.3, commit `4406c8c`](https://github.com/MarcosPaulodaSilva/Godot-game/commit/4406c8c9a893317b563d9cc0aa8d4a4ddb8125ad).
- **Motor, jogabilidade e mídia.** O [índice do projeto](START_HERE.md) aponta para a sessão, o combate, os equipamentos, as rotinas dos NPCs, a cripta, o Laboratório, os menus, os saves e as pastas de sprites e sons. O [guia do motor](../motor/README.md) traz os pontos de entrada e a cobertura dos testes.
- **Referências antigas.** O [comparativo Cloud Base](COMPARACAO-HTML.md) e os dois repositórios históricos linkados no [índice](START_HERE.md) ajudam a conferir mecânicas, falas e arte já estudadas.

## Como passar uma mudança adiante

1. Confira `git status -sb` e `origin/main`. Integre as mudanças recentes que afetem sua tarefa. Se os históricos divergirem, revise as duas versões antes de integrar e rode os testes na versão combinada.
2. Faça commits com os arquivos da tarefa. Rode `npm --prefix motor test` e o teste específico do sistema. Para arte e colisão, instale as dependências com `npm --prefix motor ci` e use `npm --prefix motor run art:preview` ou `npm --prefix motor run art:walk`.
3. Publique o branch em uso ou integre na `main` quando a revisão estiver pronta e compatível com o trabalho em andamento. Use o acesso GitHub disponível no seu aplicativo. Confirme no remoto qual commit ficou publicado. Preserve commits locais caso o acesso à publicação esteja indisponível.
4. Deixe no commit ou no pull request o que mudou, o que foi testado, como reproduzir e o que ficou pendente. Atualize o documento do sistema alterado quando o comportamento mudar. Capturas locais ficam em `local-artifacts/`. Inclua no Git as imagens que fazem parte do jogo ou da documentação publicada.
