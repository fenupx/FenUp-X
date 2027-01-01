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
const head=(k,title,desc)=>`<div class="fx-lab-head"><div class="fx-lab-kicker">${esc(k)}</div><h2>${esc(title)}</h2><p>${esc(desc)}</p></div>`;
const footer=id=>`<p class="fx-lab-source"><strong>Öğrenme çıktısı:</strong> ${S[id][0]} · ${S[id][2]} · <a target="_blank" rel="noopener" href="${S[id][1]}">TYMM programı</a></p>`;
const log=(headers,rows)=>`<div class="fx-lab-record"><h3>Gözlem defteri</h3>${rows.length?`<table><thead><tr>${headers.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'<p>Kaydettiğin gözlemler burada görünecek.</p>'}</div>`;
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
function sortVisual(s,uid) {
 const item=WASTE[s.index],done=s.rows.length===WASTE.length;
 return svg(done?'Tüm atıklar ayrıştırıldı':item.label+' için atık ayrıştırma modeli','0 0 560 390')+`
 <rect width="560" height="390" rx="20" fill="#193848"/><path d="M0 270H560V390H0Z" fill="#263e49"/>
 <rect x="74" y="22" width="412" height="210" rx="20" fill="#142c3b" stroke="#5d8290" stroke-width="2"/>
 <text x="280" y="55" fill="#dff5f4" font-size="17" font-weight="800" text-anchor="middle">${done?'Ayrıştırma tamamlandı':'İncelenen atık kartı'}</text>
 ${!done?wasteIcon(item.icon,220,66,1.5):'<path d="M205 130l45 45 100-87" fill="none" stroke="#77e6bd" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'}
 <text x="280" y="217" fill="#fff" font-size="19" font-weight="800" text-anchor="middle">${done?'Tebrikler!':esc(item.label)}</text>
 ${BINS.map((bin,i)=>{const x=12+i*110, hit=s.selected===bin.key;return `<g><rect x="${x+6}" y="273" width="86" height="95" rx="11" fill="${bin.color}" stroke="${hit?'#fff':'#203946'}" stroke-width="${hit?5:2}"/><rect x="${x}" y="263" width="98" height="17" rx="5" fill="${bin.color}" stroke="#dde9e6" stroke-opacity=".5"/><path d="M${x+17} 292H${x+81}" stroke="#eff8fc" opacity=".5" stroke-width="2"/><text x="${x+49}" y="329" fill="#142b34" font-size="15" font-weight="800" text-anchor="middle">${bin.label}</text><text x="${x+49}" y="350" fill="#152d36" font-size="12" text-anchor="middle">${s.rows.filter(r=>r[1]===bin.label).length} kart</text></g>`}).join('')}
 </svg>`;
}
function sortRender(s,uid) {
 const done=s.rows.length===WASTE.length,item=WASTE[s.index],correct=!done&&s.selected===item.key;
 return head('AYRIŞTIRMA · 5.13','Evsel atıkları doğru gruba ayır','Temiz kâğıt, metal, cam ve plastik atıkları özelliklerine göre sınıflandır. Bu dört geri dönüşüm kutusuna uygun olmayan kartları diğer atık olarak işaretle.')+
 `<div class="fx-lab-grid"><div class="fx-lab-visual">${sortVisual(s,uid)}<p class="fx-lab-caption">Bu etkinlik yalnızca sanal kartlar üzerindedir. Gerçek atıkları yetişkin rehberliğinde, yerel toplama kurallarına göre ayır.</p></div>
 <div class="fx-lab-controls">${step(1,'Atığı incele')}<div class="fx-lab-result"><span>${s.rows.length} / ${WASTE.length} kart ayrıldı</span><strong>${done?'Tüm kartlar tamamlandı.':esc(item.label)}</strong></div>
 ${step(2,'Uygun kutuyu seç')}<div class="fx-lab-choice-grid">${BINS.map(b=>btn('bin-'+b.key,b.label,s.selected===b.key,done)).join('')}</div>
 ${step(3,'Ayrıştırmayı kaydet')}${action('record','Kartı kaydet ve ilerle',!correct,true)}${msg(s)}${action('reset-lab','Tümünü sıfırla')}</div></div>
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
 {id:'meadow',name:'Mera alanları',a:'Kontrollü otlatılan alan',b:'Aşırı otlatılan alan',aCount:8,bCount:3,aCover:'Yoğun',bCover:'Seyrek',aFeature:'Otlatma planlı',bFeature:'Aşırı otlatma',threats:['Aşırı otlatma','Denetimli koruma','Atıkların ayrı toplanması'],evidence:['B alanında daha az bitki türü gözlenmesi','A alanında havanın daha soğuk olması','İki alanın aynı tür sayısına sahip olması'],pred:['Aşırı otlatma sürerse tür çeşitliliği azalabilir','Aşırı otlatma sürerse tüm türler mutlaka artar','Aşırı otlatma türlerin yaşamını hiç etkilemez'],actions:['Otlatmayı düzenleyip yaşam alanını korumak','Otlatma baskısını daha da artırmak','Bitki örtüsüne zarar vermeyi sürdürmek'],reason:'Aşırı otlatma bitki örtüsüne ve yaşam alanına zarar verebilir.'},
 {id:'forest',name:'Orman alanları',a:'Doğal örtüsü korunan alan',b:'Ağaçları tahrip edilen alan',aCount:9,bCount:4,aCover:'Yoğun',bCover:'Azalmış',aFeature:'Orman örtüsü korunuyor',bFeature:'Orman tahribatı',threats:['Orman tahribatı','Doğal örtünün korunması','Türlerin yaşam alanlarının korunması'],evidence:['B alanında daha az bitki türü gözlenmesi','B alanında bitki türlerinin her zaman artması','A ve B alanlarında aynı tür sayısının görülmesi'],pred:['Tahribat sürerse tür çeşitliliği azalabilir','Tahribat sürerse tüm türler mutlaka çoğalır','Tahribat sürerse hiçbir tür etkilenmez'],actions:['Doğal yaşam alanlarını korumak','Daha fazla ağaç kesilmesini sağlamak','Orman alanlarını kontrolsüzce azaltmak'],reason:'Orman tahribatı canlıların yaşam alanlarının daralmasına yol açabilir.'}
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
 const v=SCENARIOS[s.scenario],forest=v.id==='forest';
 return svg(`Temsilî ${v.name} karşılaştırması; A ${v.aCount}, B ${v.bCount} gözlenen bitki türü`,'0 0 560 390')+`
 <rect width="560" height="390" rx="20" fill="#193c4b"/>
 <text x="280" y="28" font-size="15" font-weight="800" fill="#ecfbf0" text-anchor="middle">Aynı gözlem süresi · örnek saha modeli</text>
 ${[0,1].map(i=>{const x=12+i*276,rich=i===0;return `<g><rect x="${x}" y="46" width="260" height="283" rx="15" fill="${rich?'#82bfc2':'#9daca8'}"/><circle cx="${x+204}" cy="96" r="28" fill="#f9d882"/><path d="M${x} 186Q${x+70} 110 ${x+130} 184Q${x+196} 123 ${x+260} 186V329H${x}Z" fill="${rich?'#5e945c':'#917958'}"/><path d="M${x} 240Q${x+70} 209 ${x+130} 233T${x+260} 238V329H${x}Z" fill="${rich?'#4d8a4b':'#ac9264'}"/>
 ${forest?(rich?[tree(x+25,130,1.15),tree(x+85,113,1.3),tree(x+156,136,1.1),tree(x+207,133,.9)].join(''):[tree(x+40,135,1.0,true),tree(x+124,139,.9,true),tree(x+203,150,.65)].join('')):''}
 ${rich?[grass(x+35,246,1.1),grass(x+75,253,1),grass(x+121,241,1.2),grass(x+168,258,1.2),grass(x+218,246,1.0),flower(x+49,220,'#f3b2d8'),flower(x+136,222,'#ffcf73'),flower(x+199,226,'#d3c6f1')].join(''):[grass(x+68,264,.9,'#a7a368'),grass(x+181,264,.65,'#b6a96c')].join('')}
 ${!forest&&!rich?`<g fill="#d9c9af" stroke="#6e6757" stroke-width="2"><ellipse cx="${x+110}" cy="216" rx="26" ry="15"/><circle cx="${x+134}" cy="216" r="9"/><path d="M${x+97} 223v14m20-14v14" stroke-width="4"/></g>`:''}
 <rect x="${x+11}" y="58" width="42" height="33" rx="10" fill="#183846"/><text x="${x+32}" y="81" fill="#fff" font-weight="800" font-size="19" text-anchor="middle">${rich?'A':'B'}</text>
 <rect x="${x+12}" y="283" width="236" height="37" rx="8" fill="#163b3d"/><text x="${x+130}" y="306" fill="#fff" font-weight="800" font-size="16" text-anchor="middle">${rich?v.aCount:v.bCount} bitki türü</text></g>`}).join('')}
 <text x="280" y="355" fill="#d9eeef" font-size="14" text-anchor="middle">Sayılar kurgusal, temsilî sınıf verileridir.</text>
 <text x="280" y="372" fill="#b5d8df" font-size="12" text-anchor="middle">Gerçek bölgelerin araştırma sonucu değildir.</text></svg>`;
}
const HAB_KEYS=['threat','evidence','pred','action'];
function habitatChoice(s,k,idx){
 const v=SCENARIOS[s.scenario],arr={threat:v.threats,evidence:v.evidence,pred:v.pred,action:v.actions}[k];
 // Rotate choice order so correct answer is not uniformly first in UI.
 const order=(s.scenario+idx)%2===0?[1,0,2]:[2,1,0];
 return `<div class="fx-empty-answer-group">${order.map(i=>btn(k+'-'+i,arr[i],s.answers[k]===i)).join('')}</div>`;
}
function habitatRender(s,uid) {
 const v=SCENARIOS[s.scenario],ready=HAB_KEYS.every(k=>s.answers[k]===0),already=s.rows.some(r=>r[0]===v.name);
 return head('VERİDEN TAHMİN · 6.13','Biyoçeşitliliği tehdit eden faktörler','Temsilî iki saha modelindeki gözlem verilerini karşılaştır. Tehdidi belirleyip veriye dayalı tahmin yap ve koruyucu önlem seç.')+
 `<div class="fx-lab-grid"><div class="fx-lab-visual">
 ${habitatArt(s,uid)}
 <div class="fx-empty-dataset"><h3>Örnek gözlem tablosu</h3><table><thead><tr><th scope="col">Gözlem</th><th scope="col">Alan A</th><th scope="col">Alan B</th></tr></thead><tbody><tr><th scope="row">Alan özelliği</th><td>${v.aFeature}</td><td>${v.bFeature}</td></tr><tr><th scope="row">Gözlenen bitki türü</th><td>${v.aCount}</td><td>${v.bCount}</td></tr><tr><th scope="row">Bitki örtüsü</th><td>${v.aCover}</td><td>${v.bCover}</td></tr><tr><th scope="row">Gözlem koşulu</th><td>Eş alan ve süre</td><td>Eş alan ve süre</td></tr></tbody></table><p class="fx-lab-caption">Temsilî verilerden ilişki kurulabilir; gerçek bir neden-sonuç kanıtı için saha araştırması ve ek veriler gerekir.</p></div></div>
 <div class="fx-lab-controls">${step(1,'Gözlem alanını seç')}<div class="fx-lab-choice-grid">${SCENARIOS.map((x,i)=>btn('scenario-'+i,x.name,s.scenario===i)).join('')}</div>
 ${step(2,'Tehdit eden faktörü belirle')}${habitatChoice(s,'threat',0)}
 ${step(3,'Veriyle destekle')}${habitatChoice(s,'evidence',1)}
 ${step(4,'Veriye dayalı tahmin yap')}${habitatChoice(s,'pred',2)}
 ${step(5,'Koruyucu öneri seç')}${habitatChoice(s,'action',3)}
 ${action('record',already?'Bu alan kaydedildi':'Gözlem ve tahmini kaydet',!ready||already,true)}
 ${msg(s)}${action('reset-lab','Tümünü sıfırla')}</div></div>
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

/* 7.15 – roles based on the MEB role-playing activity. Not a stellar physics model. */
const STAR_STAGES=[
 {id:'nebula',label:'Bulutsu',description:'Yıldızların doğduğu gaz ve toz bölgesiyim.',color:'#e9a4ee'},
 {id:'proto',label:'Önyıldız',description:'Yıldızın oluşum sürecindeki erken yapı olarak rol alıyorum.',color:'#f9d894'},
 {id:'small',label:'Küçük kütleli yıldız',description:'Küçük kütleli yıldızların yaşam yolunu temsil ediyorum.',color:'#f6d66e'},
 {id:'large',label:'Büyük kütleli yıldız',description:'Büyük kütleli yıldızların yaşam yolunu temsil ediyorum.',color:'#badbfc'},
 {id:'redgiant',label:'Kırmızı dev',description:'Küçük kütleli yıldızın ileriki yaşam basamağıyım.',color:'#ee8869'},
 {id:'supergiant',label:'Kırmızı süperdev',description:'Büyük kütleli yıldızın ileri yaşam basamağıyım.',color:'#e66e5c'},
 {id:'planetary',label:'Gezegenimsi bulutsu',description:'Küçük kütleli yıldız yolundaki sonraki yapıyım.',color:'#a4d8ca'},
 {id:'white',label:'Beyaz cüce',description:'Küçük kütleli yıldız yolunun son aşamasındaki kalıntıyım.',color:'#d4ecff'},
 {id:'supernova',label:'Süpernova',description:'Büyük kütleli yıldızın yaşamında oluşabilen patlama aşamasıyım.',color:'#f9b768'},
 {id:'neutron',label:'Nötron yıldızı',description:'Büyük kütleli yıldız yolunda oluşabilen kalıntılardan biriyim.',color:'#b8d4ff'},
 {id:'black',label:'Kara delik',description:'Büyük kütleli yıldız yolunda oluşabilen diğer sonuçlardan biriyim.',color:'#b9a2da'}
];
const stageById=id=>STAR_STAGES.find(x=>x.id===id);
const PATHS={small:['nebula','proto','small','redgiant','planetary','white'],large:['nebula','proto','large','supergiant','supernova']};
const starStart=()=>({path:'small',placed:[],rows:[],message:'Küçük ya da büyük kütleli yıldız yolunu seç, rol kartlarını sıraya yerleştir.'});
function starArt(id,x=0,y=0,scale=1) {
 let art='',st=stageById(id)||STAR_STAGES[0],c=st.color;
 if(id==='nebula'||id==='planetary') {
  art=`<g fill="${c}" opacity=".33"><ellipse cx="48" cy="37" rx="38" ry="27" transform="rotate(-28 48 37)"/><ellipse cx="50" cy="39" rx="37" ry="25" transform="rotate(36 50 39)"/><ellipse cx="48" cy="40" rx="22" ry="35" transform="rotate(70 48 40)"/></g><g stroke="${c}" opacity=".6" fill="none"><ellipse cx="48" cy="40" rx="34" ry="22" transform="rotate(26 48 40)"/><ellipse cx="48" cy="40" rx="29" ry="17" transform="rotate(-24 48 40)"/></g><g fill="#e3f5ff">${[[22,22],[72,32],[36,57],[58,15],[44,42],[80,56]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="1.5"/>`).join('')}</g>`;
  if(id==='planetary')art+='<circle cx="48" cy="40" r="6" fill="#f5f8fc"/>';
 } else if(id==='supernova'){
  art=`<g fill="#f8a953" opacity=".27"><path d="M48 0L55 26 83 9 69 35 96 41 68 48 87 74 56 58 48 84 39 57 10 73 29 47 0 41 30 34 12 11 39 25Z"/></g><circle cx="48" cy="42" r="30" fill="#e87948" opacity=".39"/><circle cx="48" cy="42" r="17" fill="#ffc86f"/><circle cx="48" cy="42" r="9" fill="#fff6da"/><g stroke="#fde4a0" stroke-width="2" opacity=".7"><path d="M48 7v14M48 61v19M8 41h19M70 41h19M19 12l15 17M63 58l17 14M15 71l16-17M66 22l15-17"/></g>`;
 } else if(id==='black'){
  art='<ellipse cx="48" cy="40" rx="40" ry="17" fill="none" stroke="#9b84dc" stroke-width="5" opacity=".6" transform="rotate(-20 48 40)"/><ellipse cx="48" cy="40" rx="35" ry="13" fill="none" stroke="#eea77a" stroke-width="3" transform="rotate(-20 48 40)"/><circle cx="48" cy="40" r="24" fill="#090c19" stroke="#c6b3e9" stroke-width="1"/>';
 } else {
  const r={proto:13,small:23,large:30,redgiant:34,supergiant:39,white:10,neutron:12}[id]||22;
  art=`<circle cx="48" cy="41" r="${r+7}" fill="${c}" opacity=".19"/><circle cx="48" cy="41" r="${r+3}" fill="${c}" opacity=".29"/><circle cx="48" cy="41" r="${r}" fill="${c}" stroke="#fff" stroke-opacity=".36"/><ellipse cx="${48-r*.21}" cy="${41-r*.23}" rx="${r*.58}" ry="${r*.43}" fill="#fff" opacity=".16"/>`;
  if(id==='proto')art+='<ellipse cx="48" cy="41" rx="36" ry="13" fill="none" stroke="#dca77b" stroke-width="4" opacity=".5" transform="rotate(-28 48 41)"/>';
 }
 return `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
}
function starDone(s){return s.path==='small'?s.placed.length===6:s.placed.length===6&&['neutron','black'].includes(s.placed[5]);}
function starVisual(s,uid){
 const pos=[[36,55],[216,55],[396,55],[396,193],[216,193],[36,193]],current=s.placed.length?stageById(s.placed[s.placed.length-1]):null;
 return svg('Yıldız yaşamının altı aşamalı akış modeli','0 0 560 360')+`<rect width="560" height="360" rx="22" fill="#131c36"/>
 <g fill="#bacbe4" opacity=".6">${[[15,18],[52,35],[180,17],[345,23],[540,17],[477,34],[27,154],[186,167],[374,157],[539,175],[19,333],[176,344],[389,344],[530,330],[284,168]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="1.4"/>`).join('')}</g>
 <text x="280" y="27" fill="#e6effc" font-size="16" font-weight="800" text-anchor="middle">${s.path==='small'?'Küçük kütleli yıldız yolu':'Büyük kütleli yıldız yolu'}</text>
 <g fill="none" stroke="#93adc2" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M167 108h41l-8-7m8 7-8 7M347 108h41l-8-7m8 7-8 7M463 168v18l-7-8m7 8 7-8M395 247h-42l8-7m-8 7 8 7M215 247h-42l8-7m-8 7 8 7"/></g>
 ${pos.map(([x,y],i)=>{const st=stageById(s.placed[i]),label=st?st.label:'Bekliyor';const lines=label.length>16?label.split(' ').reduce((arr,w)=>{if(!arr.length||arr[arr.length-1].length+w.length+1>16)arr.push(w);else arr[arr.length-1]+=' '+w;return arr},[]):[label];return `<g><rect x="${x}" y="${y}" width="130" height="112" rx="15" fill="${st?'#233654':'#1a2b45'}" stroke="${i===s.placed.length?'#80e2c6':'#4c6387'}" stroke-width="${i===s.placed.length?2.8:1.5}"/>${st?starArt(st.id,x+30,y+4,.72):`<text x="${x+65}" y="${y+54}" fill="#9eb2cb" font-size="30" font-weight="800" text-anchor="middle">?</text>`}<text x="${x+65}" y="${y+85-(lines.length-1)*6}" fill="#eef7ff" text-anchor="middle" font-size="13" font-weight="750">${lines.map((l,j)=>`<tspan x="${x+65}" dy="${j?15:0}">${esc(l)}</tspan>`).join('')}</text></g>`}).join('')}
 <text x="280" y="337" text-anchor="middle" fill="#c0d3e6" font-size="13">Temsilî çizimler; boyut ve zaman ölçeği değildir.</text></svg>`;
}
function starRender(s,uid){
 const done=starDone(s),current=s.placed.length?stageById(s.placed[s.placed.length-1]):null,branch=s.path==='large'&&s.placed.length===5;
 const available=STAR_STAGES.filter(x=>!s.placed.includes(x.id)),order=[5,8,0,10,1,7,4,9,2,6,3],roleCards=order.map(i=>STAR_STAGES[i]);
 const resultKey=done?(s.path==='small'?'Beyaz cüce':stageById(s.placed[5]).label):null;
 const already=resultKey&&s.rows.some(r=>r[0]===resultKey);
 return head('ROL OYNAMA · 7.15','Yıldızların yaşam süreci','Bir yıldızın yaşamını rol kartlarıyla oluştur. Önce küçük veya büyük kütleli yolu seç, sonra yapıların oluşum sırasını tamamla.')+
 `<div class="fx-lab-grid"><div class="fx-lab-visual">${starVisual(s,uid)}
 <div class="fx-lab-note"><strong>Canlandırılan rol</strong><p>${current?esc(current.description):'Henüz rol kartı yerleştirilmedi. İlk oluşum aşamasını seç.'}</p></div>
 <div class="fx-lab-note"><strong>İki farklı yaşam yolu</strong><p>Küçük kütleli yıldız yolunun son aşamasında beyaz cüce bulunur. Büyük kütleli yıldızlarda süpernova sonrasında nötron yıldızı veya kara delik oluşabilir. Burada kütle sınırı veya ayrıntılı oluşum mekanizması modellenmez.</p></div></div>
 <div class="fx-lab-controls">${step(1,'Yıldızın başlangıç yolunu seç')}<div class="fx-lab-choice-grid">${btn('path-small','Küçük kütleli',s.path==='small')}${btn('path-large','Büyük kütleli',s.path==='large')}</div>
 ${step(2,'Sıradaki rol kartını yerleştir')}<p class="fx-lab-small">${done?'Akış tamamlandı.':branch?'Süpernovadan sonra oluşabilecek iki sonuçtan birini seç.':s.placed.length+' / 6 rol kartı yerleştirildi.'}</p>
 <div class="fx-empty-star-grid">${roleCards.map(st=>`<button type="button" class="fx-empty-star-card${s.placed.includes(st.id)?' is-used':''}" data-action="star-${st.id}"${done||s.placed.includes(st.id)?' disabled':''}>${svg(st.label,'0 0 96 84')}${starArt(st.id)}</svg><strong>${st.label}</strong>${s.placed.includes(st.id)?'<small>Yerleştirildi</small>':''}</button>`).join('')}</div>
 ${step(3,'Tamamlanan yaşam yolunu kaydet')}${action('record',already?'Bu yaşam yolu kaydedildi':'Yaşam yolunu kaydet',!done||already,true)}
 ${msg(s)}${action('path-clear','Yalnız yolu yeniden başlat')}${action('reset-lab','Tümünü sıfırla')}</div></div>
 ${log(['Son aşama','Kaydedilen yaşam yolu'],s.rows)}${footer('7.15')}`;
}
function starAct(s,a){
 if(a==='path-small'||a==='path-large'||a==='path-clear'){if(a!=='path-clear')s.path=a.slice(5);s.placed=[];s.message='Yeni yol hazır. İlk oluşum aşamasından başlayabilirsin.';return;}
 if(a.startsWith('star-')&&!starDone(s)){
  const id=a.slice(5),at=s.placed.length,allowed=(s.path==='large'&&at===5)?['neutron','black']:[PATHS[s.path][at]];
  if(allowed.includes(id)){s.placed.push(id);s.message=starDone(s)?'Yıldızın yaşam yolu tamamlandı! Gözlemini kaydet.':stageById(id).label+' doğru yere yerleştirildi.';}
  else s.message='Bu kart henüz sıradaki aşamaya uygun değil. Yaşam basamakları arasındaki ilişkiyi yeniden düşün.';
 }
 if(a==='record'&&starDone(s)){
  const end=stageById(s.placed[5]).label;
  if(!s.rows.some(r=>r[0]===end))s.rows.push([end,s.placed.map(id=>stageById(id).label).join(' → ')]);
  s.message='Yaşam yolun kaydedildi. Büyük kütleli yıldız yolundaki iki olası sonucu da ayrı ayrı canlandır.';
 }
}
export function mountEmptyUnitLab(host,id,options={}) {
 if(!host||typeof host.replaceChildren!=='function')throw new TypeError('Geçerli bir deney alanı gerekli.');
 if(id==='5.13')return controller(host,id,sortRender,sortStart,sortAct,s=>({count:s.rows.length,completed:s.rows.length===WASTE.length}),options);
 if(id==='6.13')return controller(host,id,habitatRender,habitatStart,habitatAct,s=>({count:s.rows.length,completed:s.rows.length===SCENARIOS.length}),options);
 if(id==='7.15')return controller(host,id,starRender,starStart,starAct,s=>({count:s.rows.length,completed:['Beyaz cüce','Nötron yıldızı','Kara delik'].every(x=>s.rows.some(r=>r[0]===x))}),options);
 throw new RangeError('Bu deney bu modülde tanımlı değil.');
}
