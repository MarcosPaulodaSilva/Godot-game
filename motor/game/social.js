import { houses } from "./houses.js";
import { dayAt } from "./clock.js";
import people from "./data/social.json" with {type:"json"};

const villageIds=["konrad","brunna","elsbeth","gerda","otto","henning","eliza"];
const dayFor=s=>dayAt(s.seconds);
export const socialRegion=zone=>zone==="village"||zone==="crypt"?"village":"city";
const homeRegion=id=>villageIds.includes(id)?"village":"city";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dialog=(text,options=[])=>({text,choices:options.map(([id,label])=>({id,label}))});
const cases={
  village_crate:{owner:"otto",region:"village",item:"red_tonic",label:"Reserva da estalagem",cost:14},
  market_crate:{owner:"mathilde",region:"city",item:"red_tonic",label:"Reserva dos carregadores",cost:14}
};
const jobs={
  village_delivery:{scene:"Na caixa há um cesto de caldo coberto com um pano. Fale com Eliza antes de levá-lo a Otto.",giver:"eliza",site:"supply_crate",receiver:"otto",label:"Cesto para a estalagem",
    pickupLocation:"perto do poço da praça de Grünwald",
    offer:"O cesto de caldo ficou perto do poço. Leve ao Otto antes que esfrie. Ele sabe quem ainda não comeu.",
    pickup:"Um pano dobrado protege os potes no cesto.",
    followup:"Otto separou uma tigela para quem voltava tarde da lavoura. Depois me trouxe o cesto vazio.",
    lateFollowup:"Otto teve de aquecer o caldo de novo. Na próxima, me dê um toque cedo se o caminho atrasar.",
    delivered:"Otto põe o cesto sobre o balcão e cobre os potes até a próxima refeição.",pay:8},
  village_tools:{scene:"Henning separou estas tenazes para a forja de Brunna. Pergunte a ele se precisa de ajuda com a entrega.",giver:"henning",site:"forge_tools",receiver:"brunna",label:"Tenazes para a forja",
    pickupLocation:"junto à bigorna da forja de Grünwald",
    offer:"Deixei as tenazes ao pé da bigorna. Brunna ficou esperando a ferramenta boa para fechar uma ferradura.",
    pickup:"Você encontra as tenazes pesadas junto à bigorna.",
    followup:"A Brunna fechou a ferradura e guardou as tenazes no cavalete. Agora já sei onde buscar quando ela pedir.",
    lateFollowup:"A ferradura teve de esperar a forja esquentar outra vez. Pelo menos a ferramenta voltou inteira.",
    delivered:"Brunna testa a folga da tenaz e volta para a bancada. Agora consegue fechar a ferradura.",pay:9},
  city_slip:{scene:"O comprovante da feira está em nome de Signe. Fale com Rikard antes de retirar o papel.",giver:"rikard",site:"market_manifest",receiver:"signe",label:"Comprovante da feira",
    pickupLocation:"em frente ao armazém de Vadronia, junto ao pátio de cargas",
    offer:"Deixei um comprovante em frente ao armazém, junto ao pátio de cargas. A Signe precisa do papel para conferir os pesos.",
    pickup:"Você recolhe o comprovante. Os números a lápis ainda estão legíveis.",
    followup:"Signe juntou o comprovante ao livro da feira. Agora já posso conferir o peso pela cópia da Guilda.",
    lateFollowup:"Signe teve de reabrir a conta da feira para juntar o comprovante. Na próxima, me avise antes que ela feche o livro.",
    delivered:"Signe fecha a conta da feira e põe o comprovante junto às outras entregas.",pay:10}
};
const cryptReactions={
  konrad:"Você encontrou a saída depois de passar pelo Guardião. Se for descer de novo, me diga por onde voltou. Quero saber para onde mandar alguém se você se atrasar.",
  brunna:"Traga de volta as peças que racharem lá embaixo. O lugar da fratura me diz se foi o golpe ou se o ferro já saiu ruim da forja.",
  elsbeth:"Agora sei que alguém consegue voltar lá de baixo. Quero saber quanto tempo levou, para calcular quando a gente ainda pode mandar socorro.",
  otto:"A notícia chegou antes de você. O último viajante que me falou daquele arco ficou sentado aqui até criar coragem de voltar pela estrada.",
  gerda:"Você jura que havia sinais também do lado de dentro? Vou levar uma cópia da pedra da margem à estalagem. Podemos comparar as duas."
};

