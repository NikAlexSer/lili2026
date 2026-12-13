const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = {};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'content.js'),'utf8'),ctx);
const C = JSON.parse(JSON.stringify(ctx.QUEST_CONTENT));
const E = require('./engine.js').create(C);
function perform(s,type,extra={}) {const r=E.transition(s,{type,...extra});assert.equal(r.changed,true,r.message);return r.state;}
function islandState() {
  let s=perform(E.initial(),'start');
  for (const c of ['1842','7315','5029','8961','2437','6148']) {
    s=perform(s,'code',{code:c});
    if(s.reward)s=perform(s,'continue');
  }
  assert.equal(s.phase,'island');return s;
}
test('all 12 codes are unique and every reward remains visible after reload',()=>{
  assert.equal(E.codes.size,12);
  let s=perform(E.initial(),'start');
  for (const r of C.stages.slice(0,6)) {
    s=perform(s,'code',{code:r.code});
    if (r.reward) {
      const restored=E.normalize(JSON.parse(JSON.stringify(s)));
      assert.equal(restored.reward,r.reward);assert.equal(restored.phase,s.phase);
      assert.equal(E.transition(restored,{type:'code',code:r.code}).changed,false);
      s=perform(restored,'continue');
    }
  }
  assert.deepEqual(s.rewards,['badge','colt','stylus']);
});
test('incorrect, early and duplicate codes cannot advance or mutate state',()=>{
  const s=perform(E.initial(),'start');const before=JSON.stringify(s);
  for(const code of ['9999','9473','3752','7315']) assert.equal(E.transition(s,{type:'code',code}).changed,false);
  assert.equal(JSON.stringify(s),before);
  let i=islandState();i=perform(i,'code',{code:'3752'});
  const r=E.transition(i,{type:'code',code:'3752'});assert.equal(r.changed,false);assert.deepEqual(E.inventory(r.state),{wood:2,brick:0,ore:0,grain:0,wool:0});
});
test('construction is gated and spends exact resources through the finale',()=>{
  let s=islandState();
  assert.equal(E.transition(s,{type:'build',id:'road'}).changed,false);
  for (const code of ['2085','4619','3752','7536','9284']) s=perform(s,'code',{code});
  assert.deepEqual(E.inventory(s),{wood:2,brick:2,ore:3,grain:3,wool:1});
  assert.equal(E.transition(s,{type:'code',code:'9473'}).changed,false);
  assert.equal(E.transition(s,{type:'build',id:'city'}).changed,false);
  s=perform(s,'build',{id:'road'});
  assert.deepEqual(E.inventory(s),{wood:1,brick:1,ore:3,grain:3,wool:1});
  assert.equal(E.transition(s,{type:'build',id:'road'}).changed,false);
  s=perform(s,'build',{id:'settlement'});
  assert.deepEqual(E.inventory(s),{wood:0,brick:0,ore:3,grain:2,wool:0});
  s=E.normalize(JSON.parse(JSON.stringify(s)));
  s=perform(s,'build',{id:'city'});assert.equal(s.phase,'final');
  assert.deepEqual(E.inventory(s),{wood:0,brick:0,ore:0,grain:0,wool:0});
  s=perform(s,'code',{code:'9473',now:12345});assert.equal(s.phase,'epilogue');assert.equal(s.reward,'catan');assert.equal(s.finishedAt,12345);
  s=E.normalize(s);assert.equal(s.reward,'catan');s=perform(s,'continue');assert.equal(s.rewards.length,4);
});
test('all 120 resource discovery orders lead to the same finish',()=>{
  function* permutations(xs) {if(!xs.length){yield [];return;}for(let i=0;i<xs.length;i++)for(const p of permutations(xs.filter((_,j)=>j!==i)))yield [xs[i],...p];}
  let checked=0;
  for(const order of permutations(C.resources.map(r=>r.code))) {
    let s=islandState();for(const code of order)s=perform(s,'code',{code});
    for(const id of ['road','settlement','city'])s=perform(s,'build',{id});
    assert.equal(s.phase,'final');checked++;
  }
  assert.equal(checked,120);
});
test('malformed saves are normalized, hint count is capped and reward screen blocks actions',()=>{
  assert.deepEqual(E.normalize({version:2,phase:'unknown'}),E.initial());
  assert.deepEqual(E.normalize({version:1,phase:'carc'}),E.initial());
  let s=perform(E.initial(),'start');
  s=perform(s,'hint',{id:'carc'});s=perform(s,'hint',{id:'carc'});s=perform(s,'hint',{id:'carc'});assert.equal(s.hints.carc,2);
  s=perform(s,'code',{code:'1842'});s=perform(s,'code',{code:'7315'});
  assert.equal(E.transition(s,{type:'code',code:'5029'}).changed,false);
  assert.equal(E.normalize({...islandState(),collected:['wood','wood','bad'],built:['city']}).built.length,0);
});

test('1111 resolves every current stage and resource while preserving chapter and build gates',()=>{
  assert.equal(E.transition(E.initial(),{type:'code',code:'1111'}).changed,false);
  let s=perform(E.initial(),'start');
  for(const stage of C.stages.slice(0,6)) {
    assert.equal(s.phase,stage.id);
    s=perform(s,'code',{code:'1111'});
    assert.equal(s.phase,stage.next);
    if(stage.reward) {
      assert.equal(s.reward,stage.reward);
      assert.equal(E.transition(s,{type:'code',code:'1111'}).changed,false);
      s=perform(s,'continue');
    }
  }
  s=perform(s,'code',{code:'1111',id:'wool'});
  assert.deepEqual(s.collected,['wool']);
  assert.equal(E.transition(s,{type:'code',code:'1111',id:'wool'}).changed,false);
  assert.equal(E.transition(s,{type:'build',id:'road'}).changed,false);
  for(let i=0;i<4;i++)s=perform(s,'code',{code:'1111'});
  assert.equal(new Set(s.collected).size,5);
  assert.equal(E.transition(s,{type:'code',code:'1111'}).changed,false);
  assert.equal(s.phase,'island');
  for(const id of ['road','settlement','city'])s=perform(s,'build',{id});
  s=perform(s,'code',{code:'1111',now:12345});
  assert.equal(s.phase,'epilogue');assert.equal(s.finishedAt,12345);
  assert.deepEqual(s.rewards,['badge','colt','stylus','catan']);
  assert.equal(E.transition(s,{type:'code',code:'1111'}).changed,false);
  s=perform(s,'continue');
  assert.equal(E.transition(s,{type:'code',code:'1111'}).changed,false);
});

