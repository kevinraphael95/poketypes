const N="Normal Feu Eau Électrik Plante Glace Combat Poison Sol Vol Psy Insecte Roche Spectre Dragon Ténèbres Acier Fée".split(" ");
const C="71717a ea580c 0284c7 ca8a04 16a34a 0891b2 dc2626 9333ea b45309 0ea5e9 db2777 65a30d a16207 6d28d9 4f46e5 3f3f46 64748b ec4899".split(" ");
// par type d’attaque : super efficace | peu efficace | sans effet
const R=["|Roche Acier|Spectre","Plante Glace Insecte Acier|Feu Eau Roche Dragon|","Feu Sol Roche|Eau Plante Dragon|","Eau Vol|Électrik Plante Dragon|Sol","Eau Sol Roche|Feu Plante Poison Vol Insecte Dragon Acier|","Plante Sol Vol Dragon|Feu Eau Glace Acier|","Normal Glace Roche Ténèbres Acier|Poison Vol Psy Insecte Fée|Spectre","Plante Fée|Poison Sol Roche Spectre|Acier","Feu Électrik Poison Roche Acier|Plante Insecte|Vol","Plante Combat Insecte|Électrik Roche Acier|","Combat Poison|Psy Acier|Ténèbres","Plante Psy Ténèbres|Feu Combat Poison Vol Spectre Acier Fée|","Feu Glace Vol Insecte|Combat Sol Acier|","Psy Spectre|Ténèbres|Normal","Dragon|Acier|Fée","Psy Spectre|Combat Ténèbres Fée|","Glace Roche Fée|Feu Eau Électrik Acier|","Combat Dragon Ténèbres|Feu Poison Acier|"].map(s=>s.split("|").map(x=>x.split(" ")));
const eff=(a,d)=>R[a][2].includes(N[d])?0:R[a][0].includes(N[d])?2:R[a][1].includes(N[d])?.5:1;
const POKE="Pikachu:Électrik,Carapuce:Eau,Salamèche:Feu,Léviator:Eau Vol,Laggron:Eau Sol,Dracaufeu:Feu Vol,Florizarre:Plante Poison,Ectoplasma:Spectre Poison,Tyranocif:Roche Ténèbres,Carchacrok:Dragon Sol,Lucario:Combat Acier,Gardevoir:Psy Fée,Cizayox:Insecte Acier,Ronflex:Normal,Lokhlass:Eau Glace,Mimiqui:Spectre Fée,Corvaillus:Vol Acier,Lanssorien:Dragon Spectre".split(",").map(s=>{const[n,t]=s.split(":");return{n,t:t.split(" ").map(x=>N.indexOf(x))}});
const MOVES="Plaquage,Lance-Flammes,Surf,Tonnerre,Giga-Sangsue,Laser Glace,Close Combat,Bombe Beurk,Séisme,Aéropique,Psyko,Plaie-Croix,Éboulement,Ball’Ombre,Draco-Griffe,Mâchouille,Tête de Fer,Pouvoir Lunaire".split(",");
const ID={"Pikachu": 25, "Carapuce": 7, "Salamèche": 4, "Léviator": 130, "Laggron": 260, "Dracaufeu": 6, "Florizarre": 3, "Ectoplasma": 94, "Tyranocif": 248, "Carchacrok": 445, "Lucario": 448, "Gardevoir": 282, "Cizayox": 212, "Ronflex": 143, "Lokhlass": 131, "Mimiqui": 778, "Corvaillus": 823, "Lanssorien": 887};
const $=id=>document.getElementById(id);
const rand=a=>a[Math.random()*a.length|0];
const badge=t=>`<span class="type-badge" style="--type:#${C[t]}">${N[t]}</span>`;
const fois=v=>"×"+String(v).replace(".",",");
const ids=N.map((_,i)=>i);
const NOMS={0:["Aucun effet","#3f3f46"],.25:["Très peu efficace","#7f1d1d"],.5:["Peu efficace","#b45309"],1:["Normal","#64748b"],2:["Super efficace","#168a43"],4:["Extrêmement efficace","#0f766e"]};
let q,score=0,streak=0;

