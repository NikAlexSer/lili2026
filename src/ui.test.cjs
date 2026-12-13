// DOM-binding unit tests. This harness does not render CSS or replace a real browser check.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
function fixture(href='http://192.168.1.10:8080/',store=new Map(),publish={},reduced=false) {
  const ids=new Map(),events={},windowEvents={},timers=new Map();let timerId=0;
  class Element {
    constructor(id){this.id=id;this.children=[];this.ids=[];this.dataset={};this.attributes={};this.value='';this._html='';}
    set innerHTML(text){
      for(const id of this.ids){const el=ids.get(id);if(el)el.innerHTML='';ids.delete(id);}this.ids=[];this.children=[];this._html=text;
      for(const match of String(text).matchAll(/<\w+\s[^>]*?\bid="([^"]+)"[^>]*>/g)) {
        const el=new Element(match[1]);el.value=/\bvalue="([^"]*)"/.exec(match[0])?.[1]||'';for(const a of match[0].matchAll(/([\w-]+)="([^"]*)"/g))el.attributes[a[1]]=a[2];ids.set(el.id,el);this.ids.push(el.id);
      }
    }
    get innerHTML(){return this._html;}
    setAttribute(name,value){this.attributes[name]=String(value);}
    getAttribute(name){return this.attributes[name]??null;}
    append(el){this.children.push(el);}
    focus(){}select(){}click(){}close(){this.open=false;}showModal(){this.open=true;}
    getContext(){return {fillStyle:'',fillRect(){}};}
  }
  for(const id of ['app','storage-alert','demo-banner','demo-return','chapter-progress','journal-button','journal','chapter-passage','photo-viewer','photo-stage','photo-title','photo-zoom-button'])ids.set(id,new Element(id));
  for(const id of ['portrait-castle','portrait-heist','portrait-magic','portrait-island','wanted-painting','ending-painting','atlas-painting','story-castle','story-heist','story-magic','story-island','memory-forest','memory-tower','memory-submarine','memory-potions','memory-fountain','memory-lake','memory-mountain']){const image=new Element(id);image.setAttribute('href','./assets/'+id+'.webp');ids.set(id,image);}
  const document={body:{dataset:{}},querySelector:s=>ids.get(s.slice(1))||null,addEventListener:(n,f)=>events[n]=f,createElement:()=>new Element()};
  const location=new URL(href);
  const context={QUEST_PUBLISH_CONFIG:publish,QUEST_VISUAL_ASSETS:{wanted:true,wantedPoster:true,ending:true,endingOriginal:true,portraits:{castle:true,heist:true,magic:true,island:true},story:{castle:true,heist:true,magic:true,island:true},memories:Object.fromEntries(['forest','tower','submarine','potions','fountain','lake','mountain'].map(key=>[key,'./assets/memories/'+key+'.jpg']))},document,location,URL,URLSearchParams,Blob,console,confirm:()=>true,setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},history:{replaceState:(_a,_b,url)=>{location.href=new URL(url,location.href).href;}},fetch:()=>Promise.resolve({ok:false}),window:{matchMedia:()=>({matches:reduced}),scrollTo(){},print(){context.printed=true;},addEventListener:(n,f)=>windowEvents[n]=f}};
  context.globalThis=context;vm.createContext(context);
  for(const file of ['content.js','engine.js','qr.js','visuals.js','moments.js','ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context,{filename:file});
  return {
    ids,store,context,html:()=>ids.get('app').innerHTML,
    flushTimers:()=>{for(const [id,f]of [...timers]){timers.delete(id);f();}},
    click:(action,id)=>events.click({target:{closest:()=>({dataset:{action,id,photo:id}})}}),
    backdrop:id=>events.click({target:{id}}),
    code:code=>{ids.get('code-input').value=code;events.submit({target:{id:'code-form'},preventDefault(){}});},
    hash:hash=>{location.hash=hash;windowEvents.hashchange();},
    state:()=>JSON.parse(store.get(location.search.includes('demo=1')?'birthday-quest-v2-demo':'birthday-quest-v2')||'null')
  };
}
test('UI completes the actual story, preserves rewards and reaches the final letter',()=>{
  let f=fixture();assert.match(f.html(),/Начать приключение/);
  f.click('start');assert.match(f.html(),/Затерянное королевство/);
  f.code('9999');assert.match(f.ids.get('notice').textContent,/Такого кода нет/);assert.equal(f.state().phase,'carc');
  f.code('1842');f.code('7315');assert.match(f.html(),/Хранительница Каркассона/);
  f=fixture('http://192.168.1.10:8080/',f.store);assert.match(f.html(),/Хранительница Каркассона/);
  f.click('continue');f.code('5029');f.code('8961');f.code('2437');f.click('continue');f.code('6148');f.click('continue');
  assert.match(f.html(),/Неизведанный остров/);assert.equal((f.html().match(/id="notice"/g)||[]).length,1);
  f.click('resource','wool');assert.match(f.html(),/Шерсть/);f.click('hint','wool');assert.match(f.html(),/полка/);f.code('2085');
  for(const code of ['3752','9284','4619','7536'])f.code(code);
  for(const id of ['road','settlement','city'])f.click('build',id);
  assert.match(f.html(),/Открой новый горизонт/);f.code('9473');assert.match(f.html(),/Catan 3D/);f.click('continue');
  assert.match(f.html(),/С днём рождения/);assert.equal(f.state().rewards.length,4);
});
test('new and legacy QR routes are wired and early links do not skip the quest',()=>{
  const f=fixture('http://192.168.1.10:8080/#code=1842');assert.equal(f.state().phase,'tower');
  f.hash('#find=tower');assert.equal(f.state().reward,'badge');
  f.click('continue');f.hash('#code=9473');assert.equal(f.state().phase,'gta');assert.match(f.ids.get('notice').textContent,/другой части/);
});
test('organizer generates 12 spoiler-free cards and blocks printing localhost QR',()=>{
  const f=fixture('http://localhost:8080/#admin');
  assert.equal((f.ids.get('print-cards').innerHTML.match(/class="print-card"/g)||[]).length,12);
  assert.doesNotMatch(f.ids.get('print-cards').innerHTML,/Каркассон|чемодан|штор|серьг|LAAT/);
  for(const r of [...f.context.QUEST_CONTENT.stages,...f.context.QUEST_CONTENT.resources]) {
    const canvas=f.ids.get('card-qr-'+r.id).children[0];assert.ok(canvas.width>=100);assert.equal(canvas.width,canvas.height);
  }
  f.click('print');assert.notEqual(f.context.printed,true);
  f.click('numeric');f.click('print');assert.equal(f.context.printed,true);
});
test('standalone file and demo mode initialize without a server or shared progress',()=>{
  const store=new Map();const f=fixture('file:///tmp/quest.html?demo=1',store);f.click('start');
  assert.ok(store.has('birthday-quest-v2-demo'));assert.equal(store.has('birthday-quest-v2'),false);
  assert.equal(f.ids.get('demo-return').href,'file:///tmp/quest.html#admin');
  const other=fixture('file:///tmp/quest.html',store);assert.match(other.html(),/Начать приключение/);
  other.hash('#admin');assert.match(other.ids.get('print-cards').innerHTML,/numeric-only/);
});
test('wanted portrait is revealed at the end of the robbery and hidden in other chapters',()=>{
  const f=fixture();assert.doesNotMatch(f.html(),/wanted-painting/);
  f.click('start');f.code('1842');f.code('7315');assert.doesNotMatch(f.html(),/wanted-painting/);
  f.click('continue');f.code('5029');f.code('8961');assert.doesNotMatch(f.html(),/wanted-painting/);
  f.code('2437');assert.match(f.html(),/wanted-painting/);assert.match(f.html(),/WANTED/);assert.match(f.html(),/кражу/);
  f.click('continue');assert.doesNotMatch(f.html(),/wanted-painting/);assert.match(f.html(),/Олливандера/);
});
test('design gallery previews every chapter without changing saved progress',()=>{
  const f=fixture();f.click('start');f.code('1842');
  const saved=JSON.stringify([...f.store]);
  for(const id of ['intro','castle','heist','magic','island','wanted','ending']) {
    f.hash('#design='+id);assert.match(f.html(),/design-preview/);assert.match(f.html(),/data-readonly="true"/);
    f.click('start');assert.equal(JSON.stringify([...f.store]),saved);
    if(id==='wanted')assert.match(f.html(),/wanted-painting/);
    if(id==='island')assert.match(f.html(),/terrain-wood/);
  }
  f.hash('');assert.equal(f.state().phase,'tower');assert.match(f.html(),/Тайна башни/);
});
test('a design link containing a code still cannot modify progress',()=>{
  const f=fixture();f.click('start');f.code('1842');const before=JSON.stringify([...f.store]);
  f.hash('#design=wanted&code=7315');assert.equal(JSON.stringify([...f.store]),before);assert.match(f.html(),/wanted-painting/);
});
test('each chapter uses its own portrait and the couple appears only in the epilogue',()=>{
  const f=fixture();assert.doesNotMatch(f.html(),/ending-painting/);f.click('start');
  assert.match(f.html(),/story-castle/);f.code('1842');assert.match(f.html(),/story-castle/);
  f.code('7315');f.click('continue');assert.match(f.html(),/story-heist/);
  f.code('5029');f.code('8961');f.code('2437');assert.match(f.html(),/wanted-painting/);assert.doesNotMatch(f.html(),/ending-painting/);
  f.click('continue');assert.match(f.html(),/story-magic/);f.code('6148');f.click('continue');assert.match(f.html(),/portrait-island/);
  f.click('resource','wood');assert.match(f.html(),/story-island/);
  for(const code of ['3752','9284','4619','7536','2085'])f.code(code);
  for(const id of ['road','settlement','city'])f.click('build',id);
  assert.match(f.html(),/story-island/);f.code('9473');assert.doesNotMatch(f.html(),/ending-painting/);
  f.click('continue');assert.match(f.html(),/ending-painting/);assert.match(f.html(),/Мой любимый напарник/);assert.match(f.html(),/viewBox="0 0 750 1000"/);
});


test('permanent Pages address overrides a stale local QR base without changing game progress',()=>{
  const store=new Map([['birthday-quest-base','http://192.168.1.20:8080/']]);
  const f=fixture('https://nikalexser.github.io/lili2026/#admin',store,{siteUrl:'https://nikalexser.github.io/lili2026/'});
  assert.equal(f.ids.get('base-url').value,'https://nikalexser.github.io/lili2026/');
  assert.match(f.html(),/Постоянный адрес сайта/);
  assert.equal(store.has('birthday-quest-v2'),false);
});
test('Pages subdirectory supports all QR links at the permanent root',()=>{
  const f=fixture('https://nikalexser.github.io/lili2026/#code=1842',new Map(),{siteUrl:'https://nikalexser.github.io/lili2026/'});
  assert.equal(f.state().phase,'tower');assert.equal(f.context.location.pathname,'/lili2026/');
  f.hash('#code=7315');assert.equal(f.state().reward,'badge');
});

test('chapter openings wait for a button at boundaries and never close on a timer',()=>{
  const f=fixture(), gate=f.ids.get('chapter-passage');
  f.click('start');assert.equal(gate.open,true);assert.match(gate.innerHTML,/Королевская грамота/);
  f.flushTimers();assert.equal(gate.open,true);
  const started=f.state();f.click('dismiss-passage');assert.equal(gate.open,false);assert.deepEqual(f.state(),started);
  f.code('1842');assert.equal(gate.open,false);f.code('7315');assert.equal(gate.open,false);
  assert.match(f.html(),/screen is-new/);assert.match(f.html(),/Тайна раскрыта/);
  const reload=fixture('http://192.168.1.10:8080/',f.store);assert.doesNotMatch(reload.html(),/screen is-new/);
  reload.click('continue');assert.equal(reload.ids.get('chapter-passage').open,true);
  assert.match(reload.ids.get('chapter-passage').innerHTML,/Билет на Дикий Запад/);
  reload.flushTimers();assert.equal(reload.ids.get('chapter-passage').open,true);assert.equal(reload.state().phase,'gta');
  reload.click('dismiss-passage');assert.equal(reload.ids.get('chapter-passage').open,false);
  reload.code('5029');reload.code('8961');reload.code('2437');reload.click('continue');
  assert.match(reload.ids.get('chapter-passage').innerHTML,/Волшебная почта/);
  reload.hash('#admin');assert.equal(reload.ids.get('chapter-passage').open,false);
  reload.flushTimers();assert.equal(reload.ids.get('chapter-passage').open,false);
});
test('reduced motion keeps the chapter opening readable until dismissed',()=>{
  const f=fixture('https://example.test/',new Map(),{},true);f.click('start');
  assert.equal(f.ids.get('chapter-passage').open,true);f.flushTimers();assert.equal(f.ids.get('chapter-passage').open,true);
  f.click('dismiss-passage');assert.equal(f.ids.get('chapter-passage').open,false);assert.match(f.html(),/Затерянное королевство/);
});
test('buildings stay on the island after reload, including the final city puzzle',()=>{
  let f=fixture();f.click('start');f.code('1842');f.code('7315');f.click('continue');
  f.code('5029');f.code('8961');f.code('2437');f.click('continue');f.code('6148');f.click('continue');
  assert.match(f.html(),/построек пока нет/);assert.doesNotMatch(f.html(),/class="chart-road"/);
  for(const code of ['3752','9284','4619','7536','2085'])f.code(code);
  for(const [i,id]of ['road','settlement','city'].entries()) {
    f.click('build',id);assert.match(f.html(),new RegExp('data-fresh="'+id+'"'));
    const saved=f.state();f.click('build',id);assert.deepEqual(f.state(),saved);
    f=fixture('https://example.test/',f.store);assert.match(f.html(),new RegExp('data-built="'+(i+1)+'"'));
    assert.match(f.html(),/class="chart-road"/);assert.match(f.html(),/data-fresh=""/);
    if(i>0)assert.match(f.html(),/chart-settlement chart-building/);
    if(i===2){assert.match(f.html(),/chart-city chart-building/);assert.equal(f.state().phase,'final');}
  }
  f.code('9473');f.click('continue');assert.equal(f.state().phase,'epilogue');
});
test('journal keepsakes follow earned rewards without revealing the other gifts',()=>{
  let f=fixture();f.click('journal');let html=f.ids.get('journal').innerHTML;
  assert.equal((html.match(/class="keepsake [^\"]+ sealed"/g)||[]).length,4);
  assert.doesNotMatch(html,/Colt Express|Catan 3D|Стилус|Билет на Дикий Запад/);
  f.click('close-journal');f.click('start');f.code('1842');f.code('7315');
  f=fixture('https://example.test/',f.store);f.click('journal');html=f.ids.get('journal').innerHTML;
  assert.match(html,/Герб королевства/);assert.equal((html.match(/class="keepsake [^\"]+ unlocked"/g)||[]).length,1);
});
test('effect previews and all construction previews leave actual progress unchanged',()=>{
  const f=fixture();f.click('start');f.code('1842');const saved=JSON.stringify([...f.store]);
  for(const id of ['gift','wanted','island-road','island-settlement','island-city']) {
    f.hash('#design='+id);assert.equal(JSON.stringify([...f.store]),saved);
    if(id==='island-city')assert.match(f.html(),/chart-city chart-building/);
    f.click('preview-passage','3');assert.equal(f.ids.get('chapter-passage').open,true);
    f.click('dismiss-passage');assert.equal(JSON.stringify([...f.store]),saved);
    f.click('design-replay');assert.equal(JSON.stringify([...f.store]),saved);
  }
  f.hash('');assert.equal(f.state().phase,'tower');
});

test('direct transition preview opens visibly without starting or changing the quest',()=>{
  const f=fixture('https://example.test/#design=castle&transition=1');
  assert.equal(f.ids.get('chapter-passage').open,true);assert.match(f.ids.get('chapter-passage').innerHTML,/Королевская грамота/);
  assert.equal(f.store.has('birthday-quest-v2'),false);f.click('dismiss-passage');
  assert.equal(f.store.has('birthday-quest-v2'),false);
});
test('heist clues name the hiding places without naming the unrevealed gift',()=>{
  const f=fixture();f.click('start');assert.doesNotMatch(f.html(),/Значок Carcassonne|Colt Express|Catan 3D/);
  f.code('1842');f.code('7315');f.click('continue');
  f.code('5029');assert.match(f.html(),/Тихий перрон/);assert.doesNotMatch(f.html(),/Кольт|Colt Express|Catan 3D/);
  f.code('8961');assert.doesNotMatch(f.html(),/Кольт|Colt Express|Catan 3D/);
  f.code('2437');assert.match(f.html(),/Colt Express/);
});

test('photo viewer opens original assets, zooms and closes without changing quest progress',()=>{
  const f=fixture();f.click('start');f.click('dismiss-passage');const saved=JSON.stringify([...f.store]);
  f.click('open-photo','castle');assert.equal(f.ids.get('photo-viewer').open,true);
  assert.equal(f.ids.get('photo-image').getAttribute('src'),'./assets/portrait-castle.webp');
  assert.equal(f.ids.get('photo-viewer').dataset.zoomed,'false');
  f.click('zoom-photo');assert.equal(f.ids.get('photo-viewer').dataset.zoomed,'true');
  assert.equal(f.ids.get('photo-zoom-button').getAttribute('aria-pressed'),'true');
  f.click('zoom-photo');assert.equal(f.ids.get('photo-viewer').dataset.zoomed,'false');
  f.click('close-photo');assert.equal(f.ids.get('photo-viewer').open,false);
  for(const target of ['photo-stage','photo-viewer']){f.click('open-photo','castle');f.backdrop(target);assert.equal(f.ids.get('photo-viewer').open,false);}
  assert.equal(JSON.stringify([...f.store]),saved);assert.equal(f.state().phase,'carc');
  f.click('open-photo','missing');assert.equal(f.ids.get('photo-viewer').open,false);
});
test('design preview disables game controls while photos remain openable, including the finale',()=>{
  const f=fixture();f.click('start');f.click('dismiss-passage');const saved=JSON.stringify([...f.store]);
  f.hash('#design=castle');assert.match(f.html(),/<input disabled/);
  assert.match(f.html(),/<button type="button" class="photo-open" data-action="open-photo"/);
  f.click('open-photo','castle');assert.equal(f.ids.get('photo-viewer').open,true);f.click('close-photo');
  for(const [view,key,asset]of [['wanted','wanted','wanted-painting'],['ending','ending','ending-painting'],['intro','atlas','atlas-painting']]) {
    f.hash('#design='+view);f.click('open-photo',key);assert.equal(f.ids.get('photo-viewer').open,true);
    assert.equal(f.ids.get('photo-image').getAttribute('src'),'./assets/'+asset+'.webp');
  }
  f.hash('');assert.equal(f.ids.get('photo-viewer').open,false);assert.equal(JSON.stringify([...f.store]),saved);
});

test('episodes change with the story and survive reload without moving saved progress',()=>{
  let f=fixture();f.click('start');f.click('dismiss-passage');
  assert.match(f.html(),/data-photo="story-carc"/);assert.match(f.html(),/data-photo="memory-forest"/);
  f.code('1842');assert.match(f.html(),/data-photo="story-tower"/);assert.match(f.html(),/data-photo="memory-tower"/);
  f=fixture('https://example.test/',f.store);assert.match(f.html(),/data-photo="story-tower"/);
  f.code('7315');assert.match(f.html(),/data-photo="story-badge"/);f.click('continue');
  for(const [code,key] of [['5029','depot'],['8961','loot']]) {f.code(code);assert.match(f.html(),new RegExp('data-photo="story-'+key+'"'));}
  f.code('2437');f.click('continue');assert.match(f.html(),/data-photo="story-wand"/);
  f.code('6148');assert.match(f.html(),/data-photo="story-stylus"/);
});

test('episode viewer isolates the selected frame and all seven originals stay openable',()=>{
  const f=fixture();f.click('start');f.code('1842');const saved=JSON.stringify([...f.store]);
  f.click('open-photo','story-tower');assert.equal(f.ids.get('photo-viewer').open,true);
  assert.equal(f.ids.get('photo-image').getAttribute('viewBox'),'500 0 500 500');
  assert.match(f.ids.get('photo-stage').innerHTML,/<use href="#story-castle"/);
  f.click('zoom-photo');assert.equal(f.ids.get('photo-viewer').dataset.zoomed,'true');f.click('close-photo');
  for(const key of ['forest','tower','submarine','potions','fountain','lake','mountain']) {
    f.click('open-photo','memory-'+key);assert.equal(f.ids.get('photo-viewer').open,true);
    assert.equal(f.ids.get('photo-image').getAttribute('src'),'./assets/memories/'+key+'.jpg');f.click('close-photo');
  }
  assert.equal(JSON.stringify([...f.store]),saved);
});

test('every episode preview is read only and uses the corresponding scene and memory',()=>{
  const f=fixture();f.click('start');const saved=JSON.stringify([...f.store]);
  for(const [key,scene] of Object.entries(f.context.QuestVisual.episodes)) {
    f.hash('#design='+scene.world+'&scene='+key);
    assert.match(f.html(),new RegExp('data-episode="'+key+'"'));
    assert.match(f.html(),new RegExp('data-photo="memory-'+scene.memory+'"'));
    assert.doesNotMatch(f.html(),/<button disabled[^>]*class="scene-memory"/);
    assert.equal(JSON.stringify([...f.store]),saved);
  }
});

test('normal play reaches all sixteen frames and visibly includes all seven new photos',()=>{
  const f=fixture(), frames=new Set(), originals=new Set(), V=f.context.QuestVisual;
  function capture() {
    const gate=f.ids.get('chapter-passage');
    const html=f.html()+(gate.open?gate.innerHTML:'');
    for(const [,key]of html.matchAll(/data-photo="([^"]+)"/g)) {
      const photo=V.photos[key];if(photo?.viewBox)frames.add(photo.id+'|'+photo.viewBox);
      if(key.startsWith('memory-')) {
        originals.add(key.slice(7));assert.match(html,new RegExp('src="\\./assets/memories/'+key.slice(7)+'\\.jpg"'));
      }
    }
    if(gate.open){f.click('dismiss-passage');assert.equal(gate.open,false);}
  }
  f.click('start');capture();
  for(const code of ['1842','7315']){f.code(code);capture();}
  f.click('continue');capture();
  for(const code of ['5029','8961','2437']){f.code(code);capture();}
  f.click('continue');capture();f.code('6148');capture();f.click('continue');capture();
  for(const [id,code]of [['wood','3752'],['brick','9284'],['ore','4619'],['grain','7536'],['wool','2085']]) {
    f.click('resource',id);capture();f.code(code);capture();
  }
  for(const id of ['road','settlement','city']){f.click('build',id);capture();}
  f.code('9473');capture();f.click('continue');capture();
  assert.equal(f.state().phase,'epilogue');assert.equal(frames.size,16);
  assert.deepEqual([...originals].sort(),['forest','tower','submarine','potions','fountain','lake','mountain'].sort());
});

