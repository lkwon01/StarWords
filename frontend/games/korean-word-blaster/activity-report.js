import {course} from './course.js';
import {stages} from './content.js';
import {loadActivities} from './account-progress.js';

export function dateRange(from,to){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to))throw new Error('Choose a start and end date.');
  const start=new Date(from+'T00:00:00'),end=new Date(to+'T00:00:00');
  end.setDate(end.getDate()+1);
  const calendarDays=(Date.parse(to)-Date.parse(from))/86400000+1;
  if(!Number.isFinite(+start)||!Number.isFinite(+end)||end<=start||calendarDays>92)throw new Error('Choose an ordered date range of up to 92 days.');
  return {from:start.toISOString(),to:end.toISOString()};
}
export function groupActivities(activities){
  const days=new Map();
  for(const activity of activities){
    const date=new Date(activity.occurredAt).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
    if(!days.has(date))days.set(date,{date,activities:[],seconds:0,speaking:0,listening:0});
    const group=days.get(date);group.activities.push(activity);group.seconds+=activity.seconds;
    group[activity.kind==='speaking'?'speaking':'listening']++;
  }
  return [...days.values()];
}
const topic=activity=>`Day ${activity.day} · ${stages[activity.day-1]?.title||course.shortName+' practice'}`;
const duration=seconds=>`${Math.floor(seconds/60)}m ${seconds%60}s`;
export function activitiesCSV(activities){
  const rows=[['Language','Date and time (local)','Activity','Lesson','Duration (seconds)','Recognitions','Listening stars']];
  for(const a of activities)rows.push([course.shortName,new Date(a.occurredAt).toLocaleString(),a.kind==='speaking'?'Speaking practice':'Listening mission completed',topic(a),a.seconds,a.recognitions??'',a.stars??'']);
  return '\ufeff'+rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
}
export function mountActivityReport(root,options){
  const doc=root.ownerDocument;
  root.innerHTML=`<h3>${course.shortName} · Daily activity report</h3><p>Completed listening missions and speaking practice, saved to your account from this update onward. Dates use this device’s time zone. Session time includes pauses.</p><form class="activity-filters"><label>From <input name="from" type="date" required></label><label>Through <input name="to" type="date" required></label><button class="control primary" type="submit">Load report</button><button class="control" type="button" id="activity-download" disabled>Download CSV</button></form><p class="activity-status" role="status"></p><div class="activity-days"></div>`;
  const form=root.querySelector('form'),from=form.elements.from,to=form.elements.to,download=root.querySelector('#activity-download'),status=root.querySelector('.activity-status'),list=root.querySelector('.activity-days');
  const isoLocal=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const today=new Date(),first=new Date();first.setDate(first.getDate()-29);from.value=isoLocal(first);to.value=isoLocal(today);
  let rows=[],run=0;
  const current=()=>root.isConnected;
  async function load(){
    const id=++run;download.disabled=true;rows=[];list.replaceChildren();status.textContent='Loading activity history…';
    try{
      const range=dateRange(from.value,to.value);
      const data=await loadActivities({...options,...range,isCurrent:()=>id===run&&current()});
      if(!data||id!==run||!current())return;
      rows=data;download.disabled=!rows.length;
      status.textContent=rows.length?`${rows.length} activities · ${duration(rows.reduce((n,a)=>n+a.seconds,0))} in this date range.`:'No recorded activities in this date range. Earlier activities are not reconstructed.';
      for(const group of groupActivities(rows)){
        const section=doc.createElement('section'),heading=doc.createElement('h4'),totals=doc.createElement('p');
        heading.textContent=group.date;totals.textContent=`${group.speaking} speaking · ${group.listening} listening · ${duration(group.seconds)} total`;
        section.append(heading,totals);
        const table=doc.createElement('table');table.className='activity-table';
        const caption=doc.createElement('caption');caption.textContent='Activities for '+group.date;table.append(caption);
        const head=doc.createElement('thead'),header=doc.createElement('tr');
        for(const label of ['Time','Activity','Lesson','Duration','Result']){const th=doc.createElement('th');th.scope='col';th.textContent=label;header.append(th);}head.append(header);table.append(head);
        const body=doc.createElement('tbody');
        for(const a of group.activities){const tr=doc.createElement('tr');for(const value of [new Date(a.occurredAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}),a.kind==='speaking'?'Speaking practice':'Listening mission completed',topic(a),duration(a.seconds),a.kind==='speaking'?'Practiced':`${a.recognitions} recognitions · ${a.stars}/3 stars`]){const td=doc.createElement('td');td.textContent=value;tr.append(td);}body.append(tr);}table.append(body);
        const scroll=doc.createElement('div');scroll.className='activity-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Activities for '+group.date);scroll.append(table);section.append(scroll);list.append(section);
      }
    }catch(error){if(id===run&&current())status.textContent=error.message;}
  }
  form.addEventListener('submit',event=>{event.preventDefault();void load();});
  form.addEventListener('change',()=>{run++;rows=[];download.disabled=true;list.replaceChildren();status.textContent='Select Load report to view the chosen dates.';});
  download.addEventListener('click',()=>{
    if(!rows.length)return;
    const url=URL.createObjectURL(new Blob([activitiesCSV(rows)],{type:'text/csv;charset=utf-8'}));
    const link=doc.createElement('a');link.href=url;link.download=`starwords-${course.id}-activities-${from.value}-to-${to.value}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  void load();
}
