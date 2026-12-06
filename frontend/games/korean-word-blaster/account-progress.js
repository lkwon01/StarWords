import {course} from './course.js';
// No account identifiers or conversation content are accepted from the browser.
export function progressEndpoint(endpoint){
  return endpoint ? endpoint.trim().replace(/\/session\/?$/, '/progress') : '';
}
export async function loadAccountProgress({endpoint,getToken,fetcher=globalThis.fetch}){
  if(!endpoint)throw new Error('Account tracking is being set up.');
  const token=await getToken();
  if(!token)throw new Error('Sign in on the Star Words home page to see your account progress.');
  const response=await fetcher(progressEndpoint(endpoint)+(course.id==='ko'?'':'?language='+course.id),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
  if(!response.ok)throw new Error(response.status===401?'Your sign-in expired. Sign in again on the home page.':'Account progress could not load. Please try again.');
  return response.json();
}
export async function saveSpeakingProgress({endpoint,token,sessionId,seconds,fetcher=globalThis.fetch}){
  if(!sessionId)throw new Error('Account tracking needs a backend update.');
  const request={method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...(course.id==='ko'?{}:{language:course.id}),sessionId,seconds:Math.min(300,Math.max(1,Math.floor(seconds)))}),keepalive:true};
  for(let attempt=0;attempt<2;attempt++){
    try{
      const response=await fetcher(progressEndpoint(endpoint),request);
      if(response.ok)return;
      if(response.status<500)break;
    }catch{if(attempt===1)break;}
  }
  throw new Error('Practice could not be saved to your account.');
}

async function activityRequest(endpoint,token,{query='',body}={},fetcher=globalThis.fetch){
  if(!endpoint)throw new Error('Activity history is being set up.');
  if(course.id!=='ko'){
    if(body)body={...body,language:course.id};
    else query+=(query?'&':'?')+'language='+course.id;
  }
  for(let attempt=0;attempt<3;attempt++){
    let response;
    try{
      response=await fetcher(progressEndpoint(endpoint)+query,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body),keepalive:true}:{cache:'no-store'})});
    }catch(error){if(attempt===2)throw new Error('Activity history could not connect. Please retry.');}
    if(response?.ok)return response.json();
    if(response && ![429,500,502,503,504].includes(response.status))throw new Error(response.status===401?'Sign in again to load or save account activities.':'Activity history is unavailable. Please retry.');
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1100*(attempt+1)));
  }
  throw new Error('Activity history is temporarily unavailable. Please retry.');
}
export async function beginListeningActivity({endpoint,getToken,day,fetcher}){
  const token=await getToken();if(!token)return null;
  const data=await activityRequest(endpoint,token,{body:{kind:'listening-start',day}},fetcher);
  return {token,sessionId:data.sessionId};
}
export async function finishListeningActivity({endpoint,activity,seconds,recognitions,stars,fetcher}){
  if(!activity)return false;
  if(activity.error)throw activity.error;
  await activityRequest(endpoint,activity.token,{body:{kind:'listening',sessionId:activity.sessionId,seconds:Math.min(14400,Math.max(1,Math.floor(seconds))),recognitions,stars}},fetcher);
  return true;
}
export async function loadActivities({endpoint,getToken,from,to,fetcher,isCurrent=()=>true}){
  const token=await getToken();if(!token)throw new Error('Sign in on the Star Words home page to view your activities.');
  const activities=[];let cursor;
  do{
    if(!isCurrent())return null;
    const params=new URLSearchParams({view:'activities',from,to,...(cursor?{cursor}:{})});
    const page=await activityRequest(endpoint,token,{query:'?'+params},fetcher);
    if(!Array.isArray(page.activities))throw new Error('Activity history needs a backend update.');
    activities.push(...page.activities);cursor=page.cursor;
  }while(cursor);
  return activities;
}