test('wand discovery waits for dismissal and never consumes the following chapter action',()=>{
  const f=fixture();f.click('start');f.code('1842');f.code('7315');f.click('continue');
  for(const code of ['5029','8961','2437'])f.code(code);f.click('continue');f.click('dismiss-passage');
  f.code('6148');const gate=f.ids.get('chapter-passage'),saved=f.state();
  assert.equal(gate.open,true);assert.match(gate.innerHTML,/data-photo="story-magic-wand"/);
  f.flushTimers();assert.equal(gate.open,true);f.click('dismiss-passage');
  assert.deepEqual(f.state(),saved);assert.equal(f.state().reward,'stylus');
  f.click('continue');assert.equal(f.state().phase,'island');assert.equal(gate.open,true);
});

test('1111 completes the UI route, including the selected island resource and final reward',()=>{
  let f=fixture();f.click('start');f.click('dismiss-passage');
  for(let i=0;i<6;i++) {
    f.code('1111');f.click('dismiss-passage');
    if(f.state().reward){f.click('continue');f.click('dismiss-passage');}
  }
  assert.equal(f.state().phase,'island');
  f.click('resource','wool');f.code('1111');
  assert.deepEqual(f.state().collected,['wool']);
  f.click('resource','ore');f.hash('#code=1111');
  assert.deepEqual(f.state().collected,['wool','ore']);
  f=fixture('http://192.168.1.10:8080/',f.store);
  for(let i=0;i<3;i++)f.code('1111');
  assert.equal(f.state().collected.length,5);
  for(const id of ['road','settlement','city'])f.click('build',id);
  f.code('1111');assert.equal(f.state().reward,'catan');f.click('continue');
  assert.match(f.html(),/С днём рождения/);assert.equal(f.state().rewards.length,4);
  f.click('reset');assert.equal(f.state().phase,'intro');
  assert.deepEqual(f.state().rewards,[]);assert.deepEqual(f.state().built,[]);
  assert.doesNotMatch(f.html(),/is-new/);
});

