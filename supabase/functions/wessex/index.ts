// @ts-nocheck
const CONFIG = {
  t: 1,   // snelheid > 0. Beurtinterval = 4/t uur, werk en reizen = basisduur/t beurten
  m: 1.0, // productie × m, kosten × m^niveau
  p: 150  // positief geheel aantal beurten tussen 1150 en 900 v.Chr.
};


'use strict';
const names=['Hout','Steen','Erts','Voedsel','Rijkdom','Moraal','Aanzien','Klei','Zout','Geloof'];
const tabs={map:'Wereldkaart',village:'Nederzetting',book:'Kennis',trade:'Handel',log:'Kroniek'};

const fmt=x=>Number(x.toFixed(1)).toLocaleString('nl-NL');
const sign=x=>x>0?'+'+fmt(x):fmt(x);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const branches=['Bouwkunst','Ambacht','Kennis & rituelen','Krijgers'];
const tree=[
 [
 ['Houten rondhuizen & palissade','De eerste twaalf bewoners vinden hier onderdak.'],
 ['Steenwinning & droogstapelen','Ontsluit de steengroeve. Twee bewoners gaan er aan de slag.',3,[35,0,0,15]],
 ['Houten paalbruggen & veerdiensten','Open de routes over de Avon en de Theems. Hoogwater vertraagt je karavanen niet meer.',6,[80,35,8,35]],
 ['Aarden wallen & hillfort-versterking','Een ringwal rond het dorp geeft 2 verdediging tegen rovers.',8,[140,95,20,50]],
 ['Groot stenen heiligdom','Ontgrendel de bouw van de steencirkel. Pelgrims zullen van heinde en verre komen.',10,[120,175,40,90,35]]
 ],[
 ['Ruilhandel & jacht','Wissel lokale producten uit en jaag op wild.'],
 ['Bronssmelterij','Giet het betaalde erts tot gereedschap. Alle vier de bronnen leveren 20% meer op.',5,[60,0,32,25]],
 ['Vroege ijzerbewerking','IJzer vervangt het schaarse brons. De totale gereedschapsbonus stijgt naar 55%.',12,[130,70,145,60,35]],
 ['Mead-hal & brouwmeesters','Herstel elke beurt 2 moraal en voorkom stakingen.',7,[180,65,30,125,35]],
 ['Ambachtsgilde & handelsplaats','Geen gildetwisten meer. Verdien 5 rijkdom per beurt en 25% extra bij verkoop.',9,[200,110,75,90,80]]
 ],[
 ['Dorpsoudste','De oudste bewaart de verhalen van de stam.'],
 ['Kring van barden & kroniekschrijvers','Volgend onderzoek gaat 25% sneller. Barden duiden de zonsverduistering.',4,[25,0,0,45,10]],
 ['Kruidenkennis & genezershut','Voorkom ziekte onder bewoners, halveer verlies bij veeziekte en verdubbel de bevolkingsgroei.',6,[60,25,10,60]],
 ['Seizoensfeesten & pelgrimsroutes','Elke 5 beurten komen bezoekers over open routes. Elke groep brengt 4 rijkdom en 3 aanzien.',9,[120,80,30,150,55]],
 ['Hoge Raad van Wessex','Elke verbonden stam schenkt per beurt 1 aanzien en 1 rijkdom. Handel levert 20% meer op.',12,[200,160,50,180,120]]
 ],[
 ['Dorpsmilitie & slingeraars','De militie geeft 1 verdediging. Vanaf 3 versla je rovers.'],
 ['Bronzen speerdragers & wachtpost','+1 verdediging. Bewaak de routes tegen roof en herstel 1 moraal per beurt.',4,[45,0,25,25]],
 ['Versterkte poort & gracht','+2 verdediging. Versla invallers en verwerf aanzien.',7,[125,75,40,60]],
 ['IJzeren zwaardvechters & strijdwagens','+4 verdediging. Een overwinning op rovers levert 30 aanzien op in plaats van 15.',11,[150,95,160,120,65]]
 ]
];
const buildings=[
 ['Rondhuizen','Ruimte voor 4 extra bewoners per niveau.',4,[65,12,0,20],5],
 ['Graanschuur','Vergroot de voedselopslag met 250.',4,[70,20,5],4],
 ['Houthakkerskamp','+1 hout per houthakker.',3,[45,0,8],3],
 ['Steengroeve','+1 steen per steenhouwer.',5,[80,25,10],3],
 ['Ertsmijn','+1 erts per mijnwerker.',5,[90,35,0,15],3],
 ['Akkers & jachtgronden','+1 voedsel per jager.',3,[55,0,10],3],
 ['Steencirkel','Een heiligdom in drie fasen. +800 aanzien bij voltooiing. Daarna elke beurt +8 aanzien en +5 rijkdom van pelgrims plus +3 geloof.',84,[345,395,100,130,65],1],
 ['Kleiput','+3 klei per beurt per niveau. Klei is nodig voor aardewerk, altaren en waterputten.',3,[40,10,5],2],
 ['Pottenbakkerij','Verwerkt per niveau 2 klei tot 4 rijkdom per beurt. Werkt alleen bij voldoende klei.',5,[55,20,10,0,0,0,0,12],2],
 ['Bronaltaar','+2 geloof per beurt per niveau. Geloof houdt de moraal op peil in grotere dorpen.',4,[30,40,0,0,0,0,0,9],2],
 ['Zoutpannen','+2 zout per beurt per niveau. De markt verkoopt het zout.',4,[60,20,10,0,0,0,0,6],2],
 ['Zoutmarkt','Verkoopt per niveau 2 zout voor 6 rijkdom en 3 aanzien per beurt. Vereist voldoende zout.',6,[85,35,0,0,15,0,0,0,10],2],
 ['Waterput','Vermindert de voedselbehoefte met 12% en geeft +0,5 moraal per beurt.',5,[55,35,0,0,0,0,0,15],1]
];
function upgrade(s){
 while(s.stock.length<names.length)s.stock.push(0);
 while(s.level.length<buildings.length)s.level.push(0);
 return s
}
function needs(pop=game.pop){
 const extra=Math.max(0,pop-12);
 return {food:pop*(1+extra*.03)*m*(game.level[12]?.88:1),money:extra*(.12+extra*.025)*m,
 faith:Math.max(0,pop-16)*.2,stress:extra*.14}
}
function economy(){
 const l=game.level,n=needs(),council=has(2,4)?routes().length:0,h=l[6];
 const clay=l[7]*3*m,salt=l[10]*2*m;
 const pots=Math.min(l[8],Math.floor((game.stock[7]+clay+1e-8)/(2*m)));
 const stalls=Math.min(l[11],Math.floor((game.stock[8]+salt+1e-8)/(2*m)));
 const gold=((has(1,4)?5:0)+h*5+council+(pots*4+stalls*6)*m)*market()-n.money;
 const faith=2*l[9]+h*3-n.faith;
 const poor=game.stock[4]+gold< -1e-8,doubt=game.stock[9]+faith< -1e-8;
 const mood=(has(1,3)?2:0)+(has(3,1)?1:0)+l[12]*.5-n.stress-(poor?2:0)-(doubt?1.5:0);
 const rest=Math.max(0,Math.min(40-game.stock[5],free()*2));
 const recovery=Math.max(0,Math.min(52-game.stock[5],3));
 return {poor,doubt,pots,stalls,net:[produce(0),produce(1),produce(2),produce(3)-n.food,gold,
 Math.max(mood+rest,recovery>0?recovery:-10),council+h*8+3*stalls,clay-pots*2*m,salt-stalls*2*m,faith]}
}
function rates(){return economy().net}



