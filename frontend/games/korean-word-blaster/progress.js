import {course} from './course.js';
import {shopItems,stages} from './content.js';
export const STORAGE_KEY=course.storageKey;
export const freshProgress=()=>({version:3,unlocked:0,stars:stages.map(()=>0),mastery:stages.map(()=>({})),coins:0,xp:0,owned:['silver'],equipped:{ship:'silver',trail:'default',buddy:'none'},sound:true,motion:true,labels:false});
const bounded=(value,max)=>Number.isSafeInteger(value)?Math.max(0,Math.min(max,value)):0;
export const levelFor=xp=>1+Math.floor(bounded(xp,1000000)/150);
export function readProgress(storage){
  try{
    const saved=JSON.parse(storage.getItem(STORAGE_KEY)) || (course.id==='ko'?JSON.parse(storage.getItem('korean-word-blaster:v2')):null);
    if(!saved||![2,3].includes(saved.version)){
      const old=course.id==='ko'?JSON.parse(storage.getItem('korean-word-blaster:v1')):null;
      return {...freshProgress(),sound:old?.sound!==false,motion:old?.motion!==false};
    }
    const owned=[...new Set(['silver',...(Array.isArray(saved.owned)?saved.owned.filter(id=>shopItems.some(item=>item.id===id)):[])])];
    const equipped={...freshProgress().equipped};
    for(const kind of ['ship','trail','buddy']){
      const id=saved.equipped?.[kind];
      if(owned.includes(id)&&shopItems.some(item=>item.id===id&&item.kind===kind))equipped[kind]=id;
    }
    const mastery=stages.map((stage,i)=>Object.fromEntries(stage.ids.map(id=>[id,saved.version===3?bounded(saved.mastery?.[i]?.[id],2):0]).filter(([,count])=>count>0)));
    let unlocked=0;while(unlocked<stages.length-1&&stages[unlocked].ids.every(id=>mastery[unlocked][id]===2))unlocked++;
    return {...freshProgress(),mastery,unlocked,stars:stages.map((_,i)=>saved.version===3?bounded(saved.stars?.[i],3):0),coins:bounded(saved.coins,1000000),xp:bounded(saved.xp,1000000),owned,equipped,sound:saved.sound!==false,motion:saved.motion!==false,labels:saved.labels===true};
  }catch{return freshProgress();}
}
export function writeProgress(storage,progress){try{storage.setItem(STORAGE_KEY,JSON.stringify(progress));return true;}catch{return false;}}
export function earn(progress,coins,xp){return {...progress,coins:Math.min(1000000,progress.coins+bounded(coins,1000)),xp:Math.min(1000000,progress.xp+bounded(xp,1000))};}
export function completeMission(progress,stage,stars,practice=false){
  const result=earn(progress,30,50);
  if(practice)return result;
  if(stage>progress.unlocked||!dayMastered(progress.mastery[stage],stage))return progress;
  return {...result,unlocked:Math.max(progress.unlocked,Math.min(stages.length-1,stage+1)),stars:progress.stars.map((best,i)=>i===stage?Math.max(best,stars):best)};
}
export function purchase(progress,id){
  const item=shopItems.find(item=>item.id===id);
  if(!item)return {progress,status:'invalid'};
  const owned=progress.owned.includes(id);
  if(!owned&&levelFor(progress.xp)<item.level)return {progress,status:'needLevel'};
  if(!owned&&progress.coins<item.price)return {progress,status:'needCoins'};
  return {status:owned?'equipped':'bought',progress:{...progress,coins:progress.coins-(owned?0:item.price),owned:owned?[...progress.owned]:[...progress.owned,id],equipped:{...progress.equipped,[item.kind]:id}}};
}

// Only an independent first-try recognition counts toward the day unlock.
export const dayMastered=(counts,stage)=>stages[stage].ids.every(id=>(counts?.[id]||0)>=2);
export const masteryTotal=(counts,stage)=>stages[stage].ids.reduce((sum,id)=>sum+Math.min(2,counts?.[id]||0),0);
export function recognize(counts,id,firstTry){return {...counts,[id]:Math.min(2,(counts[id]||0)+Number(firstTry))};}
export function roundQueue(stage,counts){
  const ids=stages[stage].ids;
  const queue=ids.filter(id=>(counts[id]||0)<2);
  if(stage>0)queue.push(...stages[stage-1].ids.slice(0,2));
  return queue.length?queue:[...ids];
}
export function repeatNeeded(queue,index,counts,stage){
  const id=queue[index];
  if(stages[stage].ids.includes(id)&&(counts[id]||0)<2){
    // Keep another picture between repeated appearances whenever possible.
    if(index===queue.length-1)queue.push(stages[stage].ids.find(other=>other!==id));
    queue.push(id);
  }
}
