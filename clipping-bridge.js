/* Clipping Studio bridge: only public search excerpts leave the authenticated page. */
(function(root){
'use strict';
const allowed=new Set(['contentrewards.com','www.contentrewards.com','vyro.com','www.vyro.com']);
const queries=['site:contentrewards.com/c/campaigns YouTube clipping accepting clips campaign budget CPM','site:vyro.com YouTube clipping active campaigns per view CPM'];
function filterSources(records){const seen=new Set(),out=[];for(const record of records){for(const source of (Array.isArray(record?.sources)?record.sources:[])){try{const u=new URL(String(source.url));if(u.protocol!=='https:'||!allowed.has(u.hostname)||u.username||u.password||seen.has(u.href))continue;seen.add(u.href);out.push({url:u.href,title:String(source.title||u.href).slice(0,100),excerpt:String(source.excerpt||'').slice(0,800)});}catch{}}}return out.slice(0,20);}
function create({api,loggedIn,status,windowRef=root}){let child=null,busy=false,last=0;const origin=windowRef.location.origin;
 function open(){child=windowRef.open(new URL('clipping-studio/',windowRef.location.href).href,'stefano-clipping-studio');if(!child){status('Consenti l’apertura di una nuova scheda per Clipping Studio.',true);return;}try{child.focus();}catch{}}
 async function receive(event){const d=event.data;if(event.origin!==origin||event.source!==child||!child||d?.type!=='stefano-clipping-research'||typeof d.request!=='string'||!/^[-a-zA-Z0-9]{8,100}$/.test(d.request))return;
 const target=child;const respond=value=>{try{target.postMessage({type:'stefano-clipping-research-result',request:d.request,...value},origin);}catch{}};
 if(!loggedIn()){respond({error:'Accedi all’Assistente Stefano, poi apri Clipping Studio dal menu.'});return;}if(busy||Date.now()-last<20000){respond({error:'Attendi prima di avviare un’altra ricerca.'});return;}busy=true;last=Date.now();const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),41000);
 try{const results=await Promise.allSettled(queries.map(query=>api('web_learn',{query,refresh:false,project_id:null},{signal:controller.signal})));if(!loggedIn()||target!==child)return;const records=results.filter(x=>x.status==='fulfilled').map(x=>x.value.record);if(!records.length){respond({error:'Ricerca del backend non disponibile. Usa il prompt AI o le directory ufficiali.'});return;}respond({sources:filterSources(records)});}catch{respond({error:'Ricerca non riuscita. Riprova o usa le directory ufficiali.'});}finally{clearTimeout(timeout);busy=false;}}
 windowRef.addEventListener('message',receive);return {open,receive};
}
const exported={create,filterSources};if(typeof module!=='undefined')module.exports=exported;else root.StefanoClippingBridge=exported;
})(typeof window!=='undefined'?window:globalThis);
