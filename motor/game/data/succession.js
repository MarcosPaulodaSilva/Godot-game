// Lines of chapter 5, "O herdeiro de Vadronia" (docs/project-state/CAPITULO-5-PROPOSTA.md).
// Henry and Julian are never villains: each voice praises one and doubts the other for
// something that happened on the player's road, never for who they are.
export default {
  letter:"As Casas falaram, e eu ouvi. Agora quero ouvir quem carrega a estrada nas costas: a guarda de Grünwald, a estalagem, a curandeira, a Guilda e o pátio de cargas. Pergunte a eles, com as palavras deles, o que viram dos meus filhos. Depois venha ao salão. O nome que eu escrever no livro da Coroa não pode sair só desta sala.",
  summons:"Beatrice fecha o livro da Coroa sem escrever nada. «Henry e Julian sabem que vou ouvir o reino. Não pedi que se calassem, pedi que esperassem.» Ela olha para você. «Konrad, Otto e Elsbeth em Grünwald. Signe e Rikard aqui. Traga o que eles disserem, mesmo o que não me agradar. Kian e Nicasia também querem falar com você.»",
  waiting:"Beatrice confere a lista que deu a você. «Ainda faltam vozes. Não tenho pressa de errar.»",
  voicesDone:"Beatrice ouve os cinco relatos sem interromper. «Ninguém disse que um dos dois não serve. Disseram que cada um serve para uma coisa.» Ela fecha os olhos por um instante. «Antes do nome, quero ver os dois trabalhando, longe de mim.»",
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
  kian:{
    road:"Kian desenrola a planta de Nebelheim sobre a mesa. «Eu disse que um dia alguém ia precisar disto. Quem herdar vai precisar.» Ele aponta o traçado ao norte. «Henry vai querer contar quanto custa. Julian vai querer ir ver. Eu só quero que alguém leia antes de decidir.» Ele dobra a planta com cuidado. «Se você falar com a minha mãe, diga que a estrada é do reino, não do herdeiro.»",
    after:"Kian marca mais um trecho na planta de Nebelheim. «Seja quem for, vai encontrar isto pronto. É o que eu sei fazer.»",
    waiting:"Kian não tira os olhos da planta. «A mãe pediu que eu esperasse. Estou esperando com o lápis na mão.»"
  },
  nicasia:{
    record:"Nicasia prepara um livro novo, de capa limpa. «Minha mãe perguntou o que eu acho. Eu disse que não vou dizer.» Ela alinha a pena. «Não é medo. Se eu escolher um irmão, o outro vai ler o Arquivo pelo resto da vida achando que ele foi escrito contra ele. Alguém nesta família precisa guardar a história sem tomar partido. Esse alguém sou eu.»",
    married:" Ela segura sua mão sobre a capa. «E você também não precisa escolher por mim.»",
    friend:" Ela sorri de lado. «Você pode escolher. Você não é Morigan.»",
    after:"Nicasia passa a régua pela primeira página em branco. «Quando minha mãe escrever o nome, eu copio aqui. Com a data e com o que o reino disse antes.»",
    waiting:"Nicasia arruma os volumes do Conselho. «Minha mãe ainda está ouvindo. Eu também.»"
  }
};
