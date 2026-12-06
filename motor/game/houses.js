export const houses={
  falkenberg:{
    name:"Falkenberg",envoy:"Maren",role:"Porta-voz de Falkenberg",metric:"security",
    purpose:"Enviar uma ronda de apoio à Estrada Real.",
    opening:"Julian me mostrou o trecho em que as carroças perdem a escolta. Posso discutir uma ronda quando a Coroa tiver o relatório da margem.",
    offer:"Tenho gente para cobrir a saída da feira. Quero que a escala fique com Konrad e que os condutores possam registrar quando uma ronda falhar.",
    aligned:"A vistoria confirmou um trecho que a guarda pode cobrir. Dá para começar com uma equipe maior.",
    enacted:"Maren assina a escala e pede a Julian que a encaminhe a Konrad.",
    contact:"konrad",followup:"Konrad estende a escala na mesa. «Falkenberg cobriu a saída da feira. Vou manter espaço no livro para os condutores anotarem se a ronda faltar.»"
  },
  eichenwald:{
    name:"Eichenwald",envoy:"Tobias",role:"Feitor de Eichenwald",metric:"supplies",
    purpose:"Repor as reservas de Grünwald pela rota da feira.",
    opening:"Henry pediu os pesos anotados pela Guilda. Quero saber quanto falta à estalagem antes de prometer outra carroça.",
    offer:"Tenho espaço na próxima remessa para repor as reservas. A vila escolhe como distribuir a carga, e a feira recebe a conta assinada.",
    aligned:"A obra ou o registro de cargas já dá base para mandar uma remessa maior.",
    enacted:"Tobias confere as medidas com Henry e despacha a carga para a estalagem de Grünwald.",
    contact:"otto",followup:"Otto fecha a tampa do caixote. «A primeira remessa de Eichenwald chegou. Brunna viu a pesagem comigo. Deixei a conta aberta para quem quiser conferir.»"
  },
  silberhain:{
    name:"Silberhain",envoy:"Adela",role:"Arquivista de Silberhain",metric:"morale",
    purpose:"Levar à praça uma leitura pública do resultado da obra.",
    opening:"Há dois relatos sobre a mesma marca na pedra e nenhum coincide. Vou escutar Nicasia antes de orientar o Arquivo.",
    offer:"A Guilda pode ler o resultado em praça aberta. Quem deu depoimento continua com o direito de guardar o próprio nome.",
    aligned:"A vila já tem gente disposta a contar como a travessia mudou. Nossa leitura pode reunir mais moradores.",
    enacted:"Adela entrega à Guilda uma cópia para leitura na praça. Nicasia confere as reservas dos depoimentos antes da publicação.",
    contact:"gerda",followup:"Gerda dobra a cópia da Guilda. «Na leitura eu reconheci a altura da cheia pelo relato, mesmo sem ouvir um nome. Depois duas vizinhas vieram me contar o que elas lembravam.»"
  }
};

function supportAmount(s,id) {
  const {audience,work}=s.flags;
  const aligned={
    falkenberg:audience==="escorta" || work==="lanterna",
    eichenwald:audience==="registro" || work==="abrigo",
    silberhain:["consentido","anonimo"].includes(s.flags.reportWitnesses) &&
      (s.quests.voices==="done" || s.quests.oldstone==="done")
  };
  return aligned[id]?16:10;
}

export function houseRecord(s) {
  return Object.entries(houses).map(([id,house])=>({
    id,name:house.name,envoy:house.envoy,purpose:house.purpose,heard:!!s.flags.houseBriefs?.[id],
    pledged:s.flags.housePledge?.id===id
  }));
}

export function hearHouse(s,id,choice) {
  const house=houses[id];
  const context={name:house.envoy,role:house.role};
  if (s.quests.summons==="done") return envoyChapterFour(s,id);
  if (s.quests.council==="done") {
    const text=s.flags.housePledge?.id===id?house.enacted:
      "A Coroa já escolheu o primeiro termo. Continuarei a acompanhar o que chega da estrada.";
    return {text,choices:[],context};
  }
  if (s.quests.confidence!=="done") return {text:house.opening,choices:[],context};

  const records=s.flags.houseBriefs??={};
  if (choice==="hear_house") {
    records[id]=true;
    if (Object.keys(houses).every(key=>records[key])) s.quests.delegations="done";
  }
  const amount=supportAmount(s,id);
  const text=house.offer+" "+(amount===16?house.aligned:"Posso começar com uma ajuda menor e conferir o resultado na próxima prestação de contas.");
  return {text,choices:!records[id]?[{id:"hear_house",label:`Registrar a proposta de ${house.name}`}]:[],context};
}

export function councilChoices(s) {
  const metrics={security:"segurança",supplies:"reservas",morale:"ânimo"};
  return Object.entries(houses).map(([id,house])=>({
    id,label:`${house.name} · até +${supportAmount(s,id)} de ${metrics[house.metric]}`
  }));
}

export function signPledge(s,id) {
  const house=houses[id];
  const pledge={id,metric:house.metric,amount:supportAmount(s,id)};
  s.flags.housePledge=pledge;
  return pledge;
}


