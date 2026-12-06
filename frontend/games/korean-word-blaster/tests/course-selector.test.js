import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../../../course-selector.js',import.meta.url),'utf8');
function fixture(saved,blocked=false){
  const data=new Map([['starwords-learning-language',saved],['starwords-language','en']]);
  const select={value:'ko',addEventListener(type,fn){this[type]=fn;}};
  const start={setAttribute(name,value){this[name]=value;}};
  const summaries=['ko','zh'].map(language=>({dataset:{courseSummary:language}}));
  const document={readyState:'complete',getElementById:id=>id==='learning-language-select'?select:id==='start-mission'?start:null,querySelectorAll:()=>summaries};
  const localStorage={getItem:key=>{if(blocked)throw Error();return data.get(key);},setItem:(key,value)=>{if(blocked)throw Error();data.set(key,value);}};
  vm.runInNewContext(code,{document,localStorage});return {select,start,summaries,data};
}
test('Mandarin selection routes the one mission link and preserves display language',()=>{
  const f=fixture();assert.equal(f.start.href,'games/korean-word-blaster/index.html');
  f.select.value='zh';f.select.change();assert.equal(f.start.href,'games/mandarin-word-blaster/index.html');
  assert.equal(f.data.get('starwords-learning-language'),'zh');assert.equal(f.data.get('starwords-language'),'en');
  assert.equal(f.summaries[0].hidden,true);assert.equal(f.summaries[1].hidden,false);
});
test('course selection restores on reload and invalid choices safely default to Korean',()=>{
  assert.equal(fixture('zh').start.href,'games/mandarin-word-blaster/index.html');
  assert.equal(fixture('unexpected').select.value,'ko');
});
test('course selection works when browser storage is unavailable',()=>{
  const f=fixture(null,true);f.select.value='zh';f.select.change();assert.equal(f.start.href,'games/mandarin-word-blaster/index.html');
});
