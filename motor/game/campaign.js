import { canRecruitKonrad } from "./bonds.js";
import { personalAdjustment, regionalAdjustment } from "./social.js";
import { councilChoices, hearHouse, houseRecord, houses, signPledge } from "./houses.js";
import reference from "./data/reference.json" with {type:"json"};

export const trackableStatuses=["disponível","em andamento","pronta para entregar"];

const define = (id, target, title, detail, ready, reward = {}) =>
  ({ id, target, title, detail, ready, reward });

export const chapters = [
  { title: "Um nome em Grünwald", missions: [
    define("road", "konrad", "A estrada de Grünwald", "Afaste três bandidos e dois lobos.", s => s.kills.bandit >= 3 && s.kills.wolf >= 2, { coins:45, xp:50, item:"leather_torso" }),
    define("herbs", "elsbeth", "Folhas para a curandeira", "Colha três folhas-prata nos canteiros da margem.", s => (s.bag.silverleaf ?? 0) >= 3, { coins:20, xp:30, item:"red_tonic", take:"silverleaf", count:3 }),
    define("forge", "brunna", "Ferro recuperado", "Entregue duas insígnias à ferreira.", s => (s.bag.bandit_token ?? 0) >= 2, { xp:25, item:"iron_sword", take:"bandit_token", count:2 }),
    define("oldstone", "gerda", "Pedra que não tem nome", "Examine a pedra no caminho aberto do ancoradouro e volte a Gerda.", s => s.flags.old_stone, { xp:35, item:"old_amulet" }),
    define("voices", "otto", "Vozes da vila", "Converse com Brunna, Elsbeth e Gerda.", s => ["brunna","elsbeth","gerda"].every(id => s.talked[id]), { coins:25, xp:25 }),
    define("guardian", "guardian", "A cripta do Marco Partido", "Atravesse o portal ao nordeste e derrote o Guardião Sem Nome."),
    define("invitation", "brunna", "Convite dos Morigan", "Com cinco de fama, a estrada segura e o Guardião derrotado, fale com Brunna.")
  ]},
  { title: "A estrada entre dois mundos", missions: [
    define("register","signe","Registro da Guilda","Apresente o convite na Guilda da capital.", null, { xp:10 }),
    define("flour","mathilde","Farinha para a feira","Ouça Mathilde no mercado oeste.", null, { coins:15, xp:15 }),
    define("caravan","rikard","O relato dos condutores","Ouça Rikard no pátio de cargas.", null, { coins:15, xp:15 }),
    define("audience","beatrice","Conferência dos Morigan","Leve os relatos à rainha e escolha uma proposta.", null, { coins:30, xp:25 }),
    define("dispatch","nicasia","Despacho real","Obtenha o selo de Nicasia no Arquivo.", null, { xp:15 }),
    define("release","rikard","Liberar a remessa","Mostre o despacho a Rikard.", null, { coins:20, xp:15 }),
    define("delivery","brunna","A primeira remessa","Retorne a Grünwald e registre a entrega com Brunna.", null, { coins:40, xp:35 })
  ]},
  { title: "A travessia de Nicasia", missions: [
    define("survey","nicasia","A ponte depois da cheia","Converse com Nicasia sobre os relatos que chegaram ao Arquivo.", null, { xp:10 }),
    define("plans","kian","Plantas da travessia","Consulte Kian no salão do castelo.", null, { coins:10, xp:15 }),
    define("flood","gerda","Marcas da cheia","Ouça Gerda em Grünwald.", null, { xp:15 }),
    define("relief","elsbeth","Um lugar para descansar","Pergunte a Elsbeth o que os viajantes precisam.", null, { xp:15 }),
    define("field_review","nicasia","A margem vista de perto","Encontre Nicasia no ancoradouro para confrontar os três relatos.", null, { xp:20 }),
    define("work","brunna","Uma obra para a margem","Escolha entre abrigo e iluminação com Brunna.", null, { xp:15 }),
    define("inspect","crossing","Inspeção da travessia","Confira a obra no caminho do ancoradouro.", null, { coins:25, xp:25 }),
    define("confidence","nicasia","O que ficou sem registro","Conte a Nicasia o que viu na margem antes da conferência.", null, { xp:20 }),
    define("delegations",null,"As propostas das Grandes Casas","No salão, fale com Maren, Tobias e Adela e registre os termos das três casas."),
    define("council","beatrice","A última conferência","Apresente as propostas a Beatrice e assine um termo de apoio para Grünwald.", null, { coins:60, xp:50 }),
    define("ending","nicasia","Uma escolha pessoal","Converse com Nicasia no Arquivo depois da conferência.")
  ]}
];
const villageMissions = chapters[0].missions.slice(0, 5);
const letters = [
  {id:"castle",read:"castleLetterRead",from:"Beatrice Morigan",title:"Convite ao Castelo Morigan",
    available:s=>canInvite(s) || finished(s,"invitation"), completed:s=>finished(s,"invitation"),
    text:"As notícias da estrada e da cripta chegaram ao castelo. Quero ouvir de você o que aconteceu em Grünwald e o que falta para que as carroças voltem a passar em segurança. Brunna recebeu o convite selado. Depois de falar com ela, siga pela Estrada Real a oeste até a Guilda de Vadronia.",
    after:"Apresente o convite na Guilda antes de seguir para o castelo."},
  {id:"archives",read:"archiveLetterRead",from:"Nicasia Morigan",title:"Um recado do Arquivo",
    available:s=>finished(s,"audience"), completed:s=>finished(s,"dispatch"),
    text:"Separei os relatos que Beatrice pediu durante a audiência. Venha ao Arquivo quando puder. Tenho um despacho para a primeira remessa e quero lhe mostrar o que ficou em aberto sobre a ruína.",
    after:"O despacho foi entregue durante a conversa no Arquivo."}
];
const answer = (text, choices = []) => ({ text, choices: choices.map(([id,label]) => ({id,label})) });

