import { personalAdjustment } from "./social.js";

const option=(id,label)=>({id,label});
const say=(text,choices=[])=>({text,choices});

export function canRecruitKonrad(campaign,fame) {
  const {quests,flags}=campaign;
  return quests.road==="done" && (flags.konradHp??1)>0 &&
    (flags.konradDuty!=null || fame>=3 && personalAdjustment(campaign,"konrad")>=0);
}

export function bondOptions({quests},id) {
  if (id==="konrad" && quests.road==="done") return [option("bond:watch","Conversar sobre a ronda")];
  if (id==="nicasia" && quests.field_review==="done") return [option("bond:margin","Perguntar como ela está")];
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
  if (!flags.nicasiaMargin && ["bond:listen","bond:quiet"].includes(choice)) {
    flags.nicasiaMargin=choice==="bond:listen"?"ouviu":"respeitou";
    return say(choice==="bond:listen"
      ? "Nicasia fecha o estojo. «Hoje eu ouvi gente demais pedir que eu decida por ela. Obrigada por ficar um pouco e me deixar terminar a frase.»"
      : "Nicasia encosta a régua no caderno. «Um pouco de silêncio me faria bem. Obrigada por perguntar antes.»");
  }
  if (choice!=="bond:margin") return null;
  if (flags.ending==="casamento") return say("Nicasia separa o caderno de casa do caderno da Guilda. «Reservei a manhã para a margem. Depois eu quero te contar do resto, sem relatório pelo meio.»");
  if (flags.ending==="amizade") return say("Nicasia abre espaço à mesa. «Pode voltar mesmo quando não vier com notícia. É bom ter alguém com quem eu possa discordar e ainda dividir um chá.»");
  if (flags.endingDeferred) return say("Nicasia abre o caderno de trabalho. «O tempo que você pediu está combinado. Hoje podemos só falar da travessia.»");
  if (flags.nicasiaMargin) return say(flags.nicasiaMargin==="ouviu"
    ? "Nicasia sorri quando vê você. «Depois daquela conversa, pedi que duas testemunhas lessem a própria folha. Uma me corrigiu. Foi bom ter deixado.»"
    : "Nicasia aponta para o banco. «Voltei aqui sozinha e consegui ouvir a água sem ter de anotá-la. Hoje consigo falar um pouco.»");
  return say("Nicasia fecha a pasta. «Está todo mundo me perguntando pelo relatório. Você quer sentar um instante antes de eu voltar a ele?»",
    [option("bond:listen","Sentar e ouvir o que ela quiser contar"),option("bond:quiet","Deixar que ela descanse em silêncio")]);
}

export function bondAction(campaign,id,choice) {
  if (typeof choice!=="string" || !choice.startsWith("bond:")) return null;
  if (id==="konrad" && campaign.quests.road==="done") return konradBond(campaign,choice);
  if (id==="nicasia" && campaign.quests.field_review==="done") return nicasiaBond(campaign,choice);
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
  if (flags.ending || flags.betrothed || flags.endingDeferred) {
    nicasia=flags.ending==="casamento"?"Casados":flags.ending==="amizade"?"Amizade":
      flags.betrothed?"Noivado":"Resposta em aberto";
    nicasiaNote=flags.ending==="casamento"?"A travessia ainda faz parte do trabalho dela.":
      flags.ending==="amizade"?"Vocês continuam a conversar depois da conferência.":
      flags.betrothed?"Ela espera os votos na praça de Grünwald.":"Ela respeita o tempo que você pediu.";
  } else if (quests.confidence==="done" || flags.nicasiaMargin) {
    nicasia="Confiança conquistada";
    nicasiaNote=flags.nicasiaMargin?"Ela lembra da conversa fora do trabalho.":"Vocês decidiram juntos como proteger as testemunhas.";
  } else if (quests.survey==="done") {
    nicasia="Trabalho em conjunto";nicasiaNote="A investigação da cheia aproximou vocês.";
  }
  const location=nicasiaInVillage
    ? flags.betrothed?"Praça de Grünwald":"Grünwald, entre a margem e a vila"
    : "Arquivo em Vadronia";
  return [
    {id:"konrad",name:"Konrad",status:konrad,detail:konradNote},
    {id:"nicasia",name:"Nicasia",status:nicasia,detail:nicasiaNote,location}
  ];
}
