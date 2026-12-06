import test from 'node:test';
import assert from 'node:assert/strict';
import {BrowserSpeech,mandarinVoice} from '../browser-speech.js';
function environment(voices){
  const spoken=[];
  const synth={getVoices:()=>voices,addEventListener(){},removeEventListener(){},cancel(){},speak(utterance){spoken.push(utterance);queueMicrotask(()=>utterance.onend?.());}};
  return {spoken,speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
}
test('Mandarin speech chooses Mandarin instead of Cantonese or English',()=>{
  assert.equal(mandarinVoice([{lang:'zh-HK'},{lang:'en-US'}]),undefined);
  assert.equal(mandarinVoice([{lang:'zh-TW'},{lang:'zh-CN'}]).lang,'zh-CN');
});
test('Mandarin audio speaks characters naturally and English guidance with its English voice',async()=>{
  const env=environment([{lang:'en-US'},{lang:'zh-CN'}]);const speech=new BrowserSpeech(env);
  assert.equal(await speech.sequence([{text:'你好',language:'zh-CN'},{text:'This means hello.',language:'en-US'}]),true);
  assert.equal(env.spoken[0].text,'你好');assert.equal(env.spoken[0].voice.lang,'zh-CN');assert.equal(env.spoken[1].voice.lang,'en-US');
});
test('unavailable speech support reports a recoverable error',async()=>{
  const speech=new BrowserSpeech({});assert.equal(await speech.sequence([{text:'你好',language:'zh-CN'}]),false);assert.match(speech.lastError,/does not support/);
});
test('stopping during voice discovery prevents late speech',async()=>{
  const env=environment([]);const speech=new BrowserSpeech(env);const pending=speech.sequence([{text:'你好',language:'zh-CN'}]);speech.stop();
  assert.equal(await pending,false);assert.equal(env.spoken.length,0);
});