export function createCampaign() {
  return { singleDaggers:true, quests:{}, flags:{}, talked:{}, kills:{bandit:0,wolf:0}, bag:{rusty_sword:1,round_shield:1,red_tonic:2}, coins:32, xp:0 };
}
export const chapterNumber = s => s.quests.delivery === "done" ? 3 : s.quests.invitation === "done" ? 2 : 1;
export function regionalFame(s) {
  return {
    village: regionalAdjustment(s,"village") + (s.civic?.reputation??0) + villageMissions.filter(m => s.quests[m.id] === "done").length + (s.flags.guardian ? 2 : 0) + (s.quests.inspect === "done" ? 1 : 0),
    city: regionalAdjustment(s,"city") + ["flour","caravan","audience","release","delivery","council"].filter(id => s.quests[id] === "done").length
  };
}
const finished = (s, id) => s.quests[id] === "done" || id==="delegations" && s.quests.council==="done";
const requirements = {
  flour:["register"], caravan:["register"], audience:["flour","caravan"], dispatch:["audience"],
  release:["dispatch"], delivery:["release"], plans:["survey"], flood:["survey"], relief:["survey"],
  field_review:["plans","flood","relief"], work:["field_review"], inspect:["work"], confidence:["inspect"],
  delegations:["confidence"], council:["delegations"], ending:["council"]
};
export function canInvite(s) {
  return regionalFame(s).village >= 5 && s.flags.guardian && finished(s, "road");
}
function unlocked(s, id) {
  if (id === "invitation") return canInvite(s);
  return (requirements[id] ?? []).every(key => finished(s, key));
}
const missionsById = Object.fromEntries(chapters.flatMap(chapter => chapter.missions).map(m => [m.id, m]));
// Every mission pays its coins and experience once, when it is completed.
function finish(s,id) {
  if (s.quests[id] === "done") return;
  s.quests[id] = "done";
  const reward = missionsById[id]?.reward ?? {};
  s.coins += reward.coins ?? 0;
  s.xp += reward.xp ?? 0;
}
function give(s,id,count=1) { s.bag[id] = (s.bag[id] ?? 0) + count; }

