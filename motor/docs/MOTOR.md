# Arquitetura do motor

O motor separa os serviços reutilizáveis em engine/ das regras em game/. A sessão em game/session.js conecta campanha, colisões, rotinas, combate e saves. JSON em game/data/ descreve dados do jogo. A apresentação será conectada a esse fluxo na etapa visual.

Use [o guia de trabalho](../README.md) para os comandos e limites da validação.
