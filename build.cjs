// Bundle only at release time. The server imports the same ES modules directly.
const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const core=['catalog','economy','moments','maintenance','raids','world'].map(name=>
  read('supabase/functions/wessex/'+name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')
);
core.push(read('client/territory.mjs').replace(/^export /gm,''));
const client=['items','cartography','graphics','session','views','dashboard','pages','lobby','turnbar','rooms','panels','app'].map(name=>read('client/'+name+'.js'));
const code=['"use strict";',...core,...client].join('\n');
new Function(code);
const css=read('client/paper.css')+read('client/medieval.css')+read('client/layout.css')+read('client/turnbar.css')+read('client/moments.css')+read('client/rooms.css')+read('client/panels.css')+read('client/desk.css');
const html=read('client/shell.html').replace('/*STYLE*/',()=>css).replace('/*CODE*/',()=>code)
  .replace(/@([\w-]+\.(?:png|jpg))@/g,(_,name)=>{
    const mime=name.endsWith('.jpg')?'jpeg':'png';
    return 'data:image/'+mime+';base64,'+fs.readFileSync('docs/'+name).toString('base64');
  });
fs.writeFileSync('docs/index.html',html);

