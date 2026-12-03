const labels={title:"Projeto R · Vadronia",laboratory:"Laboratório",resume:"Continuar",inventory:"Inventário",character:"Personagem",journal:"Capítulo e missões",
  community:"Vida da vila",map:"Mapa",slots:"Salvar e carregar",settings:"Opções",dialogue:"Conversa",travel:"Travessia",shop:"Comércio"};
const slotName={main:"Mão principal",secondary:"Secundária",bow:"Arco",head:"Cabeça",torso:"Torso",hands:"Mãos",legs:"Pernas",boots:"Botas",amulet:"Amuleto"};
const attrs={vit:"Vitalidade",str:"Força",dex:"Destreza",int:"Inteligência",vig:"Vigor"};
const stats={damage:"Dano",armor:"Armadura",block:"Bloqueio",stamina:"Fôlego",ward:"Proteção arcana",staminaRegen:"Recuperação",parry:"Aparo",dodge:"Esquiva"};
const metrics={security:"Segurança",supplies:"Reservas",medicine:"Remédios",morale:"Ânimo"};
const rarities={common:"Comum",uncommon:"Incomum",rare:"Raro",epic:"Épico",legendary:"Lendário"};
const gold="#e8bf78",light="#e7e3d4",dim="#aebbb7";
const format = (id,n) => ["ward"].includes(id)?`${Math.round(n*100)}%`:id==="parry"?`${Math.round(n*1000)} ms`:n;

