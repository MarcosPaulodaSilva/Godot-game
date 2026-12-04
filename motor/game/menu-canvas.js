import { trackableStatuses } from "./campaign.js";
import { secondaryLabels } from "./progression.js";
import { itemFor } from "./equipment.js";
import { itemIcon } from "./item-art.js";

const labels={intro:"Chegada à vila",skills:"Habilidades",stash:"Baú da jornada",title:"Projeto R · Vadronia",laboratory:"Laboratório",resume:"Continuar",inventory:"Inventário",character:"Personagem",journal:"Capítulo e missões",
  community:"Vida da vila",map:"Mapa",slots:"Salvar e carregar",settings:"Opções",dialogue:"Conversa",travel:"Travessia",shop:"Comércio"};
const slotName={main:"Mão principal",secondary:"Segunda mão",bow:"Arco",head:"Cabeça",torso:"Torso",hands:"Mãos",legs:"Pernas",boots:"Botas",amulet:"Colar",ring:"Anel",ring1:"Anel esquerdo",ring2:"Anel direito"};
const gearName={sword:"Espada",greatsword:"Espadão",daggers:"Adaga",bow:"Arco"};
const itemKind={consumable:"Consumível",shield:"Escudo",quest:"Item de missão",material:"Material"};
const attrs={vit:"Vitalidade",str:"Força",dex:"Destreza",int:"Inteligência",vig:"Vigor"};
const stats={damage:"Dano",armor:"Armadura",block:"Bloqueio",stamina:"Fôlego",ward:"Proteção arcana",staminaRegen:"Recuperação",parry:"Aparo",dodge:"Esquiva",hp:"Vida",stagger:"Interrupção"};
const metrics={security:"Segurança",supplies:"Reservas",medicine:"Remédios",morale:"Ânimo"};
const rarities={common:"Comum",uncommon:"Incomum",rare:"Raro",epic:"Épico",legendary:"Lendário"};
const rarityColor={common:"#bfc4be",uncommon:"#93c99f",rare:"#95bce5",epic:"#c4a0e6",legendary:"#f0c484"};
const gold="#e8bf78",light="#e7e3d4",dim="#aebbb7";
const format = (id,n) => ["ward"].includes(id)?`${Math.round(n*100)}%`:id==="parry"?`${Math.round(n*1000)} ms`:n;

function wrap(ctx,value,width) {
  ctx.font="16px system-ui, sans-serif";
  const lines=[];
  let line="";
  for(const word of String(value??"").split(/\s+/)) {
    const next=line ? line+" "+word : word;
    if (line && ctx.measureText(next).width>width) {lines.push(line);line=word;}
    else line=next;
  }
  if (line) lines.push(line);
  return lines;
}

export class MenuCanvas {
  constructor(menus,icons) {
    this.menus=menus;
    this.icons=icons;
    this.offsets=new Map();
    this.hit=[];
    this.lastPage=null;
    this.focus=0;
  }
  click(x,y) {
    if (this.lastPage!==this.menus.page) return false;
    const target=this.hit.find(h=>x>=h.x && x<h.x+h.w && y>=h.y && y<h.y+h.h);
    if (!target) return false;
    return this.activate(target);
  }
  activate({action,value}) {
    const handled=this.menus.action(action,value);
    if (handled && action==="select") this.offsets.set("inventory",0);
    return handled;
  }
  key(code) {
    if (this.menus.key(code)) return true;
    if (this.lastPage!==this.menus.page) return false;
    if ((code==="Tab" || code==="FocusPrevious") && this.hit.length) {
      const increment=code==="Tab"?1:-1;
      this.focus=(this.focus+this.hit.length+increment)%this.hit.length;
      return true;
    }
    if (code==="ArrowDown" || code==="ArrowUp") {
      const offset=this.offsets.get(this.lastPage)??0;
      this.offsets.set(this.lastPage,Math.max(0,offset+(code==="ArrowDown"?120:-120)));
      return true;
    }
    if (code==="Enter" && this.hit[this.focus]) {
      return this.activate(this.hit[this.focus]);
    }
    return false;
  }

