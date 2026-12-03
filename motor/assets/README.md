# Mídia do Projeto R

- actors/, portraits/ e combat/ guardam sprites, retratos e poses.
- Os cinco sprites originais da guarnição usam o prefixo rune_ em actors/. A cripta expõe o identificador de cada sprite pelo estado da expedição.
- world/ e capital/ guardam recursos de ambiente para integração. O atlas e as imagens-mestre estão em [arte de referência](../../docs/arte/README.md).
- audio/ guarda as faixas e efeitos reaproveitáveis. vila corresponde a village.ogg, cidade a city.ogg, castelo a castle.ogg, cripta a crypt.ogg e Guardião a guardian.ogg. title.ogg é a faixa do título.

Os arquivos estão disponíveis para a etapa visual e sonora. Valide escala, pivôs e recortes antes de usá-los. O teste automático roda a simulação pelo Node.
