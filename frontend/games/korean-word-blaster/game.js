import {course,mandarinExamples,spanishExamples,frenchExamples,japaneseExamples} from './course.js';
import {beginListeningActivity,finishListeningActivity} from './account-progress.js';
import {mountDashboard} from './dashboard.js';
import {items, stages, words, shopItems, choicesFor, targetPool, hitReward, starsFor, shuffle} from './content.js';
import {freshProgress, readProgress, writeProgress, earn, completeMission, levelFor, purchase, masteryTotal, recognize, roundQueue, repeatNeeded} from './progress.js';
import {GameAudio} from './audio.js';
import {mountSpeakingDemo} from './speaking.js';
import pictures from './assets/art/pictures.svg?url';
import ships from './assets/art/ships.svg?url&no-inline';
import controls from './assets/art/controls.svg?url&no-inline';

const app = document.querySelector('#app');
document.body.dataset.course=course.id;
document.querySelector('.brand').href=course.entry;
let disposeSpeaking = null;
let storage;
try { storage = window.localStorage; } catch { /* Play remains available without storage. */ }
let progress = storage ? readProgress(storage) : freshProgress();
const audio = new GameAudio(progress.sound);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let session = null, page = 'home', generation = 0, voiceRun = 0, selectedItem = 'aurora';
let retryVoice = null, pendingStart = null;
const symbol = (file,id,css='icon') => `<svg class="${css}" aria-hidden="true"><use href="${file}#${id}"></use></svg>`;
const icon = id => symbol(controls,id);
const picture = id => symbol(pictures,id,'picture');
const button = (action,glyph,label,css='') => `<button class="control ${css}" data-action="${action}" aria-label="${label}" title="${label}">${icon(glyph)}<span>${label}</span></button>`;
const ship = (id=progress.equipped.ship,css='') => `<div class="ship-art ${css}" style="color:${shopItems.find(item=>item.id===id)?.color || '#b5cadf'}">${symbol(ships,'jet','jet-svg')}</div>`;
const coin = value => `<span class="coin-count">${icon('coin')} ${value}</span>`;
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

