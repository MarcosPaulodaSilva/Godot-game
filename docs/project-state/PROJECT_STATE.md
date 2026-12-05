# Estado atual — Projeto R

Atualizado em 04/12/2026. Consulte a [versão do motor JavaScript](../../motor/package.json) no manifesto. Na pasta local, `Jogar Projeto R.exe` abre uma cópia da `main` do GitHub. [Como a versão jogável é sincronizada](../../tools/jogar/README.md).

A interface segue o fluxo da versão Cloud 0.16.1. Na tela de jogo aparece uma missão por vez, com o próximo passo e o progresso. Ao aceitar uma tarefa, o mapa passa a guiar até o alvo. Perto de um morador, E abre a conversa no rodapé e pode aceitar ou entregar a missão. O ESC mostra Continuar, Diário, Mapa, Salvar e carregar e Opções. O I continua abrindo o inventário, com acesso ao personagem e às habilidades. [Referência e validação da interface](../COMPARACAO-HTML.md#interface-da-0161).

O Diário reúne o capítulo atual, as cartas, a fama, o histórico dos capítulos e a Vida da vila. O aviso de carta nova pode ser clicado na tela de jogo. As cartas de Beatrice e Nicasia continuam disponíveis no Diário depois da leitura. A interface foi conferida com o renderizador do jogo em 960 × 540 e 640 × 360.
Na 0.10.22, Vadronia virou um desenho novo e compacto, com cerca de 14 construções na escala dos personagens. Uma casa tem cerca de três vezes a altura do herói. A cidade é uma pintura única de 1920 × 1080, com a colisão traçada por cima. O portão sul leva à avenida, à praça da fonte e à escadaria do castelo. A rua transversal passa pela Guilda, pelo mercado, pela padaria, pela oficina e pelo armazém. Signe fica no terraço da Guilda, Mathilde entre a padaria e a avenida, e Rikard na frente do armazém. Saves feitos na cidade antiga voltam ao portão, e os moradores e as pilhas de itens da cidade são recolocados no chão livre. [Cidade nova no jogo](../arte/novos-mapas/vadronia-compacta-no-jogo.jpg) · [Malha de colisão](../arte/novos-mapas/colisao/city-malha.jpg).

Na 0.10.19, a câmera ficou mais perto e a imagem passou a ser desenhada na resolução real da janela. A tela lógica continua com 960 × 540 pontos. Em tela cheia de 1920 × 1080, cada ponto tem 2 × 2 pixels reais, e o texto, o HUD e os sprites saem nítidos em vez de esticados. A câmera mostra 640 × 360 unidades do mundo, então os personagens aparecem com cerca de 1,5 vez o tamanho anterior. Personagens e objetos passaram a ser recortados das folhas originais com o triplo da resolução: 168 pixels de altura nos personagens e 240 nos objetos. Na redução, o motor filtra a imagem. [Vila na câmera nova, em 1920 × 1080](../arte/novos-mapas/camera-nativa-vila.jpg).

Os itens podem ser manuseados com o ponteiro. Peças vão da mochila para a figura e de volta, os anéis trocam de mão, e qualquer consumível pode ir para um dos três espaços do cinto. Arrastar para fora do painel ou usar Delete larga no chão a quantidade escolhida na ficha. O monte fica no mapa e no save até ser recolhido com E. O botão direito ou F abre as ações de cada item. No controle, Y abre a lista, o direcional percorre as ações, A confirma e B fecha. A ficha diz para que o item serve e onde achar mais, com base nas missões, no quadro de Otto, nas obras, nas lojas e nos baús. Entre dois alvos próximos, o E prioriza o que está à frente. [Manuseio de itens](PERSONAGEM.md#manusear-itens) · [Ações e sentido](PERSONAGEM.md#ações-e-sentido-de-cada-item) · [Inventário com o cinto](../arte/novos-mapas/manuseio-inventario.jpg).

Os mapas seguem a regra "o que parece chão é chão". Em Grünwald, ficaram acessíveis o pátio da estalagem, pelo portão, o terreiro da fazenda, o caminho atrás das bancas do mercado, a margem oeste do riacho e a faixa a leste do trigal. Mesas e muros baixos bloqueiam pela base, cercas bloqueiam inteiras, e o entulho da ruína bloqueia onde está desenhado.

Um passo reto que esbarra na ponta de um contorno desliza ao redor dela. Na medição da 0.10.16, os pontos em que o personagem travava em área aberta caíram de 2.754 para 28 nos dois mapas. A ponte não esconde mais o personagem. As ervas ganham um marcador ao rastrear a coleta de Elsbeth. O gramado florido ao norte da ponte ficou acessível, e quatro bloqueios manuais que ocupavam grama vazia foram movidos para as pedras e caixotes. [Colisão e decisões](../arte/novos-mapas/colisao/README.md).

O inventário virou uma grade de ícones ao lado de uma figura com os 11 espaços de equipamento e de uma ficha que compara cada número com a peça vestida. As setas escolhem, E equipa ou usa e a roda do mouse rola cada coluna. As teclas 1, 2 e 3 bebem os tônicos do cinto sem pausar a luta, e o HUD avisa o que entrou na mochila. Cada uma das 63 peças de equipamento tem ícone próprio, e as descrições genéricas foram reescritas. [Inventário, comércio, baú e cinto na câmera do jogo](../arte/novos-mapas/inventario-no-jogo.jpg) · [Inventário e itens](PERSONAGEM.md#equipamento-e-carga).

Grünwald e Vadronia usam as ilustrações aprovadas como cenário. A colisão passou a ser uma máscara traçada sobre as próprias pinturas. Telhados, paredes, copas, troncos, cercas, água, canteiros e objetos bloqueiam pelo contorno que ocupam na tela. Corredores pintados mais estreitos que o corpo foram alargados, e áreas sem acesso ficaram fechadas. Os pontos de missão, as paradas dos moradores e os inimigos foram reposicionados no chão livre. Saves anteriores saem de áreas fechadas na carga. [Plantas e validação no jogo](../arte/novos-mapas/README.md) · [Máscaras de colisão](../arte/novos-mapas/colisao/README.md) · [Relatório](../reports/colisao-sobre-pinturas/RELATORIO.md).

As Opções separam o tremor de impacto, desligado por padrão, da atmosfera animada. Com o tremor ligado, só o mundo balança ao receber dano, e o HUD e a mira continuam no lugar. Ao desligar a atmosfera animada, a chuva e a névoa deixam de ser desenhadas e o brilho do portal fica fixo. O relógio, o clima simulado e a luz do dia continuam funcionando.

O protagonista tem poses próprias de corrida e de esquiva nas quatro direções. A passada segue a distância percorrida e para quando uma colisão segura o personagem. [Movimento na câmera do jogo](../arte/novos-mapas/hero-motion-in-game.jpg).

As três câmaras da cripta ganharam pisos próprios e portões com estados visuais ligados à colisão. Baús, altar, inscrições e braseiros têm bases sólidas cercadas de piso de aproximação. [Cripta na câmera de jogo](../arte/novos-mapas/crypt-interiors-in-game.jpg).

O Salão Morigan e a Sala dos Relatórios ganharam pisos, móveis, heráldica e iluminação próprios. A posição dos móveis define a colisão e as passagens continuam ligadas à audiência. [Interiores na câmera de jogo](../arte/novos-mapas/castle-interiors-in-game.jpg).

Konrad, Nicasia e Beatrice têm poses próprias nas quatro direções. A paleta, as roupas e os acessórios seguem a arte original do elenco. [Capturas na vila, no Arquivo e no salão](../arte/novos-mapas/story-residents-in-game.jpg).

Signe, Mathilde e Rikard têm sprites próprios nas quatro direções. O livro da escrivã, o cesto da padeira e a corda do responsável pelas carroças ajudam a reconhecer cada um na capital. [Elenco de Vadronia na câmera do jogo](../arte/novos-mapas/city-residents-in-game.jpg).

Grünwald e Vadronia mostram amanhecer, entardecer e noite com transição gradual de luz. A chuva e a névoa acompanham o céu da jornada e aparecem na câmera ao ar livre. [Clima e rotinas](VIDA-SOCIAL.md#ciclo-do-dia-clima-e-casas).

O arco rúnico na ruína ilumina a soleira. A confirmação de entrada agora é acionada de uma ponta à outra da parte transitável do arco. [Entrada da cripta](CRIPTA.md).

A Pedra Marcada ganhou mais destaque junto à margem. O aviso aparece perto do caminho aberto durante a missão de Gerda e some depois de examinar a inscrição. A área de interação fica ao lado da pedra. [Captura e verificação da passagem](../arte/novos-mapas/README.md#grünwald).

As armas em uso aparecem nas mãos do protagonista. Os efeitos diferenciam bloqueio, lâminas leves, golpes pesados e arco. Os personagens e suas armas em cena seguem a escala de cada mapa. [Combate e equipamento](PERSONAGEM.md#controles-por-equipamento) · [Arte e colisão](../arte/novos-mapas/README.md#arte-e-colisão).

A segunda revisão do motor pausa a partida quando a janela perde foco, isola comandos dos menus e preserva a sessão ativa se um save falhar. A interação com moradores reaproveita as regras de alcance e visibilidade sem montar os painéis. [Guia do motor e medições](MOTOR-E-VALIDACAO.md).

Ao começar uma jornada nova pelo menu inicial, uma abertura curta acompanha a chegada do protagonista sem nome à vila. O jogador entra na vila com Enter, clique ou ESC para pular. A campanha começa em Grünwald. A fama abre o caminho a Vadronia, a audiência e a primeira remessa. O terceiro capítulo passa pela obra na travessia e termina após a decisão de Nicasia sobre casamento ou amizade. Nicasia participa da inspeção na margem e debate o tratamento dos depoimentos. O jogador pode adiar a resposta pessoal. O casamento exige voltar à praça durante o dia para os votos. A última conferência inclui as propostas das três Grandes Casas. O termo escolhido ajuda Grünwald e fica no diário, junto da fama por região.

O motor já simula movimento, combate, equipamentos, rotinas, cinco minutos de luz e dois de noite, atravessamento de mapas com confirmação e slots de save. Konrad acompanha entre regiões, guarda o lugar onde pediu para esperar ou reassume a ronda. Ele entra numa luta quando há ameaça, pode receber ataques e pode aceitar um tônico se ainda consegue acompanhar. Sombras avançam rumo à praça e podem ferir Konrad quando ele as intercepta. O Laboratório permite avançar o relógio, visitar locais e repetir um marco.

A saúde e a posição dos inimigos vivos ficam registradas durante a retirada e a viagem. Inimigos que perdem o jogador procuram a última pista. Paredes bloqueiam interação e movimento rápido. O mapa orienta a missão rastreada. [Regras do mundo](LOGICA-DO-MUNDO.md).

O personagem ganha pontos de atributo e habilidade separadamente. As quatro famílias de arma têm ritmo próprio e o botão direito reage ao equipamento em uso. A carga influencia o movimento e o fôlego. Inventário, lojas e baús usam o mesmo catálogo. Consulte [progressão e inventário](PERSONAGEM.md).

Novas expedições à Cripta do Marco Partido alternam entre três plantas com portões em posições diferentes. A Sentinela dos Glifos e o Colosso de Basalto defendem as passagens com criaturas rúnicas. O Guardião Sem Nome alterna ondas e dois selos na segunda fase. Consulte [o guia da cripta](CRIPTA.md).

Dezoito moradores caminham entre paradas de trabalho, compromissos e destinos de fim de dia. As falas reagem ao trabalho, ao clima, à confiança e aos resultados. Compromissos e retirada de reservas afetam a reputação da região e podem ser reparados. Konrad e Nicasia guardam lembranças próprias, consultáveis em Vida da vila no Diário. Consulte [o guia do social](VIDA-SOCIAL.md).

Na revisão da versão 0.10.22, os 125 testes do motor passaram. A caminhada automatizada percorreu os 16 trajetos da vila e os 6 da cidade nova, pressionou 17 obstáculos e não detectou travamentos nas quinas. [Como reproduzir a caminhada](../arte/novos-mapas/colisao/README.md#regenerar).

Na revisão da 0.10.22, os 125 testes passaram. A caminhada automatizada percorreu 22 trajetos na vila e na capital e verificou 17 obstáculos. [Como reproduzir a caminhada](../arte/novos-mapas/README.md#caminhada-e-contato-com-a-malha).

O controlador automatizado percorre os três capítulos a pé desde o início, passa pelos portões da cripta, conclui ambos os desfechos e testa salvar/carregar. Os testes também cobrem descanso e viagem, reunião sob chuva, portas das casas, madrugada, dissipação das sombras e recuperação do guarda. O mapa mostra horário e clima local. [Ciclo e clima](VIDA-SOCIAL.md#ciclo-do-dia-clima-e-casas). O equilíbrio para uma pessoa jogando ainda precisa de validação.

O comparativo histórico está em [Comparação com o HTML](../COMPARACAO-HTML.md). A arte dos mapas e os painéis já usam o mesmo Canvas no motor. Os materiais de referência e a história estão indexados no [guia de arquivos](../START_HERE.md).
