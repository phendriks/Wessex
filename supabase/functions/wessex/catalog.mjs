// Identifiers are stable save keys. Append entries instead of reordering them.
export const rules = { turns: 200, actions: 3, interval: 10800000, bank: 8, windowMs: 28800000, windowTurns: 4, strikeLimit: 5, goal: 100, maxPlayers: 20, odds: 999999 };
export const goods = ['Hout','Steen','Graan','Gerst','Wild vlees','IJzererts','Koper','Tin','Klei','Baksteen','Wol/linnen','Brons','Smeedijzer','Rijkdom','Religie','Aanzien'];
export const seals = [
  'Vruchtbare Rivierdelta · akkers en kleiput, +25% klei en baksteen',
  'Rijke Heuvelrug · groeve II, 40 erts en 30 koper, goedkopere en productievere mijn',
  'Oude Kloosterwoud · hout II, kluizenaar en korting op kerkelijke bouw',
  'Handelskruispunt · handel, 60 gerst en 40 linnen, +20% handelsinkomsten',
  'Koninklijke Jachtgronden · jacht en hoeve II, +35% wild, −20% verbruik'
];
export const modifiers = [
  'Koninklijke Subsidie · 100 hout, 100 steen, 50 graan en handelskennis',
  'Gouden Eeuw · +25% productie',
  'Vrijgevige Vorst · +0,5% gunst tot 10%',
  'De Kleine IJstijd · dubbel verbruik en −20% akkers',
  'Zware Tienden · −25% rijkdom',
  'IJzeren Tucht · rentmeester werkt op 55%',
  'Wispelturige Markt · twee prijzen wisselen elke 10 beurten',
  'Gilde van Bouwmeesters · extra verbetering elke 20 beurten',
  'Kloosterhervorming · −1% onderzoekskosten per kloosterling',
  'Wedloop om de Kroon · aanzien ×0,8 tot iemand 50 haalt, daarna ×1,5'
];
export const events = ['Zachte zomer · +25% akkers','Koninklijke jaarmarkt · +20% verkoop','Grote pelgrimstocht · religie telt ×1,5','Zware regenval · −20% klei en steen, +15% akkers'];
export const ages = ['Overleven','Ambacht, handel en geloof','Metaal en kloosterleven','Adel en eindsprint'];
export const age = turn => Number(turn >= 48) + Number(turn >= 100) + Number(turn >= 152);
export const year = turn => 1050 + turn * 1.25;

// Cost maps use the indices of goods. Research opens one or more building lines.
// Direct prerequisites by stable study id. A seal can grant a study at founding.
const prerequisites = [
  [], [], [], [1], [2], [1], [5], [1], [3], [6], [4,6], [4], [7,9], [9,10], [11], [13,14]
];
export const studies = [
  ['Start',{}],
  ['Landbouw',{0:30,1:20}],
  ['Jachtkunst',{0:40,1:15}],
  ['Dorpsuitbreiding',{0:50,1:40,2:20}],
  ['Mijnbouw',{0:80,1:60,4:25}],
  ['Kleiwinning',{0:70,1:50,2:40}],
  ['Steenbakken',{0:100,1:80,8:50}],
  ['Textiel & weven',{0:90,1:40,3:50}],
  ['Handel & muntslag',{0:120,1:100,3:60}],
  ['Geloofsleer',{0:140,1:120,9:30}],
  ['Bronsgieten',{1:150,9:80,6:40,7:25}],
  ['IJzersmeden',{1:200,9:120,5:60}],
  ['Kloosterorde',{0:180,9:100,10:40}],
  ['Kerkbouw',{9:300,12:80,11:40,13:50}],
  ['Leenstelsel',{9:400,12:150,11:80,13:150}],
  ['Meesterbouwkunst',{9:800,12:300,11:200,13:500}]
].map(([name,cost],i)=>({name,cost,requires:prerequisites[i],era:i<5?0:i<10?1:i<14?2:3}));

function line(name,study,levels) {
  return { name, study, levels: levels.map(([label,cost,value])=>({label,cost,value})) };
}