export function socialState(campaign) {
  return campaign.social??={debts:{},favors:{},incidents:[],property:{},jobs:{},lastDay:0};
}

function history(s,region,person,amount,reason) {
  const t=socialState(s.campaign);
  t.incidents.push({day:dayFor(s),region,person,amount,reason});
  if (t.incidents.length>24) t.incidents.shift();
}
function debt(s,key,person,amount,reason) {
  const t=socialState(s.campaign);
  if (t.debts[key]) return;
  const region=homeRegion(person);
  t.debts[key]={person,region,amount,reason};
  history(s,region,person,-amount,reason);
}
function repair(s,key,reason) {
  const t=socialState(s.campaign);
  const issue=t.debts[key];
  if (!issue) return false;
  delete t.debts[key];
  history(s,issue.region,issue.person,issue.amount,reason);
  return true;
}
export function recordMissedUrgent(s,need,title) {
  const id=need==="medicine"?"elsbeth":need==="security"?"konrad":"otto";
  const key=id==="otto"?`urgent:${id}:${need}`:`urgent:${id}`;
  debt(s,key,id,1,`Pedido urgente deixado sem resposta · ${title}`);
}
export function regionalAdjustment(campaign,region) {
  const t=campaign.social;
  if (!t) return 0;
  const lost=Object.values(t.debts).filter(d=>d.region===region).reduce((n,d)=>n+d.amount,0);
  return clamp(t.favors[region]??0,0,4)-Math.min(8,lost);
}
export function personalAdjustment(campaign,id) {
  return -Object.values(campaign.social?.debts??{}).filter(d=>d.person===id).reduce((n,d)=>n+d.amount,0);
}
const label=id=>people[id]?.name??id;
// How a region speaks of the player, from the same fame the journal shows.
export const fameTier=n=>n<0?"Malvisto":n<2?"Forasteiro":n<5?"Conhecido":n<8?"Bem-visto":"Protetor";
export const personName=id=>people[id]?.name;

export function recordCareMemory(s,id) {
  const memories=socialState(s.campaign).careMemories??={};
  memories[id]={day:dayFor(s)};
}

// Who speaks for each village reserve when it runs low or is well stocked.
const reserveTalk={
  konrad:["security","A estrada anda movimentada demais à noite. Sem reforço na paliçada, as sombras chegam perto das portas. Um pedido no quadro de Otto já ajudaria.",
    "As noites andam mais calmas. A paliçada segura o que eu não consigo ver."],
  brunna:["security","Deixei as ferramentas pesadas perto da porta da forja. Com a estrada desse jeito, prefiro ter alguma coisa à mão.",null],
  otto:["supplies","A despensa está mais vazia do que eu gostaria. Se encontrar peles na estrada, a estalagem troca por farinha.",
    "A despensa está cheia. Pela primeira vez em meses, consigo guardar alguma coisa para o inverno."],
  eliza:["supplies","Estamos colhendo antes da hora. A despensa de Otto não aguenta esperar.",null],
  elsbeth:["medicine","Estou economizando cada frasco e pano limpo. Folha-prata me ajudaria mais do que moedas agora.",
    "O posto está bem abastecido. Se alguém se ferir, temos com que tratar."],
  gerda:["morale","O pessoal anda calado na reunião. Quando a vila desanima, até a vala fica por limpar.",
    "Ontem ficaram conversando depois da reunião até Konrad mandar todo mundo para casa. Fazia tempo."],
  henning:["morale","Ninguém vem buscar ferramenta emprestada. Gente desanimada não começa conserto.",null]
};
function reserveNews(s,id) {
  const talk=reserveTalk[id],metrics=s.campaign.civic?.metrics;
  if (!talk || !metrics || s.zone!=="village") return null;
  const [key,low,high]=talk;
  return metrics[key]<48?low:metrics[key]>=80?high:null;
}

