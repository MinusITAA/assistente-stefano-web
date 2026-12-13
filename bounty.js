(()=>{
'use strict';
const course=[
 ['Base · Leggi il perimetro','Il perimetro (scope) indica quali sistemi e attività sono inclusi. Un dominio simile a quello elencato può appartenere a terzi.','Un servizio non compare nel regolamento. Come procedi?',['Chiedo conferma scritta e attendo','Lo considero incluso'],0],
 ['Base · Verifica i limiti','Le esclusioni (out of scope) possono riguardare anche una tecnica o un orario. Una ricompensa indicata non garantisce il pagamento.','Due regole sembrano in conflitto.',['Scelgo la più permissiva','Mi fermo e chiedo chiarimenti al programma'],1],
 ['Intermedio · Proteggi i dati','Se incontri informazioni personali, interrompi la verifica e usa il canale riservato. Conserva solo prove consentite e oscurate.','Quale allegato prepari?',['Un esempio sintetico privo di dati personali','Tutti i documenti originali'],0],
 ['Intermedio · Descrivi l’impatto','Distingui i fatti osservati dalle conseguenze ipotetiche. Indica cosa ti aspettavi e cosa è successo.','Hai visto un errore in un documento di prova. Cosa scrivi?',['Tutti i documenti sono esposti','Descrivo il singolo caso e i limiti della prova'],1],
 ['Avanzato · Gestisci la divulgazione','Il triage è la valutazione della segnalazione. La divulgazione pubblica segue le condizioni del programma anche dopo una correzione.','Il problema è stato corretto. Puoi pubblicare?',['Solo se il programma lo consente e ho le autorizzazioni richieste','Sempre'],0],
 ['Avanzato · Segui la pratica','Una segnalazione duplicata potrebbe non ricevere premi. Registra separatamente importi riconosciuti e pagamenti ricevuti.','Il gestore ha promesso 100 euro. Come li registri?',['Incassati','Premio assegnato'],1]
];
const states=['Bozza','Inviata','In valutazione','Duplicata','Chiusa senza premio','Premio assegnato','Pagata'];
const currencies=['EUR','USD','GBP'];
const policy={name:'Programma',source:'Fonte e data del regolamento',scope:'Sistemi espressamente inclusi',limits:'Esclusioni e attività vietate',terms:'Attività consentite, limiti e scadenze',channel:'Canale privato e regole di divulgazione'};
const italian=['Titolo','Componente interessato','Comportamento atteso','Osservazione verificata','Impatto e limiti','Prove oscurate e riferimenti','Suggerimento correttivo'];
const english=['Title','Affected component','Expected behavior','Observed behavior','Impact and limitations','Redacted evidence and references','Recommended remediation'];
const fields=Object.fromEntries(italian.flatMap((label,i)=>[['it'+i,label],['en'+i,english[i]]]));
const empty=()=>({version:1,step:0,programs:[],reports:[]});
function check(ok){if(!ok)throw Error('Dati incompleti o non validi.');}
function strings(item,keys){
 for(const k of Object.keys(keys))check(typeof item[k]==='string'&&item[k].trim()&&item[k].length<=1200);
}
function validate(db){
 check(Object.keys(db).every(k=>['version','step','programs','reports'].includes(k)));
 check(db?.version===1&&Number.isInteger(db.step)&&db.step>=0&&db.step<=course.length);
 check(Array.isArray(db.programs)&&Array.isArray(db.reports)&&db.programs.length<=100&&db.reports.length<=300);
 const names=new Set();
 for(const item of db.programs){
  check(Object.keys(item).every(k=>Object.hasOwn(policy,k)));
  strings(item,policy);
  check(item.name.length<=80&&!names.has(item.name.toLowerCase()));
  names.add(item.name.toLowerCase());
 }
 for(const r of db.reports){
  check(Object.keys(r).every(k=>Object.hasOwn(fields,k)||['program','status','currency','confirmed','cents'].includes(k)));
  check(Number.isInteger(r.program)&&!!db.programs[r.program]&&states.includes(r.status)&&currencies.includes(r.currency));
  check(Number.isInteger(r.cents)&&r.cents>=0&&r.cents<=10000000000&&((states.indexOf(r.status)>=5)===(r.cents>0)));
  check(r.confirmed===true);
  for(const k of Object.keys(fields))check(typeof r[k]==='string'&&r[k].length<=1200);
  check(r.it0.trim()||r.en0.trim());
 }
 return db;
}
function highlights(text){
 const topics=[
  ['Esclusioni e divieti',/out[- ]of[- ]scope|prohibited|not allowed|forbidden|excluded|esclus|vietat|fuori ambito|non consentit/i],
  ['Ambito da verificare',/in[- ]scope|eligible assets|authorized|ambito|autorizzat|perimetro|inclus/i],
  ['Limiti e condizioni',/rate limit|requests per|automated|restrictions|limit|automatic|richieste al|safe harbor/i],
  ['Riservatezza e invio',/disclos|confidential|reporting|privacy|divulg|riservat|segnalaz|dati personali/i],
  ['Premi e duplicati',/reward|bount|duplicate|payout|ricompens|premi|duplicat/i]
 ];
 const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 return topics.map(([title,pattern])=>[title,lines.filter(line=>pattern.test(line)).slice(0,3)]);
}
function totals(db){
 return currencies.map(currency=>{
  const items=db.reports.filter(r=>r.currency===currency);
  const sum=status=>items.filter(r=>r.status===status).reduce((n,r)=>n+r.cents,0);
  return {currency,due:sum('Premio assegnato'),paid:sum('Pagata')};
 });
}
function draft(r,lang){
 const labels=lang==='it'?italian:english;
 const missing=lang==='it'?'[Da completare]':'[To complete]';
 return [lang==='it'?'Segnalazione riservata':'Confidential security report',
 ...labels.map((label,i)=>label+'\n'+(r[lang+i].trim()||missing))].join('\n\n');
}
if(typeof document==='undefined'){module.exports={highlights,empty,validate,totals,draft,fields,policy};return;}
let db=empty();
const box=document.createElement('dialog');
box.id='bounty';
box.setAttribute('aria-label','Bug Bounty Assistant');
document.getElementById('app').append(box);
const tabs=['Riepilogo','Percorso','Programmi','Segnalazioni'];
const inputs=(labels)=>Object.entries(labels).map(([k,v])=>'<label>'+v+(k==='name'?'<input maxlength="80" name="name">':'<textarea rows="2" maxlength="1200" name="'+k+'"></textarea>')+'</label>').join('');
box.innerHTML=`
<style>
#bounty{width:min(900px,96vw);max-height:92dvh;background:var(--p);color:var(--t);border:1px solid var(--line);border-radius:20px;padding:clamp(12px,3vw,30px);overflow-wrap:anywhere}
#bounty::backdrop{background:#0009}
#bounty h2{margin:0;font-size:20px}
#bounty h3{color:var(--accent)}
#bounty nav,#bounty .actions{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
#bounty button{background:var(--p2);color:var(--t);padding:10px 14px}
#bounty button[aria-pressed=true],#bounty .main{background:var(--a);color:var(--reverse)}
#bounty button:disabled{opacity:.5;cursor:default}
#bounty label{display:block;margin:10px 0;font-weight:500}
#bounty :is(textarea,select,input:not([type=checkbox])){width:100%;display:block;margin-top:4px;min-height:42px}
#bounty textarea{resize:vertical}
#bounty .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px}
#bounty .tile,#bounty article{border-radius:14px;padding:14px;background:var(--p2)}
#bounty .tile strong{display:block;font-size:24px;color:var(--accent)}
#bounty article button{background:var(--p);border:1px solid var(--line)}
#bounty output{display:block;color:var(--accent);white-space:pre-wrap}
#bounty summary{cursor:pointer;padding:8px 0}
#bounty progress{width:100%}
</style>
<button id="bbExit" style="float:right">Chiudi</button><h2>Bug Bounty Assistant</h2>
<p>Organizza le segnalazioni in privato. Nessun invio automatico. Evita credenziali e dati personali.</p>
<nav>${tabs.map(t=>'<button>'+t+'</button>').join('')}</nav>
<section>
<div class="tiles" id="bbStats"></div>
<h3>Ricompense</h3><div id="bbMoney"></div>
<h3>Registro</h3><div id="bbList"></div>
<details open><summary>Conserva i dati sul tuo dispositivo</summary>
Le schede salvate restano in memoria fino al ricaricamento o all’uscita. Scarica l’archivio prima di uscire e conservalo in una cartella privata. Il file JSON è in chiaro.
<div class="actions"><button id="bbExport">Scarica archivio</button><button id="bbImport">Apri archivio</button><button id="bbReset">Azzera registro e percorso</button></div>
<input hidden style="display:none" type="file" id="bbFile" accept=".json">
</details><output id="bbNotice"></output></section>
<section hidden><h3 id="bbStep"></h3><progress aria-label="Lezioni completate" max="${course.length}"></progress>
<article id="bbQuiz"></article><output id="bbFeedback"></output>
<h3>Laboratorio protetto</h3><p>Prova le regole del diario, il recupero dei file e i permessi della posizione in scenari fittizi isolati.</p>
<button id="bbLab">Apri il laboratorio locale</button></section>
<section hidden><h3>Leggi il regolamento ufficiale</h3>
<p>“In scope” indica ciò che è incluso. “Out of scope” indica le esclusioni. “Safe harbor” descrive le tutele alle condizioni indicate. Se un limite è ambiguo, fermati e chiedi conferma scritta.</p>
<details><summary>Trova i punti chiave in italiano o inglese</summary>
<label>Incolla solo il testo pubblico del regolamento, una clausola per riga<textarea id="bbText" maxlength="30000"></textarea></label>
<button id="bbRead">Evidenzia le clausole</button>
<p>Ricerca indicativa per parole chiave. Mostra fino a tre righe per tema e può ignorare eccezioni. Verifica sempre l’originale. Nessuna autorizzazione viene dedotta.</p>
<output id="bbHints"></output></details>
<label>Programma da modificare<select id="bbChoose"></select></label>
<form id="bbPolicy">${inputs(policy)}
<button class="main">Salva programma</button> <button type="button" id="bbRemove">Elimina</button></form>
<output id="bbPolicyMsg"></output></section>
<section hidden><h3>Segnalazione riservata</h3>
<label>Pratica<select id="bbPick"></select></label>
<form id="bbReport">
<label>Programma<select name="program" required></select></label>
<article id="bbRules" style="white-space:pre-wrap"></article>
<label><input name="confirmed" type="checkbox" required> Ho verificato il regolamento aggiornato e l’autorizzazione per questo ambito.</label>
<p>Compila almeno un titolo. Scrivi i testi nelle lingue che vuoi esportare. I modelli mantengono separate le due versioni.</p>
<details open><summary>Italiano</summary>${inputs(Object.fromEntries(Object.entries(fields).filter(([k])=>k.startsWith('it'))))}</details>
<details><summary>Inglese</summary>${inputs(Object.fromEntries(Object.entries(fields).filter(([k])=>k.startsWith('en'))))}</details>
<div class="tiles"><label>Stato<select name="status">${states.map(v=>'<option>'+v+'</option>').join('')}</select></label>
<label>Importo<input name="amount" inputmode="decimal" placeholder="0,00"></label>
<label>Valuta<select name="currency">${currencies.map(v=>'<option>'+v+'</option>').join('')}</select></label></div>
<div class="actions"><button class="main">Salva pratica</button><button type="button" id="bbIT">Scarica IT</button><button type="button" id="bbEN">Scarica EN</button><button type="button" id="bbDelete">Elimina</button></div></form>
<output id="bbReportMsg"></output></section>`;
const el=id=>box.querySelector('#bb'+id);
const panels=[...box.querySelectorAll('section')],buttons=[...box.querySelectorAll('nav button')];
const policyForm=el('Policy'),form=el('Report'),f=form.elements;
function show(i){
 panels.forEach((s,j)=>{s.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j));});
 if(!i)dashboard();
 box.scrollTop=0;
}
buttons.forEach((b,i)=>b.onclick=()=>show(i));
document.getElementById('bountyOpen').onclick=()=>box.showModal();
el('Exit').onclick=()=>box.close();
el('Lab').onclick=()=>{box.close();document.dispatchEvent(new Event('stefano-lab-open'));};
function dashboard(){
 el('Stats').replaceChildren();
 for(const [label,value] of [['Lezioni',db.step+' / '+course.length],['Programmi',db.programs.length],['Pratiche',db.reports.length],['Bozze',db.reports.filter(r=>r.status==='Bozza').length]]){
  const card=document.createElement('div'),num=document.createElement('strong');
  card.className='tile';num.textContent=value;card.append(label,num);el('Stats').append(card);
 }
 el('Money').textContent='';
 for(const {currency,due,paid} of totals(db)){
  if(!due&&!paid)continue;
  const money=n=>(n/100).toLocaleString('it-IT',{style:'currency',currency});
  const line=document.createElement('p');
  line.textContent='Incassati '+money(paid)+' · Da ricevere '+money(due);
  el('Money').append(line);
 }
 if(!el('Money').textContent)el('Money').textContent='Nessun premio registrato.';
 el('List').replaceChildren();
 if(!db.reports.length){
  const start=document.createElement('button');
  start.textContent=db.programs.length?'Prepara la prima segnalazione':db.step<course.length?'Inizia o continua il percorso':'Aggiungi il primo programma';
  start.onclick=()=>show(db.programs.length?3:db.step<course.length?1:2);
  el('List').append(start);
 }
 db.reports.forEach((r,i)=>{
  const b=document.createElement('button');
  b.textContent=db.programs[r.program].name+' · '+(r.it0||r.en0)+' · '+r.status;
  b.onclick=()=>{if(selectReport(i))show(3);};
  el('List').append(b,document.createElement('br'));
 });
}
function teach(){
 const lesson=course[db.step];
 box.querySelector('progress').value=db.step;
 el('Step').textContent=lesson?lesson[0]:'Percorso completato';
 const quiz=el('Quiz');
 quiz.replaceChildren();
 if(!lesson){quiz.textContent='Hai completato le sei lezioni. Ora puoi organizzare il tuo primo programma.';return;}
 const [,text,question,options,correct]=lesson;
 const q=document.createElement('p');q.textContent=question;
 quiz.append(text,q);
 options.forEach((label,i)=>{
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{
   if(i!==correct){el('Feedback').textContent='Riprova. '+text;return;}
   db.step++;el('Feedback').textContent='Risposta corretta. '+text;teach();
  };
  quiz.append(b);
 });
}
function download(name,text){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:name.endsWith('json')?'application/json':'text/plain;charset=utf-8'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
el('Read').onclick=()=>{
 el('Hints').textContent=highlights(el('Text').value).map(([title,lines])=>
  title+'\n'+(lines.join('\n')||'Nessuna corrispondenza. Verifica manualmente.')).join('\n\n');
};
el('Text').oninput=()=>el('Hints').textContent='';
let current=-1,practice=-1,dirty=false,editing=false;
policyForm.oninput=()=>editing=true;
form.oninput=()=>dirty=true;
const discard=()=>confirm('Scartare le modifiche non salvate?');
function choices(select,first,items,index){
 select.replaceChildren(new Option(first,''),...items.map((v,i)=>new Option(v,String(i))));
 select.selectedIndex=index+1;
}
function rules(){
 const item=db.programs[f.program.value];
 el('Rules').textContent=item?Object.entries(policy).map(([k,label])=>label+' · '+item[k]).join('\n'):'Prima salva il regolamento nella sezione Programmi.';
 f.confirmed.checked=false;
}
f.program.onchange=rules;
function refresh(){
 choices(el('Choose'),'Nuovo programma',db.programs.map(p=>p.name),current);
 choices(el('Pick'),'Nuova pratica',db.reports.map(r=>r.it0||r.en0),practice);
 const selected=f.program.value;
 choices(f.program,'Seleziona programma',db.programs.map(p=>p.name),selected===''?-1:Number(selected));
 el('Delete').disabled=practice<0;
 el('Remove').disabled=current<0;
}
function selectReport(i){
 if(dirty&&!discard()){el('Pick').selectedIndex=practice+1;return false;}
 practice=i;dirty=false;form.reset();refresh();
 const r=db.reports[i];
 f.program.value=r?String(r.program):'';
 if(r){
  for(const key of Object.keys(fields))f[key].value=r[key];
  f.status.value=r.status;f.currency.value=r.currency;
  f.amount.value=r.cents?(r.cents/100).toFixed(2):'';
 }
 rules();el('ReportMsg').textContent='';
 return true;
}
el('Pick').onchange=()=>selectReport(el('Pick').selectedIndex-1);
el('Choose').onchange=()=>{
 if(editing&&!discard()){el('Choose').selectedIndex=current+1;return;}
 current=el('Choose').selectedIndex-1;editing=false;
 for(const k of Object.keys(policy))policyForm.elements[k].value=db.programs[current]?.[k]||'';
 el('Remove').disabled=current<0;
 el('PolicyMsg').textContent='';
};
policyForm.onsubmit=e=>{
 e.preventDefault();
 const item=Object.fromEntries([...new FormData(policyForm)].map(([k,v])=>[k,v.trim()]));
 const missing=Object.keys(policy).filter(k=>!item[k]);
 if(missing.length){el('PolicyMsg').textContent='Da chiarire nel regolamento · '+missing.map(k=>policy[k]).join(', ');return;}
 const index=current<0?db.programs.length:current;
 const programs=db.programs.slice();programs[index]=item;
 try{validate({...db,programs});}catch{el('PolicyMsg').textContent='Usa un nome diverso. Massimo 100 programmi.';return;}
 db.programs=programs;current=index;editing=false;refresh();rules();
 el('PolicyMsg').textContent='Programma salvato nella scheda. Ricontrolla le regole prima di ogni segnalazione.';
};
el('Remove').onclick=()=>{
 if(db.reports.some(r=>r.program===current)){el('PolicyMsg').textContent='Programma collegato a pratiche. Spostale o eliminale prima.';return;}
 if(dirty){el('PolicyMsg').textContent='Salva prima la pratica in modifica.';return;}
 if(current<0||!confirm('Eliminare il programma?'))return;
 db.programs.splice(current,1);
 for(const r of db.reports)if(r.program>current)r.program--;
 editing=false;current=-1;policyForm.reset();el('PolicyMsg').textContent='';selectReport(practice);
};
function save(){
 if(editing){el('ReportMsg').textContent='Salva prima le modifiche al regolamento e verifica di nuovo l’ambito.';return false;}
 if(!form.reportValidity())return false;
 const r=Object.fromEntries(Object.keys(fields).map(k=>[k,f[k].value.trim()]));
 if(!r.it0&&!r.en0){el('ReportMsg').textContent='Inserisci il titolo in italiano o in inglese.';return false;}
 const amount=f.amount.value.trim().replace(',','.')||'0';
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(amount)){el('ReportMsg').textContent='Indica un importo positivo con al massimo due decimali.';return false;}
 Object.assign(r,{confirmed:f.confirmed.checked,program:Number(f.program.value),status:f.status.value,currency:f.currency.value,cents:Math.round(Number(amount)*100)});
 const i=practice<0?db.reports.length:practice;
 const reports=db.reports.slice();reports[i]=r;
 try{validate({...db,reports});}catch{
  el('ReportMsg').textContent='Inserisci un importo solo per Premio assegnato o Pagata. Massimo 300 pratiche e 100 milioni per premio.';return false;
 }
 db.reports=reports;practice=i;dirty=false;refresh();
 el('ReportMsg').textContent='Pratica salvata in questa scheda. Nessun invio effettuato.';
 return true;
}
form.onsubmit=e=>{e.preventDefault();save();};
for(const lang of ['it','en'])el(lang.toUpperCase()).onclick=()=>{
 if(!f[lang+'0'].value.trim()){el('ReportMsg').textContent='Compila il titolo nella lingua scelta.';return;}
 if(save())download('segnalazione-'+lang+'.txt',draft(db.reports[practice],lang));
};
el('Delete').onclick=()=>{
 if(practice<0||!confirm('Eliminare questa pratica?'))return;
 db.reports.splice(practice,1);dirty=false;selectReport(-1);
};
el('Export').onclick=()=>{
 if(editing||dirty){el('Notice').textContent='Salva prima le modifiche nelle rispettive sezioni.';return;}
 download('registro-stefano.json',JSON.stringify(db));
 el('Notice').textContent='Archivio preparato. Conservalo in una cartella privata.';
};
function replace(next){
 if((db.programs.length||db.step||dirty||editing)&&!confirm('Sostituire tutti i dati e i progressi della scheda?'))return;
 el('Text').value='';el('Hints').textContent='';
 db=next;current=-1;editing=dirty=false;policyForm.reset();selectReport(-1);
 for(const id of ['Feedback','PolicyMsg','Notice'])el(id).textContent='';
 teach();show(0);
}
el('Reset').onclick=()=>replace(empty());
el('Import').onclick=()=>el('File').click();
el('File').onchange=async()=>{
 const file=el('File').files[0];el('File').value='';
 if(!file)return;
 try{
  check(file.size<=40*1024*1024);
  const next=validate(JSON.parse(await file.text()));
  replace(next);
 }catch{el('Notice').textContent='Archivio non valido o superiore a 40 MiB. Registro invariato.';}
};
refresh();rules();teach();show(0);
})();
