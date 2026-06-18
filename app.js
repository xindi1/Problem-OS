const STORAGE_KEY='problem_os_v1_entries';
const THEME_KEY='problem_os_theme';

const domains={
 pain:{label:'Pain',signal:'Intensity',icon:'!',color:'#fee2e2',prompts:['Pain is acute','Manual work','High frustration','Urgent need','Costly delay']},
 frequency:{label:'Frequency',signal:'Recurrence',icon:'↻',color:'#dbeafe',prompts:['Daily problem','Weekly problem','Recurring workflow','Always happens','Seasonal spike']},
 spend:{label:'Spend',signal:'Budget',icon:'$',color:'#dcfce7',prompts:['Already spending','Existing software','Consultants','Manual labor cost','Budget owner']},
 audience:{label:'Audience',signal:'Who',icon:'◌',color:'#ffedd5',prompts:['Who feels this most?','Buyer','User','Segment','Industry']},
 evidence:{label:'Evidence',signal:'Proof',icon:'◉',color:'#ede9fe',prompts:['Customer quote','Observed behavior','Search result','Complaint','Repeated request']},
 fit:{label:'Fit',signal:'Advantage',icon:'◆',color:'#fce7f3',prompts:['Why me?','Domain knowledge','Existing tool','Network advantage','Founder fit']}
};

let entries=loadEntries();let activeDate=todayKey();

function todayKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function parseKey(k){return new Date(`${k}T12:00:00`)}
function shiftDate(k,delta){const d=parseKey(k);d.setDate(d.getDate()+delta);return todayKey(d)}
function timeText(iso){return new Date(iso).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false})}
function dateLabel(k){if(k===todayKey())return'Today';return parseKey(k).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})}
function fullDateLabel(k){return parseKey(k).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric',year:'numeric'})}
function greetingText(){const h=new Date().getHours();if(h<12)return'Good morning, Rob.';if(h<17)return'Good afternoon, Rob.';return'Good evening, Rob.'}
function loadEntries(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||[]}catch{return[]}}
function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(entries))}
function getEntries(domain,key=activeDate){return entries.filter(e=>e.date===key&&(!domain||e.domain===domain))}
function esc(s=''){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function setText(id,v){const el=document.getElementById(id);if(el)el.textContent=v}

function init(){
 const saved=localStorage.getItem(THEME_KEY);if(saved==='dark')document.documentElement.classList.add('dark');
 document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
 document.querySelectorAll('.quick-form').forEach(f=>f.addEventListener('submit',handleSubmit));
 document.getElementById('themeBtn')?.addEventListener('click',toggleTheme);
 document.querySelectorAll('.date-pill').forEach(p=>{const [prev,next]=p.querySelectorAll('button');prev?.addEventListener('click',()=>changeDate(-1));next?.addEventListener('click',()=>changeDate(1));});
 document.querySelectorAll('.type-option').forEach(b=>b.addEventListener('click',()=>selectCaptureType(b.dataset.type)));
 document.getElementById('exportBtn')?.addEventListener('click',exportData);
 document.getElementById('importFile')?.addEventListener('change',importData);
 document.getElementById('clearBtn')?.addEventListener('click',clearAll);
 renderChips();render();
}

function switchView(id){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.getElementById(id)?.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===id));window.scrollTo({top:0,behavior:'smooth'})}
function changeDate(d){activeDate=shiftDate(activeDate,d);render()}
function selectCaptureType(t){document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('active',b.dataset.type===t));const h=document.getElementById('captureType');if(h)h.value=t}

