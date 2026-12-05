import test from 'node:test';
import assert from 'node:assert/strict';
import {dateRange,groupActivities,activitiesCSV} from '../activity-report.js';
import {loadActivities,beginListeningActivity,finishListeningActivity} from '../account-progress.js';

test('report loads every history page using signed-in credentials',async()=>{
  const urls=[];
  const rows=await loadActivities({endpoint:'https://example.test/speaking/session   ',getToken:async()=>'token',from:'2026-12-05T00:00:00Z',to:'2026-12-06T00:00:00Z',fetcher:async(url,request)=>{
    urls.push(new URL(url));assert.equal(request.headers.Authorization,'Bearer token');
    return {ok:true,json:async()=>urls.length===1?{activities:[{day:2}],cursor:'activity#cursor'}:{activities:[{day:4}],cursor:null}};
  }});
  assert.deepEqual(rows,[{day:2},{day:4}]);assert.equal(urls[0].pathname,'/speaking/progress');assert.equal(urls[1].searchParams.get('cursor'),'activity#cursor');
});
test('signed-out learners never fetch history or start a listening account record',async()=>{
  let calls=0;const options={getToken:async()=>null,fetcher:async()=>{calls++;}};
  await assert.rejects(loadActivities(options),/Sign in/);assert.equal(await beginListeningActivity(options),null);assert.equal(calls,0);
});
test('listening records use the account token captured at mission start and only bounded metadata',async()=>{
  const requests=[];const fetcher=async(url,request)=>{requests.push({url,request,body:JSON.parse(request.body)});return {ok:true,json:async()=>({sessionId:'issued'})};};
  const endpoint='https://example.test/speaking/session';
  const activity=await beginListeningActivity({endpoint,getToken:async()=>'original-token',day:5,fetcher});
  await finishListeningActivity({endpoint,activity,seconds:91.8,recognitions:14,stars:2,fetcher});
  assert.deepEqual(requests[0].body,{kind:'listening-start',day:5});
  assert.deepEqual(requests[1].body,{kind:'listening',sessionId:'issued',seconds:91,recognitions:14,stars:2});
  assert.equal(requests[1].request.headers.Authorization,'Bearer original-token');
});
test('dates use local calendar boundaries and include the full end day',t=>{
  const old=process.env.TZ;process.env.TZ='America/New_York';t.after(()=>{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;});
  assert.deepEqual(dateRange('2026-12-05','2026-12-05'),{from:'2026-12-05T05:00:00.000Z',to:'2026-12-06T05:00:00.000Z'});
  const spring=dateRange('2026-03-08','2026-03-08');assert.equal((new Date(spring.to)-new Date(spring.from))/3600000,23);
  assert.throws(()=>dateRange('2026-12-06','2026-12-05'));assert.throws(()=>dateRange('2026-01-01','2026-12-05'));
  const grouped=groupActivities([{occurredAt:'2026-12-06T04:50:00Z',kind:'speaking',seconds:30},{occurredAt:'2026-12-06T05:10:00Z',kind:'listening',seconds:90}]);
  assert.equal(grouped.length,2);
});
test('daily totals combine speaking and listening; CSV exports all records',()=>{
  const rows=[{occurredAt:'2026-12-05T15:00:00Z',kind:'speaking',day:2,seconds:240},{occurredAt:'2026-12-05T16:00:00Z',kind:'listening',day:4,seconds:120,recognitions:20,stars:3}];
  const grouped=groupActivities(rows);assert.equal(grouped.length,1);assert.equal(grouped[0].seconds,360);assert.equal(grouped[0].speaking,1);assert.equal(grouped[0].listening,1);
  const csv=activitiesCSV(rows);assert.ok(csv.startsWith('\ufeff'));assert.equal(csv.split('\r\n').length,3);assert.match(csv,/Food & ordering/);assert.match(csv,/"120","20","3"/);
});
test('navigating away cancels further history pagination',async()=>{
  let current=true,calls=0;
  const rows=await loadActivities({endpoint:'https://example.test/speaking/session',getToken:async()=>'t',from:'a',to:'b',isCurrent:()=>current,fetcher:async()=>{calls++;current=false;return {ok:true,json:async()=>({activities:[],cursor:'next'})};}});
  assert.equal(rows,null);assert.equal(calls,1);
});
