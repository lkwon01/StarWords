import {course} from './course.js';
import {mountActivityReport} from './activity-report.js';
import {stages} from './content.js';
import {masteryTotal} from './progress.js';
import {loadAccountProgress} from './account-progress.js';

export async function mountDashboard(root,{endpoint,getToken,progress,fetcher}){
  root.innerHTML=`<section class="progress-dashboard"><span class="eyebrow">YOUR LEARNING JOURNEY</span><h2 tabindex="-1">${course.shortName} · My progress</h2><p>Speaking practice is saved to your signed-in account. Listening counts and stars below are from this device.</p><p>Practice records show participation, not a pronunciation score.</p><p id="account-status" role="status">Loading account progress…</p><div class="progress-summary" aria-live="polite"></div><div class="progress-days"></div><section class="activity-report"></section><div class="center-actions"><button class="control" data-action="dashboard">Refresh progress</button><button class="control primary" data-action="home">Back to flight academy</button></div></section>`;
  root.querySelector('h2').focus({preventScroll:true});
  const status=root.querySelector('#account-status'),summary=root.querySelector('.progress-summary'),days=root.querySelector('.progress-days');
  function render(records,loaded){
    days.replaceChildren();
    for(let i=0;i<course.speakingDays;i++){
      const stage=stages[i],record=records.find(row=>row.day===i+1);
      const card=root.ownerDocument.createElement('article');card.className='progress-day';
      const heading=root.ownerDocument.createElement('h3');heading.textContent=`Day ${i+1} · ${stage.title}`;
      const listening=root.ownerDocument.createElement('p');listening.textContent=`Listening on this device: ${masteryTotal(progress.mastery[i],i)} / ${stage.ids.length*2} recognitions · ${progress.stars[i]} / 3 stars`;
      const speaking=root.ownerDocument.createElement('p');speaking.textContent=loaded?(record?.sessions?`Speaking: Practiced · ${record.sessions} session${record.sessions===1?'':'s'} · ${formatTime(record.seconds)}`:'Speaking: Not practiced yet'):'Speaking: Account progress unavailable';
      const last=root.ownerDocument.createElement('p');last.textContent=record?.lastPracticedAt?`Last practiced: ${new Date(record.lastPracticedAt).toLocaleString()}`:'';
      const practice=root.ownerDocument.createElement('button');practice.className='control';practice.dataset.stage=String(i);practice.dataset.practice='true';practice.textContent='Practice this day';
      card.append(heading,listening,speaking,last,practice);days.append(card);
    }
    summary.textContent=loaded?`${records.filter(row=>row.sessions>0).length} of ${course.speakingDays} days practiced speaking · ${records.reduce((n,r)=>n+r.sessions,0)} sessions · ${formatTime(records.reduce((n,r)=>n+r.seconds,0))}`:'';
  }
  render([],false);
  try{
    const data=await loadAccountProgress({endpoint,getToken,fetcher});
    // A later navigation may have replaced the dashboard.
    if(root.querySelector('#account-status')!==status)return;
    render(data.days||[],true);status.textContent='Speaking progress loaded from your account.';
    mountActivityReport(root.querySelector('.activity-report'),{endpoint,getToken,fetcher});
  }catch(error){if(root.querySelector('#account-status')===status)status.textContent=error.message;}
}
export function formatTime(seconds){
  const total=Math.max(0,Math.floor(Number(seconds)||0));
  return `${Math.floor(total/60)}m ${total%60}s`;
}
