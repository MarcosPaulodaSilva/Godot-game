// Lines of chapter 5, "O herdeiro de Vadronia" (docs/project-state/CAPITULO-5-PROPOSTA.md).
// Henry and Julian are never villains: each voice praises one and doubts the other for
// something that happened on the player's road, never for who they are.
export default {
  letter:"As Casas falaram, e eu ouvi. Agora quero ouvir quem carrega a estrada nas costas: a guarda de Grünwald, a estalagem, a curandeira, a Guilda e o pátio de cargas. Antes de sair, venha ao salão para combinar como acompanhará um dos meus filhos nessa mesma viagem. O nome que eu escrever no livro da Coroa não pode sair só desta sala.",
  summons:"Beatrice fecha o livro da Coroa sem escrever nada. «Henry e Julian sabem que vou ouvir o reino. Não pedi que se calassem, pedi que esperassem.» Ela olha para você. «Konrad, Otto e Elsbeth em Grünwald. Signe e Rikard aqui. Traga o que eles disserem, mesmo o que não me agradar. Kian e Nicasia também querem falar com você.»",
  waiting:"Beatrice confere a lista que deu a você. «Ainda faltam vozes. Não tenho pressa de errar.»",
  voicesDone:"Beatrice ouve os cinco relatos sem interromper. «Ninguém disse que um dos dois não serve. Disseram que cada um serve para uma coisa.» Ela fecha os olhos por um instante. «Antes do nome, também quero saber como foi o trabalho dos dois em Grünwald.»",
  voices:{
    konrad:{
      avancar:["henry","Konrad apoia o escudo na cerca. «Julian é corajoso, ninguém duvida. Mas na estrada ele correu na frente e a delegação ficou sem ninguém por um instante. Guarda que corre na frente deixa o portão aberto. Henry não corre. Às vezes isso é virtude.»"],
      proteger:["julian","Konrad apoia o escudo na cerca. «Julian ficou com a delegação quando queria perseguir os bandidos. Isso eu respeito. É o que se pede de um guarda, e é o que se pede de um rei: ficar com quem depende de você.»"]
    },
    otto:{
      abrigo:["henry","Otto passa o pano no balcão. «Henry me perguntou quantas camas eu tinha antes de prometer abrigo a Migriard. Ninguém de castelo tinha me perguntado isso. Quem conta as camas antes de prometer não deixa ninguém no frio.»"],
      escolta:["julian","Otto passa o pano no balcão. «A escolta até a fronteira trouxe mais gente para a estrada, e gente na estrada enche a estalagem. Julian gosta de estar onde as coisas acontecem. Isso faz a estrada andar.»"],
      comprovado:["henry","Otto passa o pano no balcão. «O tratado curto não prometeu nada que eu não pudesse cumprir. Prefiro um rei que diz pouco e cumpre.»"]
    },
    elsbeth:{
      avancar:["ambos","Elsbeth limpa as mãos. «Julian chegou com o braço aberto e quis voltar à estrada antes do curativo secar. Henry mandou ervas para o posto sem que ninguém pedisse. Um cuida dos outros correndo, o outro cuida de longe. Os dois cuidam.»"],
      proteger:["ambos","Elsbeth limpa as mãos. «Ninguém se feriu na escolta. Isso diz alguma coisa de Julian. Henry mandou ervas para o posto sem que ninguém pedisse. Isso diz alguma coisa dele. Eu não escolho entre dois que cuidam.»"]
    },
    signe:{
      comprovado:["henry","Signe abre o livro da Guilda. «Tudo o que Henry assinou com Migriard está escrito e conferido. A Guilda vive de papel que se cumpre. Se me perguntam, é isso.»"],
      abrigo:["ambos","Signe abre o livro da Guilda. «Henry registrou cada abrigo antes de construir. Julian vem à Guilda contar histórias da estrada que ninguém registra. Uma coroa precisa das duas coisas, e o livro só guarda uma.»"],
      escolta:["ambos","Signe abre o livro da Guilda. «A escolta está no livro, com os turnos que Maren confirmou. Henry pediu a confirmação; Julian cumpriu os turnos. Escrevi os dois nomes na mesma linha.»"]
    },
    rikard:{
      escolta:["julian","Rikard enrola a corda no braço. «Com escolta até a fronteira, mandei quatro carroças por semana sem perder uma. Diga à rainha que o pátio prefere quem anda com a gente.»"],
      abrigo:["henry","Rikard enrola a corda no braço. «Os abrigos deixam meus condutores dormirem no caminho. Henry pensou nisso antes de mim. Diga isso à rainha do jeito que eu disse.»"],
      comprovado:["ambos","Rikard enrola a corda no braço. «O tratado não mudou meu pátio. Nem para melhor, nem para pior. Os dois príncipes passaram por aqui e os dois sabiam o nome dos condutores. Isso já é mais que muito nobre.»"]
    },
    heard:"Você já ouviu o que essa pessoa tinha a dizer sobre os príncipes."
  },
  trial:{
    prompt:"Beatrice abre o mapa de Grünwald sobre a mesa. «Henry vai garantir o Armazém da vila para o inverno. Julian vai montar a ronda noturna com Konrad. Os dois partem hoje.» Ela olha para você. «Quero que acompanhe um deles. O outro trabalha sozinho, e eu vou saber como foi pelos dois.»",
    choices:[["henry","Acompanhar Henry no Armazém de Grünwald"],["julian","Acompanhar Julian na ronda noturna"]],
    start:{
      henry:"Henry dobra a lista de mantimentos. «Otto diz que o Armazém aguenta o inverno se receber peles para forrar as caixas de grãos. Duas peles de lobo bastam. Leve a Otto e eu cuido das contas.»",
      julian:"Julian aperta a fivela do escudo. «As sombras chegam à vila depois do anoitecer. Konrad sabe por onde. Derrube duas comigo na ronda, à noite, e a vila dorme mais tranquila.»"
    },
    otto:{
      done:"Otto forra as caixas com as peles. «Pronto. Henry vai gostar de ver o número fechar. Eu gosto de ver o grão seco.»"
    },
    waiting:{
      henry:"Henry confere as colunas. «Ainda faltam as peles para Otto. Os lobos da estrada não somem por falta de procura.»",
      julian:"Julian observa o céu. «As sombras só chegam à noite. Konrad espera na praça.»"
    },
    report:{
      henry:"Beatrice ouve o relato do Armazém. «Henry fechou a conta e Otto fechou as caixas. A vila vai comer no inverno.» Ela vira a página. «Julian montou a ronda sozinho. Ninguém se feriu, mas Konrad diz que ele dormiu em pé no portão.»",
      julian:"Beatrice ouve o relato da ronda. «Julian derrubou as sombras e voltou com a guarda inteira. Konrad diz que ele aprendeu a esperar.» Ela vira a página. «Henry encheu metade do Armazém sozinho. Otto diz que faltou alguém para caçar as peles.»"
    }
  },
  council:{
    wait:"Beatrice segura a pena sem molhar a tinta. «Antes do nome, quero ouvir Kian e Nicasia, e ver como foi a prova dos dois.»",
    prompt:"O salão está cheio. Henry e Julian ficam um de cada lado da mãe, Kian atrás com a planta enrolada, Nicasia à mesa com o livro em branco. Maren, Tobias e Adela ouvem de pé. Beatrice se volta para você: «Você ouviu o reino por mim. O que eu devo saber antes de escrever?»",
    testimonies:[["henry","Recomendar Henry"],["julian","Recomendar Julian"],["ambos","Dizer que o reino precisa dos dois"]],
    testimony:{
      henry:"Você diz que Henry conta antes de prometer, e que o reino lembrou disso.",
      julian:"Você diz que Julian fica com quem depende dele, e que o reino lembrou disso.",
      ambos:"Você diz que o reino falou dos dois, e que um sem o outro seria metade de uma coroa."
    },
    heir:{
      henry:"Beatrice molha a pena. «Henry Morigan será o herdeiro de Vadronia.» Ela não olha só para ele. «Julian, a Estrada Real precisa de quem fique com os viajantes. Você será Marechal da Estrada Real, e responde a mim e ao seu irmão, nessa ordem, até o dia em que for só a ele.» Julian demora um instante e se ajoelha. Henry o levanta antes que termine.",
      julian:"Beatrice molha a pena. «Julian Morigan será o herdeiro de Vadronia.» Ela não olha só para ele. «Henry, uma coroa sem contas é uma promessa vazia. Você será Chanceler do Tesouro, e nenhum tratado sai deste salão sem a sua assinatura.» Henry respira fundo e inclina a cabeça. Julian estende a mão, e Henry a aperta."
    },
    tie:" «O reino falou dos dois quase na mesma medida. Na dúvida, Vadronia escolhe a continuidade.»",
    warden:"Beatrice se volta para você. «E você, que ouviu o reino quando eu não podia: a partir de hoje, seu nome está no livro da Coroa como Guardião da Estrada Real.» Nicasia copia o nome do herdeiro e o seu no livro novo, com a data e com as vozes que vieram antes.",
    after:"Beatrice fecha o livro da Coroa. «Está escrito. Agora começa a parte difícil: fazer valer.»"
  },
  pact:{
    henry:"Henry e Julian assinam o pacto da sucessão na mesma mesa, um nome embaixo do outro. Julian ri baixo. «Você vai contar cada carroça que eu mandar escoltar.» Henry não ri, mas quase. «E você vai me arrastar para a estrada de Nebelheim.» Kian, encostado na porta, só diz: «Os dois, então.»",
    julian:"Henry e Julian assinam o pacto da sucessão na mesma mesa, um nome embaixo do outro. Henry confere a tinta. «Você vai querer ir a todo lugar.» Julian dá de ombros. «E você vai me dizer quanto custa antes de eu chegar.» Kian, encostado na porta, só diz: «Os dois, então.»",
    after:{
      henry:"Henry arruma as cópias do pacto. «Prefiro herdar com o meu irmão ao lado do que contra mim.»",
      julian:"Julian guarda a cópia do pacto no peito. «Henry ainda acha que eu corro demais. Agora ele pode me cobrar por escrito.»"
    }
  },
  rest:{
    title:"O reino segue",
    instruction:"Vadronia tem um herdeiro, e seu nome está no livro da Coroa como Guardião da Estrada Real. Há pedidos no quadro de Otto, obras em Grünwald e novas expedições à Cripta do Marco Partido."
  },
  kian:{
    road:"Kian desenrola a planta de Nebelheim sobre a mesa. «Eu disse que um dia alguém ia precisar disto. Quem herdar vai precisar.» Ele aponta o traçado ao norte. «Henry vai querer contar quanto custa. Julian vai querer ir ver. Eu só quero que alguém leia antes de decidir.» Ele dobra a planta com cuidado. «Se você falar com a minha mãe, diga que a estrada é do reino, não do herdeiro.»",
    after:"Kian marca mais um trecho na planta de Nebelheim. «Seja quem for, vai encontrar isto pronto. É o que eu sei fazer.»",
    afterSelection:"Kian estende a planta de Nebelheim sobre a mesa do salão. «Agora que minha mãe escreveu o nome, quero que vejam por onde as carroças vão passar. A estrada continua sendo de quem precisa dela.»",
    waiting:"Kian não tira os olhos da planta. «A mãe pediu que eu esperasse. Estou esperando com o lápis na mão.»"
  },
  nicasia:{
    record:"Nicasia prepara um livro novo, de capa limpa. «Minha mãe perguntou o que eu acho. Eu disse que não vou dizer.» Ela alinha a pena. «Não é medo. Se eu escolher um irmão, o outro vai ler o Arquivo pelo resto da vida achando que ele foi escrito contra ele. Alguém nesta família precisa guardar a história sem tomar partido. Esse alguém sou eu.»",
    married:" Ela segura sua mão sobre a capa. «E você também não precisa escolher por mim.»",
    companion:" Ela vira o livro na sua direção. «Você ouviu gente de fora do salão. Se vir um relato reduzido a um voto só, me avise. Quero guardar as palavras de cada pessoa.»",
    after:"Nicasia passa a régua pela primeira página em branco. «Quando minha mãe escrever o nome, eu copio aqui. Com a data e com o que o reino disse antes.»",
    afterSelection:"Nicasia abre o livro na mesa do Arquivo. «Copiei o nome do herdeiro e a data. Deixei ao lado o que as Casas disseram e os relatos que você trouxe. Quem abrir este livro vai poder ler como chegamos àquele nome.»",
    waiting:"Nicasia arruma os volumes do Conselho. «Minha mãe ainda está ouvindo. Eu também.»"
  }
};
