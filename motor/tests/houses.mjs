import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { civicState } from "../game/community.js";
import { interactCampaign } from "../game/campaign.js";

const ids=["falkenberg","eichenwald","silberhain"];
const moveTo=(s,id)=>Object.assign(s.player,{x:s.residents[id].x,y:s.residents[id].y});

function arrive() {
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests={invitation:"done",register:"done",flour:"done",caravan:"done",audience:"done",
    dispatch:"done",release:"done",delivery:"done",survey:"done",plans:"done",flood:"done",relief:"done",
    field_review:"done",work:"done",inspect:"done",confidence:"done"};
  Object.assign(s.campaign.flags,{audience:"escorta",work:"abrigo",reportWitnesses:"anonimo"});
  s.lab.visit("hall");
  return s;
}

test("a audiência exige três propostas e o diário responde a cada conversa",()=>{
  const s=arrive();
  const menu=new Menus(s);
  const status=id=>s.journal().missions.find(q=>q.id===id).status;
  assert.equal(status("delegations"),"em andamento");
  assert.equal(status("council"),"bloqueada");
  assert.deepEqual(s.view().targets.filter(t=>t.objective).map(t=>t.id),ids);
  assert.equal(s.interact("falkenberg","hear_house"),null);
  moveTo(s,"beatrice");
  assert.match(s.interact("beatrice","falkenberg").text,/enviados/);
  assert.equal(s.journal().housePledge,null);
  for (const id of ids) {
    moveTo(s,id);
    assert.ok(menu.key("KeyE"));
    assert.equal(menu.model().speaker,id);
    assert.ok(menu.model().context.name);
    assert.ok(menu.action("choose","hear_house"));
    assert.equal(s.view().targets.find(t=>t.id===id).objective,false);
    assert.equal(menu.action("choose","hear_house"),false);
    assert.ok(menu.action("back"));
  }
  assert.equal(status("delegations"),"concluída");
  assert.equal(status("council"),"em andamento");
  moveTo(s,"beatrice");
  assert.ok(menu.key("KeyE"));
  const choices=menu.model().choices.filter(c=>ids.includes(c.id));
  assert.deepEqual(choices.map(({id})=>id),ids);
  assert.match(choices[0].label,/16/);
  assert.match(choices[1].label,/16/);
  assert.match(choices[2].label,/10/);
  assert.equal(menu.action("choose","termo_improvisado"),false);
});

test("cada Casa concede seu próprio apoio uma vez, persistido com os termos",()=>{
  const s=arrive();
  for (const id of ids) {
    moveTo(s,id);
    s.interact(id,"hear_house");
  }
  const before=s.snapshot();
  for (const [id,metric,contact] of [["falkenberg","security","konrad"],["eichenwald","supplies","otto"],["silberhain","morale","gerda"]]) {
    s.restore(before);
    moveTo(s,"beatrice");
    const metrics={...civicState(s).metrics};
    const reply=s.interact("beatrice",id);
    assert.equal(reply.housePledge.id,id);
    const amount=id==="silberhain"?10:16;
    assert.equal(civicState(s).metrics[metric],Math.min(100,metrics[metric]+amount));
    for (const key of Object.keys(metrics).filter(key=>key!==metric))
      assert.equal(civicState(s).metrics[key],metrics[key]);
    const other=ids.find(key=>key!==id);
    s.interact("beatrice",other);
    s.save();
    assert.ok(s.load());
    assert.deepEqual(s.journal().housePledge,{id,metric,amount});
    assert.equal(civicState(s).metrics[metric],Math.min(100,metrics[metric]+amount));
    s.lab.visit("archives");
    moveTo(s,"nicasia");
    assert.match(s.interact("nicasia").text,/cópia do termo/);
    assert.equal(s.journal().currentChapter,4);
    assert.equal(s.campaign.flags.ending,undefined);
    s.lab.visit("village");
    moveTo(s,contact);
    assert.ok(s.interact(contact,"topics").choices.some(choice=>choice.id==="house_followup"));
    const updated=s.interact(contact,"house_followup").text;
    assert.ok(updated.startsWith({konrad:"Konrad",otto:"Otto",gerda:"Gerda"}[contact]));
  }
});

test("saves do salão recebem os enviados e conferências antigas continuam concluídas",()=>{
  const s=arrive(),old=s.snapshot();
  for (const id of ids) delete old.residents[id];
  s.saves.save(s.slot,old);
  assert.ok(s.load());
  assert.ok(ids.every(id=>s.residents[id]));
  old.campaign.quests.council="done";
  old.campaign.flags.betrothed=true;
  s.saves.save(s.slot,old);
  assert.ok(s.load());
  assert.equal(s.journal().missions.find(q=>q.id==="delegations").status,"concluída");
  assert.equal(s.journal().housePledge,null);
  assert.equal(s.campaign.flags.betrothed,true);
  assert.match(interactCampaign(s.campaign,"nicasia",null,"archives").text,/cópia do termo/);
  assert.equal(s.journal().currentChapter,4);
  assert.equal(s.campaign.flags.betrothed,true);
  assert.equal(s.journal().ending,null);
});
