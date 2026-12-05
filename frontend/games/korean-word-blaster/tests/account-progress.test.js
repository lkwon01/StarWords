import test from 'node:test';
import assert from 'node:assert/strict';
import {loadAccountProgress,saveSpeakingProgress,progressEndpoint} from '../account-progress.js';
import {formatTime} from '../dashboard.js';

test('signed-out dashboard never requests another account data',async()=>{
  let calls=0;
  await assert.rejects(loadAccountProgress({endpoint:'https://example.test/speaking/session',getToken:async()=>null,fetcher:async()=>{calls++;}}),/Sign in/);
  assert.equal(calls,0);
});
test('dashboard uses authenticated uncached progress endpoint',async()=>{
  const days=[{day:2,sessions:3,seconds:90}];
  const result=await loadAccountProgress({endpoint:'https://example.test/speaking/session',getToken:async()=>'token',fetcher:async(url,request)=>{
    assert.equal(url,'https://example.test/speaking/progress');assert.equal(request.headers.Authorization,'Bearer token');assert.equal(request.cache,'no-store');return {ok:true,json:async()=>({days})};
  }});assert.deepEqual(result,{days});
});
test('save retries the same session ID and never sends account identity or conversation content',async()=>{
  const requests=[];
  await saveSpeakingProgress({endpoint:'https://example.test/speaking/session',token:'token',sessionId:'session',seconds:600,fetcher:async(url,request)=>{requests.push(request);return {ok:requests.length>1,status:503};}});
  assert.equal(requests.length,2);assert.equal(requests[0].keepalive,true);assert.equal(requests[0].body,requests[1].body);
  assert.deepEqual(JSON.parse(requests[0].body),{sessionId:'session',seconds:300});
});
test('save failures are visible instead of claiming success',async()=>{
  await assert.rejects(saveSpeakingProgress({endpoint:'https://example.test/speaking/session',token:'t',sessionId:'s',seconds:5,fetcher:async()=>({ok:false,status:401})}),/could not be saved/);
});
test('practice duration has a readable minute and second display',()=>{
  assert.equal(formatTime(90),'1m 30s');assert.equal(formatTime(0),'0m 0s');
});

test('progress URL handles whitespace from deployment variables',()=>{
  assert.equal(progressEndpoint('  https://example.test/speaking/session    '),'https://example.test/speaking/progress');
  assert.equal(progressEndpoint('https://example.test/speaking/session/\n'),'https://example.test/speaking/progress');
});
test('both account reads and writes use progress route with padded configuration',async()=>{
  const endpoint='https://example.test/speaking/session    ';
  const calls=[];
  const fetcher=async(url)=>{calls.push(url);return {ok:true,json:async()=>({days:[]})};};
  await loadAccountProgress({endpoint,getToken:async()=>'token',fetcher});
  await saveSpeakingProgress({endpoint,token:'token',sessionId:'id',seconds:10,fetcher});
  assert.deepEqual(calls,['https://example.test/speaking/progress','https://example.test/speaking/progress']);
});
