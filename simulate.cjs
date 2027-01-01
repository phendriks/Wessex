// Run the bundled local planner with identical random sequences for each starting seal.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/docs/index.html','utf8').split('<script>')[1].split('</script>')[0];
const core=script.slice(0,script.indexOf('const $=id'));
const planner=script.slice(script.indexOf('function suggest()'),script.indexOf('function simulate('));
vm.runInNewContext(core+planner+`
let world,game;
const nowLocal=()=>game.turn*rules.interval;
const day=()=>dayAt(world,nowLocal());
for(const style of ['voorspoedig','zonder hof','afwezig']){
  const rows=[];
  for(let run=0;run<200;run++){
    let seed=run+436;
    Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
    const seal=run%seals.length;
    world=createWorld(0,run);world.version=4;
    join(world,'Dunmere',seal,0);
    game=world.players[0].s;
    let important=null,done=null;
    while(!world.end){
      if(style==='afwezig'&&game.turn%5===4){
        while(occupied(game))play(world,0,{op:'answer',id:unresolved(game).id,pay:game.level[18]>=2&&canPay(game,tribute(game))},nowLocal());
        if(!world.end)play(world,0,{op:'pass'},nowLocal()+rules.interval);
      }else simulateTurn(style!=='zonder hof');
      assert(game.stock.every(v=>Number.isFinite(v)&&v>=0));
      assert(game.turn<=rules.turns);
      if(!important&&game.learned.length>=studies.length-1)important=game.turn;
      if(!done&&game.learned.length===studies.length)done=game.turn;
    }
    rows.push({seal,important,done,end:game.turn,score:game.stock[15],last:game.academy.last});
  }
  function dist(k){
    const v=rows.map(r=>r[k]).filter(Boolean).sort((a,b)=>a-b);
    return [v.length,...[.1,.5,.9].map(p=>v[Math.floor(p*v.length)])];
  }
  console.log(style,dist('important'),dist('done'),dist('end'),rows.filter(r=>r.score>=rules.goal).length,
    seals.map((_,i)=>rows.filter(r=>r.seal===i&&r.done).length),'gemiddeld voltooid', Math.round(rows.reduce((a,r)=>a+(r.done||0),0)/Math.max(1,rows.filter(r=>r.done).length)*10)/10);
}
`,{console,assert});