function handleSubmit(e){
 e.preventDefault();
 const form=e.currentTarget;
 const domain=form.dataset.domain==='capture'?form.querySelector('input[name="domain"]')?.value:form.dataset.domain;
 const ta=form.querySelector('textarea');
 const text=ta?.value.trim();
 if(!domain||!domains[domain])return;
 if(!text){ta.focus();return}
 entries.unshift({id:uid(),domain,text,meta:{},date:activeDate,createdAt:new Date().toISOString()});
 persist();form.reset();if(form.dataset.domain==='capture')selectCaptureType(domain);render();
}
function uid(){return crypto&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(16).slice(2)}`}
function getDomainScore(domain,key=activeDate){return Math.min(100,getEntries(domain,key).length*20)}
function render(){renderDates();renderDashboard();renderDomainEntries();renderMetrics()}
function renderDates(){setText('todayDate',fullDateLabel(activeDate));document.querySelectorAll('.date-pill span').forEach(s=>s.textContent=dateLabel(activeDate))}
function renderMetrics(){Object.keys(domains).forEach(d=>{const n=getEntries(d).length;setText(`${d}Metric`,`${n} entr${n===1?'y':'ies'}`);setText(`${d}Sub`,n?`${n} captured today`:'Not logged');setText(`${d}Score`,getDomainScore(d))})}
function renderDashboard(){
 setText('greeting',greetingText());
 const wrap=document.getElementById('domainCards');
 if(wrap)wrap.innerHTML=Object.keys(domains).map(k=>{const d=domains[k],n=getEntries(k).length,s=getDomainScore(k),meta=n?`${n} entr${n===1?'y':'ies'} · ${dateLabel(activeDate)}`:'Not logged';return `<article class="summary-row" onclick="switchView('${k}')"><div class="summary-icon" style="background:${d.color}">${d.icon}</div><div><div class="summary-title">${d.label}</div><div class="summary-meta">${meta}</div></div><div class="summary-score">${s}<div class="small muted">/100</div></div><div class="chev">›</div></article>`}).join('');
 const day=getEntries();setText('entryCount',`${day.length} ${day.length===1?'entry':'entries'}`);
 const list=document.getElementById('todayEntries');if(list){list.classList.toggle('empty',!day.length);list.innerHTML=day.length?day.map(entryHtml).join(''):'No problem evidence yet.'}
 renderWeekBars();
}
function renderWeekBars(){
 const wrap=document.getElementById('weekBars');if(!wrap)return;
 const now=parseKey(activeDate);const days=[];
 for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);const key=todayKey(d);const completed=Object.keys(domains).filter(x=>entries.some(e=>e.date===key&&e.domain===x)).length;days.push({key,completed})}
 wrap.innerHTML=days.map(day=>`<div class="bar-wrap"><div class="bar" style="height:${Math.max(6,day.completed/6*78)}px"></div><span>${dateLabel(day.key).split(' ')[0]}</span></div>`).join('');
 setText('trendLabel',days.at(-1).completed>=3?'Opportunity signal':'Building signal')
}
function renderDomainEntries(){document.querySelectorAll('.domain-view').forEach(v=>{const d=v.dataset.domain,t=v.querySelector('.domain-entries');if(!t)return;const items=getEntries(d).slice(0,50);t.innerHTML=items.length?items.map(entryHtml).join(''):`<div class="empty-card muted">No ${domains[d].label.toLowerCase()} entries for ${dateLabel(activeDate).toLowerCase()}.</div>`})}
function entryHtml(e){const title=domains[e.domain]?.label||e.domain;return `<article class="entry"><div class="entry-top"><span>${title}</span><span>${e.date===todayKey()?timeText(e.createdAt):dateLabel(e.date)}</span></div><div class="entry-main">${esc(e.text)}</div><div class="entry-actions"><button class="delete" type="button" onclick="deleteEntry('${e.id}')">Delete</button></div></article>`}
function deleteEntry(id){entries=entries.filter(e=>e.id!==id);persist();render()}
function renderChips(){document.querySelectorAll('.chips').forEach(w=>{const d=w.dataset.target;w.innerHTML=domains[d].prompts.map(p=>`<button type="button">${p}</button>`).join('');w.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>fillPrompt(d,b.textContent)))})}
function fillPrompt(d,text){const v=document.querySelector(`.domain-view[data-domain="${d}"]`)||document.getElementById('capture');const ta=v?.querySelector('textarea');if(!ta)return;ta.value=ta.value?`${ta.value}\n${text}`:text;if(v.id==='capture')selectCaptureType(d);ta.focus()}
function toggleTheme(){document.documentElement.classList.toggle('dark');localStorage.setItem(THEME_KEY,document.documentElement.classList.contains('dark')?'dark':'light')}
function exportData(){const blob=new Blob([JSON.stringify({app:'Problem OS',version:1,exportedAt:new Date().toISOString(),entries},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`problem-os-export-${todayKey()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(r.result);if(Array.isArray(data.entries)){entries=[...data.entries,...entries];persist();render();alert('Import complete.')}else alert('Import file did not contain entries.')}catch{alert('Could not import JSON.')}};r.readAsText(f);ev.target.value=''}
function clearAll(){if(confirm('Clear all Problem OS entries on this device?')){entries=[];persist();render()}}
window.deleteEntry=deleteEntry;window.switchView=switchView;init();
