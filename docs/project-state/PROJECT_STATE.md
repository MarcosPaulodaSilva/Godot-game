# Estado atual — Projeto R

**Atualizado:** 01/12/2026. **Jogo:** 0.3.3. **Engine:** Godot 4.7.2, 2D top-down, GL Compatibility.

## Conteúdo jogável

- Capítulo 1: quatro favores de vila, três relatos, confiança para recrutar Konrad, cripta e convite dos Morigan.
- Capítulo 2: capital, mercados, registro, audiência e escolha de política, arquivo real, despacho e entrega final em Grünwald.
- Combate: espada, espada grande, adagas e arco; fases, stamina, block/parry, riposte, guard break, esquiva e pulso. Recuo limitado; morte com resgate e perda de XP.
- Equipamento: 73 Resources, sete slots de armadura/joias, raridades, consumíveis, lojas e loot. O catálogo não é inteiro obtido numa campanha.
- Cripta: seed 1047 no percurso atual; oito salas, capitão, descanso, tesouro e Guardião. Portas/saída condicionadas às vitórias; recompensas persistentes e únicas.
- Mundo: vila, lago, fazenda, bosque, acampamento, ruína, capital, salão e arquivo. Casas aprovadas, portas ajustadas, vegetação e fonte novas, circulação organizada.
- Rotinas: cinco minutos de luz/dois de noite; reunião às 18h, abrigo às 20h, saída ao amanhecer. Sombras atacam a vila; Konrad ronda, acompanha ou espera.
- Interface: título e quatro jornadas; I para inventário e ESC para menus/save/load. Seis músicas, uma por região/fase prevista.

## Evidências

| Assunto | Documento |
|---|---|
| Jornada completa | [Run dos dois capítulos](../reports/2026-12-01-run-completa.md): entradas e combate normais em controlador automatizado, zero mortes |
| Cenários e desempenho | [Polimento do mundo](../reports/2026-12-01-polimento-mundo.md) |
| Progressão narrativa | [Capítulo 1](../reports/2026-12-01-capitulo-1-grunwald.md), [capítulo 2](../reports/2026-12-01-capitulo-2-vadronia.md) |
| Organização e caminhos | [Guia de navegação](../START_HERE.md), [relatórios](../reports/README.md) |

O Laboratório deste PC contém campanha concluída, nível 4 e build de teste. Saves pessoais preservados. Um clone novo do GitHub inicia suas próprias jornadas.

## Próximos ganhos e limites

1. Playtest humano de ritmo/dificuldade. O controlador automatizado reage com precisão alta e não representa um iniciante.
2. Equilibrar o Guardião com Konrad: cerca de 3,47 s na amostra gravada. Comparar estratégias antes de mudar números.
3. Variar os favores com as mecânicas existentes e melhorar fontes de equipamento, especialmente acessórios.
4. Melhorar o resumo/comparação da build no inventário.

São dois capítulos de vertical slice, não a campanha narrativa inteira. Conceitos têm mais detalhe pictórico que a arte integrada. Cutscenes continuam adiadas.

## Decisões de continuidade

- Usar autoloads existentes e suportar testes --script; inspecionar antes de introduzir globais.
- Load na cripta retorna à entrada da mesma seed, recompõe encontros e conserva recompensas já coletadas.
- A navegação prepara no máximo 512 células por quadro; a primeira solicitação bloqueada pode aguardar. Não retornar ao bake integral por chamada.
- Sem novos pilares, engine, controles ou resolução dos mistérios por iniciativa do agente. Não há arquitetura complexa nova autorizada.
- Fase futura exige nome, gatilho, descrição, precedente e dependências antes da implementação.
- [Snapshot anterior](../history/state-before-organization.md); [instruções atuais](../../AGENTS.md).