// Where the pieces handed out by recordCampaignEvent come from, shown on the item sheet.
export const itemDrops = {
  bandit_token:"Cai dos bandidos da estrada", wolf_pelt:"Cai dos lobos das matas",
  silverleaf:"Colhida nos canteiros da margem do riacho",
  guardian_clasp:"Deixado pelo Guardião Sem Nome, na cripta", ancient_shard:"Deixado pelo Guardião Sem Nome, na cripta"
};

export function recordCampaignEvent(s, kind) {
  switch(kind) {
    case "bandit": s.kills.bandit++; give(s,"bandit_token"); s.coins += 5; s.xp += 14; break;
    case "wolf": s.kills.wolf++; give(s,"wolf_pelt"); s.coins += 2; s.xp += 10; break;
    case "silverleaf": give(s,"silverleaf"); break;
    case "guardian":
      if (!s.flags.guardian) {
        s.flags.guardian = true; finish(s,"guardian");
        give(s,"guardian_clasp"); give(s,"ancient_shard"); s.coins += 40; s.xp += 100;
      }
      break;
  }
}

const lines = {
  register:"Seu convite está registrado. Ouça a feira e os condutores antes de subir ao castelo.",
  flour:"Perdemos duas cargas de farinha. Com uma rota confiável, posso reabrir o segundo forno.",
  caravan:"Quero um horário certo e alguém que perceba se uma carroça não voltar.",
  dispatch:"Anotei os relatos e separei as hipóteses sobre a ruína. Este despacho abre a primeira remessa.",
  release:"O selo confere. Agora Brunna pode recebê-la em Grünwald.",
  delivery:"Registrei a remessa diante dos moradores. A estrada já sustenta os dois lados.",
  survey:"Depois da cheia, os relatos da travessia deixaram de coincidir. Quero ouvir quem depende dela. Encontre Kian, Gerda e Elsbeth.",
  plans:"O desenho antigo põe a passagem em terreno baixo. Leve este mapa com a margem alta demarcada.",
  flood:"Vejo a água chegar ao pé da figueira. Só a margem alta continuou seca.",
  relief:"À noite encontro caminhantes exaustos. Um abrigo ou uma luz no caminho faria diferença.",
  inspect:"Você percorreu a margem e confirmou que a obra está acessível."
};
const acknowledgments={
  road:"Konrad vira a ficha da ronda para o lado limpo. «Vou reabrir a estrada pela manhã. Se alguém perguntar quem voltou para avisar, eu digo.»",
  herbs:"Elsbeth pesa os ramos na mão. «Um pouco fica para os viajantes. O resto vai para quem ainda está de cama. Guarde este tônico com você.»",
  forge:"Brunna encosta uma insígnia à luz. «O desenho não me interessa. O ferro, sim. Pegue a espada quando esfriar.»",
  oldstone:"Gerda fica um instante em silêncio. «Você viu os riscos e não fingiu entender. Fico mais tranquila assim. Leve o amuleto, era da minha avó.»",
  voices:"Otto fecha a conta. «Agora, quando alguém disser que a vila funciona sozinha, você sabe os nomes que a frase deixou de fora.»"
};
const policies = [["escorta","Escoltar as carroças"],["registro","Reunir e registrar as cargas"],["ensaio","Testar escolta e registro juntos"]];
const works = [["abrigo","Construir um abrigo na margem alta"],["lanterna","Iluminar a passagem da margem alta"]];
const endings = [["casamento","Quero me casar com você"],["amizade","Prefiro seguir como seu amigo"],["tempo","Quero pensar antes de responder"]];
const records=[["anonimo","Registrar os relatos sem nomes"],["consentido","Pedir autorização antes de identificar quem falou"]];

