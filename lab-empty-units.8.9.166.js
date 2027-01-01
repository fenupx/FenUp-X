/* FenUp X – new book-activity companions. Standalone scoped modules. */
let seq=0;
const S={
'5.13':['FB.5.7.1','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/408','MEB Fen Bilimleri 5, 2. kitap s.138–143'],
'6.13':['FB.6.7.2','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/415','MEB Fen Bilimleri 6, 2. kitap s.107–108'],
'7.15':['FB.7.1.4','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/416','MEB Fen Bilimleri 7, 1. kitap s.34–37, 41–42']};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const svg=(title,vb='0 0 560 390')=>`<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" class="fx-lab-svg" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`;
const btn=(a,t,sel=false,disabled=false)=>`<button type="button" data-action="${a}" class="fx-lab-choice${sel?' is-selected':''}" aria-pressed="${sel}"${disabled?' disabled':''}>${esc(t)}</button>`;
const action=(a,t,disabled=false,primary=false)=>`<button type="button" data-action="${a}" class="fx-lab-action${primary?' is-primary':''}"${disabled?' disabled':''}>${esc(t)}</button>`;
const step=(n,t)=>`<div class="fx-lab-step"><b>${n}</b><h3>${esc(t)}</h3></div>`;
const msg=s=>`<div class="fx-lab-status" role="status" aria-live="polite">${esc(s.message)}</div>`;
const head=(k,title,desc)=>`<header class="fx-lab-head"><div class="fx-lab-kicker">${esc(k)}</div><h2>${esc(title)}</h2><details class="fx-lab-guidance"><summary>Deney yönergesi</summary><p>${esc(desc)}</p></details></header>`;
const footer=id=>`<p class="fx-lab-source"><strong>Öğrenme çıktısı:</strong> ${S[id][0]} · ${S[id][2]} · <a target="_blank" rel="noopener" href="${S[id][1]}">TYMM programı</a></p>`;
const log=(headers,rows)=>`<details class="fx-lab-record"><summary>Gözlem defteri · ${rows.length} kayıt</summary>${rows.length?`<table><thead><tr>${headers.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` :'<p>Kaydettiğin gözlemler burada görünecek.</p>'}</details>`;
function controller(host,id,render,initial,take,progress,options) {
 const uid='fxempty'+(++seq),wrap=document.createElement('section');
 wrap.className='fx-empty-lab';wrap.dataset.labRevision=id;wrap.setAttribute('aria-label',{'5.13':'Evsel atıkları ayrıştırma','6.13':'Biyoçeşitlilik gözlem modeli','7.15':'Yıldızın yaşam süreci'}[id]);
 host.replaceChildren(wrap);
 let state=initial(),disposed=false;
 const getProgress=()=>progress(state);
 const notify=()=>{if(typeof options.onProgress==='function')options.onProgress(getProgress());};
 const draw=(focus=null)=>{if(disposed)return;wrap.innerHTML=render(state,uid);if(focus){const b=[...wrap.querySelectorAll('button[data-action]')].find(b=>b.dataset.action===focus&&!b.disabled);if(b)b.focus({preventScroll:true});else{const x=wrap.querySelector('[role=status]');if(x){x.tabIndex=-1;x.focus({preventScroll:true});}}}};
 const go=a=>{if(a==='reset-lab'){state=initial();draw(a);notify();return;}take(state,a);draw(a);if(a==='record')notify();};
 const event=e=>{const b=e.target.closest?.('button[data-action]');if(b&&wrap.contains(b)&&!b.disabled&&!disposed)go(b.dataset.action);};
 wrap.addEventListener('click',event);draw();notify();
 return {reset(){if(!disposed){state=initial();draw();notify();}},dispose(){if(!disposed){disposed=true;wrap.removeEventListener('click',event);wrap.remove();}},getProgress,record(){if(!disposed){const b=wrap.querySelector('[data-action=record]');if(b&&!b.disabled)go('record');}}};
}

const imgPath=(group,name)=>new URL('./lab-empty-assets/'+group+'-'+name+'.webp',import.meta.url).href;
/* R38: 5.13 — MEB 5/2 s.138–143, FB.5.7.1. Virtual sorting only. */
const R38_BINS=[
 {key:'paper',label:'Kâğıt',color:'#71baff',symbol:'♻'},
 {key:'plastic',label:'Plastik',color:'#ffd56e',symbol:'♻'},
 {key:'glass',label:'Cam',color:'#6dd5a4',symbol:'♻'},
 {key:'metal',label:'Metal',color:'#b5c6d4',symbol:'♻'},
 {key:'textile',label:'Tekstil',color:'#c29cf2',symbol:'↺'},
 {key:'organic',label:'Organik atık',color:'#a2c66a',symbol:'↺'},
 {key:'battery',label:'Atık pil',color:'#ed8a85',symbol:'+'},
 {key:'oil',label:'Atık yağ',color:'#efb069',symbol:'●'},
 {key:'other',label:'Diğer atık',color:'#b1bbc6',symbol:'—'},
 {key:'special',label:'Özel toplama',color:'#e1a7cf',symbol:'!'}
];
const R38_GROUPS=[
 {name:'Kitap etkinlikleri',ref:'s. 138–140'},
 {name:'Geri dönüşüm kutuları',ref:'s. 141'},
 {name:'Dikkat edilmesi gerekenler',ref:'s. 142–143'}
];
// The group numbers follow the book; material names are adapted to virtual cards.
const R38_WASTE=[
 // s.138 pictured activity, s.139 materials and evaluation, s.140 consolidation.
 ['food','Besin artıkları','organic',0,'Besin artıkları organik atıklardır; kâğıt, plastik, cam veya metal kutusuna konulmaz.'],
 ['plastic','Kullanılmış plastik su şişesi','plastic',0],
 ['mineral','Kullanılmış cam maden suyu şişesi','glass',0],
 ['cloth','Temiz kumaş parçaları','textile',0,'Kumaş parçaları uygun tekstil toplama noktalarında ayrı değerlendirilebilir.'],
 ['nuts','Kuruyemiş kabukları','organic',0],
 ['metal','Boş alüminyum içecek kutusu','metal',0],
 ['detergent','Boş plastik deterjan bidonu','plastic',0],
 ['jar','Cam turşu kavanozu','glass',0],
 ['glove','Evde kullanılmış tek kullanımlık eldiven','other',0,'Bu kirli evsel atık normal geri dönüşüm kutularına uygun değildir.'],
 ['battery','Bitmiş, sağlam pil','battery',0,'Piller normal kutulara değil, özel atık pil toplama kutusuna bırakılır. Gerçekte yetişkin desteği al.'],
 ['glass','Boş, kırılmamış cam şişe','glass',0],
 ['box','Temiz karton kutu','paper',0],
 ['paperscraps','Temiz kâğıt parçaları','paper',0],
 ['shampoo','Boş plastik şampuan kutusu','plastic',0],
 ['oil','Kapalı kapta kullanılmış sıvı yağ','oil',0,'Bitkisel atık yağ lavaboya dökülmez; sızdırmaz kapta özel toplama noktasına ulaştırılır.'],
 ['moldbread','Küflenmiş ekmek','organic',0],
 ['tomato','Çürümüş domates','organic',0],
 ['comb','Plastik tarak','plastic',0],
 ['notebook','Eskimiş defter','paper',0],
 ['paper','Gazete','paper',0],
 ['milk','Bozulmuş süt','other',0,'Bozulmuş süt geri dönüşüm kutularına konulmaz. Sıvı atıkların uzaklaştırılması için yerel kurallar izlenir.'],
 ['ash','Kömür külü','other',0,'Kömür külü normal geri dönüşüm kutularına uygun değildir.'],
 ['carbattery','Kullanılmış araba aküsü','special',0,'Akü normal atık pil kutusuna atılmaz; yetişkin ve yetkili akü toplama noktası gerekir.'],
 ['blanket','Eskimiş, kuru battaniye','textile',0,'Tekstil toplama noktası uygun durumdaki kumaş ve battaniyeleri ayrı değerlendirebilir; tümü geri dönüştürülebilir demek değildir.'],
 // s.141 bins: already included bottles, boxes, newspaper, notebook and cans.
 ['caps','Temiz plastik şişe kapakları','plastic',1],
 ['bucket','Boş plastik kova','plastic',1],
 ['foodcontainer','Boş plastik gıda kabı','plastic',1],
 ['plate','Kırılmamış cam tabak','glass',1,'Ders kitabında cam grubunda örneklenir. Gerçekte ambalaj camı toplama kuralları yerel olarak değişebilir.'],
 ['tumbler','Kırılmamış cam bardak','glass',1,'Ders kitabında cam grubunda örneklenir. Gerçekte ambalaj camı toplama kuralları yerel olarak değişebilir.'],
 ['book','Kullanılmış kitap','paper',1],
 ['foil','Temiz metal folyo','metal',1,'Ders kitabında metal grubundadır. Gerçek toplama için yerel kuralları izlemek gerekir.'],
 ['cutlery','Metal çatal ve bıçak','metal',1,'Ders kitabında metal grubundadır. Kesici araçları gerçekte çocuklar elleçlemez; yetişkin desteği gerekir.'],
 // s.142 wrong-bin examples; context-sensitive special collection.
 ['grease','Yağlanmış kâğıt','other',2],
 ['carbon','Kullanılmış karbon kâğıdı','other',2],
 ['wallpaper','Sökülmüş duvar kâğıdı','other',2],
 ['tape','Kullanılmış yapıştırma bandı','other',2],
 ['wax','Mumlu kâğıt','other',2],
 ['towel','Kullanılmış kâğıt havlu','other',2],
 ['toiletpaper','Kullanılmış tuvalet kâğıdı','other',2],
 ['paint','Boya artığı bulunan kap','special',2,'Boya normal geri dönüşüm kutularına konulmaz; yetişkin ve yetkili toplama noktası gerekir.'],
 ['deodorant','Kullanılmış deodorant kutusu','special',2,'Bu kutu normal geri dönüşüm kutusuna konulmaz; uygun toplama yolu yerel kurala göre belirlenir.'],
 ['motoroil','Kullanılmış motor yağı kutusu','special',2,'Motor yağı kutusu normal geri dönüşüme veya bitkisel atık yağ kumbarasına konulmaz.'],
 ['medical','Tıbbi atık – evsel atık değildir','special',2,'Tıbbi atık evsel atık değildir. Dokunulmaz; sağlık kuruluşunun özel toplama işlemi gerekir.']
].map(([id,label,key,group,reason])=>({id,label,key,group,reason}));
const R38_OLD_ASSETS=new Set(['plastic','glass','paper','metal','box','jar','grease','tissue']);
const r38WasteImg=item=>new URL('./lab-empty-assets/waste-'+(R38_OLD_ASSETS.has(item.id)?item.id:'r38-'+item.id)+'.webp',import.meta.url).href;
const r38GroupItems=g=>R38_WASTE.filter(x=>x.group===g);
const r38Reason=item=>item.reason||({paper:'Temiz kâğıt ve karton, kâğıt geri dönüşüm grubunda ayrı toplanır.',plastic:'Bu temiz plastik atık, plastik toplama grubundadır.',glass:'Bu kırılmamış cam atık, cam toplama grubundadır.',metal:'Bu temiz metal atık, metal toplama grubundadır.',organic:'Bu organik atık, normal geri dönüşüm kutularından ayrı toplanır.',other:'Bu atık normal geri dönüşüm kutularına uygun değildir.'}[item.key]||'Bu atık ayrı ve uygun toplama noktasına yönlendirilir.');
const r38SortStart=()=>({group:0,rows:[],done:new Set(),selected:null,item:null,phase:'idle',message:'Atığı uygun kutuya sürükle veya kutuya dokun.'});
function r38Current(s){return s.item||r38GroupItems(s.group).find(x=>!s.done.has(x.id));}
function r38WasteRender(s){
 const item=r38Current(s),round=r38GroupItems(s.group),roundDone=round.filter(x=>s.done.has(x.id)).length,complete=s.done.size===R38_WASTE.length;
 const correct=s.phase==='correct',wrong=s.phase==='wrong';
 const status=correct?'Doğru!':wrong?'Bir daha dene.':complete?'Tebrikler!':item?'Kutuyu seç':'Bu grup tamamlandı';
 const nextLabel=correct?(roundDone===round.length?(complete?'Sonucu göster':'Sonraki grup'):'Sıradaki atık'):item?'Sıradaki atık':complete?'Tüm kartlar tamamlandı':'Sonraki grup';
 const card=item?'<div class="r38-waste-card"><div class="r38-waste-belt"></div><img class="r38-waste-object'+(correct?' r38-waste-placed':'')+'" data-waste-item draggable="false" src="'+r38WasteImg(item)+'" alt="'+esc(item.label)+'" '+(correct?'aria-hidden="true"':'')+'><div class="r38-waste-badge '+(correct?'is-right':wrong?'is-wrong':'')+'" aria-hidden="true">'+(correct?'✓':wrong?'✕':'')+'</div></div><strong class="r38-waste-item-title">'+esc(item.label)+'</strong>':'<div class="r38-waste-finish"><b>✓</b><strong>'+ (complete?'Tüm kartlar tamamlandı!':'Grup tamamlandı!')+'</strong><span>'+roundDone+' / '+round.length+' doğru ayrıştırma</span></div>';
 return head('AYRIŞTIRMA · 5.13','Evsel atıkları doğru gruba ayır','Kitapta geçen atık örneklerini sırayla incele. Sanal kartı uygun kutuya sürükle veya kutuya dokun. Gerçek atıklara dokunma. Diğer ve özel toplama sanal sınıflandırma gruplarıdır; özel atıklar ayrı yetkili toplama noktalarına gider. Yerel toplama kuralları değişebilir.')+
 '<div class="r38-waste-toolbar"><div class="r38-waste-rounds" role="group" aria-label="Kitap etkinliği grupları">'+R38_GROUPS.map((g,i)=>{const n=r38GroupItems(i).filter(x=>s.done.has(x.id)).length,all=n===r38GroupItems(i).length;return '<button type="button" class="r38-waste-round'+(s.group===i?' is-active':'')+(all?' is-complete':'')+'" data-action="group-'+i+'" aria-pressed="'+(s.group===i)+'"><span>'+esc(g.name)+'</span><small>'+n+'/'+r38GroupItems(i).length+' · '+g.ref+'</small></button>'}).join('')+'</div><div class="r38-waste-total"><strong>'+s.done.size+' / '+R38_WASTE.length+'</strong><span>kart ayrıldı</span></div></div>'+
 '<div class="fx-lab-grid fx-experiment-first r38-waste-grid"><div class="fx-lab-visual r38-waste-visual"><div class="r38-waste-stage"><div class="r38-waste-stagehead"><span>ATIK KARTI</span><b>'+roundDone+' / '+round.length+'</b></div>'+card+'<div class="r38-waste-instruction">'+(item&&!correct?'<b>☝</b> Sürükle veya uygun kutuya dokun.':correct?'Doğru kutuya yerleştirildi.':'Başka grubu seçebilirsin.')+'</div></div></div>'+
 '<div class="fx-lab-controls r38-waste-controls"><div class="r38-bin-guide"><h3>Uygun toplama kutusunu seç</h3><small>Kitap grupları; gerçek toplama kuralları değişebilir.</small></div><div class="r38-waste-bins" role="group" aria-label="Toplama kutuları">'+R38_BINS.map(b=>{
 const n=s.rows.filter(r=>r[1]===b.label).length,sel=s.selected===b.key;
 return '<button type="button" class="r38-waste-bin'+(sel&&correct?' is-right':sel&&wrong?' is-wrong':'')+'" data-action="bin-'+b.key+'" data-bin="'+b.key+'" style="--bin-color:'+b.color+'" aria-label="'+esc(b.label)+' toplama kutusu, '+n+' kart" '+(!item||correct?'disabled':'')+'><span class="r38-waste-lid"></span><span class="r38-waste-binbody"><span class="r38-bin-symbol" aria-hidden="true">'+(sel&&correct?'✓':sel&&wrong?'✕':b.symbol)+'</span><strong>'+b.label+'</strong><small>'+n+'</small></span></button>';}).join('')+'</div>'+
 '<div class="r38-waste-feedback '+(correct?'is-right':wrong?'is-wrong':'')+'" role="status" aria-live="polite"><span aria-hidden="true">'+(correct?'✓':wrong?'✕':'•')+'</span><div><b>'+status+'</b><p>'+esc(s.message)+'</p></div></div><div class="r38-waste-actions">'+action('record',nextLabel,(!correct&&!!item)||(!item&&complete),true)+action('reset-lab','Sıfırla')+'</div></div></div>'+
 log(['Atık kartı','Toplama grubu','Gözlem sonucu'],s.rows)+footer('5.13');
}
function mountR38Waste(host,options={}){
 const wrap=document.createElement('section');wrap.className='fx-empty-lab fx-r38-waste';wrap.dataset.labRevision='5.13';wrap.setAttribute('aria-label','Evsel atıkları ayrıştırma');host.replaceChildren(wrap);
 let s=r38SortStart(),disposed=false,flight=null,drag=null;
 const progress=()=>({count:s.done.size,completed:s.done.size===R38_WASTE.length});
 const notify=()=>options.onProgress?.(progress());
 const clearFlight=()=>{if(flight){flight.remove();flight=null;}};
 const reset=()=>{clearFlight();s=r38SortStart();draw();notify();};
 const draw=(focus=null)=>{if(disposed)return;const open=wrap.querySelector('.fx-lab-record')?.open;wrap.innerHTML=r38WasteRender(s);if(open){const d=wrap.querySelector('.fx-lab-record');if(d)d.open=true;}if(focus){const b=[...wrap.querySelectorAll('button[data-action]')].find(b=>b.dataset.action===focus&&!b.disabled);if(b)b.focus({preventScroll:true});}};
 const advance=()=>{s.item=null;s.phase='idle';s.selected=null;const next=r38Current(s);if(!next){const open=R38_GROUPS.findIndex((_,g)=>r38GroupItems(g).some(x=>!s.done.has(x.id)));if(open>=0)s.group=open;}s.message=s.done.size===R38_WASTE.length?'Tüm atık kartlarını doğru gruplandırdın.':'Atığı uygun kutuya sürükle veya kutuya dokun.';draw();};
 const animate=(item,start,key)=>{
  if(!start||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const target=wrap.querySelector('[data-bin="'+key+'"] .r38-waste-lid')?.getBoundingClientRect();if(!target)return;
  const clone=document.createElement('img');clone.src=r38WasteImg(item);clone.className='r38-waste-flight';clone.setAttribute('aria-hidden','true');clone.style.cssText='position:fixed;left:'+start.x+'px;top:'+start.y+'px;width:'+start.width+'px;height:'+start.height+'px;';wrap.append(clone);flight=clone;
  const dx=target.x+target.width/2-start.x-start.width/2,dy=target.y+target.height/2-start.y-start.height/2;
  const a=clone.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.24)',opacity:.1}],{duration:550,easing:'cubic-bezier(.5,.02,.9,.7)',fill:'forwards'});
  a.finished.catch(()=>{}).finally(()=>{clone.remove();if(flight===clone)flight=null;});
 };
 const choose=(key,start=null)=>{
  if(disposed||s.phase==='correct')return;const item=r38Current(s);if(!item)return;
  start=start||wrap.querySelector('[data-waste-item]')?.getBoundingClientRect();clearFlight();s.selected=key;
  if(key===item.key){s.item=item;s.phase='correct';s.message=r38Reason(item);s.done.add(item.id);s.rows.push([item.label,R38_BINS.find(b=>b.key===key).label, r38Reason(item)]);draw('record');animate(item,start,key);notify();}
  else {s.phase='wrong';s.message='Bu kutu uygun değil. Atığın türünü ve ne durumda olduğunu inceleyip yeniden seç.';draw('bin-'+key);}
 };
 const go=a=>{
  if(a==='reset-lab'){reset();return;}
  if(a.startsWith('group-')){clearFlight();s.group=Number(a.slice(6));s.item=null;s.phase='idle';s.selected=null;s.message='Atığı uygun kutuya sürükle veya kutuya dokun.';draw(a);return;}
  if(a.startsWith('bin-')){choose(a.slice(4));return;}
  if(a==='record'&&(s.phase==='correct'||!r38Current(s)))advance();
 };
 const click=e=>{const b=e.target.closest?.('button[data-action]');if(b&&wrap.contains(b)&&!b.disabled&&!disposed)go(b.dataset.action);};
 const hit=(x,y)=>document.elementsFromPoint(x,y).map(el=>el.closest?.('[data-bin]')).find(b=>b&&wrap.contains(b)&&!b.disabled);
 const clearDrag=()=>{if(!drag)return;drag.el.style.transform='';drag.el.classList.remove('r38-dragging');wrap.querySelectorAll('.r38-drop-target').forEach(b=>b.classList.remove('r38-drop-target'));drag=null;};
 const down=e=>{const el=e.target.closest?.('[data-waste-item]');if(!el||s.phase==='correct'||e.button>0)return;drag={id:e.pointerId,el,x:e.clientX,y:e.clientY,moved:false};try{wrap.setPointerCapture(e.pointerId);}catch{}e.preventDefault();};
 const move=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<7)return;drag.moved=true;drag.el.classList.add('r38-dragging');drag.el.style.transform='translate('+dx+'px,'+dy+'px)';const target=hit(e.clientX,e.clientY);wrap.querySelectorAll('.r38-drop-target').forEach(b=>b.classList.remove('r38-drop-target'));target?.classList.add('r38-drop-target');e.preventDefault();};
 const up=e=>{if(!drag||drag.id!==e.pointerId)return;const target=drag.moved?hit(e.clientX,e.clientY):null,start=drag.el.getBoundingClientRect();clearDrag();try{wrap.releasePointerCapture(e.pointerId);}catch{}if(target)choose(target.dataset.bin,start);};
 wrap.addEventListener('click',click);wrap.addEventListener('pointerdown',down);wrap.addEventListener('pointermove',move);wrap.addEventListener('pointerup',up);wrap.addEventListener('pointercancel',clearDrag);draw();notify();
 return {getProgress:progress,record(){if(!disposed&&s.phase==='correct')advance();},reset(){if(!disposed)reset();},dispose(){disposed=true;clearFlight();clearDrag();wrap.removeEventListener('click',click);wrap.removeEventListener('pointerdown',down);wrap.removeEventListener('pointermove',move);wrap.removeEventListener('pointerup',up);wrap.removeEventListener('pointercancel',clearDrag);wrap.remove();}};
}

