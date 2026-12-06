# Projeto R — Vadronia

Projeto R é um RPG de ação 2D em JavaScript. A versão atual reúne a campanha, o combate, as viagens e os saves com mapas, sprites e painéis Canvas. O código ativo fica em [motor/](motor/).

Para jogar no Windows, abra `Jogar Projeto R.exe` na raiz desta pasta. Ele abre o jogo numa janela própria com a versão mais recente publicada no GitHub, sem mexer nos arquivos de trabalho. [Como o executável funciona](tools/jogar/README.md).

Com Node.js 22 ou superior, rode os testes na raiz do repositório.

```powershell
npm --prefix motor test
```

- [Índice seletivo por tarefa (entrada para agentes)](docs/START_HERE.md)
- [Trabalho em conjunto com Codex e Claude](docs/COLABORACAO.md)
- [Estado geral e histórico de revisões (sob demanda)](docs/project-state/PROJECT_STATE.md)
- [Motor e testes](motor/README.md)
- [Desenhos e capturas dos novos mapas](docs/arte/novos-mapas/README.md)

**Cloud Base** identifica a versão antiga em HTML comparada com o jogo. A simulação e os testes atuais rodam no próprio computador. [Comparação histórica](docs/COMPARACAO-HTML.md).