function nightReaction(id,night) {
  const wounded=night.wounded?.map(label).join(", ");
  if (id==="konrad" && night.absent) return night.guard
    ?"Fiz a ronda inteira, mas a paliçada não aguentou a pressão. Uma sombra chegou ao poço antes que eu fechasse o acesso."
    :"Enquanto eu estava fora, a vila ficou só com a paliçada. Uma sombra chegou à praça. Quando eu sair com você, a cerca precisa estar firme.";
  if (id==="konrad") {
    if (night.breaches) return night.defeated
      ?"Você derrubou algumas sombras naquela ronda, mas outras chegaram à praça. Encontrei marcas junto ao poço."
      :"Uma sombra chegou à praça. Encontrei marcas junto ao poço.";
    if (!night.defeated && wounded) return "A praça ficou protegida, mas houve um ataque no caminho de casa. Elsbeth sabe quem se feriu.";
    return "Você enfrentou as sombras e nenhuma chegou à praça. Os moradores voltaram ao trabalho mais tranquilos.";
  }
  if (id==="elsbeth" && night.wounded?.includes(id))
    return "Uma sombra me alcançou no caminho de casa. Depois disso, deixei uma lamparina acesa na entrada.";
  if (id==="elsbeth" && wounded) return `Depois da incursão, precisei atender ${wounded}. No escuro, a última parte do caminho de volta costuma ser a pior.`;
  if (id==="elsbeth") return night.breaches
    ?"Depois que as sombras chegaram à praça, deixei panos e remédios junto à porta do posto. Quem precisar pode me procurar."
    :"A praça ficou livre das sombras. Depois da sua ronda, o pessoal já se sente à vontade para se reunir de novo.";
  return null;
}

export function socialPrice(s,npc) {
  const fame=s.journal().fame[homeRegion(npc)];
  return 1-clamp(fame*.03,-.15,.15);
}

function standing(s,id,fame=s.journal().fame) {
  const local=fame[homeRegion(id)];
  const personal=personalAdjustment(s.campaign,id);
  const {flags,quests}=s.campaign;
  if (id==="konrad" && personal<0) return "wary";
  if (id==="konrad" && flags.konradDuty!=null) return "trusted";
  if (id==="nicasia") {
    if (personal<=-2) return "wary";
    if (quests.confidence==="done" || flags.nicasiaMargin || flags.ending) return "trusted";
    return local<=-2?"wary":"neutral";
  }
  if (personal<=-2 || local<=-2) return "wary";
  if (personal>=0 && local>=5) return "trusted";
  return "neutral";
}
const toneFor=state=>state==="wary"?"Desconfiança":state==="trusted"?"Confiança":"Cordialidade";

export function socialGreeting(s,id,actor) {
  const profile=people[id];
  if (!profile) return null;
  const state=standing(s,id);
  const tone=toneFor(state);
  const text=state!=="neutral"?profile[state]:
    actor.activity==="na reunião"?profile.evening:s.localWeather==="chuva"?profile.rain:profile.work;
  return {name:profile.name,role:profile.role,tone,text};
}

export function advanceSocial(s) {
  const t=socialState(s.campaign),day=dayFor(s);
  if (t.lastDay===day) return;
  t.lastDay=day;
  for (const [id,record] of Object.entries(t.jobs)) {
    if (record.status==="promised" && record.day<day) {
      record.status="late";
      debt(s,`job:${id}`,jobs[id].giver,1,`Prazo perdido: ${jobs[id].label}`);
    }
  }
}

export function socialOptions(s,id) {
  if (!Object.hasOwn(people,id)) return [];
  const t=socialState(s.campaign),profile=people[id];
  const list=[["social:news","Perguntar como vão as coisas"],...profile.referrals.map(([target,title])=>[`social:ask:${target}`,title])];
  if (s.zone==="village" && s.campaign.civic?.lastNight && ["konrad","elsbeth"].includes(id))
    list.unshift(["social:watch","Falar sobre a última incursão"]);
  if (t.careMemories?.[id]) list.unshift(["social:care","Perguntar pelo ferimento"]);
  if (s.campaign.flags.guardian && Object.hasOwn(cryptReactions,id))
    list.push(["social:crypt","Falar sobre a vitória na cripta"]);
  for (const [key,issue] of Object.entries(t.debts))
    if (issue.person===id) list.push([`social:repair:${key}`,"Conversar sobre: "+issue.reason]);
  for (const [key,job] of Object.entries(jobs)) {
    const record=t.jobs[key];
    if (job.giver===id && !record) list.push([`social:job:${key}`,"Oferecer ajuda · "+job.label]);
    if (job.giver===id && record?.status==="done")
      list.push([`social:followup:${key}`,"Perguntar como ficou a entrega"]);
    if (job.giver===id && ["promised","late"].includes(record?.status))
      list.unshift([`social:release:${key}`,"Avisar que não pode fazer a entrega"]);
    if (job.receiver===id && record?.carrying && ["promised","late"].includes(record.status))
      list.push([`social:deliver:${key}`,"Entregar · "+job.label]);
  }
  return list.map(([id,label])=>({id,label}));
}

