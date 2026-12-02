# Referência HTML 0.25.9 — comparação e integração

Data: 01/12/2026. Entrega Godot: 0.3.4. Este relatório distingue observação no navegador, leitura do código e validação automatizada.

**Checkpoint anterior à nova prioridade:** esta entrega iniciou como integração aditiva. Marcos depois pediu o funcionamento do jogo HTML e esclareceu que **o mundo mantém o visual atual da Godot; somente o layout dos menus, inventário e estatísticas segue a referência visual HTML**. As adaptações abaixo registram a 0.3.4; não são o resultado final dessa transição. A fase em andamento está no [estado atual](../project-state/PROJECT_STATE.md).

## Original preservado

Arquivo confirmado pelo Explorador: `C:/Users/Marcos/Downloads/Projeto R/Projeto R GPT/projeto-r-v0.25.9-cloud-base-0.14.html` (296.365 bytes). O título da página ainda diz vertical slice 0.14, mas o arquivo contém as extensões até 0.25.9.

SHA-256 conferido antes/depois: `9D5E835145BB8F768AE407056ABD1418BE9194BC63BF78BD54DB5A6259F29B0C`.

O original foi aberto sem iniciar sua partida. O teste usou uma cópia byte a byte em `work/html-reference/index.html`, servida em localhost:8768, com armazenamento do navegador separado da origem original. Não houve importação de saves HTML nem escrita nos slots pessoais Godot. Testes Godot usam diretórios/arquivos isolados em user://. Não foi gerado executável Windows.

## O que foi jogado na referência

- Entrada em Grünwald; conversa com Konrad; aceitação de A Estrada de Grünwald. O diário passou a indicar três bandidos e dois lobos.
- Financiamento da paliçada: saldo caiu de 32 para 20 coroas e progresso foi de 0 para 12/30; ânimo passou de 66 para 67.
- Movimento pela vila, contorno de casas, travessia da ponte, aproximação de erva, ataque, esquiva e tentativa de usar tônico. Duas tentativas na estrada terminaram em resgate na vila, com perda de moedas. Não se atribuem ao jogador os seis abates exibidos depois da vigília automática.
- Inventário: espada e escudo iniciais, consumível e slots. Diário, opções, passagem do tempo, chuva e atividade noturna foram observados na página renderizada.

Não foi concluída manualmente a missão da estrada nem a dungeon HTML. A chamada de coleta foi tentada, mas a quantidade final não foi conferida; não é tratada como coleta validada. Marcos não precisou jogar nem fornecer comandos. O restante da comparação veio da leitura do código, especialmente as extensões 0.25.1–0.25.9 e o combate das ruínas; não é apresentado como playtest completo da referência.

## Comparação com o Godot

| Referência | Situação e integração |
|---|---|
| Movimento, stamina, defesa/aparo, esquiva, resgate, loot, lojas, equipamento e atributos | Sistemas Godot preservados; controles atuais não foram substituídos por RDFG/T/F1/F2 do HTML. |
| Missões, relatos, recrutamento, rotinas e vigília | Já existiam com outro mapa e papéis canônicos. Mantidos os dois capítulos, os favores e a confiança de Konrad. |
| Estado vivo: segurança, reservas, remédios, ânimo | Acrescentado estado persistente; ferimentos afetam a comunidade, amanhecer recupera condições e preços locais respondem às reservas. |
| Paliçada, posto médico e armazém | Três níveis e contribuições em ouro/material; pisos comunitários, recuperação e desconto comercial. Materiais usam os IDs Godot atuais. |
| Quadro diário e necessidades urgentes | Pedidos rotativos de ronda, peles, ervas e obras; aceitação, progresso, entrega e recompensa única por dia. Urgências dependem da condição mais baixa. |
| Laços comunitários | Confiança individual a partir de favores, memórias e cuidados. Serviços diários: ronda, tratamento, tônico, refeição e ervas; não consomem o uso quando não podem ajudar. |
| Recuperação de moradores | Severidade persistente, deslocamento mais lento, cuidados com folha/ouro e recuperação ao amanhecer. Não se apagam ferimentos simplesmente carregando a partida. |
| Crônicas e bestiário | Descobertas no mapa atual, derrotas por tipo e persistência. Conhecimento registra o que aconteceu; não revela o mapa inteiro de início. |
| Memórias, rumores e marcos | Seis relatos condicionados a feitos, compilação com Gerda, rumores da situação local e oito títulos cosméticos. Sem resolver mistérios narrativos. |
| Lobos, carcaças, cães das ruínas e sentinelas | Dois lobos no bosque, pele obtível e reposição ao amanhecer; três papéis na cripta: lento/pesado, rápido com avanço e ataque à distância telegrafado. Orbe aparável/refletido, colide com paredes e expira. Capitão e Guardião existentes preservados. |
| Destreza, inteligência, redefinição de atributos | Integradas no inventário e save; destreza reduz custos e amplia aparo; inteligência melhora tônicos. Vigor também contribui para recuperação e bloqueio. Redistribuição devolve exatamente os pontos obtidos, sem curar vida artificialmente. |
| Extras de equipamento | Bônus opcionais de bloqueio, aparo, regeneração e proteção arcana; aplicados a quatro equipamentos existentes e exibidos nos detalhes. Proteção arcana atua nos orbes, com limite. |
| Atmosfera e ferramentas | Chuva/névoa suaves, sem interiores/dungeon, desativáveis nas opções. Clima automático por dia/período; seleção manual no Laboratório. Seis músicas aprovadas preservadas. |

