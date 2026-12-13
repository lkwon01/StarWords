// Airport scenes play one voiced speech bubble at a time. Existing speaking practice stays available.
let cinematicEnabled=true,cinematic=false,bubblePhase=0,bubbleAuto=true,bubbleTimer=null;
const originalStartConversation=startConversation,originalRenderConversation=renderConversation,originalClose=close;
const worldElement=document.querySelector('.world');
function clearBubbleTimer(){clearTimeout(bubbleTimer);bubbleTimer=null;}
function sceneStyle(active){worldElement.classList.toggle('in-conversation',active);$('overlay').classList.toggle('scene-overlay',active);}
close=function(){clearBubbleTimer();cinematic=false;sceneStyle(false);originalClose();};
startConversation=function(i){clearBubbleTimer();cinematic=cinematicEnabled&&stage===0;bubblePhase=0;bubbleAuto=true;originalStartConversation(i);};
renderConversation=function(){if(cinematic)renderBubble();else originalRenderConversation();};
const normalSnapshot=window.SeoulQuestBridge.snapshot;
window.SeoulQuestBridge.snapshot=()=>({...normalSnapshot(),conversationFocus:cinematic?conversationWord:null});
function nextBubble(){
 clearBubbleTimer();if(!cinematic||!modal)return;
 if(bubblePhase<2){bubblePhase++;renderBubble();return;}
 if(conversationTurn+1<conversations[stage][conversationWord].length){conversationTurn++;bubblePhase=0;renderBubble();return;}
 const earned=!gems.has(conversationWord);gems.add(conversationWord);found.add(conversationWord);airportTalks.add(conversationWord);refresh();close();
 $('status').textContent=(earned?'💎 Gem collected! ':'Conversation practiced. ')+gems.size+' / 5 gems.';
 const next=airportRoute.find(i=>!gems.has(i));const destination=next===undefined?'SNU bus':stages[0].words[next][3];
 $('status').textContent+=' Click the floor to walk to '+destination+'.';

}
function renderBubble(){
 clearBubbleTimer();const q=conversations[stage][conversationWord][conversationTurn],station=stages[stage].words[conversationWord];
 const reply=bubblePhase===1,text=bubblePhase===0?q[0]:reply?q[4]:q[5],meaning=bubblePhase===0?q[1]:reply?phraseHelp(q[4])[0]:q[6],speaker=reply?'You':q[7]||station[3];
 open(`<div class="scene-location">${station[3]} · Scene ${airportRoute.indexOf(conversationWord)+1} / 5</div><div class="speech-bubble ${reply?'player-bubble':'character-bubble'}" aria-live="polite"><div class="spoken-line">${reply?`<strong>${speaker}</strong>`:`<div class="speaker-identity"><span class="speaker-portrait portrait-${conversationWord}" role="img" aria-label="${speaker}"></span><strong>${speaker}</strong></div>`}${audioButton('bubbleAudio',text)}</div>${transcript(text,meaning)}<p class="help">${reply?'Listen to your reply, then say it aloud.':'Listen to the character.'}</p></div><p id="audioStatus" class="help" aria-live="polite"></p><div class="bubble-actions"><button id="bubbleAuto" class="secondary">${bubbleAuto?'Pause auto':'Resume auto'}</button><button id="bubbleNext" disabled>Continue</button>${reply?'<button id="bubblePractice" class="secondary">Record & practice</button>':''}<button id="leaveScene" class="secondary">Explore on my own</button></div>`);sceneStyle(true);
 const revision=screenRevision;let ready=false,failed=false;
 const schedule=()=>{clearBubbleTimer();if(bubbleAuto&&ready&&!failed)bubbleTimer=setTimeout(()=>{if(revision===screenRevision&&cinematic)nextBubble();},reply?3500:900);};
 async function play(){clearBubbleTimer();ready=false;$('bubbleNext').disabled=true;$('bubbleAudio').disabled=true;const result=await speak(text);if(revision!==screenRevision||!cinematic)return;ready=true;failed=result!=='ended';$('bubbleNext').disabled=false;$('bubbleAudio').disabled=false;if(failed){bubbleAuto=false;$('bubbleAuto').textContent='Resume auto';}schedule();}
 $('bubbleAudio').onclick=play;$('bubbleNext').onclick=()=>{if(ready)nextBubble();};$('leaveScene').onclick=close;
 $('bubbleAuto').onclick=()=>{bubbleAuto=!bubbleAuto;$('bubbleAuto').textContent=bubbleAuto?'Pause auto':'Resume auto';schedule();};
 if(reply)$('bubblePractice').onclick=()=>{clearBubbleTimer();cinematic=false;sceneStyle(false);openListeningTurn({title:'Your reply · '+station[3],reply:q[4],instruction:'Listen, repeat, or record your own reply.',onContinue:()=>{cinematic=true;bubbleAuto=false;bubblePhase=2;renderBubble();}});};
 play();
}
