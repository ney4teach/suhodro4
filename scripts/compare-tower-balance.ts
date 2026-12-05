// Workbench, not an optimal player. Fixed seeds make the same heuristic comparable.
import { Game } from '../src/game/engine'
import { TOWERS, MERGED_TOWERS, WAVES } from '../src/game/config'
import { CLASSIC_MAP, pointAtLength, generateMap } from '../src/game/map'
const orig=Math.random
function seed(n:number) { Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296) }
function isolated(id:string,w:number,l:number) {
  seed(17);const g=new Game();g.useMap(CLASSIC_MAP);g.unlockAllTowers();g.shop.push(id);g.beginPreview();g.gold=99999;g.lives=100;g.avatar.x=940;g.avatar.y=10
  const build=g.build(300,200,id);if(!build.towerId)throw Error(id)
  g.towerById(build.towerId)!.level=l;g.wave=w;g.startWave()
  let ticks=0;while(g.phase==='wave'&&ticks++<6000)g.update(.05)
  return [g.stats.kills,g.stats.bossKills]
}
function matches(s:number,style:string){
  seed(s);const g=new Game();g.useMap(s===0?CLASSIC_MAP:generateMap(s));g.beginPreview()
  const bought:Record<string,number>={};let minLives=g.lives
  const occupied=(x:number,y:number)=>g.canPlace(x,y)!==null;
  const samples=Array.from({length:75},(_,n)=>pointAtLength(n*34))
  const loc=(range:number)=>{let b:{x:number,y:number,v:number}|undefined;for(let x=20;x<960;x+=40)for(let y=20;y<600;y+=40){if(occupied(x,y))continue;let v=0;for(let i=0;i<samples.length;i++){if(Math.hypot(samples[i].x-x,samples[i].y-y)<=range){v+=i<42?1.12:1}}
    if(!b||v>b.v)b={x,y,v}
  }return b}
  for(let n=1;n<=10;n++){
    if(g.phase!=='preview') break;
    const wave=WAVES[n-1]
    if(style==='mixed'&&n>1&&g.gold>90)g.roll()
    const limits=style==='wide'?11:style==='tall'?3:7
    for(let i=0;i<14;i++){
      const options=TOWERS.filter(t=>g.shop.includes(t.id)&&t.price<=g.gold)
      const score=(t:typeof TOWERS[number])=>{
        const mult=t.attack==='pierce'?(wave.armor==='light'?1.5:.75):t.attack==='crush'?(wave.armor==='medium'?1.5:1):t.attack==='magic'?(wave.armor==='heavy'?1.5:0.9):.85
        const reach=t.range**.55
        return (t.damage/t.interval+(t.burn?.dps??0))*reach*mult*(t.splash?1.7:t.chain?1.7:t.targets?1.35:t.line?1.32:1)/t.price*(1/(1+(bought[t.id]??0)*.42))
      }
      const ordered=options.sort((a,b)=>score(b)-score(a));const u=[...g.towers].filter(t=>t.level<5).sort((a,b)=>a.level-b.level)[0];
      if(g.towers.length<limits&&ordered[0]&&(style!=='tall'||!u||n<3)){
        const d=ordered[0],p=loc(d.range);if(!p)break; const x=g.build(p.x,p.y,d.id);if(!x.ok)break;bought[d.id]=(bought[d.id]??0)+1;
      }else if(u&&g.upgrade(u.id).ok){continue}else if(n>=3&&style==='tall'&&g.towers.length<6&&ordered[0]){const d=ordered[0],p=loc(d.range);if(!p||!g.build(p.x,p.y,d.id).ok)break;bought[d.id]=(bought[d.id]??0)+1}else break;
    }
    const l=loc(110);if(l){g.avatar.x=l.x;g.avatar.y=l.y}
    g.startWave();let ticks=0;while((g.phase as string)==='wave'&&ticks++<9000){g.update(.05);if(n===10&&g.creeps.some(c=>c.isBoss))g.useAbility()}
    minLives=Math.min(minLives,g.lives)
  }
  return `${g.phase}:w${Math.min(g.wave,10)}:${minLives}♥:boss${g.stats.bossKills}`
}
try{
if(process.argv[2]==='campaign'){for(const s of [0,1,7,23,49,1337,11,101,909,1103,2026,9999])console.log(s,...['wide','tall','mixed'].map(x=>matches(s,x)));}
else for(const d of [...TOWERS,...MERGED_TOWERS]) console.log([d.id,d.price,...[1,2,3,10].map(w=>isolated(d.id,w,w===10?5:3).join('/'))].join('\t'))
}finally{Math.random=orig}