/* 6.13 — fictional data for evidence-based comparison; no actual habitat statistics. */
const SCENARIOS=[
 {id:'meadow',name:'Mera alanları',a:'Kontrollü otlatılan alan',b:'Aşırı otlatılan alan',aCount:8,bCount:3,aCover:'Yoğun',bCover:'Seyrek',aFeature:'Otlatma kısa aralıklarla sınırlı',bFeature:'Otlatma uzun süre kesintisiz',threats:['Aşırı otlatma','Denetimli koruma','Atıkların ayrı toplanması'],evidence:['B alanında daha az bitki türü gözlenmesi','A alanında havanın daha soğuk olması','İki alanın aynı tür sayısına sahip olması'],pred:['Aşırı otlatma sürerse tür çeşitliliği azalabilir','Aşırı otlatma sürerse tüm türler mutlaka artar','Aşırı otlatma türlerin yaşamını hiç etkilemez'],actions:['Otlatmayı düzenleyip yaşam alanını korumak','Otlatma baskısını daha da artırmak','Bitki örtüsüne zarar vermeyi sürdürmek'],reason:'Aşırı otlatma bitki örtüsüne ve yaşam alanına zarar verebilir.'},
 {id:'forest',name:'Orman alanları',a:'Doğal örtüsü korunan alan',b:'Ağaçları tahrip edilen alan',aCount:9,bCount:4,aCover:'Yoğun',bCover:'Azalmış',aFeature:'Ağaç örtüsü yoğun',bFeature:'Ağaç örtüsünde kesim izleri',threats:['Orman tahribatı','Doğal örtünün korunması','Türlerin yaşam alanlarının korunması'],evidence:['B alanında daha az bitki türü gözlenmesi','B alanında bitki türlerinin her zaman artması','A ve B alanlarında aynı tür sayısının görülmesi'],pred:['Tahribat sürerse tür çeşitliliği azalabilir','Tahribat sürerse tüm türler mutlaka çoğalır','Tahribat sürerse hiçbir tür etkilenmez'],actions:['Doğal yaşam alanlarını korumak','Daha fazla ağaç kesilmesini sağlamak','Orman alanlarını kontrolsüzce azaltmak'],reason:'Orman tahribatı canlıların yaşam alanlarının daralmasına yol açabilir.'}
];
const habitatStart=()=>({scenario:0,answers:{},savedAnswers:[{},{}],rows:[],message:'İki alanı karşılaştır ve ilk soruyu yanıtla.'});
function tree(x,y,size,dead=false) {
 return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M22 46V82" stroke="#795b42" stroke-width="9" stroke-linecap="round"/>${dead?'<path d="M20 58l-13-18m16 8l14-15" stroke="#83644b" stroke-width="5" stroke-linecap="round" fill="none"/>':'<circle cx="20" cy="31" r="20" fill="#378f54"/><circle cx="35" cy="45" r="17" fill="#57ac61"/><circle cx="8" cy="45" r="15" fill="#88c46d"/><circle cx="18" cy="16" r="12" fill="#91c66a"/>'}</g>`;
}
function grass(x,y,scale,color='#91c970'){
 return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 21Q-8 0-13 4Q-5 7 2 24M3 24Q3 0 10-3Q11 12 5 24M8 24Q20 6 24 12Q16 14 10 25" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/></g>`;
}
function flower(x,y,c) {return `<g transform="translate(${x} ${y})"><path d="M0 0v20" stroke="#5d984d" stroke-width="3"/>${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-8" rx="4" ry="7" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ecca55"/></g>`;}
function habitatArt(s,uid){
 const v=SCENARIOS[s.scenario];
 return `<div class="fx-habitat-scene r38-bio-scene" aria-label="Karşılaştırılacak iki yaşam alanı">
 <div class="fx-scene-top"><strong>İki alanı karşılaştır</strong><span>Temsilî veriler · Eş alan ve gözlem süresi</span></div>
 <div class="fx-habitat-pair">${[0,1].map(i=>{const rich=i===0,count=rich?v.aCount:v.bCount;return `<figure class="fx-habitat-panel"><div class="r38-bio-land-title"><b>${rich?'A':'B'}</b><strong>${esc(rich?v.a:v.b)}</strong></div><div class="fx-habitat-photo"><img src="${imgPath('habitat',v.id+'-'+(rich?'a':'b'))}" alt="${esc(rich?v.a:v.b)}"></div><figcaption><strong class="r38-bio-count"><b>${count}</b><span>gözlenen bitki türü</span></strong><div class="fx-habitat-meter" aria-hidden="true"><i style="--fill:${count*10}%"></i></div><span>Bitki örtüsü: <b>${rich?v.aCover:v.bCover}</b></span></figcaption></figure>`;}).join('')}</div>
 <p class="fx-lab-caption">Kurgusal örnek veriler; gerçek araştırma sonucu değildir.</p></div>`;
}
const HAB_KEYS=['threat','evidence','pred','action'];
const HAB_STAGES=['Tehdit','Kanıt','Tahmin','Önlem'];
const HAB_QUESTIONS=['Hangi etken biyoçeşitliliği tehdit ediyor?','Hangi gözlem bu düşünceyi destekliyor?','Bu durum sürerse ne olabilir?','Bu yaşam alanını nasıl koruyabiliriz?'];
function habitatChoice(s,k,idx){
 const v=SCENARIOS[s.scenario],arr={threat:v.threats,evidence:v.evidence,pred:v.pred,action:v.actions}[k];
 const order=(s.scenario+idx)%2===0?[1,0,2]:[2,1,0];
 return `<div class="fx-empty-answer-group r38-bio-answers">${order.map(i=>btn(k+'-'+i,arr[i],s.answers[k]===i)).join('')}</div>`;
}
function habitatRender(s,uid) {
 const v=SCENARIOS[s.scenario],ready=HAB_KEYS.every(k=>s.answers[k]===0),already=s.rows.some(r=>r[0]===v.name),next=HAB_KEYS.findIndex(k=>s.answers[k]!==0);
 const completed=s.rows.length===SCENARIOS.length, wrong=next>=0&&s.answers[HAB_KEYS[next]]!==undefined;
 return head('VERİDEN TAHMİN · 6.13','Biyoçeşitliliği tehdit eden faktörler','İki yaşam alanını karşılaştır. Tehdidi belirle, verilerle destekle, tahmin yap ve koruyucu önlem seç. Bu modelin kurgusal verileriyle ilişki kurulabilir; gerçek tahminler ek saha araştırmaları ve güvenilir kaynaklarla sınanmalıdır.')+
 `<div class="r38-bio-toolbar"><div class="r38-bio-scenario"><span>Yaşam alanı</span><div class="fx-lab-choice-grid">${SCENARIOS.map((x,i)=>btn('scenario-'+i,x.name,s.scenario===i)).join('')}</div></div><div class="r38-bio-progress" aria-label="${next===-1?4:next} / 4 aşama">${HAB_KEYS.map((x,i)=>`<span class="${s.answers[x]===0?'is-complete':next===i?'is-current':''}"><b>${s.answers[x]===0?'✓':i+1}</b><small>${HAB_STAGES[i]}</small></span>`).join('')}</div></div>
 <div class="fx-lab-grid r38-bio-grid"><div class="fx-lab-visual">${habitatArt(s,uid)}</div><div class="fx-lab-controls r38-bio-controls">
 <div class="r38-bio-question"><span>${next>=0?'ADIM '+(next+1)+' / 4':already?'KAYIT TAMAMLANDI':'SON ADIM'}</span>
 <h3>${next>=0?HAB_QUESTIONS[next]:completed?'İki yaşam alanını da inceledin.':already?'Bu alanı inceledin.':'Gözlem ve tahminini kaydet.'}</h3></div>
 ${next>=0?habitatChoice(s,HAB_KEYS[next],next):`<div class="r38-bio-summary"><strong>✓ Dört adım tamamlandı</strong><span>${esc(v.pred[0])}.</span></div>`}
 <div class="fx-lab-status r38-bio-status${wrong?' is-wrong':next!==0||already?' is-good':''}" role="status" aria-live="polite">${wrong?'× ':next!==0||already?'✓ ':''}${esc(s.message)}</div>
 ${ready&&!already?action('record','Gözlemi kaydet',false,true):''}
 ${already&&!completed?action('scenario-'+(s.scenario===0?1:0),'Diğer alanı incele',false,true):''}
 <div class="r38-bio-bottom"><span>${s.rows.length} / ${SCENARIOS.length} alan kaydedildi</span>${action('reset-lab','Sıfırla')}</div></div></div>
 ${log(['Alan','Belirlenen tehdit','Kanıt','Tahmin ve çözüm'],s.rows)}${footer('6.13')}`;
}
function habitatAct(s,a){
 if(a.startsWith('scenario-')){
  const i=Number(a.slice(9));if(i<0||i>=SCENARIOS.length||i===s.scenario)return;
  s.savedAnswers[s.scenario]=s.answers;s.scenario=i;s.answers=s.savedAnswers[i];
  s.message=s.rows.some(r=>r[0]===SCENARIOS[i].name)?'Bu alanın gözlemi deftere kaydedildi.':'İki alanı karşılaştır ve sıradaki adımı yanıtla.';return;
 }
 const v=SCENARIOS[s.scenario],m=/^(threat|evidence|pred|action)-([0-2])$/.exec(a);
 if(m){const k=m[1],i=Number(m[2]);s.answers[k]=i;s.savedAnswers[s.scenario]=s.answers;s.message=i===0?({threat:'Doğru! '+v.reason,evidence:'Doğru! Bu veri düşünceni destekler.',pred:'Doğru! Veriye uygun bir olasılık belirledin.',action:'Doğru! Şimdi gözlemini kaydet.'}[k]):'Tekrar dene. İki alanın verilerini karşılaştır.';return;}
 if(a==='record'&&HAB_KEYS.every(k=>s.answers[k]===0)&&!s.rows.some(r=>r[0]===v.name)){
  s.rows.push([v.name,v.threats[0],`A: ${v.aCount}, B: ${v.bCount} gözlenen tür`,v.pred[0]+'; '+v.actions[0]]);
  s.message=s.rows.length===SCENARIOS.length?'İki gözlem de kaydedildi.':'Gözlemin kaydedildi.';
 }
}

