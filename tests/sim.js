// 自動プレイでバランスと進行不能を確認
const C=require('../js/core.js'),D=require('../js/data.js');
function rnd(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function run(seed,{smart=true,hours=12,log=false}={}){
 const s=C.newState(0);s.autoSkill=true;s.autoStat=true;const g=new C.Game(s,rnd(seed));
 let t=0,fails=0,cool=0,lastClear=0;const out=[];
 while(t<hours*3600){g.tick(.1);t+=.1;
  if(smart&&g.enemy&&g.enemy.charge>0&&g.enemy.charge<2.6){for(let i=0;i<6;i++){const sk=C.SKILL[s.slots[i]];if(sk&&(sk.shield||(sk.st&&sk.st[0]==='stun'))&&g.canUse(i)){g.use(i);break}}}
  for(const e of g.events){if(e.t==='clear'){out.push(`area${e.area+1} t=${(t/60).toFixed(1)}m lv=${s.lv} fails=${fails} skills=${Object.keys(s.skills).length}`);fails=0;g.setArea(Math.min(s.unlocked,D.AREAS.length))}
   if(e.t==='lose'&&e.boss){fails++;cool=t+90}
   if(e.t==='floor'&&e.n%10===1)out.push(`endless ${e.n} t=${(t/60).toFixed(0)}m lv=${s.lv} deaths=${s.deaths}`)}
  g.events.length=0;
  if(Math.round(t*10)%50===0){
   if(s.pts)C.spreadStats(s);
   for(const k of ['weapon','armor','charm'])C.upgradeGear(s,k);
   // 強いスキルを装備して強化
   const e=C.isEndless(s)?null:D.AREAS[s.area].boss;
   const score=id=>{const k=C.SKILL[id];let m=1;if(e){if(D.WEAK[e.el].includes(k.el))m=1.7;else if(k.el===e.el)m=.55}return k.pow?k.pow*(k.hits||1)*C.skillPower(s,id)*m/k.cd:0};
   const ids=Object.keys(s.skills);const n=C.slotCount(s);
   const best=f=>ids.filter(f).sort((a,b)=>C.SKILL[b].rank-C.SKILL[a].rank)[0];
   const pick=[];const df=best(i=>C.SKILL[i].shield),hl=best(i=>C.SKILL[i].heal);if(df)pick.push(df);if(hl&&n>3)pick.push(hl);else if(hl&&!df)pick.push(hl);
   ids.filter(i=>C.SKILL[i].pow&&!pick.includes(i)).sort((a,b)=>score(b)-score(a)).slice(0,n-pick.length).forEach(i=>pick.push(i));
   for(let i=0;i<6;i++)s.slots[i]=pick[i]||null;
   for(const id of pick){if(C.upgradeCost(s,id)<s.gold*.3)C.upgradeSkill(s,id)}
   if(g.bossReady()&&!g.bossMode&&t>cool)g.challenge();
  }
 }
 out.push(`end lv=${s.lv} area=${s.area} unlocked=${s.unlocked} floor=${s.endless+1} deaths=${s.deaths} gold=${s.gold} gear=${JSON.stringify(s.gear)} skills=${Object.keys(s.skills).length}`);
 return out;
}
console.log(run(1).join('\n'));console.log('--- no smart');console.log(run(2,{smart:false,hours:6}).join('\n'));
