import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../../../course-selector.js',import.meta.url),'utf8');
function fixture(saved,blocked=false){
  const data=new Map([['starwords-learning-language',saved],['starwords-language','en']]);
  const select={value:'ko',addEventListener(type,fn){this[type]=fn;}};
  const start={setAttribute(name,value){this[name]=value;}};
  const events=[];
  const document={readyState:'complete',getElementById:id=>id==='learning-language-select'?select:id==='start-mission'?start:null,dispatchEvent:event=>events.push(event)};
  const localStorage={getItem:key=>{if(blocked)throw Error();return data.get(key);},setItem:(key,value)=>{if(blocked)throw Error();data.set(key,value);}};
  vm.runInNewContext(code,{document,localStorage,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}}});return {select,start,events,data};
}
test('Mandarin selection routes the one mission link and preserves display language',()=>{
  const f=fixture();assert.equal(f.start.href,'games/korean-word-blaster/index.html');
  f.select.value='zh';f.select.change();assert.equal(f.start.href,'games/mandarin-word-blaster/index.html');
  assert.equal(f.data.get('starwords-learning-language'),'zh');assert.equal(f.data.get('starwords-language'),'en');
  assert.equal(f.events.at(-1).type,'starwords:coursechange');assert.equal(f.events.at(-1).detail.language,'zh');
});
test('course selection restores on reload and invalid choices safely default to Korean',()=>{
  assert.equal(fixture('zh').start.href,'games/mandarin-word-blaster/index.html');
  assert.equal(fixture('unexpected').select.value,'ko');
});
test('course selection works when browser storage is unavailable',()=>{
  const f=fixture(null,true);f.select.value='zh';f.select.change();assert.equal(f.start.href,'games/mandarin-word-blaster/index.html');
});

test('backstory follows the learning language in both website display languages',()=>{
  const storyNodes=['backstory1','backstory2','missionText'].map(key=>({dataset:{i18n:key},textContent:''}));
  const course={value:'ko'},display={value:'en'},listeners={};
  const document={documentElement:{lang:'en'},getElementById:id=>id==='learning-language-select'?course:id==='language-select'?display:null,querySelectorAll:selector=>selector==='[data-i18n]'?storyNodes:[],addEventListener:(name,callback)=>{listeners[name]=callback;}};
  const context={document,localStorage:{setItem(){}}};
  vm.runInNewContext(readFileSync(new URL('../../../i18n.js',import.meta.url),'utf8'),context);
  context.setLanguage('en');assert.match(storyNodes[0].textContent,/Hangul/);assert.match(storyNodes[0].textContent,/The Grammar Order/);
  course.value='zh';listeners['starwords:coursechange']();assert.match(storyNodes[0].textContent,/Chinese/);assert.doesNotMatch(storyNodes.map(n=>n.textContent).join(' '),/Hangul/);assert.match(storyNodes[1].textContent,/Chinese Force/);
  context.setLanguage('ko');assert.match(storyNodes[0].textContent,/중국어/);assert.doesNotMatch(storyNodes[0].textContent,/한글/);
  course.value='ko';listeners['starwords:coursechange']();assert.match(storyNodes[0].textContent,/한글/);
});