/* R37 — continuous role-play observation with a genuine alternative ending. */
const STAR_STAGES=[
 {id:'nebula',label:'Bulutsu',role:'Yıldızların doğduğu gaz ve toz bölgesiyim.',detail:'Yıldız oluşumunun ilk aşamasını gözlemle.'},
 {id:'proto',label:'Önyıldız',role:'Yıldız oluşumunun erken basamağıyım.',detail:'Bulutsudan sonra önyıldız oluşur.'},
 {id:'small',label:'Küçük kütleli yıldız',role:'Küçük kütleli yıldızların yaşam yolunu temsil ediyorum.',detail:'Bu modelde Güneş benzeri yıldızların yaşam yolu izlenir.'},
 {id:'large',label:'Büyük kütleli yıldız',role:'Büyük kütleli yıldızların yaşam yolunu temsil ediyorum.',detail:'Büyük kütleli yıldızların sonraki yaşam evreleri farklıdır.'},
 {id:'redgiant',label:'Kırmızı dev',role:'Küçük kütleli yıldızın ileri yaşam basamağıyım.',detail:'Yıldız genişleyerek kırmızı dev evresine geçer.'},
 {id:'supergiant',label:'Kırmızı süperdev',role:'Büyük kütleli yıldızın ileri yaşam basamağıyım.',detail:'Büyük kütleli yıldızın yaşam yolundaki genişleme evresi.'},
 {id:'planetary',label:'Gezegenimsi bulutsu',role:'Yıldızın uzaya dağılan dış katmanlarını temsil ederim.',detail:'Küçük kütleli yıldız yolunda dış katmanlar uzaya dağılır.'},
 {id:'white',label:'Beyaz cüce',role:'Küçük kütleli yıldız yolundaki kalıntıyım.',detail:'Yıldızın yaşam modelinde geride beyaz cüce kalır.'},
 {id:'supernova',label:'Süpernova',role:'Büyük kütleli yıldızın yaşamında gerçekleşebilen şiddetli patlamayım.',detail:'Patlama sonrası farklı yıldızlarda iki olası sonuç görülebilir.'},
 {id:'neutron',label:'Nötron yıldızı',role:'Olası kalıntılardan biriyim.',detail:'Büyük kütleli yıldız yolunda oluşabilecek sonuçlardan biri.'},
 {id:'black',label:'Kara delik',role:'Diğer olası kalıntıyım.',detail:'Büyük kütleli yıldız yolunda oluşabilecek diğer sonuç.'}
];
const stageById=id=>STAR_STAGES.find(x=>x.id===id);
const STAR_PATHS={small:['nebula','proto','small','redgiant','planetary','white'],large:['nebula','proto','large','supergiant','supernova','alternatives']};
const starLabel=id=>id==='alternatives'?'İki olası kalıntı':stageById(id).label;
const starStart=()=>({path:'small',index:0,rows:[],seen:{small:new Set([0]),large:new Set([0])},playing:false,message:'Oynat veya adım adım ilerle. Her evrede yıldızın rolünü gözlemle.'});
const starEnd=s=>s.index===5;
const starReady=s=>starEnd(s)&&s.seen[s.path].size===6;
const starKeys=s=>s.path==='small'?['white']:['neutron','black'];
function starVisual(s){
 const ids=STAR_PATHS[s.path],id=ids[s.index],st=stageById(id),prev=s.index>0?ids[s.index-1]:null;
 const img=(v,klass='')=>`<img class="${klass}" data-stage="${v}" src="${imgPath('star',v)}" alt="${esc(starLabel(v))}" draggable="false">`;
 const scene=id==='alternatives'?`<div class="r37-branch"><div class="r37-branch-head"><span>Patlama sonrası</span><b>Süpernova</b><svg viewBox="0 0 320 38" preserveAspectRatio="none" aria-hidden="true"><path d="M160 1V12H78V30 M160 12H242V30" fill="none" stroke="#f9c777" stroke-width="2.5" stroke-linecap="round"/><path d="M72 25l6 8 6-8 M236 25l6 8 6-8" fill="none" stroke="#f9c777" stroke-width="2.5" stroke-linecap="round"/></svg></div><div class="r37-branch-grid"><div class="r37-endcard">${img('neutron','r37-endimg')}<strong>Nötron yıldızı</strong><small>Bir olası sonuç</small></div><span class="r37-or">ya da</span><div class="r37-endcard">${img('black','r37-endimg')}<strong>Kara delik</strong><small>Diğer olası sonuç</small></div></div><p class="r37-branch-note">Aynı yıldızın iki sonu değil, farklı yıldızlar için iki alternatif sonuçtur.</p></div>`:
 `<div class="r37-single ${id==='supernova'?'r37-burst':''}">${prev&&prev!=='alternatives'?img(prev,'r37-prev'):''}${img(id,'r37-current')}<div class="r37-legend"><b>${esc(st.label)}</b><span>${esc(st.detail)}</span></div></div>`;
 return `<section class="r37-observatory"><div class="r37-observatory-head"><strong>${s.path==='small'?'Küçük kütleli yıldız yolu':'Büyük kütleli yıldız yolu'}</strong><span>${s.index+1} / 6 aşama</span></div><div class="r37-stage" data-current-stage="${id}">${scene}</div><div class="r37-timeline" aria-label="Yaşam basamakları">${ids.map((v,i)=>`<button type="button" data-action="jump-${i}" aria-current="${i===s.index?'step':'false'}" class="${i===s.index?'active':s.seen[s.path].has(i)?'visited':''}"><span>${i+1}</span><b>${esc(starLabel(v))}</b></button>`).join('')}</div><p class="fx-lab-caption">Temsilî görseller; gerçek boyut veya zaman ölçeğini göstermez.</p></section>`;
}
function starRender(s){
 const id=STAR_PATHS[s.path][s.index],st=stageById(id),already=starKeys(s).every(v=>s.rows.some(r=>r[0]===stageById(v).label));
 const role=st?esc(st.role):'İki olası kalıntı olarak birlikte gösteriliyoruz; aynı yıldızın iki ayrı sonucu değiliz.';
 const complete=['Beyaz cüce','Nötron yıldızı','Kara delik'].every(v=>s.rows.some(r=>r[0]===v));
 return head('GÖZLEM MODELİ · 7.15','Yıldızların yaşam süreci','Yıldızın başlangıç kütlesine göre yaşam yolunu izle. Oynat düğmesiyle evreler sırayla canlanır; istediğin zaman duraklat, ileri ya da geri al. Her evreyi temsil eden rolü açıklayarak kendi yaşam süreci modelini oluştur.')+
 `<div class="r37-star-shell"><div class="r37-toolbar"><div class="fx-lab-choice-grid">${btn('path-small','Küçük kütleli',s.path==='small')}${btn('path-large','Büyük kütleli',s.path==='large')}</div><button type="button" data-action="fullscreen" class="fx-lab-action r37-fullscreen" aria-label="Tam ekran görünümünü değiştir">⛶ Tam ekran</button></div>
 <div class="fx-lab-grid fx-experiment-first r37-star-grid"><div class="fx-lab-visual">${starVisual(s)}</div><div class="fx-lab-controls r37-star-controls">
 <div class="r37-role"><span>CANLANDIRILAN ROL</span><strong>${esc(starLabel(id))}</strong><p>${role}</p></div>
 <div class="r37-play-controls">${action('previous','‹ Önceki',s.index===0)}${action('play',s.playing?'Ⅱ Duraklat':starEnd(s)?'↻ Yeniden oynat':'▶ Oynat',false,true)}${action('next','Sonraki ›',starEnd(s))}</div>
 <p class="fx-lab-small">Oynatma yalnızca aşamaları sırayla gösterir. Önceki, Sonraki veya bir aşama seçimi oynatmayı duraklatır.</p>
 <div class="r37-compare-note"><strong>İki farklı yaşam yolu</strong><p>Küçük kütleli yıldız yolunda beyaz cüce; büyük kütleli yıldız yolunda ise süpernova sonrasında nötron yıldızı veya kara delik oluşabilir.</p></div>
 ${action('record',already?'Bu yol kaydedildi':s.path==='large'?'İki olası sonucu kaydet':'Yaşam yolunu kaydet',!starReady(s)||already,true)}
 <p class="fx-lab-small">${complete?'Üç sonuç da gözlem defterinde.':s.rows.length+' / 3 sonuç kaydedildi. Bu yolda '+s.seen[s.path].size+'/6 aşama gözlemlendi.'}</p>
 ${msg(s)}<div class="fx-lab-choice-grid">${action('path-clear','Yolu yeniden başlat')}${action('reset-lab','Tümünü sıfırla')}</div></div></div></div>
 ${log(['Son aşama','Kaydedilen yaşam yolu'],s.rows)}${footer('7.15')}`;
}
function mountStar(host,options={}){
 const wrap=document.createElement('section');wrap.className='fx-empty-lab fx-r37-star';wrap.dataset.labRevision='7.15';wrap.setAttribute('aria-label','Yıldızların yaşam süreci');host.replaceChildren(wrap);
 let s=starStart(),timer=null,disposed=false,expanded=false;const interval=Number.isFinite(options.stageMs)?Math.max(500,options.stageMs):3600;
 const progress=()=>({count:s.rows.length,completed:['Beyaz cüce','Nötron yıldızı','Kara delik'].every(v=>s.rows.some(r=>r[0]===v))});
 const notify=()=>options.onProgress?.(progress());
 const stop=()=>{clearTimeout(timer);timer=null;s.playing=false;};
 const updateFullscreen=()=>{const b=wrap.querySelector('[data-action="fullscreen"]');if(b)b.textContent=(document.fullscreenElement===wrap||expanded)?'⊡ Tam ekrandan çık':'⛶ Tam ekran';};
 const draw=(focus=null)=>{if(disposed)return;const recordOpen=wrap.querySelector('.fx-lab-record')?.open;wrap.innerHTML=starRender(s);if(recordOpen){const d=wrap.querySelector('.fx-lab-record');if(d)d.open=true;}updateFullscreen();if(focus){const b=[...wrap.querySelectorAll('[data-action]')].find(v=>v.dataset.action===focus&&!v.disabled);if(b)b.focus({preventScroll:true});}};
 const playTick=()=>{if(disposed||!s.playing)return;if(starEnd(s)){stop();draw();return;}s.index++;s.seen[s.path].add(s.index);s.message=starEnd(s)?(starReady(s)?'Yaşam yolunun son aşamasına ulaştın. Gözlemini kaydet.':'Kaydetmek için diğer yaşam aşamalarını da gözlemle.'):'Aşama değişti: '+starLabel(STAR_PATHS[s.path][s.index]);if(starEnd(s))stop();draw();if(s.playing)timer=setTimeout(playTick,interval);};
 const exitExpanded=()=>{expanded=false;wrap.classList.remove('r37-expanded');updateFullscreen();};
 const fullscreen=async()=>{if(document.fullscreenElement===wrap){await document.exitFullscreen?.();return;}if(expanded){exitExpanded();return;}try{if(wrap.requestFullscreen&&!document.fullscreenElement){await wrap.requestFullscreen();updateFullscreen();return;}}catch{} expanded=true;wrap.classList.add('r37-expanded');updateFullscreen();};
 const go=a=>{
 if(a==='fullscreen'){fullscreen();return;}
 if(a==='reset-lab'){stop();s=starStart();notify();}
 else if(a==='play'){if(s.playing){stop();s.message='Oynatma duraklatıldı.';}else{if(starEnd(s))s.index=0;s.seen[s.path].add(s.index);s.playing=true;s.message='Yaşam aşamaları oynatılıyor.';timer=setTimeout(playTick,interval);}}
 else if(a==='path-small'||a==='path-large'||a==='path-clear'){stop();if(a!=='path-clear')s.path=a.slice(5);else s.seen[s.path]=new Set([0]);s.index=0;s.seen[s.path].add(0);s.message='Yeni yaşam yolu hazır.';}
 else if(a==='next'||a==='previous'||a.startsWith('jump-')){stop();s.index=a==='next'?Math.min(5,s.index+1):a==='previous'?Math.max(0,s.index-1):Math.min(5,Math.max(0,Number(a.slice(5))||0));s.seen[s.path].add(s.index);s.message=starEnd(s)?(starReady(s)?'Yaşam yolunun son aşamasına ulaştın. Gözlemini kaydet.':'Kaydetmek için diğer yaşam aşamalarını da gözlemle.'):'Aşama: '+starLabel(STAR_PATHS[s.path][s.index]);}
 else if(a==='record'&&starReady(s)){stop();const ids=STAR_PATHS[s.path].slice(0,5);for(const end of starKeys(s)){const name=stageById(end).label;if(!s.rows.some(r=>r[0]===name))s.rows.push([name,[...ids,end].map(starLabel).join(' → ')]);}s.message=s.path==='large'?'İki alternatif yol ayrı ayrı kaydedildi.':'Beyaz cüceyle sonlanan yaşam yolu kaydedildi.';notify();}
 draw(a);
 };
 const click=e=>{const b=e.target.closest?.('button[data-action]');if(b&&wrap.contains(b)&&!b.disabled&&!disposed)go(b.dataset.action);};
 const key=e=>{if(e.key==='Escape'&&expanded)exitExpanded();};
 wrap.addEventListener('click',click);document.addEventListener('fullscreenchange',updateFullscreen);document.addEventListener('keydown',key);draw();notify();
 return {getProgress:progress,record(){if(!disposed&&starReady(s))go('record');},reset(){if(!disposed)go('reset-lab');},dispose(){if(disposed)return;stop();disposed=true;wrap.removeEventListener('click',click);document.removeEventListener('fullscreenchange',updateFullscreen);document.removeEventListener('keydown',key);if(document.fullscreenElement===wrap)document.exitFullscreen?.().catch(()=>{});wrap.remove();}};
}

export function mountEmptyUnitLab(host,id,options={}) {
 if(!host||typeof host.replaceChildren!=='function')throw new TypeError('Geçerli bir deney alanı gerekli.');
 if(id==='5.13')return mountR38Waste(host,options);
 if(id==='6.13')return controller(host,id,habitatRender,habitatStart,habitatAct,s=>({count:s.rows.length,completed:s.rows.length===SCENARIOS.length}),options);
 if(id==='7.15')return mountStar(host,options);
 throw new RangeError('Bu deney bu modülde tanımlı değil.');
}
