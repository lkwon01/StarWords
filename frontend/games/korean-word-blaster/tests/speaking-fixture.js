import {mountSpeakingDemo} from '../speaking.js';
class Element {
  constructor(){this.listeners={};this.attributes={};this.children=[];this.checked=false;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  removeEventListener(type){delete this.listeners[type];}
  dispatch(type){return this.listeners[type]?.();}
  setAttribute(k,v){this.attributes[k]=v;}
  getAttribute(k){return this.attributes[k];}
  append(node){this.children.push(node);}
  focus(){}
  scrollIntoView(){}
  pause(){}
  play(){return Promise.resolve();}
}
export function fixture(options={}){
  const nodes=new Map();const find=selector=>{if(!nodes.has(selector))nodes.set(selector,new Element());return nodes.get(selector);};
  const root={querySelector:find,ownerDocument:{createElement:()=>new Element()}};
  const track={enabled:true,stopped:false,stop(){this.stopped=true;}};
  const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
  const peers=[];const requests=[];let fetchCalls=0;let request;
  class Peer {
    constructor(){peers.push(this);this.messages=[];this.channel=new Element();this.channel.readyState='open';this.channel.send=data=>{this.sent=JSON.parse(data);this.messages.push(this.sent);if(this.sent.type==='session.update')this.channel.onmessage({data:JSON.stringify({type:'session.updated'})});};this.channel.close=()=>{this.channel.onclose?.();};}
    addTrack(){}
    createDataChannel(){return this.channel;}
    async createOffer(){return {sdp:'v=0\r\n'};}
    async setLocalDescription(){}
    async setRemoteDescription(){this.channel.onmessage({data:JSON.stringify({type:'session.created'})});}
    close(){this.closed=true;}
  }
  const environment={AbortController,RTCPeerConnection:Peer,navigator:{mediaDevices:{getUserMedia:options.getUserMedia||(async()=>stream)}},document:new Element(),addEventListener(){},removeEventListener(){},fetch:async(url,init)=>{request=JSON.parse(init.body);requests.push({url,body:request});fetchCalls++;return {ok:true,json:async()=>({sdp:'answer',practiceSessionId:options.practiceSessionId,...(options.ackCheck?{mode:'speaking_check'}:{})})};}};
  const dispose=mountSpeakingDemo(root,{counts:options.counts||{hello:2,name:1},day:options.day,endpoint:options.endpoint??'https://example.test/speaking/session',assessment:!!options.assessment,getToken:options.getToken||(async()=>'token'),onExit(){},environment});
  const get=id=>['continue','feedback'].includes(id)?find('.center-actions').children.find(node=>node.id==='speaking-'+id):find('#speaking-'+id);
  const start=async()=>{await new Promise(resolve=>setImmediate(resolve));get('consent').checked=true;await get('consent').dispatch('change');await get('start').dispatch('click');};
  return {get,track,peers,start,dispose,requests,request:()=>request,fetchCalls:()=>fetchCalls};
}
