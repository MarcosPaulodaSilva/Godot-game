// Lines of chapter 4, "O tratado do rei". The canon keeps Heinrich's illness and the
// ruins unexplained: these scenes add evidence, never an answer (docs/project-state/CAMPANHA-E-CANONE.md).
export default {
  letter:"A estrada que você ajudou a reabrir chegou mais longe do que eu esperava. Migriard e Vitehria mandaram delegações para renovar o acordo de passagem que Heinrich assinou. As duas querem saber quem assinará por Vadronia nos próximos anos. Venha ao salão. Quero você perto de Henry e de Julian enquanto recebemos os nossos hóspedes.",
  summons:"Beatrice deixa a carta aberta sobre a mesa. «Migriard e Vitehria querem renovar o acordo de passagem que Heinrich assinou. E perguntam, com toda a educação, quem vai assinar por Vadronia daqui a alguns anos.» Ela olha para os dois filhos. «Henry prepara o tratado com Leif Haldren. Julian acompanha Elara Nachtwald até Grünwald. Depois, as Grandes Casas dizem em voz alta o que pensam da sucessão. Leif espera na Guilda e Elara está no mercado.»",
  summonsWait:"Beatrice confere a lista dos hóspedes. «Leif espera na Guilda, Elara no mercado. Nicasia está no Arquivo com os livros do tratado antigo.»",
  councilWait:"Beatrice fecha o livro da Coroa. «O Conselho se reúne quando o tratado, a escolta e o Arquivo tiverem algo a mostrar.»",
  councilPrompt:"Maren, Tobias e Adela sentam-se à mesa. Leif e Elara ouvem de pé, perto da janela. Henry e Julian ficam um de cada lado da mãe. Beatrice abre o Conselho: «Antes que as Casas falem, quero ouvir quem acompanhou os dois.» O que você relata?",
  testimonies:[["henry","Contar o que viu nas contas de Henry"],["julian","Contar o que viu na escolta de Julian"],["ambos","Relatar o trabalho dos dois sem recomendar ninguém"]],
  testimony:{
    henry:"Você conta como Henry refez as contas antes de prometer qualquer coisa a Migriard.",
    julian:"Você conta como Julian levou a delegação de Vitehria até Grünwald e enfrentou a emboscada.",
    ambos:"Você conta o que Henry fez com os números e o que Julian fez na estrada, e não recomenda nenhum dos dois."
  },
  councilClose:"Beatrice escuta as três Casas sem interromper. «Ouvi as Casas. Ainda não ouvi o reino inteiro, e a decisão não sai hoje.» Ela escreve seu nome no livro da Coroa como Amigo da Coroa, pelo serviço à Estrada Real. Leif e Elara levam cópias do tratado para casa.",
  councilAfter:"Beatrice passa a mão sobre o livro do Conselho. «As Casas falaram. Agora é a minha vez de ouvir quem não estava na sala.»",
  leif:{
    meet:"Um rapaz de capa cinzenta se apresenta sem cerimônia. «Leif Haldren, de Migriard. Minha irmã Sigrid vai assinar este acordo um dia, então ela me mandou ver a estrada com os próprios olhos.» Ele aponta para o norte. «No inverno, um viajante sem abrigo não chega ao segundo dia. Quero saber onde Vadronia deixa uma porta aberta.»",
    abrigo:"«Ouvi falar do banco seco na travessia de Grünwald. É o tipo de coisa de que se lembra lá em casa.»",
    lanterna:"«Uma luz na travessia de Grünwald. Luz não aquece, mas mostra o caminho até quem aquece.»",
    waiting:"Leif observa os condutores no pátio. «Henry está fazendo contas. Gosto de quem conta antes de prometer.»",
    signed:{
      abrigo:"Leif dobra a cópia do tratado. «Quatro abrigos que funcionam valem mais que dez no papel. Sigrid vai gostar.»",
      escolta:"Leif dobra a cópia do tratado. «Escolta até a fronteira. Falkenberg vai ter trabalho, e Migriard vai ter notícia de quem cumpriu.»",
      comprovado:"Leif ri ao dobrar a cópia. «Um tratado curto. Em Migriard, papel curto é papel que se cumpre.»"
    },
    farewell:"Leif aperta sua mão com força. «Se um dia subir para o norte, procure a casa Haldren. A porta fica aberta para quem abre portas.»"
  },
  elara:{
    meet:"Uma jovem de capa vinho examina as bancas como quem lê uma trilha. «Elara Nachtwald. Meu irmão Viktor vai herdar Vitehria, e meu pai precisa decidir se abre mais a estrada para o sul. Metade da corte acha que sim. A outra metade acha que perderíamos o que é nosso.» Ela sorri de lado. «Vim ver a estrada antiga antes de escolher um lado. Julian vai me acompanhar até Grünwald.»",
    waiting:"Elara ajusta o capuz. «Julian disse que partimos quando ele tiver um plano. Eu disse que não preciso de escolta. Ele não acreditou.»",
    stone:"Elara se agacha diante da Pedra Marcada sem tocar nos entalhes. «Na beira dos Pinheirais Negros também há pedras assim. A gente não lê. Deixa uma luz acesa por perto e não constrói em cima.» Julian franze a testa. «E se a estrada precisar passar por ali?» «Então a estrada contorna», ela responde. «É por isso que o meu reino discute há anos se abre ou não as portas.» Ela se volta para você. «Gerda contou que você trouxe um pedaço de pedra da cripta. Eu levaria esse pedaço de volta lá para dentro antes de levá-lo a uma biblioteca.»",
    afterStone:"Elara olha para o nordeste, onde fica o arco da cripta. «Se o fragmento responder, não conte só a mim. Conte a quem vai guardar a resposta.»",
    farewell:"Elara guarda a cópia do tratado na bolsa. «Vou contar ao meu pai o que vi. Uma estrada aberta e gente cuidando dela. Ele vai demorar para decidir. Nós somos assim.»"
  },
  nicasia:{
    ledger:"Nicasia abre um volume de capa gasta. «Procurei o acordo de passagem que meu pai assinou e achei o diário de viagens do último ano dele.» Ela separa duas pilhas. «Aqui o que alguém pode conferir: datas, audiências, a assinatura do tratado. Aqui o que só ele sabia.» Na margem de uma página há três traços que seguem uma curva. «Parece o sinal do fragmento que você trouxe da cripta. Parece. Não vou escrever mais do que isso.»",
    ledgerMarried:" Ela segura sua mão por um instante. «Eu não esperava encontrar a letra dele hoje.»",
    ledgerCompanion:" Ela fecha o volume devagar. «Obrigada por ficar enquanto eu lia.»",
    ledgerAfterShard:" Você mostra a Nicasia os traços que copiou atrás do relicário. Ela aproxima o diário da cópia. «A curva se parece. Vamos conferir a ordem dos traços com calma.»",
    ledgerWait:"Nicasia mantém o diário do pai fechado sobre a mesa. «Quando o tratado, a estrada e a cripta tiverem algo a dizer, a gente compara tudo aqui.»",
    hypotheses:"Adela, de Silberhain, desceu ao Arquivo com as cópias da Guilda. Vocês põem lado a lado o desenho de Heinrich, o fragmento e os traços que você copiou na cripta. A forma se parece. A ordem, não. Adela anota três hipóteses que se contradizem e diz isso em voz alta. Nicasia respira fundo. «Nada disso explica o que aconteceu com meu pai. Como guardamos o que encontramos?»",
    records:[["familia","Guardar os registros com a família"],["silberhain","Entregar cópias a Silberhain para estudo"],["arquivo","Registrar no Arquivo como hipótese aberta"]],
    recorded:{
      familia:"Nicasia guarda o diário na caixa da família e entrega a chave a Beatrice. «Quando alguém perguntar, a gente responde que existe e que ainda é nosso.»",
      silberhain:"Adela leva as cópias para Silberhain. Nicasia fica com o original. «Que eles estudem. Só peço que escrevam “não sabemos” quando for o caso.»",
      arquivo:"Nicasia abre uma ficha nova no Arquivo: «Desenho no diário de Heinrich. Semelhante aos sinais da cripta. Relação desconhecida.» «Assim qualquer pessoa pode ler, e ninguém pode dizer que escondemos.»"
    },
    after:{
      casamento:"Nicasia encosta a cabeça no seu ombro. «No Conselho perguntaram se você entra na sucessão por ser meu marido. Minha mãe disse que não, por ora. Eu fiquei aliviada. Quero que a gente escolha o nosso lugar, e não que o Conselho escolha por nós.»",
      parceria:"Nicasia pousa a pena. «Você fez as Casas falarem em voz alta. Desde que meu pai morreu, eu ouvia essas posições pelos corredores. Agora Henry e Julian sabem o que foi dito diante de todos.»"
    },
    afterCloser:" Ela fecha o tinteiro. «Eu ainda quero aquele chá, quando você puder. Faz tempo que a gente só se vê com papéis debaixo do braço.»",
    afterRecord:{
      familia:" «O diário do meu pai está guardado. Um dia eu volto a ele.»",
      silberhain:" «Adela já mandou dizer que tem uma quarta hipótese. Eu pedi que ela não durma por causa disso.»",
      arquivo:" «Duas pessoas já leram a ficha do meu pai. Nenhuma inventou uma história nova. É um começo.»"
    },
    next:" «Minha mãe ainda quer ouvir o povo da estrada. Procure a carta dela quando sair daqui.»",
    closing:"Nicasia guarda os papéis do Conselho. «O resto fica para os próximos meses.»"
  },
  henry:{
    start:"Henry espalha os registros de carga sobre a mesa. «Leif quer garantias para o inverno. Antes de prometer, preciso de dois números: quantas carroças Rikard consegue mandar por semana e quantos viajantes Otto consegue abrigar em Grünwald.»",
    waiting:"Henry não tira os olhos das colunas. «Ainda faltam os números de Rikard, no pátio de cargas, e de Otto, na estalagem de Grünwald.»",
    prompt:"Henry soma as duas colunas. «Dá para prometer uma coisa bem feita. Duas, mal feitas. O que Vadronia oferece a Migriard?»",
    promises:[["abrigo","Abrigos de inverno na Estrada Real"],["escolta","Escolta até a fronteira"],["comprovado","Só o que o registro já comprova"]],
    signed:{
      abrigo:"Henry escreve a cláusula dos abrigos. Ele queria prometer dez. Você o convence a começar pelos quatro que Otto consegue manter. Leif assina a cópia de Migriard.",
      escolta:"Henry inclui a escolta até a fronteira e pede a Maren que confirme os turnos antes de assinar. Leif aprova com um aceno.",
      comprovado:"Henry corta tudo o que o registro não sustenta. O tratado fica curto. Leif assina sem pedir mudanças."
    },
    after:"Henry arruma as cópias do tratado. «Prefiro perder o Conselho a ganhar com uma conta errada.»"
  },
  notes:{
    rikard:"Rikard conta nos dedos. «Com a estrada como está, três carroças por semana. Quatro, se a Coroa pagar um segundo condutor. Diga isso ao príncipe Henry do jeito que eu disse.»",
    otto:"Otto puxa o caderno da estalagem. «Doze camas, oito em noite de feira. Se Migriard mandar gente no inverno, preciso saber antes da primeira neve.»"
  },
  julian:{
    prompt:"Julian estende o mapa da Estrada Real. «Bandidos sabem quando passa gente importante. Elara diz que não precisa de escolta. Eu digo que precisa. Como conduzimos a delegação?»",
    plans:[["avancar","Julian vai à frente e enfrenta quem aparecer"],["proteger","Proteger a delegação primeiro e só depois perseguir"]],
    planned:{
      avancar:"«Então eu vou na frente.» Julian dobra o mapa. «Encontre-nos junto à placa da Estrada Real, a oeste de Grünwald.»",
      proteger:"Julian hesita, depois concorda. «Você fica com a delegação, e eu fico com você.» Ele dobra o mapa. «Encontre-nos junto à placa da Estrada Real, a oeste de Grünwald.»"
    },
    meetUs:"Julian aperta a fivela do escudo. «Encontre-nos junto à placa da Estrada Real, a oeste de Grünwald.»",
    fighting:{
      avancar:"Julian ergue o escudo. «Eles vieram, como eu disse. Derrube os três!»",
      proteger:"Julian se põe na frente de Elara. «Fique perto dela. Eu seguro a linha. Derrube os três!»"
    },
    done:{
      avancar:"Julian limpa a lâmina, ofegante, com um corte no braço. «Fui rápido demais. Elara ficou sozinha por um instante.» Elara arruma o capuz. «Fiquei. E vi um príncipe correr para o perigo. Vou contar isso ao meu pai, nas duas versões.»",
      proteger:"Julian guarda a espada. «Eu queria ter ido atrás deles. Ainda bem que não fui.» Elara assente. «Em Vitehria, quem protege o viajante antes de perseguir o lobo ganha um lugar perto da fogueira.»"
    },
    village:"Julian observa a estrada. «Elara quer ver a pedra perto do ancoradouro antes de voltar. Vou junto.»",
    after:"Julian cruza os braços. «Henry e eu ainda discordamos. Pelo menos agora é na frente de todo mundo, e não pelos corredores.»"
  },
  kian:"Kian enrola uma planta sem olhar para você. «Henry passou a noite refazendo contas. Julian passou a noite andando no pátio. Eu passei a noite desenhando a estrada para Nebelheim, que ninguém me pediu.» Ele ri, nervoso. «Meu pai dizia que o reino era uma família grande demais para caber numa mesa. Amanhã vão tentar pôr tudo na mesa mesmo assim. Fique perto deles. Dos dois.»",
  kianAfter:"Kian mostra a planta de Nebelheim. «Um dia alguém vai precisar dela. Eu prefiro estar pronto.»",
  shard:{
    offer:"Atrás do relicário, os sulcos da parede lembram os traços do diário de Heinrich.",
    offerBeforeLedger:"Atrás do relicário, você vê três sulcos que acompanham uma curva. O Fragmento do Guardião tem um sinal parecido.",
    choice:"Aproximar o Fragmento do Guardião",
    missing:"Os sulcos atrás do relicário lembram o sinal do Fragmento do Guardião, mas você não está com ele.",
    answer:"O fragmento esquenta na sua mão. Atrás do relicário, uma fileira de entalhes que você nunca tinha visto acende em linhas pálidas: três traços que seguem uma curva, repetidos até sumirem na pedra. A luz dura uma respiração e se apaga. Nada se abre. Você copia os traços como consegue."
  }
};
