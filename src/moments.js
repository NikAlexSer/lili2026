(function (root) {
  'use strict';
  const passages = [
    {world:'castle', eyebrow:'Глава I · Королевство', title:'Камень и тайна', note:'У каждой большой истории есть первая страница.', icon:'castle', artifact:'Королевская грамота'},
    {world:'heist', eyebrow:'Глава II · Ограбление', title:'Дело особой важности', note:'Билет в один конец. К новым приключениям.', icon:'train', artifact:'Билет на Дикий Запад'},
    {world:'magic', eyebrow:'Глава III · Магия', title:'Палочка выбирает', note:'Некоторые письма находят только свою волшебницу.', icon:'wand', artifact:'Волшебная почта'},
    {world:'island', eyebrow:'Глава IV · Экспедиция', title:'За новым горизонтом', note:'На этой карте ещё нет наших дорог.', icon:'compass', artifact:'Путевой лист исследовательницы'}
  ];
  const keepsakes = [
    {id:'badge', name:'Герб королевства', note:'Первая тайна раскрыта.', world:'castle', icon:'castle'},
    {id:'colt', name:'Билет на Дикий Запад', note:'То самое ограбление сердца.', world:'heist', icon:'train'},
    {id:'stylus', name:'Печать волшебницы', note:'Новые миры начинаются с тебя.', world:'magic', icon:'wand'},
    {id:'catan', name:'Компас новых земель', note:'Остров стал частью нашей истории.', world:'island', icon:'compass'}
  ];
  function passage(index, icon) {
    const p=passages[index];
    if (!p) return '';
    const photo=root.QuestVisual?.episodePhoto(['castle-trail','heist-window','magic-potions','brick'][index]);
    return `<div class="passage-sheet passage-${p.world} ${photo?'has-illustration':''}"><div class="passage-edge" aria-hidden="true"></div><div class="passage-artifact">${p.artifact}</div>${photo?`<div class="passage-photo">${photo}</div>`:`<div class="passage-emblem" aria-hidden="true">${icon(p.icon,68)}</div>`}<div class="eyebrow">${p.eyebrow}</div><h2 id="passage-title">${p.title}</h2><p>${p.note}</p><button class="passage-skip" type="button" data-action="dismiss-passage">Открыть главу <span aria-hidden="true">→</span></button></div>`;
  }
  function discovery(id) {
    if(id!=='wand')return '';
    const photo=root.QuestVisual?.episodePhoto('magic-wand');
    return `<div class="passage-sheet passage-magic discovery-sheet ${photo?'has-illustration':''}"><div class="passage-edge" aria-hidden="true"></div><div class="passage-artifact">Личная находка</div>${photo?`<div class="passage-photo">${photo}</div>`:''}<div class="eyebrow">Магия нашла свою хозяйку</div><h2 id="passage-title">Палочка выбрала тебя</h2><p>Ещё мгновение — и твои идеи оживут.</p><button class="passage-skip" type="button" data-action="dismiss-passage">Рассмотреть находку <span aria-hidden="true">→</span></button></div>`;
  }
  function trophies(rewards, icon) {
    return `<div class="keepsake-collection">${keepsakes.map((k,i)=>{
      const unlocked=rewards.includes(k.id);
      return `<article class="keepsake keepsake-${k.world} ${unlocked?'unlocked':'sealed'}"><span class="keepsake-number">Глава ${['I','II','III','IV'][i]}</span><div class="keepsake-emblem">${icon(unlocked?k.icon:'lock',36)}</div><h3>${unlocked?k.name:'История впереди'}</h3><p>${unlocked?k.note:'Здесь появится памятный знак.'}</p>${unlocked?'<span class="keepsake-seal">Сохранено в нашей истории</span>':''}</article>`;
    }).join('')}</div>`;
  }
  function islandPlan(built=[], fresh=null) {
    const road=built.includes('road'), settlement=built.includes('settlement'), city=built.includes('city');
    const title=city?'Наш город на карте':settlement?'Здесь начинается наш дом':road?'Первая дорога проложена':'Место для нашей истории';
    const status=city?'Город построен. Впереди — новый горизонт.':settlement?'Поселение основано. Следующая мечта — город.':road?'Дорога готова. Здесь появится поселение.':'Найди припасы — и на карте появятся первые постройки.';
    const pieces=[road?'дорога':'',settlement?'поселение':'',city?'город':''].filter(Boolean).join(', ')||'построек пока нет';
    return `<figure id="island-development" class="development-map" data-built="${built.length}" data-fresh="${fresh||''}" tabindex="-1"><div class="development-heading"><span class="eyebrow">Карта нашей экспедиции</span><strong>${title}</strong></div><svg class="development-chart" viewBox="0 0 600 300" role="img" aria-label="Остров: ${pieces}">
      <path class="chart-sea-line" d="M15 109q45-22 90-2M475 90q65-21 110-4M20 224q48-13 83 3M460 259q67-14 119 0M32 240q30-9 48 1M517 107q29-9 58-1"/>
      <path class="chart-island" d="M90 197q-21-36 12-59l40-20q-7-48 44-57l64 7q27-28 62-8l33 18q66-19 91 21l-2 28q62 14 71 48t-39 45l-45 4q-29 39-79 20l-49-10q-36 31-76 8l-24-19q-62 13-103-26Z"/>
      <path class="chart-contour" d="M128 173q19-25 63-21t62-34q29-21 70 1t76-4M156 201q46-14 78 8t70-5q50-16 93 4l37-22"/>
      <g class="chart-trees" aria-hidden="true"><path d="m156 86-13 28h26Zm25 12-12 27h24Zm-42 12-10 23h20Z"/><path d="M156 113v9m25 2v8m-42-1v7"/></g>
      <g class="chart-mountains" aria-hidden="true"><path d="m332 85 19-34 21 34Zm31 6 22-39 25 39Z"/><path d="m345 61 6 5 6-5m22 1 6 6 7-5"/></g>
      <path class="chart-road-ghost" d="M123 196Q173 189 221 173T307 152L379 172"/>
      ${road?'<path class="chart-road" pathLength="1" d="M123 196Q173 189 221 173T307 152L379 172"/>':''}
      <g class="chart-harbor" aria-hidden="true"><path d="M98 200h38m-24-8v24m13-24v20M96 217q18-5 36 0"/><path d="m105 185 11-19 12 19Z"/></g>
      ${settlement?'<g class="chart-settlement chart-building"><ellipse class="chart-shadow" cx="253" cy="174" rx="34" ry="9"/><path class="chart-wall" d="M229 144h44v29h-44Z"/><path class="chart-roof" d="m221 145 30-28 30 28Z"/><path class="chart-door" d="M247 173v-17h10v17"/><path class="chart-window" d="M235 150h7v7h-7Zm29 0h6v7h-6Z"/><path class="chart-chimney" d="M264 131v-12h7v19"/></g>':'<circle class="chart-site" cx="251" cy="155" r="15"/>'}
      ${city?'<g class="chart-city chart-building"><ellipse class="chart-shadow" cx="390" cy="179" rx="51" ry="11"/><path class="chart-wall" d="M351 142h25v32h-25Zm28-26h30v58h-30Zm34 20h24v38h-24Z"/><path class="chart-roof" d="m345 143 18-20 19 20Zm29-26 20-24 20 24Zm33 20 18-22 18 22Z"/><path class="chart-door" d="M387 174v-19h13v19"/><path class="chart-window" d="M359 150h7v8h-7Zm27-26h6v8h-6Zm13 0h6v8h-6Zm-13 15h6v8h-6Zm13 0h6v8h-6Zm22 5h7v8h-7Z"/><path class="chart-flagpole" d="M394 93V66"/><path class="chart-flag" d="M395 66h24l-6 7 6 7h-24Z"/></g>':'<circle class="chart-site" cx="394" cy="143" r="19"/>'}
      <g class="chart-compass" aria-hidden="true"><circle cx="543" cy="192" r="23"/><path d="m543 159 5 28 28 5-28 5-5 28-5-28-28-5 28-5Z"/><path d="m543 177-5 20 5-5 5-5Z"/></g>
      <text class="chart-label" x="85" y="245">ТИХАЯ ГАВАНЬ</text>${settlement?'<text class="chart-label" x="217" y="197">НАШ ДОМ</text>':''}${city?'<text class="chart-label" x="359" y="204">НОВЫЙ ГОРОД</text>':''}<text class="chart-north" x="539" y="150">N</text>
      </svg><figcaption role="status">${fresh?'<span class="build-finished-mark" aria-hidden="true">✓</span>':''}${status}</figcaption></figure>`;
  }
  root.QuestMoments={passage,discovery,trophies,islandPlan};
  if(typeof module!=='undefined') module.exports=root.QuestMoments;
})(globalThis);

