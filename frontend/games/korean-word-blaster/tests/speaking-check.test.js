import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './speaking-fixture.js';

test('speaking check is requested explicitly and keeps server interview instructions',async()=>{
  const f=fixture({assessment:true,ackCheck:true});
  await f.start();
  assert.equal(f.request().mode,'speaking_check');
  const updates=f.peers[0].messages.filter(m=>m.type==='session.update');
  assert.equal(updates.length,1);
  assert.equal(Object.hasOwn(updates[0].session,'instructions'),false);
  assert.match(f.peers[0].messages.find(m=>m.type==='response.create').response.instructions,/unofficial/i);
  f.dispose();
});

test('old backend fails closed instead of presenting the tutor as a speaking check',async()=>{
  const f=fixture({assessment:true});
  await f.start();
  assert.match(f.get('status').textContent,/not available yet/i);
  assert.equal(f.track.stopped,true);
  f.dispose();
});

test('feedback is gated until three learner speech turns and uses the same conversation',async()=>{
  const f=fixture({assessment:true,ackCheck:true});
  await f.start();
  const ch=f.peers[0].channel;
  const emit=event=>ch.onmessage({data:JSON.stringify(event)});
  emit({type:'response.done',response:{status:'completed'}});
  assert.equal(f.get('feedback').disabled,true);
  for(let i=0;i<3;i++){
    emit({type:'input_audio_buffer.speech_started'});
    emit({type:'input_audio_buffer.speech_stopped'});
    emit({type:'response.done',response:{status:'completed'}});
  }
  assert.equal(f.get('feedback').disabled,false);
  f.get('feedback').dispatch('click');
  const last=f.peers[0].messages.at(-1);
  assert.equal(last.type,'response.create');
  assert.match(last.response.instructions,/unofficial/i);
  assert.equal(f.get('feedback').disabled,true);
  f.dispose();
});
