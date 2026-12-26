import {course,mandarinExamples,spanishExamples,frenchExamples,japaneseExamples} from './course.js';
import {items,directions,shopItems} from './content.js';
import {BrowserSpeech} from './browser-speech.js';
const clips=import.meta.glob('./assets/audio/**/*.{wav,mp3}',{eager:true,query:'?url',import:'default'});
export class GameAudio{
  constructor(enabled){this.enabled=enabled;this.revision=0;this.current=null;this.context=null;this.speech=course.id!=='ko'?new BrowserSpeech(globalThis,course.languageTag):null;this.lastError='';}
  unlock(){try{this.context||=new(window.AudioContext||window.webkitAudioContext)();this.context.resume().catch(()=>{});}catch{}}
  stop(){this.speech?.stop();this.revision++;if(this.current){this.current.pause();this.finish?.(false);}}
  setEnabled(value){this.enabled=value;if(!value)this.stop();}
  async sequence(entries){
    this.stop();const revision=this.revision;
    if(!this.enabled)return false;
    for(const entry of entries){
      if(revision!==this.revision)return false;
      const path=course.id!=='ko'&&entry.startsWith('en/')?course.id+'-en/'+entry.slice(3):entry;
      const url=clips['./assets/audio/'+path+'.mp3']||clips['./assets/audio/'+path+'.wav'];
      let ok;
      if(url)ok=await this.clip(url);
      else if(this.speech){
        const [language,id]=entry.split('/');
        const examples=course.id==='ja'?japaneseExamples:course.id==='fr'?frenchExamples:course.id==='es'?spanishExamples:mandarinExamples;
        const text=language===course.id?(id.startsWith('example-')?examples[Number(id.slice(8))]?.text:items[id]?.ko):id.startsWith('meaning-')?items[id.slice(8)]?.meaning:id.startsWith('shop-')?shopItems.find(item=>item.id===id.slice(5))?.name:directions[id];
        ok=await this.speech.sequence([{text,language:language===course.id?course.languageTag:'en-US'}]);this.lastError=this.speech.lastError;
      }else ok=false;
      if(!ok||revision!==this.revision)return false;
    }
    return true;
  }
  clip(url){
    if(!url)return Promise.resolve(false);
    return new Promise(resolve=>{
      const audio=new Audio(url);this.current=audio;let settled=false;
      const done=ok=>{if(settled)return;settled=true;clearTimeout(timer);audio.pause();audio.onended=null;audio.onerror=null;if(this.current===audio){this.current=null;this.finish=null;}resolve(ok);};
      const timer=setTimeout(()=>done(false),30000);
      this.finish=done;audio.onended=()=>done(true);audio.onerror=()=>done(false);
      audio.play().catch(()=>done(false));
    });
  }
  effect(kind='laser'){
    if(!this.enabled||!this.context)return;
    const ctx=this.context,oscillator=ctx.createOscillator(),gain=ctx.createGain();
    oscillator.connect(gain);gain.connect(ctx.destination);oscillator.type=kind==='wrong'?'triangle':kind==='laser'?'triangle':'sine';
    oscillator.frequency.setValueAtTime(kind==='wrong'?220:kind==='laser'?1000:660,ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(kind==='wrong'?90:kind==='laser'?130:1100,ctx.currentTime+.2);
    gain.gain.setValueAtTime(.055,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.25);
    oscillator.start();oscillator.stop(ctx.currentTime+.26);
  }
}


