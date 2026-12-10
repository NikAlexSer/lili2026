const {test}=require('node:test');
const assert=require('node:assert/strict');
const os=require('node:os');
const fs=require('node:fs');
const path=require('node:path');
const temp=os.tmpdir();
const modulePath=fs.existsSync(path.join(__dirname,'server.cjs'))?'./server.cjs':'../server.cjs';
const {createServer}=require(modulePath);
test('server serves only the game and handles unavailable network enumeration',async()=>{
  const dir=fs.mkdtempSync(path.join(temp,'quest-server-test-'));
  fs.writeFileSync(path.join(dir,'quest.html'),'<!doctype html><title>Quest</title>');
  const server=createServer(dir,8080);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const original=os.networkInterfaces;
  try {
    const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
    assert.match(await page.text(),/Quest/);
    assert.equal((await fetch(base+'/src/content.js')).status,404);
    assert.equal((await fetch(base+'/server.cjs')).status,404);
    assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
    os.networkInterfaces=()=>{throw new Error('unavailable');};
    const connection=await fetch(base+'/api/connection');assert.equal(connection.status,200);assert.deepEqual(await connection.json(),{urls:[]});
    os.networkInterfaces=()=>({eth0:[{family:'IPv4',address:'192.168.1.7',internal:false},{family:'IPv4',address:'127.0.0.1',internal:true}]});
    assert.deepEqual(await (await fetch(base+'/api/connection')).json(),{urls:['http://192.168.1.7:8080/']});
  } finally {os.networkInterfaces=original;await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true});}
});
