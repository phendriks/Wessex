// Run after node build.cjs. Use the actual browser bundle and solo planner.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/../docs/index.html','utf8').split('<script>')[1].split('</script>')[0];
const core=script.slice(0,script.indexOf('const $=id'));
const planner=script.slice(script.indexOf('function suggest()'),script.indexOf('function simulate('));
const runs=Number(process.argv[2]||200),version=Number(process.argv[3]||5);
const turns=Number(process.argv[4]||200),actions=Number(process.argv[5]||3);
const production=Number(process.argv[6]||1),supplies=Number(process.argv[7]||1);
const simulate=new Function('random','assert',(core+planner+`
let world,game;
const nowLocal=()=>game.turn*rules.interval;
const day=()=>dayAt(world,nowLocal());
return function run(seed,version,turns,actions,style,production,supplies){
  world=createWorld(0,seed);
  world.version=version;
  if(version===5)world.localSetup={turns,actions,supplies,production};
  join(world,'Dunmere',seed%5,0);
  game=world.players[0].s;
  assert.equal(timing(game).turns,turns);
  assert.equal(timing(game).actions,actions);
  let count=0;
  while(!world.end){
    if(style==='afwezig'&&game.turn%5===4){
      while(occupied(game))play(world,0,{op:'answer',id:unresolved(game).id,
        pay:game.level[18]>=2&&canPay(game,tribute(game))},nowLocal());
      if(!world.end)play(world,0,{op:'pass'},nowLocal()+rules.interval);
    }else simulateTurn(style!=='zonder hof');
    assert(game.stock.every(v=>Number.isFinite(v)&&v>=0));
    assert(++count<=turns && game.turn<=turns && actionsLeft(game)>=0);
  }
  assert(game.turn===turns||game.stock[15]>=timing(game).goal);
  return {goal:game.stock[15]>=timing(game).goal,end:turnNumber(game),score:game.stock[15],
    projects:game.projects||0,builds:game.level.slice(20).filter(Boolean).length,seal:game.seal};
}`).replaceAll('Math.random','random'));
let state;
const playRound=simulate(()=> (state=state*16807%2147483647)/2147483647,assert);
for(const style of ['met hof','zonder hof','afwezig']){
  const rows=[];
  for(let n=0;n<runs;n++){
    state=n+436;
    rows.push(playRound(n,version,turns,actions,style,production,supplies));
  }
  const median=k=>+rows.map(r=>r[k]).sort((a,b)=>a-b)[Math.floor(runs/2)].toFixed(2);
  console.log(JSON.stringify({version,turns,actions,production,supplies,style,runs,wins:rows.filter(r=>r.goal).length,
    bySeal:[0,1,2,3,4].map(i=>rows.filter(r=>r.seal===i&&r.goal).length),
    early:rows.filter(r=>r.end<turns*.75).length,turn:median('end'),score:median('score'),
    projects:median('projects'),buildings:median('builds')}));
}
