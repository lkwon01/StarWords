import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../../../index.html',import.meta.url),'utf8');
const begin=html.indexOf('async function updateAuthenticationDisplay()');
const end=html.indexOf('\n  joinButton.addEventListener',begin);
const code=html.slice(begin,end);
async function state(user,{production=true,error=false}={}){
  const element=()=>{let hidden=false;return {get hidden(){return hidden;},set hidden(value){hidden=Boolean(value);}};};
  const context={authenticationRunsHere:production,joinButton:element(),missionSignIn:element(),speakingSignInNote:element(),welcomeMessage:element(),signOutButton:element(),userManager:{getUser:async()=>{if(error)throw Error('Session unavailable');return user;}},fetch:async()=>({ok:true,json:async()=>({})}),console:{log(){},error(){}}};
  vm.runInNewContext(code,context);await context.updateAuthenticationDisplay();return context;
}
test('signed-out visitors see both existing and mission sign-in controls',async()=>{
  const result=await state(null);assert.equal(result.joinButton.hidden,false);assert.equal(result.missionSignIn.hidden,false);assert.equal(result.speakingSignInNote.hidden,false);
});
test('signed-in visitors see neither sign-in control',async()=>{
  const result=await state({expired:false,profile:{name:'Explorer'},access_token:'test'});assert.equal(result.joinButton.hidden,true);assert.equal(result.missionSignIn.hidden,true);assert.equal(result.speakingSignInNote.hidden,true);
});
test('expired or unavailable sessions keep the mission sign-in link accessible',async()=>{
  for(const result of [await state({expired:true}),await state(null,{error:true})])assert.equal(result.missionSignIn.hidden,false);
});
test('development sign-in follows the existing production-only authentication policy',async()=>{
  const result=await state(null,{production:false});assert.equal(result.missionSignIn.hidden,false);assert.equal(result.joinButton.hidden,false);
});

test("homepage declares its sign-in controls and forwards the mission link to existing login",()=>{
  assert.match(html,/const missionSignIn = document.getElementById\("mission-signin-link"\)/);
  assert.match(html,/const speakingSignInNote = document.getElementById\("home-speaking-note"\)/);
  assert.match(html,/missionSignIn.addEventListener\("click",[\s\S]*?joinButton.click\(\)/);
});