export const buildings = [
  line('Houthakkerskamp',0,[
    ['Kamp',{},12],['Houtvesterspost',{0:40,1:20},22],
    ['Houtzagerij',{0:90,1:60,12:20},38],['Grote Houtmolen',{9:200,12:80},60]
  ]),
  line('Steengroeve',0,[
    ['Oppervlaktegroeve',{},10],['Steenhouwerij',{0:45,1:25},19],
    ['Diepe Groeve',{0:80,1:90,12:25},33],['Meestergroeve',{9:180,12:90},52]
  ]),
  line('Akkers',1,[
    ['Kleine Akkers',{0:25,1:15},[8,6]],['Ploegland',{0:60,1:40},[15,12]],
    ['Drieslagstelsel',{0:120,1:80,12:30},[26,20]],['Graanschuur-landgoed',{9:220,12:70},[42,34]]
  ]),
  line('Boerenhoeve',1,[
    ['Boerenhut',{0:30,1:20,2:15},5],['Boerderij',{0:65,1:45,2:35},12],
    ['Grote Hoeve',{0:110,9:80,2:60},22],['Heerenboerderij',{9:180,12:50,2:100},35]
  ]),
  line('Jachthut',2,[
    ['Jachtkamp',{0:40,1:20},7],['Jachthuis',{0:85,1:50,2:20},14],
    ['Koninklijk Jachtslot',{0:140,9:90,12:40},24]
  ]),
  line('Burgerhuis',3,[
    ['Vakwerkhuis',{0:45,1:30,2:20},5],['Stenen Stadshuis',{0:80,9:70,4:40},14],
    ['Patriciërswoning',{9:160,12:60,10:30},25]
  ]),
  line('Diepe Mijn',4,[
    ['Mijnschacht',{0:80,1:60,4:20},[4,3,2]],['Versterkte Mijn',{0:150,1:110,9:50},[8,6,4]],
    ['Diepe Schacht',{9:250,12:90,11:40},[14,11,8]]
  ]),
  line('Kleiput',5,[
    ['Kleigroeve',{0:60,1:40,2:30},10],['Oeverafgraving',{0:110,1:80,2:50},19],
    ['Grote Kleiwinning',{0:160,9:120,12:40},32]
  ]),
  line('Steenbakkerij',6,[
    ['Veldoven',{0:100,1:80,8:40},5],['Steenoven',{0:160,1:120,8:90},10],
    ['Ringoven',{9:220,12:70,8:150},18]
  ]),
  line('Schapenweide en vlasakker',7,[
    ['Weide & weefgetouw',{0:120,1:50,2:60},4],['Weverij',{0:180,9:90,3:80},8],
    ['Lakenhal',{9:240,12:60,11:40},14]
  ]),
  line('Handelspost',8,[
    ['Marktkraam',{0:100,1:100,3:50},15],['Handelshuis',{9:180,12:60,10:40},35],
    ['Gildehuis der kooplieden',{9:300,12:120,11:80},60]
  ]),
  line('Kleine kapel',9,[
    ['Houten Kapel',{0:120,1:150,9:40},1],['Stenen Dorpskapel',{9:200,12:50,10:30},2.5]
  ]),
  line('Bronsgieterij',10,[
    ['Bronsoven',{1:150,9:80,6:40},3],['Klokkengieterij',{9:260,12:100,6:90,7:60},7]
  ]),
  line('Wolfoven',11,[
    ['Wolfoven',{1:200,9:120,5:50},4],['Watergedreven smelterij',{9:320,12:110,11:60},9]
  ]),
  line('Pastorie & nonnerie',12,[
    ['Kloosterverblijf',{0:150,9:100,10:20},4],['Abdijcomplex',{9:280,12:90,10:60},10]
  ]),
  line('Kerk',13,[
    ['Parochiekerk',{9:300,12:100,11:50},4],['Kapittelkerk',{9:450,12:160,11:100,13:200},7]
  ]),
  line('Landhuis van de Heer',14,[
    ['Heerenhuis',{9:400,12:150,11:80,13:100},1],['Kasteel / Burcht',{9:650,12:250,11:150,13:350},1.2]
  ]),
  line('Kathedraal',15,[
    ['Kathedraal',{9:800,12:300,11:200,13:500},12],['Aartsbisdom Kathedraal',{9:1200,12:500,11:350,13:1000},20]
  ])
];


export const frontier = Object.freeze({
  turns:3, limit:[0,60,100,150,220], gangs:['Wolf','Raaf','Everzwijn'],
  fees:[10,28,55,30], chances:[.85,.22,.60,.25],
  jobs:['Grondstoffen roven','Voorwerp stelen','Inwoner ontvoeren','Inwoner vermoorden'],
  buying:[16,22,28,34], loot:[12,16,20,24], damage:.32, itemIncome:.05,
  research:[16,25], construction:[[20,60,106],[32,78,125]],
  phases:['Vestiging','Uitwisseling','Organisatie','Gezag']
});
studies.push(
  {name:'Gerechtelijkheid',cost:{0:55,1:35},requires:[3],era:0},
  {name:'Domeinbeheer',cost:{0:50,1:45},requires:[5],era:0}
);
buildings[10].levels.push({label:'Jaarmarkt',cost:{9:450,12:160,11:100,13:100},value:75});
buildings.push(
  line('Gerechtshof',16,[
    ['Dorpswacht',{0:65,1:50},1],['Vierschaar',{0:90,9:45},2],['Grafelijk hof',{9:90,12:20,13:30},3]
  ]),
  line('Rentmeestershuis',17,[
    ['Werf',{0:75,1:60},1],['Bouwloods',{9:60,10:25},2],['Ambachtshof',{9:120,12:30},3]
  ])
);
export const health=(s,i)=>(s.hp?.[i]??4)/4;
export const tradeMax=s=>s.hp?Math.floor(frontier.limit[s.level[10]]*health(s,10)):100000;
export const tradeLeft=s=>s.hp?Math.max(0,s.level[10]-s.traded):Math.max(0,rules.actions-s.used);
export const windowSize=s=>s.hp?frontier.turns:rules.windowTurns;

// Stable IDs. Zero is basic construction, never a discovery.
export const curriculum={
  duration:[0,5,6,9,10,8,10,10,11,11,11,11,11,12,13,18,9,10,20],
  materialFactor:.45,
  finale:18, finalFaith:1
};
studies.push({name:'Koorzang en liturgie',cost:{0:20,1:10},requires:[12,15,16,17],era:3});
export const studyCount=s=>s.academy?studies.length:s.hp?18:16;
export const sealLabel=(s,i)=>s.academy?seals[i].replace('handel, ','').replace('jacht en ',''):seals[i];
