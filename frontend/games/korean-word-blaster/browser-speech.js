// Browser speech synthesis is used only for the Mandarin listening course.
export function mandarinVoice(voices){
  return voices.find(v=>/^zh[-_]CN$/i.test(v.lang))||voices.find(v=>/^zh(?:[-_](?:TW|SG|Hans|Hant)(?:-|$))?$|^cmn(?:-|$)/i.test(v.lang));
}
export class BrowserSpeech{
  constructor(environment=globalThis){this.environment=environment;this.revision=0;this.lastError='';}
  stop(){this.revision++;this.cancelWait?.();this.finish?.(false);this.environment.speechSynthesis?.cancel();}
  async voice(){
    const synth=this.environment.speechSynthesis;
    let selected=mandarinVoice(synth.getVoices());if(selected)return selected;
    return new Promise(resolve=>{
      const done=value=>{clearTimeout(timer);synth.removeEventListener('voiceschanged',changed);this.cancelWait=null;resolve(value);};
      const changed=()=>{selected=mandarinVoice(synth.getVoices());if(selected)done(selected);};
      const timer=setTimeout(()=>done(null),3000);this.cancelWait=()=>done(null);synth.addEventListener('voiceschanged',changed);changed();
    });
  }
  async sequence(entries){
    this.stop();const revision=this.revision,synth=this.environment.speechSynthesis;this.lastError='';
    if(!synth||!this.environment.SpeechSynthesisUtterance){this.lastError='This browser does not support Mandarin listening audio. Try a browser with a Mandarin speech voice.';return false;}
    const voice=await this.voice();if(revision!==this.revision)return false;
    if(!voice){this.lastError='No Mandarin voice is available. Add a Mandarin Chinese speech voice in your device settings, then tap the speaker to retry.';return false;}
    for(const entry of entries){
      if(revision!==this.revision)return false;
      if(!entry.text){this.lastError='This sound is unavailable. Please try again.';return false;}
      const ok=await new Promise(resolve=>{
        const utterance=new this.environment.SpeechSynthesisUtterance(entry.text);utterance.lang=entry.language;utterance.rate=entry.language==='zh-CN'?.82:.95;
        if(entry.language==='zh-CN')utterance.voice=voice;
        else utterance.voice=synth.getVoices().find(v=>v.lang==='en-US')||synth.getVoices().find(v=>/^en(?:-|$)/i.test(v.lang))||null;
        let settled=false;const done=ok=>{if(settled)return;settled=true;clearTimeout(timer);utterance.onend=null;utterance.onerror=null;this.finish=null;resolve(ok);};
        const timer=setTimeout(()=>{synth.cancel();done(false);},30000);this.finish=done;
        utterance.onend=()=>done(true);utterance.onerror=()=>done(false);synth.speak(utterance);
      });
      if(!ok||revision!==this.revision){if(revision===this.revision)this.lastError='Speech audio could not play. Tap the speaker to try again.';return false;}
    }
    return true;
  }
}
