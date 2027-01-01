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

/* 5.13 — MEB classroom sorting cards, not real waste handling. */
const BINS=[
 {key:'paper',label:'Kâğıt',color:'#3ba7eb'},
 {key:'metal',label:'Metal',color:'#a3b4c4'},
 {key:'glass',label:'Cam',color:'#5bc794'},
 {key:'plastic',label:'Plastik',color:'#eac355'},
 {key:'other',label:'Diğer atık',color:'#b48da9'}
];
const WASTE=[
 {label:'Temiz gazete',key:'paper',icon:'paper',reason:'Temiz kâğıt atıkları kâğıt kutusuna ayrılır.'},
 {label:'Temiz cam şişe',key:'glass',icon:'glass',reason:'Cam ambalaj, cam atık grubundadır.'},
 {label:'Temiz plastik şişe',key:'plastic',icon:'plastic',reason:'Plastik şişe, plastik atık grubundadır.'},
 {label:'Boş, temiz metal kutu',key:'metal',icon:'metal',reason:'Metal ambalaj metal atık grubundadır.'},
 {label:'Temiz karton koli',key:'paper',icon:'box',reason:'Temiz karton, kâğıt atık grubuna girer.'},
 {label:'Yağlanmış kâğıt',key:'other',icon:'grease',reason:'Yağlanmış kâğıt bu geri dönüşüm kutularına konulmaz.'},
 {label:'Kullanılmış kâğıt peçete',key:'other',icon:'tissue',reason:'Kirlenmiş peçete, temiz kâğıt geri dönüşümüne uygun değildir.'},
 {label:'Temiz cam kavanoz',key:'glass',icon:'jar',reason:'Temiz cam ambalaj, cam atık grubundadır.'}
];
const sortStart=()=>({index:0,selected:null,rows:[],message:'Görseldeki atığı incele, etiketli uygun kutuyu seç.'});
function wasteIcon(icon,x=0,y=0,scale=1){
 let art='';
 if(icon==='paper'||icon==='tissue'||icon==='grease'){
  art=`<path d="M9 7L68 11 72 66 12 66Z" fill="${icon==='tissue'?'#d5c9ba':'#f0eee1'}" stroke="#8d9b98" stroke-width="2"/><path d="M20 19H57M20 25H54M20 32H60M20 39H50M20 46H58M20 53H44" stroke="#9aa9ae" stroke-width="3" stroke-linecap="round"/>`;
  if(icon==='grease')art+=`<path d="M36 20Q59 11 63 36Q68 52 46 55Q20 54 29 34Z" fill="#c38a43" opacity=".85"/>`;
  if(icon==='tissue')art+=`<path d="M12 7L24 32 15 55 35 43 51 61 70 42" fill="none" stroke="#a4998f" stroke-width="2"/><ellipse cx="48" cy="26" rx="11" ry="7" fill="#c4ab8b" opacity=".55"/>`;
 }
 if(icon==='box')art=`<path d="M6 21L39 5 74 19 72 59 39 72 6 57Z" fill="#b78d5f" stroke="#7f593b" stroke-width="2"/><path d="M39 5v67M6 21l33 14 35-16M39 35v36" fill="none" stroke="#785a44" stroke-width="2"/><path d="M29 9l33 15v14l-10 5V28L20 13" fill="#e6c091"/>`;
 if(icon==='glass'||icon==='plastic'||icon==='jar'){
  const plastic=icon==='plastic',jar=icon==='jar';
  art=`<path d="${jar?'M19 18H61L66 29V65Q66 70 60 70H20Q14 70 14 65V29Z':'M31 8H48V24L60 38V66Q60 72 54 72H25Q19 72 19 66V38L31 24Z'}" fill="${plastic?'#9cdaf5':'#9edbc9'}" fill-opacity=".79" stroke="${plastic?'#6eadd8':'#3f9f89'}" stroke-width="2"/><rect x="${jar?16:30}" y="5" width="${jar?48:19}" height="${jar?13:8}" rx="2" fill="${plastic?'#5685c9':'#a9c2b6'}"/><path d="M26 39V64" stroke="#f2fffc" stroke-width="3" opacity=".7" stroke-linecap="round"/>${plastic?'<rect x="20" y="43" width="39" height="15" rx="4" fill="#e5f6f6"/><path d="M26 48h25" stroke="#a0bfce" stroke-width="2"/>':''}`;
 }
 if(icon==='metal')art=`<rect x="18" y="18" width="43" height="48" rx="7" fill="#b9c7d3" stroke="#647e92" stroke-width="2"/><ellipse cx="39.5" cy="18" rx="21.5" ry="8" fill="#dce6ec" stroke="#71899a" stroke-width="2"/><rect x="35" y="13" width="14" height="5" rx="2" fill="#667f94"/><path d="M26 30V61" stroke="#edf6f9" stroke-width="4"/><path d="M18 46H61" stroke="#94a9b9" stroke-width="10"/>`;
 return `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
}
const imgPath=(group,name)=>new URL('./lab-empty-assets/'+group+'-'+name+'.webp',import.meta.url).href;
function sortVisual(s,uid) {
 const item=WASTE[s.index],done=s.rows.length===WASTE.length,selected=BINS.findIndex(b=>b.key===s.selected),correct=!done&&s.selected===item.key;
 return `<div class="fx-premium-conveyor" aria-label="Sanal geri dönüşüm istasyonu">
 <div class="fx-conveyor-top"><span>AYRIŞTIRMA İSTASYONU</span><strong>${s.rows.length} / ${WASTE.length}</strong></div>
 <div class="fx-conveyor-stage"><div class="fx-conveyor-belt"></div>${done?'<div class="fx-conveyor-done">✓</div>':`<div class="fx-conveyor-item${correct?' is-sorted':''}" style="--bin:${selected}"><img src="${imgPath('waste',item.icon)}" alt="${esc(item.label)}"></div>`}</div>
 <div class="fx-conveyor-label">${done?'Ayrıştırma tamamlandı':esc(item.label)}</div>
 <div class="fx-conveyor-bins">${BINS.map((b,i)=>`<button type="button" class="fx-bin${s.selected===b.key?' is-selected':''}" data-action="bin-${b.key}" style="--bin-color:${b.color}" aria-pressed="${s.selected===b.key}" ${done?'disabled':''}><span class="fx-bin-lid"></span><span class="fx-bin-body"><span class="fx-bin-count">${s.rows.filter(r=>r[1]===b.label).length}</span><strong>${b.label}</strong></span></button>`).join('')}</div>
 </div>`;
}
function sortRender(s,uid) {
 const done=s.rows.length===WASTE.length,item=WASTE[s.index],correct=!done&&s.selected===item.key;
 return head('AYRIŞTIRMA · 5.13','Evsel atıkları doğru gruba ayır','Temiz kâğıt, metal, cam ve plastik atıkları özelliklerine göre sınıflandır. Uygun olmayan kartları diğer atık olarak işaretle. Bu sanal kart etkinliğidir. Gerçek atıkları yetişkin rehberliğinde, yerel toplama kurallarına göre ayır.')+
 `<div class="fx-lab-grid fx-experiment-first"><div class="fx-lab-visual">${sortVisual(s,uid)}</div>
 <div class="fx-lab-controls"><div class="fx-lab-result"><span>${s.rows.length} / ${WASTE.length} kart ayrıldı</span><strong>${done?'Tüm kartlar tamamlandı.':esc(item.label)}</strong></div>
 <h3>Atığın uygun kutusuna dokun.</h3>${msg(s)}${action('record','Kartı kaydet ve ilerle',!correct,true)}${action('reset-lab','Tümünü sıfırla')}</div></div>
 ${log(['Atık kartı','Grup','Gözlem sonucu'],s.rows)}${footer('5.13')}`;
}
function sortAct(s,a){
 if(s.rows.length===WASTE.length)return;
 const current=WASTE[s.index];
 if(a.startsWith('bin-')){s.selected=a.slice(4);s.message=s.selected===current.key?'Doğru! '+current.reason:'Tekrar düşün: kartın maddesine ve temiz olup olmadığına bak.';}
 if(a==='record'&&s.selected===current.key){s.rows.push([current.label,BINS.find(b=>b.key===current.key).label,'Doğru']);s.selected=null;if(s.rows.length<WASTE.length){s.index++;s.message='Kart kaydedildi. Şimdi yeni atığı incele.';}else s.message='Tüm kartları doğru ayrıştırdın!';}
}

/* 6.13 — fictional data for evidence-based comparison; no actual habitat statistics. */
const SCENARIOS=[
 {id:'meadow',name:'Mera alanları',a:'Kontrollü otlatılan alan',b:'Aşırı otlatılan alan',aCount:8,bCount:3,aCover:'Yoğun',bCover:'Seyrek',aFeature:'Otlatma kısa aralıklarla sınırlı',bFeature:'Otlatma uzun süre kesintisiz',threats:['Aşırı otlatma','Denetimli koruma','Atıkların ayrı toplanması'],evidence:['B alanında daha az bitki türü gözlenmesi','A alanında havanın daha soğuk olması','İki alanın aynı tür sayısına sahip olması'],pred:['Aşırı otlatma sürerse tür çeşitliliği azalabilir','Aşırı otlatma sürerse tüm türler mutlaka artar','Aşırı otlatma türlerin yaşamını hiç etkilemez'],actions:['Otlatmayı düzenleyip yaşam alanını korumak','Otlatma baskısını daha da artırmak','Bitki örtüsüne zarar vermeyi sürdürmek'],reason:'Aşırı otlatma bitki örtüsüne ve yaşam alanına zarar verebilir.'},
 {id:'forest',name:'Orman alanları',a:'Doğal örtüsü korunan alan',b:'Ağaçları tahrip edilen alan',aCount:9,bCount:4,aCover:'Yoğun',bCover:'Azalmış',aFeature:'Ağaç örtüsü yoğun',bFeature:'Ağaç örtüsünde kesim izleri',threats:['Orman tahribatı','Doğal örtünün korunması','Türlerin yaşam alanlarının korunması'],evidence:['B alanında daha az bitki türü gözlenmesi','B alanında bitki türlerinin her zaman artması','A ve B alanlarında aynı tür sayısının görülmesi'],pred:['Tahribat sürerse tür çeşitliliği azalabilir','Tahribat sürerse tüm türler mutlaka çoğalır','Tahribat sürerse hiçbir tür etkilenmez'],actions:['Doğal yaşam alanlarını korumak','Daha fazla ağaç kesilmesini sağlamak','Orman alanlarını kontrolsüzce azaltmak'],reason:'Orman tahribatı canlıların yaşam alanlarının daralmasına yol açabilir.'}
];
const habitatStart=()=>({scenario:0,answers:{},rows:[],message:'Veri kartlarını incele. Tehdidi kanıtla ilişkilendir ve bir tahmin oluştur.'});
function tree(x,y,size,dead=false) {
 return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M22 46V82" stroke="#795b42" stroke-width="9" stroke-linecap="round"/>${dead?'<path d="M20 58l-13-18m16 8l14-15" stroke="#83644b" stroke-width="5" stroke-linecap="round" fill="none"/>':'<circle cx="20" cy="31" r="20" fill="#378f54"/><circle cx="35" cy="45" r="17" fill="#57ac61"/><circle cx="8" cy="45" r="15" fill="#88c46d"/><circle cx="18" cy="16" r="12" fill="#91c66a"/>'}</g>`;
}
function grass(x,y,scale,color='#91c970'){
 return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 21Q-8 0-13 4Q-5 7 2 24M3 24Q3 0 10-3Q11 12 5 24M8 24Q20 6 24 12Q16 14 10 25" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/></g>`;
}
function flower(x,y,c) {return `<g transform="translate(${x} ${y})"><path d="M0 0v20" stroke="#5d984d" stroke-width="3"/>${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-8" rx="4" ry="7" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ecca55"/></g>`;}
function habitatArt(s,uid){
 const v=SCENARIOS[s.scenario];
 return `<div class="fx-habitat-scene"><div class="fx-scene-top"><strong>${v.name}</strong><span>Temsilî saha verileri</span></div>
 <div class="fx-habitat-pair">${[0,1].map(i=>{const rich=i===0,count=rich?v.aCount:v.bCount;return `<figure class="fx-habitat-panel"><div class="fx-habitat-photo"><img src="${imgPath('habitat',v.id+'-'+(rich?'a':'b'))}" alt="${esc(rich?v.a:v.b)}"><span class="fx-habitat-letter">${rich?'A':'B'}</span></div><figcaption><strong>${rich?v.aFeature:v.bFeature}</strong><span>${count} gözlenen bitki türü</span><div class="fx-habitat-meter"><i style="--fill:${count*10}%"></i></div><span>Bitki örtüsü: ${rich?v.aCover:v.bCover}</span></figcaption></figure>`;}).join('')}</div><p class="fx-lab-caption">Eş alan ve gözlem süresi · Kurgusal örnek, gerçek araştırma sonucu değildir.</p></div>`;
}
const HAB_KEYS=['threat','evidence','pred','action'];
function habitatChoice(s,k,idx){
 const v=SCENARIOS[s.scenario],arr={threat:v.threats,evidence:v.evidence,pred:v.pred,action:v.actions}[k];
 // Rotate choice order so correct answer is not uniformly first in UI.
 const order=(s.scenario+idx)%2===0?[1,0,2]:[2,1,0];
 return `<div class="fx-empty-answer-group">${order.map(i=>btn(k+'-'+i,arr[i],s.answers[k]===i)).join('')}</div>`;
}
function habitatRender(s,uid) {
 const v=SCENARIOS[s.scenario],ready=HAB_KEYS.every(k=>s.answers[k]===0),already=s.rows.some(r=>r[0]===v.name),next=HAB_KEYS.findIndex(k=>s.answers[k]!==0);
 const titles=['Tehdit eden faktörü belirle','Veriyle destekle','Veriye dayalı tahmin yap','Koruyucu öneri seç'];
 return head('VERİDEN TAHMİN · 6.13','Biyoçeşitliliği tehdit eden faktörler','Temsilî iki saha modelindeki gözlem verilerini karşılaştır. Tehdidi belirleyip veriye dayalı tahmin yap ve koruyucu önlem seç. Temsilî verilerden ilişki kurulabilir; gerçek bir neden-sonuç kanıtı için saha araştırması gerekir.')+
 `<div class="fx-lab-grid fx-experiment-first"><div class="fx-lab-visual">${habitatArt(s,uid)}</div><div class="fx-lab-controls">
 <div class="fx-lab-choice-grid">${SCENARIOS.map((x,i)=>btn('scenario-'+i,x.name,s.scenario===i)).join('')}</div>
 <div class="fx-progress-track" aria-label="${next===-1?4:next} / 4 aşama">${HAB_KEYS.map((x,i)=>`<span class="${s.answers[x]===0?'is-complete':next===i?'is-current':''}">${i+1}</span>`).join('')}</div>
 ${next>=0?step(next+1,titles[next])+habitatChoice(s,HAB_KEYS[next],next):'<h3>Dört gözlem adımı tamamlandı.</h3>'}
 ${msg(s)}${action('record',already?'Bu alan kaydedildi':'Gözlem ve tahmini kaydet',!ready||already,true)}${action('reset-lab','Tümünü sıfırla')}</div></div>
 ${log(['Alan','Belirlenen tehdit','Kanıt','Tahmin ve çözüm'],s.rows)}${footer('6.13')}`;
}
function habitatAct(s,a){
 if(a.startsWith('scenario-')){s.scenario=Number(a.slice(9));s.answers={};s.message='Yeni temsilî saha verilerini karşılaştır.';return;}
 const v=SCENARIOS[s.scenario],m=/^(threat|evidence|pred|action)-([0-2])$/.exec(a);
 if(m){const k=m[1],i=Number(m[2]);s.answers[k]=i;s.message=i===0?({threat:'Tehdit doğru belirlendi. '+v.reason,evidence:'Veriye dayanan kanıt doğru.',pred:'Verilere uygun, olasılık bildiren bir tahmin seçtin.',action:'Yaşam alanını koruyucu önlem seçtin.'}[k]):'Bu seçim saha modelinin verileriyle uyuşmuyor. Gözlem tablosunu yeniden incele.';return;}
 if(a==='record'&&HAB_KEYS.every(k=>s.answers[k]===0)&&!s.rows.some(r=>r[0]===v.name)){
  s.rows.push([v.name,v.threats[0],`A: ${v.aCount}, B: ${v.bCount} gözlenen tür`,v.pred[0]+'; '+v.actions[0]]);
  s.message='Gözlem, tahmin ve önlem kaydedildi. Diğer saha modelini de inceleyebilirsin.';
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
 if(id==='5.13')return controller(host,id,sortRender,sortStart,sortAct,s=>({count:s.rows.length,completed:s.rows.length===WASTE.length}),options);
 if(id==='6.13')return controller(host,id,habitatRender,habitatStart,habitatAct,s=>({count:s.rows.length,completed:s.rows.length===SCENARIOS.length}),options);
 if(id==='7.15')return mountStar(host,options);
 throw new RangeError('Bu deney bu modülde tanımlı değil.');
}
