# Mídia do Projeto R

- actors/, portraits/ e combat/ guardam sprites, retratos e poses.
- Os cinco sprites originais da guarnição usam o prefixo rune_ em actors/. A cripta expõe o identificador de cada sprite pelo estado da expedição.
- new-world/actor/veteran.png e husk.png são recolorações de outlaw e shade feitas por `python3 art-tools/recolor-foes.py` (0.10.76): o veterano usa capuz de ferro e capa vermelho-sangue, a casca é cinza-cinzenta com olhos em brasa.
- world/ e capital/ guardam recursos de ambiente para integração. O atlas e as imagens-mestre estão em [arte de referência](../../docs/arte/README.md).
- cenario/chao/ guarda as texturas de chão do [editor de cenários](../../docs/arte/EDITOR-DE-CENARIOS.md), geradas por `npm --prefix motor run art:tiles` (art-tools/scene-tiles.mjs, determinístico). A paleta do editor usa os sprites de new-world/prop/; sarcophagus, brokenPillar, rubble, bones, candles, urn e bookPile são desenhados por `npm --prefix motor run art:props` (art-tools/scene-props.mjs).
- audio/ guarda as faixas e efeitos reaproveitáveis. vila corresponde a village.ogg, cidade a city.ogg, castelo a castle.ogg, cripta a crypt.ogg e Guardião a guardian.ogg. title.ogg é a faixa do título. As mesmas seis faixas estão no PC de Marcos em `Projeto R Musica` (MP4); não há outra música lá. Os efeitos `hit`, `hit-heavy`, `kill`, `vanish`, `dash`, `step-*`, `ui-*`, `coins`, `pickup`, `drink`, `levelup`, `quest`, `spell`, `telegraph`, `orb`, os ambientes `amb-*` e `combat-drums` são sintetizados por `npm --prefix motor run audio:prepare` (art-tools/sound-effects.mjs, determinístico). swing, arrow, guard, parry, hurt e chest vêm de antes; na 0.10.51 ganharam cerca de +15 dB (pico em −3 dB), e os arquivos anteriores estão em [docs/arte/originais/audio](../../docs/arte/originais/audio/).

Os arquivos estão disponíveis para a etapa visual e sonora. Valide escala, pivôs e recortes antes de usá-los. O teste automático roda a simulação pelo Node.
