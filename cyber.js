(function(){
'use strict';
const lessons=[
 ['Messaggi ingannevoli','Un messaggio può imitare la banca. Se mette fretta, fermati. Apri tu l’app ufficiale per verificare la richiesta.','«Conto bloccato, clicca subito». Cosa fai?', ['Seguo il collegamento','Controllo dall’app della banca'],1],
 ['Accessi sicuri','Usa una password diversa per ogni servizio e un gestore per custodirla. Attiva il secondo fattore, una conferma aggiuntiva che solo tu puoi dare.','Ricevi una richiesta di accesso che non hai iniziato.', ['La rifiuto e controllo il mio account','La approvo per farla sparire'],0],
 ['Aggiornamenti','Gli aggiornamenti correggono difetti che possono esporre i dati. Attiva quelli automatici nelle impostazioni del dispositivo.','Una pubblicità offre un aggiornamento urgente.', ['Scarico dalla pubblicità','Verifico nelle impostazioni'],1],
 ['Copie di sicurezza','Una copia separata protegge i tuoi file anche se il computer si rompe. Conservane una scollegata e prova periodicamente il recupero.','Come verifichi la copia?', ['Ripristino un documento in una cartella di prova','Controllo solo la data'],0],
 ['Privacy delle app','Ogni permesso apre una porta ai tuoi dati. Per esempio, una mappa può usare la posizione solo mentre la consulti. Revoca dalle impostazioni i permessi inutili.','Una calcolatrice chiede la rubrica.',['Nego il permesso','Concedo tutto'],0],
 ['Condivisione dei file','Un link pubblico può essere inoltrato. Per un documento personale scegli i destinatari per nome, limita i permessi e revocali a lavoro finito.','Un collega deve soltanto leggere il documento.',['Link pubblico modificabile','Invito personale in sola lettura'],1],
 ['Dispositivi smarriti','Imposta un blocco automatico e conserva separatamente i dati di recupero. In caso di perdita usa il servizio ufficiale del produttore da un dispositivo fidato.','Perdi il telefono aziendale.',['Avviso subito il referente e richiedo il blocco','Aspetto la prossima settimana'],0],
 ['Recupero di un account','Se sospetti un accesso estraneo, apri direttamente il servizio da un dispositivo fidato. Cambia la password, chiudi le sessioni sconosciute e verifica i recapiti di recupero.','Hai già cambiato la password. Cosa controlli ora?',['Solo la foto del profilo','Dispositivi collegati e recapiti di recupero'],1]
];
const localAnswers=[
 ['Un logo è come una divisa. Può essere copiato, quindi verifica chi ti contatta tramite un canale che conosci.', 'Ricevi un SMS su un pacco fermo. Apri direttamente l’app del corriere e controlla i tuoi ordini.', 'Evita di usare il numero nel messaggio sospetto. Cerca il contatto su una ricevuta o nell’app ufficiale.'],
 ['La password è una chiave. Il secondo fattore è una seconda serratura indipendente.', 'Se sul telefono compare una richiesta mentre non stai entrando nel servizio, rifiutala e controlla gli accessi recenti.', 'Non comunicare codici temporanei al telefono. Un operatore che li chiede potrebbe impersonare il servizio.'],
 ['Aggiornare è come riparare una serratura difettosa prima che si rompa.', 'Apri le impostazioni del telefono, cerca “Aggiornamento software” e programma il riavvio quando puoi interrompere il lavoro.', 'Evita di rimandare per settimane o di installare programmi proposti da annunci. Usa i canali ufficiali.'],
 ['Una copia separata è come una seconda chiave conservata fuori casa. Se perdi la prima puoi ancora entrare.', 'Salva le foto su un disco separato, apri una copia di prova e scollega il disco in sicurezza.', 'Non affidarti solo alla sincronizzazione. Una cancellazione può propagarsi a tutti i dispositivi.'],
 ['I permessi sono come le chiavi delle stanze. Consegna solo quelle necessarie per il lavoro da svolgere.', 'Una mappa ti guida durante il viaggio. Scegli la posizione solo durante l’uso e controlla il permesso nelle impostazioni.', 'Evita di accettare ogni richiesta automaticamente. Se un permesso sembra estraneo alla funzione, negalo e verifica.'],
 ['Un link pubblico è come un avviso in bacheca. Un invito personale è una lettera indirizzata a una persona precisa.', 'Per mostrare una fattura a un consulente, verifica il suo indirizzo e concedi solo la lettura. Rimuovi poi l’accesso.', 'Controlla anche i permessi della cartella superiore. Il documento può ereditare una condivisione più ampia.'],
 ['Il blocco automatico è come una porta che si richiude quando esci. Riduce il tempo in cui qualcuno può entrare.', 'Se perdi il telefono, usa da un dispositivo fidato la funzione ufficiale per contrassegnarlo come smarrito e contatta il gestore della SIM.', 'Evita i link ricevuti da chi dice di aver ritrovato il telefono. Non comunicare il codice di sblocco.'],
 ['Cambiare la serratura non fa uscire chi è già dentro. Per questo occorre anche chiudere le sessioni estranee.', 'Se trovi un accesso sconosciuto, entra dal sito ufficiale su un dispositivo fidato. Cambia la password e controlla i recapiti di recupero.', 'Evita servizi di recupero offerti da sconosciuti. Usa la procedura ufficiale e cambia le password riutilizzate altrove.']
];
const checks=[
 ['Il secondo fattore è attivo?', 'Alta','Attiva la conferma in due passaggi e conserva i codici di recupero in un posto sicuro.'],
 ['Gli aggiornamenti di sicurezza sono installati?', 'Alta','Controlla gli aggiornamenti nelle impostazioni e installa le correzioni ufficiali.'],
 ['Hai provato a recuperare una copia separata?', 'Media','Ripristina un file di prova senza sovrascrivere gli originali.'],
 ['I permessi delle app sono limitati al necessario?', 'Media','Revoca gli accessi inutili a posizione, microfono e contatti.'],
 ['I documenti riservati sono accessibili solo ai destinatari previsti?', 'Alta','Rimuovi i collegamenti pubblici e controlla i destinatari.'],
 ['È attivo il blocco automatico dello schermo?', 'Media','Imposta un codice personale e un intervallo breve di blocco.']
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
 if(!Array.isArray(values)||values.length!==checks.length||values.some(v=>!['si','no','incerto','na'].includes(v))) throw Error('Rispondi a tutte le domande.');
 if(values.every(v=>v==='na')) throw Error('Scegli almeno una voce applicabile.');
 return checks.flatMap(([label,level,fix],i)=>['si','na'].includes(values[i])?[]:[[values[i]==='no'?level:'Da verificare',label,fix]]);
}
function report(scope,method,rows){
 const count=rows.filter(r=>r[0]==='Alta').length;
 return ['STEFANO  /  RAPPORTO DI SICUREZZA',new Date().toLocaleString('it-IT'), 'Ambito autorizzato · '+scope,method,
 'Rilievi · '+rows.length+'   |   Priorità alta · '+count,
 ...[...rows].sort((a,b)=>['Alta','Media','Da verificare'].indexOf(a[0])-['Alta','Media','Da verificare'].indexOf(b[0])).slice(0,100).map(([level,title,fix],i)=>(i+1)+'. '+level+' — '+title+'\nAzione consigliata · '+fix),
 rows.length>100?'Sono mostrati i primi 100 rilievi. Ripeti dopo le correzioni.':'',
 'Limiti · Verifica indicativa, con possibili omissioni e falsi positivi. Anche in assenza di rilievi la sicurezza non è garantita.',
 'Passo successivo · Conferma i risultati, affronta prima le priorità alte e ripeti la verifica.'].filter(Boolean).join('\n\n');
}
function pcReport(data,now=Date.now()){
 const limits={realtime:null,signatureDays:4294967295,firewall:3,critical:1000,errors:1000};
 if(data?.schema!=='stefano-pc-1'||typeof data.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(data.at))throw Error();
 const time=Date.parse(data.at);
 if(!Number.isFinite(time)||new Date(time).toISOString()!==data.at.replace('Z','.000Z')||time>now+300000)throw Error();
 for(const [key,max] of Object.entries(limits)){
  const v=data[key];
  if(v!==null && (max===null?typeof v!=='boolean':!Number.isInteger(v)||v<0||v>max))throw Error();
 }
 const rows=[],lines=['Rilevazione locale del '+new Date(time).toLocaleString('it-IT')+' · Dati importati, origine non certificata.'];
 if(now-time>86400000)rows.push(['Da verificare','Dati di oltre 24 ore fa','Genera un nuovo riepilogo.']);
 function check(title,value,warning,level,fix){
  lines.push(title+' · '+(value??'Non disponibile'));
  if(value===null)rows.push(['Da verificare',title+' non disponibile',fix]);
  else if(warning)rows.push([level,title,fix]);
 }
 const validLabel=v=>typeof v==='string'&&/^[a-zA-Z0-9 ._()+-]{1,64}$/.test(v);
 const products=data.products??[];
 if(!Array.isArray(products)||products.length>12)throw Error();
 const others=[];
 lines.push('Defender in tempo reale · '+(data.realtime===null?'Non disponibile':data.realtime?'Attivo':'Inattivo'));
 for(const item of products){
  if(!validLabel(item?.name)||![true,false,null].includes(item.active)||typeof item.stale!=='boolean')throw Error();
  if(/\bDefender\b/i.test(item.name))continue;
  others.push(item);
  lines.push(item.name+' · '+(item.active===true?'Segnalato attivo':item.active===false?'Segnalato inattivo':'Stato da confermare'));
  if(item.active&&item.stale)rows.push(['Media','Possibili aggiornamenti mancanti per '+item.name,'Apri '+item.name+' e verifica gli aggiornamenti.']);
 }
 if(products.length)lines.push('Stato indicativo dal Centro sicurezza di Windows. Le registrazioni possono essere obsolete. Conferma la protezione nell’app antivirus.');
 else lines.push('Altri antivirus · '+(data.products?'Nessun prodotto registrato':'Dati non disponibili. Per il rilevamento serve l’esecutore 0.1.6 e il Centro sicurezza di Windows.'));
 const alternative=others.find(item=>item.active);
 if(!data.realtime){
  if(alternative){
   lines.push('Defender può essere inattivo quando è attivo '+alternative.name+'. Verifica protezione in tempo reale e aggiornamenti in '+alternative.name+'.');
  }else{
   const uncertain=data.realtime===null||!data.products||others.some(item=>item.active===null);
   rows.push([uncertain?'Da verificare':'Alta','Protezione antivirus non confermata','Apri Sicurezza di Windows → Protezione da virus e minacce → Gestisci provider. '+(others.length?'Verifica anche '+others[0].name+'. ':'')+'Se nessun antivirus è attivo, ripristina la protezione con il responsabile del PC.']);
  }
 }
 const days=data.signatureDays>=65535?null:data.signatureDays;
 if(data.realtime)check('Giorni dall’aggiornamento di Defender',days,days>7,'Media','Controlla gli aggiornamenti in Sicurezza di Windows.');
 else lines.push('Aggiornamenti di Defender · Non valutati con protezione inattiva o sconosciuta.');
 check('Profili firewall attivi',data.firewall===null?null:data.firewall+' su 3',data.firewall!==3,'Alta','Verifica i profili in Firewall e protezione rete con il responsabile del PC.');
 for(const [key,label] of [['critical','Eventi critici'],['errors','Errori']]){
  check(label+' di sistema nelle 24 ore precedenti',data[key],data[key]>0,'Da verificare','Apri Visualizzatore eventi → Registri di Windows → Sistema. Anche guasti e riavvii possono causare questi eventi.');
 }
 if(data.groups!=null){
  if(!Array.isArray(data.groups)||data.groups.length>8)throw Error();
  const remaining={1:data.critical,2:data.errors};
  if(data.groups.length)lines.push('Eventi più frequenti · fino a 8 gruppi. Cerca origine e ID nel registro Sistema.');
  for(const g of data.groups){
   if(!validLabel(g?.source)||![1,2].includes(g.level)||!Number.isInteger(g.id)||g.id<0||g.id>65535||
      !Number.isInteger(g.count)||g.count<1||g.count>remaining[g.level])throw Error();
   remaining[g.level]-=g.count;
   let hint='Controlla i dettagli e l’orario nel Visualizzatore eventi.';
   if(g.source==='Microsoft-Windows-Kernel-Power'&&g.id===41||g.source==='EventLog'&&g.id===6008)
    hint='Verifica se il PC ha subito uno spegnimento inatteso o una perdita di alimentazione.';
   if(g.source==='Service Control Manager')hint='Verifica quale servizio è indicato e se il problema si ripete dopo il riavvio.';
   if(/^disk$/i.test(g.source))hint='Verifica le copie di sicurezza e lo stato del disco prima di ulteriori interventi.';
   if(g.source==='Microsoft-Windows-WindowsUpdateClient'&&g.id===20)hint='Apri Windows Update e controlla la cronologia degli aggiornamenti non riusciti.';
   lines.push((g.level===1?'Critico':'Errore')+' · '+g.source+' · ID '+g.id+' · '+g.count+' volte. '+hint);
  }
 }
 return ['Controllo PC Windows',lines.join('\n'),rows];
}
if(typeof document==='undefined'){module.exports={pcReport,audit,assess,report,lessons,checks,localAnswers};return;}
const dialog=document.createElement('dialog');
dialog.id='cyber';
dialog.setAttribute('aria-label','Cybersecurity Agent');
document.getElementById('app').append(dialog);
const names=['Corso','Tutor AI','Laboratorio','Valuta le protezioni','Controlla codice','Rapporti','Verifica file','Controllo PC','Modifiche file'];
dialog.innerHTML=`
<style>
#cyber{width:min(820px,94vw);max-height:90dvh;box-sizing:border-box;background:#101b30;color:#f3f7ff;border:1px solid #426080;border-radius:20px;padding:clamp(14px,3vw,30px);line-height:1.55}
#cyber::backdrop{background:#02091acc}
#cyber [hidden]{display:none!important}
#cyber :focus-visible{outline:3px solid #ffdc80;outline-offset:2px}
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
<section><h3 id="step"></h3><progress aria-label="Lezioni completate" max="${lessons.length}"></progress><p id="lesson"></p><strong id="quiz"></strong><div id="options"></div><output id="feedback"></output><button id="help">Spiegami questa lezione</button><button id="restart">Ricomincia</button></section>
<section><h3>Chiedi a Stefano</h3>
<label>Argomento<select id="topic">${lessons.map(l=>'<option>'+l[0]+'</option>').join('')}</select></label>
<label>Domanda<select id="question"><option>Spiegamelo con una similitudine</option><option>Fammi un esempio quotidiano</option><option>Quali errori posso evitare?</option></select></label>
<p>Invio al servizio AI solo le due scelte. Verifica sempre i consigli.</p><button id="ask">Chiedi al tutor</button><button id="offline">Risposta locale senza invio</button><output id="answer"></output></section>
<section><h3>Laboratorio isolato</h3>
<label>Esercitazione<select id="exercise"><option>Permessi dei documenti</option><option>Recupero delle copie</option><option>Privacy della posizione</option></select></label>
<div id="diary">
<p>In questo archivio immaginario solo il proprietario può leggere il diario. Tutti possono leggere gli avvisi. Scegli una regola e prova tre accessi simulati senza rete.</p>
<select aria-label="Regola" id="policy"><option>Tutti leggono tutto</option><option>Solo il proprietario legge il diario, avvisi pubblici</option><option>Nessuno legge nulla</option></select>
</div><div id="simulation" hidden><p id="scenario"></p><label>La tua scelta<select id="choice"></select></label></div>
<button id="run">Prova la regola</button><output id="result"></output></section>
<section><h3>Valuta le protezioni</h3><p>Autovalutazione guidata, senza collegarsi al sistema. Scegli un nome di fantasia.</p>
<label>Dispositivo o account<input id="scope" maxlength="60" placeholder="PC di casa"></label>
${checks.map(([q])=>'<label>'+q+'<select><option value="">Scegli…</option><option value="si">Sì</option><option value="no">No</option><option value="incerto">Non lo so</option><option value="na">Non applicabile</option></select></label>').join('')}
<label><input type="checkbox" id="allow"> Ho l’autorizzazione esplicita a valutare questo sistema.</label>
<button id="evaluate">Crea la valutazione</button><output id="status"></output></section>
<section><h3>Controlla codice JavaScript</h3>
<p>Il testo rimane nella scheda e non viene eseguito. Rimuovi i dati riservati. Incolla il codice oppure collega prima l’esecutore Windows nel menu e indica un file della cartella consentita.</p>
<label>Codice<textarea id="source" rows="5" maxlength="100000" spellcheck="false"></textarea></label>
<label>File Windows<input id="path" placeholder="esempio.js"></label>
<label><input type="checkbox" id="permit"> Ho l’autorizzazione esplicita a controllare questo codice.</label>
<button id="paste">Controlla il testo</button><button id="read">Leggi e controlla il file</button><output id="notice"></output></section>
<section><h3>Rapporti della sessione</h3><p>Conservo in memoria gli ultimi cinque rapporti fino al ricaricamento della pagina.</p>
<label>Rapporto<select id="historyList" disabled></select></label>
<button id="printReport" hidden>Stampa o salva in PDF</button><button id="clearReports" hidden>Cancella rapporti</button><button id="save" hidden>Scarica rapporto (.txt)</button><output id="printHint"></output><pre id="report">Completa una valutazione o un controllo del codice.</pre></section>
<section><h3>Verifica file reali</h3>
<p>Confronta due file oppure controlla un download con l’impronta SHA-256 fornita dal produttore tramite una fonte fidata. I file restano sul dispositivo. Massimo 32 MiB ciascuno.</p>
<label>Operazione<select id="compareMode"><option>Confronta originale e copia</option><option>Controlla un download</option></select></label>
<label>File da controllare<input type="file" id="candidate"></label>
<label id="copyLabel">Copia da confrontare<input type="file" id="copyFile"></label>
<label id="hashLabel" hidden>Impronta ufficiale (64 caratteri)<input id="expectedHash" autocomplete="off" spellcheck="false"></label>
<label><input type="checkbox" id="fileConsent"> Sono autorizzato a leggere questi file e, per il confronto, ho scelto due file distinti.</label>
<button id="compareFiles">Verifica integrità</button><output id="compareStatus"></output></section>
<section><h3>Controllo PC Windows</h3>
<p>Controlla nomi e stato degli antivirus, firewall, origini e codici degli eventi di sistema delle ultime 24 ore. Solo il riepilogo arriva alla scheda. Nessun caricamento su Supabase.</p>
<details><summary>Primo avvio o aggiornamento</summary>
<ol><li>Chiudi la vecchia versione. Serve Node.js 22 o successivo.</li>
<li><a class="dl" href="assistente-stefano-executor.zip?v=016" download>Scarica esecutore 0.1.6</a> e scegli “Estrai tutto” in una nuova cartella privata.</li>
<li>Apri Start-Executor.cmd. Nel menu File ed esecutore → Esecutore locale inserisci il codice e scegli Collega esecutore. Torna qui.</li></ol></details>
<label><input id="directConsent" type="checkbox"> Sono autorizzato a verificare il PC abbinato.</label>
<button id="directPC">Analizza il mio PC</button><output id="directMsg"></output>
<details><summary>Importa un riepilogo JSON già disponibile</summary>
<label>Riepilogo locale (max 8 KiB)<input type="file" id="pcInput" accept=".json"></label>
<label><input id="pcOK" type="checkbox"> Sono autorizzato a leggere questo riepilogo.</label>
<button id="pcRun">Analizza riepilogo</button><output id="pcMsg"></output></details></section>
<section><h3>Modifiche ai file</h3>
<p>Scegli un file fidato e registra la sua impronta in questa scheda. Seleziona di nuovo il file per controllarlo dopo una modifica. Controllo manuale fino a 32 MiB. Il riferimento si perde ricaricando la pagina.</p>
<label>File da seguire<input type="file" id="watchInput"></label>
<label><input id="watchOK" type="checkbox"> Sono autorizzato a verificare questo file.</label>
<button id="watchRun">Registra impronta</button><button id="forgetWatch" hidden>Elimina riferimento</button><output id="watchMsg"></output></section>
`;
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
document.addEventListener('stefano-lab-open',()=>{show(2);dialog.showModal();});
dialog.addEventListener('close',()=>{
 get('permit').checked=get('allow').checked=false;
 get('source').value=get('path').value='';
});
get('exit').onclick=()=>dialog.close();
function teach(i){
 const done=i===lessons.length;
 const [title,body,q,options,correct]=lessons[i]||['Percorso completato','Ora prova il laboratorio sui permessi.','',[]];
 get('step').textContent=done?title:(i+1)+' di '+lessons.length+' · '+title;
 dialog.querySelector('progress').value=i;
 get('lesson').textContent=body;
 get('quiz').textContent=q;
 get('restart').hidden=!done;
 get('help').hidden=done;
 get('answer').textContent='';
 get('topic').selectedIndex=Math.min(i,lessons.length-1);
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
teach(Number.isInteger(saved)&&saved>=0&&saved<=lessons.length?saved:0);
get('help').onclick=()=>show(1);
function explainLocally(){
 get('answer').textContent='Ripasso locale · '+localAnswers[get('topic').selectedIndex][get('question').selectedIndex];
}
get('offline').onclick=explainLocally;
get('topic').onchange=get('question').onchange=()=>get('answer').textContent='';
get('ask').onclick=async()=>{
 const topic=get('topic').selectedIndex,question=get('question').selectedIndex;
 get('offline').disabled=get('topic').disabled=get('question').disabled=get('ask').disabled=true;
 get('answer').textContent='Stefano sta preparando la risposta…';
 try{
  const {answer}=await api('cyber_tutor',{topic,question},{signal:AbortSignal.timeout(45000)});
  if(!answer)throw Error();
  get('answer').textContent=lessons[topic][0]+' · '+answer;
 }catch{explainLocally();get('answer').prepend('Tutor AI non disponibile. ');}
 finally{get('offline').disabled=get('topic').disabled=get('question').disabled=get('ask').disabled=false;}
};
const simulations=[
 {prompt:'Hai cancellato una foto. Hai una copia di ieri e altre foto più recenti. Recupera la foto senza perdere le nuove.',
  choices:['Ripristino tutto sopra gli originali','Recupero la foto in una cartella separata e la verifico','Cancello la copia'],
  outcomes:[[true,false],[true,true],[false,true]],tests:['Foto recuperata','Nuove foto conservate'],
  hint:'Usa una cartella separata per il recupero.'},
 {prompt:'La mappa deve conoscere la posizione solo durante il viaggio. Scegli il permesso più adatto.',
  choices:['Sempre','Mai','Solo durante l’uso'],outcomes:[[true,false],[false,true],[true,true]],
  tests:['Navigazione disponibile','Posizione privata ad app chiusa'],hint:'Limita il permesso ai momenti in cui usi la mappa.'}
];
get('exercise').onchange=()=>{
 const exercise=simulations[get('exercise').selectedIndex-1];
 get('diary').hidden=!!exercise;
 get('simulation').hidden=!exercise;
 get('result').textContent='';
 if(exercise){
  get('scenario').textContent=exercise.prompt;
  get('choice').replaceChildren(...exercise.choices.map(label=>new Option(label)));
 }
};
let lab;
get('run').onclick=async()=>{
 const rule=['true','publicDoc || owner','false'][get('policy').selectedIndex];
 const exercise=simulations[get('exercise').selectedIndex-1];
 const controls=['exercise','choice','policy','run'].map(get);
 controls.forEach(c=>c.disabled=true);
 get('result').textContent='Prova in corso…';
 try{
  lab??=new StefanoLab(panels[2]);
  const code=exercise ?
   "const test=require('node:test'),assert=require('node:assert/strict');"+
   exercise.tests.map((name,i)=>'test('+JSON.stringify(name)+',()=>assert.equal('+exercise.outcomes[get('choice').selectedIndex][i]+',true));').join('\n')
   : `const test=require('node:test'),assert=require('node:assert/strict');
   const read=(publicDoc,owner)=>${rule};
   test('Diario privato',()=>assert.equal(read(false,false),false));
   test('Avviso pubblico',()=>assert.equal(read(true,false),true));
   test('Proprietario',()=>assert.equal(read(false,true),true));`;
  const r=await lab.test({'test.js':code},'test.js');
  if(r.total!==(exercise?exercise.tests.length:3))throw Error();
  get('result').textContent=r.tests.map(t=>t.name+' · '+(t.passed?'corretto':'da correggere')).join('\n')+
   (r.passed?'\nOttimo! Tutte le condizioni sono soddisfatte.':'\nRiprova. '+(exercise?.hint||'Proteggi il diario lasciando accessibili gli avvisi.'));
 }catch{get('result').textContent='Prova interrotta. Ricarica il laboratorio.';}
 finally{controls.forEach(c=>c.disabled=false);}
};
const historyList=get('historyList');
const reports=[];
function renderReports(){
 const empty=!reports.length;
 historyList.disabled=empty;
 for(const id of ['save','printReport','clearReports'])get(id).hidden=empty;
 get('report').textContent=reports[historyList.selectedIndex]?.text||'Completa una valutazione o un controllo del codice.';
}
historyList.onchange=renderReports;
get('clearReports').onclick=()=>{
 reports.length=0;
 historyList.replaceChildren();
 renderReports();
};
get('printReport').onclick=()=>{
 const page=window.open('','_blank');
 if(!page){get('printHint').textContent='Consenti le finestre a comparsa o scarica il testo.';return;}
 page.opener=null;
 const doc=page.document;
 doc.title='Rapporto di sicurezza';
 doc.documentElement.lang='it';
 const style=doc.createElement('style');
 style.textContent='@page{size:A4;margin:18mm}body{max-width:740px;margin:auto;color:#142c46;font:11pt/1.5 Arial}h1{font-size:17pt;border-bottom:3px solid #148477}p{white-space:pre-wrap;overflow-wrap:anywhere;break-inside:avoid}';
 doc.head.append(style);
 get('report').textContent.split('\n\n').forEach((part,i)=>{
  const block=doc.createElement(i?'p':'h1');
  block.textContent=part;
  doc.body.append(block);
 });
 page.print();
};
function publish(scope,method,rows){
 reports.unshift({label:new Date().toLocaleTimeString('it-IT')+' · '+scope.slice(0,40),text:report(scope,method,rows)});
 if(reports.length>5)reports.pop();
 historyList.replaceChildren(...reports.map(r=>new Option(r.label)));
 historyList.selectedIndex=0;
 renderReports();
 show(5);
}
panels[3].oninput=e=>{if(e.target!==get('allow'))get('allow').checked=false;};

get('evaluate').onclick=()=>{
 const scope=get('scope').value.trim();
 if(!scope||!get('allow').checked){get('status').textContent='Indica il sistema e conferma l’autorizzazione.';return;}
 try{
  const values=[...panels[3].querySelectorAll('select')].map(s=>s.value);
  const rows=assess(values);
  const summary=checks.map(([q],i)=>q+' — '+({si:'Sì',no:'No',incerto:'Non lo so',na:'Non applicabile'})[values[i]]).join('\n');
  publish(scope,'Autovalutazione dichiarata · Nessuna scansione.\n'+summary,rows);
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
const comparePanel=panels[6];
const compareStatus=get('compareStatus');
let generation=0;
function resetComparison(){
 generation++;
 get('fileConsent').checked=false;
 compareStatus.textContent='';
}
comparePanel.addEventListener('input',event=>{
 if(event.target.id!=='fileConsent')resetComparison();
});
function clearSelection(){
 resetComparison();
 for(const id of ['candidate','copyFile','expectedHash'])get(id).value='';
}
dialog.addEventListener('close',clearSelection);
get('compareMode').onchange=()=>{
 clearSelection();
 const download=get('compareMode').selectedIndex===1;
 get('copyLabel').hidden=download;
 get('hashLabel').hidden=!download;
};
async function fingerprint(file){
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
get('compareFiles').onclick=async()=>{
 const download=get('compareMode').selectedIndex===1;
 const file=get('candidate').files[0],copy=get('copyFile').files[0];
 const reference=get('expectedHash').value.trim().toLowerCase();
 if(!file||(!download&&!copy)){compareStatus.textContent='Seleziona i file richiesti.';return;}
 if(download&&!/^[a-f0-9]{64}$/.test(reference)){compareStatus.textContent='Controlla l’impronta SHA-256. Servono 64 cifre da 0 a 9 o lettere da A a F.';return;}
 if((download?[file]:[file,copy]).some(f=>!f.size||f.size>32*1024*1024)){
  compareStatus.textContent='Scegli file non vuoti fino a 32 MiB ciascuno.';return;
 }
 if(!get('fileConsent').checked){compareStatus.textContent='Conferma prima l’autorizzazione.';return;}
 const current=generation;
 get('fileConsent').checked=false;
 get('compareFiles').disabled=true;
 compareStatus.textContent='Calcolo delle impronte sul dispositivo…';
 try{
  const actual=await fingerprint(file);
  if(generation!==current||!dialog.open)return;
  const expected=download?reference:await fingerprint(copy);
  if(generation!==current||!dialog.open)return;
  const equal=actual===expected;
  clearSelection();
  publish(download?'Controllo download':'Confronto copie',
   (equal?'Impronte coincidenti':'Impronte diverse')+'\nSHA-256 del file · '+actual+'\nSHA-256 di riferimento · '+expected+
   '\nLa coincidenza non dimostra che il file sia sicuro o che il backup sia recuperabile.',
   equal?[]:[['Alta','Contenuto diverso dal riferimento',download?'Non aprire il file. Verifica la versione e la fonte ufficiale.':'Conserva entrambi i file. Controlla le versioni prima di ripetere la copia.']]);
 }catch{
  if(generation===current)compareStatus.textContent='Lettura interrotta. Riapri la pagina in HTTPS e seleziona di nuovo i file.';
 }finally{get('compareFiles').disabled=false;}
};
let baseline;
function localCheck(prefix,max,run){
 const input=get(prefix+'Input'),ok=get(prefix+'OK'),button=get(prefix+'Run'),msg=get(prefix+'Msg');
 let version=0;
 function reset(){
  version++;
  ok.checked=false;
  msg.textContent='';
 }
 input.onchange=reset;
 dialog.addEventListener('close',()=>{reset();input.value='';});
 button.onclick=async()=>{
  const file=input.files[0];
  if(!file||!file.size||file.size>max){msg.textContent='Scegli un file non vuoto entro il limite indicato.';return;}
  if(!ok.checked){msg.textContent='Conferma prima l’autorizzazione.';return;}
  const token=++version;
  ok.checked=false;
  button.disabled=true;
  msg.textContent='Lettura locale…';
  try{
   const finish=await run(file);
   if(version===token&&dialog.open){
    input.value='';
    msg.textContent='';
    finish();
   }
  }catch{
   if(version===token)msg.textContent='File non valido o illeggibile. Controlla la selezione e riprova.';
  }finally{button.disabled=false;}
 };
 return ()=>{reset();input.value='';};
}
let pcRequest=0;
dialog.addEventListener('close',()=>{
 pcRequest++;
 get('directConsent').checked=false;
 get('directMsg').textContent='';
});
get('directPC').onclick=async()=>{
 const status=get('directMsg'),consent=get('directConsent');
 if(!consent.checked){status.textContent='Conferma prima l’autorizzazione.';return;}
 consent.checked=false;
 const session=executorSession;
 if(!session?.pcCheck||session.expires<=Date.now()){
  status.textContent='Collega l’esecutore Windows 0.1.6. Apri Primo avvio o aggiornamento per le istruzioni.';
  return;
 }
 const current=++pcRequest;
 get('directPC').disabled=consent.disabled=true;
 status.textContent='Nella finestra dell’esecutore scrivi SI e premi Invio entro 45 secondi. Attendi il rapporto.';
 try{
  const {result}=await localExecutor('/pc-check',{authorized:true});
  if(current!==pcRequest||!dialog.open)return;
  if(session!==executorSession||session.expires<=Date.now())throw Error();
  const args=pcReport(result);
  args[1]=args[1].replace('Dati importati, origine non certificata.','Esecutore locale abbinato.');
  status.textContent='';
  publish(...args);
 }catch{
  if(current===pcRequest)status.textContent='Controllo interrotto. Verifica il collegamento e la conferma nella finestra locale. Lascia attive le protezioni di Windows.';
 }finally{get('directPC').disabled=consent.disabled=false;}
};
localCheck('pc',8192,async file=>{
 const result=pcReport(JSON.parse(await file.text()));
 return ()=>publish(...result);
});
const clearWatch=localCheck('watch',32*1024*1024,async file=>{
 const hash=await fingerprint(file);
 return ()=>{
  if(!baseline){
   baseline={name:file.name,hash,time:new Date().toLocaleString('it-IT')};
   get('watchRun').textContent='Confronta con il riferimento';
   get('forgetWatch').hidden=false;
   get('watchMsg').textContent='Impronta registrata. Per il confronto seleziona di nuovo lo stesso file.';
   return;
  }
  if(file.name!==baseline.name){get('watchMsg').textContent='Nome diverso. Seleziona il file iniziale.';return;}
  const same=baseline.hash===hash;
  publish('Confronto nel tempo',(same?'Contenuto invariato':'Contenuto cambiato')+
   '\nRiferimento del '+baseline.time+' · '+baseline.hash+'\nImpronta attuale · '+hash+
   '\nIl browser non verifica il percorso. Due file possono avere lo stesso nome.',
   same?[]:[['Da verificare','Modifica rilevata','Verifica che il cambiamento fosse previsto. Conserva la versione precedente.']]);
 };
});
get('forgetWatch').onclick=()=>{
 clearWatch();
 baseline=null;
 get('watchRun').textContent='Registra impronta';
 get('forgetWatch').hidden=true;
};
get('save').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([get('report').textContent],{type:'text/plain;charset=utf-8'}));
 link.download='rapporto-sicurezza.txt';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
})();
