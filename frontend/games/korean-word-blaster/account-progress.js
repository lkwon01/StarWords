// No account identifiers or conversation content are accepted from the browser.
export function progressEndpoint(endpoint){
  return endpoint ? endpoint.trim().replace(/\/session\/?$/, '/progress') : '';
}
export async function loadAccountProgress({endpoint,getToken,fetcher=globalThis.fetch}){
  if(!endpoint)throw new Error('Account tracking is being set up.');
  const token=await getToken();
  if(!token)throw new Error('Sign in on the Star Words home page to see your account progress.');
  const response=await fetcher(progressEndpoint(endpoint),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
  if(!response.ok)throw new Error(response.status===401?'Your sign-in expired. Sign in again on the home page.':'Account progress could not load. Please try again.');
  return response.json();
}
export async function saveSpeakingProgress({endpoint,token,sessionId,seconds,fetcher=globalThis.fetch}){
  if(!sessionId)throw new Error('Account tracking needs a backend update.');
  const request={method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({sessionId,seconds:Math.min(120,Math.max(1,Math.floor(seconds)))}),keepalive:true};
  for(let attempt=0;attempt<2;attempt++){
    try{
      const response=await fetcher(progressEndpoint(endpoint),request);
      if(response.ok)return;
      if(response.status<500)break;
    }catch{if(attempt===1)break;}
  }
  throw new Error('Practice could not be saved to your account.');
}
