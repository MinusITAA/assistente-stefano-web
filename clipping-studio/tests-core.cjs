const assert=require('node:assert/strict');const C=require('./core.js');
assert.equal(C.timestamp('00:01:02,300'),62.3);
const srt='1\n00:00:00,000 --> 00:00:08,000\nWhy this works?\n\n2\n00:00:08,000 --> 00:00:20,000\nHere is the explanation.\n\n3\n00:00:20,000 --> 00:00:30,000\nIt works very well.';
const seg=C.parseSrt(srt);assert.equal(seg.length,3);assert.equal(seg[2].end,30);assert.ok(C.suggest(seg,15,30).length>0);
const c=C.campaign({name:'Test',rate:2,min:4,cap:100,fee:10});assert.equal(C.calculate(c,1000),0);assert.equal(C.calculate(c,10000),18);assert.equal(C.calculate(c,1000000),90);
assert.equal(C.calculate(C.campaign({name:'Unknown'}),10000),null);assert.equal(C.safeUrl('javascript:alert(1)'),'');assert.equal(C.safeUrl('https://x.example.com'),'https://x.example.com/');
assert.throws(()=>C.validateCandidates([{start:0,end:90}],30,3,45));assert.throws(()=>C.validateCandidates([{start:0,end:2}],30));assert.equal(C.validateCandidates([{start:0,end:20}],30,15,45)[0].end,20);
const entries=[C.clipEntry({...c,status:'approved',views:10000}),C.clipEntry({...c,status:'paid',actual:7,views:500}),C.clipEntry({...c,status:'submitted',views:100000,actual:10})];assert.equal(C.summary(entries).estimated,18);assert.equal(C.summary(entries).confirmed,7);assert.equal(C.summary(entries).views,110500);console.log('PASS: core (SRT, selezione, tariffe/cap, validazione, URL, registro)');
