(function(){
'use strict';
const lessons=[
 ['Messaggi ingannevoli','Un messaggio può imitare la banca. Se mette fretta, fermati. Apri tu l’app ufficiale per verificare la richiesta.','«Conto bloccato, clicca subito». Cosa fai?', ['Seguo il collegamento','Controllo dall’app della banca'],1],
 ['Accessi sicuri','Usa una password diversa per ogni servizio e un gestore per custodirla. Attiva il secondo fattore, una conferma aggiuntiva che solo tu puoi dare.','Ricevi una richiesta di accesso che non hai iniziato.', ['La rifiuto e controllo il mio account','La approvo per farla sparire'],0],
 ['Aggiornamenti','Gli aggiornamenti correggono difetti che possono esporre i dati. Attiva quelli automatici nelle impostazioni del dispositivo.','Una pubblicità offre un aggiornamento urgente.', ['Scarico dalla pubblicità','Verifico nelle impostazioni'],1],
 ['Copie di sicurezza','Una copia separata protegge i tuoi file anche se il computer si rompe. Conservane una scollegata e prova periodicamente il recupero.','Come verifichi la copia?', ['Ripristino un documento in una cartella di prova','Controllo solo la data'],0]
];
const checks=[
 ['Il secondo fattore è attivo?', 'Alta','Attiva la conferma in due passaggi e conserva i codici di recupero in un posto sicuro.'],
 ['Gli aggiornamenti di sicurezza sono installati?', 'Alta','Controlla gli aggiornamenti nelle impostazioni e installa le correzioni ufficiali.'],
 ['Hai provato a recuperare una copia separata?', 'Media','Ripristina un file di prova senza sovrascrivere gli originali.']
];
const rules=[
 [/\b(?:password|api_?key|token|secret)\s*[:=]\s*["'`][^"'\x60]+["'`]/i,'Alta','Possibile segreto nel codice','Sposta il valore in un archivio protetto e sostituiscilo se era reale.'],
 [/\.innerHTML\s*=(?!=)|document\.write\s*\(/,'Media','Inserimento di HTML','Per mostrare testo usa textContent. Verifica la provenienza dei dati.'],
 [/\beval\s*\(|\bnew\s+Function\s*\(/,'Alta','Esecuzione dinamica','Sostituisci le istruzioni dinamiche con operazioni predefinite.'],
 [/console\.\w+\(.*(?:password|token|secret)/i,'Media','Possibili dati sensibili nei registri','Elimina i dati riservati dai messaggi di diagnostica.']
];
function audit(code){
 if(typeof code!=='string'||!code.trim()||code.length>100000) throw Error('Usa da 1 a 100.000 caratteri.');
 const findings=[];
 code.split(/\r\n?|\n/).forEach((line,i)=>{
  for(const [pattern,level,title,fix] of rules)
   if(pattern.test(line)) findings.push([level,'Riga '+(i+1)+' · '+title,fix]);
 });
 return findings;
}
function assess(values){
 if(values.length!==checks.length||values.some(v=>!['si','no','incerto'].includes(v))) throw Error('Rispondi a tutte le domande.');
 return checks.flatMap(([label,level,fix],i)=>values[i]==='si'?[]:[[values[i]==='no'?level:'Da verificare',label,fix]]);
}
function report(scope,method,rows){
 const count=rows.filter(r=>r[0]==='Alta').length;
 return ['STEFANO  /  RAPPORTO DI SICUREZZA',new Date().toLocaleString('it-IT'), 'Ambito autorizzato · '+scope,method,
 'Rilievi · '+rows.length+'   |   Priorità alta · '+count,
 ...rows.slice(0,100).map(([level,title,fix],i)=>(i+1)+'. '+level+' — '+title+'\nAzione consigliata · '+fix),
 rows.length>100?'Sono mostrati i primi 100 rilievi. Ripeti dopo le correzioni.':'',
 'Limiti · Verifica indicativa, con possibili omissioni e falsi positivi. Anche in assenza di rilievi la sicurezza non è garantita.',
 'Passo successivo · Conferma i risultati, affronta prima le priorità alte e ripeti la verifica.'].filter(Boolean).join('\n\n');
}
if(typeof document==='undefined'){module.exports={audit,assess,report};return;}
const dialog=document.createElement('dialog');
dialog.id='cyber';
dialog.setAttribute('aria-label','Cybersecurity Agent');
document.getElementById('app').append(dialog);
const names=['Cybersecurity Academy','AI Tutor','Security Lab','Security Analyst','Code Auditor','Report Center'];
dialog.innerHTML=`
<style>
#cyber{width:min(820px,94vw);max-height:90dvh;box-sizing:border-box;background:#101b30;color:#f3f7ff;border:1px solid #426080;border-radius:20px;padding:clamp(14px,3vw,30px);line-height:1.55}
#cyber::backdrop{background:#02091acc}
#cyber nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px;margin:18px 0}
#cyber button{width:auto;margin:2px;padding:10px;border-radius:10px;background:#233754;color:white;cursor:pointer}
#cyber button:hover,#cyber [aria-pressed=true]{background:#78e4cd;color:#09233a}
#cyber section{background:#192943;padding:18px;border-radius:14px}
#cyber section[hidden]{display:none}
#cyber h3{margin:0 0 10px;color:#88ecd9}
#cyber label,#cyber textarea,#cyber select{display:block;width:100%;margin:12px 0;box-sizing:border-box}
#cyber input[type=checkbox]{width:auto}
#cyber pre,#cyber output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px;font:inherit}
#cyber progress{width:100%;accent-color:#78e4cd}
</style>
<button style="float:right" id="exit">Chiudi</button><strong>Cybersecurity Agent</strong>
<nav>${names.map(n=>'<button>'+n+'</button>').join('')}</nav>
<section><h3 id="step"></h3><progress max="4"></progress><p id="lesson"></p><strong id="quiz"></strong><div id="options"></div><output id="feedback"></output><button id="restart">Ricomincia</button></section>
<section><h3>Chiedi a Stefano</h3>
<label>Argomento<select id="topic">${lessons.map(l=>'<option>'+l[0]+'</option>').join('')}</select></label>
<label>Domanda<select id="question"><option>Spiegamelo con una similitudine</option><option>Fammi un esempio quotidiano</option><option>Quali errori posso evitare?</option></select></label>
<p>Invio al servizio AI solo le due scelte. Verifica sempre i consigli.</p><button id="ask">Chiedi al tutor</button><output id="answer"></output></section>
<section><h3>Laboratorio isolato · Permessi dei documenti</h3>
<p>In questo archivio immaginario solo il proprietario può leggere il diario. Tutti possono leggere gli avvisi. Scegli una regola e prova tre accessi simulati senza rete.</p>
<select aria-label="Regola" id="policy"><option>Tutti leggono tutto</option><option>Solo il proprietario legge il diario, avvisi pubblici</option><option>Nessuno legge nulla</option></select>
<button id="run">Prova la regola</button><output id="result"></output></section>
<section><h3>Valuta le protezioni</h3><p>Autovalutazione guidata, senza collegarsi al sistema. Scegli un nome di fantasia.</p>
<label>Dispositivo o account<input id="scope" maxlength="60" placeholder="PC di casa"></label>
${checks.map(([q])=>'<label>'+q+'<select><option value="">Scegli…</option><option value="si">Sì</option><option value="no">No</option><option value="incerto">Non lo so</option></select></label>').join('')}
<label><input type="checkbox" id="allow"> Ho l’autorizzazione esplicita a valutare questo sistema.</label>
<button id="evaluate">Crea la valutazione</button><output id="status"></output></section>
<section><h3>Controlla codice JavaScript</h3>
<p>Il testo rimane nella scheda e non viene eseguito. Rimuovi i dati riservati. Incolla il codice oppure collega prima l’esecutore Windows nel menu e indica un file della cartella consentita.</p>
<label>Codice<textarea id="source" rows="5" maxlength="100000" spellcheck="false"></textarea></label>
<label>File Windows<input id="path" placeholder="esempio.js"></label>
<label><input type="checkbox" id="permit"> Ho l’autorizzazione esplicita a controllare questo codice.</label>
<button id="paste">Controlla il testo</button><button id="read">Leggi e controlla il file</button><output id="notice"></output></section>
<section><h3>Ultimo rapporto della sessione</h3><button id="save" hidden>Scarica rapporto (.txt)</button><pre id="report">Completa una valutazione o un controllo del codice.</pre></section>`;
const get=id=>dialog.querySelector('#'+id);
const tabs=[...dialog.querySelectorAll('nav button')];
const panels=[...dialog.querySelectorAll('section')];
function show(index){
 tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));panels[i].hidden=i!==index;});
 dialog.scrollTop=0;
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
show(0);
document.getElementById('cyberOpen').onclick=()=>dialog.showModal();
get('exit').onclick=()=>dialog.close();
function teach(i){
 const done=i===lessons.length;
 const [title,body,q,options,correct]=lessons[i]||['Percorso completato','Ora prova il laboratorio sui permessi.','',[]];
 get('step').textContent=done?title:(i+1)+' di 4 · '+title;
 dialog.querySelector('progress').value=i;
 get('lesson').textContent=body;
 get('quiz').textContent=q;
 get('restart').hidden=!done;
 get('topic').selectedIndex=Math.min(i,3);
 get('options').replaceChildren();
 options.forEach((label,j)=>{
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>{
   get('feedback').textContent=j===correct?'Risposta corretta!':'Riprova. '+body;
   if(j===correct){localStorage.setItem('cyber.step',i+1);teach(i+1);}
  };
  get('options').append(button);
 });
}
get('restart').onclick=()=>{localStorage.removeItem('cyber.step');get('feedback').textContent='';teach(0);};
const saved=Number(localStorage.getItem("cyber.step"));
teach(Number.isInteger(saved)&&saved>=0&&saved<=4?saved:0);
get('ask').onclick=async()=>{
 const topic=get('topic').selectedIndex,question=get('question').selectedIndex;
 get('ask').disabled=true;
 get('answer').textContent='Stefano sta preparando la risposta…';
 try{
  const {answer}=await api('cyber_tutor',{topic,question},{signal:AbortSignal.timeout(45000)});
  if(!answer)throw Error();
  get('answer').textContent=lessons[topic][0]+' · '+answer;
 }catch{get('answer').textContent='Tutor AI non disponibile. Ripasso locale · '+lessons[topic][1];}
 finally{get('ask').disabled=false;}
};
let lab;
get('run').onclick=async()=>{
 const rule=['true','publicDoc || owner','false'][get('policy').selectedIndex];
 get('run').disabled=true;
 try{
  lab??=new StefanoLab(panels[2]);
  const code=`const test=require('node:test'),assert=require('node:assert/strict');
   const read=(publicDoc,owner)=>${rule};
   test('Diario privato',()=>assert.equal(read(false,false),false));
   test('Avviso pubblico',()=>assert.equal(read(true,false),true));
   test('Proprietario',()=>assert.equal(read(false,true),true));`;
  const r=await lab.test({'test.js':code},'test.js');
  if(r.total!==3)throw Error();
  get('result').textContent=r.tests.map(t=>t.name+' · '+(t.passed?'corretto':'da correggere')).join('\n')+
   (r.passed?'\nOttimo! Ogni persona ha solo i permessi necessari.':'\nRiprova. Proteggi il diario lasciando accessibili gli avvisi.');
 }catch{get('result').textContent='Prova interrotta. Ricarica il laboratorio.';}
 finally{get('run').disabled=false;}
};
function publish(...args){
 get('report').textContent=report(...args);
 get('save').hidden=false;
 show(5);
}
get('scope').oninput=()=>get('allow').checked=false;
get('evaluate').onclick=()=>{
 const scope=get('scope').value.trim();
 if(!scope||!get('allow').checked){get('status').textContent='Indica il sistema e conferma l’autorizzazione.';return;}
 try{
  const rows=assess([...panels[3].querySelectorAll('select')].map(s=>s.value));
  publish(scope,'Autovalutazione dichiarata · secondo fattore, aggiornamenti, recupero dati. Nessuna scansione.',rows);
  get('status').textContent='';
  get('allow').checked=false;
 }catch(e){get('status').textContent=e.message;}
};
panels[4].oninput=e=>{if(e.target!==get('permit'))get('permit').checked=false;};
async function review(file){
 const notice=get('notice');
 if(!get('permit').checked){notice.textContent='Conferma prima l’autorizzazione.';return;}
 get('permit').checked=false;
 notice.textContent='';
 get('read').disabled=get('paste').disabled=true;
 try{
  let code=get('source').value,scope='Testo incollato';
  if(file){
   const path=get('path').value.trim();
   if(!executorSession||!/^[-\w.]+\.c?js$/i.test(path)){notice.textContent='Collega l’esecutore e indica un nome .js o .cjs senza cartelle.';return;}
   const {result}=await localExecutor('/execute',{action:{tool:'files.read',path}});
   code=result.content;
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
   if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==result.sha256)throw Error();
   scope=path+' · SHA-256 '+result.sha256;
  }
  if(!code.trim()||code.length>100000){notice.textContent='Usa da 1 a 100.000 caratteri.';return;}
  publish(scope,'Controllo statico per riga · segreti, HTML, esecuzione dinamica e registri.',audit(code));
  if(!file)get('source').value='';
 }catch{notice.textContent='Lettura non riuscita o contenuto filtrato. Controlla il file e il collegamento.';}
 finally{get('read').disabled=get('paste').disabled=false;}
}
get('paste').onclick=()=>review(false);
get('read').onclick=()=>review(true);
get('save').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([get('report').textContent],{type:'text/plain;charset=utf-8'}));
 link.download='rapporto-sicurezza.txt';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
})();
