import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
globalThis.location={pathname:'/games/french-word-blaster/index.html'};
const {course,frenchExamples}=await import('../course.js');
const {words,stages,items,choicesFor,directions}=await import('../content.js');
const {STORAGE_KEY,freshProgress,readProgress,writeProgress,roundQueue,recognize,repeatNeeded}=await import('../progress.js');
const {fixture}=await import('./speaking-fixture.js');
const {BrowserSpeech,frenchVoice}=await import('../browser-speech.js');
const {loadAccountProgress,saveSpeakingProgress}=await import('../account-progress.js');
test('French lesson aligns with server vocabulary and supplies five distinct picture choices',()=>{
 assert.equal(course.id,'fr');assert.equal(course.languageTag,'fr-FR');assert.equal(stages.length,1);assert.equal(words.length,7);
 const backend=JSON.parse(readFileSync(new URL('../../../../backend/speaking/french-lessons.json',import.meta.url),'utf8'));
 assert.deepEqual(backend[0].words,Object.fromEntries(words.map(w=>[w.id,w.ko])));
 assert.ok(frenchExamples.some(e=>e.text==='Je viens des États-Unis.'));
 const svg=readFileSync(new URL('../assets/art/pictures.svg',import.meta.url),'utf8');
 for(const w of words){const choices=choicesFor(w.id,stages[0].ids,5);assert.equal(choices.length,5);assert.ok(choices.includes(w.id));assert.equal(new Set(choices.map(id=>items[id].icon)).size,5);assert.ok(svg.includes('id="'+w.icon+'"'));}
 assert.match(directions.help,/French/);assert.doesNotMatch(directions.help,/Korean|Mandarin|Spanish/);
});
test('French device progress never imports or overwrites other courses',()=>{
 const map=new Map(['korean','mandarin','spanish'].map(n=>[n+'-word-blaster:v3',JSON.stringify({...freshProgress(),coins:999})]));
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(STORAGE_KEY,'french-word-blaster:v3');assert.equal(readProgress(storage).coins,0);
 writeProgress(storage,{...freshProgress(),coins:50});assert.equal(readProgress(storage).coins,50);
 for(const n of ['korean','mandarin','spanish'])assert.equal(JSON.parse(map.get(n+'-word-blaster:v3')).coins,999);
 const queue=roundQueue(0,{});let counts={};for(let i=0;i<queue.length&&i<100;i++){counts=recognize(counts,queue[i],true);repeatNeeded(queue,i,counts,0);}assert.ok(stages[0].ids.every(id=>counts[id]===2));
});
test('French lesson and assessment send French and use distinct prompts',async()=>{
 const f=fixture();await f.start();assert.equal(f.request().language,'fr');
 const instructions=f.peers[0].messages[0].session.instructions;
 assert.match(instructions,/Je m’appelle Anna/);assert.match(instructions,/Je viens des États-Unis/);assert.match(instructions,/plain English/);assert.doesNotMatch(instructions,/[\uac00-\ud7a3\u4e00-\u9fff]/);f.dispose();
 const check=fixture({assessment:true,ackCheck:true});await check.start();assert.equal(check.request().mode,'speaking_check');assert.equal(check.request().language,'fr');
 assert.match(check.peers[0].messages[1].response.instructions,/Présente-toi/);assert.equal(check.peers[0].messages[0].session.instructions,undefined);check.dispose();
});
test('French speech chooses French and keeps English instructions in English',async()=>{
 assert.equal(frenchVoice([{lang:'en-US'},{lang:'fr-CA'},{lang:'fr-FR'}]).lang,'fr-FR');assert.equal(frenchVoice([{lang:'es-MX'},{lang:'zh-CN'}]),undefined);assert.equal(frenchVoice([{lang:'fr-CA'}]).lang,'fr-CA');
 const spoken=[];const voices=[{lang:'en-US'},{lang:'fr-FR'}];
 const env={speechSynthesis:{getVoices:()=>voices,cancel(){},addEventListener(){},removeEventListener(){},speak(u){spoken.push(u);queueMicrotask(()=>u.onend());}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
 assert.equal(await new BrowserSpeech(env,'fr-FR').sequence([{text:'Bonjour',language:'fr-FR'},{text:'This means hello.',language:'en-US'}]),true);
 assert.equal(spoken[0].voice.lang,'fr-FR');assert.equal(spoken[1].voice.lang,'en-US');
 const missing=new BrowserSpeech({},'fr-FR');assert.equal(await missing.sequence([{text:'Bonjour',language:'fr-FR'}]),false);assert.match(missing.lastError,/French/);
});
test('French account API calls identify the language without sending a user ID',async()=>{
 const requests=[];const fetcher=async(url,init)=>{requests.push({url,body:init.body?JSON.parse(init.body):null});return {ok:true,json:async()=>({days:[]})};};
 await loadAccountProgress({endpoint:'https://example.test/speaking/session',getToken:async()=>'token',fetcher});
 await saveSpeakingProgress({endpoint:'https://example.test/speaking/session',token:'token',sessionId:'issued',seconds:30,fetcher});
 assert.equal(new URL(requests[0].url).searchParams.get('language'),'fr');assert.equal(requests[1].body.language,'fr');assert.equal(requests[1].body.userId,undefined);
});
test('French selector restores, footer changes guides, and other courses still work',()=>{
 const html=readFileSync(new URL('../../../index.html',import.meta.url),'utf8');
 const select={value:'ko',addEventListener(){}};const start={setAttribute(k,v){this[k]=v;}};
 const document={readyState:'complete',getElementById:id=>id==='learning-language-select'?select:start,dispatchEvent(){}};
 vm.runInNewContext(readFileSync(new URL('../../../course-selector.js',import.meta.url),'utf8'),{document,localStorage:{getItem:()=> 'fr',setItem(){}},CustomEvent:class{}});
 assert.equal(select.value,'fr');assert.equal(start.href,'games/french-word-blaster/index.html');
 const nodes=Object.fromEntries(['footer-grammar','footer-games',...['japanese','french','spanish','mandarin'].map(n=>'footer-'+n+'-speaking-check')].map(id=>[id,{}]));
 const code=html.slice(html.indexOf('  function updateFooterGames(language)'),html.indexOf('  document.addEventListener("starwords:coursechange", (event) => updateFooterGames'));
 const context={document:{getElementById:id=>nodes[id]}};vm.runInNewContext(code,context);
 for(const [language,file] of [['fr','french'],['es','spanish'],['zh','chinese'],['ko','korean']]){context.updateFooterGames(language);assert.equal(nodes['footer-grammar'].href,'resources/'+file+'-sentence-basics.pdf');assert.equal(nodes['footer-french-speaking-check'].hidden,language!=='fr');}
 assert.match(html,/<details class="footer-activities">/);
});
test('French course updates both display languages and hides unrelated links',()=>{
 const story={dataset:{i18n:'backstory1'},textContent:''};const korean={hidden:false};const youtube={};const select={value:'fr'};
 const document={documentElement:{lang:'en'},getElementById:id=>id==='learning-language-select'?select:id==='footer-youtube-lessons'?youtube:null,querySelectorAll:s=>s==='[data-i18n]'?[story]:s==='[data-korean-only]'?[korean]:[],addEventListener(){}};
 const context={document,localStorage:{setItem(){}}};vm.runInNewContext(readFileSync(new URL('../../../i18n.js',import.meta.url),'utf8'),context);
 context.setLanguage('en');assert.match(story.textContent,/French/);assert.doesNotMatch(story.textContent,/Hangul/);assert.equal(korean.hidden,true);assert.equal(youtube.hidden,true);
 context.setLanguage('ko');assert.match(story.textContent,/프랑스어/);
 select.value='zh';context.setLanguage('en');assert.match(story.textContent,/Chinese/);assert.equal(youtube.hidden,false);
});