export function socialAction(s,id,choice) {
  const t=socialState(s.campaign);
  if (Object.hasOwn(cases,id)) {
    const c=cases[id],taken=t.property[id];
    if (taken) return dialog(taken==="returned"?"As reservas foram acertadas com o responsável.":"A caixa está vazia até o responsável repor o estoque.");
    if (choice==="take") {
      t.property[id]="taken";
      s.campaign.bag[c.item]=(s.campaign.bag[c.item]??0)+1;
      debt(s,`property:${id}`,c.owner,2,`Retirada sem permissão: ${c.label}`);
      return dialog(`${label(c.owner)} anotou a retirada. A reputação local caiu em 2. Devolva o tônico ou pague a reposição.`);
    }
    return dialog(`${c.label}. O tônico está separado para quem trabalha aqui. Peça ajuda a ${label(c.owner)} ou compre suas próprias provisões.`,[["take","Retirar sem permissão · −2 de reputação"]]);
  }
  const site=Object.entries(jobs).find(([,job])=>job.site===id);
  if (site) {
    const [key,job]=site,record=t.jobs[key];
    if (record?.status==="done") return dialog(personName(job.receiver)+" já recebeu a entrega.");
    if (!record || !["promised","late"].includes(record.status)) return dialog(job.scene);
    const destination="Entregue a "+personName(job.receiver)+(record.status==="late"?". Mesmo com o atraso, a entrega ainda é útil.":" antes do amanhecer.");
    if (choice==="collect") record.carrying=true;
    return dialog((record.carrying?job.label+" em mãos. ":job.pickup+" ")+destination,
      record.carrying?[]:[["collect","Recolher para a entrega"]]);
  }
  const profile=people[id];
  if (!profile || typeof choice!=="string" || !choice.startsWith("social:")) return null;
  const [,action,subject,...parts]=choice.split(":");
  const key=[subject,...parts].join(":");
  if (action==="care" && t.careMemories?.[id]) {
    return dialog(s.campaign.civic?.injuries[id]
      ?"Seu cuidado ajudou. Vou poupar o ferimento mais um pouco antes de voltar ao trabalho."
      :"Já consigo voltar ao serviço. Agradeço a ajuda com o tratamento.");
  }
  if (action==="watch" && s.zone==="village" && s.campaign.civic?.lastNight) {
    const reaction=nightReaction(id,s.campaign.civic.lastNight);
    if (reaction) return dialog(reaction);
  }
  if (action==="crypt" && s.campaign.flags.guardian && Object.hasOwn(cryptReactions,id))
    return dialog(cryptReactions[id]);
  if (action==="news") {
    const flags=s.campaign.flags;
    const finished=s.campaign.quests;
    if (id==="nicasia" && flags.ending==="casamento")
      return dialog("Reservei a manhã para voltarmos à travessia. Quero ouvir quem a usa, antes de deixarmos o Arquivo chamar a obra de concluída.");
    if (id==="nicasia" && flags.ending==="amizade")
      return dialog("Ainda quero sua opinião sobre os relatos. Se discordarmos, faça como fez na margem: mostre o que viu.");
    if (id==="brunna" && finished.delivery==="done")
      return dialog("A primeira remessa entrou inteira. Pedi a Otto que anote se a próxima chega no mesmo dia. Uma boa viagem ainda não faz uma rota.");
    if (id==="gerda" && finished.inspect==="done")
      return dialog(flags.work==="abrigo"?"Vi duas pessoas pararem no banco sem ficar no caminho das rodas. Pode escrever isso no relatório.":"Da minha porta já dá para ver o trecho que a lanterna cobre. A sombra das estacas ficou para o lado de fora da passagem.");
    if (id==="beatrice" && finished.council==="done")
      return dialog("Recebi o relatório da travessia. Vou mandar uma cópia de volta à vila para que os moradores possam conferir o que assinamos.");
    const latest=[...t.incidents].reverse().find(i=>i.region===homeRegion(id) && i.day>=dayFor(s)-1 && i.amount<0 && Object.values(t.debts).some(d=>d.reason===i.reason&&d.person===i.person));
    if (latest && standing(s,id)==="wary") return dialog(profile.wary+" Ainda falta resolver: "+latest.reason+".");
    const wounded=s.campaign.civic?.injuries;
    if (s.zone==="village" && id!=="elsbeth" && Object.keys(wounded??{}).length)
      return dialog("Tem gente em recuperação. Elsbeth sabe quem precisa de ajuda e o que ainda falta no posto.");
    return dialog(reserveNews(s,id) ?? profile.news);
  }
  if (action==="ask" || action==="locate") {
    const ref=profile.referrals.find(([target])=>target===subject);
    if (!ref) return null;
    if (action==="locate") {
      s.campaign.trackedResident=subject;
      return dialog(`${label(subject)} está indicado em ESC → Mapa.`);
    }
    const options=[[`social:locate:${subject}`,`Marcar ${label(subject)} no mapa`]];
    if (subject==="nicasia" && s.residentDefinitions("village").nicasia) {
      return dialog("Nicasia está em Grünwald. Durante o dia, costuma trabalhar na margem e ouvir quem passa pela estalagem.",options);
    }
    const target=s.residents[subject];
    const extra=target?.inside?" Já se recolheu ou está em recuperação.":target?.activity?` Agora está ${target.activity}.`:"";
    return dialog(ref[2]+extra,options);
  }
  if (action==="job" || action==="promise") {
    const job=jobs[subject];
    if (!Object.hasOwn(jobs,subject) || job.giver!==id || t.jobs[subject]) return dialog("Esse trabalho já tem um responsável.");
    if (action==="job") return dialog(job.offer,[["social:promise:"+subject,"Assumir a entrega até o próximo amanhecer"]]);
    t.jobs[subject]={day:dayFor(s),status:"promised",carrying:false};
    return dialog("Combinado. O mapa indica onde recolher o material e, depois, quem deve recebê-lo. Se não puder terminar, venha me avisar.");
  }
  if (action==="release" || action==="confirm_release") {
    const job=Object.hasOwn(jobs,subject)?jobs[subject]:null, record=t.jobs[subject];
    if (job?.giver!==id || !["promised","late"].includes(record?.status))
      return dialog("Você não tem essa entrega pendente comigo.");
    const late=record.status==="late";
    if (action==="release") {
      const material=record.carrying?"Deixe o material comigo. ":"";
      const reply=late?"Eu estava contando com você. Se deixar o trabalho agora, posso pedir ajuda a outra pessoa."
        :"Obrigado por avisar. Ainda posso pedir ajuda a outra pessoa.";
      return dialog(material+reply,[[`social:confirm_release:${subject}`,"Desistir da entrega sem receber pagamento"]]);
    }
    delete t.jobs[subject];
    if (late) repair(s,`job:${subject}`,"Atraso acertado em conversa com "+label(id));
    return dialog(late?"O atraso está acertado. Vou cuidar da entrega daqui em diante.":"Combinado. Vou cuidar da entrega daqui em diante.");
  }
  if (action==="followup") {
    const job=Object.hasOwn(jobs,subject)?jobs[subject]:null;
    const record=t.jobs[subject];
    if (job?.giver!==id || record?.status!=="done") return null;
    return dialog(record.late?job.lateFollowup:job.followup);
  }
  if (action==="deliver") {
    const job=jobs[subject], record=t.jobs[subject];
    if (!Object.hasOwn(jobs,subject) || job.receiver!==id || !record?.carrying || !["promised","late"].includes(record.status))
      return dialog("A entrega ainda não chegou.");
    const late=record.status==="late";
    Object.assign(record,{status:"done",carrying:false,late});
    if (late) repair(s,`job:${subject}`,"Entrega atrasada acertada");
    const region=homeRegion(id);
    if (!late && (t.favors[region]??0)<4) {
      t.favors[region]=(t.favors[region]??0)+1;
      history(s,region,id,1,job.label+" entregue no prazo");
    }
    s.campaign.coins+=job.pay;
    return dialog(job.delivered+(late?" O atraso foi acertado.":" O trabalho melhora sua reputação local."));
  }
  if (["repair","return","pay","ack"].includes(action)) {
    const issue=t.debts[key];
    if (!issue || issue.person!==id) return dialog("Esse assunto já está resolvido.");
    if (subject==="property") {
      const property=parts[0], c=cases[property];
      if (action==="repair") return dialog("A reserva tinha dono. Devolva o tônico ou acerte o preço da reposição.",
        [[`social:return:${key}`,"Devolver um tônico"],[`social:pay:${key}`,`Pagar ${c.cost} coroas`]]);
      if (action==="return" && (s.campaign.bag[c.item]??0)>0) s.campaign.bag[c.item]--;
      else if (action==="pay" && s.campaign.coins>=c.cost) s.campaign.coins-=c.cost;
      else return dialog("Ainda falta o tônico ou o dinheiro da reposição.");
      t.property[property]="returned";
      repair(s,key,"Reserva reposta");
      return dialog("A reserva foi acertada. O prejuízo deixou de pesar na reputação.");
    }
    if (subject==="job") return dialog("A entrega ainda é útil. Leve o material ao destino ou me avise se precisar desistir.",
      [[`social:release:${parts[0]}`,"Avisar que não pode fazer a entrega"]]);
    if (action==="ack") {
      repair(s,key,"Compromisso urgente reconhecido em conversa");
      return dialog("O pedido antigo já passou. Obrigado por vir explicar. Se houver outro alerta, fale com a pessoa que está esperando.");
    }
    return dialog("Eu estava esperando uma resposta. Se não puder atender um pedido, avise quem ficou contando com ele.",[[`social:ack:${key}`,"Assumir o atraso e pedir desculpas"]]);
  }
  return null;
}