function sprite(side,p){
  const img=$("img-"+side),P="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/",back=side==="a"?"back/":"";
  img.onerror=()=>{img.onerror=null;img.src=P+back+ID[p.n]+".png"};
  img.src=P+"other/showdown/"+back+ID[p.n]+".gif";
  img.alt=p.n;
}
function hud(side,p,pv){
  const couleur=pv<=20?"#e34b4b":pv<=50?"#e9b83e":"#38c96b";
  $("hud-"+side).innerHTML=`<div class="hud-top"><strong>${p.n}</strong><span>N.100</span></div><div class="hud-types">${p.t.map(badge).join("")}</div><div class="hp-line"><span>PV</span><div class="hp-track"><i style="width:${pv}%;background:${couleur}"></i></div></div>`;
}
function jouer(el,nom){el.classList.remove(nom);void el.offsetWidth;el.classList.add(nom)}

function nouvelle(){
  const att=rand(POKE),def=rand(POKE.filter(p=>p!==att));
  // on tire d’abord le résultat, pour ne pas avoir presque toujours « Normal »
  const groupes={};
  ids.forEach(a=>{const v=def.t.reduce((m,d)=>m*eff(a,d),1);(groupes[v]=groupes[v]||[]).push(a)});
  const v=+rand(Object.keys(groupes));
  const propres=att.t.filter(t=>groupes[v].includes(t));
  const a=propres.length&&Math.random()<.6?rand(propres):rand(groupes[v]);
  q={att,def,a,v,stab:att.t.includes(a),fini:false};
  sprite("a",att);sprite("b",def);hud("a",att,100);hud("b",def,100);
  $("msg").textContent=`${att.n} lance ${MOVES[a]} !`;
  $("sky").innerHTML=`Attaque ${badge(a)} : efficace ou pas ?`;
  $("expl").hidden=true;$("act").disabled=true;
  $("choix").replaceChildren(...[0,.25,.5,1,2,4].map((val,i)=>{
    const b=document.createElement("button");
    b.className="move opt";b.dataset.v=val;b.style.setProperty("--t",NOMS[val][1]);
    b.innerHTML=`<span>${i+1}. ${NOMS[val][0]}</span><b>${fois(val)}</b>`;
    b.onclick=()=>repondre(val);
    return b;
  }));
}
function repondre(val){
  if(q.fini)return;
  q.fini=true;
  const juste=val===q.v,total=q.v*(q.stab?1.5:1);
  if(juste){score++;streak++}else streak=0;
  $("score").textContent=score;$("streak").textContent=streak;
  [...$("choix").children].forEach(b=>{
    b.disabled=true;
    const x=+b.dataset.v;
    b.classList.toggle("correct",x===q.v);
    b.classList.toggle("incorrect",x!==q.v);
  });
  jouer($("img-a"),"attaque");
  if(q.v)jouer($("img-b"),"touche");
  hud("b",q.def,Math.max(0,100-total*20));
  $("msg").textContent=(juste?"Bien joué ! ":"Raté ! ")+NOMS[q.v][0]+".";
  $("sky").textContent="";
  $("expl").innerHTML=q.def.t.map(d=>`<div class="explain-row">${N[q.a]} contre ${N[d]} : <b>${fois(eff(q.a,d))}</b></div>`).join("")+
    `<p class="explain-note">${q.stab?"STAB : l’attaque a le même type que "+q.att.n+", dégâts ×1,5.":"Pas de STAB."} Total : <b>${fois(total)}</b></p>`;
  $("expl").hidden=false;$("act").disabled=false;
}
$("act").onclick=nouvelle;
$("voir").onclick=()=>$("dlg").showModal();
$("fermer").onclick=()=>$("dlg").close();
document.addEventListener("keydown",e=>{if(!$("dlg").open&&e.key>="1"&&e.key<="6")$("choix").children[e.key-1].click()});
const th=i=>`<th style="--c:#${C[i]}" title="${N[i]}">${N[i].slice(0,3)}</th>`;
$("tab").innerHTML="<tr><th></th>"+ids.map(th).join("")+"</tr>"+ids.map(a=>"<tr>"+th(a)+ids.map(d=>{const v=eff(a,d);return `<td class="x${String(v).replace(".","")}">${v===1?"":v===.5?"½":v}</td>`}).join("")+"</tr>").join("");
nouvelle();