function wrap(ctx,value,width) {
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
  constructor(menus) {
    this.menus=menus;
    this.offsets=new Map();
    this.hit=[];
    this.lastPage=null;
    this.focus=0;
  }
  click(x,y) {
    const target=this.hit.find(h=>x>=h.x && x<h.x+h.w && y>=h.y && y<h.y+h.h);
    if (!target) return false;
    return this.menus.action(target.action,target.value);
  }
  key(code) {
    if (this.menus.key(code)) return true;
    if (code==="Tab" && this.hit.length) {this.focus=(this.focus+1)%this.hit.length;return true;}
    if (code==="ArrowDown" || code==="ArrowUp") {
      const offset=this.offsets.get(this.lastPage)??0;
      this.offsets.set(this.lastPage,Math.max(0,offset+(code==="ArrowDown"?120:-120)));
      return true;
    }
    if (code==="Enter" && this.hit[this.focus]) {
      const h=this.hit[this.focus];return this.menus.action(h.action,h.value);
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
    const button=(str,at,yPos,space,action,value)=>{
      if (yPos<top || yPos+33>limit) return;
      ctx.fillStyle=this.hit.length===this.focus?"#405052":"#27383c";ctx.fillRect(at,yPos,space,33);
      ctx.save();ctx.beginPath();ctx.rect(at+4,yPos,space-8,33);ctx.clip();text(str,at+10,yPos+22);ctx.restore();
      this.hit.push({x:at,y:yPos,w:space,h:33,action,value});
    };
    text(labels[m.page]??m.page,left,y+37,gold,25);
    ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,limit-top);ctx.clip();
    const offset=this.offsets.get(m.page)??0;
    const column=(at,space)=>{
      let row=top-offset;
      return {
        label:(v,color)=>{for (const line of wrap(ctx,v,space)) {text(line,at,row+18,color);row+=23;}row+=5;},
        btn:(v,action,value)=>{button(v,at,row,space,action,value);row+=39;},
        get height(){return row+offset-top;}
      };
    };
    const full=column(left,right-left);
    let size=0;
    if (m.page==="inventory") {
      const split=Math.floor((right-left)*.46);
      const bag=column(left,split-10), detail=column(left+split+10,right-left-split-10);
      bag.label(`Mochila · ${m.coins} coroas`,gold);
      for (const row of m.bag) bag.btn(`${row.item.name} ×${row.count}`,"select",row.id);
      if (m.selected) {
        const {id,item,comparison}=m.selected;
        detail.label(item.name+" · "+(rarities[item.rarity]??item.rarity),gold);
        detail.label(item.desc);
        detail.label(Object.entries(comparison).filter(([,n])=>n).map(([s,n])=>`${stats[s]??s} ${n>0?"+":""}${format(s,n)}`).join(" · "),dim);
        if (item.effect?.heal) detail.btn("Usar","use");
        if (item.slot) {
          if (m.equipment.some(slot=>slot.id===id)) detail.btn("Desequipar","unequip",item.slot);
          else detail.btn("Equipar","equip");
        }
      } else detail.label("Selecione um item na mochila.",dim);
      detail.label("Equipamento",gold);
      for (const slot of m.equipment) detail.label(`${slotName[slot.slot]} · ${m.bag.find(row=>row.id===slot.id)?.item.name??"Vazio"}`);
      detail.btn("Atributos e estatísticas","character");
      size=Math.max(bag.height,detail.height);
    } else if (m.page==="title") {
      full.btn("Jogar","play");full.btn("Opções","settings");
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
      for (const [id,n] of Object.entries(m.attributes)) m.points?full.btn(`${attrs[id]} ${n} · +1`,"invest",id):full.label(`${attrs[id]} ${n}`);
      for (const [id,n] of Object.entries(m.bonuses)) full.label(`${stats[id]??id} ${format(id,n)}`);
      full.btn("Redistribuir pontos","reset");
      const guard=m.companion;
      if (guard && (guard.duty!=="post" || guard.hp===0)) full.label(`Konrad · ${guard.activity} · ${guard.hp}/${guard.maxHp} PV`,gold);
    } else if (m.page==="journal") {
      full.label(m.title,gold);full.label(m.objective);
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
        if (["em andamento","pronta para entregar"].includes(q.status)) full.btn("Rastrear","track",q.id);
      }
    } else if (m.page==="dialogue") {
      full.label(m.context?`${m.context.name} · ${m.context.role}`:m.speaker,gold);
      if (m.context) {
        full.label(m.context.tone,dim);
        if (m.context.text!==m.text) full.label(m.context.text,dim);
      }
      full.label(m.text);
      for (const c of m.choices) full.btn(c.label,"choose",c.id);
    } else if (m.page==="travel") {
      full.label(m.message);
      if (m.allowed) full.btn("Continuar viagem","travel",true);
      full.btn("Ficar aqui","travel",false);
    } else if (m.page==="slots") {
      full.label("Jornada atual · "+m.slot,gold);full.btn("Entrar na jornada","start");full.btn("Salvar partida","save");full.btn("Carregar partida","load");
      for (const slot of m.slots) if (slot!==m.slot) full.btn("Abrir "+slot,"slot",slot);
    } else if (m.page==="shop") {
      full.label(`${m.shop} · ${m.coins} coroas`,gold);
      for (const row of m.stock) full.btn(`Comprar ${row.item.name} · ${row.price} coroas`,"buy",row.id);
      for (const row of m.bag.filter(r=>!r.item.unique && r.item.type!=="quest" && (m.shop==="brunna"?r.item.slot:["material","consumable"].includes(r.item.type))))
        full.btn(`Vender ${row.item.name}`,"sell",row.id);
    } else if (m.page==="settings") {
      for (const [key,display] of Object.entries({master:"Volume geral",sfx:"Volume dos efeitos",shake:"Tremor",atmosphere:"Atmosfera"})) {
        const n=m.prefs[key], next=typeof n==="boolean"?!n:(n>=1?0:Math.min(1,n+.25));
        full.btn(`${display} · ${typeof n==="boolean"?(n?"Ligada":"Desligada"):Math.round(n*100)+"%"}`,"set",{key,setting:next});
      }
      for (const value of Object.values(m.controls)) full.label(value,dim);
    } else if (m.page==="map") {
      full.label(m.zone,gold);
      const [ww,wh]=m.size, mw=Math.min(right-left-16,ww*.61), mh=Math.min(300,wh*.61), ox=left+8,oy=top+42-offset;
      ctx.fillStyle="#253d35"; ctx.fillRect(ox,oy,mw,mh);
      ctx.fillStyle="#637065";
      for(const block of m.obstacles) ctx.fillRect(ox+(.5+block.x/ww)*mw,oy+(.5+block.y/wh)*mh,block.w*mw/ww,block.h*mh/wh);
      for (const mark of [...m.targets,{...m.player,id:"Você"}]) {
        const px=ox+(.5+mark.x/ww)*mw,py=oy+(.5+mark.y/wh)*mh;
        text(mark.objective?"◆":"•",px,py,mark.id==="Você"||mark.objective?gold:light);
      }
      size=mh+45;
    } else if (m.page==="community") {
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
    text(size>limit-top?"↑ ↓ · rolar     Tab · selecionar     ESC · voltar":"Tab · selecionar     ESC · voltar",left,y+h-19,dim,14);
    ctx.restore();
    return true;
  }
}
