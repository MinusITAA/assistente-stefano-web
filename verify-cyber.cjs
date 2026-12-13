const assert=require('node:assert/strict');
const {audit,assess,report,lessons,checks}=require('./cyber.js');
assert.throws(()=>audit(' '));
assert.throws(()=>audit('x'.repeat(100001)));
assert.deepEqual(audit('element.textContent = text'),[]);
const rows=audit('const password="example";\nconsole.log(password);\nx.innerHTML = text;\neval(text)');
assert.equal(rows.length,4);
const text=report('Test','Controllo',rows);
assert.ok(text.includes('Riga 4')&&!text.includes('example'));
assert.throws(()=>assess(['si','','no']));
assert.deepEqual(assess(checks.map(()=> 'si')),[]);
assert.deepEqual(assess(['no','si','incerto','na','na','si']).map(r=>r[0]),['Alta','Da verificare']);
console.log('Verifiche di sicurezza completate');
assert.throws(()=>assess(checks.map(()=> 'na')));
assert.throws(()=>assess(checks.map(()=> 'altro')));
for(const lesson of lessons)assert.ok(lesson[3][lesson[4]]);
const topics=require('node:fs').readFileSync(__dirname+'/supabase/functions/assistente-stefano/index.ts','utf8').split('if(action==="cyber_tutor")')[1].match(/const topics=(\[.*?\]);/)[1];
assert.deepEqual(JSON.parse(topics),lessons.map(l=>l[0].toLowerCase()));
const ordered=report('Test','Controllo',assess(['si','si','no','na','no','na']));
assert.ok(ordered.indexOf('1. Alta')<ordered.indexOf('2. Media'));
const {localAnswers}=require('./cyber.js');
assert.equal(localAnswers.length,lessons.length);
for(const answers of localAnswers)assert.equal(answers.length,3);
assert.equal(new Set(localAnswers.flat()).size,24);
const {pcReport}=require('./cyber.js');
const pc={schema:'stefano-pc-1',at:'2026-01-02T10:00:00Z',realtime:true,signatureDays:1,firewall:3,critical:0,errors:0};
const now=Date.parse(pc.at);
assert.equal(pcReport(pc,now)[2].length,0);
assert.equal(pcReport({...pc,critical:null,errors:null,realtime:false,signatureDays:10,firewall:2},now)[2].length,4);
assert.equal(pcReport(pc,now+90000000)[2].length,1);
for(const invalid of [{critical:-1},{errors:'0'},{realtime:'false'},{at:'2026-02-31T12:00:00Z'},{firewall:4}]){
 assert.throws(()=>pcReport({...pc,...invalid},now));
}
if(process.platform==='win32'){
 const command=`$tokens=$null; $errors=$null
 [System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path './Controllo-Stefano.ps1').Path,[ref]$tokens,[ref]$errors) | Out-Null
 if ($errors.Count -gt 0) {throw $errors[0]}`;
 require('node:child_process').execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{cwd:__dirname});
}
if(process.platform==='win32'){
 const command=`$ErrorActionPreference='Stop'
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path './Controllo-Stefano.zip').Path)
 try {
   if ($archive.Entries.Count -ne 2) {throw 'Archivio inatteso'}
   foreach($name in 'Avvia-Controllo.cmd','Controllo-Stefano.ps1'){
     $reader=[IO.StreamReader]::new($archive.GetEntry($name).Open())
     try {
       $source=[IO.File]::ReadAllText((Resolve-Path $name).Path)
       if ($reader.ReadToEnd().Replace([string][char]13,'') -cne $source.Replace([string][char]13,'')){throw 'File diverso'}
     } finally {$reader.Dispose()}
   }
 } finally {$archive.Dispose()}`;
 require('node:child_process').execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{cwd:__dirname});
}
const avira={name:'Avira Antivirus',active:true,stale:false};
const sample={...pc,realtime:false,signatureDays:65535,errors:13};
const group={source:'Service Control Manager',id:7000,count:13,level:2};
const activeReport=pcReport({...sample,products:[avira],groups:[group]},now);
assert.equal(activeReport[2].length,1);
assert.match(activeReport[1],/Avira Antivirus · Segnalato attivo/);
assert.match(activeReport[1],/ID 7000 · 13 volte/);
assert.doesNotMatch(activeReport[1],/65535/);
assert.equal(pcReport({...sample,products:[{...avira,active:false}]},now)[2][0][0],'Alta');
assert.equal(pcReport({...sample,products:[{...avira,active:null}]},now)[2][0][0],'Da verificare');
assert.equal(pcReport(sample,now)[2][0][0],'Da verificare');
assert.equal(pcReport({...pc,signatureDays:65535},now)[2][0][0],'Da verificare');
assert.throws(()=>pcReport({...sample,groups:[{...group,count:14}]},now));
assert.throws(()=>pcReport({...sample,products:[{...avira,name:'test\nAlta'}]},now));