function announce(text) { document.querySelector('#announcer').textContent = text; }
function status(text) { const node=document.querySelector('#status'); if(node)node.textContent=text; announce(text); }
function save() {
  const ok=storage&&writeProgress(storage,progress);
  document.querySelector('#save-state').textContent=ok?'Saved on this device':'Saving unavailable · session play';
  document.querySelector('#wallet').innerHTML=coin(progress.coins);
  document.querySelector('#pilot-level').textContent=levelFor(progress.xp);
  document.body.dataset.trail=progress.equipped.trail;
}
function settings() {
  const sound=document.querySelector('#sound'); sound.innerHTML=icon(progress.sound?'speaker':'mute');
  sound.setAttribute('aria-label',progress.sound?'Turn sound off':'Turn sound on'); sound.setAttribute('aria-pressed',String(progress.sound));
  document.body.classList.toggle('still',!progress.motion||reduced.matches);
  document.body.classList.toggle('show-labels',progress.labels);
}
function view(html,name) {
  disposeSpeaking?.(); disposeSpeaking=null;
  generation++; voiceRun++; audio.stop(); retryVoice=null; page=name;
  app.innerHTML=html;
  const heading=app.querySelector('h1,h2'); if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  window.scrollTo(0,0);
  announce('');
}
async function narrate(entries,onComplete=()=>{}) {
  const run=++voiceRun, token=generation;
  retryVoice=()=>narrate(entries,onComplete);
  const ok=await audio.sequence(entries);
  if(run!==voiceRun||token!==generation||session?.paused)return;
  if(!ok){
    status(audio.lastError||'Sound could not play. Tap the speaker to try again.');
    document.querySelector('#audio-retry')?.remove();
    const retry=document.createElement('button'); retry.id='audio-retry'; retry.className='control audio-retry'; retry.dataset.action='retry-audio'; retry.setAttribute('aria-label','Retry sound'); retry.innerHTML=icon('speaker'); app.append(retry);
    return;
  }
  document.querySelector('#audio-retry')?.remove(); onComplete();
}
function leaveSession(){session?.releasePause?.();session=null;document.querySelector('#pause-dialog').close();document.body.classList.remove('paused');}
function home() {
  leaveSession();
  view(`<section class="home-hero"><div class="hero-copy"><div class="eyebrow"><span class="signal-dot"></span> STARWORDS FLIGHT ACADEMY</div><h1>Little pilot.<br><em>Big universe.</em></h1><p class="hero-sub">A ${course.name} listening & speaking adventure.</p><p class="tutor-invitation">STAR, your AI tutor, is waiting for you after vocabulary practice. Finish your mission, then look for Practice Speaking. Sign in for speaking practice.</p><div class="hero-cta">${button('start','play','Launch mission','primary launch')}${button('shop','bag','Space shop','shop-link')}${button('speaking-check','talk','Speaking check','compact')}</div><div class="how-it-works"><span>${icon('speaker')} Listen</span><i>·</i><span>${icon('aim')} Aim</span><i>·</i><span>${icon('talk')} Say it</span></div><p class="parent-note">No reading needed. No timer. Just a little courage.</p><nav class="course-switch" aria-label="Learning language"><a href="/games/korean-word-blaster/index.html" ${course.id==='ko'?'aria-current="page"':''}>Korean</a><a href="/games/mandarin-word-blaster/index.html" ${course.id==='zh'?'aria-current="page"':''}>Mandarin Chinese · Day 1</a><a href="/games/spanish-word-blaster/index.html" ${course.id==='es'?'aria-current="page"':''}>Spanish · Day 1</a><a href="/games/french-word-blaster/index.html" ${course.id==='fr'?'aria-current="page"':''}>French · Day 1</a><a href="/games/japanese-word-blaster/index.html" ${course.id==='ja'?'aria-current="page"':''}>Japanese · Day 1</a></nav></div><div class="hero-ship" aria-hidden="true"><div class="orbit-ring"></div>${ship()}<div class="ship-caption"><span class="signal-dot"></span> ${shopItems.find(item=>item.id===progress.equipped.ship).name.toUpperCase()}<small>ALL SYSTEMS READY</small></div></div></section>
    <section class="mission-section"><div class="section-heading"><div><span class="eyebrow">YOUR FLIGHT PATH</span><h2>${course.id==='ja'?'Day 1. Your first Japanese conversation.':course.id==='fr'?'Day 1. Your first French conversation.':course.id==='es'?'Day 1. Your first Spanish conversation.':course.id==='zh'?'Day 1. Your first Mandarin conversation.':'Seven days. A universe of words.'}</h2></div><div class="center-actions">${button('dashboard','star','My progress','compact')}${button('practice','replay','Free flight','compact')}</div></div><div class="mission-path">${missionCards(false)}</div>${course.id==='ja'?japaneseLesson():course.id==='fr'?frenchLesson():course.id==='es'?spanishLesson():course.id==='zh'?mandarinLesson():''}</section>`, 'home');
}
function japaneseLesson(){
  return `<section class="mandarin-lesson"><h3>Your first Japanese introductions</h3><p>Learn seven useful words and phrases, then try complete sentences.</p><div class="mandarin-examples">${japaneseExamples.map((example,i)=>`<button class="mandarin-example" data-japanese-example="${i}"><strong lang="ja">${example.text}</strong><span class="pinyin" lang="ja-Latn">${example.romaji}</span><span>${example.en}</span><span>Listen</span></button>`).join('')}</div><p><strong>アンナといいます。</strong> means “My name is Anna.” Replace Anna with a pretend name. <strong>アメリカから来ました。</strong> means “I come from the United States.” Japanese usually puts the action at the end. In こんにちは, は is pronounced wa.</p><p>Listening uses a Japanese voice on your device. If none is available, add a Japanese speech voice in device settings. Live AI speaking requires sign-in. Day 1 is available now.</p></section>`;
}
function frenchLesson(){
  return `<section class="mandarin-lesson"><h3>Your first French introductions</h3><p>Learn seven useful words and phrases, then try complete sentences.</p><div class="mandarin-examples">${frenchExamples.map((example,i)=>`<button class="mandarin-example" data-french-example="${i}"><strong lang="fr">${example.text}</strong><span>${example.en}</span><span>Listen</span></button>`).join('')}</div><p><strong>Je m’appelle</strong> means “My name is.” Add a pretend name. <strong>Je viens des États-Unis</strong> means “I come from the United States.” Listen to the whole phrase; French spelling and speech do not always match letter for letter.</p><p>Listening uses a French voice on your device. If none is available, add a French speech voice in device settings. Live AI speaking requires sign-in. Day 1 is available now.</p></section>`;
}
function spanishLesson(){
  return `<section class="mandarin-lesson"><h3>Your first Spanish introductions</h3><p>Learn seven useful words and phrases, then try complete sentences.</p><div class="mandarin-examples">${spanishExamples.map((example,i)=>`<button class="mandarin-example" data-spanish-example="${i}"><strong lang="es">${example.text}</strong><span>${example.en}</span><span>Listen</span></button>`).join('')}</div><p>Use <strong>Me llamo</strong> with a pretend name and <strong>Soy de</strong> with a country. Spanish questions use opening and closing marks: ¿Cómo te llamas?</p><p>Listening uses a Spanish voice on your device. If none is available, add a Spanish speech voice in device settings. Live AI speaking requires sign-in. Day 1 is available now.</p></section>`;
}
function mandarinLesson(){
  return `<section class="mandarin-lesson"><h3>Your first introductions</h3><p>Learn seven sounds, then put them together into complete sentences.</p><div class="mandarin-examples">${mandarinExamples.map((example,i)=>`<button class="mandarin-example" data-mandarin-example="${i}"><strong lang="zh-CN">${example.text}</strong><span class="pinyin" lang="zh-Latn">${example.pinyin}</span><span>${example.en}</span><span>Listen</span></button>`).join('')}</div><p><strong>A small tone change:</strong> 你好 is written <span lang="zh-Latn">nǐ hǎo</span>. In speech the first syllable rises, like <span lang="zh-Latn">ní hǎo</span>. Listen to the whole greeting rather than saying two full dips.</p><p>Listening uses bundled synthesized Mandarin audio. Live AI speaking requires sign-in. Day 1 is available now; more Mandarin lessons can follow.</p></section>`;
}
function missionCards(practice) {
  return stages.map((stage,i)=>`<button class="mission-card ${i===progress.unlocked?'current':''}" data-stage="${i}" data-practice="${practice}" ${!practice&&i>progress.unlocked?'disabled':''} aria-label="${practice?'Practice':'Day'} ${i+1}: ${stage.title}" style="--planet-color:${stage.color}"><span class="mini-planet" style="--mastery:${masteryTotal(progress.mastery[i],i)/(stage.ids.length*2)*100}%">${picture(stage.icon)}${!practice&&i>progress.unlocked?`<span class="locked">${icon('lock')}</span>`:''}</span><span class="mission-number">Day ${i+1}</span><strong>${stage.title}</strong><span class="mastery-count">${masteryTotal(progress.mastery[i],i)} / ${stage.ids.length*2} recognitions</span><span class="mission-stars" aria-label="${progress.stars[i]} of 3 stars">${'★'.repeat(progress.stars[i])}${'☆'.repeat(3-progress.stars[i])}</span></button>`).join('');
}
function practice(){leaveSession();view(`<section class="page-heading"><span class="eyebrow">FREE FLIGHT</span><h2>Choose your little adventure.</h2><p>Replay any mission. Earn coins at your own pace.</p></section><div class="mission-path">${missionCards(true)}</div><div class="center-actions">${button('home','home','Home')}</div><p id="status" class="status"></p>`,'practice');}
function start(stage=progress.unlocked,practiceMode=false,waitForSound=false){
  if(!progress.sound){pendingStart=()=>start(stage,practiceMode);soundGate();return;}
  if(!stages[stage]||(!practiceMode&&stage>progress.unlocked))return;
  if(!waitForSound)audio.unlock();
  const counts=practiceMode?{}:{...progress.mastery[stage]};
  session={counts,queue:roundQueue(stage,counts),stage,practice:practiceMode,teachIndex:0,index:0,phase:'teach',score:0,streak:0,correct:0,coins:0,attempts:0,hinted:false,paused:false,startLevel:levelFor(progress.xp),levelUp:false,completed:false};
  session.activityStartedAt=Date.now();
  session.activity=beginListeningActivity({endpoint:(import.meta.env.VITE_SPEAKING_API_URL||'').trim(),getToken:accountToken,day:stage+1}).catch(error=>({error}));
  teaching(waitForSound);
}
function soundGate(){
  view(`<section class="solo-panel"><div class="large-symbol">${icon('speaker')}</div><h2>Sound powers this adventure.</h2><p>Tap the speaker to hear ${course.name} and spoken directions.</p>${button('enable-sound','speaker','Turn sound on','primary large')}${button('home','home','Home')}</section>`,'sound-gate');
}
function label(item){return `<div class="optional-label"><span class="english-meaning" lang="en">${item.en}</span><strong lang="${course.languageTag}">${item.ko}</strong>${item.pinyin?`<span class="pinyin" lang="zh-Latn">${item.pinyin}</span>`:''}${item.romaji?`<span class="pinyin" lang="ja-Latn">${item.romaji}</span>`:''}</div>`;}
function teaching(waitForSound=false){
  const s=session,stage=stages[s.stage],item=items[stage.ids[s.teachIndex]];s.phase='teach';
  view(`<section class="learning-panel"><div class="lesson-top"><span class="eyebrow">${stage.title} · DISCOVER</span>${button('pause','pause','Pause','icon-only')}</div><div class="step-dots" aria-label="Sound ${s.teachIndex+1} of ${stage.ids.length}">${stage.ids.map((_,i)=>`<i class="${i<=s.teachIndex?'lit':''}"></i>`).join('')}</div><h2>Meet a new sound.</h2><button class="discovery-picture ${item.icon==='wave'?'wave':''}" data-action="teach-replay" aria-label="Hear ${item.en}">${picture(item.icon)}</button>${label(item)}<div class="sound-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="lesson-actions">${button('teach-replay','speaker','Listen again')}${button('teach-next','arrow','Next','primary large')}</div><p id="status" class="status">Listen and look. You don’t need to read.</p></section>`,'teach');
  if(waitForSound){
    s.phase='awaiting-sound';
    s.resume=playTeaching;
    app.querySelector('[data-action="teach-next"]').disabled=true;
    const listen=app.querySelector('[data-action="teach-replay"].control');
    listen.innerHTML=icon('speaker')+'<span>Tap to hear</span>';
    listen.setAttribute('aria-label','Tap to hear');
    listen.setAttribute('title','Tap to hear');
    listen.classList.add('primary');
    status('Tap the picture or speaker to hear your first '+course.shortName+' word.');
  }else playTeaching();
}
function playTeaching(){
  const s=session,item=items[stages[s.stage].ids[s.teachIndex]];
  app.querySelector('[data-action="teach-next"]').disabled=true;
  const entries=[course.id+'/' +item.id];
  s.resume=playTeaching;
  void narrate(entries,()=>{s.phase='teach-ready';app.querySelector('[data-action="teach-next"]').disabled=false;status('Ready? Tap the arrow.');});
}
function routePercent(){return Math.round(masteryTotal(session.counts,session.stage)/(stages[session.stage].ids.length*2)*100);}
function updateFlightRoute(){
  const percent=routePercent(),route=app.querySelector('.arcade-route');
  if(route){route.style.setProperty('--route',percent+'%');route.setAttribute('aria-valuenow',percent);route.querySelector('.route-distance').textContent=percent+'%';}
  const sky=app.querySelector('#flight-sky');if(sky)sky.style.setProperty('--journey',percent/100);
}
function enterRound(reset=true){
  const s=session,stage=stages[s.stage],id=s.queue[s.index];
  if(reset){s.attempts=0;s.hinted=false;}
  s.phase='prompt'; s.selected=0;
  s.choices=choicesFor(id,targetPool(s.stage),stage.choices);
  // Shuffle spacious slots, then add small offsets without overlapping labels.
  s.slots=shuffle([0,1,2,3,4]).map(slot=>({slot,dx:Math.round(Math.random()*8-4),dy:Math.round(Math.random()*18)}));
  view(`<section class="flight-panel"><div class="flight-heading"><div><span class="eyebrow">DAY ${s.stage+1} ${s.practice?'· FREE FLIGHT':''}</span><h2>${stage.title}</h2></div><div class="flight-stats"><strong id="points">${s.score}<small>POINTS</small></strong><span class="round-counter">${s.index+1} · ${masteryTotal(s.counts,s.stage)} / ${stage.ids.length*2}</span>${button('pause','pause','Pause','icon-only')}</div></div><div class="arcade-route" role="progressbar" aria-label="Flight to the day planet" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${routePercent()}" style="--route:${routePercent()}%"><span class="route-caption">DAY ${s.stage+1} FLIGHT</span><div class="route-track"><span class="route-fill"></span><span class="route-jet" aria-hidden="true">${symbol(ships,'jet','route-ship')}</span></div><span class="route-planet" style="--planet-color:${stage.color}" aria-hidden="true"></span><strong class="route-distance">${routePercent()}%</strong></div>
      <div class="listening-bar"><span class="listening-icon">${icon('speaker')}</span><div><strong>Listen. Find the picture.</strong><span id="status">Your jet is ready.</span></div>${button('replay-prompt','replay','Hear again','icon-only')}${button('hint','help','A little help','icon-only')}</div>
      <div class="flight-sky arcade-sky" id="flight-sky" style="--journey:${routePercent()/100};--star-offset:-${performance.now()/1000}s"><div class="space-stream stream-far" aria-hidden="true"></div><div class="space-stream stream-near" aria-hidden="true"></div><div class="destination-planet" style="--planet-color:${stage.color}" aria-hidden="true"></div><div class="flight-lanes" aria-hidden="true"></div><div class="boost-message" aria-hidden="true">BOOST!</div><div class="targets targets-${s.choices.length}">${s.choices.map((choice,i)=>`<button class="picture-target" data-target="${choice}" aria-label="${items[choice].en} picture" disabled style="--lane:${i};--slot:${s.slots[i].slot};--dx:${s.slots[i].dx}px;--dy:${s.slots[i].dy}px" data-slot="${s.slots[i].slot}"><span class="target-rim"></span>${picture(items[choice].icon)}<span class="target-index" aria-hidden="true">${i+1}</span>${label(items[choice])}</button>`).join('')}</div><div class="crosshair" id="crosshair" aria-hidden="true">${icon('aim')}</div><div class="player-jet" id="player-jet" aria-hidden="true">${ship()}<span class="engine-glow"></span>${progress.equipped.buddy==='buddy'?`<span class="copilot">${picture('robot')}</span>`:''}</div><div class="cockpit-label" aria-hidden="true">${icon('aim')} PICTURE LOCK</div></div><div class="flight-controls"><span>Steer & shoot · Correct hits boost your jet</span>${button('fire','aim','Fire','primary fire-button')}</div></section>`,'flight');
  app.querySelector('[data-action="fire"]').disabled=true;
  playPrompt(s.index===0&&reset);
}
function setTargetState(enabled){app.querySelectorAll('[data-target],[data-action="fire"]').forEach(node=>node.disabled=!enabled);}
function playPrompt(first=false,lead=[]){
  const s=session;if(!s||s.paused)return;s.phase='prompt';setTargetState(false);
  s.resume=()=>playPrompt(false,lead);
  const id=s.queue[s.index];
  void narrate([...lead,course.id+'/' +id],()=>{
    s.phase='aim';setTargetState(true);selectTarget(s.selected);status('Aim at a picture. Tap to fire.');
    if(s.hinted)app.querySelector('[data-target="'+id+'"]').classList.add('hinted');
  });
}
function selectTarget(index,focus=false){
  if(!session)return;
  const targets=[...app.querySelectorAll('[data-target]')];if(!targets.length)return;
  session.selected=(index+targets.length)%targets.length;
  targets.forEach((target,i)=>target.classList.toggle('selected',i===session.selected));
  const target=targets[session.selected];
  if(focus)target.focus({preventScroll:true});
  const rect=target.getBoundingClientRect();aimAt(rect.x+rect.width/2,rect.y+rect.height/2);
}
function aimAt(clientX,clientY){
  const sky=app.querySelector('#flight-sky'),cross=app.querySelector('#crosshair'),jet=app.querySelector('#player-jet');if(!sky||!cross||!jet)return;
  const rect=sky.getBoundingClientRect();const x=Math.max(12,Math.min(rect.width-12,clientX-rect.x)),y=Math.max(12,Math.min(rect.height-12,clientY-rect.y));
  cross.style.left=x+'px';cross.style.top=y+'px';
  const angle=Math.max(-50,Math.min(50,Math.atan2(x-rect.width/2,rect.height-70-y)*180/Math.PI));
  jet.style.setProperty('--aim',angle+'deg');
  jet.style.left=Math.max(65,Math.min(rect.width-65,x))+'px';
}
function beam(clientX,clientY){
  const sky=app.querySelector('#flight-sky');if(!sky)return;
  aimAt(clientX,clientY);audio.effect('laser');
  const rect=sky.getBoundingClientRect(),jet=app.querySelector('#player-jet').getBoundingClientRect(),x=jet.x+jet.width/2-rect.x,y=jet.y+jet.height*.3-rect.y,dx=clientX-rect.x-x,dy=clientY-rect.y-y;
  const laser=document.createElement('div');laser.className='laser';laser.style.cssText=`left:${x}px;top:${y}px;width:${Math.hypot(dx,dy)}px;transform:rotate(${Math.atan2(dy,dx)}rad)`;sky.append(laser);
  setTimeout(()=>laser.remove(),350);
}
function credit(coins,xp){
  const before=levelFor(progress.xp);progress=earn(progress,coins,xp);session.coins+=coins;
  if(levelFor(progress.xp)>before)session.levelUp=true;save();
}
async function shoot(id){
  const s=session;if(!s||s.phase!=='aim'||s.paused)return;
  const target=app.querySelector('[data-target="'+id+'"]');if(!target)return;
  const rect=target.getBoundingClientRect();beam(rect.x+rect.width/2,rect.y+rect.height/2);
  const expected=s.queue[s.index];
  if(id!==expected){
    audio.effect('wrong');
    s.attempts++;s.streak=0;target.classList.remove('wrong');void target.offsetWidth;target.classList.add('wrong');
    if(s.attempts>=2)s.hinted=true;
    playPrompt();return;
  }
  if(stages[s.stage].ids.includes(id)){
    s.counts=recognize(s.counts,id,s.attempts===0&&!s.hinted);
    if(!s.practice){progress.mastery[s.stage]={...s.counts};save();}
  }
  repeatNeeded(s.queue,s.index,s.counts,s.stage);
  s.phase='hit';setTargetState(false);target.classList.add('popped');
  const reward=hitReward(s.streak,s.attempts===0&&!s.hinted);s.lastHitCoins=reward.coins;s.streak=reward.streak;s.score+=reward.points;s.correct+=Number(s.attempts===0&&!s.hinted);credit(reward.coins,reward.xp);
  app.querySelector('#points').innerHTML=s.score+'<small>POINTS</small>';status('Picture found! +'+reward.coins+' coins');
  updateFlightRoute();app.querySelector('#flight-sky').classList.add('boosting');
  const token=generation;await wait(progress.motion&&!reduced.matches?260:100);if(s.paused)await s.resumePromise;if(token!==generation||session!==s)return;
  s.index++;if(s.index>=s.queue.length)finish();else enterRound();
}
function finish(){
  const s=session;if(s.completed)return;s.completed=true;s.phase='results';
  const stars=starsFor(s.correct,s.queue.length),oldLevel=levelFor(progress.xp);
  progress=completeMission(progress,s.stage,stars,s.practice);s.coins+=30;s.levelUp||=levelFor(progress.xp)>oldLevel;save();
  view(`<section class="reward-panel"><span class="eyebrow">${s.stage===stages.length-1?'VOCABULARY GALAXY COMPLETE':'DAY COMPLETE'}</span><div class="medal">${icon('star')}</div><h2>${s.levelUp?'Level up, space pilot!':'Beautiful flying, pilot.'}</h2><div class="big-stars" aria-label="${stars} out of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div><div class="rewards"><div>${coin(s.coins)}<small>COINS COLLECTED</small></div><div><strong>${s.score}</strong><small>MISSION POINTS</small></div><div><strong>Lv. ${levelFor(progress.xp)}</strong><small>PILOT LEVEL</small></div></div><div class="xp-track" aria-label="${progress.xp%150} of 150 experience toward the next level"><span style="width:${progress.xp%150/150*100}%"></span></div><p class="parent-note">Listening stars · +30 mission bonus</p>${s.stage<course.speakingDays?`<div class="speaking-invite"><h3>Ready to use your words?</h3><p>Try a short live AI conversation using ${stages[s.stage].title}.</p>${button('speaking-demo','talk','Practice Speaking','primary large')}<p class="parent-note">Optional private demo · your listening progress is already saved</p></div>`:''}${s.stage===stages.length-1?`<div class="word-replay">${words.map(item=>`<button data-line="${item.id}" aria-label="Hear word: ${item.en}">${picture(item.icon)}${icon('speaker')}${label(item)}</button>`).join('')}</div>`:''}<div class="center-actions">${button(s.stage<stages.length-1?'next-mission':'home',s.stage<stages.length-1?'arrow':'home',s.stage<stages.length-1?'Next Day':'Home','primary large')}${button('shop','bag','Space shop','gold')}${button('replay-mission','replay','Replay')}</div><p id="status" class="status">A little practice. A little more confidence.</p></section>`,'results');
  audio.effect('coin');
  const activitySeconds=(Date.now()-s.activityStartedAt)/1000;
  const activityStatus=document.createElement('p');activityStatus.setAttribute('role','status');activityStatus.textContent='Saving listening activity…';app.querySelector('.reward-panel').append(activityStatus);
  void s.activity.then(activity=>finishListeningActivity({endpoint:(import.meta.env.VITE_SPEAKING_API_URL||'').trim(),activity,seconds:activitySeconds,recognitions:masteryTotal(s.counts,s.stage),stars}))
    .then(saved=>{activityStatus.textContent=saved?'Listening activity saved to your account.':'Sign in before starting a mission to save its activity to your account.';})
    .catch(error=>{activityStatus.textContent=error.message+' Listening stars remain saved on this device.';});
}
async function accountToken(){
  const {userManager}=await import('../../main.js');
  const user=await userManager.getUser();
  return user&&!user.expired?user.access_token:null;
}
function dashboard(){
  leaveSession();view('', 'dashboard');
  void mountDashboard(app,{endpoint:(import.meta.env.VITE_SPEAKING_API_URL||'').trim(),getToken:accountToken,progress});
}
function speakingCheck(){
  leaveSession();view('', 'speaking');
  disposeSpeaking=mountSpeakingDemo(app,{counts:{},day:1,assessment:true,endpoint:(import.meta.env.VITE_SPEAKING_API_URL||'').trim(),getToken:accountToken,onExit:home});
}
function speakingDemo(){
  if(!session?.completed || session.stage<0 || session.stage>=course.speakingDays)return;
  const counts={...session.counts}, day=session.stage+1;
  view('', 'speaking');
  disposeSpeaking=mountSpeakingDemo(app, {
    counts, day,
    endpoint: (import.meta.env.VITE_SPEAKING_API_URL || '').trim(),
    getToken: accountToken,
    onExit: home
  });
}
function shop(){leaveSession();view(`<div class="section-heading"><div><span class="eyebrow">THE ORBITAL OUTFITTER</span><h2>Your next favorite space thing.</h2><p>Earn coins. Make this jet your own.</p></div>${button('home','home','Home','icon-only')}</div><div class="shop-layout"><div id="shop-preview" class="shop-preview"></div><div class="shop-grid">${shopItems.map(item=>`<button class="shop-item" data-item="${item.id}" aria-label="Preview ${item.name}"><div class="item-art">${item.kind==='ship'?ship(item.id):item.kind==='buddy'?picture('robot'):`<span class="engine-item" style="--engine-color:${item.color}"></span>`}</div><strong>${item.name}</strong><span>${progress.owned.includes(item.id)?icon('check'):coin(item.price)}</span></button>`).join('')}</div></div><p class="parent-note">Only earned coins. No real-money purchases. Items change appearance, not difficulty.</p><p id="status" class="status"></p>`,'shop');renderShopPreview();}
function renderShopPreview(){
  const item=shopItems.find(item=>item.id===selectedItem),owned=progress.owned.includes(item.id);
  const ready=owned||(progress.coins>=item.price&&levelFor(progress.xp)>=item.level);
  app.querySelector('#shop-preview').innerHTML=`<div class="preview-art">${item.kind==='buddy'?picture('robot'):ship(item.kind==='ship'?item.id:progress.equipped.ship)}${item.kind==='trail'?`<span class="engine-preview" style="--engine-color:${item.color}"></span>`:''}</div><span class="eyebrow">${item.kind==='ship'?'YOUR NEXT SHIP':item.kind==='trail'?'ENGINE UPGRADE':'A LITTLE COMPANY'}</span><h3>${item.name}</h3><p>Pilot level ${item.level}</p><button class="control ${ready?'primary':'dim'} buy" data-action="purchase" aria-label="${owned?'Equip '+item.name:'Buy '+item.name+' for '+item.price+' coins'}">${owned?icon('check'):coin(item.price)}<span>${owned?'Equip':'Buy with coins'}</span></button><p class="parent-note">${owned?'Already in your collection':levelFor(progress.xp)<item.level?'Reach level '+item.level+' to unlock':progress.coins<item.price?(item.price-progress.coins)+' more coins to go':'Ready to join your fleet'}</p>`;
  app.querySelectorAll('[data-item]').forEach(node=>node.classList.toggle('selected',node.dataset.item===selectedItem));
}
function buy(){
  const result=purchase(progress,selectedItem);progress=result.progress;save();renderShopPreview();
  const item=app.querySelector('[data-item="'+selectedItem+'"]');if(progress.owned.includes(selectedItem))item.querySelector(':scope > span').innerHTML=icon('check');
  status(result.status==='bought'?'New item collected!':result.status==='equipped'?'Equipped and ready.':'Keep exploring. You’ll get there.');
  audio.effect('coin');void narrate(['en/'+result.status]);
}
function pause(){
  if(!session||session.paused||!['teach','flight','echo'].includes(page))return;
  session.paused=true;session.resumePromise=new Promise(resolve=>session.releasePause=resolve);voiceRun++;audio.stop();
  document.body.classList.add('paused');document.querySelector('#pause-dialog').showModal();

}
function resume(){
  if(!session)return;
  if(!progress.sound){progress.sound=true;audio.setEnabled(true);settings();save();}
  audio.unlock();document.querySelector('#pause-dialog').close();document.body.classList.remove('paused');
  const s=session;s.paused=false;s.releasePause?.();if(s.phase!=='hit')s.resume?.();
}

