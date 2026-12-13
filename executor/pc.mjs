import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createInterface} from 'node:readline/promises';
import path from 'node:path';

export async function confirmPC(signal){
 if(!process.stdin.isTTY || !process.stdout.isTTY)return false;
 const terminal=createInterface({input:process.stdin,output:process.stdout});
 try{
  const answer=await terminal.question(
   '\nInviare alla scheda abbinata nomi e stato degli antivirus, profili firewall, origini, codici e conteggi degli errori di sistema delle ultime 24 ore? Scrivi SI e premi Invio entro 45 secondi: ',
   {signal:AbortSignal.any([signal,AbortSignal.timeout(45000)])});
  return answer.trim().toUpperCase()==='SI';
 }catch{return false;}
 finally{terminal.close();}
}

// Only local, fixed Windows management queries. No HTTP data enters the command.
export const summaryQuery=String.raw`
$ErrorActionPreference='Stop'
$now=Get-Date
$r=@{realtime=$null;signatureDays=$null;firewall=$null;critical=$null;errors=$null}
try {
 $r.products=@(Get-CimInstance -Namespace root\SecurityCenter2 -ClassName AntiVirusProduct -Property displayName,productState |
  Select-Object -First 12 -Property displayName,productState)
} catch {$r.products=$null}
try {
 $d=Get-CimInstance -Namespace root\Microsoft\Windows\Defender -ClassName MSFT_MpComputerStatus -Property RealTimeProtectionEnabled,AntivirusSignatureAge
 $r.realtime=$d.RealTimeProtectionEnabled
 $r.signatureDays=$d.AntivirusSignatureAge
} catch {}
try {
 $p=@(Get-NetFirewallProfile -PolicyStore ActiveStore)
 if($p.Count -eq 3){$r.firewall=@($p | Where-Object { $_.Enabled -eq 'True' }).Count}
} catch {}
try {
 $e=@(Get-WinEvent -FilterHashtable @{LogName='System';Level=1,2;StartTime=$now.AddHours(-24);EndTime=$now} -MaxEvents 1001)
 if($e.Count -le 1000){
  $r.critical=@($e | Where-Object { $_.Level -eq 1 }).Count
  $r.errors=$e.Count-$r.critical
  $r.groups=@($e | Group-Object -Property ProviderName,Id,Level | Sort-Object Count -Descending |
    Select-Object -First 8 | ForEach-Object {
      $first=$_.Group[0]
      @{source=$first.ProviderName;id=$first.Id;level=$first.Level;count=$_.Count}
    })
 }
} catch {
 if($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*'){$r.critical=0;$r.errors=0}
}
$r | ConvertTo-Json -Depth 4 -Compress
`;

export function summary(data){
 const result={schema:'stefano-pc-1',at:new Date().toISOString().slice(0,19)+'Z'};
 for(const [key,max] of Object.entries({realtime:null,signatureDays:4294967295,firewall:3,critical:1000,errors:1000})){
  const value=data[key];
  if(value!==null && (max===null ? typeof value!=='boolean' : !Number.isInteger(value)||value<0||value>max))throw Error('Dato non valido');
  result[key]=value;
 }
 if(result.signatureDays>=65535)result.signatureDays=null;
 // SecurityCenter2 encodings are indicative, not a documented vendor health API.
 if(Array.isArray(data.products)){
  result.products=data.products.slice(0,12).map(({displayName,productState})=>{
   const name=String(displayName??'').replace(/[^a-zA-Z0-9 ._()+-]/g,' ').trim().slice(0,64)||'Antivirus';
   const code=Number.isInteger(productState)&&productState>=0&&productState<=0xffffff?productState:null;
   const state=code===null?null:code>>8&255;
   return {name,active:state===16?true:state===0||state===1?false:null,
    stale:code!==null&&(code&255)===16};
  });
 }
 if(Array.isArray(data.groups)){
  result.groups=data.groups.slice(0,8).map(({source,id,level,count})=>({
   source:String(source).replace(/[^a-zA-Z0-9 ._()+-]/g,' ').trim().slice(0,64)||'Sistema',id,level,count
  }));
 }
 return result;
}

export async function readPC(signal){
 if(process.platform!=='win32')throw Error('Richiesto Windows');
 const system=path.join(process.env.SystemRoot,'System32');
 const exe=path.join(system,'WindowsPowerShell','v1.0','powershell.exe');
 const {stdout}=await promisify(execFile)(exe,['-NoLogo','-NoProfile','-NonInteractive','-Command',summaryQuery],
  {cwd:system,timeout:20000,maxBuffer:16384,shell:false,signal});
 return JSON.parse(stdout);
}
