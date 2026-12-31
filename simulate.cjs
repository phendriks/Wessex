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
for (let seal=0;seal<5;seal++) {
  let wins=0,turns=0,score=0;
  for (let run=0;run<120;run++) {
    let seed=run+436;
    Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
    world=createWorld(0,run);
    join(world,'Dunmere',seal,0);
    game=world.players[0].s;
    while (!world.end) {
      simulateDay();
      play(world,0,suggest(),nowLocal());
      assert(game.stock.every(v=>Number.isFinite(v)&&v>=0));
      assert(game.turn<=200);
    }
    wins+=Number(game.stock[15]>=100);
    turns+=game.turn;
    score+=game.stock[15];
  }
  console.log(seals[seal].split(' · ')[0],wins,'/120',Math.round(turns/120),'beurten',Math.round(score/120),'aanzien');
}
`,{console,assert});

