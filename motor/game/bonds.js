import { personalAdjustment } from "./social.js";

const option=(id,label)=>({id,label});
const say=(text,choices=[])=>({text,choices});
const knowsNicasia=quests=>quests.field_review==="done" || quests.work==="done";
const canTalkAboutPace=({quests,flags})=>quests.ending==="done" && !!flags.nicasiaMargin && flags.ending!=="casamento";
const canShareTea=({quests,flags})=>quests.after_council==="done" && flags.nicasiaPace==="aproximar" && flags.ending!=="casamento";
const nicasiaPaces={
  aproximar:{label:"Gostaria de te conhecer melhor, aos poucos",status:"Conhecendo-se melhor",
    detail:"Vocês combinaram dividir conversas fora do trabalho.",
    reply:"Nicasia deixa a pasta de lado. «Eu também gostaria. Podemos começar com um chá em algum dia em que nenhum de nós venha entregar papel.»"},
  amizade:{label:"Quero que a gente siga como amigos",status:"Amizade",
    detail:"Vocês escolheram a amizade e continuam a conversar.",
    reply:"Nicasia sorri. «Quero isso também. Um amigo pode bater à porta só para conversar. Volte mesmo quando não tiver notícia da estrada.»"},
  tempo:{label:"Prefiro deixar essa conversa para depois",status:"Tempo para conversar",
    detail:"Nicasia respeita o ritmo combinado.",
    reply:"Nicasia assente. «Tudo bem. Podemos voltar ao assunto quando os dois tiverem vontade. Amanhã eu ainda vou querer saber como está a margem.»"}
};

export function canRecruitKonrad(campaign,fame) {
  const {quests,flags}=campaign;
  return quests.road==="done" && (flags.konradHp??1)>0 &&
    (flags.konradDuty!=null || fame>=3 && personalAdjustment(campaign,"konrad")>=0);
}

export function bondOptions(campaign,id) {
  const {quests}=campaign;
  if (id==="konrad" && quests.road==="done") return [option("bond:watch","Conversar sobre a ronda")];
  if (id==="nicasia" && knowsNicasia(quests)) {
    const options=[option("bond:margin","Perguntar como ela está")];
    if (canTalkAboutPace(campaign)) options.push(option("bond:pace","Conversar sobre o ritmo de vocês"));
    if (canShareTea(campaign)) options.push(option("bond:tea","Dividir um chá fora do trabalho"));
    return options;
  }
  return [];
}

function konradBond(campaign,choice) {
  const {flags}=campaign;
  if (choice==="bond:signal" && !flags.konradSignal && personalAdjustment(campaign,"konrad")>=0) {
    flags.konradSignal=true;
    return say("Konrad bate duas vezes no aro do escudo. «Dois toques e a gente recua para o último trecho livre. Nem toda briga precisa terminar onde começou.»");
  }
  if (choice!=="bond:watch") return null;
  if (personalAdjustment(campaign,"konrad")<0)
    return say("Konrad deixa a escala aberta. «Ainda preciso falar com você sobre aquele compromisso. Resolvido isso, podemos combinar a próxima ronda.»");
  const choices=flags.konradSignal?[]:[option("bond:signal","Combinar um sinal para recuar")];
  if (flags.konradTreated) {
    const next=flags.konradSignal?"Se um de nós se ferir de novo, dois toques no escudo bastam.":
      "Antes da próxima ronda, vamos combinar um sinal para sair juntos.";
    return say(`Konrad ajeita a correia do escudo. «Eu ia tentar andar com o corte aberto. Foi bom você ter visto antes de mim. ${next}»`,choices);
  }
  if (flags.konradCovered) return say("Konrad observa a estrada. «Na última luta você me deu espaço para fechar a passagem. Da próxima vez, eu aviso quando precisar que recue comigo.»",
    choices);
  if (flags.konradSignal) return say("Konrad toca o aro uma vez para chamar sua atenção. «A gente combinou dois toques para recuar. Na estrada, isso já me poupa de gritar.»");
  return say("Konrad desenrola a escala. «Desde que a estrada reabriu, ninguém deveria cobrir o trecho baixo sozinho. Posso mostrar como a gente avisa quando é hora de sair.»",
    choices);
}

