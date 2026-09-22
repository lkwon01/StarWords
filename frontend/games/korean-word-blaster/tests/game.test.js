import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {items,stages,words,shopItems,audioEntries,choicesFor,targetPool,hitReward,starsFor} from '../content.js';
import {STORAGE_KEY,freshProgress,readProgress,writeProgress,earn,completeMission,levelFor,purchase,dayMastered,recognize,roundQueue,repeatNeeded} from '../progress.js';

test('picture choices always include the answer and never repeat a semantic picture',()=>{
  for(const id of Object.keys(items))for(let trial=0;trial<20;trial++){
    const choices=choicesFor(id,Object.keys(items),3);
    assert.equal(choices.length,3);assert.equal(choices.filter(other=>other===id).length,1);
    assert.equal(new Set(choices.map(other=>items[other].icon)).size,3);
  }
});
test('every assessed sound is explicitly introduced, with five distinct picture choices',()=>{
  for(const [index,stage] of stages.entries()){
    for(const id of stage.rounds){assert.ok(stage.ids.includes(id));assert.ok(items[id]);assert.equal(choicesFor(id,targetPool(index),stage.choices).length,stage.choices);}
  }
  assert.equal(stages[0].choices,5);
  assert.equal(stages.length,7);
  assert.deepEqual(stages.flatMap(stage=>stage.ids),words.map(item=>item.id));
});
test('all playable content and Korean recordings are vocabulary only',()=>{
  assert.equal(words.length,51);
  assert.deepEqual(Object.keys(items),words.map(word=>word.id));
  assert.deepEqual(audioEntries.filter(entry=>entry.language==='ko').map(entry=>entry.id),words.map(word=>word.id));
  for(const stage of stages) for(const id of [...stage.ids,...stage.rounds]) assert.ok(words.some(word=>word.id===id));
  assert.ok(!JSON.stringify(audioEntries).includes('sentence-'));
});
test('hit reward gives coins, experience and a three-hit combination bonus',()=>{
  let streak=0,coins=0,points=0;
  for(let i=0;i<3;i++){const reward=hitReward(streak,true);streak=reward.streak;coins+=reward.coins;points+=reward.points;}
  assert.equal(streak,3);assert.equal(coins,35);assert.equal(points,350);
  assert.deepEqual(hitReward(streak,false),{streak:0,coins:10,points:100,xp:20});
});
test('first mission buys a useful cosmetic and earns level two',()=>{
  let p=freshProgress();
  for(let i=0;i<4;i++)p=earn(p,15,30);
  p.mastery[0]=Object.fromEntries(stages[0].ids.map(id=>[id,2]));
  p=completeMission(p,0,3);
  assert.equal(p.coins,90);assert.equal(levelFor(p.xp),2);assert.equal(p.unlocked,1);
  const result=purchase(p,'aurora');assert.equal(result.status,'bought');assert.equal(result.progress.coins,10);assert.equal(result.progress.equipped.ship,'aurora');
});
test('purchases enforce cost and level and never charge for an owned item',()=>{
  const start=freshProgress();assert.equal(purchase(start,'comet').status,'needCoins');assert.equal(purchase(start,'aurora').status,'needLevel');
  const rich=earn(start,300,300),bought=purchase(rich,'aurora');
  assert.equal(bought.progress.coins,220);assert.equal(rich.coins,300);
  const again=purchase(bought.progress,'aurora');assert.equal(again.status,'equipped');assert.equal(again.progress.coins,220);assert.equal(again.progress.owned.filter(id=>id==='aurora').length,1);
  assert.equal(purchase(rich,'unknown').status,'invalid');
  assert.ok(shopItems.every(item=>item.price>=0));
});
test('equipping engines keeps ship ownership and configuration',()=>{
  const rich=earn(freshProgress(),300,300);
  const ship=purchase(rich,'aurora').progress,engine=purchase(ship,'violet').progress;
  assert.equal(engine.equipped.ship,'aurora');assert.equal(engine.equipped.trail,'violet');assert.equal(engine.coins,120);
});
test('practice earns coins without unlocking missions or replacing stars',()=>{
  const start=freshProgress(),after=completeMission(start,5,3,true);
  assert.equal(after.unlocked,0);assert.deepEqual(after.stars,[0,0,0,0,0,0,0]);assert.equal(after.coins,30);
  start.mastery[0]=Object.fromEntries(stages[0].ids.map(id=>[id,2]));
  const best=completeMission(completeMission(start,0,3),0,1);assert.equal(best.stars[0],3);
});
test('stars reflect listening accuracy while level uses experience',()=>{
  assert.equal(starsFor(0,4),1);assert.equal(starsFor(3,4),2);assert.equal(starsFor(4,4),3);
  assert.equal(levelFor(149),1);assert.equal(levelFor(150),2);assert.equal(levelFor(300),3);
});
test('corrupt, blocked and forged storage cannot break the wallet or equipment',()=>{
  assert.deepEqual(readProgress({getItem(){throw Error('blocked');}}),freshProgress());
  assert.deepEqual(readProgress({getItem:()=>'{'}),freshProgress());
  const p=readProgress({getItem:()=>JSON.stringify({version:2,coins:-5,xp:2.5,unlocked:99,owned:['invalid','comet'],equipped:{ship:'solar',trail:'comet'},stars:[99,-2],labels:true})});
  assert.equal(p.coins,0);assert.equal(p.xp,0);assert.equal(p.unlocked,0);assert.equal(p.equipped.ship,'silver');assert.equal(p.equipped.trail,'comet');assert.deepEqual(p.stars,[0,0,0,0,0,0,0]);
  assert.equal(writeProgress({setItem(){throw Error('quota');}},p),false);
});
test('old reading-game saves preserve settings without inventing listening progress',()=>{
  const p=readProgress({getItem:key=>key===STORAGE_KEY?null:JSON.stringify({version:1,unlocked:5,stars:[3,3,3,3,3,3],sound:false,motion:false})});
  assert.equal(p.unlocked,0);assert.equal(p.sound,false);assert.equal(p.motion,false);assert.equal(p.coins,0);
});
test('wallet and equipment survive a save/reload',()=>{
  let data;const storage={setItem:(key,value)=>data=value,getItem:()=>data};
  const p=purchase(earn(freshProgress(),300,300),'solar').progress;
  assert.equal(writeProgress(storage,p),true);assert.deepEqual(readProgress(storage),p);
});
test('all Korean, meaning, instruction and shop clips contain audible PCM samples',()=>{
  for(const entry of audioEntries){
    const bytes=readFileSync(new URL('../assets/audio/'+entry.language+'/'+entry.id+'.wav',import.meta.url));
    assert.equal(bytes.toString('ascii',0,4),'RIFF',entry.id);assert.equal(bytes.toString('ascii',8,12),'WAVE',entry.id);
    const dataOffset=bytes.indexOf(Buffer.from('data'))+8;let peak=0;
    for(let i=dataOffset;i+1<bytes.length;i+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)));
    assert.ok(peak>500,entry.language+'/'+entry.id);
  }
});

