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
