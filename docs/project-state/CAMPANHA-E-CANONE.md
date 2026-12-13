# Campanha e cânone

A campanha segue o mundo e os personagens do Super Master Prompt. Os capítulos em JavaScript desenvolvem a história dentro desse cânone. A travessia aproxima o protagonista e Nicasia pelo trabalho e pela confiança. A decisão de casamento fica para depois do arco da sucessão. [Super Master Prompt](../world/SUPER-MASTER-PROMPT.txt) · [Bíblia narrativa](../world/biblia-historia-mundo-lore-projeto-r.txt).

| Tema | O que acontece hoje |
|---|---|
| Grünwald | A história começa pelos cinco pedidos da vila, pela estrada e pela fama. O convite dos Morigan exige a estrada segura e a primeira vitória sobre o Guardião. |
| Família Morigan | Beatrice ouve os relatos das caravanas. Kian ajuda com as plantas da travessia. No Capítulo 4, Henry prepara o tratado e Julian conduz a escolta. Beatrice ouve as Casas e deixa a escolha do herdeiro para o Capítulo 5. |
| Nicasia | Ela organiza os relatos, vai a campo e decide com o protagonista como proteger as testemunhas. Depois da prestação de contas, o vínculo pode crescer por escuta, amizade e escolhas de ritmo em Outros assuntos. Essas conversas são opcionais. |
| Legitimidade e política | O reconhecimento de Grünwald e a audiência com Beatrice já fazem parte da jornada. Falkenberg, Eichenwald e Silberhain apresentam compromissos concretos após a vistoria da travessia. Beatrice registra o primeiro termo e o serviço à vila. No Capítulo 4, o Conselho das Casas ouve o protagonista e cada Casa declara se apoia Henry, apoia Julian ou pede mais tempo. Beatrice não escolhe o herdeiro, que fica para o Capítulo 5. |
| Ruínas | A civilização antiga permanece sem nome conhecido e suas inscrições seguem indecifráveis. O Guardião Sem Nome, o fragmento único, as duas fases e os selos que forçam reposicionamento estão implementados. No Capítulo 4, o Fragmento acende entalhes atrás do relicário que repetem um desenho do diário de Heinrich. Nada se abre e nada é traduzido. |
| Expedição | A versão atual permite recuar pela entrada e retomar a mesma incursão. É uma regra da continuação local. O prompt original descreve vitória ou derrota como saídas normais. |
| Mistérios e outros reinos | A aflição de Heinrich, a origem das ruínas e a ameaça noturna continuam sem solução. O diário de Heinrich traz um desenho parecido com o sinal do Fragmento, sem ligação confirmada com a doença. Leif Haldren, de Migriard, e Elara Nachtwald, de Vitehria, visitam Vadronia no Capítulo 4. Os reinos ainda não têm mapa próprio. |

## Espera e rotina na 0.10.124

Quem chega após o recolhimento pode esperar até as 7h nos bancos da estalagem, da feira, do salão e do Arquivo. Em Grünwald também é possível aguardar a reunião das 18h. A missão acompanhada pode oferecer a ronda das 20h ou a próxima manhã quando faltam plantas ou encontros na estrada. A espera é gratuita, não cura e mantém os prazos. Otto informa o horário de despertar antes de cobrar oito coroas por sete horas de descanso completo.

A travessia indica o estado da obra. As entregas identificam quem separou o material e a quem levá-lo. Henning deixa as tenazes junto à bigorna. A cripta identifica o guardião de cada passagem e informa o efeito do altar antes de gastar seu único uso na expedição. Os capítulos e as condições de conclusão permanecem iguais.

## Orientação das missões na 0.10.123

Se o contato único de uma missão em Grünwald estiver em recuperação, o guia indica Elsbeth quando disponível. À noite, aponta para a espera até as 7h. Se a curandeira estiver ferida, consulte Vida da vila.

