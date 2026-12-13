const assert=require('node:assert/strict');
const {empty,validate,totals,draft,fields,policy}=require('./bounty.js');
const db=empty();
const record=keys=>Object.fromEntries(Object.keys(keys).map(key=>[key,key]));
db.programs.push(record(policy));
const entry={...record(fields),confirmed:true,status:'Pagata',currency:'EUR',program:0,cents:1234};
db.reports.push(entry,{...entry,status:'Premio assegnato',cents:1050},{...entry,currency:'USD'});
assert.deepEqual(totals(validate(db)).slice(0,2),[{currency:'EUR',paid:1234,due:1050},{currency:'USD',paid:1234,due:0}]);
for(const change of [{confirmed:false},{status:'Bozza'},{cents:-2},{currency:'xyz'},{program:1}]){
 assert.throws(()=>validate({...db,reports:[{...entry,...change}]}));
}
assert.throws(()=>validate({...db,programs:[...db.programs,...db.programs]}));
assert.ok(!draft(entry,'en').includes('it0'));
assert.ok(!draft(entry,'it').includes('en0'));
assert.match(draft({...entry,en3:''},'en'),/To complete/);
const hints=require('./bounty.js').highlights('Out of scope: esempio\nAttività vietate\nPrivacy e divulgazione\nReward');
assert.equal(hints[0][1].length,2);
assert.equal(hints[3][1].length,1);
assert.equal(hints[4][1].length,1);
assert.throws(()=>validate({...db,unknown:true}));