export function nicasiaVisitsVillage(s) {
  return finished(s,"survey") && !finished(s,"inspect") || s.flags.betrothed===true || s.flags.ending==="casamento";
}

export function interactCampaign(s, target, choice, zone=null) {
  if (target==="nicasia" && zone==="village") {
    if (s.flags.betrothed) return answer("Nicasia olha para o poço. «Eu estarei ali. Quando estiver pronto, podemos falar diante da vila.»");
    if (s.flags.ending==="casamento") {
      if (choice==="see_crossing") s.flags.crossingVisitedTogether=true;
      return s.flags.crossingVisitedTogether
        ? answer("Nicasia observa quem cruza a margem. «Quando a gente volta sem solenidade, dá para ver o que a obra faz no dia comum.»")
        : answer("Nicasia ajusta a bolsa de anotações. «Temos tempo para ouvir quem atravessa antes de voltar?»",[["see_crossing","Visitar a travessia juntos"]]);
    }
    if (!unlocked(s,"field_review")) return answer("Vou medir onde a água marcou a pedra. Traga as plantas de Kian e o que Gerda e Elsbeth viram.");
    if (finished(s,"field_review")) return answer("Você viu onde a margem baixa cedeu. Vou guardar essa medida no Arquivo. Combine com Brunna o que cabe na margem alta.");
    finish(s,"field_review");
    return answer("Nicasia baixa a régua até a marca deixada pela cheia. «Gerda tinha razão sobre a altura da água. E Elsbeth falou do esforço de quem passa, não só da ponte.» Ela anota os dois relatos e pede que você decida a obra com Brunna.");
  }
  if (target === "wedding") {
    if (s.flags.ending === "casamento") return answer("A praça guarda a lembrança dos votos de vocês.");
    if (!s.flags.betrothed || finished(s,"ending")) return answer("É aqui que a vila se reúne.");
    if (choice !== "vows") return answer("Nicasia está junto ao poço. Brunna e os moradores abrem espaço na praça. Nicasia estende a mão e pergunta se você está pronto.", [["vows","Trocar os votos"]]);
    s.flags.ending = "casamento";
    delete s.flags.betrothed;
    delete s.flags.endingDeferred;
    finish(s,"ending");
    return answer("Você e Nicasia trocam votos diante dos moradores e das famílias. Quando a praça volta a se encher de conversa, ela pede que vocês visitem juntos a travessia na manhã seguinte.");
  }
  if (target === "old_stone") {
    if (s.quests.oldstone === "active") s.flags.old_stone = true;
    return answer("O marco à margem tem três entalhes que seguem a direção da água.");
  }
  s.talked[target] = true;
  if (Object.hasOwn(houses,target)) return hearHouse(s,target,choice);
  if (target==="beatrice" && finished(s,"confidence") && !finished(s,"delegations"))
    return answer("Beatrice confere o relatório. «Os enviados de Falkenberg, Eichenwald e Silberhain estão no salão. Ouça os três e traga os termos para a mesa.»");
  if (target === "brunna" && chapterNumber(s) === 1 && canInvite(s) && choice === "invite") {
    finish(s,"invitation"); s.flags.invitation = true;
    return answer("Brunna entregou o convite dos Morigan. Siga a Estrada Real a oeste.");
  }
  const current = chapters[chapterNumber(s)-1].missions;
  const special = current.find(m =>
    m.target===target && !finished(s,m.id) && unlocked(s,m.id)
    && !(m.id==="field_review" && finished(s,"work"))
    && !villageMissions.includes(m) && !["guardian","invitation"].includes(m.id)
  );
  if (special) {
    if (special.id==="field_review") return answer("Vou a Grünwald conferir a margem com você. Encontre-me junto ao ancoradouro.");
    if (special.id==="confidence") {
      if (!records.some(([id])=>id===choice)) return answer("Nicasia empurra o relatório para o centro da mesa. «Ouvir alguém não nos dá o direito de expor o seu nome. Como a gente leva essas pessoas a sério sem falar por elas?»",records);
      s.flags.reportWitnesses=choice;
      finish(s,"confidence");
      return answer(choice==="anonimo"
        ?"Nicasia retira os nomes da cópia pública e guarda os originais. «Quero que a vila possa ler o resultado. Ninguém deve pagar por ter contado o que viu.»"
        :"Nicasia separa as versões. «Quem quiser assinar assina. Quem preferir ficar de fora ainda precisa ser ouvido.»");
    }
    if (special.id==="council") {
      const choices=councilChoices(s);
      if (!choices.some(option=>option.id===choice))
        return {text:"Beatrice abre o livro da Coroa. «A travessia está de pé. Temos condições para firmar um primeiro termo. Qual desses compromissos atende melhor a vila?»",choices};
      const pledge=signPledge(s,choice);
      finish(s,"council");
      const witnesses=s.flags.reportWitnesses==="consentido"
        ?"A Guilda só publica os nomes autorizados."
        :"A cópia da Guilda fica sem nomes.";
      return {...answer(houses[choice].enacted+" "+witnesses+
        " Beatrice registra seu serviço a Grünwald. «Nicasia espera no Arquivo. A conversa de vocês pertence aos dois.»"),housePledge:pledge};
    }
    const options = {audience:policies, work:works, ending:endings}[special.id];
    if (options) {
      if (!options.some(([id]) => id === choice))
        return answer({audience:"Beatrice ouviu os relatos. Qual proposta você defende?", work:"Brunna tem material para uma obra. Qual atende melhor à margem?", ending:"Nicasia fecha o livro. A obra era nosso dever. O que sinto por você é uma escolha minha. Você quer construir uma vida comigo?"}[special.id], options);
      if (special.id === "ending" && choice === "tempo") {
        s.flags.endingDeferred=true;
        return answer("Nicasia fecha o livro. «Tudo bem. Nossa conversa não muda o que fizemos pela vila. Quando quiser retomar, procure-me aqui.»");
      }
      if (special.id === "ending" && choice === "casamento") {
        s.flags.betrothed = true;
        return answer("Nicasia aceita. Ela prefere celebrar na praça de Grünwald, diante de quem trabalhou com vocês. Encontre-a lá para trocar os votos.");
      }
      if (special.id === "ending") {delete s.flags.betrothed;delete s.flags.endingDeferred;}
      s.flags[special.id] = choice;
      finish(s,special.id);
      if (special.id === "ending") return answer("Nicasia aperta sua mão. Vocês seguirão como amigos. A vila celebra a travessia e o trabalho dos dois.");
      const decision={
        escorta:"Beatrice encarrega o posto de reunir a escolta antes da feira. Henry pede que o próximo condutor assine sua chegada.",
        registro:"Beatrice manda abrir o registro na Guilda. Julian pede que os condutores também possam apontar uma falha.",
        ensaio:"Beatrice aceita testar escolta e registro juntos. Henry fica com as contas, Julian com o relato dos condutores."
      };
      return answer(special.id === "work"
        ? (choice==="abrigo"?"Brunna escolhe duas tábuas secas para o banco e pede que você confira onde a água bate.":"Brunna leva a armação da lanterna à margem. Confira se a luz alcança o trecho onde os viajantes perdem o caminho.")
        : decision[choice]+" Procure Nicasia no Arquivo.");
    }
    finish(s,special.id);
    if (special.id === "inspect") return answer(s.flags.work==="abrigo"
      ? "Você conferiu o abrigo. O banco seco serve para recuperar o fôlego na travessia."
      : "Você conferiu a lanterna. Sua luz desacelera as sombras que entram na passagem.");
    return answer(lines[special.id]);
  }
  const mission = villageMissions.find(m => m.target === target && !finished(s,m.id));
  if (mission) {
    const reward = mission.reward;
    if (choice === "accept" && !s.quests[mission.id]) {
      s.quests[mission.id] = "active";
      s.trackedQuest = mission.id;
    }
    if (choice === "turn_in" && s.quests[mission.id] === "active" && mission.ready(s)) {
      finish(s,mission.id);
      if (reward.take) s.bag[reward.take] -= reward.count;
      if (reward.item) give(s,reward.item);
      return answer(acknowledgments[mission.id] + " " + (canInvite(s) && target === "brunna" && !s.flags.invitation ? "Tenho um convite para você." : ""), canInvite(s) && target === "brunna" && !s.flags.invitation ? [["invite","Receber o convite"]] : []);
    }
    const choices = s.quests[mission.id] === "active" ? (mission.ready(s) ? [["turn_in","Entregar missão"]] : []) : [["accept","Aceitar missão"]];
    if (target === "brunna" && canInvite(s) && !s.flags.invitation) choices.push(["invite","Receber o convite"]);
    const line=s.quests[mission.id]==="active" ? mission.ready(s) ? (reference.ready[target]??mission.detail) : mission.detail : reference.opening[target];
    return answer(line,choices);
  }
  if (target === "brunna" && canInvite(s) && !s.flags.invitation) return answer("Chegou um convite selado pelos Morigan.", [["invite","Receber o convite"]]);
  if (choice==="chat" && Object.hasOwn(reference.chat,target)) {
    const lines=reference.chat[target];
    const cursor=s.chatCursor??={};
    const line=lines[(cursor[target]??0)%lines.length];
    cursor[target]=(cursor[target]??0)+1;
    return answer(line,[["chat","Conversar"]]);
  }
  if (target === "konrad" && finished(s,"road")) {
    const duties = [["follow","Venha patrulhar comigo"],["wait","Espere aqui"],["post","Volte ao posto"]];
    if (!canRecruitKonrad(s,regionalFame(s).village)) {
      const line=personalAdjustment(s,"konrad")<0
        ?"«A estrada está mais segura. Ainda preciso acertar com você o que ficou pendente antes de deixar meu posto.»"
        :"«A estrada já aguenta uma carroça sem escolta. Antes de sair do posto com você, quero ver a vila contar com a sua ajuda. Volte com três de fama em Grünwald.»";
      return answer(line);
    }
    if (duties.some(([id]) => id === choice)) {
      s.flags.konradDuty = choice;
      return answer({follow:"Konrad pega o escudo e acompanha você.",wait:"Konrad fica de vigia neste ponto.",post:"Konrad volta ao posto de Grünwald."}[choice]);
    }
    const duty=s.flags.konradDuty??"post";
    if (duty==="follow") return answer("«Vou ficar perto de você. Se alguém se aproximar com intenção de lutar, eu cubro a distância.»",duties.filter(([id])=>id!=="follow"));
    if (duty==="wait") return answer("«Este trecho continua livre. Quer que eu siga com você ou reassuma a ronda?»",duties.filter(([id])=>id!=="wait"));
    return answer("«Resolvi a troca da ronda. Posso sair com você por um trecho se precisar de outro escudo.»",duties.filter(([id])=>id==="follow"));
  }
  if (target==="beatrice" && Object.hasOwn(houses,s.flags.housePledge?.id))
    return answer("Beatrice passa o dedo pelo termo de "+houses[s.flags.housePledge.id].name+". «Peça que a vila me diga se o acordo chegou à estrada.»");
  if (target === "nicasia" && s.flags.ending) return answer(s.flags.ending === "casamento" ? "Nicasia lembra dos votos na praça." : "Nicasia recebe você como um velho amigo.");
  if (Object.hasOwn(reference.chat,target)) return answer(reference.chat[target][0],[["chat","Conversar"]]);
  return answer("Ainda há trabalho adiante. Consulte o diário.");
}