Ao entrar na cripta com uma missão externa marcada, a orientação temporária mostra o caminho da Sentinela, do Colosso e do Guardião até liberar a saída. A missão escolhida continua registrada e volta ao guia quando a passagem está livre. A ordem das grades e o avanço das missões permanecem os mesmos.

## Orientação das missões na 0.10.122

- A autorização de Rikard permite registrar a remessa com Brunna no mesmo dia. Os documentos continuam incluídos.
- Depois da escolta, o mapa indica onde esperar até as 7h enquanto Elara está recolhida. De dia, a inscrição e o diário distinguem a chegada dela do momento de conversar junto à pedra. Examinar a inscrição não conclui o encontro.
- A prova de Julian indica o horário da ronda (20h) e marca apenas sombras presentes, vivas e em combate. Depois das duas derrotas, o objetivo volta a Beatrice. A prova de Henry mantém a entrega a Otto.

## Recompensas dos capítulos

As cinco missões da vila dão 165 XP, e entregá-las juntas leva do nível 2 ao 4. Cada missão dos capítulos 2 e 3 paga XP, e as que envolvem a feira, a remessa, a obra e a conferência pagam também coroas. O capítulo 2 soma 130 XP e 120 coroas, e o capítulo 3 soma 185 XP e 95 coroas. A recompensa sai uma vez, ao concluir a missão. Na partida simulada da 0.10.42, o jogador sai da cripta no nível 7 e termina no 11. Até a 0.10.41, a vila dava 245 XP numa só conversa, e os capítulos 2 e 3 não pagavam nada. [Valores](../../motor/game/campaign.js) · [Testes](../../motor/tests/rewards.mjs).

As coroas guardadas têm onde ser gastas. Depois da audiência com Beatrice, a feira de Mathilde passa a vender a Adaga Sombria, o Elmo da Sentinela e as Manoplas das Runas. Depois da primeira remessa, acrescenta o casaco, as perneiras, as botas, o escudo e o arco épicos da cripta. As peças lendárias continuam só nos baús. Uma peça épica custa de 78 a 168 coroas antes do desconto da fama, e a partida simulada chega ao capítulo 3 com 140 a 200 coroas. A ficha de cada item diz quando ela entra na feira. [Estoque](../../motor/game/equipment.js).

Na estrada, os lobos caçam em dupla: o que avista o jogador chama o outro num raio de 110 unidades. Eles preparam o bote em 0,29 s e mordem 11, antes 0,34 s e 9. O veterano bate 23, antes 18, prepara o golpe em 0,56 s e se move mais rápido. Na partida simulada, os lobos passaram a tirar 4 PV em média e o veterano 3, contra 2 e 0 antes, e o perfil iniciante chega ao fim da estrada com cerca de 85 PV, antes 116. [Inimigos](../../motor/game/combat.js).

## Revisão das falas (0.10.44)

A revisão percorreu as falas dos moradores, as missões, as cartas, o Diário e o Capítulo 4 com a [bíblia](../world/biblia-historia-mundo-lore-projeto-r.txt) e o [Super Master Prompt](../world/SUPER-MASTER-PROMPT.txt) ao lado. Nenhum fato do cânone mudou.

| Onde | O que mudou | Por quê |
|---|---|---|
| Crônicas e títulos do Diário | "Pedra-Muda" virou Arco e Cripta do Marco Partido, e o título do Guardião passou a Vencedor do Guardião. A Lâmina de Pedra-Muda virou Lâmina Rúnica. | O nome vinha do protótipo HTML e não existe na campanha. Os saves guardam só os identificadores, então nada se perde. |
| Inscrições da cripta | Os sinais continuam ilegíveis. As dicas de combate viraram avisos riscados a carvão por quem voltou de lá. | A civilização antiga não tem tradução. Antes, a pedra parecia ensinar a luta. |
| Nicasia | O pedido, o sim, a amizade e o reencontro no Arquivo têm falas próprias entre aspas angulares. | O pedido estava sem marcação de fala, e o final de amizade dizia que a vila celebrava enquanto os dois estavam no Arquivo. |
| Conselho das Casas | Maren e Adela citam o plano real da escolta e a promessa real do tratado. | Adela elogiava Julian por ouvir a delegação mesmo quando ele tinha ido à frente. |
| Brunna, Gerda, Rikard | Brunna pede as insígnias sem dizer que a estrada já foi limpa. Gerda fala no passado da cheia. Rikard diz o que é a remessa. | A ordem das missões é livre, e havia tempo verbal e pronome soltos. |
| Elara, Signe, Otto, Henry, Julian | Falas reescritas para ficarem claras e no tom de cada um. Signe chama Beatrice de rainha. | Algumas falas se contradiziam, como a de Elara sobre as ervas de sombra. |
| Sombras na praça | O Diário e Konrad dizem quantas sombras chegaram e quantas o jogador derrubou sem frases como "houve sombra". | Português mais natural. |