  draw(ctx,width,height) {
    const m=this.menus.model();
    this.hit=[];
    if (!m.page) return false;
    if (this.lastPage!==m.page) {this.focus=0;this.lastPage=m.page;}
    ctx.save();
    ctx.fillStyle="rgba(9,15,18,.76)";
    ctx.fillRect(0,0,width,height);
    const w=Math.min(860,width-28),h=Math.min(650,height-28),x=(width-w)/2,y=(height-h)/2;
    if (w<250 || h<210) {ctx.restore();return false;}
    ctx.fillStyle="#132225";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=gold;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    const left=x+18, top=y+59, limit=y+h-52, right=x+w-18;
    const text=(str,at,yPos,color=light,size=16)=>{
      ctx.font=`${size}px system-ui, sans-serif`;ctx.fillStyle=color;ctx.fillText(String(str),at,yPos);
    };
    const itemTile=(item,at,yPos,size)=>{
      const icon=item && this.icons?.get(itemIcon(item));
      if (!icon) return 0;
      ctx.fillStyle="#111c20";ctx.fillRect(at,yPos,size,size);
      ctx.strokeStyle=rarityColor[item.rarity]??dim;ctx.strokeRect(at+.5,yPos+.5,size-1,size-1);
      const scale=(size-6)/Math.max(icon.width,icon.height);
      const iw=Math.round(icon.width*scale),ih=Math.round(icon.height*scale);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(icon,Math.round(at+(size-iw)/2),Math.round(yPos+(size-ih)/2),iw,ih);
      return size+7;
    };
    const button=(str,at,yPos,space,action,value,item)=>{
      if (yPos<top || yPos+33>limit) return;
      const selected=action==="select" && m.selected?.id===value;
      ctx.fillStyle=this.hit.length===this.focus || selected?"#405052":"#27383c";ctx.fillRect(at,yPos,space,33);
      if (selected) {ctx.fillStyle=rarityColor[item?.rarity]??gold;ctx.fillRect(at,yPos,2,33);}
      ctx.save();ctx.beginPath();ctx.rect(at+4,yPos,space-8,33);ctx.clip();
      const inset=itemTile(item,at+6,yPos+4,25);
      text(str,at+10+inset,yPos+22);ctx.restore();
      this.hit.push({x:at,y:yPos,w:space,h:33,action,value});
    };
    text(m.page==="slots" && m.launching?"Escolher jornada":labels[m.page]??m.page,left,y+37,gold,25);
    ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,limit-top);ctx.clip();
    const offset=this.offsets.get(m.page)??0;
    const column=(at,space)=>{
      let row=top-offset;
      return {
        label:(v,color)=>{for (const line of wrap(ctx,v,space)) {text(line,at,row+18,color);row+=23;}row+=5;},
        item:(v,item,size)=>{
          const inset=itemTile(item,at,row+1,size);
          const lines=wrap(ctx,v,space-inset);
          for (const [i,line] of lines.entries()) text(line,at+inset,row+18+i*23,rarityColor[item?.rarity]??light);
          row+=Math.max(inset?size+1:0,lines.length*23)+5;
        },
        btn:(v,action,value,item)=>{button(v,at,row,space,action,value,item);row+=39;},
        get height(){return row+offset-top;}
      };
    };
    const full=column(left,right-left);
    let size=0;
    if (m.page==="inventory") {
      const split=Math.floor((right-left)*.46);
      const bag=column(left,split-10), detail=column(left+split+10,right-left-split-10);
      ctx.fillStyle="#304246";ctx.fillRect(left+split,top,1,limit-top);
      bag.label(`Mochila · ${m.coins} coroas`,gold);
      bag.label(`${m.weight}/${m.capacity} kg${m.weight>m.capacity?" · Sobrecarga":""}`,m.weight>m.capacity?"#efaa8b":dim);
      const categoryNames={all:"Todos",weapon:"Armas",armor:"Trajes e acessórios",consumable:"Consumíveis",materials:"Materiais"};
      const next=m.categories[(m.categories.indexOf(m.category)+1)%m.categories.length];
      bag.btn("Categoria · "+categoryNames[m.category],"filter",next);
      const sorts=["type","rarity","weight"];
      bag.btn("Ordenar · "+{type:"tipo",rarity:"raridade",weight:"peso"}[m.sort],"sort",sorts[(sorts.indexOf(m.sort)+1)%3]);
      for (const row of m.bag) bag.btn(`${row.item.name} ×${row.count}`,"select",row.id,row.item);
      if (m.selected) {
        const {item,comparison,preview}=m.selected;
        detail.item(item.name+" · "+(rarities[item.rarity]??item.rarity),item,38);
        detail.label(item.desc);
        const {equipSlot,stowed}=m.selected;
        const kind=gearName[item.family]??itemKind[item.type]??slotName[item.slot]??"Item";
        detail.label(`${item.weight} kg · ${kind}`,dim);
        if (preview && item.family) {
          const hit=equipSlot==="secondary"?preview.secondaryAttack:{...preview.attack,damage:preview.damage,cost:preview.attackCost};
          detail.label(`${hit.damage} de dano · ${hit.cost.toFixed(1)} de fôlego · ${Math.round(hit.windup*1000)} ms`,dim);
          if (equipSlot!=="secondary" && preview.secondaryAttack) {
            const alt=preview.secondaryAttack;
            detail.label(`Direito · ${alt.maxDamage?`${alt.damage}–${alt.maxDamage}`:alt.damage} de dano · ${alt.cost.toFixed(1)} de fôlego`,dim);
          } else if (preview.hasShield) detail.label("Direito · erguer escudo",dim);
        }
        if (stowed) detail.label(`Volta à mochila · ${stowed}`,dim);
        const changes=Object.entries(comparison).filter(([,n])=>n!==0)
          .map(([s,n])=>`${stats[s]??s} ${n>0?"+":""}${format(s,n)}`).join(" · ");
        if (changes) detail.label("Bônus da troca · "+changes,dim);
        const values=Object.entries(item.stats??{}).map(([s,n])=>`${stats[s]??s} ${format(s,n)}`).join(" · ");
        if (values) detail.label("Atributos da peça · "+values,dim);
        if (item.effect) detail.btn("Usar","use");
        if (item.slot) {
          if (item.slot==="ring") detail.btn("Espaço · "+slotName[m.selected.equipSlot],"ringSlot",m.selected.equipSlot==="ring1"?"ring2":"ring1");
          if (item.family==="daggers") detail.btn("Espaço · "+slotName[equipSlot],"handSlot",equipSlot==="main"?"secondary":"main");
          if (m.selected.equipped) detail.btn("Desequipar","unequip",equipSlot);
          else if (!m.selected.fits) detail.label(item.type==="shield"?"Equipe uma espada na mão principal.":"Equipe uma adaga na mão principal.",dim);
          else if (m.selected.count>m.selected.copies) detail.btn("Equipar","equip");
          else detail.label("Todas as cópias já estão equipadas.",dim);
        }
      } else detail.label("Selecione um item na mochila.",dim);
      detail.btn("Atributos e estatísticas","character");
      detail.label("Equipamento",gold);
      detail.label("Botão direito · "+secondaryLabels[m.secondaryAction],dim);
      for (const slot of m.equipment) detail.item(`${slotName[slot.slot]} · ${slot.name??"Vazio"}`,itemFor(slot.id),21);
      size=Math.max(bag.height,detail.height);
    } else if (m.page==="title") {
      full.btn("Jogar","play");full.btn("Opções","settings");
    } else if (m.page==="intro") {
      for (const paragraph of m.paragraphs) full.label(paragraph);
      full.btn("Entrar na vila","begin");
    } else if (m.page==="laboratory") {
      full.label(`${m.zone} · ${m.hour.toFixed(1)}h · PV ${m.resources.hp} · ${m.enemies.length} inimigos`,gold);
      full.btn("Marcar ponto de teste","mark");full.btn("Repetir ponto de teste","repeat");
      for (const [id,label] of [[8,"Manhã"],[18.5,"Entardecer"],[21,"Noite"]]) full.btn(label,"hour",id);
      for (const [id,label] of [["village","Grünwald"],["city","Vadronia"],["hall","Salão"],["archives","Arquivo"],["crypt","Cripta"]]) full.btn("Visitar "+label,"visit",id);
    } else if (m.page==="pause") {
      for (const id of m.options) full.btn(labels[id],id);
    } else if (m.page==="character") {
      full.label(`Nível ${m.level} · XP ${m.xp}/${m.nextXp} · Pontos disponíveis ${m.points}`,gold);
      full.label(`PV ${m.hp}/${m.maxHp} · Fôlego ${Math.floor(m.stamina)}/${m.maxStamina}`);
      full.btn("Habilidades no R","skills");
      for (const [id,n] of Object.entries(m.attributes)) {
        if (m.points && n<25) full.btn(`${attrs[id]} ${n} · +1`,"invest",id);
        else full.label(`${attrs[id]} ${n}${n===25?" · máximo":""}`);
        full.label(m.attributeInfo[id].desc,dim);
      }
      for (const [id,n] of Object.entries(m.bonuses)) full.label(`${stats[id]??id} ${format(id,n)}`);
      full.label(`Dano por impacto ${m.derived.damage} · Defesa ${m.derived.defense}`);
      full.label(`Fôlego por segundo ${m.derived.recovery.toFixed(1)} · Esquiva ${m.derived.dodgeCost.toFixed(1)}`);
      if (m.derived.hasShield) full.label(`Aparo ${Math.round(m.derived.parry*1000)} ms · Bloqueio ${m.derived.blockCost.toFixed(1)} de fôlego`);
      full.label(`Proteção arcana ${Math.round(m.derived.ward*100)}% · Cura extra ${m.derived.tonicBonus}`);
      full.btn("Redistribuir atributos e habilidades","reset");
      full.btn("Voltar ao inventário","inventory");
      const guard=m.companion;
      if (guard && (guard.duty!=="post" || guard.hp===0)) full.label(`Konrad · ${guard.activity} · ${guard.hp}/${guard.maxHp} PV`,gold);
    } else if (m.page==="skills") {
      full.label(`Pontos de habilidade · ${m.points}`,gold);
      if (m.cooldown>0) full.label(`Próximo uso do R em ${m.cooldown.toFixed(1)} s`,dim);
      for (const skill of m.list) {
        full.label(`${skill.name} · ${skill.rank}/${skill.max}${m.active===skill.id?" · no R":""}`,gold);
        full.label(skill.desc,dim);
        if (skill.cost) full.label(`${skill.cost} de fôlego · intervalo ${Math.max(2,skill.cooldown-(Math.max(1,skill.rank)-1)*.5)} s`,dim);
        if (skill.canTrain) full.btn("Treinar "+skill.name,"train",skill.id);
        else if (!skill.rank) full.label(`Requer nível ${skill.level}${skill.attr?" · "+attrs[skill.attr]+" "+skill.need:""}`,dim);
        if (skill.cost && skill.rank && m.active!==skill.id) full.btn("Usar no R","bind",skill.id);
      }
      full.btn("Redistribuir atributos e habilidades","resetBuild");
      full.btn("Voltar a personagem","character");
    } else if (m.page==="stash") {
      const split=Math.floor((right-left)/2);
      const bag=column(left,split-10), stored=column(left+split+10,right-left-split-10);
      bag.label(`Mochila · ${m.weight}/${m.capacity} kg`,gold);
      for (const row of m.bag) {
        if (row.free>0) bag.btn(`Guardar ${row.item.name} · ${row.free}`,"deposit",{id:row.id,count:1},row.item);
        else bag.label(row.item.name+" · equipado",dim);
      }
      stored.label("Guardado neste local",gold);
      for (const row of m.stored) stored.btn(`Retirar ${row.name} · ${row.count}`,"withdraw",{id:row.id,count:1},itemFor(row.id));
      size=Math.max(bag.height,stored.height);
    } else if (m.page==="journal") {
      full.label(m.title,gold);full.label(m.objective);
      if (m.housePledge) {
        const house=m.houses.find(h=>h.pledged);
        if (house) full.label(`Termo de ${house.name} · ${house.purpose}`,gold);
      }
      if (m.expedition) {
        full.label(m.expedition.name,gold);
        full.label(m.expedition.objective);
        for (const stage of m.expedition.stages)
          full.label(`${stage.name} · ${stage.cleared?"vencido":"adiante"}`,dim);
      }
      full.label(`Fama · Grünwald ${m.fame.village} · Vadronia ${m.fame.city}`);
      for (const chapter of m.chapters) full.btn("Ver capítulo "+chapter,"chapter",chapter);
      if (m.social.jobs.length) {
        full.label("Compromissos",gold);
        for (const job of m.social.jobs) full.label(`${job.title} · ${{promised:"em andamento",late:"atrasado",done:"concluído"}[job.status]}`);
      }
      for (const q of m.missions) {
        full.label((m.tracked===q.id?"◆ ":"")+q.title+" · "+q.status,gold);
        full.label(q.detail,dim);
        for (const p of q.progress) full.label(`${p.label} ${p.have}/${p.need}`,dim);
        if (trackableStatuses.includes(q.status)) full.btn("Rastrear","track",q.id);
      }
    } else if (m.page==="dialogue") {
      full.label(m.context?`${m.context.name} · ${m.context.role}`:m.speaker,gold);
      if (m.context) {
        if (m.context.tone) full.label(m.context.tone,dim);
        if (m.context.text && m.context.text!==m.text) full.label(m.context.text,dim);
      }
      full.label(m.text);
      for (const c of m.choices) full.btn(c.label,"choose",c.id);
    } else if (m.page==="travel") {
      full.label(m.message);
      if (m.allowed) full.btn("Continuar viagem","travel",true);
      full.btn("Ficar aqui","travel",false);
    } else if (m.page==="slots") {
      const name=slot=>slot==="laboratorio"?"Laboratório":"Jornada "+slot.split("-")[1];
      full.label(name(m.slot),gold);
      if (m.error) full.label(m.error,"#efaa8b");
      if (m.recovered) full.label("A cópia principal apresentou falha. A versão anterior foi recuperada.",gold);
      if (m.launching) {
        const start=m.recoveryToConfirm?"Continuar com a cópia recuperada":
          m.slot==="laboratorio"?"Entrar no Laboratório":m.hasSave?"Continuar jornada":"Começar jornada";
        full.btn(start,"start");
      }
      else {
        full.btn("Voltar ao jogo","start");full.btn("Salvar partida","save");full.btn("Carregar partida","load");
      }
      for (const slot of m.slots) if (slot!==m.slot) full.btn("Selecionar "+name(slot),"slot",slot);
    } else if (m.page==="shop") {
      full.label(`${m.shop} · ${m.coins} coroas`,gold);
      for (const row of m.stock) full.btn(`Comprar ${row.item.name} · ${row.price} coroas`,"buy",row.id,row.item);
      for (const row of m.bag.filter(r=>!r.item.unique && r.item.type!=="quest" && (m.shop==="brunna"?r.item.slot:["material","consumable"].includes(r.item.type))))
        full.btn(`Vender ${row.item.name}`,"sell",row.id,row.item);
    } else if (m.page==="settings") {
      for (const [key,display] of Object.entries({master:"Volume geral",sfx:"Volume dos efeitos",shake:"Tremor",atmosphere:"Atmosfera"})) {
        const n=m.prefs[key], next=typeof n==="boolean"?!n:(n>=1?0:Math.min(1,n+.25));
        full.btn(`${display} · ${typeof n==="boolean"?(n?"Ligada":"Desligada"):Math.round(n*100)+"%"}`,"set",{key,setting:next});
      }
      for (const value of Object.values(m.controls)) full.label(value,dim);
    } else if (m.page==="map") {
      full.label(m.zone,gold);
      const env=m.environment, minutes=Math.floor(env.hour*60+1e-7);
      const time=`${String(Math.floor(minutes/60)).padStart(2,"0")}:${String(minutes%60).padStart(2,"0")}`;
      full.label(`Dia ${env.day} · ${time} · ${env.period} · ${env.weather??"interior"}`,dim);
      if (m.tracked) {
        full.label("Rastreando · "+m.tracked.title,gold);
        if (m.tracked.note) full.label(m.tracked.note,dim);
      }
      const [ww,wh]=m.size,scale=Math.min(.61,(right-left-16)/ww,300/wh);
      const mw=ww*scale,mh=wh*scale,ox=left+8,oy=top+full.height+12-offset;
      const project=(x,y)=>[ox+(.5+x/ww)*mw,oy+(.5+y/wh)*mh];
      const line=(points)=>{
        ctx.beginPath();
        ctx.moveTo(...project(...points[0]));
        for (const point of points.slice(1)) ctx.lineTo(...project(...point));
      };
      ctx.fillStyle="#253d35"; ctx.fillRect(ox,oy,mw,mh);
      if (m.terrain) {
        ctx.save();ctx.beginPath();ctx.rect(ox,oy,mw,mh);ctx.clip();
        ctx.lineCap="round";ctx.lineJoin="round";
        for (const path of m.terrain.paths) {
          line(path.points);
          ctx.lineWidth=Math.max(2,path.width*scale);ctx.strokeStyle=path.stone?"#77766c":"#746850";
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle="#637065";
      for(const block of m.obstacles) ctx.fillRect(ox+(.5+block.x/ww)*mw,oy+(.5+block.y/wh)*mh,block.w*mw/ww,block.h*mh/wh);
      for (const polygon of m.terrain?.water??[]) {
        line(polygon);ctx.closePath();ctx.fillStyle="#396474";ctx.fill();
      }
      const objectives=(m.tracked?.points??[]).map(p=>({...p,objective:true}));
      for (const mark of [...m.targets,...objectives,{...m.player,id:"Você"}]) {
        const [px,py]=project(mark.x,mark.y);
        text(mark.objective?"◆":"•",px,py,mark.id==="Você"||mark.objective?gold:light);
      }
      for (const passage of m.passages) {
        const [px,py]=project(passage.x,passage.y);
        text(passage.allowed?"◇":"×",px-4,py+4,passage.allowed?gold:"#edaf92");
      }
      size=full.height+mh+12;
      text("◇ Passagem aberta     × Passagem bloqueada",left,size+top-offset+19,dim,13);
      size+=27;
    } else if (m.page==="community") {
      for (const bond of m.bonds) {
        full.label(`${bond.name} · ${bond.status}`,gold);
        full.label(bond.detail,dim);
        if (bond.location) full.label(bond.location,dim);
      }
      if (m.social.residents.length) {
        full.label("Moradores da região",gold);
        for (const person of m.social.residents)
          full.label(`${person.name} · ${person.tone} · ${person.activity}`,dim);
      }
      if (m.social.history.length) {
        full.label("Reputação recente",gold);
        for (const event of m.social.history.slice(0,6))
          full.label(`Dia ${event.day} · ${event.region==="village"?"Grünwald":"Vadronia"} · ${event.amount>0?"+":""}${event.amount} · ${event.reason}`);
      }
      for (const [id,n] of Object.entries(m.metrics)) full.label(`${metrics[id]} ${Math.round(n)}`);
      for (const p of m.projects) full.label(`${p.name} · nível ${p.level}/${p.max}`,gold);
      if (m.daily) full.label(m.daily.name+" · "+m.daily.status);
      if (m.urgent) full.label(m.urgent.name+" · "+m.urgent.status);
      for (const p of m.places) full.label(p.name+" · dia "+p.day);
      for (const [id,n] of Object.entries(m.bestiary)) full.label(`${id} · ${n}`);
      for (const memory of m.memories) {full.label(memory.name,gold);full.label(memory.text,dim);}
      for (const title of m.titles) title.unlocked?full.btn(title.title,"title",title.id):full.label(title.desc,dim);
    }
    size=Math.max(size,full.height);
    const maxOffset=Math.max(0,size-(limit-top));
    if (offset>maxOffset) this.offsets.set(m.page,maxOffset);
    ctx.restore();
    const footer=m.page==="intro"?`${size>limit-top?"↑ ↓ · rolar     ":""}Enter · começar     ESC · pular`:
      size>limit-top?"↑ ↓ · rolar     Tab · selecionar     ESC · voltar":"Tab · selecionar     ESC · voltar";
    text(footer,left,y+h-19,dim,14);
    ctx.restore();
    return true;
  }
}
