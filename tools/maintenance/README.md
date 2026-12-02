# Manutenção pequena

[Fluxo de publicação](../../docs/workflow/README.md) e [guia do projeto](../../docs/START_HERE.md).

git_payload.py usa apenas a biblioteca padrão do Python e os objetos exatos do Git. Da raiz:

```powershell
python tools/maintenance/git_payload.py manifest
python tools/maintenance/git_payload.py chunk SHA_DO_BLOB 0
```

O primeiro comando retorna os caminhos staged e seus SHAs. O segundo retorna base64 de um bloco de 18.000 bytes. São auxiliares para a integração GitHub; não fazem commit, push ou alterações nos arquivos.
