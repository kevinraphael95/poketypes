const N="Normal Feu Eau Électrik Plante Glace Combat Poison Sol Vol Psy Insecte Roche Spectre Dragon Ténèbres Acier Fée".split(" ");
const C="71717a ea580c 0284c7 ca8a04 16a34a 0891b2 dc2626 9333ea b45309 0ea5e9 db2777 65a30d a16207 6d28d9 4f46e5 3f3f46 64748b ec4899".split(" ");
// par type d’attaque : super efficace | peu efficace | sans effet
const R=["|Roche Acier|Spectre","Plante Glace Insecte Acier|Feu Eau Roche Dragon|","Feu Sol Roche|Eau Plante Dragon|","Eau Vol|Électrik Plante Dragon|Sol","Eau Sol Roche|Feu Plante Poison Vol Insecte Dragon Acier|","Plante Sol Vol Dragon|Feu Eau Glace Acier|","Normal Glace Roche Ténèbres Acier|Poison Vol Psy Insecte Fée|Spectre","Plante Fée|Poison Sol Roche Spectre|Acier","Feu Électrik Poison Roche Acier|Plante Insecte|Vol","Plante Combat Insecte|Électrik Roche Acier|","Combat Poison|Psy Acier|Ténèbres","Plante Psy Ténèbres|Feu Combat Poison Vol Spectre Acier Fée|","Feu Glace Vol Insecte|Combat Sol Acier|","Psy Spectre|Ténèbres|Normal","Dragon|Acier|Fée","Psy Spectre|Combat Ténèbres Fée|","Glace Roche Fée|Feu Eau Électrik Acier|","Combat Dragon Ténèbres|Feu Poison Acier|"].map(s=>s.split("|").map(x=>x.split(" ")));
const eff=(a,d)=>R[a][2].includes(N[d])?0:R[a][0].includes(N[d])?2:R[a][1].includes(N[d])?.5:1;
const EN="normal fire water electric grass ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy".split(" ");
const SETS_URL="https://pkmn.github.io/smogon/data/sets/",API="https://pokeapi.co/api/v2/";
const FORM_FR={therian:"Totémique",alola:"d’Alola",galar:"de Galar",hisui:"de Hisui",paldea:"de Paldea",wash:"Lavage",heat:"Chaleur",mow:"Tonte",frost:"Froid",fan:"Hélice",crowned:"Couronné"};
const ALIAS={"ogerpon-wellspring":"ogerpon-wellspring-mask","ogerpon-hearthflame":"ogerpon-hearthflame-mask","ogerpon-cornerstone":"ogerpon-cornerstone-mask","indeedee-f":"indeedee-female"};
// talents et attaques qui changent l’efficacité : on les écarte
const SKIP_ABILITIES=new Set("levitate flash-fire water-absorb volt-absorb storm-drain lightning-rod motor-drive sap-sipper dry-skin earth-eater well-baked-body wonder-guard thick-fat heatproof water-bubble purifying-salt aerilate pixilate refrigerate galvanize normalize liquid-voice scrappy minds-eye tera-shell protean libero".split(" "));
const SKIP_MOVES=new Set("weather-ball tera-blast tera-starstorm revelation-dance ivy-cudgel raging-bull aura-wheel judgment multi-attack freeze-dry flying-press thousand-arrows".split(" "));
const slug=t=>t.toLowerCase().replace(/[’'.:%(),]/g,"").trim().replace(/\s+/g,"-");
const fr=d=>d.names.find(n=>n.language.name==="fr")?.name;
const memo={};
function get(path,trim){
  return memo[path]||(memo[path]=(async()=>{
    const full=path.startsWith("http"),key="ptp1:"+path;
    try{const v=!full&&localStorage.getItem(key);if(v)return JSON.parse(v)}catch(e){}
    const r=await fetch(full?path:API+path);
    if(!r.ok)throw new Error(r.status+" "+path);
    const data=trim(await r.json());
    try{if(!full)localStorage.setItem(key,JSON.stringify(data))}catch(e){}
    return data;
  })().catch(e=>{delete memo[path];throw e}));
}
const getPokemon=id=>get("pokemon/"+id,d=>({id:d.id,species:d.species.name,ability:d.abilities[0].ability.name,types:d.types.map(t=>t.type.name)}));
const getSpecies=n=>get("pokemon-species/"+n,d=>({name:fr(d)||d.name,main:(d.varieties.find(v=>v.is_default)||d.varieties[0]).pokemon.name}));
const getMove=n=>get("move/"+n,d=>({name:fr(d)||d.name,power:d.power,cls:d.damage_class.name,type:d.type.name}));

let SETS=null;
async function loadSets(){
  if(SETS)return;
  const files=await Promise.all(["gen9ou","gen9uu","gen9ubers"].map(f=>get(SETS_URL+f+".json",d=>d).catch(()=>({}))));
  const all={};
  for(const file of files)for(const[name,sets]of Object.entries(file))(all[name]=all[name]||[]).push(...Object.values(sets));
  if(!Object.keys(all).length)throw new Error("Sets Smogon introuvables");
  SETS=all;
}
async function fighter(name){
  const id=ALIAS[slug(name)]||slug(name);
  let poke;
  try{poke=await getPokemon(id)}catch(e){poke=await getPokemon((await getSpecies(id)).main)}
  const set=rand(SETS[name]),ab=[].concat(set.ability||poke.ability)[0];
  if(SKIP_ABILITIES.has(slug(ab)))throw new Error("Talent non géré");
  const species=await getSpecies(poke.species);
  const suffix=slug(name).replace(slug(poke.species),"").replace(/^-/,"");
  return {set:name,id:poke.id,n:species.name+(suffix?" "+(FORM_FR[suffix]||"("+suffix+")"):""),t:poke.types.map(t=>EN.indexOf(t))};
}
// un tour : deux Pokémon Smogon et une vraie attaque de l’attaquant
async function preparer(){
  await loadSets();
  const names=Object.keys(SETS).filter(n=>!n.startsWith("Arceus-"));
  for(let i=0;i<15;i++){
    try{
      const[att,def]=await Promise.all([fighter(rand(names)),fighter(rand(names))]);
      if(att.id===def.id)continue;
      const slugs=[...new Set(SETS[att.set].flatMap(x=>(x.moves||[]).flat()).map(slug))].filter(m=>!SKIP_MOVES.has(m));
      const moves=(await Promise.all(slugs.map(m=>getMove(m).catch(()=>null)))).filter(m=>m&&m.power&&m.cls!=="status");
      // on tire d’abord le résultat, pour varier les réponses
      const groupes={};
      moves.forEach(m=>{const a=EN.indexOf(m.type);if(a<0)return;const v=def.t.reduce((x,d)=>x*eff(a,d),1);(groupes[v]=groupes[v]||[]).push({...m,a})});
      const v=rand(Object.keys(groupes));
      if(v===undefined)continue;
      return {att,def,move:rand(groupes[v]),v:+v};
    }catch(e){}
  }
  throw new Error("PokéAPI injoignable");
}
const $=id=>document.getElementById(id);
const rand=a=>a[Math.random()*a.length|0];
const badge=t=>`<span class="type-badge" style="--type:#${C[t]}">${N[t]}</span>`;
const fois=v=>"×"+String(v).replace(".",",");
const ids=N.map((_,i)=>i);
const NOMS={0:["Aucun effet","#3f3f46"],.25:["Très peu efficace","#7f1d1d"],.5:["Peu efficace","#b45309"],1:["Normal","#64748b"],2:["Super efficace","#168a43"],4:["Extrêmement efficace","#0f766e"]};
let q,score=0,streak=0;

function sprite(side,p){
  const img=$("img-"+side),P="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/",back=side==="a"?"back/":"";
  img.onerror=()=>{img.onerror=null;img.src=P+back+p.id+".png"};
  img.src=P+"other/showdown/"+back+p.id+".gif";
  img.alt=p.n;
}
function hud(side,p,pv){
  const couleur=pv<=20?"#e34b4b":pv<=50?"#e9b83e":"#38c96b";
  $("hud-"+side).innerHTML=`<div class="hud-top"><strong>${p.n}</strong><span>N.100</span></div><div class="hud-types">${p.t.map(badge).join("")}</div><div class="hp-line"><span>PV</span><div class="hp-track"><i style="width:${pv}%;background:${couleur}"></i></div></div>`;
}
function jouer(el,nom){el.classList.remove(nom);void el.offsetWidth;el.classList.add(nom)}

let suivant=null,charge=false;
const lancer=()=>{const p=preparer();p.catch(()=>{});return p};
async function nouvelle(){
  if(charge)return;
  charge=true;q=null;
  $("expl").hidden=true;$("act").disabled=true;$("choix").replaceChildren();
  $("sky").textContent="";$("msg").textContent="Chargement des Pokémon…";
  try{
    const{att,def,move,v}=await(suivant||lancer());
    const a=move.a;
    q={att,def,a,v,stab:att.t.includes(a),fini:false};
    sprite("a",att);sprite("b",def);hud("a",att,100);hud("b",def,100);
    $("msg").innerHTML=`${att.n} lance ${move.name} ${badge(a)}`;
    $("act").textContent="Tour suivant";
    $("choix").replaceChildren(...[0,.25,.5,1,2,4].map((val,i)=>{
      const b=document.createElement("button");
      b.className="move opt";b.dataset.v=val;b.style.setProperty("--t",NOMS[val][1]);
      b.innerHTML=`<span>${i+1}. ${NOMS[val][0]}</span><b>${fois(val)}</b>`;
      b.onclick=()=>repondre(val);
      return b;
    }));
    suivant=lancer();
  }catch(e){
    suivant=null;
    $("msg").textContent="Impossible de charger les données.";
    $("act").textContent="Réessayer";$("act").disabled=false;
  }
  charge=false;
}
// ===== SON (comme PokéTactique) =====
let mute=false;
function beep(notes){
  if(mute)return;
  try{const ctx=new AudioContext();notes.forEach((n,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.09;o.type="square";o.frequency.value=n;g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.13)});setTimeout(()=>ctx.close(),800)}catch(e){}
}
$("sound").onclick=()=>{mute=!mute;$("sound").textContent="Son : "+(mute?"non":"oui")};
function repondre(val){
  if(!q||q.fini)return;
  q.fini=true;
  const juste=val===q.v,total=q.v*(q.stab?1.5:1);
  if(juste){score++;streak++}else streak=0;
  beep(juste?[523,659,784,1047]:[220,165]);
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
document.addEventListener("keydown",e=>{if(!$("dlg").open&&e.key>="1"&&e.key<="6")$("choix").children[e.key-1]?.click()});
const th=i=>`<th style="--c:#${C[i]}" title="${N[i]}">${N[i].slice(0,3)}</th>`;
$("tab").innerHTML="<tr><th></th>"+ids.map(th).join("")+"</tr>"+ids.map(a=>"<tr>"+th(a)+ids.map(d=>{const v=eff(a,d);return `<td class="x${String(v).replace(".","")}">${v===1?"":v===.5?"½":v}</td>`}).join("")+"</tr>").join("");
nouvelle();
