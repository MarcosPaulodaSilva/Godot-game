import test from "node:test";
import assert from "node:assert/strict";
import { journeyObjective } from "../game/objectives.js";

const state=zone=>({zone,campaign:{quests:{},flags:{}},residents:{}});
const audience={id:"audience",target:"beatrice",status:"disponível"};

test("o diário identifica o destino final da audiência e abrevia ao chegar",()=>{
  assert.equal(journeyObjective(state("village"),audience).instruction,"Fale com Beatrice no Salão Morigan.");
  assert.equal(journeyObjective(state("hall"),audience).instruction,"Fale com Beatrice.");
  assert.equal(journeyObjective(state("village"),{id:"register",target:"signe",status:"disponível"}).instruction,
    "Fale com Signe em Vadronia.");
});

test("a entrega indica a vila e cede lugar à orientação de recuperação",()=>{
  const s=state("city");
  const quest={id:"herbs",target:"elsbeth",status:"pronta para entregar"};
  assert.equal(journeyObjective(s,quest).instruction,"Volte e fale com Elsbeth em Grünwald.");
  s.campaign.civic={injuries:{elsbeth:true}};
  assert.match(journeyObjective(s,quest).instruction,/Elsbeth está em recuperação/);
});
