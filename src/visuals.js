(function (root) {
  'use strict';
  const views = {all:'0 0 1000 1000',castle:'0 0 500 500',heist:'500 0 500 500',magic:'0 500 500 500',island:'500 500 500 500'};
  const photos = {
    castle:{id:'portrait-castle',title:'Камень и тайна'},
    heist:{id:'portrait-heist',title:'Дело особой важности'},
    magic:{id:'portrait-magic',title:'Палочка выбирает'},
    island:{id:'portrait-island',title:'За новым горизонтом'},
    wanted:{id:'wanted-painting',title:'Разыскивается за кражу моего сердечка'},
    ending:{id:'ending-painting',title:'Наши совместные приключения'},
    atlas:{id:'atlas-painting',title:'Атлас наших приключений'}
  };
  const episodes = {
    carc:{world:'castle',frame:0,title:'У ворот королевства',memory:'forest'},
    tower:{world:'castle',frame:1,title:'Тайна старой башни',memory:'tower'},
    badge:{world:'castle',frame:2,title:'Сокровище королевства',memory:'fountain'},
    'castle-trail':{world:'castle',frame:3,title:'На лесной тропе',memory:'forest'},
    gta:{world:'heist',frame:0,title:'Секретное сообщение',memory:'potions'},
    depot:{world:'heist',frame:1,title:'На тихом перроне',memory:'submarine'},
    loot:{world:'heist',frame:2,title:'Багаж с секретом',memory:'submarine'},
    'heist-window':{world:'heist',frame:3,title:'Навстречу приключениям',memory:'submarine'},
    wand:{world:'magic',frame:0,title:'Письмо для волшебницы',memory:'potions'},
    stylus:{world:'magic',frame:2,title:'Когда идеи оживают',memory:'fountain'},
    'magic-wand':{world:'magic',frame:1,title:'Палочка выбирает',memory:'potions'},
    'magic-potions':{world:'magic',frame:3,title:'Маленькая магия',memory:'potions'},
    wood:{world:'island',frame:0,title:'Тропа через лес',memory:'forest'},
    brick:{world:'island',frame:3,title:'У будущего города',memory:'submarine'},
    ore:{world:'island',frame:1,title:'Сокровища гор',memory:'mountain'},
    grain:{world:'island',frame:2,title:'Золотые поля',memory:'fountain'},
    wool:{world:'island',frame:null,title:'У тихой гавани',memory:'lake'},
    island:{world:'island',frame:null,title:'За новым горизонтом',memory:'lake'},
    road:{world:'island',frame:0,title:'Первая дорога',memory:'forest'},
    settlement:{world:'island',frame:2,title:'Место для нашего дома',memory:'lake'},
    city:{world:'island',frame:3,title:'Наш город на карте',memory:'mountain'},
    final:{world:'island',frame:1,title:'За последним перевалом',memory:'mountain'},
    catan:{world:'island',frame:3,title:'Впереди — целый мир',memory:'lake'}
  };
  const memories = {
    forest:'Лесная прогулка',tower:'Башня, увитая зеленью',submarine:'На подлодке',
    potions:'Маленькая магия',fountain:'Летний день у фонтана',lake:'Бирюзовое озеро',mountain:'Выше облаков'
  };
  for (const [key,title] of Object.entries(memories)) {
    const source=root.QUEST_VISUAL_ASSETS?.memories?.[key];
    photos['memory-'+key]={id:'memory-'+key,title,src:typeof source==='string'?source:undefined};
  }
  for (const [key,scene] of Object.entries(episodes)) {
    if (scene.frame===null) continue;
    photos['story-'+key]={id:'story-'+scene.world,title:scene.title,viewBox:`${scene.frame%2*500} ${Math.floor(scene.frame/2)*500} 500 500`};
  }
  function photoButton(key,content) {
    return `<button type="button" class="photo-open" data-action="open-photo" data-photo="${key}" aria-label="Открыть фотографию: ${photos[key].title}"><span class="photo-picture">${content}</span><span class="photo-open-label" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M3 3l7 7m11-7-7 7M3 21l7-7m11 7-7-7"/></svg>Открыть</span></button>`;
  }
  function episodePhoto(episode) {
    const scene=episodes[episode], key='story-'+episode, photo=photos[key];
    if (!scene || !photo?.viewBox || !root.QUEST_VISUAL_ASSETS?.story?.[scene.world]) return '';
    return photoButton(key,`<svg viewBox="${photo.viewBox}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${photo.title}"><use href="#${photo.id}"/></svg>`);
  }
  function atlas(world='all',className='') {
    return `<svg class="atlas-scene ${className}" viewBox="${views[world] || views.all}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#atlas-painting"/></svg>`;
  }
  function ornament() {return '<span class="flourish" aria-hidden="true"><i></i>✦<i></i></span>';}
  function cover() {
    return `<div class="atlas-cover"><div class="cover-corner corner-tl"></div><div class="cover-corner corner-tr"></div><div class="cover-corner corner-bl"></div><div class="cover-corner corner-br"></div><div class="atlas-cover-art">${photoButton('atlas',atlas())}</div><div class="atlas-bookplate"><span>ATLAS OF OUR ADVENTURES</span><strong>Атлас наших приключений</strong>${ornament()}</div><div class="book-ribbon" aria-hidden="true"></div></div>`;
  }
  function banner(world,title,label,episode) {
    const scene=episodes[episode];
    const story=scene && scene.world===world && scene.frame!==null && root.QUEST_VISUAL_ASSETS?.story?.[world];
    const key=story?'story-'+episode:world;
    const photo=photos[key];
    const hasPortrait=!!root.QUEST_VISUAL_ASSETS?.portraits?.[world];
    const portrait=hasPortrait?`<div class="chapter-person ${story?'story-frame':''}">${photoButton(key,`<svg viewBox="${photo.viewBox||'0 0 800 1000'}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${photo.title}"><use href="#${photo.id}"/></svg>`)}</div>`:'';
    const memory=scene && root.QUEST_VISUAL_ASSETS?.memories?.[scene.memory];
    const memorySource=memory && photos['memory-'+scene.memory]?.src;
    const thumbnail=memorySource?`<img class="memory-thumbnail" src="${memorySource}" width="54" height="72" alt="" loading="lazy" decoding="async">`:'<span class="memory-mark" aria-hidden="true">♡</span>';
    const snapshot=memory?`<button type="button" class="scene-memory" data-action="open-photo" data-photo="memory-${scene.memory}">${thumbnail}<span><small>Из наших настоящих приключений</small><strong>${memories[scene.memory]}</strong></span><span aria-hidden="true">↗</span></button>`:'';
    return `<div class="chapter-scene scene-${world} ${hasPortrait?'has-portrait':''}" data-episode="${episode||world}">${atlas(world)}<div class="scene-shade"></div><div class="scene-caption"><span>${label}</span><strong>${scene?.title||title}</strong></div>${portrait}<span class="scene-coordinate" aria-hidden="true">✦</span>${snapshot}</div>`;
  }
  function resource(id,small=false) {
    const scene = {
      wood: '<path fill="#d0dca3" d="M4 65 25 45l21 5 22-12 28 23v20H4Z"/><path fill="#455b39" d="m23 11-13 23h7L6 51h12L9 64h30L30 51h11L29 34h7ZM53 5 40 30h7L35 50h12l-10 16h34L60 50h12L60 30h7ZM79 22 68 40h6L63 58h10l-6 12h27l-8-12h9L84 40h5Z"/><path d="M23 58v19M53 58v20M80 62v15" stroke="#9b713f" stroke-width="4"/>',
      brick: '<path fill="#c9ba84" d="m3 72 28-26 35 2 31 24v10H3Z"/><path fill="#bc6e49" d="m12 47 25-12 20 11v13L32 71 12 60Zm35-16 25-12 19 11v14L67 56 47 45ZM40 62l25-12 20 11v13L60 86 40 75Z"/><path fill="#e1a26e" d="m12 47 25-12 20 11-25 12Zm35-16 25-12 19 11-24 12ZM40 62l25-12 20 11-25 12Z"/><path d="M32 58v13m35-29v14m-7 17v13" stroke="#874d3b" stroke-width="1.5"/>',
      ore: '<path fill="#a8b7ad" d="M2 79 26 20l16 16L58 5l39 75Z"/><path fill="#667e80" d="M26 20 21 57l14-7 9 29H2Zm32-15 5 47 15-12 19 40H44Z"/><path fill="#e3e3ce" d="m26 20-9 23 9-5 7 5 3-9Zm32-15L45 32l12-7 10 9 1-8Z"/><path fill="#c4d0c6" d="m14 73 10-7 11 8-6 9H13Zm40-4 10-8 13 11-7 11H51Z"/>',
      grain: '<path fill="#b8bd78" d="M2 47Q31 26 60 41t38 6v36H2Z"/><path fill="#dbc279" d="M2 60q43-32 96-4v27H2Z"/><path fill="#c6a557" d="M2 73q43-27 96-9v19H2Z"/><path d="m6 76 41-17m-20 24 39-20m-14 20 31-18" stroke="#f4dfa3" stroke-width="2"/><path d="M26 65V16m0 11-8-6m8 17-9-7m9 18-9-7m9-16 8-6m-8 17 9-7m-9 18 9-7" stroke="#e8c663" stroke-width="3" stroke-linecap="round"/><path fill="#f2dc99" d="m26 9-4 9 4 8 4-8Z"/>',
      wool: '<path fill="#9db988" d="M1 58q23-22 48-7t49-7v39H1Z"/><path fill="#6c9875" d="M1 69q25-18 50-1t47-5v20H1Z"/><path d="M30 69v11m14-12v12m22-21v12m12-13v13" stroke="#4a5b4a" stroke-width="3"/><path fill="#f3ebcf" d="M18 53a10 10 0 0 1 17-9 11 11 0 0 1 17 8 10 10 0 0 1-1 18H26a10 10 0 0 1-8-17ZM58 47a8 8 0 0 1 12-7 9 9 0 0 1 15 8 8 8 0 0 1-3 14H64a8 8 0 0 1-6-15Z"/><path fill="#596357" d="M47 51q12-6 14 2v12l-9 1-6-8ZM81 46q10-4 11 3v10l-8 1-4-7Z"/>'
    }[id] || '';
    return `<svg class="terrain-art ${small?'terrain-art-small':''}" viewBox="0 0 100 90" aria-hidden="true">${scene}</svg>`;
  }
  function wanted(portraitAvailable=false) {
    if (portraitAvailable && root.QUEST_VISUAL_ASSETS?.wantedPoster) return `<div class="wanted-poster wanted-complete">${photoButton('wanted','<svg viewBox="0 0 800 1200" role="img" aria-label="WANTED. Разыскивается за кражу моего сердечка. Награда: 1 000 000 поцелуев и все наши будущие приключения."><use href="#wanted-painting"/></svg>')}</div>`;
    const portrait=portraitAvailable?photoButton('wanted','<svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Именинница на шуточном плакате розыска"><use href="#wanted-painting"/></svg>'):'<svg viewBox="0 0 180 210" aria-hidden="true"><path d="M29 199q1-41 45-47h32q45 6 45 47" fill="#65503a"/><ellipse cx="90" cy="105" rx="34" ry="45" fill="#6f5941"/><path d="M48 82q3-38 42-38t42 38l-17-11-19 7-25-3Z" fill="#493c2e"/><path d="M37 73h108l-12 12H47Z" fill="#493c2e"/><path d="m62 46 10-24h39l8 24Z" fill="#493c2e"/></svg>';
    return `<div class="wanted-poster"><span class="wanted-kicker">DEADWOOD · SPECIAL NOTICE</span><h2>WANTED</h2><p class="wanted-subtitle">Разыскивается</p><div class="wanted-portrait ${portraitAvailable?'':'portrait-empty'}">${portrait}</div><div class="wanted-star" aria-hidden="true">✦ ✦ ✦</div><h3>За кражу<br>моего сердечка</h3><p class="wanted-reward">НАГРАДА</p><strong class="wanted-bounty">1 000 000 поцелуев</strong><div class="wanted-signature">И все наши будущие приключения</div></div>`;
  }
  function finale() {
    if (!root.QUEST_VISUAL_ASSETS?.ending) return '';
    const original=!!root.QUEST_VISUAL_ASSETS.endingOriginal;
    return `<figure class="ending-memory ${original?'memory-original':''}">${photoButton('ending',`<svg viewBox="0 0 ${original?'750':'800'} 1000" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Наши совместные приключения: исходная фотография пары после соревнования по стрельбе из лука"><use href="#ending-painting"/></svg>`)}<figcaption>Мой любимый напарник по приключениям</figcaption></figure>`;
  }
  root.QuestVisual={atlas,ornament,cover,banner,resource,wanted,finale,photos,episodes,memories,episodePhoto};
})(globalThis);

