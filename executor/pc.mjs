import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createInterface} from 'node:readline/promises';
import path from 'node:path';

export async function confirmPC(signal){
 if(!process.stdin.isTTY || !process.stdout.isTTY)return false;
 const terminal=createInterface({input:process.stdin,output:process.stdout});
 try{
  const answer=await terminal.question(
   '\nInviare alla scheda abbinata lo stato di Defender, dei profili firewall e i conteggi degli errori di sistema delle ultime 24 ore? Scrivi SI e premi Invio entro 45 secondi: ',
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
 }
} catch {
 if($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*'){$r.critical=0;$r.errors=0}
}
$r | ConvertTo-Json -Compress
`;

export function summary(data){
 const result={schema:'stefano-pc-1',at:new Date().toISOString().slice(0,19)+'Z'};
 for(const [key,max] of Object.entries({realtime:null,signatureDays:4294967295,firewall:3,critical:1000,errors:1000})){
  const value=data[key];
  if(value!==null && (max===null ? typeof value!=='boolean' : !Number.isInteger(value)||value<0||value>max))throw Error('Dato non valido');
  result[key]=value;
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
