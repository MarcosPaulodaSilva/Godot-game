# Estado atual — Projeto R

**Atualizado:** 02/12/2026. **Jogo:** 0.4.0. **Engine:** Godot 4.7.2, 2D top-down, GL Compatibility.

## Jornada principal

Jogar inicia a adaptação nativa do HTML Projeto R 0.25.9 CloudBase 0.14. **Mundo, mapa, casas, árvores, personagens e sprites permanecem os da Godot. O HTML orienta o layout dos menus e o funcionamento da campanha; não converter o mundo para isométrico.** Esta é a clarificação mais recente de Marcos.

- Cinco missões: estrada de Konrad, ervas de Elsbeth, materiais da ferreira Brunna, marco antigo de Gerda e conversas de Otto. Diálogos e definições extraídos do HTML, recompensas únicas e objetivos no diário.
- Começo com 110 PV, 100 fôlego, 32 moedas, espada, escudo e dois tônicos. Cinco atributos, equipamento comparável e estatísticas em Personagem, acessível pelo inventário.
- 17 itens nativos da referência, com IDs html_ separados do catálogo anterior; serviços, comércio, tratamento e descanso. Brunna também oferece três armas Godot compatíveis.
- Lobos, bandidos, veterano e arqueiro; criaturas da cripta, projéteis aparáveis e Guardião de 380 PV. Cripta Godot de oito salas, com recompensas protegidas contra duplicação e perdas próprias no resgate.
- Konrad recrutável após a missão da estrada, podendo acompanhar, esperar ou voltar à praça. Moradores trabalham, reúnem-se ao entardecer e se abrigam à noite; conversas coletivas da referência e sombras noturnas.
- Comunidade, obras, diárias, urgências, ferimentos, oito memórias, títulos, crônicas, bestiário e clima opcional. Fórmulas e localização são adaptações; não há equivalência integral do JavaScript.
- I: bolsa, comparação e equipamento; Personagem reúne atributos/derivados. ESC: diário, história, mapa, comunidade, catálogo, opções e salvar/carregar. Controles existentes preservados; cinco minutos de luz e dois de noite.

## Jornadas anteriores e proteção dos saves

Na seleção de jornadas, **Jornadas anteriores** abre o perfil legado com capítulo 1 de Grünwald, convite dos Morigan e capítulo 2 da capital, mercados, audiência, arquivo e retorno. As 74 definições anteriores de itens permanecem disponíveis nesse conteúdo.

A campanha nova armazena slots em user://html0259; os saves anteriores continuam em user://. Não migrar nem sobrescrever saves pessoais por inferência. A estrutura JSON existente é preservada, com estado da nova campanha em story_flags. Testes usam diretórios exclusivos.

## Evidências atuais

[Relatório do port, comandos e capturas](../reports/2026-12-02-port-html-godot.md): run automatizada normal da nova campanha concluiu as cinco missões e o Guardião, com retorno à vila e save/load, nível 5 e zero mortes. Também houve execução renderizada. A run anterior dos dois capítulos passou novamente.

Importação do editor, combate, jornada, comunidade, capital, ronda, polimento, regressão da referência e áudio passaram. Cenários preparados verificaram morte/resgate e rotinas; não são uma run humana. Inventário e estatísticas foram renderizados e revisados sem rolagem horizontal. Arte preexistente não foi alterada nesta entrega.

## Limites e próximos ganhos

1. Playtest humano de ritmo/dificuldade. O controlador automatizado reage com precisão alta e não representa um iniciante.
2. Conferir paridade de fórmulas secundárias, eventos e variações de diálogos com o HTML. A sequência principal está jogável; não declarar port 100% idêntico.
3. O HTML original tem falha de escopo na extensão v0.25.3, reproduzida em execução isolada com DOM simulado. Parte das definições posteriores foi portada pela leitura do código; a campanha HTML não foi concluída manualmente.
4. Layout Godot, controles e ciclo 5/2 foram preservados por pedido de Marcos. Dungeons usam a estrutura nativa existente, sem copiar exatamente RNG/geometria HTML.

Cutscenes continuam adiadas. Não introduzir novos pilares, classes, reinos ou arquitetura complexa por iniciativa própria.

## Continuar com pouco contexto

- [Mapa de arquivos](../START_HERE.md); referência/campanha em scripts/world/reference_campaign.gd e resources/reference/content.json.
- O checkpoint 0.3.4 está no commit 389dac5915b075b0bbf3e303bb87aa982afbe4a7; implementação reversível por perfil.
- Load na cripta recompõe a entrada da mesma seed, preservando recompensas coletadas. Autosave da jornada nova respeita seu slot isolado.
- A navegação limita preparação a 512 células/quadro; ao deixar um atalho direto, recalcula o caminho desde a posição atual para não retomar pontos antigos.
- [Regras](../../AGENTS.md), [histórico anterior](../history/state-before-organization.md), [relatórios](../reports/README.md).
