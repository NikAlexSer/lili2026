(function () {
  'use strict';
  const C = QUEST_CONTENT, E = QuestEngine.create(C), V = QuestVisual, M = QuestMoments;
  const PUBLISH=typeof QUEST_PUBLISH_CONFIG==='undefined'?{}:QUEST_PUBLISH_CONFIG;
  const demo = new URLSearchParams(location.search).get('demo') === '1';
  const KEY = 'birthday-quest-v2' + (demo ? '-demo' : '');
  const app = document.querySelector('#app');
  let selected = null, state = E.initial(), storageWorks = true, notice = null, printMode = 'qr';
  let base = '', connectionsLoaded = false, connections = [];
  let freshReward = null, freshBuild = null, freshEnding = false;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    star: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
    castle: '<path d="M3 21V9h5v4h8V9h5v12ZM3 9V4h2v2h2V4h2v5M15 9V4h2v2h2V4h2v5M10 21v-5h4v5M9 13V6h6v7M11 6V2h2v4"/>',
    tower: '<path d="M5 22V8h14v14M3 8V2h4v3h3V2h4v3h3V2h4v6ZM9 22v-5a3 3 0 0 1 6 0v5M9 11h1m4 0h1"/>',
    train: '<path d="M5 17V7a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3ZM5 11h14M8 20l-3 3m11-3 3 3M8 6h8M8 16h1m6 0h1"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 5h4m-3 14h2M9 9h6m-6 4h4"/>',
    suitcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M7 7v14M17 7v14M10 11h4"/>',
    wand: '<path d="m3 21 12-12 3 3L6 24m4-10 3 3M17 2v4m-2-2h4M21 6v4m-2-2h4M7 3v6M4 6h6"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16 8-2 6-6 2 2-6ZM12 2v2m0 16v2M2 12h2m16 0h2"/>',
    horizon: '<path d="M2 16h20M4 20h16M6 16a6 6 0 0 1 12 0M12 2v4M3 7l3 3m15-3-3 3"/>',
    road: '<path d="m8 2-5 20m13-20 5 20M12 2v3m0 4v4m0 4v5"/>',
    house: '<path d="m2 11 10-9 10 9M5 9v13h14V9M10 22v-8h4v8"/>',
    city: '<path d="M2 22h20M4 22V9h6v13M10 22V2h10v20M7 12v2m0 3v2M13 6h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1"/>',
    book: '<path d="M12 5C9 2 4 2 2 3v17c3-1 7-1 10 2 3-3 7-3 10-2V3c-2-1-7-1-10 2Zm0 0v17"/>',
    check: '<path d="m5 12 4 4L20 5"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    lock: '<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3"/>',
    heart: '<path d="M20.5 4.5a5 5 0 0 0-7.1 0L12 6l-1.4-1.5a5 5 0 0 0-7.1 7.1L12 21l8.5-9.4a5 5 0 0 0 0-7.1Z"/>'
  };
  function icon(name, size = 26) { return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`; }
  const stageIcons = {carc:'castle',tower:'tower',gta:'phone',depot:'train',loot:'suitcase',wand:'wand',final:'horizon'};
  function chapter() {
    if (state.reward) return C.rewards.findIndex(r => r.id === state.reward);
    if (state.phase === 'island' || state.phase === 'epilogue') return 3;
    return E.stages.get(state.phase)?.chapter ?? 0;
  }
  function storeState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageWorks = true; }
    catch { storageWorks = false; }
    document.querySelector('#storage-alert').hidden = storageWorks;
  }
  try { const raw=localStorage.getItem(KEY); try {state=E.normalize(JSON.parse(raw));} catch {state=E.initial();} }
  catch { storageWorks = false; }
  try { base = localStorage.getItem('birthday-quest-base') || ''; } catch {}
  const permanentBase=normalizeBase(PUBLISH.siteUrl);
  if (permanentBase) base=permanentBase;
  else if (!base && /^https?:$/.test(location.protocol)) base = location.origin + location.pathname;
  document.querySelector('#storage-alert').hidden = storageWorks;
  document.querySelector('#demo-banner').hidden = !demo;
  const returnUrl=new URL(location.href);returnUrl.searchParams.delete('demo');returnUrl.hash='admin';
  document.querySelector('#demo-return').href=returnUrl.href;
  const btn = (text, action, cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${text}</button>`;
  function artwork() { return V.cover(); }
  function lockedPreview(html) {
    return html.replace(/<(button|input|select|textarea)\b([^>]*)>/g,(markup,tag,attrs)=>
      /\bdata-action="open-photo"/.test(attrs)?markup:`<${tag} disabled${attrs}>`);
  }
  function closePhoto() {
    const dialog=document.querySelector('#photo-viewer');
    if (dialog?.open) dialog.close();
  }
  function openPhoto(key) {
    const photo=V.photos[key];
    if (!photo?.id) return;
    const source=photo.src||document.querySelector('#'+photo.id)?.getAttribute('href');
    if (!source) return;
    const dialog=document.querySelector('#photo-viewer');
    document.querySelector('#photo-title').textContent=photo.title;
    document.querySelector('#photo-stage').innerHTML=photo.viewBox
      ? `<svg id="photo-image" viewBox="${photo.viewBox}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escape(photo.title)}" data-action="zoom-photo"><use href="#${photo.id}"/></svg>`
      : `<img id="photo-image" src="${escape(source)}" alt="${escape(photo.title)}" data-action="zoom-photo" decoding="async">`;
    dialog.dataset.zoomed='false';
    const zoom=document.querySelector('#photo-zoom-button');
    zoom.textContent='Увеличить';zoom.setAttribute('aria-pressed','false');
    if (!dialog.open) dialog.showModal();
  }
  function zoomPhoto() {
    const dialog=document.querySelector('#photo-viewer');
    if (!dialog?.open) return;
    const zoomed=dialog.dataset.zoomed!=='true';
    dialog.dataset.zoomed=String(zoomed);
    const zoom=document.querySelector('#photo-zoom-button');
    zoom.textContent=zoomed?'Уместить':'Увеличить';zoom.setAttribute('aria-pressed',String(zoomed));
    const stage=document.querySelector('#photo-stage');
    stage.scrollTo?.({left:zoomed?(stage.scrollWidth-stage.clientWidth)/2:0,top:zoomed?(stage.scrollHeight-stage.clientHeight)/2:0,behavior:'instant'});
  }
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function closePassage() {
    const dialog = document.querySelector('#chapter-passage');
    if (dialog?.open) dialog.close();
  }
  function openPassage(index) {
    closePassage();
    const dialog = document.querySelector('#chapter-passage');
    if (!dialog) return;
    dialog.innerHTML = M.passage(index, icon);
    dialog.showModal();
  }
  function openDiscovery(id) {
    const html=M.discovery(id);
    if (!html) return;
    closePassage();
    const dialog=document.querySelector('#chapter-passage');
    if (!dialog) return;
    dialog.innerHTML=html;
    dialog.showModal();
  }

  function flashMarkup() { return notice ? `<div id="notice" role="status" class="notice ${escape(notice.kind)}">${escape(notice.message)}</div>` : '<div id="notice" role="status" class="notice"></div>'; }
  function showNotice(message, kind = 'info') {
    notice = {message, kind};
    const el = document.querySelector('#notice');
    if (el) { el.textContent = message; el.className = 'notice ' + kind; }
  }
  function entry() {
    return `<p class="instruction">Нашла карточку? Открой её QR камерой телефона или введи код здесь.</p><form id="code-form"><label class="sr-only" for="code-input">Четырёхзначный код тайника</label><div class="code-row"><input id="code-input" name="code" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{4}" maxlength="4" placeholder="••••" aria-describedby="notice" required><button class="btn" type="submit">Подтвердить</button></div></form>${flashMarkup()}`;
  }
  function hints(item) {
    const n = state.hints[item.id] || 0;
    return `<div class="hint-box">${n ? `<p>${escape(item.hints[n-1])}</p>` : ''}${n < 2 ? btn(n ? 'Ещё подсказка' : 'Нужна подсказка', 'hint', 'quiet', `data-id="${item.id}"`) : '<p class="small">Это точное место тайника.</p>'}</div>`;
  }
  function intro() {
    const names=['Королевство','Ограбление','Магия','Экспедиция'];
    const desc=['Камень и тайна','Дело особой важности','Палочка выбирает','За новым горизонтом'];
    return `<section class="screen intro-screen"><div class="intro"><div class="intro-copy"><div class="eyebrow">Посвящается моей любимой</div><h1>Четыре мира.<br><em>Одна волшебница.</em></h1><p class="prose">${escape(C.intro)}</p>${btn('Начать приключение', 'start')}<div class="intro-facts"><span>4 главы</span><span>12 тайников</span><span>В своём темпе</span></div></div>${artwork()}</div><div class="worlds">${C.chapters.map((c,i) => `<div class="world"><div class="world-thumb">${V.atlas(c.theme)}</div><div><small>ГЛАВА ${['I','II','III','IV'][i]}</small><span>${names[i]}</span><span class="world-desc">${desc[i]}</span></div></div>`).join('')}</div></section>`;
  }

  function puzzle(item, resource = false, episode = item.id) {
    const c = C.chapters[resource ? 3 : item.chapter];
    const found = resource && state.collected.includes(item.id);
    const stamp=['ЛИЧНОЕ ПОСЛАНИЕ','СЕКРЕТНО','ВОЛШЕБНАЯ ПОЧТА','ЭКСПЕДИЦИЯ'][resource?3:item.chapter];
    return `<section class="puzzle screen"><div class="chapter-label eyebrow">${escape(c.label)}</div>${resource ? btn('К острову', 'map', 'quiet back-link') : ''}<div class="chapter-layout"><aside class="chapter-artwork large-artwork">${V.banner(c.theme,escape(c.title),resource?'На неизведанных землях':'Атлас наших приключений',episode)}</aside><article class="puzzle-card"><div class="puzzle-heading"><div class="seal">${resource ? V.resource(item.id,true) : icon(stageIcons[item.id],36)}</div><span class="eyebrow">${resource ? 'Поиск припасов' : 'Послание для тебя'}</span><span class="dispatch-stamp">${stamp}</span></div><h1>${escape(item.title)}</h1>${item.id==='final'?M.islandPlan(state.built,freshBuild):''}<p class="story-text">${escape(item.text)}</p>${found ? `<div class="found-seal">${icon('check',18)} Припасы уже найдены: +${item.amount}</div>${btn('Вернуться к острову','map','secondary wide')}${flashMarkup()}` : entry()+hints(item)}</article></div></section>`;
  }

  function reward(reveal = freshReward) {
    const r = C.rewards.find(x => x.id === state.reward);
    const c = C.chapters[C.rewards.indexOf(r)];
    const revealClass = reveal === r.id ? ' is-new' : '';
    const stamp = `<div class="reward-stamp">${icon('check',18)} Тайна раскрыта</div>`;
    if (r.id==='colt') {
      const hasPortrait=typeof QUEST_VISUAL_ASSETS!=='undefined' && QUEST_VISUAL_ASSETS.wanted;
      return `<section class="reward reward-wanted screen${revealClass}"><div class="wanted-side">${V.wanted(hasPortrait)}</div><div class="reward-copy">${stamp}<div class="eyebrow">Операция завершена</div><div class="gift-label" style="margin-top:18px">Сокровище ${state.rewards.length} из 4 · ${escape(r.gift)}</div><h1>${escape(r.title)}</h1><p class="prose">${escape(r.text)}</p><p class="transition-note">${escape(r.transition)}</p>${btn('Продолжить','continue')}${flashMarkup()}</div></section>`;
    }
    return `<section class="reward reward-with-art screen${revealClass}"><div class="reward-scene large-artwork">${V.banner(c.theme,escape(c.title),'Ещё одна страница нашей истории',r.id)}</div><div class="reward-text">${stamp}<div class="eyebrow">Достижение разблокировано</div><div class="reward-medal">${icon(r.icon,64)}</div><div class="gift-label">Сокровище ${state.rewards.length} из 4 · ${escape(r.gift)}</div><h1>${escape(r.title)}</h1><p class="prose">${escape(r.text)}</p><p class="transition-note">${escape(r.transition)}</p>${btn('Продолжить','continue')}${flashMarkup()}</div></section>`;
  }

  function island(buildEffect = freshBuild) {
    const count = state.collected.length, stock = E.inventory(state), next = C.buildings[state.built.length];
    return `<section class="island screen"><div class="island-illustration large-artwork">${V.banner('island','За новым горизонтом','Глава IV · Экспедиция',state.built.at(-1)||'island')}</div><div class="island-body"><div class="island-header"><h1>Неизведанный остров</h1><p class="muted">Пять ресурсов спрятаны где-то рядом. Выбирай любую землю, читай её загадку и отправляйся на поиски.</p></div><div class="island-map-frame"><div class="resource-map" aria-label="Земли острова">${C.resources.map(r => `<button class="tile terrain-${r.id} ${state.collected.includes(r.id) ? 'found' : ''}" data-action="resource" data-id="${r.id}" aria-label="${r.title}, ${state.collected.includes(r.id) ? 'найдено' : 'исследовать'}"><span class="tile-content">${V.resource(r.id)}<strong>${r.title}</strong><small>${state.collected.includes(r.id) ? '✓ Найдено' : 'Исследовать'}</small></span></button>`).join('')}</div></div><div class="eyebrow" style="text-align:center">Исследовано земель: ${count} / 5</div><div class="inventory" aria-label="Запасы ресурсов">${C.resources.map(r => `<div class="stock" title="${r.title}">${V.resource(r.id,true)}<span class="sr-only">${r.title}: </span>${stock[r.id]}</div>`).join('')}</div>${count === 5 ? flashMarkup() : ''}${M.islandPlan(state.built,buildEffect)}<div class="construction"><div class="build-track">${C.buildings.map(b => `<div class="${state.built.includes(b.id) ? 'done' : ''}">${icon(state.built.includes(b.id) ? 'check' : b.icon,21)}${b.title}</div>`).join('')}</div><h2>${count < 5 ? 'Сначала — припасы' : next?'Построить: '+next.title:'Город построен'}</h2><p class="build-description">${count < 5 ? 'Найди все пять видов ресурсов. Затем проложи дорогу, основай поселение и преврати его в город.' : next?next.text:'Наш остров обрёл свой город. Пора открыть новый горизонт.'}</p>${count === 5 && next ? `<div class="cost">${Object.entries(next.cost).map(([id,n]) => `<span>${V.resource(id,true)} ${n} ${E.resources.get(id).title.toLowerCase()}</span>`).join('')}</div>${btn('Построить '+(next.id==='road'?'дорогу':next.title.toLowerCase()),'build','wide',`data-id="${next.id}"`)}` : '<p class="small muted" style="margin-bottom:0">Одна найденная карточка даёт весь запас своего ресурса.</p>'}</div>${count < 5 ? `<div class="divider"></div><div class="small muted">Уже нашла карточку, но открыта карта?</div>${entry()}` : ''}</div></section>`;
  }

  function achievements(locked = false) {
    return `<div class="achievement-grid">${C.rewards.map(r => {
      const has = state.rewards.includes(r.id);
      return has ? `<div class="achievement">${icon(r.icon,32)}<div><strong>${escape(r.title)}</strong><small>${escape(r.gift)}</small></div></div>` : (locked ? `<div class="achievement locked">${icon('lock',28)}<div><strong>Неизвестное сокровище</strong><small>Ещё ждёт тебя</small></div></div>` : '');
    }).join('')}</div>`;
  }
  function ending() {
    const memory=V.finale();
    return `<section class="ending screen${freshEnding?' is-new':''}"><div class="reward-medal">${icon('heart',60)}</div><div class="eyebrow">Все четыре мира открыты</div><h1>С днём рождения,<br>любимая!</h1><div class="ending-body ${memory?'has-memory':''}">${memory}<div class="ending-letter"><p class="prose">${escape(C.ending)}</p></div></div>${achievements()}<p class="small muted">Приключение завершено. А наша история продолжается.</p></section>`;
  }
  function applyAction(action) {
    const result = E.transition(state, action);
    if (!result.changed) { showNotice(result.message, result.kind); return false; }
    const previousPhase = state.phase, previousChapter = chapter(), previousReward = state.reward;
    closePassage();
    freshReward = result.state.reward && result.state.reward !== previousReward ? result.state.reward : null;
    freshBuild = action.type === 'build' ? action.id : null;
    freshEnding = action.type === 'continue' && result.state.phase === 'epilogue';
    state = result.state; storeState();
    notice = result.message ? {message:result.message,kind:result.kind} : null;
    if (action.type === 'code') selected = null;
    render();
    if (action.type === 'build') {
      const map=document.querySelector('#island-development');
      map?.focus?.({preventScroll:true});
      map?.scrollIntoView?.({block:'center',behavior:reducedMotion()?'instant':'smooth'});
    }
    else if (previousPhase !== state.phase || action.type === 'continue') window.scrollTo(0,0);
    if ((action.type==='start' || action.type==='continue') && state.phase!=='epilogue' && (previousPhase==='intro' || previousChapter!==chapter())) openPassage(chapter());
    else if (action.type==='code' && previousPhase==='wand' && state.reward==='stylus') openDiscovery('wand');
    return true;
  }
  function render() {
    if (location.hash.startsWith('#design')) {renderDesign();return;}
    const adminMode = location.hash === '#admin';
    const c = chapter();
    document.body.dataset.page = adminMode?'admin':state.reward?'reward-'+state.reward:state.phase;
    document.body.dataset.theme = adminMode ? 'castle' : state.phase === 'epilogue' && !state.reward ? 'ending' : C.chapters[c].theme;
    document.querySelector('#chapter-progress').innerHTML = state.phase === 'intro' || adminMode ? '' : C.chapters.map((x,i) => `<span class="${i<c?'complete':i===c?'active':''}" title="${escape(x.label)}"></span>`).join('');
    document.querySelector('#journal-button').hidden = adminMode;
    if (adminMode) { renderAdmin(); return; }
    if (state.reward) app.innerHTML = reward();
    else if (state.phase === 'intro') app.innerHTML = intro();
    else if (state.phase === 'island') app.innerHTML = selected ? puzzle(E.resources.get(selected), true) : island();
    else if (state.phase === 'epilogue') app.innerHTML = ending();
    else app.innerHTML = puzzle(E.stages.get(state.phase));
    document.title = state.phase === 'intro' ? C.title : state.phase === 'epilogue' ? 'С днём рождения, любимая!' : 'Твоё приключение';
  }
  function normalizeBase(value) {
    try {
      const u = new URL(value);
      if (!['http:','https:'].includes(u.protocol) || u.username || u.password) return null;
      u.hash = ''; u.search = '';
      return u.href;
    } catch { return null; }
  }
  function renderDesign() {
    const previewParams=new URLSearchParams(location.hash.slice(1));
    const selectedView=previewParams.get('design') || 'intro';
    const sceneKey=previewParams.get('scene');
    const views=[['intro','Начало'],['castle','Королевство'],['heist','Ограбление'],['magic','Магия'],['island','Остров'],['gift','Награда'],['wanted','WANTED'],['ending','Финал']];
    const liveState=state;
    state=E.initial();state.phase='carc';
    let content,theme='castle';
    if (selectedView==='heist') {state.phase='gta';theme='heist';content=puzzle(E.stages.get('gta'));}
    else if (selectedView==='magic') {state.phase='wand';theme='magic';content=puzzle(E.stages.get('wand'));}
    else if (selectedView.startsWith('island')) {
      state.phase='island';theme='island';
      const builtId=selectedView.slice(7), level=C.buildings.findIndex(b=>b.id===builtId)+1;
      state.collected=level?C.resources.map(r=>r.id):['wood','brick'];
      state.built=C.buildings.slice(0,level).map(b=>b.id);content=island(level?builtId:null);
    }
    else if (selectedView==='castle') content=puzzle(E.stages.get('carc'));
    else if (selectedView==='gift') {state.phase='gta';state.rewards=['badge'];state.reward='badge';content=reward('badge');}
    else if (selectedView==='wanted') {state.phase='wand';state.rewards=['badge','colt'];state.reward='colt';theme='heist';content=reward('colt');}
    else if (selectedView==='ending') {state.phase='epilogue';state.rewards=C.rewards.map(x=>x.id);theme='ending';content=ending();}
    else {state.phase='intro';content=intro();}
    const scene=V.episodes[sceneKey];
    if (scene && scene.world===theme && selectedView!=='intro' && selectedView!=='ending') {
      const item=E.stages.get(sceneKey), resource=E.resources.get(sceneKey);
      const gift=C.rewards.find(r=>r.id===sceneKey);
      if (gift) {state.reward=gift.id;state.rewards=C.rewards.slice(0,C.rewards.indexOf(gift)+1).map(r=>r.id);content=reward(null);}
      else if (resource) content=puzzle(resource,true);
      else if (item) {if(sceneKey==='final')state.built=C.buildings.map(b=>b.id);content=puzzle(item);}
      else if (C.buildings.some(b=>b.id===sceneKey)) {state.built=C.buildings.slice(0,C.buildings.findIndex(b=>b.id===sceneKey)+1).map(b=>b.id);content=island();}
      else if(sceneKey==='island') content=island();
      else content=puzzle(E.stages.get(theme==='castle'?'carc':theme==='heist'?'gta':'wand'),false,sceneKey);
    }
    state=liveState;
    const viewTab=selectedView.startsWith('island')?'island':selectedView;
    const transitionIndex=C.chapters.findIndex(c=>c.theme===theme);
    const effects=(selectedView!=='intro' && selectedView!=='ending'?btn('Показать переход главы','preview-passage','secondary',`data-id="${transitionIndex}"`):'')+(['gift','wanted'].includes(selectedView)?btn('Повторить появление награды','design-replay','secondary'):'')+(viewTab==='island'?C.buildings.map(b=>btn(b.title,'design-view','secondary',`data-id="island-${b.id}"`)).join(''):'');
    const episodeLinks=selectedView==='intro'||selectedView==='ending'?'':Object.entries(V.episodes).filter(([,s])=>s.world===theme).map(([key,s])=>btn(s.title,'design-episode','secondary'+(sceneKey===key?' selected':''),`data-id="${key}"`)).join('');
    document.body.dataset.theme=theme;document.body.dataset.page='design';
    document.querySelector('#journal-button').hidden=true;
    document.querySelector('#chapter-progress').innerHTML='';
    document.title='Оформление приключения';
    app.innerHTML=`<div class="design-toolbar"><div><span class="eyebrow">Атлас наших приключений</span><p>Просмотр оформления · прогресс квеста не меняется</p></div>${btn('К подготовке','play-admin','secondary')}<div class="design-tabs">${views.map(([id,label])=>`<button type="button" data-action="design-view" data-id="${id}" class="${id===viewTab?'selected':''}" aria-pressed="${id===viewTab}">${label}</button>`).join('')}</div><div class="design-effects">${effects}</div>${episodeLinks?`<div class="design-episodes" aria-label="Сцены главы">${episodeLinks}</div>`:''}</div><div class="design-preview" data-readonly="true">${lockedPreview(content)}</div>`;
    if (new URLSearchParams(location.hash.slice(1)).get('transition')==='1' && selectedView!=='intro' && selectedView!=='ending') openPassage(transitionIndex);
  }
  const allCards = () => [...C.stages.slice(0,6), ...C.resources, C.stages[6]];
  function renderAdmin() {
    document.title = 'Подготовка квеста';
    app.innerHTML = `<section class="admin screen"><div class="noprint"><div class="eyebrow">Только для организатора</div><h1>Подготовить приключение</h1><p class="muted">Все тайники, печатные карточки и проверка сценария — в одном месте. Этот экран содержит ответы.</p><div class="inline-actions">${btn('Вернуться к квесту','play','secondary')}${btn('Тестовое прохождение','demo','secondary')}${btn('Посмотреть оформление','design','secondary')}</div></div><div class="admin-panel noprint"><h2>1. ${permanentBase?'Постоянный адрес сайта':'Адрес для телефона'}</h2><p class="small muted">${permanentBase?'Этот адрес записывается в QR-коды. До печати открой его на телефоне. Оформление и текст можно обновлять на этом же адресе.':'Открой этот адрес на телефоне перед печатью. Для домашнего запуска компьютер и телефон должны быть в одной сети Wi-Fi.'}</p><label for="base-url">Полный адрес квеста</label><input id="base-url" type="url" value="${escape(base)}" placeholder="http://192.168.1.10:8080/"><div id="connections" class="connection-list"></div><div class="inline-actions">${btn('Обновить QR-коды','refresh-qr')}${btn('Карточки без QR','numeric','secondary')}</div><div id="admin-notice" class="notice" role="status"></div><div class="start-qr"><div id="start-qr" class="qr-image"></div><div><h3>Начало путешествия</h3><p class="small muted">Этот QR открывает стартовую страницу. Покажи его на экране или отправь адрес на телефон.</p><p class="small muted">На телефоне всегда используй один браузер. Прогресс сохраняется именно в нём.</p></div></div></div><div class="admin-panel noprint"><h2>2. Разложить карточки</h2><p class="small muted">Подписи ниже — твоя памятка. На самих карточках названий тайников и подарков нет. Распечатай 12 карточек, вырежи и разложи по местам.</p><div class="table-scroll"><table><thead><tr><th>№</th><th>Код</th><th>Где оставить</th></tr></thead><tbody>${allCards().map((r,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td class="code">${r.code}</td><td>${escape(r.location)}${r.reward?' · вместе с подарком':''}</td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:18px">В тайниках ресурсов достаточно одной карточки и одного символического предмета: жетона, веточки, кусочка пряжи или другого маленького аналога. Количество для строительства начислится в игре.</p></div><div class="admin-panel noprint"><h2>3. Проверить и распечатать</h2><p class="small muted">«Тестовое прохождение» хранит прогресс отдельно. Перед праздником проверь адрес и пару QR именно на её телефоне, затем сбрось на нём пробный прогресс. Режим организатора не защищён паролем.</p><div class="inline-actions">${btn('Печать карточек','print')}${btn('Сбросить '+(demo?'тестовый':'текущий')+' прогресс','reset','secondary')}${btn('Скачать резервную копию','export','secondary')}</div><label for="restore-file" style="margin-top:22px">Восстановить прогресс из резервной копии</label><input id="restore-file" type="file" accept="application/json,.json"><p class="small muted" style="margin-top:12px">Сброс и восстановление действуют только на этот браузер и текущий режим. С другого устройства прогресс не меняется.</p></div><div class="noprint"><div class="eyebrow">Карточки для печати</div><p class="small muted">A4, книжная ориентация, масштаб 100%. Всего 12 карточек на двух листах. Подписи с ответами не печатаются.</p></div><div id="print-cards" class="print-cards"></div></section>`;
    renderCards();
    renderConnections();
    if (!permanentBase && !connectionsLoaded && /^https?:$/.test(location.protocol)) {
      connectionsLoaded = true;
      fetch('/api/connection').then(r=>r.ok?r.json():null).then(data=>{
        connections = Array.isArray(data?.urls) ? data.urls.filter(x=>normalizeBase(x)) : [];
        if (location.hash === '#admin') renderConnections();
      }).catch(()=>{});
    }
  }
  function adminNotice(message, kind='info') {
    const el=document.querySelector('#admin-notice');
    if (el) {el.textContent=message;el.className='notice '+kind;}
  }
  function renderConnections() {
    const el=document.querySelector('#connections');
    if (el) el.innerHTML=connections.map(url=>`<button type="button" data-action="connection" data-url="${escape(url)}">${escape(url)}</button>`).join('');
  }
  function renderCards() {
    const valid = normalizeBase(base), qrMode = printMode === 'qr' && valid;
    document.querySelector('#print-cards').innerHTML=allCards().map((r,i)=>`<div class="print-card"><div class="print-meta">Личное приключение · ${String(i+1).padStart(2,'0')}</div><div class="print-emblem">${icon('star',22)}</div><div class="print-title">Твоя находка</div><div class="qr-image" id="card-qr-${r.id}">${qrMode?'':'<div class="numeric-only">Введи код<br>на странице приключения</div>'}</div><div class="print-code">${r.code}</div><div class="print-instruction">${qrMode?'Открой QR или введи код на сайте.':'Введи четыре цифры на сайте.'}</div></div>`).join('');
    const start=document.querySelector('#start-qr'); start.innerHTML='';
    let qrError = false;
    if (valid) {
      try {drawQR(start,valid);} catch {qrError=true;start.textContent='Адрес слишком длинный для QR.';}
      if (qrMode) for (const r of allCards()) {
        const el=document.querySelector('#card-qr-'+r.id);
        try {drawQR(el,valid+'#code='+r.code);} catch {qrError=true;el.textContent='Введи код на сайте';}
      }
    } else start.innerHTML='<span class="small" style="color:#24323b;padding:12px">Укажи адрес сайта</span>';
    if (!valid) adminNotice('Сейчас доступны карточки с числовыми кодами. Для QR укажи адрес http:// или https://.');
    else if (qrError) adminNotice('Не удалось создать часть QR. Сократи адрес или используй карточки с кодами.','error');
    else if (printMode === 'numeric') adminNotice('Готовы 12 карточек с числовыми кодами.','success');
    else if (['localhost','127.0.0.1','0.0.0.0','[::1]'].includes(new URL(valid).hostname)) adminNotice('Это адрес только для компьютера. Для телефона выбери адрес домашней сети ниже или укажи адрес хостинга.','error');
    else adminNotice('Готовы 12 QR-карточек. До печати проверь стартовый QR на телефоне.','success');
  }
  function journal() {
    const dialog=document.querySelector('#journal');
    dialog.innerHTML=`<button class="icon-button dialog-close" data-action="close-journal" aria-label="Закрыть">${icon('close',22)}</button><div class="eyebrow">Наши маленькие истории</div><h2>Дневник приключения</h2><p class="muted">Собрано памятных знаков: ${state.rewards.length} / 4</p>${M.trophies(state.rewards,icon)}<p class="dialog-note">${storageWorks?'Прогресс сохраняется автоматически в этом браузере.':'Сохранение в браузере недоступно. Не закрывай страницу до конца игры.'}</p>${btn('Продолжить путешествие','close-journal','wide secondary')}`;
    if (!dialog.open) dialog.showModal();
  }
  function exportProgress() {
    const payload=JSON.stringify({format:'birthday-quest-backup',state},null,2);
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='quest-progress'+(demo?'-demo':'')+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  document.addEventListener('submit',event=>{
    if (event.target.id !== 'code-form') return;
    event.preventDefault();
    if (location.hash.startsWith('#design')) return;
    const input=document.querySelector('#code-input');
    if (!applyAction({type:'code',code:input.value,id:selected})) {input.focus();input.select();}
  });
  document.addEventListener('click',event=>{
    if (event.target.id==='photo-stage' || event.target.id==='photo-viewer') {closePhoto();return;}
    const control=event.target.closest('[data-action]'); if (!control) return;
    const a=control.dataset.action,id=control.dataset.id;
    if (a==='open-photo') {openPhoto(control.dataset.photo);return;}
    if (a==='close-photo') {closePhoto();return;}
    if (a==='zoom-photo') {zoomPhoto();return;}
    if (a==='dismiss-passage') {closePassage();return;}
    if (a==='preview-passage' && location.hash.startsWith('#design')) {openPassage(Number(id));return;}
    if (a==='design-replay' && location.hash.startsWith('#design')) {renderDesign();return;}
    if (a==='design-view') {location.hash='design='+id;return;}
    if (a==='design-episode') {const scene=V.episodes[id];if(scene)location.hash='design='+scene.world+'&scene='+id;return;}
    if (a==='design') {location.hash='design=intro';return;}
    if (a==='play-admin') {location.hash='admin';return;}
    if (location.hash.startsWith('#design')) return;
    if (a==='start'||a==='continue') applyAction({type:a});
    else if (a==='hint') applyAction({type:'hint',id});
    else if (a==='build') applyAction({type:'build',id});
    else if (a==='resource') {selected=id;notice=null;freshBuild=null;render();window.scrollTo(0,0);}
    else if (a==='map') {selected=null;notice=null;freshBuild=null;render();}
    else if (a==='journal') journal();
    else if (a==='close-journal') document.querySelector('#journal').close();
    else if (a==='play') {location.hash='';}
    else if (a==='demo') {const u=new URL(location.href);u.searchParams.set('demo','1');u.hash='';location.href=u.href;}
    else if (a==='refresh-qr'||a==='numeric') {
      base=document.querySelector('#base-url').value.trim();printMode=a==='numeric'?'numeric':'qr';
      try {localStorage.setItem('birthday-quest-base',base);} catch {}
      renderCards();
    } else if (a==='connection') {base=control.dataset.url;document.querySelector('#base-url').value=base;printMode='qr';renderCards();}
    else if (a==='print') {
      base=document.querySelector('#base-url').value.trim();renderCards();
      const valid=normalizeBase(base);
      if (printMode==='qr' && valid && ['localhost','127.0.0.1','0.0.0.0','[::1]'].includes(new URL(valid).hostname)) {
        adminNotice('Для печати QR выбери адрес, который открывается на телефоне. Или нажми «Карточки без QR».','error');return;
      }
      window.print();
    }
    else if (a==='export') exportProgress();
    else if (a==='reset' && confirm('Сбросить '+(demo?'тестовое':'текущее')+' прохождение на этом устройстве? Это удалит найденные награды и ресурсы в этом режиме.')) {
      closePhoto();closePassage();
      const journalDialog=document.querySelector('#journal');
      if (journalDialog?.open) journalDialog.close();
      state=E.initial();selected=null;notice=null;
      freshReward=null;freshBuild=null;freshEnding=false;
      storeState();render();
      if (location.hash==='#admin') adminNotice('Прогресс на этом устройстве сброшен.','success');
      else window.scrollTo(0,0);
    }
  });
  document.addEventListener('change',async event=>{
    if (event.target.id !== 'restore-file') return;
    const file=event.target.files[0];if (!file) return;
    if (file.size>100000) {adminNotice('Этот файл слишком большой для резервной копии.','error');return;}
    try {
      const data=JSON.parse(await file.text());
      if (data.format!=='birthday-quest-backup'||data.state?.version!==2) throw new Error();
      if (!confirm('Заменить текущий прогресс на этом устройстве данными из резервной копии?')) return;
      state=E.normalize(data.state);selected=null;storeState();adminNotice('Прогресс восстановлен. Можно вернуться к квесту.','success');
    } catch {adminNotice('Не удалось прочитать резервную копию квеста.','error');}
  });
  function route() {
    closePhoto();
    closePassage();
    freshReward=null;freshBuild=null;freshEnding=false;
    const hash=location.hash;
    if (hash.startsWith('#design')) {render();return;}
    if (hash==='#admin') {render();return;}
    const params=new URLSearchParams(hash.slice(1));
    let code=params.get('code');
    const legacy=params.get('find');
    if (!code && legacy) code=[...C.stages,...C.resources].find(x=>x.id===legacy)?.code;
    if (code) {
      history.replaceState(null,'',location.pathname+location.search);
      // A first QR may be scanned before pressing Start. Enter the prologue's first task only.
      if (state.phase==='intro' && code===C.stages[0].code) {
        state=E.transition(state,{type:'start'}).state;storeState();
      }
      render();applyAction({type:'code',code,id:selected});
    } else render();
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{
    if (event.key===KEY) {
      try {closePassage();freshReward=null;freshBuild=null;freshEnding=false;state=E.normalize(JSON.parse(event.newValue));selected=null;notice=null;render();} catch {}
    }
  });
  route();
})();


