# Saves de versões antigas

Cada arquivo é o conteúdo exato de um slot gravado por uma versão publicada do motor. O teste [save-compat](../../save-compat.mjs) abre todos com a versão atual, joga três segundos, grava e reabre. Assim a compatibilidade de saves fica garantida por arquivos reais, não por estados escritos à mão.

| Versão | Commit | O que muda no formato |
|---|---|---|
| 0.7.3 | c8c842c | Primeiro save do motor JS |
| 0.8.0 | bdda428 | Sem `mapEdition`; mapas antigos de vila e Vadronia |
| 0.10.0 | 2aeb944 | Igual em formato à 0.9.0 |
| 0.10.19 | cb8634c | `mapEdition` 3 (vila retraçada) |
| 0.10.22 | f7895fc | `mapEdition` 4 (Vadronia redesenhada) |
| 0.10.40 | 9d2503c | Igual em formato à 0.10.32 |
| 0.10.47 | 5436134 | Cinto, itens no chão, autosave |

Cenas: `inicio` (vila, depois de andar e com moedas e itens a mais), `vadronia` (cidade de dia) e `cripta` (expedição aberta, inimigos acordados).

## Quando acrescentar um arquivo

Ao mudar o formato do save (campo novo obrigatório, migração em `restore`, `mapEdition` nova), capture a versão publicada imediatamente anterior antes de integrar a mudança:

```sh
git worktree add --detach ../antigo <commit da versão>
npm --prefix ../antigo/motor ci   # só se a versão usar dependências no jogo
node tests/fixtures/saves/capture.mjs ../antigo/motor <versão>
git worktree remove ../antigo
```

Nunca edite um arquivo daqui à mão nem regenere um arquivo antigo com o motor atual: ele deixaria de representar o save que o jogador tem no disco.
