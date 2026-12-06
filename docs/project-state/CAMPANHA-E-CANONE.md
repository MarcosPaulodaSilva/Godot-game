# Campanha e cânone

A campanha atual segue o mundo e os personagens do Super Master Prompt. Os capítulos em JavaScript desenvolvem a história dentro desse cânone. A progressão da travessia e o ponto em que a decisão sobre o casamento acontece foram definidos durante a continuação do projeto. [Super Master Prompt](../world/SUPER-MASTER-PROMPT.txt) · [Bíblia narrativa](../world/biblia-historia-mundo-lore-projeto-r.txt).

| Tema | O que acontece hoje |
|---|---|
| Grünwald | A história começa pelos cinco pedidos da vila, pela estrada e pela fama. O convite dos Morigan exige a estrada segura e a primeira vitória sobre o Guardião. |
| Família Morigan | Beatrice ouve os relatos das caravanas. Kian ajuda com as plantas da travessia. Henry e Julian continuam parte da família, e a disputa de sucessão segue em aberto. |
| Nicasia | Ela organiza os relatos, vai a campo e decide com o protagonista como proteger as testemunhas. Casamento ou amizade vêm depois da prestação de contas. O casamento pode ser adiado e só se conclui com os votos na praça. |
| Legitimidade e política | O reconhecimento de Grünwald e a audiência com Beatrice já fazem parte da jornada. Falkenberg, Eichenwald e Silberhain apresentam compromissos concretos após a vistoria da travessia. Beatrice registra o primeiro termo e o serviço à vila. As Grandes Casas ainda não deliberam sobre a sucessão. |
| Ruínas | A civilização antiga permanece sem nome conhecido e suas inscrições seguem indecifráveis. O Guardião Sem Nome, o fragmento único, as duas fases e os selos que forçam reposicionamento estão implementados. |
| Expedição | A versão atual permite recuar pela entrada e retomar a mesma incursão. É uma regra da continuação local. O prompt original descreve vitória ou derrota como saídas normais. |
| Mistérios e outros reinos | A aflição de Heinrich, a origem das ruínas e a ameaça noturna continuam sem solução. Migriard e Vitehria permanecem no cânone para fases posteriores. |

## Recompensas dos capítulos

As cinco missões da vila dão 165 XP, e entregá-las juntas leva do nível 2 ao 4. Cada missão dos capítulos 2 e 3 paga XP, e as que envolvem a feira, a remessa, a obra e a conferência pagam também coroas. O capítulo 2 soma 130 XP e 120 coroas, e o capítulo 3 soma 185 XP e 95 coroas. A recompensa sai uma vez, ao concluir a missão. Na partida simulada da 0.10.42, o jogador sai da cripta no nível 7 e termina no 11. Até a 0.10.41, a vila dava 245 XP numa só conversa, e os capítulos 2 e 3 não pagavam nada. [Valores](../../motor/game/campaign.js) · [Testes](../../motor/tests/rewards.mjs).

As coroas guardadas têm onde ser gastas. Depois da audiência com Beatrice, a feira de Mathilde passa a vender a Adaga Sombria, o Elmo da Sentinela e as Manoplas das Runas. Depois da primeira remessa, acrescenta o casaco, as perneiras, as botas, o escudo e o arco épicos da cripta. As peças lendárias continuam só nos baús. Uma peça épica custa de 78 a 168 coroas antes do desconto da fama, e a partida simulada chega ao capítulo 3 com 140 a 200 coroas. A ficha de cada item diz quando ela entra na feira. [Estoque](../../motor/game/equipment.js).

Na estrada, os lobos caçam em dupla: o que avista o jogador chama o outro num raio de 110 unidades. Eles preparam o bote em 0,29 s e mordem 11, antes 0,34 s e 9. O veterano bate 23, antes 18, prepara o golpe em 0,56 s e se move mais rápido. Na partida simulada, os lobos passaram a tirar 4 PV em média e o veterano 3, contra 2 e 0 antes, e o perfil iniciante chega ao fim da estrada com cerca de 85 PV, antes 116. [Inimigos](../../motor/game/combat.js).

## A conferência do Capítulo 3

Depois de decidir com Nicasia como proteger os depoimentos, registre as três propostas no salão. O diário indica quem falta ouvir. Beatrice permite assinar um termo. Cada Casa acrescenta 10 ou 16 pontos à medida correspondente em Grünwald, até o limite de 100.

| Casa e enviado | Apoio | O que permite a contribuição maior | Retorno na vila |
|---|---|---|---|
| Falkenberg, Maren | Segurança na estrada | A escolta foi escolhida na audiência ou a obra foi uma lanterna | Konrad |
| Eichenwald, Tobias | Reservas para a estalagem | O registro das cargas foi escolhido na audiência ou a obra foi um abrigo | Otto |
| Silberhain, Adela | Ânimo com uma leitura pública do relatório | Os depoimentos estão protegidos e o jogador concluiu Vozes da vila ou Pedra que não tem nome | Gerda |

O termo fica registrado na campanha e no diário. O encontro particular com Nicasia vem depois da conferência e permite casamento, amizade ou adiar a resposta com qualquer um dos termos. Jornadas que já passaram pela conferência podem seguir do mesmo ponto. O diário preserva essa conclusão.

As condições de acesso e conclusão seguem o uso de estados prévios para liberar eventos no Flare. [Eventos do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files). Os testes cobrem a audiência a pé na campanha completa, três escolhas em cenários preparados, persistência, diálogos de retorno e um save real da 0.7.3 com posição, coroas e noivado preservados. [Regras das Casas](../../motor/game/houses.js) · [Testes](../../motor/tests/houses.mjs).

O arquivo preservado veio da pasta local Projeto R Prompt. O SHA-256 corresponde ao original da pasta de Downloads e identifica a revisão conferida neste trabalho. Use a [campanha implementada](../../motor/game/campaign.js) para verificar a ordem das missões e o texto das escolhas. A [revisão da cripta](CRIPTA.md) registra os testes, os encontros e os limites da integração visual.
