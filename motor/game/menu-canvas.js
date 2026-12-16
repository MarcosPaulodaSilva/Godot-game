import { drawDistrict } from "./data/district-props.js";
import { clockLabel } from "./clock.js";
import { drawGauge, drawListButton, drawPanelFrame } from "./panel-art.js";
import { drawSkillIcon } from "./skill-icons.js";
import { trackableStatuses } from "./campaign.js";
import { secondaryLabels } from "./progression.js";
import { itemFor } from "./equipment.js";
import { fameTier } from "./social.js";
import { itemIcon } from "./item-art.js";
import { wrapText } from "../engine/text-layout.js";
import { drawPrologue } from "./prologue.js";

const labels={pause:"Pausa",intro:"Chegada à vila",skills:"Habilidades",stash:"Baú da jornada",title:"Projeto R · Vadronia",laboratory:"Laboratório",resume:"Continuar",inventory:"Inventário",character:"Personagem",journal:"Diário",letter:"Correspondência",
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
const decimal=n=>Number(n).toLocaleString("pt-BR",{maximumFractionDigits:2});
const format = (id,n) => id==="ward"?`${Math.round(n*100)}%`:id==="parry"?`${Math.round(n*1000)} ms`:decimal(n);
const itemSummary=item=>[item.effect?.heal&&`${item.effect.heal} PV`,item.effect?.stamina&&`${item.effect.stamina} de fôlego`].filter(Boolean).join(" · ");
const signed=(id,n)=>(n>0?"+":"−")+format(id,Math.abs(n));
const good="#9fd49a",bad="#efaa8b";
const shopNames={brunna:"Brunna",otto:"Otto",mathilde:"Mathilde"};
const slotIcon={main:"iron_sword",secondary:"round_shield",bow:"shortbow",ring1:"ring",ring2:"ring"};
// Equipment figure after Flare's inventory: hands, rings and weapons at the sides, armour down the middle.
const figure=[["hands",0,0],["head",1,0],["amulet",2,0],["ring1",0,1],["torso",1,1],["ring2",2,1],
  ["main",0,2],["legs",1,2],["secondary",2,2],["bow",0,3],["boots",1,3]];

function wrap(ctx,value,width,size=16) {
  ctx.font=`${size}px system-ui, sans-serif`;
  return wrapText(ctx,String(value??""),width);
}

// The arrival in Grünwald (0.10.102): instead of a big empty box over a dark screen, the
// village stays in view between two cinema bars, and the text is set large at the bottom,
// like the opening shot of a film. Enter or a click on the button begins; ESC skips.
const serif="Georgia, 'Times New Roman', serif";
function serifLines(ctx,value,width,size) {
  ctx.font=`${size}px ${serif}`;
  return wrapText(ctx,String(value??""),width);
}

export class MenuCanvas {
  drawIntro(ctx,m,width,height) {
    ctx.save();
    const bar=Math.round(Math.min(56,height*.1));
    const fade=ctx.createLinearGradient?.(0,height*.35,0,height);
    fade?.addColorStop(0,"rgba(6,9,11,0)");fade?.addColorStop(.5,"rgba(6,9,11,.8)");fade?.addColorStop(1,"rgba(6,9,11,.94)");
    ctx.fillStyle=fade??"rgba(6,9,11,.6)";ctx.fillRect(0,0,width,height);
    ctx.fillStyle="#050709";ctx.fillRect(0,0,width,bar);ctx.fillRect(0,height-bar,width,bar);
    const small=height<420,size=small?15:19,lineH=Math.round(size*1.45);
    const textW=Math.min(780,width-80),left=Math.round((width-textW)/2);
    const lines=m.paragraphs.flatMap((p,i)=>[...(i?[""]:[]),...serifLines(ctx,p,textW,size)]);
    const buttonH=small?30:36,block=(small?30:42)+lines.length*lineH+(small?10:18)+buttonH;
    let y=Math.max(bar+8,height-bar-14-block);
    // Chapter heading with a gold rule.
    ctx.font=`bold ${small?22:30}px ${serif}`;
    ctx.fillStyle="rgba(0,0,0,.6)";ctx.fillText("Chegada à vila",left+2,y+(small?22:30)+2);
    ctx.fillStyle="#e8bf78";ctx.fillText("Chegada à vila",left,y+(small?22:30));
    ctx.fillRect(left,y+(small?28:38),110,2);
    y+=small?30:42;
    ctx.font=`${size}px ${serif}`;
    for (const line of lines) {
      y+=lineH;
      if (!line) continue;
      ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillText(line,left+1,y-4+1);
      ctx.fillStyle="#efe6cf";ctx.fillText(line,left,y-4);
    }
    y+=small?10:18;
    ctx.font=`${small?15:17}px system-ui, sans-serif`;
    const label="Entrar na vila",bw=ctx.measureText(label).width+44;
    const bx=left+textW-bw;
    drawListButton(ctx,bx,y,bw,buttonH,{focused:true});
    ctx.fillStyle="#f4ecd8";ctx.fillText(label,bx+24,y+buttonH/2+6);
    this.hit.push({x:bx,y,w:bw,h:buttonH,action:"begin",value:undefined});
    this.panelRect={x:0,y:0,w:width,h:height};
    ctx.font="13px system-ui, sans-serif";ctx.fillStyle="#9aa8a4";
    const hint="Enter · começar     ESC · pular";
    ctx.fillText(hint,left,height-bar/2+5);
    ctx.restore();
    return true;
  }

  constructor(menus,icons) {
    this.menus=menus;
    this.icons=icons;
    this.offsets=new Map();
    this.hit=[];
    this.dialogueChoices=[];
    this.journalRows=[];
    this.lastPage=null;
    this.focus=0;
    this.regions=[];
    this.limits=new Map();
    this.columns=6;
    this.reveal=false;
    // Drag and drop: sources and targets are collected while drawing, like the click areas.
    this.drags=[];
    this.drops=[];
    this.drag=null;
    this.panelRect=null;
    this.contextAt=null;
    this.contextHits=[];
  }
  // A press on a draggable cell waits for the release: a short press is a click,
  // a press that travels carries the item. Everything else clicks right away.
  press(x,y,button=0) {
    if (this.lastPage!==this.menus.page) return false;
    // Any button skips the opening film.
    if (this.lastPage==="prologue") return this.menus.action("skipPrologue");
    // While the item menu is open, a press picks one of its lines or closes it.
    if (this.menus.contextMenu) {
      const line=this.contextHits.find(h=>x>=h.x && x<h.x+h.w && y>=h.y && y<h.y+h.h);
      if (line && button===0) return this.activate(line);
      this.menus.action("closeContext");
      if (button!==2) return true;
    }
    // Right press on an item opens the actions that fit it, next to the pointer.
    if (button===2) {
      const cell=this.lastPage==="inventory" && this.drags.find(d=>x>=d.x && x<d.x+d.w && y>=d.y && y<d.y+d.h);
      if (!cell) return false;
      this.drag=null;
      if (!this.menus.openContext(cell.source)) return false;
      this.contextAt={x,y,menu:this.menus.contextMenu};
      this.offsets.set("inventory:detail",0);
      return true;
    }
    if (button!==0) return false;
    const source=this.lastPage==="inventory" && this.drags.find(d=>x>=d.x && x<d.x+d.w && y>=d.y && y<d.y+d.h);
    if (!source) return this.click(x,y);
    this.drag={source:source.source,item:source.item,x0:x,y0:y,x,y,moved:false};
    return true;
  }
  move(x,y) {
    this.pointer={x,y};
    // The pointer highlights an action of the item menu, like the arrows do.
    const line=this.menus.contextMenu && this.contextHits.find(h=>x>=h.x && x<h.x+h.w && y>=h.y && y<h.y+h.h);
    if (line) this.menus.contextMenu.focus=line.value;
    const d=this.drag;
    if (!d) return false;
    if (this.lastPage!==this.menus.page) {this.drag=null;return false;}
    d.x=x;d.y=y;
    if (!d.moved && Math.hypot(x-d.x0,y-d.y0)>6) d.moved=true;
    return true;
  }
  // over: whether the release happened on the game screen. Letting go outside the window
  // cancels the drag instead of dropping the item somewhere the player cannot see.
  release(x,y,over=true) {
    const d=this.drag;
    if (!d) return false;
    this.drag=null;
    if (this.lastPage!==this.menus.page) return false;
    if (!d.moved || x==null || y==null) return d.moved?false:this.click(d.x0,d.y0);
    const inside=(r,px,py)=>!!r && px>=r.x && px<r.x+r.w && py>=r.y && py<r.y+r.h;
    const target=this.drops.find(r=>inside(r,x,y));
    let to=target?.target;
    if (!to && over && !inside(this.panelRect,x,y)) to={kind:"ground"};
    if (!to) return false;
    const handled=this.menus.action("place",{from:d.source,to});
    if (handled) this.offsets.set("inventory:detail",0);
    return handled;
  }
  cancelDrag() {this.drag=null;}
  // Mouse wheel: each scrolling area of the panel keeps its own offset.
  wheel(x,y,delta) {
    if (this.lastPage!==this.menus.page || !delta) return false;
    const area=this.regions.find(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h);
    const key=area?.key??this.lastPage;
    this.scroll(key,Math.sign(delta)*72);
    return true;
  }
  scroll(key,amount) {
    const max=this.limits.get(key)??Infinity;
    this.offsets.set(key,Math.max(0,Math.min(max,(this.offsets.get(key)??0)+amount)));
  }
  click(x,y) {
    if (this.lastPage!==this.menus.page) return false;
    const target=this.hit.find(h=>x>=h.x && x<h.x+h.w && y>=h.y && y<h.y+h.h);
    if (!target) return false;
    return this.activate(target);
  }
  activate({action,value}) {
    const handled=this.menus.action(action,value);
    if (handled && (action==="select" || action==="slot")) this.offsets.set("inventory:detail",0);
    // A new set of answers starts at the first one, for keyboard and gamepad alike.
    if (handled && ["choose","history","chapter","track"].includes(action)) {
      this.focus=0;
      this.offsets.set(this.menus.page,0);
    }
    return handled;
  }
  revealDialogueChoice(index) {
    this.focus=index;
    const {y,h,top,limit}=this.dialogueChoices[index];
    const offset=this.offsets.get("dialogue")??0;
    const visibleY=y-offset;
    if (visibleY<top) this.scroll("dialogue",visibleY-top);
    else if (visibleY+h>limit) this.scroll("dialogue",visibleY+h-limit);
    return true;
  }
  key(code) {
    if (this.menus.key(code)) {
      if (this.menus.page==="dialogue" && code==="KeyE") {this.focus=0;this.offsets.set("dialogue",0);}
      return true;
    }
    if (this.lastPage!==this.menus.page) return false;
    const dialogue=this.lastPage==="dialogue";
    const choice=dialogue && this.dialogueChoices[this.focus];
    const visible=choice && this.hit.find(target=>target.value===choice.value);
    if (dialogue && this.dialogueChoices.length && (code==="Tab" || code==="FocusPrevious")) {
      const count=this.dialogueChoices.length;
      const next=code==="Tab" && !visible?this.focus:(this.focus+count+(code==="Tab"?1:-1))%count;
      return this.revealDialogueChoice(next);
    }
    // Journal entries can be below the fold. Navigate the complete list and reveal the selection.
    if (this.lastPage==="journal" && this.journalRows.length && (code==="Tab" || code==="FocusPrevious")) {
      const count=this.journalRows.length;
      const index=this.pendingRow??this.hit[this.focus]?.journalIndex;
      const next=index==null?(code==="Tab"?0:count-1):(index+count+(code==="Tab"?1:-1))%count;
      const row=this.journalRows[next],offset=this.offsets.get("journal")??0;
      if (row.y-offset<row.top) this.scroll("journal",row.y-offset-row.top-5);
      else if (row.y-offset+row.h>row.limit-18) this.scroll("journal",row.y-offset+row.h-row.limit+20);
      this.focus=-1;
      this.pendingRow=next;
      return true;
    }
    if ((code==="Tab" || code==="FocusPrevious") && this.hit.length) {
      const increment=code==="Tab"?1:-1;
      this.focus=(this.focus+this.hit.length+increment)%this.hit.length;
      return true;
    }
    if (this.lastPage==="inventory") {
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-this.columns,ArrowDown:this.columns}[code];
      if (step) {
        this.menus.action("move",step);
        this.offsets.set("inventory:detail",0);
        this.reveal=true;
        return true;
      }
      if (code==="PageDown" || code==="PageUp") {this.scroll("inventory:detail",code==="PageDown"?120:-120);return true;}
    }
    // ← → change the chosen option in Opções, one step of 25% or on and off.
    if (this.scrollable && (code==="PageDown" || code==="PageUp")) {
      this.scroll(this.lastPage,code==="PageDown"?this.pageStep:-this.pageStep);
      return true;
    }
    if (this.lastPage==="settings" && (code==="ArrowLeft" || code==="ArrowRight")) {
      const target=this.hit[this.focus];
      if (target?.action!=="set") return false;
      const key=target.value.key, now=this.menus.prefs[key];
      const setting=typeof now==="boolean"?code==="ArrowRight":Math.max(0,Math.min(1,now+(code==="ArrowRight"?.25:-.25)));
      return this.menus.action("set",{key,setting});
    }
    if (code==="ArrowDown" || code==="ArrowUp") {
      if (visible) {
        const next=Math.max(0,Math.min(this.dialogueChoices.length-1,this.focus+(code==="ArrowDown"?1:-1)));
        return this.revealDialogueChoice(next);
      }
      // A list that fits on the panel (the pause menu, the title, the saves) is walked with the
      // arrows, like with the d-pad; before, they tried to scroll a page that did not move.
      if (!this.scrollable && this.hit.length) {
        this.focus=(this.focus+this.hit.length+(code==="ArrowDown"?1:-1))%this.hit.length;
        return true;
      }
      this.scroll(this.lastPage,code==="ArrowDown"?120:-120);
      return true;
    }
    if (code==="Enter") {
      const target=dialogue?visible:this.hit[this.focus];
      if (target) return this.activate(target);
    }
    return false;
  }

  draw(ctx,width,height) {
    const m=this.menus.model();
    if (m.page!=="journal") this.pendingRow=null;
    this.hit=[];
    this.dialogueChoices=[];
    this.journalRows=[];
    this.regions=[];
    this.drags=[];
    this.drops=[];
    this.contextHits=[];
    if (m.page!=="inventory") this.drag=null;
    if (!m.page) {this.lastPage=null;return false;}
    if (this.lastPage!==m.page) {
      this.focus=0;this.lastPage=m.page;this.pointer=null;
      if (["pause","dialogue","journal","letter","map"].includes(m.page)) this.offsets.set(m.page,0);
    }
    if (m.page==="intro") return this.drawIntro(ctx,m,width,height);
    if (m.page==="prologue") {
      drawPrologue(ctx,m.time,this.icons,width,height);
      this.panelRect={x:0,y:0,w:width,h:height};
      return true;
    }
    // After the opening the title rises from black instead of cutting in.
    if (m.page==="title" && m.fade>0) {
      const drawn=this.drawPage(ctx,m,width,height);
      ctx.save();ctx.fillStyle=`rgba(5,7,9,${(m.fade*m.fade).toFixed(3)})`;ctx.fillRect(0,0,width,height);ctx.restore();
      return drawn;
    }
    return this.drawPage(ctx,m,width,height);
  }

  drawPage(ctx,m,width,height) {
    ctx.save();
    const dialogue=m.page==="dialogue",pause=m.page==="pause",letter=m.page==="letter",title=m.page==="title";
    ctx.fillStyle=dialogue?"rgba(9,15,18,.16)":"rgba(9,15,18,.76)";
    if (title) {
      // The title opens on Grünwald itself: the scene stays visible behind a soft vignette,
      // with the name set large and a short column of choices in the lower corner.
      const shade=ctx.createLinearGradient?.(0,0,width*.7,0);
      shade?.addColorStop(0,"rgba(9,15,18,.82)");shade?.addColorStop(.55,"rgba(9,15,18,.38)");shade?.addColorStop(1,"rgba(9,15,18,.08)");
      ctx.fillStyle=shade??"rgba(9,15,18,.4)";
    }
    if (!title && !dialogue) ctx.fillStyle="rgba(9,15,18,.6)";
    ctx.fillRect(0,0,width,height);
    // Behind a panel the world sinks into a vignette: the center stays readable, the edges go dark.
    const edge=!title && !dialogue && ctx.createRadialGradient?.(width/2,height/2,Math.min(width,height)*.25,width/2,height/2,Math.max(width,height)*.62);
    if (edge) {
      edge.addColorStop(0,"rgba(4,7,9,0)");edge.addColorStop(1,"rgba(4,7,9,.88)");
      ctx.fillStyle=edge;ctx.fillRect(0,0,width,height);
    }
    const portrait=dialogue && width>=420 && this.icons?.get("portrait:"+m.speaker);
    const portraitGap=10,portraitWidth=portrait?Math.min(120,Math.floor(width/8)):0;
    const portraitSpace=portrait?portraitWidth+portraitGap:0;
    const w=Math.min(dialogue || letter?690:pause?408:m.page==="travel"?520:title?320:860,width-28-portraitSpace);
    ctx.font="16px system-ui, sans-serif";
    const paired=dialogue && m.choices.length===2 && m.choices.every(choice=>ctx.measureText(choice.label).width<(w-70)/2);
    const desiredHeight=dialogue?Math.min(354,98+wrap(ctx,m.text,w-36).length*23+(paired?1:m.choices.length)*39):
      m.page==="travel"?132+wrap(ctx,m.message,484).length*23+(m.schedule?28:0)+(m.curfew?wrap(ctx,m.curfew,484).length*23+5:0)+(m.allowed?78:39):
      pause?123+m.options.length*39:title?(m.editor?229:190):
        letter?Math.max(235,212+(m.after?5:0)+23*(wrap(ctx,m.text,w-36).length+wrap(ctx,m.after??"",w-36).length)):650;
    const centeredX=(width-w)/2;
    const x=title?Math.min(58,centeredX):Math.max(centeredX,14+portraitSpace);
    const h=Math.min(desiredHeight,height-28),y=dialogue?height-h-14:title?Math.min(Math.max(230,height-h-44),height-h-14):(height-h)/2;
    if (w<250 || h<(dialogue?120:title?160:m.page==="travel"?175:210)) {ctx.restore();return false;}
    if (title) {
      // The name sits above the choices; on a short window (640 × 360) it moves up with them.
      const base=Math.min(148,y-82);
      ctx.fillStyle="rgba(0,0,0,.45)";ctx.font="bold 64px Georgia, 'Times New Roman', serif";ctx.fillText("Projeto R",62,base+4);
      ctx.fillStyle=gold;ctx.fillText("Projeto R",58,base);
      ctx.font="italic 26px Georgia, 'Times New Roman', serif";ctx.fillStyle="#e9dcc0";ctx.fillText("Vadronia",62,base+42);
      ctx.fillStyle=gold;ctx.fillRect(60,base+58,150,2);
      // The version sits in the lower right corner, clear of the choices on the left.
      if (m.version) {
        const label="Versão "+m.version;
        ctx.font="13px system-ui, sans-serif";
        const lw=ctx.measureText(label).width,vx=width-lw-20;
        // A dark plate keeps it legible over the lit village.
        ctx.fillStyle="rgba(9,15,18,.72)";ctx.fillRect(vx-8,height-34,lw+16,24);
        ctx.fillStyle="#e9dcc0";ctx.fillText(label,vx,height-17);
      }
    }
    this.panelRect={x,y,w,h};
    drawPanelFrame(ctx,x,y,w,h,{title:dialogue?0:47});
    // The speaker's face beside the conversation, painted at up to three real pixels per point.
    if (portrait) {
      const pw=portraitWidth,ph=Math.round(pw*7/6),px=x-pw-portraitGap,py=y+h-ph;
      drawPanelFrame(ctx,px,py,pw,ph);
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
      ctx.drawImage(portrait,px+4,py+4,pw-8,ph-8);
      ctx.strokeStyle="rgba(217,184,108,.5)";ctx.strokeRect(px+3.5,py+3.5,pw-7,ph-7);
    }
    const left=x+18, top=y+(dialogue?48:59), limit=y+h-(dialogue?42:52), right=x+w-18;
    // Gold lines of 16 px and up are section headings: they take the serif of the titles.
    const text=(str,at,yPos,color=light,size=16)=>{
      ctx.font=color===gold && size>=16?`600 ${size+1}px ${serif}`:`${size}px system-ui, sans-serif`;
      ctx.fillStyle=color;ctx.fillText(String(str),at,yPos);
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
    const button=(str,at,yPos,space,action,value,item,opt={})=>{
      const bh=opt.h??33;
      const index=dialogue?this.dialogueChoices.length:this.hit.length;
      if (dialogue && action==="choose") this.dialogueChoices.push({value,y:yPos+offset,h:bh,top,limit});
      const journalIndex=this.journalRows.length;
      if (m.page==="journal") this.journalRows.push({y:yPos+offset,h:bh,top,limit});
      if (yPos<(opt.top??top) || yPos+bh>(opt.limit??limit)) return;
      if (m.page==="journal" && journalIndex===this.pendingRow) {
        this.focus=this.hit.length;
        this.pendingRow=null;
      }
      const selected=action==="select" && m.selected?.id===value;
      const shift=drawListButton(ctx,at,yPos,space,bh,{focused:index===this.focus || selected,
        accent:selected?rarityColor[item?.rarity]??gold:null});
      ctx.save();ctx.beginPath();ctx.rect(at+4,yPos,space-8,bh);ctx.clip();
      const inset=itemTile(item,at+6+shift,yPos+(bh-25)/2,25)+shift;
      const noteWidth=opt.note?(ctx.font="14px system-ui, sans-serif",ctx.measureText(opt.note).width+10):0;
      if (opt.sub) {
        text(str,at+10+inset,yPos+16,opt.color??light,15);
        text(opt.sub,at+10+inset,yPos+bh-7,opt.subColor??dim,12);
      } else text(str,at+10+inset,yPos+bh/2+6,opt.color??light);
      if (opt.note) text(opt.note,at+space-noteWidth,yPos+bh/2+5,opt.noteColor??gold,14);
      ctx.restore();
      this.hit.push({x:at,y:yPos,w:space,h:bh,action,value,...(m.page==="journal"?{journalIndex}:{})});
    };
    // Square item cell: icon, rarity frame, stack count and selection.
    // A belt space passes stock:true, so it always shows how many are left, even 1 or 0,
    // like the belt on the game screen; elsewhere a single copy needs no number.
    const cell=(item,at,yPos,size,{action,value,selected,count,stock,placeholder,area,drag,drop}={})=>{
      if (area && (yPos+size<=area.top || yPos>=area.limit)) return;
      const visible=!area || yPos>=area.top && yPos+size<=area.limit;
      const carrying=this.drag?.moved;
      if (drop && visible) this.drops.push({x:at,y:yPos,w:size,h:size,target:drop});
      if (drag && item && visible) this.drags.push({x:at,y:yPos,w:size,h:size,source:drag,item});
      const focused=action && this.hit.length===this.focus;
      ctx.fillStyle=selected?"#33494c":focused?"#2c4043":"#182629";ctx.fillRect(at,yPos,size,size);
      const empty=stock && item && !(count>0);
      ctx.strokeStyle=item && !empty?rarityColor[item.rarity]??dim:"#3a4d50";ctx.strokeRect(at+.5,yPos+.5,size-1,size-1);
      if (selected || focused) {ctx.strokeStyle=selected?gold:light;ctx.strokeRect(at-1.5,yPos-1.5,size+3,size+3);}
      if (carrying && drop && this.drag.x>=at && this.drag.x<at+size && this.drag.y>=yPos && this.drag.y<yPos+size) {
        ctx.strokeStyle=good;ctx.strokeRect(at-2.5,yPos-2.5,size+5,size+5);
      }
      const icon=this.icons?.get(item?itemIcon(item):placeholder);
      if (icon) {
        const scale=(size-8)/Math.max(icon.width,icon.height);
        const iw=Math.round(icon.width*scale),ih=Math.round(icon.height*scale);
        ctx.imageSmoothingEnabled=false;
        if (!item) ctx.globalAlpha=.22;
        ctx.drawImage(icon,Math.round(at+(size-iw)/2),Math.round(yPos+(size-ih)/2),iw,ih);
        ctx.globalAlpha=1;
      } else if (item) text(item.name.split(/\s+/).map(w=>w[0]).slice(0,2).join(""),at+8,yPos+size/2+5,rarityColor[item.rarity]??light,14);
      // A belt space with no stock is dimmed, and the zero stays readable on top.
      if (empty) {ctx.fillStyle="rgba(9,15,18,.55)";ctx.fillRect(at+1,yPos+1,size-2,size-2);}
      if (count>1 || stock && item) {
        const label=String(count??0);
        ctx.font="12px system-ui, sans-serif";
        const lw=ctx.measureText(label).width+6;
        ctx.fillStyle="rgba(9,15,18,.85)";ctx.fillRect(at+size-lw-2,yPos+size-15,lw,13);
        text(label,at+size-lw+1,yPos+size-4,empty?bad:light,12);
      }
      if (action && (!area || yPos>=area.top && yPos+size<=area.limit)) this.hit.push({x:at,y:yPos,w:size,h:size,action,value});
    };
    // A soft fade and an arrow at the foot of a column that has more below.
    const moreBelow=(at,space,bottom)=>{
      const fade=ctx.createLinearGradient?.(0,bottom-30,0,bottom-14);
      fade?.addColorStop(0,"rgba(19,34,37,0)");fade?.addColorStop(1,"rgba(19,34,37,1)");
      ctx.fillStyle=fade??"rgba(19,34,37,.7)";ctx.fillRect(at-4,bottom-30,space+8,16);
      ctx.fillStyle="#132225";ctx.fillRect(at-4,bottom-14,space+8,16);
      const label="▼ mais abaixo";
      ctx.font="11px system-ui, sans-serif";
      text(label,at+space/2-ctx.measureText(label).width/2,bottom-4,gold,11);
    };
    const heading=dialogue?m.context?.name??m.speakerName??"Conversa":
      m.page==="slots" && m.launching?"Escolher jornada":title?"Jornada":labels[m.page]??m.page;
    ctx.font=`600 27px ${serif}`;
    ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillText(heading,left+1,y+39);
    ctx.fillStyle=gold;ctx.fillText(heading,left,y+37);
    if (dialogue && m.context?.role) {
      ctx.font="14px system-ui, sans-serif";
      const roleX=right-ctx.measureText(m.context.role).width;
      if (roleX>left+w*.45) text(m.context.role,roleX,y+37,dim,14);
    }
    if (pause && m.version) {
      ctx.font="13px system-ui, sans-serif";
      const label="v"+m.version;
      text(label,right-ctx.measureText(label).width,y+35,dim,13);
    }
    ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,limit-top);ctx.clip();
    const offset=this.offsets.get(m.page)??0;
    const column=(at,space,start=0)=>{
      let row=top-offset+start;
      return {
        // shown: how many characters to print (the conversation types in); the lines are laid out
        // for the whole text, so nothing moves while it appears.
        label:(v,color,width=space,shown=Infinity)=>{
          for (const line of wrap(ctx,v,width)) {
            if (shown>0) text(shown>=line.length?line:line.slice(0,shown),at,row+18,color);
            shown-=line.length+1;row+=23;
          }
          row+=5;
        },
        item:(v,item,size)=>{
          const inset=itemTile(item,at,row+1,size);
          const lines=wrap(ctx,v,space-inset);
          for (const [i,line] of lines.entries()) text(line,at+inset,row+18+i*23,rarityColor[item?.rarity]??light);
          row+=Math.max(inset?size+1:0,lines.length*23)+5;
        },
        btn:(v,action,value,item,opt={})=>{button(v,at,row,opt.width??space,action,value,item,opt);row+=(opt.h??33)+6;},
        // A free-form block of height h drawn by paint(y) at the current row.
        block:(h,paint)=>{paint(row);row+=h;},
        get height(){return row+offset-top;}
      };
    };
    const full=column(left,right-left);
    let size=0;
    if (m.page==="inventory") {
      const T=44,G=6,cols=Math.max(3,Math.min(6,Math.floor(((right-left)*.37+G)/(T+G))));
      this.columns=cols;
      const bagW=cols*T+(cols-1)*G, dollX=left+bagW+18, dollW=3*T+2*12, infoX=dollX+dollW+20, infoW=right-infoX;
      // Backpack: coins, load, categories and the item grid.
      // On a narrow panel the coins keep their place next to the order button.
      const narrow=bagW<220;
      const sorts=["type","rarity","weight"], sortLabel=(narrow?"":"Ordem · ")+{type:"tipo",rarity:"raridade",weight:"peso"}[m.sort];
      ctx.font="16px system-ui, sans-serif";
      const sortW=narrow?ctx.measureText("raridade").width+22:118;
      const purse=ctx.measureText(`Mochila · ${m.coins} coroas`).width<=bagW-sortW-8?`Mochila · ${m.coins} coroas`:`${m.coins} coroas`;
      text(purse,left,top+16,gold,16);
      button(sortLabel,left+bagW-sortW,top,sortW,"sort",sorts[(sorts.indexOf(m.sort)+1)%3],null,{h:22,color:dim});
      const over=m.weight>m.capacity, load=Math.min(1,m.weight/m.capacity);
      text(`${decimal(m.weight)} / ${decimal(m.capacity)} kg`,left,top+43,over?bad:dim,13);
      ctx.fillStyle="#22302f";ctx.fillRect(left+104,top+35,bagW-104,7);
      ctx.fillStyle=over?bad:load>.85?"#d9b46a":"#7f9b84";ctx.fillRect(left+104,top+35,(bagW-104)*load,7);
      const warning=over?wrap(ctx,"Sobrecarga · mais lento e cansa mais",bagW,12):[];
      warning.forEach((line,i)=>text(line,left,top+61+i*15,bad,12));
      let tabTop=top+54+warning.length*15;
      const tabNames={all:"Tudo",weapon:"Armas",armor:"Trajes",consumable:"Uso",materials:"Outros"};
      const tabs=m.slotFilter?[["all","Tudo"],[m.category,"✕ "+m.slotFilter]]:m.categories.map(id=>[id,tabNames[id]]);
      let tx=left;
      ctx.font="13px system-ui, sans-serif";
      // The tabs share the grid's width; when the labels do not fit, the padding shrinks
      // instead of pushing "Outros" past the column (it was cut at 640 × 360).
      const pad=Math.max(3,(bagW-tabs.reduce((n,[,l])=>n+ctx.measureText(l).width,0)-(tabs.length-1)*4)/tabs.length/2);
      for (const [id,label] of tabs) {
        ctx.font="13px system-ui, sans-serif";
        const tw=ctx.measureText(label).width+pad*2;
        // A tab that would cross into the equipment column starts a second row.
        if (tx>left && tx+tw>left+bagW+3) {tx=left;tabTop+=28;}
        const active=id===m.category;
        const focused=this.hit.length===this.focus;
        drawListButton(ctx,tx,tabTop,tw,24,{focused:false});
        if (active || focused) {ctx.fillStyle=active?"rgba(217,184,108,.16)":"rgba(255,240,200,.06)";ctx.fillRect(tx,tabTop,tw,24);}
        if (focused) {ctx.strokeStyle="rgba(217,184,108,.85)";ctx.strokeRect(tx+.5,tabTop+.5,tw-1,23);}
        if (active) {ctx.fillStyle=gold;ctx.fillRect(tx,tabTop+22,tw,2);}
        text(label,tx+pad,tabTop+17,active?gold:dim,13);
        this.hit.push({x:tx,y:tabTop,w:tw,h:24,action:"filter",value:id===m.category && m.slotFilter?"all":id});
        tx+=tw+4;
      }
      const grid={top:tabTop+34,limit};
      this.regions.push({x:left,y:grid.top,w:bagW,h:limit-grid.top,key:"inventory:bag"});
      const rows=Math.ceil(m.visible.length/cols), gridH=rows*(T+G)-G;
      this.limits.set("inventory:bag",Math.max(0,gridH-(limit-grid.top)));
      if (this.reveal) {
        const at=m.visible.findIndex(row=>row.id===m.selected?.id);
        if (at>=0) {
          const y0=Math.floor(at/cols)*(T+G), view=limit-grid.top, current=this.offsets.get("inventory:bag")??0;
          if (y0<current) this.offsets.set("inventory:bag",y0);
          else if (y0+T>current+view) this.offsets.set("inventory:bag",y0+T-view);
        }
        this.reveal=false;
      }
      const bagOffset=Math.min(this.offsets.get("inventory:bag")??0,this.limits.get("inventory:bag"));
      this.offsets.set("inventory:bag",bagOffset);
      ctx.save();ctx.beginPath();ctx.rect(left-3,grid.top-3,bagW+6,limit-grid.top+3);ctx.clip();
      // The free spaces of the bag are drawn as empty pockets down to the foot of the column,
      // so one potion reads as one item in a bag and not as a lone square on a bare panel.
      const shownRows=Math.max(rows,Math.ceil((limit-grid.top+bagOffset)/(T+G)));
      for (let i=m.visible.length;i<shownRows*cols;i++) {
        const ex=left+(i%cols)*(T+G),ey=grid.top+Math.floor(i/cols)*(T+G)-bagOffset;
        if (ey+T<=grid.top || ey+T>limit) continue;
        ctx.fillStyle="#0e171a";ctx.fillRect(ex,ey,T,T);
        ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(ex,ey,T,2);ctx.fillRect(ex,ey,2,T);
        ctx.fillStyle="rgba(217,184,108,.05)";ctx.fillRect(ex+1,ey+T-1,T-1,1);ctx.fillRect(ex+T-1,ey+1,1,T-1);
        ctx.strokeStyle="#22323556";ctx.lineWidth=1;ctx.strokeRect(ex+.5,ey+.5,T-1,T-1);
      }
      m.visible.forEach((row,i)=>cell(row.item,left+(i%cols)*(T+G),grid.top+Math.floor(i/cols)*(T+G)-bagOffset,T,
        {action:"select",value:row.id,selected:m.selected?.id===row.id && !m.selected.equipped,count:row.free,area:grid,
          drag:{kind:"bag",id:row.id,count:m.selected?.id===row.id && !m.selected.equipped?m.selected.amount:row.free}}));
      ctx.restore();
      // The bag takes back worn pieces dropped anywhere over the grid column.
      this.drops.push({x:left-3,y:tabTop,w:bagW+6,h:limit-tabTop,target:{kind:"bag"}});
      if (!m.visible.length) {
        const note=m.slotFilter?"Nenhuma peça para este espaço.":"Nada nesta categoria.";
        ctx.font="14px system-ui, sans-serif";
        ctx.fillStyle="rgba(14,23,26,.9)";ctx.fillRect(left,grid.top+2,Math.min(bagW,ctx.measureText(note).width+16),24);
        text(note,left+8,grid.top+19,dim,14);
      }

      // Equipment figure, belt and summary share one column. On a short window (640 × 360)
      // it scrolls like the bag and the item sheet: the belt and the last lines of the
      // summary were cut off before, with no way to reach them.
      ctx.fillStyle="#304246";ctx.fillRect(dollX-10,top,1,limit-top);ctx.fillRect(infoX-10,top,1,limit-top);
      const rowGap=limit-top<420?6:10;
      const dollArea={top:top+24,limit};
      this.regions.push({x:dollX-6,y:top,w:dollW+12,h:limit-top,key:"inventory:doll"});
      const dollOffset=Math.min(this.offsets.get("inventory:doll")??0,this.limits.get("inventory:doll")??0);
      text("Equipamento",dollX,top+16,gold,16);
      ctx.save();ctx.beginPath();ctx.rect(dollX-4,dollArea.top,dollW+8,limit-dollArea.top);ctx.clip();
      const worn=Object.fromEntries(m.equipment.map(slot=>[slot.slot,slot.id]));
      for (const [slot,col,row] of figure) {
        const id=worn[slot];
        cell(itemFor(id),dollX+col*(T+12),top+28+row*(T+rowGap)-dollOffset,T,{action:"slot",value:slot,area:dollArea,
          selected:!!id && m.selected?.equipped && m.selected.equipSlot===slot,placeholder:slotIcon[slot]??slot,
          drag:{kind:"slot",slot},drop:{kind:"slot",slot}});
      }
      let dy=top+28+4*(T+rowGap)+2-dollOffset;
      // Belt: three shortcuts read during play with 1, 2 and 3.
      text("Cinto · teclas 1 2 3",dollX,dy+13,gold,13);
      for (const slot of m.belt) {
        const bx=dollX+slot.index*(T+12), by=dy+20;
        cell(slot.item,bx,by,T,{action:"beltSlot",value:slot.index,count:slot.count,stock:true,placeholder:"red_tonic",area:dollArea,
          selected:!!slot.id && m.selected?.id===slot.id && !m.selected.equipped,
          drag:{kind:"belt",index:slot.index},drop:{kind:"belt",index:slot.index}});
        text(String(slot.index+1),bx+4,by+13,slot.id?light:dim,11);
      }
      dy+=20+T+8;
      const sum=m.summary;
      for (const [line,color] of [[`Direito · ${secondaryLabels[m.secondaryAction]}`,dim],
        [`Dano ${sum.damage} · Armadura ${sum.defense}`,light],sum.reduction>0?[`Armadura reduz ${Math.round(sum.reduction*100)}% do dano`,dim]:null,
        [`PV ${sum.hp}/${sum.maxHp}`,light],[`Fôlego ${Math.floor(sum.stamina)}/${sum.maxStamina}`,light],sum.ward?[`Proteção arcana ${Math.round(sum.ward*100)}%`,light]:null].filter(Boolean)) {
        for (const part of wrap(ctx,line,dollW,13)) {text(part,dollX,dy+13,color,13);dy+=18;}
      }
      ctx.restore();
      const dollMax=Math.max(0,dy+dollOffset-limit);
      this.limits.set("inventory:doll",dollMax);
      // A column that continues below shows it, so the belt is not mistaken for missing.
      if (dollMax>0 && dollOffset<dollMax) moreBelow(dollX,dollW,limit);
      // Item sheet with its own scroll.
      const sheet={top,limit};
      this.regions.push({x:infoX,y:top,w:infoW,h:limit-top,key:"inventory:detail"});
      const detailOffset=this.offsets.get("inventory:detail")??0;
      ctx.save();ctx.beginPath();ctx.rect(infoX,top,infoW,limit-top);ctx.clip();
      let iy=top-detailOffset;
      const line=(value,color=light,size=15,gap=4)=>{
        for (const part of wrap(ctx,value,infoW,size)) {text(part,infoX,iy+size+2,color,size);iy+=size+6;}
        iy+=gap;
      };
      const act=(label,action,value)=>{button(label,infoX,iy,infoW,action,value,null,{top:sheet.top,limit:sheet.limit});iy+=39;};
      if (m.selected) {
        const sel=m.selected,{item}=sel;
        cell(item,infoX,iy,T,{});
        const kind=gearName[item.family]??itemKind[item.type]??slotName[item.slot]??"Item";
        const titleLines=wrap(ctx,item.name+(sel.refined?` +${sel.refined}`:""),infoW-T-10,17);
        titleLines.forEach((part,i)=>text(part,infoX+T+10,iy+17+i*21,rarityColor[item.rarity]??light,17));
        text(`${rarities[item.rarity]??item.rarity} · ${kind}`,infoX+T+10,iy+17+titleLines.length*21,dim,13);
        iy+=Math.max(T,titleLines.length*21+18)+10;
        line(item.desc,light,14,6);
        if (sel.refined) line(`Aprimorada por Brunna · ${sel.refined} de ${sel.refineMax}`,gold,13);
        else if (sel.refineMax) line(`Brunna pode aprimorar ${sel.refineMax===1?"uma vez":`${sel.refineMax} vezes`} na forja`,dim,13);
                if (sel.equipped) line(`Em uso · ${slotName[sel.equipSlot]}`,gold,13);
        else if (sel.replaces) line(`Substitui ${sel.replaces} · ${slotName[sel.equipSlot]}`,dim,13);
        for (const stat of sel.stats) {
          const label=stat.value?`${stats[stat.id]??stat.id} ${format(stat.id,stat.value)}`:stats[stat.id]??stat.id;
          text(label,infoX,iy+15,stat.value?light:dim,14);
          if (stat.delta) {
            ctx.font="14px system-ui, sans-serif";
            text(signed(stat.id,stat.delta),infoX+ctx.measureText(label).width+10,iy+15,stat.delta>0?good:bad,14);
          }
          iy+=21;
        }
        if (sel.stats.length) iy+=4;
        const preview=sel.preview;
        if (preview && item.family) {
          const hit=sel.equipSlot==="secondary"?preview.secondaryAttack:{...preview.attack,damage:preview.damage,cost:preview.attackCost};
          line(`Golpe · ${hit.damage} de dano · ${decimal(hit.cost.toFixed(1))} de fôlego · ${Math.round(hit.windup*1000)} ms`,dim,13);
          if (sel.equipSlot!=="secondary" && preview.secondaryAttack) {
            const alt=preview.secondaryAttack;
            line(`Direito · ${alt.maxDamage?`${alt.damage}–${alt.maxDamage}`:alt.damage} de dano · ${decimal(alt.cost.toFixed(1))} de fôlego`,dim,13);
          } else if (preview.hasShield) line("Direito · erguer escudo",dim,13);
        }
        if (sel.use) {
          if (sel.use.heal) line(`Recupera ${sel.use.heal} PV`,good,14,0);
          // Vitality and Intelligence raise every heal, so the sheet shows where the extra comes from.
          if (sel.use.heal && sel.use.healBonus>0) line(`${sel.use.baseHeal} de base + ${sel.use.healBonus} de Vitalidade e Inteligência`,dim,13,0);
          if (sel.use.stamina) line(`Recupera ${sel.use.stamina} de fôlego`,good,14,0);
          line(sel.use.key?`Cinto · tecla ${this.menus.keys.name("belt"+sel.use.key)} durante o jogo`:"Fora do cinto · arraste para um espaço ou aperte 1, 2 ou 3",dim,13);
          iy+=4;
        }
        if (sel.stowed) line(`Volta à mochila · ${sel.stowed}`,dim,13);
        // Where the item comes from and what Grünwald does with it, read from the game rules.
        const contextLines=(title,rows)=>{
          if (!rows.length) return;
          iy+=2;line(title,gold,13,0);
          // Bullets with a hanging indent, so a wrapped line never looks like a new entry.
          for (const row of rows) {
            wrap(ctx,row,infoW-14,13).forEach((part,i)=>{
              if (iy+18>=sheet.top && iy<sheet.limit) {
                if (!i) text("•",infoX+2,iy+14,dim,13);
                text(part,infoX+14,iy+14,dim,13);
              }
              iy+=18;
            });
          }
          iy+=4;
        };
        const buyers=sel.sale.buyers.map(id=>shopNames[id]).join(" ou ");
        line(`${decimal(item.weight)} kg · ${sel.sale.value?`vale ${sel.sale.value} coroas com ${buyers}`:"não se vende"}`,dim,13);
        if (sel.use) act("Usar","use");
        if (item.slot) {
          if (item.slot==="ring") act("Espaço · "+slotName[sel.equipSlot],"ringSlot",sel.equipSlot==="ring1"?"ring2":"ring1");
          if (item.family==="daggers") act("Espaço · "+slotName[sel.equipSlot],"handSlot",sel.equipSlot==="main"?"secondary":"main");
          if (sel.equipped) act("Desequipar","unequip",sel.equipSlot);
          else if (!sel.fits) line(item.type==="shield"?"Equipe uma espada na mão principal.":"Equipe uma adaga na mão principal.",dim,13);
          else if (sel.count>sel.copies) act("Equipar","equip");
          else line("Todas as cópias já estão equipadas.",dim,13);
        }
        if (!sel.equipped && sel.free>0) {
          if (!sel.drop.allowed) line(sel.drop.problem,dim,13);
          else {
            if (sel.free>1) {
              // Quantity for dropping or dragging part of a stack.
              const bw=30,opt={h:26,top:sheet.top,limit:sheet.limit};
              text("Quantidade",infoX,iy+18,dim,13);
              ctx.font="13px system-ui, sans-serif";
              let qx=infoX+ctx.measureText("Quantidade").width+10;
              button("−",qx,iy,bw,"amount",-1,null,opt);qx+=bw+4;
              const label=`${sel.amount} de ${sel.free}`;
              ctx.font="14px system-ui, sans-serif";
              text(label,qx+4,iy+18,light,14);qx+=ctx.measureText(label).width+12;
              button("+",qx,iy,bw,"amount",1,null,opt);qx+=bw+4;
              if (qx+50<=infoX+infoW) button("Tudo",qx,iy,50,"amount","all",null,opt);
              iy+=32;
            }
            act(`Largar no chão${sel.amount>1?` · ${sel.amount}`:""}`,"drop");
          }
        }
        iy+=4;
        contextLines("Serve para",sel.context.uses);
        contextLines("Onde achar",sel.context.origins);
      } else {
        line("Selecione um item na mochila ou uma peça no equipamento.",light,14);
        line("Um espaço vazio do equipamento mostra o que serve nele.",dim,13);
        line("Arraste uma peça para o equipamento, um tônico para o cinto ou um item para fora do painel para largá-lo no chão.",dim,13);
        line(`Durante o jogo, as teclas ${["belt1","belt2","belt3"].map(id=>this.menus.keys.name(id)).join(", ").replace(/, ([^,]*)$/," e $1")} bebem o que estiver no cinto.`,dim,13);
      }
      ctx.restore();
      this.limits.set("inventory:detail",Math.max(0,iy+detailOffset-limit));
      if (detailOffset>this.limits.get("inventory:detail")) this.offsets.set("inventory:detail",this.limits.get("inventory:detail"));
      if (detailOffset<this.limits.get("inventory:detail")) moreBelow(infoX,infoW,limit);
      if (bagOffset<this.limits.get("inventory:bag")) moreBelow(left,bagW,limit);
      size=limit-top;
    } else if (m.page==="title") {
      full.btn("Jogar","play");full.btn("Opções","settings");
      if (m.editor) full.btn("Editor de cenários","editor");
    } else if (m.page==="intro") {
      for (const paragraph of m.paragraphs) full.label(paragraph);
      full.btn("Entrar na vila","begin");
    } else if (m.page==="laboratory") {
      full.label(`${m.zone} · ${m.hour.toFixed(1)}h · PV ${m.resources.hp} · ${m.enemies.length} inimigos`,gold);
      full.btn("Marcar ponto de teste","mark");full.btn("Repetir ponto de teste","repeat");
      for (const [id,label] of [[8,"Manhã"],[18.5,"Entardecer"],[21,"Noite"]]) full.btn(label,"hour",id);
      for (const [id,label] of [["village","Grünwald"],["city","Vadronia"],["hall","Salão"],["archives","Arquivo"],["crypt","Cripta"],["oficina","Oficina (cenário do editor)"]]) full.btn("Visitar "+label,"visit",id);
    } else if (m.page==="pause") {
      const rowHeight=Math.min(33,Math.floor((limit-top)/m.options.length)-6);
      for (const id of m.options) {
        const note=[id==="journal" && m.letter?"Carta nova":null,m.shortcuts[id]].filter(Boolean).join(" · ");
        full.btn(labels[id],id,undefined,null,{note,h:Math.max(26,rowHeight)});
      }
    } else if (m.page==="character") {
      // Level and experience as a gauge, life and breath beside it; then one row per attribute
      // with its value, a bar of 25 marks and +1 when there are points to spend.
      const span=right-left;
      full.block(58,y=>{
        text(`Nível ${m.level}`,left,y+18,gold,20);
        text(`XP ${m.xp}/${m.nextXp}`,left+96,y+17,dim,13);
        drawGauge(ctx,left+96,y+24,Math.min(240,span*.32),6,m.nextXp?m.xp/m.nextXp:1,{fill:"#c79a3e",light:"#f2d58c"});
        const gx=left+Math.min(360,span*.45),gw=Math.min(200,span*.24);
        text(`PV ${m.hp}/${m.maxHp}`,gx,y+17,light,13);
        drawGauge(ctx,gx,y+24,gw,6,m.hp/m.maxHp,{fill:"#b33a33",light:"#e8706a"});
        text(`Fôlego ${Math.floor(m.stamina)}/${m.maxStamina}`,gx+gw+18,y+17,light,13);
        drawGauge(ctx,gx+gw+18,y+24,Math.min(160,right-gx-gw-18),6,m.stamina/m.maxStamina,{fill:"#c8b26a",light:"#efe2a5"});
        text(m.points?`${m.points} ${m.points>1?"pontos":"ponto"} para distribuir`:"Nenhum ponto para distribuir",left,y+50,m.points?good:dim,13);
      });
      full.btn("Habilidades no R","skills");
      for (const [id,n] of Object.entries(m.attributes)) full.block(54,y=>{
        ctx.fillStyle="rgba(255,240,200,.03)";ctx.fillRect(left,y,span,48);
        ctx.fillStyle="rgba(217,184,108,.12)";ctx.fillRect(left,y+48,span,1);
        text(attrs[id],left+10,y+20,light,16);
        ctx.font=`600 20px ${serif}`;ctx.fillStyle=gold;ctx.textAlign="right";ctx.fillText(String(n),left+150,y+21);ctx.textAlign="left";
        const canInvest=m.points && n<25,barX=left+166,barW=Math.max(60,right-barX-(canInvest?84:12));
        const pip=barW/25;
        for (let i=0;i<25;i++) {
          ctx.fillStyle=i<n?(i<5?"#8c7440":"#d9b86c"):"#1a2427";
          ctx.fillRect(Math.round(barX+i*pip),y+11,Math.max(2,Math.round(pip)-2),10);
        }
        text(m.attributeInfo[id].desc,left+10,y+40,dim,12);
        if (canInvest) button("+1",right-72,y+6,72,"invest",id,null,{h:26,color:good});
        else if (n===25) text("máximo",right-58,y+20,dim,12);
      });
      const facts=[...Object.entries(m.bonuses).map(([id,n])=>`${stats[id]??id} ${format(id,n)}`),
        `Dano por impacto ${m.derived.damage}`,`Armadura ${m.derived.defense} · −${Math.round(m.derived.reduction*100)}% de dano físico`,
        `Fôlego por segundo ${m.derived.recovery.toFixed(1)}`,`Esquiva ${m.derived.dodgeCost.toFixed(1)} de fôlego`,
        ...(m.derived.hasShield?[`Aparo ${Math.round(m.derived.parry*1000)} ms`,`Bloqueio ${m.derived.blockCost.toFixed(1)} de fôlego`]:[]),
        `Proteção arcana ${Math.round(m.derived.ward*100)}%`,`Cura extra ${m.derived.tonicBonus}`];
      full.label("Em combate",gold);
      const half=Math.floor(span/2);
      full.block(Math.ceil(facts.length/2)*21+8,y=>facts.forEach((fact,i)=>text(fact,left+(i%2)*half,y+14+Math.floor(i/2)*21,light,13)));
      full.btn("Redistribuir atributos e habilidades","reset");
      full.btn("Voltar ao inventário","inventory");
      const guard=m.companion;
      if (guard && (guard.duty!=="post" || guard.hp===0)) full.label(`Konrad · ${guard.activity} · ${guard.hp}/${guard.maxHp} PV`,gold);
    } else if (m.page==="skills") {
      full.label(`Pontos de habilidade · ${m.points}`,m.points?good:gold);
      if (m.cooldown>0) full.label(`Próximo uso do R em ${m.cooldown.toFixed(1)} s`,dim);
      const span=right-left;
      for (const skill of m.list) {
        // A card per skill: its icon, name, rank marks, what it does and what it costs.
        const known=skill.rank>0,bound=m.active===skill.id;
        full.block(66,y=>{
          ctx.fillStyle=bound?"rgba(217,184,108,.09)":"rgba(255,240,200,.03)";ctx.fillRect(left,y,span,60);
          ctx.strokeStyle=bound?"rgba(217,184,108,.6)":"rgba(217,184,108,.14)";ctx.lineWidth=1;ctx.strokeRect(left+.5,y+.5,span-1,59);
          ctx.fillStyle="#0e161a";ctx.fillRect(left+8,y+8,44,44);
          ctx.strokeStyle=known?"rgba(196,160,255,.6)":"#2a3538";ctx.strokeRect(left+8.5,y+8.5,43,43);
          drawSkillIcon(ctx,skill.id,left+10,y+10,40,!known);
          ctx.font=`600 17px ${serif}`;ctx.fillStyle=known?gold:dim;ctx.fillText(skill.name,left+64,y+22);
          let px=left+72+ctx.measureText(skill.name).width;
          for (let i=0;i<skill.max;i++) {
            ctx.fillStyle=i<skill.rank?"#c4a0e6":"#2a3135";ctx.fillRect(px+i*12,y+12,8,8);
          }
          px+=skill.max*12+6;
          if (bound) text("no R",px,y+21,gold,12);
          text(skill.desc,left+64,y+42,known?light:dim,13);
          const cost=skill.cost?`${skill.cost} de fôlego · ${Math.max(2,skill.cooldown-(Math.max(1,skill.rank)-1)*.5)} s`:"Passiva";
          const need=!known && !skill.canTrain?`Requer nível ${skill.level}${skill.attr?" · "+attrs[skill.attr]+" "+skill.need:""}`:null;
          ctx.font="12px system-ui, sans-serif";
          text(need??cost,right-10-ctx.measureText(need??cost).width,y+21,need?bad:dim,12);
        });
        const actions=[skill.canTrain && ["Treinar "+skill.name,"train"],skill.cost && skill.rank && !bound && ["Usar no R","bind"]].filter(Boolean);
        if (actions.length) {
          const w2=actions.length>1?(span-8)/2:span;
          full.block(39,y=>actions.forEach(([label,action],i)=>button(label,left+i*(w2+8),y,w2,action,skill.id)));
        }
      }
      full.btn("Redistribuir atributos e habilidades","resetBuild");
      full.btn("Voltar a personagem","character");
    } else if (m.page==="stash") {
      const split=Math.floor((right-left)/2);
      const bag=column(left,split-10), stored=column(left+split+10,right-left-split-10);
      // One click moves one piece. "Tudo" moves the whole free stack.
      const rowWithAll=(col,at,space,label,sub,action,id,count,item)=>{
        const y0=top-offset+col.height, allW=count>1?58:0;
        col.btn(label,action,{id,count:1},item,{sub,h:38,width:space-(allW?allW+4:0)});
        if (allW) button("Tudo",at+space-allW,y0,allW,action,{id,count},null,{h:38,color:dim});
      };
      bag.label(`Mochila · ${decimal(m.weight)}/${decimal(m.capacity)} kg`,m.weight>m.capacity?bad:gold);
      for (const row of m.bag) {
        if (row.free>0) rowWithAll(bag,left,split-10,row.item.name,`Guardar · ${row.free}${row.free<row.count?" livres":""}`,"deposit",row.id,row.free,row.item);
        else bag.label(row.item.name+" · equipado",dim);
      }
      stored.label("Baú de "+m.location,gold);
      if (!m.stored.length) stored.label("O baú está vazio.",dim);
      for (const row of m.stored) rowWithAll(stored,left+split+10,right-left-split-10,row.name,`Retirar · ${row.count}`,"withdraw",row.id,row.count,row.item);
      size=Math.max(bag.height,stored.height);
    } else if (m.page==="journal") {
      full.label(`Capítulo ${m.chapter} · ${m.title}`,gold);
      if (!m.history && m.guide) {
        full.label(m.guide.title);
        full.label(m.guide.instruction,dim);
        if (m.guide.progress.length) full.label(m.guide.progress.map(p=>`${p.label} ${p.have}/${p.need}`).join(" · "),dim);
      }
      if (m.mapped) full.btn("Ver objetivo no mapa","quest_map",null,null,{note:m.shortcuts.map});
      if (!m.history && !m.guide) full.label("Capítulo concluído.");
      const jobs=m.social.jobs.filter(job=>m.history || job.status!=="done");
      if (jobs.length) {
        full.label("Compromissos",gold);
        for (const job of jobs) {
          const status={promised:"em andamento",late:"atrasado",done:job.late?"concluído com atraso":"concluído"}[job.status];
          full.label(`${job.title} · ${status}`);
          if (job.next) full.label(job.next,dim);
          if (job.status==="promised") full.label(`Entregue até o amanhecer do dia ${job.day+1}.`,dim);
        }
      }
      for (const letter of m.letters) full.btn(`Carta de ${letter.from}`,"letter",letter.id,null,
        letter.unread?{note:"Nova"}:{});
      full.label(`Fama · Grünwald ${m.fame.village} (${fameTier(m.fame.village)}) · Vadronia ${m.fame.city} (${fameTier(m.fame.city)})`,dim);
      full.btn(m.history?"Voltar às missões atuais":"Histórico e outros capítulos","history");
      if (!m.history) full.btn("Vida da vila","community");
      if (m.history) {
        if (m.chapter>1) full.btn("Capítulo anterior","chapter",m.chapter-1);
        if (m.chapter<m.chapters) full.btn("Próximo capítulo","chapter",m.chapter+1);
      }
      if (!m.history && m.visible.some(q=>trackableStatuses.includes(q.status) && m.tracked!==q.id))
        full.label("Escolha uma missão para segui-la na tela e no mapa.",dim);
      for (const q of m.visible) {
        const current=m.tracked===q.id;
        if (current && !m.history) continue;
        if (trackableStatuses.includes(q.status) && !current) full.btn(q.title,"track",q.id,null,{note:q.status,noteColor:dim});
        else full.label((current?"◆ ":"")+q.title+" · "+q.status,current?gold:dim);
        if (m.history) full.label(q.detail,dim);
      }
      if (m.history && m.housePledge) {
        const house=m.houses.find(h=>h.pledged);
        if (house) full.label(`Termo de ${house.name} · ${house.purpose}`,gold);
      }
      if (m.stances?.some(house=>house.stance)) {
        full.label("Conselho das Casas",gold);
        for (const house of m.stances.filter(h=>h.stance)) full.label(house.label+(house.ally?" · sua aliada":""),dim);
        if (m.crownFriend) full.label("Seu nome está no livro da Coroa como Amigo da Coroa.",dim);
      }
      if (m.heir) {
        full.label("O livro da Coroa",gold);
        full.label(m.heir==="julian"?"Julian Morigan, herdeiro · Henry, Chanceler do Tesouro":"Henry Morigan, herdeiro · Julian, Marechal da Estrada Real",dim);
        if (m.roadWarden) full.label("Seu nome está no livro como Guardião da Estrada Real.",dim);
      }
      if (m.history && m.expedition) {
        full.label(m.expedition.name,gold);
        full.label(m.expedition.objective);
        for (const stage of m.expedition.stages)
          full.label(`${stage.name} · ${stage.cleared?"vencido":"adiante"}`,dim);
      }
    } else if (m.page==="letter") {
      full.label(m.title,gold);
      full.label(m.text);
      if (m.after) full.label(m.after,dim);
      full.label(m.from,gold);
      full.btn("Fechar carta","back");
    } else if (m.page==="dialogue") {
      // The line types in at about 90 letters a second (never longer than 1.1 s); the choices
      // are there from the start, so a player who already knows the line loses nothing.
      const now=globalThis.performance?.now?.()??0;
      if (this.typing?.text!==m.text) this.typing={text:m.text,since:now};
      const speed=Math.max(90,m.text.length/1.1);
      full.label(m.text,undefined,undefined,Math.floor((now-this.typing.since)/1000*speed));
      if (paired) {
        const [first,second]=m.choices,row=top-offset+full.height,span=(right-left-8)/2;
        full.btn(first.label,"choose",first.id,null,{width:span});
        button(second.label,left+span+8,row,span,"choose",second.id);
      } else for (const c of m.choices) full.btn(c.label,"choose",c.id);
    } else if (m.page==="travel") {
      full.label(m.message);
      if (m.schedule) full.label(m.schedule,gold);
      if (m.curfew) full.label(m.curfew,dim);
      if (m.allowed) full.btn("Continuar viagem","travel",true);
      full.btn("Ficar aqui","travel",false);
    } else if (m.page==="slots") {
      const name=slot=>slot==="laboratorio"?"Laboratório":"Jornada "+slot.split("-")[1];
      full.label(name(m.slot),gold);
      if (m.summaries) full.label(m.summaries[m.slot],dim);
      if (m.error) full.label(m.error,"#efaa8b");
      if (m.recovered) full.label("A cópia principal apresentou falha. A versão anterior foi recuperada.",gold);
      if (m.launching) {
        const start=m.recoveryToConfirm?"Continuar com a cópia recuperada":
          m.slot==="laboratorio"?"Entrar no Laboratório":m.hasSave?"Continuar jornada":"Começar jornada";
        full.btn(start,"start");
      }
      else {
        full.btn("Voltar ao jogo","start");
        full.btn("Salvar partida","save",undefined,null,{h:38,sub:"O jogo também salva sozinho ao viajar e ao aceitar ou entregar missões"});
        if (m.hasSave) full.btn("Carregar partida","load",undefined,null,{h:38,sub:"Volta ao último save desta jornada"});
      }
      if (m.slots.length>1) full.label(m.launching?"Outras jornadas":"Trocar de jornada",gold);
      for (const slot of m.slots) if (slot!==m.slot)
        full.btn(name(slot),"slot",slot,null,m.summaries?{h:38,sub:m.summaries[slot]}:{});
    } else if (m.page==="shop") {
      const split=Math.floor((right-left)*.56);
      const wares=column(left,split-10), sell=column(left+split+10,right-left-split-10);
      wares.label(`${shopNames[m.shop]??m.shop} vende · você tem ${m.coins} coroas`,gold);
      for (const row of m.stock) {
        const parts=[];
        if (row.owned) parts.push(`você tem ${row.owned}`);
        if (row.gain) parts.push(`${signed(row.gain.stat,row.gain.delta)} ${stats[row.gain.stat].toLowerCase()}`);
        const sub=row.soldOut?"já adquirido":parts.join(" · ")||(row.item.effect?itemSummary(row.item):rarities[row.item.rarity]);
        wares.btn(row.item.name,"buy",row.id,row.item,{h:38,sub,subColor:row.gain?.delta>0?good:row.gain?bad:dim,
          note:`${row.price} c`,noteColor:row.affordable && !row.soldOut?gold:bad});
      }
      sell.label("Vender",gold);
      if (!m.sell.length) sell.label(m.shop==="brunna"?"Nenhuma peça livre para vender.":"Nenhum suprimento ou pele para vender.",dim);
      for (const row of m.sell)
        sell.btn(row.item.name,"sell",row.id,row.item,{h:38,sub:`${row.free} na mochila`,note:`+${row.value} c`,noteColor:good});
      size=Math.max(wares.height,sell.height);
    } else if (m.page==="settings") {
      // Sound and screen on the left, the keys in two columns beside them, mouse and gamepad
      // below; a narrow panel stacks everything.
      const wide=right-left>=600, first=Math.floor((right-left-20)*.345), third=Math.floor((right-left-20-first)/2);
      const prefsCol=wide?column(left,first):full;
      const keysA=wide?column(left+first+10,third):full, keysB=wide?column(left+first+third+20,third):full;
      const choices={master:"Volume geral",music:"Volume da música",sfx:"Volume dos efeitos",shake:"Tremor de impacto",
        atmosphere:"Atmosfera animada",flashes:"Clarões de impacto",numbers:"Números de dano",prologue:"Abertura ao abrir o jogo"};
      for (const [key,display] of Object.entries(choices)) {
        const n=m.prefs[key], next=typeof n==="boolean"?!n:(n>=1?0:Math.min(1,n+.25));
        const state=typeof n!=="boolean"?Math.round(n*100)+"%":key==="atmosphere" || key==="prologue"?(n?"Ligada":"Desligada"):(n?"Ligados":"Desligados");
        prefsCol.btn(`${display} · ${state}`,"set",{key,setting:next},null,{h:28});
      }
      if (m.fullscreen!=null) prefsCol.btn(`Tela cheia · ${m.fullscreen?"Ligada":"Desligada"}`,"fullscreen",undefined,null,{h:28});
      prefsCol.label("← → ajustam a opção escolhida",dim);
      keysA.label("Teclas · escolha e aperte a nova",gold);
      if (m.notice) keysA.label(m.notice.text,m.notice.tone==="warn"?bad:good);
      if (wide) keysB.label(m.rebinding?"ESC cancela a troca":"Tecla já usada troca de lugar",dim);
      const half=Math.ceil(m.bindings.length/2);
      m.bindings.forEach((b,i)=>(i<half?keysA:keysB).btn(m.rebinding===b.id?`${b.label} · ?`:`${b.label} · ${b.key}`,"rebind",b.id,null,
        {h:28,...(b.changed && m.rebinding!==b.id?{note:"•"}:{})}));
      if (m.bindings.some(b=>b.changed)) keysB.btn("Restaurar as teclas originais","resetKeys",undefined,null,{h:28});
      const below=wide?column(left,right-left,Math.max(prefsCol.height,keysA.height,keysB.height)+4):full;
      below.label("Mouse, controle e atalhos",gold);
      for (const [key,value] of Object.entries(m.controls))
        if (["attack","secondary","pause","drag","drop","gamepad","gamepadMenu","fullscreen"].includes(key)) below.label(value,dim);
      size=below.height;
    } else if (m.page==="map") {
      const env=m.environment, space=right-left;
      const split=space>=550, side=split?Math.round(space*.36):space;
      const mapWidth=split?space-side-22:space;
      const info=split?column(right-side,side):full;
      info.label(m.zone,gold);
      info.label("Dia "+env.day+" · "+clockLabel(env.hour)+" · "+(env.weather??"interior"),dim);
      if (m.tracked) {
        info.label(m.tracked.title,gold);
        if (m.tracked.note || m.instruction) info.label(m.tracked.note || m.instruction);
        if (m.tracked.note && m.instruction && m.tracked.note!==m.instruction && m.zoneId==="crypt")
          info.label(m.instruction,dim);
      }
      if (m.resident) {
        info.label("○ "+m.resident.name,light);
        if (m.resident.note) info.label(m.resident.note,dim);
        info.btn("Remover marca","clear_resident",null,null,{h:28});
      }
      if (m.passages.length && limit-top>=315) {
        info.label("Passagens",gold);
        for (const exit of m.passages) {
          const duration=exit.allowed && exit.hours?" · "+exit.hours+" h":"";
          info.label((exit.allowed?"◇ ":"× ")+exit.name+duration,exit.allowed?light:dim);
          if (exit.restriction && exit.restriction!==m.tracked?.note) info.label(exit.restriction,dim);
        }
      }
      const [ww,wh]=m.size;
      const mapTop=split?top:top+info.height-offset;
      const mapHeight=Math.max(110,limit-top-56);
      const scale=Math.min((mapWidth-18)/ww,mapHeight/wh);
      const mw=ww*scale,mh=wh*scale,ox=left+(mapWidth-mw)/2,oy=mapTop+9+(mapHeight-mh)/2;
      const project=(x,y)=>[ox+(.5+x/ww)*mw,oy+(.5+y/wh)*mh];
      const line=(points)=>{
        ctx.beginPath();
        ctx.moveTo(...project(...points[0]));
        for (const point of points.slice(1)) ctx.lineTo(...project(...point));
      };
      drawPanelFrame(ctx,ox-5,oy-5,mw+10,mh+10);
      ctx.fillStyle="#253d35"; ctx.fillRect(ox,oy,mw,mh);
      // Outdoors the map is the scene's own painting in miniature; buildings, roads and water
      // read from the art. The traced collision strips used before left light seams between rows.
      const painting=m.painted && this.icons?.get("terrain:"+m.zoneId);
      if (painting) {
        const [pw,ph]=m.painted,[px0,py0]=project(-pw/2,-ph/2);
        ctx.save();ctx.beginPath();ctx.rect(ox,oy,mw,mh);ctx.clip();
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
        ctx.drawImage(painting,px0,py0,pw*mw/ww,ph*mh/wh);
        ctx.save();ctx.translate(...project(0,0));ctx.scale(mw/ww,mh/wh);
        drawDistrict(ctx,m.zoneId,this.icons,this.icons.get("terrain:village"),painting);
        ctx.restore();
        ctx.fillStyle="rgba(12,18,20,.18)";ctx.fillRect(ox,oy,mw,mh);
        ctx.restore();
      } else if (m.terrain) {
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
      // Whole device pixels with a pixel of overlap, so adjacent mask rows join without seams.
      ctx.save();ctx.beginPath();ctx.rect(ox,oy,mw,mh);ctx.clip();
      if (!painting) for(const block of m.obstacles) {
        const x0=Math.floor(ox+(.5+block.x/ww)*mw),y0=Math.floor(oy+(.5+block.y/wh)*mh);
        ctx.fillRect(x0,y0,Math.ceil(block.w*mw/ww)+1,Math.ceil(block.h*mh/wh)+1);
      }
      if (!painting) for (const polygon of m.terrain?.water??[]) {
        line(polygon);ctx.closePath();ctx.fillStyle="#396474";ctx.fill();
      }
      ctx.restore();
      // Marks are drawn as centred shapes with a dark edge, so they stay readable over the
      // painting (the old text glyphs sat off their point and vanished on light roofs).
      const mark=(px,py,shape,fill,r)=>{
        ctx.beginPath();
        if (shape==="diamond") {ctx.moveTo(px,py-r);ctx.lineTo(px+r,py);ctx.lineTo(px,py+r);ctx.lineTo(px-r,py);ctx.closePath();}
        else ctx.arc(px,py,r,0,Math.PI*2);
        ctx.lineWidth=2;ctx.strokeStyle="rgba(9,15,18,.9)";ctx.stroke();
        if (fill) {ctx.fillStyle=fill;ctx.fill();}
      };
      let hover=null,nearest=10;
      const inspect=(target,px,py,label)=>{
        if (!this.pointer || !label) return;
        const distance=Math.hypot(this.pointer.x-px,this.pointer.y-py);
        if (distance<nearest) {
          nearest=distance;
          hover={px,py,label:target.activity?label+" · "+target.activity:label};
        }
      };
      for (const target of m.targets) {
        const [px,py]=project(target.x,target.y);
        if (px<ox || px>ox+mw || py<oy || py>oy+mh) continue;
        mark(px,py,"dot",target.objective?gold:light,3);
        inspect(target,px,py,target.name);
      }
      for (const passage of m.passages) {
        const [px,py]=project(passage.x,passage.y);
        const detail=passage.restriction || (passage.hours?passage.hours+" h de viagem":"");
        inspect(passage,px,py,passage.name+(detail?" · "+detail:""));
        if (passage.allowed) {mark(px,py,"diamond",null,6);ctx.lineWidth=1.5;ctx.strokeStyle=gold;ctx.stroke();}
        else {
          ctx.lineWidth=4;ctx.strokeStyle="rgba(9,15,18,.9)";
          ctx.beginPath();ctx.moveTo(px-4,py-4);ctx.lineTo(px+4,py+4);ctx.moveTo(px+4,py-4);ctx.lineTo(px-4,py+4);ctx.stroke();
          ctx.lineWidth=2;ctx.strokeStyle="#edaf92";ctx.stroke();
        }
      }
      for (const point of m.tracked?.points??[]) mark(...project(point.x,point.y),"diamond",gold,6);
      if (m.resident?.point) {
        const [px,py]=project(m.resident.point.x,m.resident.point.y);
        mark(px,py,"dot",null,7);ctx.lineWidth=2;ctx.strokeStyle="#a9e2dc";ctx.stroke();
      }
      // The player stands out from the people and the objective: a ring, drawn last.
      {
        const [px,py]=project(m.player.x,m.player.y);
        ctx.fillStyle="rgba(9,15,18,.85)";ctx.fillRect(px-7,py-7,14,14);
        ctx.fillStyle="#f4dfad";ctx.fillRect(px-5,py-5,10,10);
        ctx.fillStyle="#b0412f";ctx.fillRect(px-2,py-2,4,4);
      }
      ctx.lineWidth=1;
      const base=mapTop+mapHeight+30;
      text("■ Você     ◆ Objetivo     • Pessoas e lugares",left+6,base,light,13);
      text("◇ Passagem aberta     × Passagem bloqueada",left+6,base+19,dim,13);
      if (hover) {
        const lines=wrap(ctx,hover.label,mapWidth-36,14);
        const tw=Math.max(...lines.map(l=>ctx.measureText(l).width))+20,th=lines.length*18+10;
        const tx=Math.max(left,Math.min(left+mapWidth-tw,hover.px-tw/2));
        const ty=hover.py-th-12<top?hover.py+12:hover.py-th-12;
        ctx.fillStyle="rgba(10,19,20,.96)";ctx.fillRect(tx,ty,tw,th);
        ctx.strokeStyle=gold;ctx.strokeRect(tx+.5,ty+.5,tw-1,th-1);
        lines.forEach((line,i)=>text(line,tx+10,ty+18+i*18,i?dim:light,14));
      }
      size=split?info.height:info.height+mapHeight+56;
    } else if (m.page==="community") {
      for (const bond of m.bonds) {
        full.label(`${bond.name} · ${bond.status}`,gold);
        full.label(bond.detail,dim);
        if (bond.location) full.label(bond.location,dim);
      }
      if (m.social.memories.length) {
        full.label("Acontecimentos em Grünwald",gold);
        for (const memory of m.social.memories)
          full.label(`Dia ${memory.day} · ${memory.text}`,dim);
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
      full.label("Reservas de Grünwald",gold);
      for (const [id,n] of Object.entries(m.metrics)) {
        const goal=m.targets?.[id], now=Math.round(n);
        const trend=goal==null || Math.abs(goal-n)<1?"estável":goal>n?`sobe até ${Math.round(goal)}`:`cai até ${Math.round(goal)}`;
        full.label(`${metrics[id]} ${now} · ${trend}`);
      }
      if (m.night) full.label(`Noite sem você · ${m.night.guard?"Konrad na ronda":"Konrad fora da ronda"} · defesa ${m.night.risk}`,
        m.night.risk==="firme"?dim:bad);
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
    this.scrollable=maxOffset>0;
    this.pageStep=Math.max(1,limit-top-42); // Preserve uma linha de contexto entre páginas.
    this.limits.set(m.page,maxOffset);
    if (offset>maxOffset) this.offsets.set(m.page,maxOffset);
    ctx.restore();
    // A page longer than the panel (the Diário at 640 × 360 hid every mission) says so.
    if (m.page!=="inventory" && maxOffset>0 && offset<maxOffset && !dialogue) moreBelow(left,right-left,limit);
    // The character sheet sits in the inventory header, so the figure column keeps room for the belt.
    if (m.page==="inventory") {
      ctx.font="15px system-ui, sans-serif";
      const bw=ctx.measureText("Atributos e níveis").width+24;
      button("Atributos e níveis",right-bw,y+15,bw,"character",null,null,{top:y,limit:top,h:30});
    }
    if (m.notice) {
      ctx.font="14px system-ui, sans-serif";
      text(m.notice.text,Math.max(left,right-ctx.measureText(m.notice.text).width),y+h-34,m.notice.tone==="warn"?bad:good,14);
    }
    const footer=dialogue?(!m.choices.length?m.interactKey+" · encerrar":
      ["accept","turn_in","invite"].includes(m.choices[0].id)?m.interactKey+" · "+m.choices[0].label.toLowerCase()+"     ESC · encerrar":
        `${size>limit-top?"↑ ↓ · rolar     Tab · selecionar":"↑ ↓ · selecionar"}     Enter · confirmar     ESC · encerrar`):
      pause?"↑ ↓ · escolher     "+m.inventoryKey+" · itens     ESC · voltar":
      title?"↑ ↓ · selecionar     Enter · confirmar":
      m.page==="intro"?`${size>limit-top?"↑ ↓ · rolar     ":""}Enter · começar     ESC · pular`:
      m.page==="inventory"?(m.contextMenu?"Clique, aperte o número ou use as setas e Enter     ESC · fechar":this.drag?.moved?"Solte numa peça, no cinto, na mochila ou fora do painel para largar":
        m.keys.join("    ")):
      m.page==="map" || m.page==="journal"?[
        size>limit-top?"↑ ↓ · rolar":null,
        this.hit.length || this.journalRows.length?"Tab · escolher     Enter · abrir":null,
        ...Object.entries(m.shortcuts).map(([id,key])=>key+" · "+(id===m.page?"jogar":labels[id])),
        "ESC · voltar"].filter(Boolean).join("   "):
      m.page==="settings"?(m.rebinding?"Aperte a tecla nova     ESC · cancelar":"↑ ↓ · rolar     Tab · selecionar     ← → · ajustar     Enter · mudar     ESC · voltar"):
      size>limit-top?"↑ ↓ · rolar     Tab · selecionar     Enter · confirmar     ESC · voltar":
        "↑ ↓ · selecionar     Enter · confirmar     ESC · voltar";
    // Quebre apenas entre atalhos. Um aviso ocupa a primeira linha, e ESC fica na última.
    ctx.font="14px system-ui, sans-serif";
    const fits=line=>ctx.measureText(line).width<=right-left;
    if (fits(footer)) text(footer,left,y+h-19,dim,14);
    else {
      const hints=footer.split(/ {3,}/);
      const takeLine=()=>{
        let line=hints.pop();
        while (hints.length && fits(hints.at(-1)+"   "+line)) line=hints.pop()+"   "+line;
        return line;
      };
      let last=takeLine();
      if (hints.length && !m.notice && !dialogue) {
        let first=takeLine();
        // Equilibre as linhas sem separar uma tecla da ação correspondente.
        const rest=last.split("   ");
        while (rest.length>1) {
          const longer=first+"   "+rest[0];
          if (ctx.measureText(longer).width>ctx.measureText(last).width) break;
          first=longer;
          rest.shift();
          last=rest.join("   ");
        }
        text(first,left,y+h-32,dim,14);
        text(last,left,y+h-15,dim,14);
      } else text(last,left,y+h-19,dim,14);
    }
    if (m.contextMenu && m.page==="inventory") {
      // Item menu: a title and one line per action, kept inside the panel.
      const lineH=26, mw=Math.max(200,...[m.contextMenu.title,...m.contextMenu.actions.map((a,i)=>`${i+1}  ${a}`)].map(str=>{
        ctx.font="14px system-ui, sans-serif";return ctx.measureText(str).width+28;}));
      const mh=30+m.contextMenu.actions.length*lineH+6;
      // F and the gamepad open the list beside the item's cell, so it stays next to the
      // item and leaves the sheet readable; the mouse opens it at the pointer.
      const source=this.menus.contextMenu.source;
      const cell=this.drags.find(d=>d.source.kind===source.kind &&
        d.source.id===source.id && d.source.slot===source.slot && d.source.index===source.index);
      const pointer=this.contextAt?.menu===this.menus.contextMenu?this.contextAt:null;
      const at=pointer??(cell?{x:cell.x+cell.w,y:cell.y}:{x:x+w/2,y:y+h/2});
      const mx=Math.max(x+4,Math.min(x+w-mw-4,at.x+4)), my=Math.max(y+4,Math.min(limit-mh,at.y+4));
      ctx.fillStyle="rgba(8,13,15,.96)";ctx.fillRect(mx,my,mw,mh);
      ctx.strokeStyle=gold;ctx.strokeRect(mx+.5,my+.5,mw-1,mh-1);
      text(m.contextMenu.title,mx+12,my+20,gold,14);
      m.contextMenu.actions.forEach((label,i)=>{
        const ly=my+30+i*lineH;
        if (m.contextMenu.focus===i) {ctx.fillStyle="#34474a";ctx.fillRect(mx+2,ly,mw-4,lineH);}
        text(String(i+1),mx+12,ly+18,dim,13);
        text(label,mx+30,ly+18,light,14);
        const entry={x:mx,y:ly,w:mw,h:lineH,action:"context",value:i};
        this.hit.push(entry);this.contextHits.push(entry);
      });
    } else this.contextAt=null;
    const d=this.drag;
    if (d?.moved && m.page==="inventory") {
      // The carried item follows the pointer; outside the panel it shows that it will be left on the ground.
      const outside=this.panelRect && !(d.x>=this.panelRect.x && d.x<this.panelRect.x+this.panelRect.w &&
        d.y>=this.panelRect.y && d.y<this.panelRect.y+this.panelRect.h);
      const icon=this.icons?.get(itemIcon(d.item)), S=40;
      ctx.globalAlpha=.88;
      ctx.fillStyle="#182629";ctx.fillRect(d.x-S/2,d.y-S/2,S,S);
      ctx.strokeStyle=outside?bad:rarityColor[d.item.rarity]??dim;ctx.strokeRect(d.x-S/2+.5,d.y-S/2+.5,S-1,S-1);
      if (icon) {
        const scale=(S-8)/Math.max(icon.width,icon.height);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(icon,Math.round(d.x-icon.width*scale/2),Math.round(d.y-icon.height*scale/2),
          Math.round(icon.width*scale),Math.round(icon.height*scale));
      }
      ctx.globalAlpha=1;
      const count=d.source.kind==="bag" && d.source.count>1?String(d.source.count):null;
      if (count) text(count,d.x+S/2-4-count.length*7,d.y+S/2-4,light,12);
      if (outside) text("Largar no chão",Math.max(4,Math.min(width-110,d.x-S/2)),d.y+S/2+16,bad,13);
    }
    ctx.restore();
    return true;
  }
}
