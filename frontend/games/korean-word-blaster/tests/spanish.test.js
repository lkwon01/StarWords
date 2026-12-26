import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
globalThis.location={pathname:'/games/spanish-word-blaster/index.html'};
const {course,spanishExamples}=await import('../course.js');
const {words,stages,items,choicesFor,directions}=await import('../content.js');
const {STORAGE_KEY,freshProgress,readProgress,writeProgress,roundQueue,recognize,repeatNeeded}=await import('../progress.js');
const {fixture}=await import('./speaking-fixture.js');
const {BrowserSpeech,spanishVoice}=await import('../browser-speech.js');
const {loadAccountProgress,saveSpeakingProgress}=await import('../account-progress.js');
test('Spanish lesson aligns with server vocabulary and supplies five distinct picture choices',()=>{
 assert.equal(course.id,'es');assert.equal(course.languageTag,'es-MX');assert.equal(stages.length,1);assert.equal(words.length,7);
 const backend=JSON.parse(readFileSync(new URL('../../../../backend/speaking/spanish-lessons.json',import.meta.url),'utf8'));
 assert.deepEqual(backend[0].words,Object.fromEntries(words.map(w=>[w.id,w.ko])));
 assert.ok(spanishExamples.some(e=>e.text==='Me llamo Ana.'));
 for(const w of words){const choices=choicesFor(w.id,stages[0].ids,5);assert.equal(choices.length,5);assert.ok(choices.includes(w.id));assert.equal(new Set(choices.map(id=>items[id].icon)).size,5);}
 assert.match(directions.help,/Spanish/);assert.doesNotMatch(directions.help,/Korean|Mandarin/);
});
test('Spanish device progress does not import or overwrite Korean or Mandarin progress',()=>{
 const map=new Map(['korean','mandarin'].map(n=>[n+'-word-blaster:v3',JSON.stringify({...freshProgress(),coins:999})]));
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(STORAGE_KEY,'spanish-word-blaster:v3');assert.equal(readProgress(storage).coins,0);
 writeProgress(storage,{...freshProgress(),coins:50});assert.equal(readProgress(storage).coins,50);
 for(const n of ['korean','mandarin'])assert.equal(JSON.parse(map.get(n+'-word-blaster:v3')).coins,999);
 const queue=roundQueue(0,{});let counts={};for(let i=0;i<queue.length&&i<100;i++){counts=recognize(counts,queue[i],true);repeatNeeded(queue,i,counts,0);}assert.ok(stages[0].ids.every(id=>counts[id]===2));
});
test('Spanish practice and speaking check request Spanish with distinct prompts',async()=>{
 const f=fixture();await f.start();assert.equal(f.request().language,'es');
 const instructions=f.peers[0].messages[0].session.instructions;
 assert.match(instructions,/Me llamo Ana/);assert.match(instructions,/Soy de Estados Unidos/);assert.doesNotMatch(instructions,/[\uac00-\ud7a3\u4e00-\u9fff]/);f.dispose();
 const check=fixture({assessment:true,ackCheck:true});await check.start();assert.equal(check.request().mode,'speaking_check');assert.equal(check.request().language,'es');
 assert.match(check.peers[0].messages[1].response.instructions,/Preséntate/);assert.equal(check.peers[0].messages[0].session.instructions,undefined);check.dispose();
});
test('Spanish listening selects a Spanish voice, with English guidance in English',async()=>{
 assert.equal(spanishVoice([{lang:'en-US'},{lang:'es-ES'},{lang:'es-MX'}]).lang,'es-MX');assert.equal(spanishVoice([{lang:'zh-CN'}]),undefined);
 const spoken=[];const voices=[{lang:'en-US'},{lang:'es-MX'}];
 const env={speechSynthesis:{getVoices:()=>voices,cancel(){},addEventListener(){},removeEventListener(){},speak(u){spoken.push(u);queueMicrotask(()=>u.onend());}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
 assert.equal(await new BrowserSpeech(env,'es-MX').sequence([{text:'Hola',language:'es-MX'},{text:'This means hello.',language:'en-US'}]),true);
 assert.equal(spoken[0].voice.lang,'es-MX');assert.equal(spoken[1].voice.lang,'en-US');
});
test('Spanish account requests carry the language and never send a user ID',async()=>{
 const requests=[];const fetcher=async(url,init)=>{requests.push({url,body:init.body?JSON.parse(init.body):null});return {ok:true,json:async()=>({days:[]})};};
 await loadAccountProgress({endpoint:'https://example.test/speaking/session',getToken:async()=>'token',fetcher});
 await saveSpeakingProgress({endpoint:'https://example.test/speaking/session',token:'token',sessionId:'issued',seconds:30,fetcher});
 assert.equal(new URL(requests[0].url).searchParams.get('language'),'es');assert.equal(requests[1].body.language,'es');assert.equal(requests[1].body.userId,undefined);
});
test('Spanish course selection restores and the footer switches guides without losing activities',()=>{
 const html=readFileSync(new URL('../../../index.html',import.meta.url),'utf8');
 const select={value:'ko',addEventListener(){}};const start={setAttribute(k,v){this[k]=v;}};
 const document={readyState:'complete',getElementById:id=>id==='learning-language-select'?select:start,dispatchEvent(){}};
 vm.runInNewContext(readFileSync(new URL('../../../course-selector.js',import.meta.url),'utf8'),{document,localStorage:{getItem:()=> 'es',setItem(){}},CustomEvent:class{}});
 assert.equal(select.value,'es');assert.equal(start.href,'games/spanish-word-blaster/index.html');
 const nodes=Object.fromEntries(['footer-grammar','footer-games','footer-mandarin-speaking-check','footer-spanish-speaking-check','footer-french-speaking-check','footer-japanese-speaking-check'].map(id=>[id,{}]));
 const code=html.slice(html.indexOf('  function updateFooterGames(language)'),html.indexOf('  document.addEventListener("starwords:coursechange", (event) => updateFooterGames'));
 const context={document:{getElementById:id=>nodes[id]}};vm.runInNewContext(code,context);
 for(const [language,file] of [['es','spanish'],['zh','chinese'],['ko','korean']]){context.updateFooterGames(language);assert.equal(nodes['footer-grammar'].href,'resources/'+file+'-sentence-basics.pdf');assert.equal(nodes['footer-spanish-speaking-check'].hidden,language!=='es');}
 assert.match(html,/<details class="footer-activities">/);
});
test('Spanish selection updates both display languages and hides unrelated resources',()=>{
 const story={dataset:{i18n:'backstory1'},textContent:''};const korean={hidden:false};const youtube={};const courseSelect={value:'es'};
 const document={documentElement:{lang:'en'},getElementById:id=>id==='learning-language-select'?courseSelect:id==='footer-youtube-lessons'?youtube:null,querySelectorAll:s=>s==='[data-i18n]'?[story]:s==='[data-korean-only]'?[korean]:[],addEventListener(){}};
 const context={document,localStorage:{setItem(){}}};vm.runInNewContext(readFileSync(new URL('../../../i18n.js',import.meta.url),'utf8'),context);
 context.setLanguage('en');assert.match(story.textContent,/Spanish/);assert.doesNotMatch(story.textContent,/Hangul/);assert.equal(korean.hidden,true);assert.equal(youtube.hidden,false);assert.equal(youtube.href,'https://www.youtube.com/playlist?list=PLGa8L68AG9wQ');
 context.setLanguage('ko');assert.match(story.textContent,/스페인어/);
 courseSelect.value='zh';context.setLanguage('en');assert.match(story.textContent,/Chinese/);assert.equal(youtube.hidden,false);
 courseSelect.value='ko';context.setLanguage('en');assert.equal(korean.hidden,false);
});

