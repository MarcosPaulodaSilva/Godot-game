# Jogar Projeto R

`Jogar Projeto R.exe` abre o jogo numa janela própria do Edge (ou do Chrome), servindo `motor/` direto desta pasta. Ele não é versionado. Fica na raiz de `Projeto R Motor`, ao lado de `motor/`.

- **Arquivos locais.** O jogo lê os arquivos do disco a cada abertura. Quando algo em `motor/` muda com a janela aberta, aparece um aviso para salvar e recarregar (F5).
- **GitHub.** Ao abrir, e depois a cada três minutos, o executável busca `origin/main` e avança a pasta com `git pull --ff-only`. Se houver edições locais, ele só avança quando elas já estão no GitHub. Nesse caso, guarda a cópia idêntica, avança e descarta a cópia guardada. Trabalho local ainda não publicado nunca é tocado. A atualização espera, e o jogo usa os arquivos da pasta.
- **Saves.** Ficam em `%APPDATA%\Projeto R\saves`, um arquivo por slot, fora do repositório.
- **Encerramento.** O servidor local (`127.0.0.1:47615`) encerra cerca de 45 s depois que a última janela fecha. Abrir o executável de novo com o jogo aberto só abre outra janela.
- **Registro.** O registro da última execução fica em `%LOCALAPPDATA%\Projeto R\janela\jogar.log`.

Para gerar o executável de novo, com Go 1.22 ou superior:

```powershell
cd tools/jogar
$env:GOOS="windows"; $env:GOARCH="amd64"; $env:CGO_ENABLED="0"
go build -trimpath -ldflags "-s -w -H=windowsgui" -o "../../Jogar Projeto R.exe" .
```