app.addEventListener('pointermove',event=>{
  if(page!=='flight'||session?.phase!=='aim'||session.paused)return;
  const target=event.target.closest('[data-target]');
  if(target)selectTarget(session.choices.indexOf(target.dataset.target));else if(event.target.closest('#flight-sky'))aimAt(event.clientX,event.clientY);
});
app.addEventListener('focusin',event=>{const target=event.target.closest('[data-target]');if(target&&session?.phase==='aim')selectTarget(session.choices.indexOf(target.dataset.target));});
app.addEventListener('click',event=>{
  const target=event.target.closest('button');audio.unlock();
  if(!target){if(page==='flight'&&session?.phase==='aim'&&event.target.closest('#flight-sky'))beam(event.clientX,event.clientY);return;}
  if(target.disabled)return;
  if(target.dataset.japaneseExample!==undefined){void narrate(['ja/example-'+target.dataset.japaneseExample]);return;}
  if(target.dataset.frenchExample!==undefined){void narrate(['fr/example-'+target.dataset.frenchExample]);return;}
  if(target.dataset.spanishExample!==undefined){void narrate(['es/example-'+target.dataset.spanishExample]);return;}
  if(target.dataset.mandarinExample!==undefined){void narrate(['zh/example-'+target.dataset.mandarinExample]);return;}
  if(target.dataset.target)return void shoot(target.dataset.target);
  if(target.dataset.stage!==undefined)return start(Number(target.dataset.stage),target.dataset.practice==='true');
  if(target.dataset.item){selectedItem=target.dataset.item;renderShopPreview();void narrate(['en/shop-'+selectedItem]);return;}
  if(target.dataset.line){void narrate([course.id+'/' +target.dataset.line]);return;}
  switch(target.dataset.action){
    case 'speaking-demo':speakingDemo();break;
    case 'speaking-check':speakingCheck();break;
    case 'home':home();break;
    case 'dashboard':dashboard();break;
    case 'start':start();break;
    case 'practice':practice();break;
    case 'shop':shop();break;
    case 'purchase':buy();break;
    case 'pause':pause();break;
    case 'retry-audio':retryVoice?.();break;
    case 'enable-sound':progress.sound=true;audio.setEnabled(true);settings();save();pendingStart?.();pendingStart=null;break;
    case 'teach-replay':playTeaching();break;
    case 'teach-next':if(session.phase==='teach-ready'){session.teachIndex++;if(session.teachIndex>=stages[session.stage].ids.length)enterRound();else teaching();}break;
    case 'replay-prompt':if(session.phase==='aim'||session.phase==='prompt')playPrompt();break;
    case 'hint':if(session.phase==='aim'){session.hinted=true;session.streak=0;playPrompt(false,['en/hint']);}break;
    case 'fire':void shoot(session.choices[session.selected]);break;
    case 'next-mission':start(session.stage+1,session.practice);break;
    case 'replay-mission':start(session.stage,session.practice);break;
  }
});
document.addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||session?.paused)return;
  if(event.key==='Escape'){pause();return;}
  if(page!=='flight'||session?.phase!=='aim')return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();selectTarget(session.selected+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1),true);}
  if(event.key===' '&&(event.target.matches('[data-target]')||event.target===document.body||event.target.matches('h2'))){event.preventDefault();void shoot(session.choices[session.selected]);}
  if(/^[1-5]$/.test(event.key)){const id=session.choices[Number(event.key)-1];if(id){event.preventDefault();void shoot(id);}}
});
document.querySelector('#sound').addEventListener('click',()=>{
  progress.sound=!progress.sound;voiceRun++;audio.setEnabled(progress.sound);audio.unlock();settings();save();
  if(!progress.sound){pause();}else if(session&&!session.paused&&['teach','flight','echo'].includes(page)){session.resume?.();}
});
document.querySelector('#help').addEventListener('click',()=>{if(session&&['teach','flight','echo'].includes(page))pause();document.querySelector('#instructions').showModal();});
document.querySelector('#close-instructions').addEventListener('click',()=>{voiceRun++;audio.stop();document.querySelector('#instructions').close();});
document.querySelector('#hear-instructions').addEventListener('click',()=>{audio.unlock();if(!progress.sound){progress.sound=true;audio.setEnabled(true);settings();save();}void audio.sequence(['en/help']);});
document.querySelector('#instructions').addEventListener('cancel',()=>audio.stop());
document.querySelector('#resume').addEventListener('click',resume);
document.querySelector('#leave').addEventListener('click',home);
document.querySelector('#pause-dialog').addEventListener('cancel',event=>{event.preventDefault();resume();});
document.querySelector('#motion').checked=progress.motion;
document.querySelector('#labels').checked=progress.labels;
document.querySelector('#motion').addEventListener('change',event=>{progress.motion=event.target.checked;settings();save();});
document.querySelector('#labels').addEventListener('change',event=>{progress.labels=event.target.checked;settings();save();});
reduced.addEventListener('change',settings);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
settings();save();
const entryMode = new URLSearchParams(window.location.search).get('mode');
if(entryMode==='practice')practice();else if(entryMode==='speaking-check')speakingCheck();else home();