## O tratado do rei (Capítulo 4)

O Capítulo 4 começa depois de fechar com Nicasia o registro da travessia no Arquivo. Migriard e Vitehria mandam delegações para renovar o acordo de passagem que Heinrich assinou, e Beatrice convoca as Grandes Casas. A proposta completa e as decisões de história estão no [documento de planejamento](https://claude.ai/artifact/7QQDLdgek7Cmt2YWfwTgT7). Marcos decidiu que o herdeiro só é escolhido no Capítulo 5.

| Missão | Quem | O que acontece |
|---|---|---|
| A convocação | Beatrice, no salão | Carta e conversa sobre as delegações. Henry fica com o tratado, Julian com a escolta. |
| Hóspedes do norte | Leif, na Guilda | Leif Haldren pergunta onde Vadronia deixa uma porta aberta no inverno. Reage à obra da travessia. |
| Hóspedes sob os pinheiros | Elara, na feira | Elara Nachtwald fala do debate entre abrir e fechar Vitehria. |
| Os livros do rei | Nicasia, no Arquivo | O diário do último ano de Heinrich tem três traços que lembram o Fragmento. Nicasia não escreve mais do que isso. |
| As contas do tratado | Henry, Rikard e Otto | Henry pede os números das carroças e das camas. O jogador escolhe a promessa: abrigos, escolta ou só o comprovado. |
| A escolta de Julian | Julian | O jogador escolhe o plano: Julian à frente ou proteger a delegação. Três atacantes esperam na entrada oeste de Grünwald. |
| Pedras que não se explicam | Elara, na Pedra Marcada | Elara conta o costume vitehriano de não construir sobre pedras assim e discute com Julian. |
| O fragmento responde | Cripta | Depois de vencer o Guardião de novo, o Fragmento acende entalhes atrás do relicário. O baú continua disponível. |
| Hipóteses | Nicasia e Adela | O jogador decide como guardar o achado: com a família, com Silberhain ou no Arquivo como hipótese aberta. |
| O irmão que observa | Kian | Cena curta de família antes do Conselho. |
| O Conselho das Casas | Beatrice | O relato do jogador sobre Henry, Julian ou os dois. Cada Casa declara posição, e o nome do protagonista entra no livro da Coroa como Amigo da Coroa. |
| Depois do Conselho | Nicasia | Fechamento que reage à escolha sobre o diário de Heinrich e à aproximação, quando combinada. Jornadas casadas nas versões anteriores conservam a fala correspondente. |

Cada Casa parte da afinidade da bíblia: Falkenberg perto de Julian (+1), Eichenwald perto de Henry (−1) e Silberhain neutra (0). A promessa do tratado puxa para Henry a Casa que ela agrada: o abrigo puxa Eichenwald, a escolta puxa Falkenberg em dois pontos e o comprovado puxa Silberhain. Na escolta, avançar puxa Falkenberg para Julian, e proteger a delegação puxa Eichenwald e Silberhain. O relato sobre um dos irmãos inclina as Casas que estavam em zero e a Casa do termo do Capítulo 3. Saldo positivo apoia Julian, negativo apoia Henry e zero pede mais tempo. O Diário mostra o resultado no histórico do capítulo. [Regras](../../motor/game/houses.js) · [Falas](../../motor/game/data/treaty.js) · [Testes](../../motor/tests/treaty.mjs).

O capítulo soma 265 XP e 155 coroas. Leif e Elara usam figuras do elenco recoloridas por [recolor-guests.py](../../motor/art-tools/recolor-guests.py): Leif usa a armadura da guarda com tabardo cinza, e Elara usa as roupas de viagem nas cores da casa Nachtwald. Desde a 0.10.46, o mesmo script dá figura própria aos enviados das Casas: Maren (Falkenberg) em carmesim, Tobias (Eichenwald) em verde de carvalho e Adela (Silberhain) em prata. Nebelheim e uma segunda ruína ficam para quando houver pintura e colisão próprias. A escolta e a pedra usam a entrada oeste e a margem de Grünwald, e a ruína do capítulo é a própria cripta do Marco Partido. Hóspedes que aparecem e somem conforme o estado da história seguem as condições de presença de NPC do Flare. [Eventos do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files).

Desde a 0.10.54, os atacantes da emboscada crescem 8% por nível do herói, até +80%, e a expedição em que o Fragmento ainda não chegou ao relicário desperta a cripta inteira (+48%), para o Guardião ser o clímax do capítulo. [Medição](../reports/equilibrio-capitulo-4/RELATORIO.md#ajuste-da-01054).

Ao fechar o Capítulo 4, Nicasia aponta para a carta de Beatrice e para as pessoas da estrada que a rainha ainda quer ouvir. O HUD e o Diário mostram o cartão de descanso "O reino segue" após o Capítulo 5, com o quadro de Otto, as obras de Grünwald e novas expedições à cripta como atividades disponíveis. [Regra](../../motor/game/objectives.js) · [Teste](../../motor/tests/treaty.mjs).

Quem visita o relicário antes de ler o diário de Heinrich encontra os três sulcos e compara a forma com o Fragmento. Nicasia comenta a cópia dos traços quando o jogador chega ao Arquivo. Quem lê o diário primeiro reconhece a referência ao examinar a parede. As duas ordens convergem na missão Hipóteses, que mantém a relação entre os sinais em aberto. [Teste das duas ordens](../../motor/tests/treaty.mjs).

## O herdeiro de Vadronia (Capítulo 5)

O Capítulo 5 começa quando a conversa com Nicasia fecha o Capítulo 4. As decisões de história e as fontes na bíblia estão na [proposta](CAPITULO-5-PROPOSTA.md); a implementação seguiu o plano recomendado.

Na primeira audiência, Beatrice oferece a escolha de acompanhar Henry ou Julian. O jogador pode cumprir a prova na mesma ida em que ouve Grünwald. Quando Otto faz parte dos dois objetivos, ele dá seu depoimento primeiro e recebe as peles na conversa seguinte. O Conselho exige os dois registros.

| Missão | Quem | O que acontece |
|---|---|---|
| O reino inteiro | Beatrice | Carta e conversa: antes do nome, ela quer ouvir quem carrega a estrada. |
| Vozes do reino | Konrad, Otto, Elsbeth, Signe e Rikard | Cada um conta o que viu de Henry e Julian. Konrad e Elsbeth reagem ao plano da escolta; Otto, Signe e Rikard à promessa do tratado. Cada voz se inclina a um irmão ou aos dois (`flags.realmVoices`). |
| A estrada de Nebelheim | Kian | A planta de Nebelheim vira trabalho do novo reinado. Nebelheim continua sem mapa. |
| O livro em branco | Nicasia | Ela não vota, para guardar a história sem tomar partido. |
| A prova dos irmãos | Beatrice, Henry ou Julian | O jogador acompanha um irmão: Henry precisa de duas peles de lobo para Otto forrar o Armazém; Julian precisa de duas sombras derrotadas na ronda noturna. O outro irmão cumpre a sua sozinho, com resultado modesto. |
| O nome no livro | Beatrice | Relato final (Henry, Julian ou os dois) e o anúncio. O protagonista vira Guardião da Estrada Real. |
| Os dois, então | Henry e Julian | Os irmãos assinam juntos o pacto da sucessão. |

O herdeiro sai de um saldo (`decideHeir` em campaign.js): cada Casa do Capítulo 4 vale +1 se apoiou Julian e −1 se apoiou Henry; as cinco vozes somadas contam como uma só (+1, −1 ou 0); o irmão acompanhado vale ±1, e o relato final também. Saldo positivo faz Julian herdeiro, com Henry como Chanceler do Tesouro; negativo ou zero faz Henry herdeiro, com Julian como Marechal da Estrada Real. O empate fica com o primogênito, pela continuidade. O capítulo soma 170 XP e 80 coroas. O Diário mostra o herdeiro e o título, e o cartão do fim da campanha passa a "O reino segue". [Falas](../../motor/game/data/succession.js) · [Testes](../../motor/tests/succession.mjs).

Depois do anúncio, Kian fala da planta de Nebelheim como trabalho para o reinado escolhido. Nicasia mostra como registrou a decisão junto das falas das Casas e dos relatos trazidos pelo protagonista. [Teste da conversa antes e depois do anúncio](../../motor/tests/succession.mjs).

## A conferência do Capítulo 3

Nicasia envia o relato da cheia e a planta de Kian com a primeira remessa. A liberação com Rikard registra os documentos e dá início à ida de Nicasia ao ancoradouro. Depois de registrar a entrega com Brunna, o Diário encaminha o jogador a Gerda e Elsbeth na vila. O jogador só volta à capital depois da vistoria, da escolha da obra e da inspeção, para decidir como registrar os testemunhos e levar os termos das Casas a Beatrice. Jornadas que já liberaram a remessa conservam o andamento dos objetivos antigos.

Depois de decidir com Nicasia como proteger os depoimentos, registre as três propostas no salão. O diário indica quem falta ouvir. Beatrice permite assinar um termo. Cada Casa acrescenta 10 ou 16 pontos à medida correspondente em Grünwald, até o limite de 100.

| Casa e enviado | Apoio | O que permite a contribuição maior | Retorno na vila |
|---|---|---|---|
| Falkenberg, Maren | Segurança na estrada | A escolta foi escolhida na audiência ou a obra foi uma lanterna | Konrad |
| Eichenwald, Tobias | Reservas para a estalagem | O registro das cargas foi escolhido na audiência ou a obra foi um abrigo | Otto |
| Silberhain, Adela | Ânimo com uma leitura pública do relatório | Os depoimentos estão protegidos e o jogador concluiu Vozes da vila ou Pedra que não tem nome | Gerda |

O termo fica registrado na campanha e no Diário. Depois da conferência, **A travessia no papel** pede que o jogador volte ao Arquivo para fechar o registro com Nicasia. A missão conserva o identificador `ending`. Propostas pendentes e pedidos de tempo de saves antigos seguem pelo mesmo registro no Arquivo. Casamentos já registrados continuam guardados junto das falas correspondentes. [Testes de progressão e compatibilidade](../../motor/tests/treaty.mjs).

As condições de acesso e conclusão seguem o uso de estados prévios para liberar eventos no Flare. [Eventos do Flare](https://github.com/flareteam/flare-engine/wiki/Map-Files). Os testes cobrem a audiência a pé na campanha completa, três escolhas em cenários preparados, persistência, diálogos de retorno e um save real da 0.7.3 com posição, coroas e noivado preservados. [Regras das Casas](../../motor/game/houses.js) · [Testes](../../motor/tests/houses.mjs).

O arquivo preservado veio da pasta local Projeto R Prompt. O SHA-256 corresponde ao original da pasta de Downloads e identifica a revisão conferida neste trabalho. Use a [campanha implementada](../../motor/game/campaign.js) para verificar a ordem das missões e o texto das escolhas. A [revisão da cripta](CRIPTA.md) registra os testes, os encontros e os limites da integração visual.
