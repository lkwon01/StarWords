import {course,mandarinGrammar,spanishGrammar,frenchGrammar,japaneseGrammar} from './course.js';
import {saveSpeakingProgress} from './account-progress.js';
import {stages, words as vocabulary} from './content.js';
// Opt-in live voice practice for signed-in users. No audio or transcripts are saved by this app.
export function mountSpeakingDemo(root, {counts, day = 1, endpoint, getToken, onExit, assessment = false, environment = globalThis}) {
  if(!Number.isInteger(day)||day<1||day>course.speakingDays)throw new RangeError('This speaking lesson is not available.');
  const lesson=stages[day-1];
  const words=lesson.ids.map(id=>[id,vocabulary.find(word=>word.id===id).ko]);
  const first=vocabulary.find(word=>word.id===lesson.ids[0]);
  const known = words.filter(([id]) => Number(counts[id]) >= 2);
  root.innerHTML = `<section class="solo-panel speaking-panel"><span class="eyebrow">DAY ${day} · LIVE AI PRACTICE</span><h2 tabindex="-1">Meet your ${course.shortName} tutor.</h2><p>Practice ${lesson.title.toLowerCase()}. Your tutor guides you in English and helps you try one short ${course.shortName} phrase at a time.</p><p class="speaking-words"></p><p>Use a made-up name. Your microphone audio is sent to OpenAI during the session. This app does not save the conversation. AI feedback can make mistakes.</p><label class="speaking-consent"><input type="checkbox" id="speaking-consent"> I agree to use my microphone for this live AI conversation.</label><p id="speaking-signin-note" hidden class="speaking-signin-note"><span id="speaking-signin-message">Sign in to practice speaking with STAR, your AI tutor.</span> <a id="speaking-signin-link" href="../../#show-login-button">Sign in on Star Words home</a></p><div class="center-actions"><button class="control primary" id="speaking-start" hidden disabled>Start speaking</button><button class="control" id="speaking-mute" disabled aria-pressed="false">Mute microphone</button><button class="control" id="speaking-stop" disabled>End conversation</button><button class="control" id="speaking-exit">Finish for now</button></div><p id="speaking-save-status" role="status"></p><p id="speaking-status" class="status" role="status"></p><audio id="speaking-output" controls autoplay aria-label="AI tutor audio"></audio><div id="speaking-transcript" class="speaking-transcript" aria-label="Tutor captions"></div></section>`;
  if(assessment){
    root.querySelector('.eyebrow').textContent='UNOFFICIAL · '+course.shortName.toUpperCase()+' SPEAKING CHECK';
    root.querySelector('h2').textContent=course.shortName+' speaking check';
    root.querySelector('.speaking-panel > p').textContent='Have a short conversation with STAR, an AI interviewer. STAR asks follow-up questions and provides feedback automatically near the end. You can also select Get feedback after three replies. This experimental check is not validated and does not give an official ILR rating.';
    root.querySelector('.speaking-words').hidden=true;
  }
  const find = id => root.querySelector('#speaking-'+id);
  const start = find('start'), stop = find('stop'), mute = find('mute'), consent = find('consent'), output = find('output');
  const continueButton=root.ownerDocument.createElement('button');
  continueButton.id='speaking-continue';continueButton.className='control';continueButton.textContent='Continue tutor';continueButton.disabled=true;
  root.querySelector('.center-actions').append(continueButton);
  const feedbackButton=root.ownerDocument.createElement('button');
  feedbackButton.id='speaking-feedback';feedbackButton.className='control primary';feedbackButton.textContent='Get feedback (after 3 replies)';feedbackButton.hidden=!assessment;feedbackButton.disabled=true;
  root.querySelector('.center-actions').append(feedbackButton);
  if(!assessment)root.querySelector('.speaking-words').textContent = 'Your practiced words: '+(known.map(([,word])=>word).join(' · ') || 'Day '+day+' vocabulary');
  root.querySelector('h2').focus({preventScroll:true});
  let active = null, disposed = false, signedIn = false;
  const status = text => { if(!disposed) find('status').textContent = text; };
  // Checking existing sign-in is read-only; it never opens the microphone or a paid session.
  void Promise.resolve().then(()=>getToken()).then(token=>{
    if(disposed)return;
    signInState(token);
    if(configured&&supported&&!active)status(signedIn?'An optional conversation of up to five minutes. Microphone starts only after you agree and select Start speaking.':'Sign in above to practice speaking with STAR, your AI tutor.');
  }).catch(()=>{if(!disposed)signInState(null);});
  const supported = Boolean(environment.RTCPeerConnection && environment.navigator?.mediaDevices?.getUserMedia);
  const configured = Boolean(endpoint);
  function idle() {
    continueButton.disabled=!active?.connected||active.responding||active.playing||active.listening;
    feedbackButton.disabled=!assessment||!active?.connected||active.responding||active.playing||active.listening||active.feedbackRequested||active.turns<3;
    if(assessment&&active?.turns>=3)feedbackButton.textContent='Get feedback';
    if(assessment && active?.feedbackPending && !active.responding && !active.playing && !active.listening){ requestFeedback(active); return; }
    if(active && !active.responding && !active.playing && !active.listening)status(active.feedbackComplete?'Feedback is available in STAR’s captions below.':active.feedbackRequested?'STAR is preparing your unofficial feedback…':active.notice||(assessment?'Your turn. After three replies, select Get feedback.':'Your turn. Speak, or select Continue tutor for another prompt.'));
  }
  function requestFeedback(run) {
    if(!assessment || active!==run || !run.connected || run.feedbackRequested || run.channel.readyState!=='open') return;
    run.feedbackPending=false;run.feedbackRequested=true;run.responding=true;feedbackButton.disabled=true;continueButton.disabled=true;
    run.stream?.getAudioTracks().forEach(track=>track.enabled=false);
    status('STAR is preparing your unofficial feedback…');
    run.channel.send(JSON.stringify({type:'response.create',response:{instructions:'Conclude the practice check now. In English, give a tentative unofficial ILR-style range of 0, 0+, 1 or 2 only if supported by sufficient spontaneous evidence; otherwise say there is not enough evidence to estimate a level. Explain briefly what was demonstrated, one strength, and one specific skill to practice next. Do not invent responses or claim an official rating.'}}));
  }
  function signInState(token) {
    signedIn=Boolean(token);
    find('signin-message').textContent='Sign in to practice speaking with STAR, your AI tutor.';
    find('signin-note').hidden=signedIn;
    find('signin-link').hidden=signedIn;
    start.hidden=!signedIn;
    ready();
  }
  function ready() { start.disabled = !signedIn || !supported || !configured || !consent.checked || Boolean(active); }
  function cleanup(message) {
    const run=active; active=null;
    if(run?.connected && run.spokeAt && run.practiceSessionId){
      const saveStatus=find('save-status');saveStatus.textContent='Saving speaking practice to your account…';
      void saveSpeakingProgress({endpoint,token:run.token,sessionId:run.practiceSessionId,seconds:(Date.now()-run.spokeAt)/1000,fetcher:environment.fetch.bind(environment)})
        .then(()=>{saveStatus.textContent='Speaking practice saved to your account.';})
        .catch(error=>{saveStatus.textContent=error.message;});
    }else if(!assessment && run?.connected && run.spokeAt){find('save-status').textContent='Practice was not saved. Account tracking needs a backend update.';}
    if(run){clearTimeout(run.timer);clearTimeout(run.feedbackTimer);clearTimeout(run.feedbackDeadline);clearTimeout(run.connectTimer);run.abort.abort();run.stream?.getTracks().forEach(track=>track.stop());run.channel?.close();run.peer?.close();}
    output.pause();output.srcObject=null;stop.disabled=true;mute.disabled=true;mute.textContent='Mute microphone';mute.setAttribute('aria-pressed','false');
    continueButton.disabled=true;feedbackButton.disabled=true;
    ready();if(message)status(message);
  }
  consent.addEventListener('change',()=>{if(!consent.checked)cleanup('Microphone off.');ready();});
  start.addEventListener('click',async()=>{
    if(active||disposed||!signedIn||!consent.checked||!configured||!supported)return;
    const run={abort:new environment.AbortController(),responding:false,playing:false,listening:false,connected:false,turns:0,feedbackRequested:false};active=run;ready();stop.disabled=false;status('Checking sign-in…');
    try {
      const token=await getToken();if(active!==run)return;
      run.token=token;
      if(!token){signInState(null);throw new Error('Sign in on the Star Words home page, then return to practice.');}
      status('Allow microphone access to connect.');
      const stream=await environment.navigator.mediaDevices.getUserMedia({audio:true});
      if(active!==run){stream.getTracks().forEach(track=>track.stop());return;}
      run.stream=stream;run.peer=new environment.RTCPeerConnection();
      run.stream.getAudioTracks().forEach(track=>run.peer.addTrack(track,run.stream));
      run.peer.ontrack=event=>{if(active!==run)return;output.srcObject=event.streams[0] || new environment.MediaStream([event.track]);output.play().catch(()=>status('Press play on the audio controls to hear your tutor.'));};
      run.peer.onconnectionstatechange=()=>{if(active===run&&['failed','disconnected','closed'].includes(run.peer.connectionState))cleanup('Connection ended. You can try again.');};
      run.channel=run.peer.createDataChannel('oai-events');
      run.channel.onmessage=({data})=>{
        if(active!==run)return;
        let event;try{event=JSON.parse(data);}catch{return;}
        if(event.type==='session.created'){
          mute.disabled=false;status('Preparing your tutor…');
          run.timer=setTimeout(()=>cleanup(assessment?(run.feedbackComplete?'Speaking check ended. Your feedback is in the captions above.':'The session ended before feedback could be completed. Please try again.'):'Five-minute practice finished. Great speaking!'),300000);
          if(assessment){
            run.feedbackTimer=setTimeout(()=>{if(active!==run||run.feedbackRequested)return;run.feedbackPending=true;status('Wrapping up: STAR will give feedback after this turn.');idle();},210000);
            run.feedbackDeadline=setTimeout(()=>{
              if(active!==run||run.feedbackRequested||!run.connected)return;
              run.feedbackPending=true;
              run.stream?.getAudioTracks().forEach(track=>track.enabled=false);
              run.listening=false;
              if(run.playing){run.channel.send(JSON.stringify({type:'output_audio_buffer.clear'}));run.playing=false;}
              if(run.responding){run.channel.send(JSON.stringify({type:'response.cancel'}));}
              else idle();
            },240000);
          }
          const englishGuidance = 'Teaching language: English. Use English for all instructions, questions, explanations, encouragement and corrections. The learner cannot understand Korean yet. Explain one short Korean phrase in English, model it slowly, then ask in English for a repeat. Never ask a Korean-only question. Accept English replies and help turn them into simple Korean. Keep each turn to two short sentences and wait. Use only pretend personal details. Continue practicing for up to five minutes, unless the learner asks to stop. Do not end after a fixed number of replies. Finish feedback with one simple English question or invitation to repeat.';
          const koreanGrammar="Model grammatically correct, natural Korean sentences even for absolute beginners. Lesson vocabulary is a focus list, not an exhaustive list of allowed words. Add all necessary particles, conjugations and polite endings; explain new grammar briefly in English. Do not concatenate isolated vocabulary words as a sentence. For country of origin, model '저는 한국에서 왔어요' (I came from Korea), '저는 미국에서 왔어요' or '저는 벨기에에서 왔어요'. Explain that 에서 marks where someone came from. Never model '저 한국 왔어요' as the complete beginner sentence for this meaning. If the learner omits particles, gently model the full correct sentence and invite a repeat.";
          const grammarGuidance=course.id==='ja'?japaneseGrammar:course.id==='fr'?frenchGrammar:course.id==='es'?spanishGrammar:course.id==='zh'?mandarinGrammar:koreanGrammar;
          const teachingGuidance=course.id==='ja'?'Use English for explanations and directions. Explain one short Japanese phrase in plain English, model it naturally and slowly, then invite the learner in English to say the Japanese phrase. Never ask them to repeat the English meaning. Use pretend details, respect pacing and repetition requests, and wait for each reply.':course.id==='fr'?'Use English for explanations and directions. Explain unfamiliar grammar terms in plain English, model one short French phrase, then invite the learner in English to say the French phrase. Never ask them to repeat the English meaning. Use pretend details, respect pacing and repetition requests, and wait for each reply.':course.id==='es'?'Use English for all explanations and directions. Explain the meaning briefly, model one short Spanish phrase, and invite the learner in English to say the Spanish phrase. Never ask the learner to repeat the English meaning. Respect pacing and repetition requests, use pretend details, and wait for a reply.':course.id==='zh'?'Use English for explanations and directions. Explain the meaning briefly, model one short Mandarin phrase, and invite the learner in English to say the Mandarin phrase. Never ask the learner to repeat or translate the English meaning. Respect requests about pacing, repetition and explanations. Use pretend personal details and wait for each reply.':englishGuidance;
          const baseInstructions=typeof event.session?.instructions==='string'?event.session.instructions:'You are STAR, a friendly AI tutor teaching beginner '+course.shortName+'.';
          run.channel.send(JSON.stringify({type:'session.update',session:{type:'realtime',max_output_tokens:768,...(assessment?{}:{instructions:baseInstructions+'\n'+teachingGuidance+'\n'+grammarGuidance+'\nCurrent lesson: Day '+day+', '+lesson.title+'. Stay on this topic; focus on these words while adding necessary grammar and particles: '+words.map(([,word])=>word).join(', ')+'\nPracticed words: '+known.map(([,word])=>word).join(', ')})}}));
        }
        if(event.type==='session.updated' && !run.connected){
          clearTimeout(run.connectTimer);
          run.connected=true;run.responding=true;
          run.channel.send(JSON.stringify({type:'response.create',response:{instructions:assessment?(course.id==='ja'?'Briefly introduce yourself in English as STAR and explain this is an unofficial practice check. Then ask かんたんに自己紹介をしてください。 and wait. Do not supply an answer.':course.id==='fr'?'Briefly introduce yourself in English as STAR and explain this is an unofficial practice check. Then ask Présente-toi en quelques mots, s’il te plaît. and wait. Do not supply an answer.':course.id==='es'?'Briefly introduce yourself in English as STAR and explain this is an unofficial practice check. Then ask Preséntate brevemente, por favor. and wait. Do not supply an answer.':course.id==='zh'?'Briefly introduce yourself in English as STAR and say this is an unofficial practice check. Then ask 请简单介绍一下自己。 and wait. Do not add extra sentences.':'Briefly introduce yourself in English as STAR and say this is an unofficial practice check. Then ask 간단히 자기소개해 주세요. and wait. Do not add extra sentences.'):`Begin Day ${day}: ${lesson.title} in English. Introduce yourself as STAR, an AI tutor. Explain that ${first.ko} means ${first.en}, say it slowly, and ask in English for the learner to say the ${course.shortName} phrase. Never ask them to repeat the English meaning. Use two short sentences and wait for their reply.`}}));
          status('Your tutor is getting ready…');
        }
        if(event.type==='input_audio_buffer.speech_started'){
          if(run.connected)run.spokeAt??=Date.now();
          run.listening=true;run.notice='';continueButton.disabled=true;feedbackButton.disabled=true;status('Listening to you…');
        }
        if(event.type==='input_audio_buffer.speech_stopped'){
          run.listening=false;if(assessment)run.turns++;status('Your tutor is preparing a reply…');
        }
        if(event.type==='response.created'){
          run.responding=true;run.notice='';continueButton.disabled=true;feedbackButton.disabled=true;status('Your tutor is preparing a reply…');
        }
        if(event.type==='output_audio_buffer.started'){
          run.playing=true;continueButton.disabled=true;feedbackButton.disabled=true;status('Your tutor is speaking…');
        }
        if(event.type==='response.done'){
          run.responding=false;
          const outcome=event.response?.status;
          if(run.feedbackRequested && outcome==='completed')run.feedbackComplete=true;
          if(outcome==='failed'){cleanup('The tutor could not finish the reply. Please start again.');return;}
          if(outcome==='incomplete'){
            if(event.response?.status_details?.reason!=='max_output_tokens'){cleanup('The tutor could not complete that reply. Please start again.');return;}
            run.notice='The tutor reply was cut short. Select Continue tutor to try the next question.';
          }
          idle();
        }
        if(event.type==='output_audio_buffer.stopped'||event.type==='output_audio_buffer.cleared'){
          run.playing=false;idle();
        }
        if(event.type==='response.output_audio_transcript.done' && typeof event.transcript==='string'){
          const line=root.ownerDocument.createElement('p');line.textContent='STAR: '+event.transcript;find('transcript').append(line);line.scrollIntoView({block:'nearest'});
        }
        if(event.type==='error')cleanup('The tutor could not continue. Ended safely; please try again.');
      };
      run.channel.onclose=()=>{if(active===run)cleanup('Conversation ended.');};
      run.connectTimer=setTimeout(()=>cleanup('Connection timed out. Please try again.'),25000);
      const offer=await run.peer.createOffer();if(active!==run)return;
      await run.peer.setLocalDescription(offer);if(active!==run)return;
      status('Connecting to your tutor…');
      const response=await environment.fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({sdp:offer.sdp,day,...(assessment?{mode:'speaking_check'}:{}),...(course.id==='ko'?{}:{language:course.id}),counts:Object.fromEntries(words.map(([id])=>[id,Math.min(2,Math.max(0,Number(counts[id])||0))]))}),signal:run.abort.signal});
      if(active!==run)return;
      if(!response.ok){const messages={401:'Your sign-in expired. Sign in again on the home page.',403:'Speaking access was denied. Please sign in again or contact Star Words support.',429:'Today’s demo limit is reached. Try again tomorrow.',503:'The speaking tutor is not configured yet.'};throw new Error(messages[response.status]||'The tutor is unavailable. Please try again later.');}
      const answer=await response.json();if(active!==run)return;
      if(assessment && answer.mode!=='speaking_check')throw new Error('Speaking check is not available yet. Please try again later.');
      if(typeof answer.sdp!=='string')throw new Error('The tutor could not connect. Please try again.');
      run.practiceSessionId=answer.practiceSessionId;
      await run.peer.setRemoteDescription({type:'answer',sdp:answer.sdp});
    }catch(error){if(active===run)cleanup(error.name==='NotAllowedError'?'Microphone permission was declined. You can allow it and retry.':error.name==='NotFoundError'?'No microphone was found. Connect one and retry.':error.message||'Connection failed. Please try again.');}
  });
  continueButton.addEventListener('click',()=>{
    const run=active;if(!run?.connected||continueButton.disabled||run.channel.readyState!=='open')return;
    if(assessment && (run.feedbackPending||run.feedbackRequested))return;
    run.responding=true;run.notice='';continueButton.disabled=true;status('Asking your tutor to continue…');
    run.channel.send(JSON.stringify({type:'response.create',response:{instructions:assessment?'Continue the speaking check with a brief adaptive question based on what the learner actually said.':`Continue Day ${day}: ${lesson.title} from the conversation so far. If the last reply was cut short, briefly restate it. Use English to explain the next short ${course.shortName} phrase from this lesson, model it slowly, and ask in English for the learner to try it. Accept English replies. Use at most two short sentences, then wait.`}}));
  });
  feedbackButton.addEventListener('click',()=>{
    const run=active;if(!assessment||!run?.connected||feedbackButton.disabled)return;
    requestFeedback(run);
  });
  mute.addEventListener('click',()=>{if(!active?.stream)return;const muted=mute.getAttribute('aria-pressed')!=='true';active.stream.getAudioTracks().forEach(track=>track.enabled=!muted);mute.setAttribute('aria-pressed',String(muted));mute.textContent=muted?'Unmute microphone':'Mute microphone';status(muted?'Microphone muted.':'Microphone on.');});
  stop.addEventListener('click',()=>cleanup('Conversation ended. Your vocabulary progress is saved.'));
  find('exit').addEventListener('click',()=>{cleanup();onExit();});
  const hidden=()=>{if(environment.document.hidden)cleanup('Conversation ended because you left the page.');};
  const unload=()=>cleanup();
  environment.document.addEventListener('visibilitychange',hidden);environment.addEventListener('pagehide',unload);
  status(!configured?'Speaking practice is being set up. You can finish for now.':!supported?'Live speaking needs a browser with microphone and WebRTC support.':'An optional conversation of up to five minutes. Microphone starts only after you agree and select Start speaking.');ready();
  return ()=>{cleanup();disposed=true;environment.document.removeEventListener('visibilitychange',hidden);environment.removeEventListener('pagehide',unload);};
}




