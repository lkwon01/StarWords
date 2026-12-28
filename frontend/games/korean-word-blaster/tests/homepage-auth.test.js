import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../../../index.html',import.meta.url),'utf8');
const begin=html.indexOf('async function updateAuthenticationDisplay()');
const end=html.indexOf('\n  joinButton.addEventListener',begin);
const helperBegin=html.indexOf('  function hasAdminGroup(user)');
const helperEnd=html.indexOf('  const courseSearchInput',helperBegin);
const code=html.slice(helperBegin,helperEnd)+html.slice(begin,end);
async function state(user,{production=true,error=false}={}){
  const element=()=>{let hidden=false;return {get hidden(){return hidden;},set hidden(value){hidden=Boolean(value);}};};
  const context={authenticationRunsHere:production,joinButton:element(),speakingSignInNote:element(),welcomeMessage:element(),signOutButton:element(),insightsLink:element(),atob:s=>Buffer.from(s,'base64').toString('binary'),userManager:{getUser:async()=>{if(error)throw Error('Session unavailable');return user;}},fetch:async()=>({ok:true,json:async()=>({})}),console:{log(){},error(){}}};
  vm.runInNewContext(code,context);await context.updateAuthenticationDisplay();return context;
}
test('signed-out visitors see the top sign-in control and speaking note',async()=>{
  const result=await state(null);assert.equal(result.joinButton.hidden,false);assert.equal(result.speakingSignInNote.hidden,false);
});
test('signed-in visitors see neither the sign-in control nor speaking note',async()=>{
  const result=await state({expired:false,profile:{name:'Explorer'},access_token:'test'});assert.equal(result.joinButton.hidden,true);assert.equal(result.speakingSignInNote.hidden,true);
});
test('insights link is visible only for a signed-in admin',async()=>{
  assert.equal((await state({expired:false,profile:{name:'Admin','cognito:groups':['StarWordsAdmins']},access_token:'test'})).insightsLink.hidden,false);
  assert.equal((await state({expired:false,profile:{name:'Learner','cognito:groups':['Learners']},access_token:'test'})).insightsLink.hidden,true);
  assert.equal((await state(null)).insightsLink.hidden,true);
});
test('expired or unavailable sessions keep the speaking sign-in note visible',async()=>{
  for(const result of [await state({expired:true}),await state(null,{error:true})]) assert.equal(result.speakingSignInNote.hidden,false);
});
test('development sign-in follows the existing production-only authentication policy',async()=>{
  const result=await state(null,{production:false});assert.equal(result.joinButton.hidden,false);
});

test("homepage keeps only the top sign-in button",()=>{
  assert.doesNotMatch(html,/mission-signin-link|missionSignIn/);
  assert.match(html,/id="show-login-button"/);
});
