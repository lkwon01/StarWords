import test from 'node:test';
import assert from 'node:assert/strict';
import {stages, words} from '../content.js';
import {readFileSync} from 'node:fs';
import {mountSpeakingDemo} from '../speaking.js';

class Element {
  constructor(){this.listeners={};this.attributes={};this.children=[];this.checked=false;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  removeEventListener(type){delete this.listeners[type];}
  dispatch(type){return this.listeners[type]?.();}
  setAttribute(k,v){this.attributes[k]=v;}
  getAttribute(k){return this.attributes[k];}
  append(node){this.children.push(node);}
  focus(){}
  scrollIntoView(){}
  pause(){}
  play(){return Promise.resolve();}
}
function fixture(options={}){
  const nodes=new Map();const find=selector=>{if(!nodes.has(selector))nodes.set(selector,new Element());return nodes.get(selector);};
  const root={querySelector:find,ownerDocument:{createElement:()=>new Element()}};
  const track={enabled:true,stopped:false,stop(){this.stopped=true;}};
  const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
  const peers=[];const requests=[];let fetchCalls=0;let request;
  class Peer {
    constructor(){peers.push(this);this.messages=[];this.channel=new Element();this.channel.readyState='open';this.channel.send=data=>{this.sent=JSON.parse(data);this.messages.push(this.sent);if(this.sent.type==='session.update')this.channel.onmessage({data:JSON.stringify({type:'session.updated'})});};this.channel.close=()=>{this.channel.onclose?.();};}
    addTrack(){}
    createDataChannel(){return this.channel;}
    async createOffer(){return {sdp:'v=0\r\n'};}
    async setLocalDescription(){}
    async setRemoteDescription(){this.channel.onmessage({data:JSON.stringify({type:'session.created'})});}
    close(){this.closed=true;}
  }
  const environment={AbortController,RTCPeerConnection:Peer,navigator:{mediaDevices:{getUserMedia:options.getUserMedia||(async()=>stream)}},document:new Element(),addEventListener(){},removeEventListener(){},fetch:async(url,init)=>{request=JSON.parse(init.body);requests.push({url,body:request});fetchCalls++;return {ok:true,json:async()=>({sdp:'answer',practiceSessionId:options.practiceSessionId})};}};
  const dispose=mountSpeakingDemo(root,{counts:options.counts||{hello:2,name:1},day:options.day,endpoint:options.endpoint??'https://example.test/speaking/session',getToken:options.getToken||(async()=>'token'),onExit(){},environment});
  const get=id=>id==='continue'?find('.center-actions').children.find(node=>node.id==='speaking-continue'):find('#speaking-'+id);
  const start=async()=>{get('consent').checked=true;await get('consent').dispatch('change');await get('start').dispatch('click');};
  return {get,track,peers,start,dispose,requests,request:()=>request,fetchCalls:()=>fetchCalls};
}
test('no microphone or paid connection before consent',async()=>{
  let requested=false;const f=fixture({getUserMedia:async()=>{requested=true;}});
  await f.get('start').dispatch('click');assert.equal(requested,false);assert.equal(f.fetchCalls(),0);f.dispose();
});
test('successful connection can mute and end, closing every microphone track and peer',async()=>{
  const f=fixture();await f.start();assert.equal(f.fetchCalls(),1);assert.equal(f.get('mute').disabled,false);
  f.get('mute').dispatch('click');assert.equal(f.track.enabled,false);
  f.get('stop').dispatch('click');assert.equal(f.track.stopped,true);assert.equal(f.peers[0].closed,true);f.dispose();
});
test('cancelling while permission is pending stops late microphone tracks without connecting',async()=>{
  let resolve;const pending=new Promise(r=>resolve=r);const f=fixture({getUserMedia:()=>pending});
  const running=f.start();await new Promise(r=>setImmediate(r));f.get('stop').dispatch('click');
  resolve({getTracks:()=>[f.track],getAudioTracks:()=>[f.track]});await running;
  assert.equal(f.track.stopped,true);assert.equal(f.fetchCalls(),0);f.dispose();
});
test('missing sign-in never requests the microphone',async()=>{
  let requested=false;const f=fixture({getToken:async()=>null,getUserMedia:async()=>{requested=true;}});await f.start();assert.equal(requested,false);assert.match(f.get('status').textContent,/Sign in/);f.dispose();
});
test('permission denial allows retry and missing endpoint disables starting',async()=>{
  const f=fixture({getUserMedia:async()=>{const e=new Error();e.name='NotAllowedError';throw e;}});await f.start();assert.match(f.get('status').textContent,/declined/);assert.equal(f.get('start').disabled,false);f.dispose();
  const missing=fixture({endpoint:''});await missing.start();assert.equal(missing.fetchCalls(),0);assert.equal(missing.get('start').disabled,true);missing.dispose();
});
test('tutor captions are rendered as text, never HTML',async()=>{
  const f=fixture();await f.start();f.peers[0].channel.onmessage({data:JSON.stringify({type:'response.output_audio_transcript.done',transcript:'<img onerror=alert(1)>'})});assert.equal(f.get('transcript').children[0].textContent,'STAR: <img onerror=alert(1)>');f.dispose();
});
test('incomplete audio replies offer recovery after playback drains without reconnecting',async()=>{
  const f=fixture();await f.start();const peer=f.peers[0];
  const emit=event=>peer.channel.onmessage({data:JSON.stringify(event)});
  assert.equal(peer.messages[0].session.max_output_tokens,768);
  emit({type:'output_audio_buffer.started'});
  emit({type:'response.done',response:{status:'incomplete',status_details:{reason:'max_output_tokens'}}});
  assert.equal(f.get('continue').disabled,true);
  emit({type:'output_audio_buffer.stopped'});
  assert.match(f.get('status').textContent,/cut short/);assert.equal(f.get('continue').disabled,false);
  f.get('continue').dispatch('click');assert.equal(peer.sent.type,'response.create');assert.equal(f.get('continue').disabled,true);assert.equal(f.fetchCalls(),1);f.dispose();
});
test('normal turn completion and detected speech show the learner what to do',async()=>{
  const f=fixture();await f.start();const emit=event=>f.peers[0].channel.onmessage({data:JSON.stringify(event)});
  emit({type:'response.done',response:{status:'completed'}});assert.match(f.get('status').textContent,/Your turn/);
  emit({type:'input_audio_buffer.speech_started'});assert.match(f.get('status').textContent,/Listening/);assert.equal(f.get('continue').disabled,true);
  emit({type:'input_audio_buffer.speech_stopped'});emit({type:'response.created'});assert.equal(f.get('continue').disabled,true);f.dispose();
});
test('failed response shuts down microphone instead of leaving a connected screen',async()=>{
  const f=fixture();await f.start();f.peers[0].channel.onmessage({data:JSON.stringify({type:'response.done',response:{status:'failed'}})});assert.equal(f.track.stopped,true);assert.equal(f.get('continue').disabled,true);assert.match(f.get('status').textContent,/could not finish/);f.dispose();
});


for(let day=1;day<=6;day++)test(`Day ${day} connects with its own vocabulary and tutor prompts`,async()=>{
  const stage=stages[day-1];
  const counts=Object.fromEntries(stage.ids.map(id=>[id,2]));
  const f=fixture({day,counts});await f.start();
  assert.equal(f.request().day,day);
  assert.deepEqual(f.request().counts,counts);
  const peer=f.peers[0];
  assert.ok(peer.messages[0].session.instructions.includes(stage.title));
  assert.ok(peer.messages[1].response.instructions.includes(stage.title));
  assert.ok(peer.messages[1].response.instructions.includes(words.find(w=>w.id===stage.ids[0]).ko));
  peer.channel.onmessage({data:JSON.stringify({type:'response.done',response:{status:'completed'}})});
  f.get('continue').dispatch('click');assert.ok(peer.sent.response.instructions.includes(stage.title));f.dispose();
});
test('backend vocabulary stays aligned with all six game lessons',()=>{
  const lessons=JSON.parse(readFileSync(new URL('../../../../backend/speaking/lessons.json',import.meta.url),'utf8'));
  assert.equal(lessons.length,6);
  for(const lesson of lessons){
    const stage=stages[lesson.day-1];assert.equal(lesson.title,stage.title);
    assert.deepEqual(lesson.words,Object.fromEntries(stage.ids.map(id=>[id,words.find(w=>w.id===id).ko])));
  }
});


test('connected sessions without learner speech do not save practice',async()=>{
  const f=fixture({practiceSessionId:'practice-id'});await f.start();f.get('stop').dispatch('click');
  assert.equal(f.requests.length,1);f.dispose();
});
test('learner speech saves once on end, using the issued session ID and duration',async(t)=>{
  let now=1000;t.mock.method(Date,'now',()=>now);
  const f=fixture({practiceSessionId:'practice-id'});await f.start();
  f.peers[0].channel.onmessage({data:JSON.stringify({type:'input_audio_buffer.speech_started'})});
  now=41000;f.get('stop').dispatch('click');f.dispose();await new Promise(r=>setImmediate(r));
  assert.equal(f.requests.length,2);
  assert.equal(f.requests[1].url,'https://example.test/speaking/progress');
  assert.deepEqual(f.requests[1].body,{sessionId:'practice-id',seconds:40});
});

test('five-minute timeout ends the conversation and releases the microphone',async(t)=>{
  const original=globalThis.setTimeout;let expire;
  t.mock.method(globalThis,'setTimeout',(callback,delay,...args)=>{
    if(delay===300000)expire=callback;
    return original(callback,delay,...args);
  });
  const f=fixture();await f.start();
  assert.equal(typeof expire,'function');expire();
  assert.equal(f.track.stopped,true);assert.equal(f.peers[0].closed,true);
  assert.match(f.get('status').textContent,/Five-minute practice finished/);f.dispose();
});