export function houseFollowup(s,id) {
  const house=houses[s.flags.housePledge?.id];
  return house?.contact===id ? house.followup : null;
}

// Chapter 4: each House states, in the Council, whom it supports for the succession.
// The starting lean follows the lore bible (Falkenberg near Julian, Eichenwald near Henry,
// Silberhain cautious). What the House saw during the treaty, the escort and the testimony
// moves it. A positive score favours Julian, a negative one Henry, zero asks for more time.
const leaning={falkenberg:1,eichenwald:-1,silberhain:0};
export const stanceLabels={henry:"apoia Henry",julian:"apoia Julian",tempo:"pede mais tempo"};
const stanceSpeech={
  falkenberg:{
    henry:"Maren se levanta. «Falkenberg esperava apoiar Julian. Vimos Henry prometer só a escolta que a guarda consegue cumprir. Falkenberg apoia Henry.»",
    julian:s=>s.flags.escortPlan==="avancar"
      ?"Maren apoia o punho na mesa. «Julian foi à frente e enfrentou a emboscada antes que ela chegasse à delegação. Falkenberg apoia Julian.»"
      :"Maren apoia o punho na mesa. «Julian pôs o corpo entre a delegação e a emboscada. Falkenberg apoia Julian.»",
    tempo:"Maren cruza os braços. «Os dois cumpriram o que receberam. Falkenberg não vai escolher por pressa.»"
  },
  eichenwald:{
    henry:"Tobias abre o livro de contas. «O tratado de Henry fecha com o que a estalagem consegue servir. Eichenwald apoia Henry.»",
    julian:"Tobias pesa as palavras. «Uma estrada sem gente ferida também é abastecimento. Eichenwald apoia Julian.»",
    tempo:"Tobias fecha o livro. «Precisamos de uma estação inteira de remessas antes de recomendar alguém. Eichenwald pede mais tempo.»"
  },
  silberhain:{
    henry:s=>s.flags.treatyPromise==="comprovado"
      ?"Adela ajusta as folhas. «O tratado de Henry só promete o que foi comprovado. Silberhain apoia Henry.»"
      :"Adela ajusta as folhas. «Quem acompanhou Henry viu as contas refeitas antes de cada promessa. Silberhain apoia Henry.»",
    julian:s=>s.flags.escortPlan==="proteger"
      ?"Adela olha para Julian. «Ele pôs a delegação em primeiro lugar, mesmo querendo perseguir. Silberhain apoia Julian.»"
      :"Adela olha para Julian. «Quem esteve na estrada fala dele com mais cuidado que os boatos. Silberhain apoia Julian.»",
    tempo:"Adela mantém as mãos sobre os papéis. «Ainda não sabemos o bastante. Silberhain pede mais tempo, como sempre pediu.»"
  }
};

export function councilScores(s) {
  const score={...leaning};
  const {treatyPromise,escortPlan,councilTestimony}=s.flags;
  if (treatyPromise==="abrigo") score.eichenwald--;
  if (treatyPromise==="escolta") score.falkenberg-=2;
  if (treatyPromise==="comprovado") score.silberhain--;
  if (escortPlan==="avancar") score.falkenberg++;
  if (escortPlan==="proteger") {score.eichenwald++;score.silberhain++;}
  const ally=s.flags.housePledge?.id;
  if (["henry","julian"].includes(councilTestimony)) {
    const step=councilTestimony==="julian"?1:-1;
    for (const id of Object.keys(score)) if (score[id]===0 || id===ally) score[id]+=step;
  }
  return score;
}

export function decideStances(s) {
  const scores=councilScores(s);
  const stances=Object.fromEntries(Object.entries(scores).map(([id,value])=>[id,value>0?"julian":value<0?"henry":"tempo"]));
  s.flags.houseStances=stances;
  return Object.keys(houses).map(id=>{
    const speech=stanceSpeech[id][stances[id]];
    return typeof speech==="function"?speech(s):speech;
  });
}

export function stanceRecord(s) {
  const stances=s.flags.houseStances??{};
  return Object.entries(houses).map(([id,house])=>({id,name:house.name,stance:stances[id]??null,
    label:stances[id]?`${house.name} ${stanceLabels[stances[id]]}`:null,ally:s.flags.housePledge?.id===id}));
}

const councilLeans={
  falkenberg:"Maren acompanha a escolta de perto. «Falkenberg costuma confiar em quem segura a linha. Quero ver se Julian também sabe recuar.»",
  eichenwald:"Tobias confere a lista de mantimentos. «Henry pediu os números antes de prometer. É assim que um tratado sobrevive ao inverno.»",
  silberhain:"Adela folheia as cópias. «Silberhain não escolhe antes de ler tudo. Traga ao Conselho o que viu, não o que ouviu dizer.»"
};

export function envoyChapterFour(s,id) {
  const house=houses[id];
  const context={name:house.envoy,role:house.role};
  const stance=s.flags.houseStances?.[id];
  if (stance) return {text:`${house.envoy} recolhe os papéis do Conselho. «${house.name} ${stanceLabels[stance]}. A Coroa decide quando ouvir o reino inteiro.»`,choices:[],context};
  return {text:councilLeans[id],choices:[],context};
}