const sites=['Eikenbos','Sarsen-steengroeve','Koper- en ijzerertsader','Vruchtbare grond & wild'];
const neighbors=[
// naam, positie, rivier, gewild product, ontvangen product, basisreistijd, route
 ['Caerwyn',238,299,'Avon',1,0,4,'M625 287Q539 312 450 303T327 304L238 299'],
 ['Brynford',823,209,'',0,2,3,'M625 287Q689 273 732 240T823 209'],
 ['Durnov',497,443,'',3,1,2,'M625 287Q637 338 565 380T497 443'],
 ['Calleva',1027,85,'Theems',2,3,5,'M625 287Q786 342 879 247T1027 85']
];
const assets=[[486,223],[793,335],[682,96],[688,405]];
const delay=()=>3+Math.floor(Math.random()*3);
const {m,t,p}=CONFIG;
const interval=4*3600000/t;
const saveKey='wessex-v1-'+[t,m,p].join('-');
const year=n=>n===p?900:1150-n*(250/p);
function fresh(name='Dunmere'){
 return {name,camp:true,turn:0,stamp:Date.now(),stock:[30,0,0,42,0,85,0,0,0,0],pop:4,growth:0,jobs:[2,0,0,2],tech:[0,0,0,0],level:Array(buildings.length).fill(0),buff:{},build:null,study:null,trip:null,eventAt:delay(),log:[
 {turn:0,title:'Je stam vestigt zich op Salisbury Plain.',detail:'Bouw een tweede rondhuis om nieuwe gezinnen te verwelkomen.',icon:'flag'},
 {turn:0,title:'De dorpsoudste opent de raad.',detail:'Kies een naam voor je stam en bepaal welke kennis je wilt doorgeven.',icon:'book'}]};
}
let game=fresh();
function log(title,detail,icon='log'){game.log.unshift({turn:game.turn,title,detail,icon})}
const has=(branch,level)=>game.tech[branch]>=level;
const done=()=>game.turn>=p;
const space=()=>game.camp?4:12+4*game.level[0];
const foodCap=()=> (320+game.level[1]*250)*(game.buff.salt?1.25:1);
const free=()=>game.pop-game.jobs.reduce((a,b)=>a+b,0);
const defense=()=>[1,2,4,8][game.tech[3]]+(has(0,3)?2:0);
const routes=()=>neighbors.filter(x=>!x[3]||has(0,2));
const costs=(base,level)=>base.map(v=>v*m**level);
const afford=c=>c.every((x,i)=>game.stock[i]+1e-8>=x);
const pay=c=>c.forEach((v,i)=>add(i,-v));
const time=(duration,research=false)=>duration/t/(research&&has(2,1)?1.25:1);
const turns=v=>Math.max(1,Math.ceil(v-1e-8));
const speed=()=>has(1,2)?1.55:has(1,1)?1.2:1;
const baseValue=i=>([3.5,3,2,4.5][i]+game.level[i+2])*speed()*(i===3&&game.buff.chill?.75:i===1&&game.buff.frost?.5:1);
const produce=i=>(game.jobs[i]*baseValue(i)*m)*(game.stock[5]/100);
const market=()=>game.buff.collapse?.8:1;
function add(i,v){game.stock[i]=clamp(game.stock[i]+v,i===5?10:0,i===5?100:i===3?foodCap():Infinity)}
const opening=['Tweede rondhuis','Nieuwe gezinnen brengen gereedschap en voorraden mee.',2,[20]];
const phase=s=>s.camp?0:s.level[6]?5:s.tech[0]>=3?4:s.tech[0]>=2||s.level[0]>=2?3:s.tech[0]>=1?2:1;
function begin(research,id){
 if(game.camp){
  if(done()||research||id!==0||game.build||!afford(costs(opening[3],1)))return;
  pay(costs(opening[3],1));let total=time(opening[2]);
  game.build={id:0,total,left:total,speed:1,opening:true};log('Tweede rondhuis gestart.','Na de bouw komen acht nieuwe bewoners.','build');return;
 }
 if(!has(0,1)&&(!research||id!==0))return;
 let k=research?'study':'build',level=research?game.tech[id]+1:game.level[id]+1;
 let entry=research?tree[id][level]:buildings[id];
 if(done()||game[k]||!entry||!research&&(level>entry[4]||id===6&&!has(0,4)||id===3&&!has(0,1)))return;
 let c=costs(entry[3],level);if(!afford(c))return;
 pay(c);let total=time(entry[2],research);
 game[k]={id,total,left:total,speed:1};
 log(entry[0]+' gestart.',`Nog ${turns(total)} beurten.${game.turn+turns(total)>p?' Dit project loopt voorbij het einde van de ronde.':''}`,research?'book':'build');
}
function progress(k){
 let a=game[k];if(!a)return;
 a.left-=a.speed;
 if(a.left>1e-8)return;
 const id=a.id;
 if(a.opening){
  game.camp=false;game.pop=12;game.jobs=[4,0,3,5];game.build=null;
  [115,10,38,95,70,0,5].forEach((v,i)=>add(i,v));
  log('Tweede rondhuis voltooid.','Acht nieuwe bewoners. Onderzoek nu steenwinning.','village');return;
 }
 if(k==='build'){
  game.level[id]++;add(6,id===6?800:10);
  log(buildings[id][0]+' voltooid.',buildings[id][1]+(id===6?'':' +10 aanzien.'),'build');
 }else{
  game.tech[id]++;if(id===0&&game.tech[0]===1){game.jobs=[3,2,2,5]}add(6,12);let [name,info]=tree[id][game.tech[id]];
  log(name+' geleerd.',info+' +12 aanzien.','book');
 }
 game[k]=null;
}
const tripTime=id=>time(neighbors[id][6])*(game.buff.flood&&!has(0,2)?2:1);
function offer(id,kind,qty){
 let [, , , ,send,receive]=neighbors[id],c=[0,0,0,0,0];
 c[kind==='buy'?4:send]=(kind==='buy'?15:25)*qty*m;
 let value=qty*m*(kind==='sell'?20*(has(1,4)?1.25:1):kind==='buy'?20:30)*market()*(has(2,4)?1.2:1);
 return {c,index:kind==='sell'?4:receive,value};
}
function depart(id,kind,qty){if(!has(0,1))return;
 let {c}=offer(id,kind,qty);if(game.trip||done()||!afford(c)||neighbors[id][3]&&!has(0,2))return;
 pay(c);let total=tripTime(id);game.trip={id,kind,qty,total,left:total};
 log('Karavaan naar '+neighbors[id][0]+'.','De lading is onderweg. De beloning wordt bij aankomst berekend.','trade');
}
function arrival(){
 let a=game.trip;if(!a||(--a.left)>1e-8)return;
 let {index,value}=offer(a.id,a.kind,a.qty),before=game.stock[index];add(index,value);add(6,3);
 log('Handel met '+neighbors[a.id][0]+'.',`+${fmt(game.stock[index]-before)} ${names[index].toLowerCase()} en +3 aanzien.${game.stock[index]-before<value-.001?' De graanschuur is vol.':''}`,'trade');
 game.trip=null;
}
const effects={collapse:'Handel −20%',chill:'Voedsel −25%',flood:'Reistijd ×2',salt:'Voedselopslag +25%',frost:'Steen −50%'};
const esc=String;
const active=()=>Object.entries(game.buff).filter(([,n])=>n>0).map(([k,n])=>esc(effects[k])+' · '+n+' b.').join(' • ');
function buff(key,n){game.buff[key]=n;return effects[key]+' voor '+n+' beurten.'}
function gift(...pairs){
 return pairs.map(([i,v])=>{
  let before=game.stock[i];add(i,v);
  let actual=game.stock[i]-before;
  return sign(v)+' '+names[i].toLowerCase()+(Math.abs(actual-v)>.01?' (netto '+sign(actual)+')':'')
 }).join(', ')+'.';
}
const events=[
 ['De Late Bronstijd-instorting','Zeeverbindingen vallen stil. ',()=>buff('collapse',3)],
 ['Tinhandelaren uit Cornwall','Uit het westen komen beladen boten. ',()=>gift([2,30],[4,20])],
 ['Klimaatafkoeling','De Sub-Atlantische omslag brengt kou en regen. ',()=>buff('chill',2)],
 ['Reizende meester-steenhouwer','Een vakman deelt zijn kennis. ',()=>{if(!game.build)return 'Geen bouwplaats actief.';game.build.speed*=1.25;return '+25% bouwsnelheid voor het lopende project.'}],
 ['IJzererts in de heuvels','Verkenners ontdekken een ader aan de oppervlakte. ',()=>gift([2,40])],
 ['Zomerzonnewende bij het heiligdom','De stammen komen bijeen. ',()=>gift([5,15],[6,20])],
 ['Overstroming van de Avon','Paden staan blank. ',()=>{if(has(0,2))return 'Je brug houdt de route open.';if(game.trip){game.trip.left*=2;game.trip.total*=2}return buff('flood',2)}],
 ['Roversbende uit de heuvels','',()=>{if(defense()>=3)return 'Je strijders verslaan de rovers. '+gift([6,has(3,3)?30:15]);let hit=game.trip&&!has(3,1);if(hit)game.trip=null;return (hit?'Je karavaan is geroofd. ':'Plunderaars breken door de palissade. ')+gift([0,-25],[2,-10],[3,-20])}],
 ['Rijke eikel- en jachtoogst','De bossen wemelen van het wild. ',()=>gift([3,40],[5,10])],
 ['Onrust onder de arbeiders','',()=>has(1,3)?'De mead-hal voorkomt een staking.':'Het zware werk eist zijn tol. '+gift([5,-15])],
 ['Barnsteen uit het vasteland','Een karavaan brengt zeldzame barnsteen. ',()=>gift([4,35],[6,10])],
 ['Instorting van een steiger','',()=>{if(game.build?.id!==6)return 'Geen actieve steencirkel getroffen.';game.build.left=Math.min(game.build.total,game.build.left+game.build.speed);return 'Het heiligdom verliest één beurt bouwvoortgang.'}],
 ['Veeziekte onder de kuddes','',()=>has(2,2)?'Genezers beperken het verlies. '+gift([3,-15]):gift([3,-30])],
 ['Vredesverbond tussen stammen','De buren sluiten vrede. ',()=>gift([5,10],[4,15])],
 ['Zouthandelaren uit de kustmoerassen','Gezouten vlees blijft langer goed. ',()=>buff('salt',4)],
 ['Strenge vorst op Salisbury Plain','De grond is bevroren. ',()=>buff('frost',2)],
 ['Een bard bezingt je dorp','Je naam klinkt in heel Zuid-Engeland. ',()=>gift([6,25])],
 ['Woloverschot uit de kalkheuvels','De schapenhouderij floreert. ',()=>gift([4,30])],
 ['Twist tussen ambachtsgilden','',()=>has(1,4)?'Het gilde verzoent smeden en houtbewerkers.':'Ambachtslieden ruziën over materiaal. '+gift([5,-10])],
 ['Zonsverduistering boven Wessex','',()=>has(2,1)?'De barden verklaren de verduistering. '+gift([6,20]):'Angst grijpt om zich heen. '+gift([5,-15])]
];
function trigger(i){let [title,story,run]=events[i];log(title,story+run(),'star')}
function tick(){
 if(done())return;
 game.turn++;
 let e=economy(),net=e.net,short=game.stock[3]+net[3]<0;
 net.forEach((v,i)=>add(i,v));
 if(e.poor&&!game.poor)log('De kas is leeg','−2 moraal per beurt. Verkoop goederen of bouw een pottenbakkerij.','trade');
 if(e.doubt&&!game.doubt)log('Onzekerheid in de stam','−1,5 moraal per beurt. Bouw een bronaltaar voor geloof.','people');
 game.poor=e.poor;game.doubt=e.doubt;
 if(short){
  add(5,-6);game.growth=0;
  if(game.jobs[3]===game.pop&&game.stock[5]<52)add(5,Math.min(11,52-game.stock[5]));
  if(game.hungry&&!game.sick&&!has(2,2)){
   game.sick=true;add(5,-4);log('Ziekte in de rondhuizen','Aanhoudende honger kost nog eens 4 moraal. Een genezershut voorkomt dit.','people');
  }if(!game.hungry)log('Voedseltekort','−6 moraal per hongerbeurt. Verplaats arbeiders naar de jacht.','people')}
 else if(!e.poor&&!e.doubt&&game.stock[5]>=55&&game.pop<space()&&game.stock[3]>=game.pop*2){
  game.growth+=has(2,2)?2:1;
  if(game.growth>=6){game.pop++;game.growth=0;log('Een nieuwe bewoner.','Er is een extra arbeider beschikbaar.','people')}
 }
 game.hungry=short;if(!short)game.sick=false;
 arrival();
 if(has(2,3)&&game.turn%5===0){
  let n=routes().length;log('Pelgrims uit '+routes().map(a=>a[0]).join(', '),gift([4,n*4*market()],[6,n*3]),'flag');
 }
 progress('study');progress('build');
 for(let k of Object.keys(game.buff))if(--game.buff[k]<=0)delete game.buff[k];
 add(3,0);
 if(!game.camp&&game.turn>=game.eventAt){trigger(Math.floor(Math.random()*events.length));game.eventAt=game.turn+delay()}
 if(done())log('Het tijdperk eindigt in 900 v.Chr.',`${game.name} vergaart ${fmt(game.stock[6])} aanzien. ${game.level[6]?'De steencirkel blijft achter als erfenis van je stam.':'Het heiligdom bleef onvoltooid.'}`,'flag');
}

