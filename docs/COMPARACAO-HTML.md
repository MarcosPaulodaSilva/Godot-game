# Comparação com Projeto R HTML 0.25.9 Cloud Base 0.14

Cloud Base é o nome da versão histórica do protótipo em HTML usada como referência. A comparação com a 0.25.9 abaixo registra a revisão do motor 0.8.0. O [estado atual](project-state/PROJECT_STATE.md) reúne as revisões posteriores.

## Interface da 0.16.1

A fonte é `projeto-r-v0_16_1-vadronia.html`, em `Downloads/Projeto R/Projeto R Claude`. O arquivo foi consultado como referência para a missão visível no HUD, a conversa no rodapé e o aviso de carta não lida. SHA-256 `9F00B9F0CBDDDE37C6114D38CE845D1A7BC1C2DC8D853EF6836D1C4A3161FF8E`.

O motor 0.10.18 mostra uma única missão rastreada e marca seu destino no mapa. A conversa usa E para aceitar, entregar ou fechar. O Diário concentra missões, cartas, outros capítulos e Vida da vila. As cartas acompanham os marcos da campanha atual, como o convite que Brunna entrega e o despacho que Nicasia prepara depois da audiência. O registro de leitura pertence ao slot da jornada. O RPG de ação aberto Flare também reúne lembretes das tarefas ativas no diário. [Relato do desenvolvimento do Quest Log no Flare](https://flarerpg.org/2011/04/).

Os testes automatizados conferiram o fluxo de aceitar e entregar uma missão, a leitura das cartas por clique e pelo Diário e o estado após salvar e carregar. O Canvas do jogo foi exercitado com armazenamento temporário em 960 × 540 e 640 × 360.

## O que foi comparado na versão 0.25.9

A fonte é `projeto-r-v0.25.9-cloud-base-0.14.html`, em Downloads/Projeto R/Projeto R GPT. SHA-256 `9D5E835145BB8F768AE407056ABD1418BE9194BC63BF78BD54DB5A6259F29B0C`. O original foi lido e o hash permaneceu igual.

A inspeção separou as mecânicas de base das extensões declaradas na fonte. Em execução isolada com DOM simulado, a extensão 0.25.3 tenta acessar `showDialogue` fora do escopo privado e interrompe as extensões seguintes. Os dados dessas extensões foram lidos no arquivo e implementados no motor atual. Esse teste foi de código, sem uma nova campanha no navegador.

| Área | Referência HTML | Motor atual depois da revisão |
|---|---|---|
| Campanha | Cinco missões em Grünwald e Guardião | Cinco missões originais, fama por região, viagem a Vadronia, audiência, travessia e dois finais com Nicasia |
| Falas | Aberturas, falas de entrega, três conversas por morador, memórias e conversas coletivas | Falas extraídas para reference.json, conversas em rotação, textos de memória e três cenas de conversa ao entardecer; falas dos capítulos seguintes preservadas |
| Inventário e estatísticas | Bolsa, seleção, comparação, equipamento, tônicos, atributos e redistribuição | Painéis Canvas com esses fluxos e dados testados; mochila e equipamento lado a lado, personagem, lojas e economia com descontos. O motor atual também tem peso, baús, quatro estilos de arma e uma habilidade configurável no R. Veja [progressão e inventário](project-state/PERSONAGEM.md) |
| Diário | Objetivos, progresso e rastreio | Objetivos contáveis, fama e estados dos quatro capítulos. O rastreio marca alvos, destinos e próximas passagens no mapa. |
| Serviços | Pousada, cuidados de Elsbeth, comércio e peles | Ações de pousada, tratamento, compra, venda e reposição do fôlego em áreas definidas |
| Comunidade 0.25.x | Segurança, reservas, medicina, ânimo, obras, pedidos, urgências, favores, crônica, memórias, títulos e ferimentos | Sistemas integrados à progressão, com contribuições, condições, recompensas únicas, cuidados pela curandeira e persistência |
| Combate e noite | Desvio, defesa, aparo, arqueiro, veterano, sentinela, orbes, sombras e Guardião | Comandos de ação, cinco atributos, defesa, reflexo de projéteis, patrulha, vulnerabilidade de moradores durante a retirada e dois encontros da cripta antes do Guardião |
| Ruínas | Módulos e ramos gerados, baús, altar, prêmios e resgate | Três plantas com posições diferentes nos portões, desvio opcional, baús, altar, repetição com recompensa única preservada e perdas de suprimentos novos. Veja [rotas e encontros](project-state/CRIPTA.md). |
| Saves e ferramentas | Um save local, opções e painel de testes | Três jornadas, Laboratório, marco de repetição, persistência independente de preferências, diagnóstico e testes de percurso |
| Apresentação | Mundo já renderizado, iluminação, animações, sons, clima visual e feedback | Painéis Canvas, entrada de teclado, mouse, controle e camada de áudio implementados. Clima disponível como estado e mídia preservada. Integração visual integral, efeitos e leitura em jogo ainda sem validação. |

Na 0.10.53, a 0.25.9 foi relida para o mundo vivo. Os rumores por necessidade da vila (`villageLoreRumor`), a visita matinal da curandeira aos feridos (`mergeCareTarget`), o aviso de mudança do tempo (`mergeWeatherFeedback`) e os nomes de reputação (`reputationTier`) foram adaptados ao motor. Veja [o mundo sem o jogador](project-state/VIDA-SOCIAL.md#o-mundo-sem-o-jogador).

A organização da interface também foi comparada com as opções de inventário, diário e save do RPG de ação aberto [Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference).

## O que passou no Node

- Jornada completa a pé com combate, baús, altar, retorno à vila e os dois finais a partir do mesmo save. A versão 0.8.0 concluiu o percurso no terceiro dia com 86/152 PV, 228 coroas e zero resgates.
- Inventário por I, pausa por ESC, ações de compra e venda, atributos, rastreio, save e preferências. Interações Canvas exercitadas por geometria de clique e comandos com contexto simulado.
- Contribuições, pedido diário, necessidade urgente, memória, favor, ferimento, título, persistência e projétil refletido.
- Repetição de expedição, variação por semente e proteção de prêmio único.
- Controle e áudio exercitados com dispositivos simulados.

Os testes comprovam comportamento e persistência. As animações, o áudio em hardware e o conforto visual dos menus ainda exigem uma partida com a apresentação conectada.