export function socialView(s,fame=s.journal().fame) {
  const t=socialState(s.campaign);
  const memories=Object.entries(t.careMemories??{}).map(([id,care])=>({
    day:care.day,text:`Você ajudou no tratamento de ${label(id)}.`
  }));
  const night=s.campaign.civic?.lastNight;
  if (night) {
    const defense=night.absent
      ?night.guard?"Na sua ausência, sombras passaram pela ronda de Konrad e chegaram à praça.":"Com Konrad fora da ronda, sombras chegaram à praça de Grünwald."
      :night.breaches
      ?night.defeated?"Você enfrentou as sombras, mas algumas chegaram à praça.":"Sombras chegaram à praça de Grünwald."
      :night.defeated?"Você enfrentou as sombras. A praça ficou protegida e o ânimo da vila melhorou.":"";
    const wounded=night.wounded?.map(label).join(", ");
    const injuries=wounded?`As sombras feriram ${wounded} durante a retirada para casa.`:"";
    memories.push({day:night.day,text:[defense,injuries].filter(Boolean).join(" ")});
  }
  const residents=[];
  for (const [id,actor] of Object.entries(s.residents)) {
    const activity=actor.covered && actor.activity==="na reunião"?"na reunião sob a cobertura":actor.activity;
    if (Object.hasOwn(people,id)) {
      const {name,role}=people[id];
      residents.push({id,name,role,tone:toneFor(standing(s,id,fame)),activity});
    } else if (Object.hasOwn(houses,id)) {
      const {envoy:name,role}=houses[id];
      const flags=s.campaign.flags;
      const tone=flags.housePledge?.id===id?"Apoio firmado":flags.houseBriefs?.[id]?"Proposta registrada":"Em serviço";
      residents.push({id,name,role,tone,activity});
    }
  }
  return {
    residents,memories:memories.sort((a,b)=>b.day-a.day),
    region:socialRegion(s.zone),adjustment:regionalAdjustment(s.campaign,socialRegion(s.zone)),
    history:[...t.incidents].reverse(),
    jobs:Object.entries(t.jobs).map(([id,record])=>{
      const job=jobs[id];
      const district=homeRegion(job.receiver)==="village"?"Grünwald":"Vadronia";
      const next=record.carrying?`Leve a encomenda até ${label(job.receiver)} em ${district}.`:
        `Recolha a encomenda ${job.pickupLocation}.`;
      return {id,title:job.label,...record,
        target:record.carrying?job.receiver:job.site,
        next:record.status==="done"?null:next};
    })
  };
}