// Een room is één gezamenlijke ronde. De server verwerkt alleen opdrachten.
function requireGame(ok,message){if(!ok)throw new Error(message)}
function resolveWorld(world,user,a,now){
 const players=world.players;
 let me=players.findIndex(x=>x.uid===user),changed=false;
 const turn=Math.min(p,Math.floor((now-world.start)/interval));
 for(const player of players){
  game=upgrade(player.state);
  while(game.turn<turn){tick();game.stamp=world.start+game.turn*interval;changed=true}
 }
 function nameOf(n){
  requireGame(typeof n==='string'&&n.trim().length>0&&n.length<=24&&!/[\x00-\x1f<>]/.test(n),'Kies een naam van 1 tot 24 tekens.');
  requireGame(!players.some((x,i)=>i!==me&&x.state.name.toLowerCase()===n.trim().toLowerCase()),'Naam is al in gebruik.');
  return n.trim();
 }
 if(me<0){
  requireGame(a.op==='join','Meld je aan met de wereldcode.');
  requireGame(players.length<20&&turn<p,'Deze wereld is vol of afgelopen.');
  const s=fresh(nameOf(a.name));
  s.turn=turn;s.stamp=world.start+turn*interval;s.eventAt=turn+delay();
  s.log.forEach(l=>l.turn=turn);
  me=players.length;players.push({uid:user,state:s,seq:0});changed=true;
 }
 let player=players[me];game=player.state;
 if(!['join','sync'].includes(a.op)){
  requireGame(!done(),'De ronde is voorbij.');
  requireGame(player.seq===a.seq,'Bijgewerkt op een ander scherm. Controleer je dorp.');
  if((game.camp||!has(0,1))&&!['name','learn','make'].includes(a.op))throw Error('Voltooi de eerste stappen.');
  const i=a.i;
  const index=max=>requireGame(Number.isInteger(i)&&i>=0&&i<max,'Onbekende keuze.');
  switch(a.op){
   case 'more':case 'less':
    index(4);
    if(a.op==='more'){requireGame(free()>0&&(i!==1||has(0,1)),'Geen vrije arbeider of groeve gesloten.');game.jobs[i]++}
    else{requireGame(game.jobs[i]>0,'Geen arbeider aanwezig.');game.jobs[i]--}
    break;
   case 'learn':case 'make':{
    const research=a.op==='learn';index(research?4:buildings.length);
    const k=research?'study':'build';requireGame(!game[k],'Al bezig.');
    begin(research,i);requireGame(game[k],'Controleer kosten en vereisten.');break;
   }
   case 'send':
    index(4);requireGame(!game.trip&&['sell','swap','buy'].includes(a.mode)&&[1,2,3].includes(a.qty),'Controleer de karavaan.');
    depart(i,a.mode,a.qty);requireGame(game.trip,'Route gesloten of onvoldoende voorraad.');break;
   case 'feast':
    requireGame(game.stock[5]<100&&afford([0,0,0,30,5]),'Geen feest mogelijk.');
    pay([0,0,0,30,5]);add(5,10);log('Een feest voor de stam.','+10 moraal.','people');break;
   case 'name':game.name=nameOf(a.name);log('Je dorp heet nu '+game.name+'.','De raad legt de naam vast.','flag');break;
   default:throw Error('Onbekende opdracht.');
  }
  game.log.length=Math.min(300,game.log.length);player.seq++;changed=true;
 }
 return {changed,result:{state:game,me,seq:player.seq,now,roster:players.map(({state:s},id)=>({id,name:s.name,fame:s.stock[6],pop:s.pop,temple:s.level[6],phase:phase(s),tech:s.tech,level:s.level}))}};
}
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{headers,status});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return reply({error:'POST vereist'},405);
 const base=Deno.env.get('SUPABASE_URL');
 try{
  const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
  const key=keys.default||Object.values(keys)[0]||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const dbAuth=key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key};
  const token=req.headers.get('authorization')||'';
  if(!/^Bearer .+/i.test(token))return reply({error:'Log opnieuw in.'},401);
  const auth=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:token}});
  if(!auth.ok)return reply({error:'Log opnieuw in.'},401);
  const u=await auth.json();if(!u.id||!u.email||u.is_anonymous)return reply({error:'E-mailaccount vereist.'},403);
  const raw=await req.text();if(raw.length>1500)return reply({error:'Opdracht te groot.'},400);
  const a=JSON.parse(raw);
  async function db(method,query,data){
   const res=await fetch(base+'/rest/v1/wessex_worlds?'+query,{method,headers:{apikey:key,...dbAuth,'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
   if(!res.ok)throw Error('database');
   return (await res.json())[0];
  }
  const create=a.op==='create';
  if(!create&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(a.room))return reply({error:'Ongeldige wereldcode.'});
  for(let n=0;n<5;n++){
   const query=create?'owner_id=eq.'+u.id:'id=eq.'+a.room;
   let row=await db('GET',query);
   if(!row&&!create)return reply({error:'Wereld niet gevonden.'});
   const world=row?.world||{start:Date.now(),players:[]};
   let out;
   try{out=resolveWorld(world,u.id,create?{op:'join',name:a.name}:a,Date.now())}
   catch(e){return reply({error:e.message})}
   if(!row)row=await db('POST','select=*',{world,owner_id:u.id});
   else if(out.changed){
    const saved=await db('PATCH','id=eq.'+row.id+'&rev=eq.'+row.rev,{world,rev:row.rev+1});
    if(!saved)continue;
   }
   return reply({...out.result,room:row.id});
  }
  return reply({error:'Druk moment. Probeer opnieuw.'});
 }catch{return reply({error:'Controleer de serverconfiguratie en database.'},500)}
});