function missionStatus(s,m,number,current) {
  if (finished(s,m.id) || m.id==="field_review" && finished(s,"work")) return "concluída";
  if (number>current || !unlocked(s,m.id)) return "bloqueada";
  if (s.quests[m.id]==="active" && m.ready?.(s)) return "pronta para entregar";
  return s.quests[m.id]==="active" || number>1 ? "em andamento" : "disponível";
}

function missionView(s,m,status) {
  return {id:m.id,target:m.target,title:m.title,status,progress:missionProgress(s,m.id),
    detail:m.id==="delegations" && finished(s,"council") && !s.flags.housePledge
      ? "Esta jornada já registrou a conferência." : m.id==="ending" && s.flags.betrothed ? "Volte à praça de Grünwald para trocar os votos com Nicasia." :
      m.id==="ending" && s.flags.endingDeferred ? "Quando quiser, retome a conversa com Nicasia no Arquivo." : m.detail};
}

export function guidedMission(s) {
  const current=chapterNumber(s);
  if (s.trackedQuest) for (const [index,chapter] of chapters.entries()) {
    const tracked=chapter.missions.find(m=>m.id===s.trackedQuest);
    if (!tracked) continue;
    const status=missionStatus(s,tracked,index+1,current);
    if (trackableStatuses.includes(status)) return missionView(s,tracked,status);
    break;
  }
  const missions=chapters[current-1].missions;
  const candidates=missions.map(m=>({m,status:missionStatus(s,m,current,current)}));
  const next=candidates.find(q=>q.m.id==="invitation" && q.status==="disponível") ??
    candidates.find(q=>q.status==="pronta para entregar") ?? candidates.find(q=>q.status==="em andamento") ??
    (current===1 && regionalFame(s).village>=3 ? candidates.find(q=>q.m.id==="guardian" && q.status==="disponível") : null) ??
    candidates.find(q=>q.status==="disponível");
  return next ? missionView(s,next.m,next.status) : null;
}

