# Jogar Projeto R

`Jogar Projeto R.exe` abre o jogo numa janela própria do Edge (ou do Chrome). Ele fica na raiz de `Projeto R Motor`, ao lado de `motor/`, e não é versionado.

- **GitHub.** O jogo roda a partir de uma cópia própria do `main` do GitHub, em `local-artifacts/jogo`. É um worktree do mesmo repositório, então a cópia não baixa o histórico de novo. Ao abrir, e depois a cada três minutos, o executável busca `origin/main` e atualiza essa cópia. A pasta de trabalho do Codex e do Claude nunca é alterada.
- **Mudanças com a janela aberta.** Quando a cópia muda, aparece um aviso para salvar e recarregar (F5).
- **Sem acesso.** Sem Git ou sem acesso ao GitHub na primeira abertura, o jogo usa os arquivos da própria pasta. Depois disso, usa a última versão baixada.
- **Versão em uso.** O título da janela e um aviso no canto inferior, ao abrir, mostram a origem e o commit em uso.
- **Abertura.** Com o título ligado, o jogo completo (`createMapRuntime`) abre com a abertura animada. Qualquer tecla, clique ou botão do controle pula; Opções > "Abertura ao abrir o jogo" desliga. Vem do `motor/` da cópia, sem gerar o executável de novo.
- **Saves.** Ficam em `%APPDATA%\Projeto R\saves`, um arquivo por slot, fora do repositório.
- **Encerramento.** O servidor local (`127.0.0.1:47615`) encerra cerca de 45 s depois que a última janela fecha. Enquanto a primeira atualização baixa, a janela pede o estado a cada 0,4 s e isso também conta como sinal de vida: um download lento do GitHub não derruba mais o servidor ("Failed to fetch" ao abrir, corrigido em 08/12/2026). Abrir o executável de novo com o jogo aberto só abre outra janela.
- **Registro.** O registro da última execução fica em `local-artifacts/jogar.log`.

Para gerar o executável de novo, com Go 1.22 ou superior:

```powershell
cd tools/jogar
$env:GOOS="windows"; $env:GOARCH="amd64"; $env:CGO_ENABLED="0"
go build -trimpath -ldflags "-s -w -H=windowsgui" -o "../../Jogar Projeto R.exe" .
```
