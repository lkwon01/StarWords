import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
// Each node:test file runs in its own process; select the Mandarin entry before module loading.
globalThis.location={pathname:'/games/mandarin-word-blaster/index.html'};
const {course,mandarinExamples}=await import('../course.js');
const {words,stages,choicesFor,items,directions}=await import('../content.js');
const {STORAGE_KEY,readProgress,writeProgress,freshProgress,recognize,roundQueue,repeatNeeded}=await import('../progress.js');
const {fixture}=await import('./speaking-fixture.js');
const {loadAccountProgress,saveSpeakingProgress,beginListeningActivity,finishListeningActivity,loadActivities}=await import('../account-progress.js');

test('Mandarin Day 1 has tone-marked pinyin, reviewed patterns and five distinct choices',()=>{
  assert.equal(course.id,'zh');assert.equal(stages.length,1);assert.equal(words.length,7);
  assert.equal(words.find(w=>w.id==='hello').pinyin,'nǐ hǎo');assert.equal(words.find(w=>w.id==='name').pinyin,'míngzi');
  assert.ok(mandarinExamples.some(e=>e.text==='我叫安娜。'));assert.ok(mandarinExamples.some(e=>e.text==='我来自美国。'));
  for(const word of words){assert.ok(word.pinyin);assert.doesNotMatch(word.ko,/[\uac00-\ud7a3]/);const choices=choicesFor(word.id,stages[0].ids,5);assert.equal(choices.length,5);assert.ok(choices.includes(word.id));assert.equal(new Set(choices.map(id=>items[id].icon)).size,5);}
  assert.match(directions.help,/Mandarin Chinese/);assert.doesNotMatch(directions.help,/Korean/);
  const backend=JSON.parse(readFileSync(new URL('../../../../backend/speaking/mandarin-lessons.json',import.meta.url),'utf8'));
  assert.deepEqual(backend[0].words,Object.fromEntries(words.map(w=>[w.id,w.ko])));
  const svg=readFileSync(new URL('../assets/art/pictures.svg',import.meta.url),'utf8');for(const word of words)assert.ok(svg.includes('id="'+word.icon+'"'));
});
test('Mandarin local progress never imports or overwrites Korean progress',()=>{
  const map=new Map([['korean-word-blaster:v3',JSON.stringify({...freshProgress(),coins:999})],['korean-word-blaster:v2',JSON.stringify({...freshProgress(),coins:888})]]);
  const storage={getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};
  assert.equal(STORAGE_KEY,'mandarin-word-blaster:v3');assert.equal(readProgress(storage).coins,0);
  writeProgress(storage,{...freshProgress(),coins:50});assert.equal(readProgress(storage).coins,50);assert.equal(JSON.parse(map.get('korean-word-blaster:v3')).coins,999);
});
test('Mandarin listening queue reaches two independent recognitions for all seven words',()=>{
  const queue=roundQueue(0,{});let counts={};
  for(let index=0;index<queue.length&&index<100;index++){counts=recognize(counts,queue[index],true);repeatNeeded(queue,index,counts,0);}
  assert.ok(stages[0].ids.every(id=>counts[id]===2));
});
test('Mandarin tutor receives language selection, complete grammar and tone guidance',async()=>{
  const f=fixture({counts:{hello:2,china:2}});await f.start();
  assert.equal(f.request().language,'zh');assert.equal(f.request().day,1);
  assert.deepEqual(Object.keys(f.request().counts),stages[0].ids);
  const instructions=f.peers[0].messages[0].session.instructions;
  assert.match(instructions,/Mandarin/);assert.match(instructions,/我来自美国/);assert.match(instructions,/neutral final/);assert.doesNotMatch(instructions,/[\uac00-\ud7a3]/);
  assert.match(f.peers[0].messages[1].response.instructions,/你好/);f.dispose();
});
test('Mandarin account reads, saves and history carry their language without user IDs',async()=>{
  const requests=[];const fetcher=async(url,request)=>{requests.push({url,body:request.body?JSON.parse(request.body):null});return {ok:true,json:async()=>({days:[],activities:[],sessionId:'issued'})};};
  const endpoint='https://example.test/speaking/session';
  await loadAccountProgress({endpoint,getToken:async()=>'token',fetcher});
  await saveSpeakingProgress({endpoint,token:'token',sessionId:'issued',seconds:30,fetcher});
  const activity=await beginListeningActivity({endpoint,getToken:async()=>'token',day:1,fetcher});
  await finishListeningActivity({endpoint,activity,seconds:60,recognitions:14,stars:3,fetcher});
  await loadActivities({endpoint,getToken:async()=>'token',from:'2026-12-01T00:00:00Z',to:'2026-12-02T00:00:00Z',fetcher});
  assert.equal(new URL(requests[0].url).searchParams.get('language'),'zh');
  for(const request of requests.filter(r=>r.body)){assert.equal(request.body.language,'zh');assert.equal(request.body.userId,undefined);}
  assert.equal(new URL(requests.at(-1).url).searchParams.get('language'),'zh');
});

test('every Mandarin vocabulary, phrase and English cue has bundled listening audio',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../scripts/mandarin-audio.json',import.meta.url),'utf8'));
  assert.equal(manifest.length,45);
  for(const clip of manifest){const path=new URL('../assets/audio/'+(clip.language==='zh'?'zh':'zh-en')+'/'+clip.id+'.mp3',import.meta.url);assert.ok(statSync(path).size>1000);}
});