export function campaignLetters(s) {
  return letters.filter(letter=>letter.available(s) || s.flags[letter.read]===true).map(letter=>({
    id:letter.id,from:letter.from,title:letter.title,unread:s.flags[letter.read]!==true && !letter.completed(s),
    text:letter.text,after:letter.completed(s)?letter.after:null
  }));
}

export function readCampaignLetter(s,id) {
  const letter=letters.find(record=>record.id===id && (record.available(s) || s.flags[record.read]===true));
  if (!letter) return false;
  s.flags[letter.read]=true;
  return true;
}

export function getChapterJournal(s, number = chapterNumber(s)) {
  const chapter = chapters[number - 1];
  if (!chapter) throw new RangeError("Capítulo inválido");
  const current = chapterNumber(s);
  const missions=chapter.missions.map(m=>missionView(s,m,missionStatus(s,m,number,current)));
  return {
    currentChapter:current, chapter:number, title:chapter.title, fame:regionalFame(s), ending:s.flags.ending ?? null,
    objective: number > current ? "Conclua o capítulo anterior." :
      (missions.find(m => m.id===s.trackedQuest && trackableStatuses.includes(m.status))?.detail ?? missions.find(m => trackableStatuses.includes(m.status))?.detail ?? "Capítulo concluído."),
    missions, ...(number===3?{houses:houseRecord(s),housePledge:s.flags.housePledge??null}:{})
  };
}


function missionProgress(s,id) {
  if (id==="delegations") return finished(s,"council") && !s.flags.housePledge ? [] :
    houseRecord(s).map(house=>({label:`${house.envoy} de ${house.name}`,have:Number(house.heard),need:1}));
  const q=reference.quests[id];
  if (!q) return [];
  return q.objectives.map(goal=>{
    const amount=goal.type==="kill"?s.kills[goal.enemy]:goal.type==="collect"?s.bag[goal.item]:
      goal.type==="talk"?Number(!!s.talked[goal.npc]):Number(!!s.flags.old_stone);
    return {label:goal.label,have:finished(s,id)?goal.need:Math.min(goal.need,amount??0),need:goal.need};
  });
}