test('reset cancellation preserves progress; confirmation clears saved progress and open overlays',()=>{
  const f=fixture();f.click('start');f.click('dismiss-passage');
  f.code('1111');f.code('1111');
  const saved=f.store.get('birthday-quest-v2');
  f.context.confirm=()=>false;f.click('reset');
  assert.equal(f.store.get('birthday-quest-v2'),saved);assert.equal(f.state().reward,'badge');
  f.context.confirm=()=>true;
  for(const id of ['journal','chapter-passage','photo-viewer'])f.ids.get(id).showModal();
  f.click('reset');
  for(const id of ['journal','chapter-passage','photo-viewer'])assert.equal(f.ids.get(id).open,false);
  assert.deepEqual(f.state(),JSON.parse(JSON.stringify(f.context.QuestEngine.initial())));
  assert.match(f.html(),/Начать приключение/);
  assert.match(fixture('http://192.168.1.10:8080/',f.store).html(),/Начать приключение/);
  f.click('start');assert.equal(f.state().phase,'carc');
});

test('reset keeps organizer view, isolates demo saves and stays inactive in design previews',()=>{
  const store=new Map([['birthday-quest-base','http://192.168.1.10:8080/'],['unrelated','keep']]);
  const live=fixture('http://192.168.1.10:8080/',store);live.click('start');live.code('1111');
  const liveSave=store.get('birthday-quest-v2');
  const demo=fixture('http://192.168.1.10:8080/?demo=1',store);demo.click('start');
  demo.hash('#admin');demo.click('reset');
  assert.equal(demo.state().phase,'intro');assert.match(demo.html(),/Подготовить приключение/);
  assert.match(demo.ids.get('admin-notice').textContent,/сброшен/);
  assert.equal(store.get('birthday-quest-v2'),liveSave);
  assert.equal(store.get('birthday-quest-base'),'http://192.168.1.10:8080/');assert.equal(store.get('unrelated'),'keep');
  live.hash('#design=island');live.click('reset');
  assert.equal(store.get('birthday-quest-v2'),liveSave);
});


