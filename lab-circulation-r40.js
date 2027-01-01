// FenUp X R37 · 7.12, only. Independent controller, model not anatomical vascular map.
let sequence=0;
const BLUE='#1875be', RED='#ce3449', LAV='#895fbc';
const DATA={
 small:{label:'Küçük dolaşım',route:'Kalp → akciğerler → kalp',target:'Akciğerler',steps:[
  {name:'Kalpten akciğerlere',text:'Oksijen oranı daha düşük kan kalpten atardamarlarla çıkar ve iki akciğere gider.',o:'Daha düşük',c:'Daha yüksek'},
  {name:'Gaz alışverişi',text:'Akciğerlerde oksijen kana, karbondioksit akciğerlere geçer. Kanın oksijen oranı artar.',o:'Artar',c:'Azalır'},
  {name:'Akciğerlerden kalbe',text:'Kanın oksijen oranı artmıştır. Kan, akciğerlerden toplardamarlarla kalbe döner.',o:'Daha yüksek',c:'Daha düşük'}]},
 large:{label:'Büyük dolaşım',route:'Kalp → vücut → kalp',target:'Vücut',steps:[
  {name:'Kalpten vücuda',text:'Oksijen oranı daha yüksek kan kalpten atardamarlarla çıkarak vücuda dağılır.',o:'Daha yüksek',c:'Daha düşük'},
  {name:'Madde alışverişi',text:'Oksijen ve besinler hücrelere, karbondioksit ve atık maddeler kana geçer. Kanın karbondioksit oranı artar.',o:'Azalır',c:'Artar'},
  {name:'Vücuttan kalbe',text:'Oksijen oranı azalmış, karbondioksit oranı artmış kan vücuttan toplardamarlarla kalbe döner.',o:'Daha düşük',c:'Daha yüksek'}]}
};
// Separate outbound, exchange and return paths. Anterior view: person's right = viewer's left.
// In pulmonary mode, low-O2 exit uses viewer-left heart side, high-O2 return viewer-right.
// In systemic mode, high-O2 exit uses viewer-right heart side, low-O2 return viewer-left.
// Paths are schematic and educational, not actual great-vessel anatomy.
const ROUTES={
 small:[
  [{d:'M354 276 C272 270 225 238 225 186 L225 135 Q225 112 302 112',color:BLUE}],
  [{d:'M302 112 C335 100 360 124 390 112 C422 99 448 124 478 112',color:'exchange',mesh:['M302 112 C347 83 388 89 426 100 Q450 109 478 112','M302 112 C340 140 386 132 420 122 Q449 114 478 112']}],
  [{d:'M478 112 Q535 112 535 144 L535 186 C535 238 496 270 448 276',color:RED}]
 ],
 large:[
  [{d:'M448 319 C507 323 535 354 535 410 L535 477 Q535 505 478 505',color:RED}],
  [{d:'M478 505 C449 493 422 517 390 505 C360 493 335 517 302 505',color:'exchange',mesh:['M478 505 C433 478 393 483 355 493 Q325 501 302 505','M478 505 C441 532 396 528 361 516 Q324 507 302 505']}],
  [{d:'M302 505 Q225 505 225 477 L225 410 C225 354 274 323 354 319',color:BLUE}]
 ]
};
// A separate enlarged exchange inset: only two opposing gas arrows, not formulas across organs.
const GAS=[
 {circuit:'small',species:'o',d:'M638 129 L638 172',label:[612,151,'O₂']},
 {circuit:'small',species:'c',d:'M728 172 L728 129',label:[748,151,'CO₂']},
 {circuit:'large',species:'o',d:'M638 526 L638 483',label:[612,506,'O₂']},
 {circuit:'large',species:'c',d:'M728 483 L728 526',label:[749,506,'CO₂']}
];
const ASSET=name=>new URL('./circulation-assets/'+name+'.webp',import.meta.url).href;
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const durations=[7000,5200,7000];
const rgb=x=>x.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16));
const mix=(a,b,t)=>'rgb('+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t)).join(',')+')';
function image(href,x,y,w,h){return '<image href="'+href+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet"/>'}
function label(x,y,t,anchor='middle',color='#18374b'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="21" font-weight="750" fill="'+color+'" paint-order="stroke" stroke="#f9fcfd" stroke-width="5" stroke-linejoin="round">'+esc(t)+'</text>'}
function diagram(mode,uid){
 const vessel=Object.entries(ROUTES).map(([circuit,g])=>{
  const from=circuit==='small'?BLUE:RED;
  return g.map((group,stage)=>group.map((v,i)=>{
   const cap=stage===1,color=cap?'url(#'+uid+'-exchange-'+circuit+')':v.color,arrow='url(#'+uid+'-arrow-'+(cap?(circuit==='small'?'r':'b'):v.color===BLUE?'b':'r')+')';
   const mesh=(v.mesh||[]).map(d=>'<path class="fc-capillary-edge" d="'+d+'"/><path class="fc-capillary-branch" d="'+d+'" stroke="'+color+'"/>').join('');
   return '<g class="'+(cap?'fc-capillary-route':'fc-major-route')+'" data-circuit="'+circuit+'" data-stage="'+stage+'" data-route="'+(circuit===mode?'':'other-')+stage+'-'+i+'">'+mesh+'<path class="fc-vessel-edge" d="'+v.d+'"/><path class="fc-vessel" d="'+v.d+'" stroke="'+color+'" marker-end="'+arrow+'"/><path class="fc-vessel-gloss" d="'+v.d+'" transform="translate(-1,-1)"/><path data-motion-path d="'+v.d+'" fill="none" stroke="none"/><g data-particles>'+(cap?[0]:[0,1,2]).map(j=>'<circle data-particle="'+j+'" r="'+(cap?'6.0':'6.0')+'" fill="'+(cap?from:v.color)+'" stroke="#fff" stroke-width="1.35"/>').join('')+'</g></g>';
  }).join('')).join('');
 }).join('');
 const gas=GAS.map(g=>'<g data-gas="'+g.species+'" data-gas-circuit="'+g.circuit+'" visibility="hidden"><path data-gas-path d="'+g.d+'" stroke="'+(g.species==='o'?'#168575':'#bd6c24')+'" stroke-width="3.4" fill="none" marker-end="url(#'+uid+'-arrow-'+g.species+')"/><circle data-gas-dot r="6.5" fill="'+(g.species==='o'?'#18a38d':'#df8f42')+'" stroke="#fff" stroke-width="1.2"/>'+label(g.label[0],g.label[1],g.label[2],'middle',g.species==='o'?'#086c60':'#a3581e')+'</g>').join('');
 // The original organ scene also shows two short, unobtrusive exchange traces.
 // They appear only during exchange; the inset remains the readable explanation.
 const localGas=(mode==='small'?[{species:'o',d:'M351 78 Q351 93 354 108'},{species:'c',d:'M430 113 Q433 94 433 79'}]:[{species:'o',d:'M429 503 Q429 483 426 463'},{species:'c',d:'M350 463 Q350 482 351 503'}]).map(g=>'<g data-local-gas="'+g.species+'" visibility="hidden"><path data-local-gas-path d="'+g.d+'" stroke="'+(g.species==='o'?'#168575':'#bd6c24')+'" stroke-width="2.4" stroke-linecap="round" fill="none" marker-end="url(#'+uid+'-arrow-'+g.species+')"/><circle data-local-gas-dot r="4.5" fill="'+(g.species==='o'?'#18a38d':'#df8f42')+'" stroke="#fff" stroke-width="1.2"/></g>').join('');
 const geom=image(ASSET('lungs'),267,24,247,239)+image(ASSET('heart'),326,227,148,153)+image(ASSET('tissue'),227,419,326,174)+label(390,28,'Akciğerler')+label(400,392,'Kalp')+label(390,608,'Vücut hücreleri');
 const zone=(circuit,y,t)=>'<g class="fc-zone '+(mode===circuit?'is-active':'')+'"><rect x="22" y="'+y+'" width="186" height="35" rx="9"/><text x="115" y="'+(y+23)+'" text-anchor="middle" font-size="16" font-weight="800">'+t+'</text></g>';
 const grad=(c,a,b)=>'<linearGradient id="'+uid+'-exchange-'+c+'" x1="'+(c==='small'?'0%':'100%')+'" y1="0%" x2="'+(c==='small'?'100%':'0%')+'" y2="0%"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
 const pulmonary=mode==='small',y=pulmonary?69:423,capY=pulmonary?179:533,
  inset='<g data-exchange-signs visibility="hidden"><rect x="571" y="'+y+'" width="216" height="181" rx="12" fill="#fff" stroke="#7197a7" stroke-width="1.5"/>'+label(679,y+25,pulmonary?'Gaz alışverişi':'Madde alışverişi')+'<text x="679" y="'+(y+43)+'" text-anchor="middle" font-size="15.5" font-weight="700" fill="#456475">'+(pulmonary?'Akciğerlerdeki hava':'Vücut hücreleri')+'</text>'+
  '<rect x="590" y="'+(capY-9)+'" width="178" height="18" rx="9" fill="url(#'+uid+'-exchange-'+mode+')" stroke="#4a6473" stroke-width="1.5"/><path d="M600 '+(capY-4)+'H758" stroke="#fff" stroke-width="2" stroke-opacity=".45" stroke-linecap="round"/><circle data-inset-blood data-inset-mode="'+mode+'" cy="'+capY+'" cx="'+(pulmonary?600:758)+'" r="6.5" fill="'+(pulmonary?BLUE:RED)+'" stroke="#fff" stroke-width="1.5"/>'+label(679,capY+33,'Kılcal damar')+'<text class="fc-result-text" x="679" y="'+(capY+47)+'" text-anchor="middle" fill="'+(pulmonary?'#9d243b':'#195f94')+'" font-size="15.3" font-weight="850"><tspan x="679">'+(pulmonary?'Kanın oksijen oranı':'Kanın karbondioksit')+'</tspan><tspan x="679" dy="15">'+(pulmonary?'artar.':'oranı artar.')+'</tspan></text></g>';
 // The completed oxygen increase is a state of the returning blood, not an increase inside the return vessel.
 const returnResult=pulmonary?'<g data-return-result visibility="hidden" aria-label="Kanın oksijen oranı artmıştır"><path d="M571 161L543 177" fill="none" stroke="#ad3b4e" stroke-width="2.4" stroke-linecap="round"/><circle cx="543" cy="177" r="4" fill="#ce3449" stroke="#fff" stroke-width="1.5"/><rect x="571" y="116" width="216" height="74" rx="12" fill="#fff4f5" stroke="#bd5565" stroke-width="1.8"/><text class="fc-result-text" x="679" y="139" text-anchor="middle" font-size="18" font-weight="850" fill="#9d243b"><tspan x="679">Kanın oksijen oranı</tspan><tspan x="679" dy="23">artmıştır.</tspan></text><text x="679" y="180" text-anchor="middle" font-size="12.4" font-weight="700" fill="#793d48">Kalbe dönüyor</text></g>':'';
 return '<svg viewBox="0 0 800 630" role="img" aria-label="Üstte akciğerler, ortada kalp, altta vücut hücreleri. Küçük ve büyük dolaşımın sade ortak modeli." class="fc-diagram"><defs>'+grad('small',BLUE,RED)+grad('large',RED,BLUE)+[['b',BLUE],['r',RED],['o','#168575'],['c','#bd6c24']].map(([id,c])=>'<marker id="'+uid+'-arrow-'+id+'" viewBox="0 0 12 12" markerWidth="2.3" markerHeight="2.3" refX="10" refY="6" orient="auto-start-reverse"><path d="M0 0L12 6L0 12 3 6Z" fill="'+c+'"/></marker>').join('')+'<radialGradient id="'+uid+'-bg"><stop offset="0" stop-color="#f9fcfd"/><stop offset="1" stop-color="#e7eff4"/></radialGradient></defs><rect width="800" height="630" rx="18" fill="url(#'+uid+'-bg)"/>'+zone('small',35,'Küçük dolaşım')+zone('large',409,'Büyük dolaşım')+geom+vessel+label(115,193,'Akciğerlere gider','middle',BLUE)+label(593,281,'Kalbe döner','middle',RED)+label(115,358,'Kalbe döner','middle',BLUE)+label(651,358,'Vücuda gider','middle',RED)+localGas+inset+gas+returnResult+'</svg>';
}
export function mountCirculationLab(host,id='7.12',options={}){
 if(id!=='7.12'||!host)throw new Error('Bu modül 7.12 için hazırlanmıştır.');
 const uid='fcr37-'+(++sequence),root=document.createElement('section');root.className='fc-r37';root.setAttribute('aria-label','Dolaşım sistemi deney modeli');host.replaceChildren(root);
 let mode='small',stage=0,elapsed=0,playing=false,autoRun=false,bothRun=false,dead=false,raf=0,last=0,rows=[],motion=[],gasMotion=[],seen=new Set();
 const progress=()=>({count:rows.length,completed:rows.length===6});
 const notify=()=>{if(typeof options.onProgress==='function')options.onProgress(progress())};
 const $=q=>root.querySelector(q);
 function markup(){
  const d=DATA[mode];root.innerHTML='<header class="fc-head"><div><span>7.12 · FB.7.3.3</span><h2>Dolaşım sistemi</h2></div><div class="fc-modes" role="group" aria-label="Dolaşım türü">'+Object.keys(DATA).map(k=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+DATA[k].label+'</button>').join('')+'</div><details><summary>Yönerge</summary><p>İki dolaşımı ayrı ayrı gözlemle. Kalpten çıkan kanın izlediği yolu, alışverişi ve kalbe dönüşünü incele. Her aşamayı kaydet. İki dolaşım birlikte ve sürekli gerçekleşir; model birini öne çıkarır. Kan kırmızı renklidir; modeldeki mavi ve kırmızı, oksijen oranının göreli durumunu simgeler. MEB Etkinlik Noktası-7 gibi, iki akciğer ortak kılcal damar ağı ile temsil edilmiştir; gerçekte kan her iki akciğere de gider. Vücut kılcalları da temsilî bir ağ ile gösterilir. Damarlar ölçekli bir anatomik harita değildir.</p></details></header><div class="fc-main"><div class="fc-visual"><div class="fc-route-header"><strong>'+d.route+'</strong><span data-stage-number></span><span class="fc-inline-caption" data-inline-caption></span></div><div class="fc-mobile-effect" data-mobile-effect hidden></div>'+diagram(mode,uid)+'<div class="fc-legend"><span class="fc-route-key">Atardamar: kalpten uzaklaşır · Toplardamar: kalbe döner</span><span><i class="blue"></i> Oksijen oranı daha düşük</span><span><i class="red"></i> Oksijen oranı daha yüksek</span></div></div><div class="fc-controls"><div class="fc-compact-config"><label class="fc-picker"><span>Dolaşım seç</span><select data-mode-select aria-label="Dolaşım seç">'+Object.keys(DATA).map(k=>'<option value="'+k+'"'+(mode===k?' selected':'')+'>'+DATA[k].label+'</option>').join('')+'</select></label><div class="fc-compact-readings"><span>Oksijen <strong data-compact-o></strong></span><span>Karbondioksit <strong data-compact-c></strong></span></div></div><div class="fc-stage-dock"><label class="fc-picker fc-stage-picker"><span>Basamak seç</span><select data-stage-select aria-label="Dolaşım basamağı">'+d.steps.map((s,i)=>'<option value="'+i+'">'+(i+1)+'. '+esc(s.name)+'</option>').join('')+'</select></label><div class="fc-steps">'+d.steps.map((s,i)=>'<button data-step="'+i+'" aria-label="'+esc(s.name)+'" title="'+esc(s.name)+'"><b>'+ (i+1)+'</b><span>'+s.name+'</span></button>').join('')+'</div></div><div class="fc-observation" aria-live="polite"><h3 data-title></h3><p data-text></p><div class="fc-readings"><div><span>Oksijen oranı</span><strong data-o></strong></div><div><span>Karbondioksit oranı</span><strong data-c></strong></div></div></div><div class="fc-transport"><div class="fc-playbar"><button data-act="prev" aria-label="Önceki aşama">‹</button><button data-act="play"></button><button data-act="replay" aria-label="Aşamayı baştan oynat">↻</button><button data-act="next" aria-label="Sonraki aşama">›</button></div><button data-act="whole">▶ Seçili dolaşımı oynat</button><button data-act="both">▶ İki dolaşımı sırayla oynat</button><div class="fc-timer" aria-hidden="true"><i></i></div></div><button class="fc-record" data-act="record">Gözlemi kaydet</button><p class="fc-progress" data-progress role="status"></p><button data-act="reset">Tümünü sıfırla</button></div></div><details class="fc-notes"><summary>Gözlem defteri · '+rows.length+' kayıt</summary><div data-log></div></details><p class="fc-source">MEB 7. sınıf, 1. kitap s. 105 ve 108 · Etkinlik Noktası-7 · <a href="https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430" target="_blank" rel="noopener">TYMM FB.7.3.3</a></p>';
  motion=[...root.querySelectorAll('[data-route]')].map(g=>({group:g,circuit:g.dataset.circuit,stage:+g.dataset.stage,path:g.querySelector('[data-motion-path]'),particles:[...g.querySelectorAll('[data-particle]')]}));
  gasMotion=[...root.querySelectorAll('[data-gas]')].map(g=>({group:g,circuit:g.dataset.gasCircuit,path:g.querySelector('[data-gas-path]'),dot:g.querySelector('[data-gas-dot]')}));
  paint();renderState();renderLog();
 }
 function renderLog(){
  const notes=$('.fc-notes');notes.querySelector('summary').textContent='Gözlem defteri · '+rows.length+' kayıt';
  $('[data-log]').innerHTML=rows.length?'<table><thead><tr><th>Dolaşım</th><th>Aşama</th><th>Oksijen oranı</th><th>Karbondioksit oranı</th></tr></thead><tbody>'+rows.map(x=>'<tr>'+x.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'Henüz kayıt yok.';
 }
 function renderState(){
  const d=DATA[mode],s=d.steps[stage],recorded=rows.some(x=>x[0]===d.label&&x[1]===s.name);
  $('[data-stage-number]').textContent=(stage+1)+' / 3 aşama';$('[data-inline-caption]').textContent=s.text;$('[data-compact-o]').textContent=s.o;$('[data-compact-c]').textContent=s.c;$('[data-mode-select]').value=mode;$('[data-stage-select]').value=String(stage);$('[data-title]').textContent=s.name;$('[data-text]').textContent=s.text;$('[data-o]').textContent=s.o;$('[data-c]').textContent=s.c;
  root.querySelectorAll('[data-step]').forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===stage));b.classList.toggle('is-active',i===stage);b.classList.toggle('is-done',seen.has(mode+':'+i))});
  $('[data-act=play]').textContent=playing?'Ⅱ Duraklat':autoRun?'▶ Devam et':'▶ Aşamayı oynat';$('[data-act=play]').setAttribute('aria-pressed',String(playing));
  $('[data-act=prev]').disabled=stage===0;$('[data-act=next]').disabled=stage===2;
  $('[data-act=record]').disabled=recorded||!seen.has(mode+':'+stage);$('[data-act=record]').textContent=recorded?'✓ Gözlem kaydedildi':seen.has(mode+':'+stage)?'Gözlemi kaydet':'Aşamayı gözlemle';
  $('[data-progress]').textContent=progress().completed?'✓ İki dolaşım da tamamlandı.':rows.length+' / 6 gözlem kaydedildi';
  $('[data-exchange-signs]').setAttribute('visibility',stage===1?'visible':'hidden');
  const ret=$('[data-return-result]');if(ret)ret.setAttribute('visibility',stage===2?'visible':'hidden');
  const mobile=$('[data-mobile-effect]'),effect=stage===1?(mode==='small'?'Kanın oksijen oranı artar.':'Kanın karbondioksit oranı artar.'):stage===2&&mode==='small'?'Kanın oksijen oranı artmıştır.':'';
  mobile.textContent=effect;mobile.hidden=!effect;
 }
 function paint(){
  const f=Math.min(1,elapsed/durations[stage]);$('.fc-timer i').style.width=(f*100)+'%';
  for(const m of motion){
   const selected=m.circuit===mode,active=selected&&m.stage===stage,completed=selected&&m.stage<stage;m.group.style.opacity=active?'1':completed?'.75':selected?'.65':'.45';const len=m.path.getTotalLength();
   m.particles.forEach((c,j)=>{if(!active){c.setAttribute('visibility','hidden');return;}c.setAttribute('visibility','visible');const x=f*(1+0.16*j)-0.13*j;const t=Math.max(0,Math.min(1,x));const pt=m.path.getPointAtLength(t*len);c.setAttribute('cx',pt.x);c.setAttribute('cy',pt.y);if(stage===1)c.setAttribute('fill',mix(mode==='small'?BLUE:RED,mode==='small'?RED:BLUE,t));});
  }
  const insetDot=$('[data-inset-blood]');if(insetDot&&stage===1){const t=f;insetDot.setAttribute('cx',mode==='small'?600+158*t:758-158*t);insetDot.setAttribute('fill',mix(mode==='small'?BLUE:RED,mode==='small'?RED:BLUE,t));}
  root.querySelectorAll('[data-local-gas]').forEach(g=>{g.setAttribute('visibility',stage===1?'visible':'hidden');if(stage===1){const path=g.querySelector('[data-local-gas-path]'),dot=g.querySelector('[data-local-gas-dot]'),pt=path.getPointAtLength(((f*2.2)%1)*path.getTotalLength());dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);}});
  for(const m of gasMotion){const active=m.circuit===mode&&stage===1;m.group.setAttribute('visibility',active?'visible':'hidden');if(active){const t=(f*2.2)%1,pt=m.path.getPointAtLength(t*m.path.getTotalLength());m.dot.setAttribute('cx',pt.x);m.dot.setAttribute('cy',pt.y);}}
 }
 function setStage(i,restart=true){stage=Math.max(0,Math.min(2,i));if(restart)elapsed=0;paint();renderState();}
 function tick(ts){if(dead)return;if(last&&playing){elapsed=Math.min(durations[stage],elapsed+Math.min(60,ts-last));if(elapsed>=durations[stage]){seen.add(mode+':'+stage);if(autoRun&&stage<2){stage++;elapsed=0;renderState();}else if(autoRun&&bothRun&&mode==='small'){mode='large';stage=0;elapsed=0;markup();}else{playing=false;autoRun=false;bothRun=false;renderState();}}paint();}last=ts;raf=requestAnimationFrame(tick)}
 function record(){const s=DATA[mode].steps[stage];if(!seen.has(mode+':'+stage)||rows.some(x=>x[0]===DATA[mode].label&&x[1]===s.name))return;rows.push([DATA[mode].label,s.name,s.o,s.c]);renderState();renderLog();notify();}
 function reset(){mode='small';stage=0;elapsed=0;playing=false;autoRun=false;bothRun=false;seen.clear();rows=[];markup();notify();}
 function click(e){const b=e.target.closest('button');if(!b||!root.contains(b)||b.disabled)return;if(b.dataset.mode){bothRun=false;mode=b.dataset.mode;stage=0;elapsed=0;playing=false;autoRun=false;markup();return;}if(b.dataset.step!==undefined){bothRun=false;setStage(+b.dataset.step);playing=false;autoRun=false;renderState();return;}
  const a=b.dataset.act;if(a==='play'){if(elapsed>=durations[stage])elapsed=0;playing=!playing;renderState();}else if(a==='whole'){bothRun=false;autoRun=true;playing=true;setStage(0);renderState();}else if(a==='both'){bothRun=true;autoRun=true;playing=true;mode='small';stage=0;elapsed=0;markup();}else if(a==='replay'){bothRun=false;elapsed=0;playing=true;autoRun=false;paint();renderState();}else if(a==='prev'||a==='next'){bothRun=false;setStage(stage+(a==='prev'?-1:1));playing=false;autoRun=false;renderState();}else if(a==='record'){record();}else if(a==='reset'){reset();}
 }
 function change(e){const el=e.target;if(el.matches('[data-mode-select]')){bothRun=false;mode=el.value;stage=0;elapsed=0;playing=false;autoRun=false;markup();$('[data-mode-select]')?.focus({preventScroll:true});}else if(el.matches('[data-stage-select]')){bothRun=false;setStage(Number(el.value));playing=false;autoRun=false;renderState();}}
 root.addEventListener('change',change);root.addEventListener('click',click);markup();notify();raf=requestAnimationFrame(tick);
 return {reset,record,getProgress:progress,dispose(){dead=true;cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('change',change);root.remove();}};
}