test('each day requires two independent recognitions; misses return on separate appearances',()=>{
  for(let stage=0;stage<stages.length;stage++){
    let counts={};const queue=roundQueue(stage,counts);
    assert.equal(dayMastered(counts,stage),false);
    for(let i=0;i<queue.length;i++){
      assert.ok(i<60,'queue terminates after successful recognition');
      const id=queue[i];
      if(stages[stage].ids.includes(id)){
        counts=recognize(counts,id,i!==0); // the first answer uses a hint
        if(i===0)assert.equal(counts[id],0);
      }
      repeatNeeded(queue,i,counts,stage);
      if(i+1<queue.length)assert.notEqual(queue[i],queue[i+1]);
    }
    assert.equal(dayMastered(counts,stage),true);
    let p=freshProgress();p.unlocked=stage;
    assert.equal(completeMission(p,stage,3),p);
    p.mastery[stage]=counts;
    assert.equal(completeMission(p,stage,3).unlocked,Math.min(6,stage+1));
  }
});
test('v2 migration preserves earned wallet, gear and settings but resets day progress',()=>{
  const old={...purchase(earn(freshProgress(),300,300),'aurora').progress,version:2,unlocked:5,stars:[3,3,3,3,3,3],sound:false};
  const p=readProgress({getItem:key=>key==='korean-word-blaster:v2'?JSON.stringify(old):null});
  assert.equal(p.coins,220);assert.equal(p.xp,300);assert.equal(p.equipped.ship,'aurora');assert.equal(p.sound,false);
  assert.equal(p.unlocked,0);assert.ok(p.stars.every(n=>n===0));assert.ok(p.mastery.every(counts=>Object.keys(counts).length===0));
});
test('partial recognition saves survive reload and practice does not overwrite them',()=>{
  const p=freshProgress();p.mastery[0]={hello:1};
  const after=completeMission(p,0,3,true);
  assert.deepEqual(after.mastery,p.mastery);assert.equal(after.unlocked,0);
  const restored=readProgress({getItem:key=>key===STORAGE_KEY?JSON.stringify(after):null});
  assert.deepEqual(restored,after);
});
test('every vocabulary picture has a bundled symbol',()=>{
  const svg=readFileSync(new URL('../assets/art/pictures.svg',import.meta.url),'utf8');
  for(const item of words)assert.ok(svg.includes('id="'+item.icon+'"'),item.id);
});