## Adaptações deliberadas

Os NPCs e lugares do HTML não têm exatamente a mesma função do cânone atual: a forja pertence a Henning, Eliza cuida da colheita e Brunna atua na Guilda. Os serviços foram atribuídos a esses papéis, sem renomear o elenco ou recolocar a vila antiga sobre o mapa aprovado. Pedra-Muda corresponde mecanicamente ao percurso do Marco Partido, sem afirmar identidade narrativa entre os nomes.

O Godot conserva 74 Resources, suas raridades, quatro famílias de armas e sete slots de armadura/joias. A defesa continua integrada ao personagem; não foi criado um segundo sistema de escudos nem um catálogo concorrente de IDs HTML. Os números de custos, XP e cura usam a escala Godot: marcos/descobertas não dão a sequência de XP extra do HTML, para não duplicar recompensas na campanha existente. Os títulos e registros são reconhecimento, não portas adicionais para o capítulo 2.

Obras são melhorias do serviço existente, representadas no menu; não reconstruções físicas de casas/cercas. As criaturas usam apresentação funcional simples: quadrúpedes desenhados em pixel retangular e humanoides reaproveitados com distinções de cor. Não se apresenta essa arte como novo conjunto final de sprites. O gamepad/controles móveis do HTML não foram reproduzidos nem testados; permanece o esquema de teclado/mouse solicitado por Marcos.

## Validação

- `community_regression.gd`: contribuições cobradas, evolução de obra, insuficiência de materiais/ouro, quatro tipos de pedidos, urgência, recompensas únicas, confiança, ferimentos/cuidados, memórias, save/load, reposição de lobos, três papéis de cripta e contrato de reflexão. Inclui destreza/inteligência, tônico melhorado, redistribuição e clima. Cenários preparados explicitamente pelo teste.
- `combat_smoke_test.gd`, `journey_regression.gd`, `capital_regression.gd`, `village_watch_regression.gd`, `world_polish_regression.gd`: passaram. O teste de jornada inicialmente apontou a fonte ausente da pele no catálogo; corrigida.
- O teste adicional dos bônus detectou duas propriedades posicionadas antes do script no Resource; reordenadas, os bônus passaram a carregar e a verificação passou.
- `audio_regression.gd`: passou com renderização e áudio. A primeira invocação headless era inadequada para esse teste e foi refeita corretamente; não houve correção nem remapeamento de música.
- `full_campaign_run.gd`: percurso automatizado pelos dois capítulos com comandos de movimento/combate e UI normais, aquisição/equipamento, cripta, capital, entrega e salvar/carregar no ESC; concluído também com imagem. Usa controlador de alta precisão, não jogador humano. Não injeta conclusões, vida ou loot nessa run.
- Capturas de inventário, comunidade, combate, salas e save foram renderizadas na Godot; telas de comunidade e combate foram inspecionadas. Evidências locais: `C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/outputs/Referencia-HTML/`.

As verificações automatizadas não demonstram equilíbrio final, dificuldade para iniciantes, todas as combinações de itens nem uma run humana completa da referência HTML. O Guardião ainda merece avaliação humana de dificuldade com Konrad, conforme o estado do projeto.

## Caminhos para continuar

- Comunidade e consequências: `scripts/world/village_community.gd`.
- Registros e títulos: `scripts/world/travel_chronicle.gd`.
- Acesso no diário/conversas: `scenes/ui/community_page.gd`, `pause_menu.gd`, `hud.gd`.
- Criaturas/projétil: `scenes/enemies/ruin_creature.gd`, `scripts/combat/ruin_orb.gd`.
- Atmosfera: `scripts/world/local_atmosphere.gd`.
- Teste concentrado: `scripts/tests/community_regression.gd`.

Precedente principal: o arquivo original identificado acima. Consulta externa complementar: [inventário do GDQuest Open RPG](https://github.com/gdquest-demos/godot-open-rpg/blob/main/src/common/inventory.gd), um RPG aberto Godot, consultado para comparação de organização de inventário/estado; não foi copiado um framework externo nem sua lógica de combate por turnos.