function nicasiaBond(campaign,choice) {
  const {flags}=campaign;
  if (choice==="bond:tea" && canShareTea(campaign)) {
    if (flags.nicasiaTea)
      return say("Nicasia afasta uma pilha para abrir espaço. «Eu gostei daquele chá. Me conta como foi seu dia antes que eu volte a perguntar da estrada.»");
    flags.nicasiaTea=true;
    return say("Nicasia serve duas xícaras e deixa os papéis fechados. «Na margem, eu tinha sempre uma pergunta pronta. Hoje eu queria só ouvir. Tem alguma coisa de que você sente falta desde que chegou aqui?» Ela também conta do que sente falta. Quando o chá esfria, vocês combinam repetir a pausa outro dia.");
  }
  if (canTalkAboutPace(campaign)) {
    if (choice==="bond:pace") return say("Nicasia fecha o caderno. «Foi bom conversar naquele dia. Queria saber como você se sente quando a gente se encontra fora do trabalho.»",
      Object.entries(nicasiaPaces).map(([id,pace])=>option(`bond:${id}`,pace.label)));
    const pace=choice.slice("bond:".length);
    if (Object.hasOwn(nicasiaPaces,pace)) {
      flags.nicasiaPace=pace;
      return say(nicasiaPaces[pace].reply);
    }
  }
  if (!flags.nicasiaMargin && ["bond:listen","bond:quiet"].includes(choice)) {
    flags.nicasiaMargin=choice==="bond:listen"?"ouviu":"respeitou";
    return say(choice==="bond:listen"
      ? "Nicasia fecha o estojo. «Hoje eu ouvi gente demais pedir que eu decida por ela. Obrigada por ficar um pouco e me deixar terminar a frase.»"
      : "Nicasia encosta a régua no caderno. «Um pouco de silêncio me faria bem. Obrigada por perguntar antes.»");
  }
  if (choice!=="bond:margin") return null;
  if (flags.ending==="casamento") return say("Nicasia separa o caderno de casa do caderno da Guilda. «Reservei a manhã para a margem. Depois eu quero te contar do resto, sem relatório pelo meio.»");
  if (flags.nicasiaMargin) return say(flags.nicasiaMargin==="ouviu"
    ? "Nicasia sorri quando vê você. «Depois daquela conversa, pedi que duas testemunhas lessem a própria folha. Uma me corrigiu. Foi bom ter deixado.»"
    : "Nicasia aponta para o banco. «Voltei aqui sozinha e consegui ouvir a água sem ter de anotá-la. Hoje consigo falar um pouco.»");
  return say("Nicasia fecha a pasta. «Está todo mundo me perguntando pelo relatório. Você quer sentar um instante antes de eu voltar a ele?»",
    [option("bond:listen","Sentar e ouvir o que ela quiser contar"),option("bond:quiet","Deixar que ela descanse em silêncio")]);
}

export function bondAction(campaign,id,choice) {
  if (typeof choice!=="string" || !choice.startsWith("bond:")) return null;
  if (id==="konrad" && campaign.quests.road==="done") return konradBond(campaign,choice);
  if (id==="nicasia" && knowsNicasia(campaign.quests)) return nicasiaBond(campaign,choice);
  return null;
}

export function bondView(campaign,fame,nicasiaInVillage) {
  const {quests,flags}=campaign;
  let konrad="Conhecendo você", konradNote="Ele quer notícias concretas sobre a estrada de Grünwald.";
  if (personalAdjustment(campaign,"konrad")<0) {
    konrad="Compromisso pendente";konradNote="Converse com Konrad sobre o pedido que ficou sem resposta.";
  } else if (flags.konradTreated || flags.konradCovered) {
    konrad="Confiança em combate";konradNote=flags.konradTreated?"Ele lembra que você cuidou do ferimento.":"Ele lembra de ter coberto você em combate.";
  } else if (flags.konradDuty!=null) {
    konrad="Companheiro de ronda";konradNote="Vocês já combinaram como dividir a vigia.";
  } else if (canRecruitKonrad(campaign,fame)) {
    konrad="Pronto para patrulhar junto";konradNote="A estrada está segura e os moradores reconhecem sua ajuda.";
  } else if (quests.road==="done") {
    konrad="Reconhece sua ajuda";konradNote="Chegue a 3 de fama em Grünwald para convidá-lo.";
  }
  if (flags.konradDuty==="follow" && flags.konradHp!==0)
    konradNote+=" Enquanto ele acompanha você, a ronda noturna de Grünwald fica sem ele.";
  if (flags.konradSignal && personalAdjustment(campaign,"konrad")>=0)
    konradNote+=" Dois toques no escudo são o sinal combinado de recuo.";

  let nicasia="Trabalho no Arquivo", nicasiaNote="Ela separa os relatos à medida que chegam ao castelo.";
  const pace=Object.hasOwn(nicasiaPaces,flags.nicasiaPace)?nicasiaPaces[flags.nicasiaPace]:null;
  if (flags.ending==="casamento") {
    nicasia="Casados";nicasiaNote="A travessia ainda faz parte do trabalho dela.";
  } else if (pace) {
    nicasia=pace.status;
    nicasiaNote=flags.nicasiaPace==="aproximar" && flags.nicasiaTea?"Vocês começaram a dividir um tempo juntos fora dos relatórios.":pace.detail;
  } else if (flags.ending==="amizade" || flags.endingDeferred || flags.betrothed) {
    nicasia=flags.ending==="amizade"?"Amizade":"Tempo para conversar";
    nicasiaNote=flags.ending==="amizade"?"Vocês continuam a conversar depois da conferência.":
      "A conversa pessoal pode esperar. O registro da travessia segue no Arquivo.";
  } else if (quests.confidence==="done" || flags.nicasiaMargin) {
    nicasia="Confiança conquistada";
    nicasiaNote=flags.nicasiaMargin?"Ela lembra da conversa fora do trabalho.":"Vocês decidiram juntos como proteger as testemunhas.";
  } else if (quests.survey==="done") {
    nicasia="Trabalho em conjunto";nicasiaNote="A investigação da cheia aproximou vocês.";
  }
  const location=nicasiaInVillage?"Grünwald, entre a margem e a vila":"Arquivo em Vadronia";
  return [
    {id:"konrad",name:"Konrad",status:konrad,detail:konradNote},
    {id:"nicasia",name:"Nicasia",status:nicasia,detail:nicasiaNote,location}
  ];
}
