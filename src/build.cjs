'use strict';
const fs = require('node:fs');
const path = require('node:path');
const source = __dirname;
const output = path.resolve(process.argv[2] || path.join(source,'..'));
const pagesMode=process.argv.includes('--pages');
fs.mkdirSync(output,{recursive:true});
let html = fs.readFileSync(path.join(source,'template.html'),'utf8');
for (const [tag,file] of Object.entries({STYLE:'style.css',DESIGN:'design.css',EDITION:'edition.css',MOMENTS:'moments.css',MOMENTS_JS:'moments.js',CONTENT:'content.js',ENGINE:'engine.js',QR:'qr.js',VISUALS:'visuals.js',UI:'ui.js'})) {
  const text = fs.readFileSync(path.join(source,file),'utf8').replace(/<\/script/gi,'<\\/script');
  html = html.replace('/* '+tag+' */',()=>text);
}
const fonts=JSON.parse(fs.readFileSync(path.join(source,'assets/fonts/manifest.json'),'utf8')).faces;
const fontCSS=fonts.map(font=>`@font-face{font-family:'${font.family}';font-style:${font.style};font-weight:${font.weight};font-display:swap;src:url(${pagesMode?'./assets/fonts/'+font.file:'data:font/woff;base64,'+fs.readFileSync(path.join(source,'assets/fonts',font.file)).toString('base64')}) format('woff');}`).join('\n');
html=html.replace('/* FONTS */',()=>fontCSS);
const configPath=path.join(source,'publish-config.json');
const publishConfig=fs.existsSync(configPath)?JSON.parse(fs.readFileSync(configPath,'utf8')):{};
html=html.replace('/* PUBLISH_CONFIG */',()=> 'globalThis.QUEST_PUBLISH_CONFIG = '+JSON.stringify(publishConfig).replace(/</g,'\\u003c')+';');
const dataUrl = file => pagesMode?'./assets/'+file:'data:image/'+({'.png':'png','.jpg':'jpeg','.webp':'webp'}[path.extname(file).toLowerCase()]||'webp')+';base64,'+fs.readFileSync(path.join(source,'assets',file)).toString('base64');
const hasPortrait = fs.existsSync(path.join(source,'assets/wanted-portrait.webp'));
const hasPoster = fs.existsSync(path.join(source,'assets/wanted-poster.webp'));
const originalEnding = fs.existsSync(path.join(source,'assets/ending-memory.png'));
const endingFile = originalEnding?'ending-memory.png':'ending-memory.webp';
const hasEnding = fs.existsSync(path.join(source,'assets',endingFile));
const portraitFiles={castle:'portrait-castle.webp',heist:'wanted-portrait.webp',magic:'portrait-magic.webp',island:'portrait-island.webp'};
const portraits=Object.fromEntries(Object.entries(portraitFiles).map(([world,file])=>[world,fs.existsSync(path.join(source,'assets',file))]));
const posterFile=hasPoster?'wanted-poster.webp':'wanted-portrait.webp';
const images='<image id="atlas-painting" width="1000" height="1000" href="'+dataUrl('four-worlds-atlas.webp')+'"/>'+(hasPortrait?'<image id="wanted-painting" width="800" height="'+(hasPoster?'1200':'1000')+'" href="'+dataUrl(posterFile)+'"/>':'')+Object.entries(portraitFiles).filter(([world])=>portraits[world]).map(([world,file])=>'<image id="portrait-'+world+'" width="800" height="1000" href="'+dataUrl(file)+'"/>').join('');
const endingImage=hasEnding?'<image id="ending-painting" width="'+(originalEnding?'750':'800')+'" height="1000" href="'+dataUrl(endingFile)+'"/>':'';
const storyFiles=Object.fromEntries(['castle','heist','magic','island'].map(world=>[world,'scenes/'+world+'.jpg']));
const memoryFiles=Object.fromEntries(['forest','tower','submarine','potions','fountain','lake','mountain'].map(key=>[key,'memories/'+key+'.jpg']));
const present=files=>Object.fromEntries(Object.entries(files).map(([key,file])=>[key,fs.existsSync(path.join(source,'assets',file))]));
const story=present(storyFiles), memories=Object.fromEntries(Object.entries(memoryFiles).filter(([,file])=>fs.existsSync(path.join(source,'assets',file))).map(([key,file])=>[key,dataUrl(file)]));
const sceneImages=Object.entries(storyFiles).filter(([key])=>story[key]).map(([key,file])=>'<image id="story-'+key+'" width="1000" height="1000" href="'+dataUrl(file)+'"/>').join('');
const memoryImages=''; // Originals load only when opened, rather than on every visit.
const art = '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute;overflow:hidden"><defs>'+images+endingImage+sceneImages+memoryImages+'</defs></svg>';
html=html.replace('<!-- ARTWORK -->',()=>art);
html=html.replace('/* ASSET_FLAGS */',()=> 'globalThis.QUEST_VISUAL_ASSETS = '+JSON.stringify({wanted:hasPortrait,wantedPoster:hasPoster,ending:hasEnding,endingOriginal:originalEnding,portraits,story,memories})+';');
fs.writeFileSync(path.join(output,pagesMode?'index.html':'quest.html'),html);
if(pagesMode) {
  fs.writeFileSync(path.join(output,'.nojekyll'),'');
  fs.cpSync(path.join(source,'assets'),path.join(output,'assets'),{recursive:true});
}
function copyIfNeeded(from,to) {if (fs.existsSync(from) && path.resolve(from)!==path.resolve(to)) fs.copyFileSync(from,to);}
for (const file of ['server.cjs','start.cmd','README.md','organizer-guide.md']) copyIfNeeded(path.join(source,file),path.join(output,file));
fs.mkdirSync(path.join(output,'src'),{recursive:true});
for (const file of ['template.html','content.js','engine.js','ui.js','qr.js','style.css','design.css','edition.css','visuals.js','moments.js','moments.css','build.cjs','publish-config.json','engine.test.cjs','server.test.cjs','ui.test.cjs','art-prompts.md']) copyIfNeeded(path.join(source,file),path.join(output,'src',file));
if (path.resolve(source,'assets')!==path.resolve(output,'src/assets')) fs.cpSync(path.join(source,'assets'),path.join(output,'src/assets'),{recursive:true});
console.log('Built '+path.join(output,pagesMode?'index.html':'quest.html')+' ('+Buffer.byteLength(html)+' bytes)');

