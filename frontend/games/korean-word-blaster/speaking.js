// Private, opt-in live voice demo. No audio or transcripts are saved by this app.
export function mountSpeakingDemo(root, {counts, endpoint, getToken, onExit, environment = globalThis}) {
  const words = [['hello','안녕하세요'],['me','저'],['name','이름'],['usa','미국'],['korea','한국'],['came','왔어요'],['belgium','벨기에']];
  const known = words.filter(([id]) => Number(counts[id]) >= 2);
  root.innerHTML = `<section class="solo-panel speaking-panel"><span class="eyebrow">GREETINGS &amp; NAMES · LIVE AI DEMO</span><h2 tabindex="-1">Meet your Korean tutor.</h2><p>Say hello, introduce a practice name, and talk about a country. The AI tutor listens and responds to you.</p><p class="speaking-words"></p><p>Use a made-up name. Your microphone audio is sent to OpenAI during the session. This app does not save the conversation. AI feedback can make mistakes.</p><label class="speaking-consent"><input type="checkbox" id="speaking-consent"> I agree to use my microphone for this live AI conversation.</label><div class="center-actions"><button class="control primary" id="speaking-start">Start speaking</button><button class="control" id="speaking-mute" disabled aria-pressed="false">Mute microphone</button><button class="control" id="speaking-stop" disabled>End conversation</button><button class="control" id="speaking-exit">Finish for now</button></div><p id="speaking-status" class="status" role="status"></p><audio id="speaking-output" controls autoplay aria-label="AI tutor audio"></audio><div id="speaking-transcript" class="speaking-transcript" aria-label="Tutor captions"></div></section>`;
  const find = id => root.querySelector('#speaking-'+id);
  const start = find('start'), stop = find('stop'), mute = find('mute'), consent = find('consent'), output = find('output');
  root.querySelector('.speaking-words').textContent = 'Your practiced words: '+(known.map(([,word])=>word).join(' · ') || 'Day 1 vocabulary');
  root.querySelector('h2').focus({preventScroll:true});
  let active = null, disposed = false;
  const status = text => { if(!disposed) find('status').textContent = text; };
  const supported = Boolean(environment.RTCPeerConnection && environment.navigator?.mediaDevices?.getUserMedia);
  const configured = Boolean(endpoint);
  function ready() { start.disabled = !supported || !configured || !consent.checked || Boolean(active); }
  function cleanup(message) {
    const run=active; active=null;
    if(run){clearTimeout(run.timer);clearTimeout(run.connectTimer);run.abort.abort();run.stream?.getTracks().forEach(track=>track.stop());run.channel?.close();run.peer?.close();}
    output.pause();output.srcObject=null;stop.disabled=true;mute.disabled=true;mute.textContent='Mute microphone';mute.setAttribute('aria-pressed','false');
    ready();if(message)status(message);
  }
  consent.addEventListener('change',()=>{if(!consent.checked)cleanup('Microphone off.');ready();});
  start.addEventListener('click',async()=>{
    if(active||disposed||!consent.checked||!configured||!supported)return;
    const run={abort:new environment.AbortController()};active=run;ready();stop.disabled=false;status('Checking sign-in…');
    try {
      const token=await getToken();if(active!==run)return;
      if(!token)throw new Error('Sign in on the Star Words home page, then return to practice.');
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
          clearTimeout(run.connectTimer);mute.disabled=false;status('Connected. Say hello to your tutor.');
          run.timer=setTimeout(()=>cleanup('Demo finished. Great speaking practice!'),120000);
          run.channel.send(JSON.stringify({type:'response.create',response:{instructions:'Begin the Greetings & Names demo now. Introduce yourself as STAR, an AI tutor, then greet the learner in Korean and wait for their reply.'}}));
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
      const response=await environment.fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({sdp:offer.sdp,counts:Object.fromEntries(words.map(([id])=>[id,Math.min(2,Math.max(0,Number(counts[id])||0))]))}),signal:run.abort.signal});
      if(active!==run)return;
      if(!response.ok){const messages={401:'Your sign-in expired. Sign in again on the home page.',403:'This private demo is not enabled for your account yet.',429:'Today’s demo limit is reached. Try again tomorrow.',503:'The speaking tutor is not configured yet.'};throw new Error(messages[response.status]||'The tutor is unavailable. Please try again later.');}
      const answer=await response.json();if(active!==run)return;
      if(typeof answer.sdp!=='string')throw new Error('The tutor could not connect. Please try again.');
      await run.peer.setRemoteDescription({type:'answer',sdp:answer.sdp});
    }catch(error){if(active===run)cleanup(error.name==='NotAllowedError'?'Microphone permission was declined. You can allow it and retry.':error.name==='NotFoundError'?'No microphone was found. Connect one and retry.':error.message||'Connection failed. Please try again.');}
  });
  mute.addEventListener('click',()=>{if(!active?.stream)return;const muted=mute.getAttribute('aria-pressed')!=='true';active.stream.getAudioTracks().forEach(track=>track.enabled=!muted);mute.setAttribute('aria-pressed',String(muted));mute.textContent=muted?'Unmute microphone':'Mute microphone';status(muted?'Microphone muted.':'Microphone on.');});
  stop.addEventListener('click',()=>cleanup('Conversation ended. Your vocabulary progress is saved.'));
  find('exit').addEventListener('click',()=>{cleanup();onExit();});
  const hidden=()=>{if(environment.document.hidden)cleanup('Conversation ended because you left the page.');};
  const unload=()=>cleanup();
  environment.document.addEventListener('visibilitychange',hidden);environment.addEventListener('pagehide',unload);
  status(!configured?'Speaking practice is being set up. You can finish for now.':!supported?'Live speaking needs a browser with microphone and WebRTC support.':'A short, optional conversation. Microphone starts only after you agree and select Start speaking.');ready();
  return ()=>{cleanup();disposed=true;environment.document.removeEventListener('visibilitychange',hidden);environment.removeEventListener('pagehide',unload);};
}
