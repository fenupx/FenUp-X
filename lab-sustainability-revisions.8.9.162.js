/**
 * FenUp X – 7.8 / 7.9 / 7.10 independent teaching models.
 * TYMM FB.7.6.3, FB.7.7.1, FB.7.7.2 (units 433,434);
 * MEB Fen Bilimleri 7, 2. kitap pp.120, 137–143, 146–155.
 * SVG drawings and sample learning data are original. No external requests.
 * Only modifies the supplied host; dispose unregisters delegated listeners.
 */
let nextInstance = 0;
const SOURCES = {
  '7.8':['FB.7.6.3','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/433','MEB Fen Bilimleri 7 · 2. kitap, s. 120–121'],
  '7.9':['FB.7.7.1','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/434','MEB Fen Bilimleri 7 · 2. kitap, s. 137–143'],
  '7.10':['FB.7.7.2','https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/434','MEB Fen Bilimleri 7 · 2. kitap, s. 146–155']
};
const html = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const svgStart = (title,viewBox='0 0 560 390') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${html(title)}" class="fx-lab-svg"><title>${html(title)}</title>`;
const optionButton = (key,label,active,disabled=false) => `<button type="button" data-action="${key}" class="fx-lab-choice${active?' is-selected':''}" aria-pressed="${active?'true':'false'}"${disabled?' disabled':''}>${html(label)}</button>`;
const actionButton = (key,label,disabled=false,primary=false) => `<button type="button" data-action="${key}" class="fx-lab-action${primary?' is-primary':''}"${disabled?' disabled':''}>${html(label)}</button>`;
const statusBox = (str) => `<div class="fx-lab-status" role="status" aria-live="polite">${html(str)}</div>`;
const recordTable = (head,rows) => `<div class="fx-lab-record"><h3>Gözlem defteri</h3>${rows.length ? `<table><thead><tr>${head.map(v=>`<th scope="col">${html(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${html(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>Henüz kayıt yok. Deneyi yapıp gözlemini kaydet.</p>'}</div>`;
const sourceFooter = (id) => `<p class="fx-lab-source"><strong>Öğrenme çıktısı:</strong> ${SOURCES[id][0]} · ${SOURCES[id][2]} · <a href="${SOURCES[id][1]}" target="_blank" rel="noopener">TYMM programı</a></p>`;
const makeController = (host,id,render,initial,act,options={}) => {
  const uid = 'fxlab' + (++nextInstance);
  const wrapper = document.createElement('section');
  wrapper.className = 'fx-lab-revision';
  wrapper.dataset.labRevision = id;
  wrapper.setAttribute('aria-label', {'7.8':'Elektroskop gözlem laboratuvarı','7.9':'Besin zinciri laboratuvarı','7.10':'Su ayak izi laboratuvarı'}[id]);
  host.replaceChildren(wrapper);
  let state = initial(), disposed = false;
  const getProgress = () => {
    if(id==='7.8') return {count:state.records.length,completed:state.records.length===SAMPLES.length};
    if(id==='7.9') {
      const energy=state.records.filter(r=>r[1]==='Enerji aktarımı').map(r=>r[0]);
      const bio=state.records.filter(r=>r[1]==='Biyolojik birikim').map(r=>r[0]);
      return {count:state.records.length,completed:state.chain.length===4&&energy.includes('Mısır')&&energy.includes('Leylek')&&bio.includes('Mısır')&&bio.includes('Leylek')};
    }
    const sums=new Set(state.records.map(r=>r[3]));
    return {count:state.records.length,completed:sums.size>=2};
  };
  const reportProgress=()=>{if(typeof options.onProgress==='function')options.onProgress(getProgress());};
  const draw = (restoreAction=null) => {
    if(disposed) return;
    wrapper.innerHTML = render(state,uid);
    if(restoreAction) {
      const focusTarget = Array.from(wrapper.querySelectorAll('[data-action]')).find(b=>b.dataset.action===restoreAction&&!b.disabled);
      if(focusTarget) focusTarget.focus({preventScroll:true});
      else { const panel = wrapper.querySelector('[role=status]'); if(panel){panel.tabIndex=-1; panel.focus({preventScroll:true});} }
    }
  };
  const events = ev => {
    const button = ev.target.closest?.('button[data-action]');
    if(!button||!wrapper.contains(button)||button.disabled||disposed) return;
    if(button.dataset.action === 'reset-lab') state = initial();
    else act(state,button.dataset.action);
    draw(button.dataset.action);
    if(button.dataset.action==='record'||button.dataset.action==='reset-lab')reportProgress();
  };
  wrapper.addEventListener('click',events);
  draw();reportProgress();
  return {
    reset(){if(!disposed){state=initial();draw();reportProgress();}},
    getProgress,
    record(){if(!disposed){const b=wrapper.querySelector('button[data-action=record]');if(b&&!b.disabled){act(state,'record');draw();reportProgress();}}},
    dispose(){if(disposed)return;disposed=true;wrapper.removeEventListener('click',events);wrapper.remove();},
  };
};

/* 7.8: Observation only. There is no depiction of the instrument's working principle.
 * The result is an externally supplied simulated observation for the sample,
 * not a physical simulation of contact, internal charge movement or mechanism.
 */
const SAMPLES = [
  {name:'Örnek A',charged:false,fill:'#b9d5eb',shape:'circle'},
  {name:'Örnek B',charged:true,fill:'#fbbf65',shape:'rect'},
  {name:'Örnek C',charged:true,fill:'#8dd9cb',shape:'circle'},
  {name:'Örnek D',charged:false,fill:'#c4b5fd',shape:'rect'}
];
const fresh78 = () => ({sample:0,tested:false,classified:null,records:[],message:'Önce bir örnek seç, ardından ölçüm sonucunu gözle.'});
function drawElectroscope(s,uid) {
  const sample = SAMPLES[s.sample];
  const open = s.tested && sample.charged;
  const leafA = open?'192,160 160,238 178,243 207,166':'194,160 191,241 202,244 210,161';
  const leafB = open?'207,166 238,243 256,238 222,160':'210,161 215,244 226,240 222,160';
  return svgStart(s.tested ? `Elektroskop görüntüsü; yapraklar ${open?'açık':'kapalı'}` : 'Elektroskop gözlem düzeneği, ölçüm bekliyor')+`
  <defs>
    <linearGradient id="${uid}glass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8bd8ed" stop-opacity=".20"/><stop offset=".48" stop-color="#1c354a" stop-opacity=".05"/><stop offset="1" stop-color="#78b5d8" stop-opacity=".28"/></linearGradient>
    <linearGradient id="${uid}gold" x1="0" x2="1"><stop offset="0" stop-color="#9b6524"/><stop offset=".48" stop-color="#ffdd88"/><stop offset="1" stop-color="#b87c30"/></linearGradient>
    <linearGradient id="${uid}metal" x1="0" x2="1"><stop offset="0" stop-color="#9fb0c6"/><stop offset=".5" stop-color="#e9f4fb"/><stop offset="1" stop-color="#6e859e"/></linearGradient>
    <radialGradient id="${uid}stage"><stop offset="0" stop-color="#234965"/><stop offset="1" stop-color="#102334"/></radialGradient>
  </defs>
  <rect width="560" height="390" rx="22" fill="url(#${uid}stage)"/>
  <path d="M0 328H560V390H0Z" fill="#152434"/><path d="M20 329H540" stroke="#38546a" stroke-width="2"/>
  <ellipse cx="206" cy="326" rx="126" ry="15" fill="#0a1724" opacity=".65"/>
  <rect x="117" y="84" width="186" height="237" rx="38" fill="url(#${uid}glass)" stroke="#8ebad0" stroke-width="3"/>
  <path d="M132 113 Q128 130 128 156 V280 Q128 301 147 307" fill="none" stroke="#d7eff8" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>
  <path d="M285 118 Q291 147 291 177V278" stroke="#73c5e5" stroke-width="3" fill="none" opacity=".4"/>
  <ellipse cx="210" cy="80" rx="38" ry="18" fill="url(#${uid}metal)" stroke="#a9c3d9" stroke-width="2"/>
  <rect x="174" y="95" width="72" height="12" rx="6" fill="#3e5c73"/>
  <g fill="url(#${uid}gold)" stroke="#f8d585" stroke-width="1.5">
    <polygon points="${leafA}"/><polygon points="${leafB}"/>
  </g>
  <rect x="111" y="307" width="198" height="20" rx="8" fill="#63778c" stroke="#9db5c8" stroke-width="2"/>
  <rect x="101" y="327" width="218" height="12" rx="5" fill="#3c536b"/>
  <text x="210" y="363" text-anchor="middle" fill="#d5e5f2" font-size="15" font-weight="700">Elektroskop</text>
  <rect x="340" y="55" width="187" height="250" rx="18" fill="#142d42" stroke="#3b6a86"/>
  <text x="433.5" y="88" fill="#dceefa" font-size="16" font-weight="700" text-anchor="middle">Seçilen örnek</text>
  ${sample.shape==='circle'? `<circle cx="433" cy="142" r="30" fill="${sample.fill}"/><circle cx="424" cy="133" r="10" fill="#fff" opacity=".35"/>` : `<rect x="406" y="112" width="54" height="60" rx="16" fill="${sample.fill}"/><path d="M416 119H450" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>`}
  <text x="433" y="195" text-anchor="middle" fill="#ecf5fa" font-size="18" font-weight="800">${sample.name}</text>
  <rect x="356" y="218" width="154" height="65" rx="12" fill="${!s.tested?'#30485b':open?'#74561f':'#285f56'}"/>
  <text x="433" y="242" text-anchor="middle" fill="#f6fafb" font-size="13" font-weight="700">${!s.tested?'Ölçüm bekleniyor':'Yapraklar'}</text>
  <text x="433" y="266" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">${!s.tested?'—':open?'AÇIK':'KAPALI'}</text>
  </svg>`;
}
function render78(s,uid) {
  const observed = s.tested ? (SAMPLES[s.sample].charged?'Yapraklar açık':'Yapraklar kapalı') : 'Henüz ölçüm yok';
  return `
  <div class="fx-lab-head"><div class="fx-lab-kicker">GÖZLEM · 7.8</div><h2>Elektroskop ile yük durumu</h2><p>Elektroskop, bir cismin elektrikle yüklü olup olmadığını belirlemeye yarar. Gösterilen gözlem sonucunu kullanarak örnekleri sınıflandır: bu gözlem modelinde yapraklar açıkken örnek yüklü, kapalıyken nötr olarak kaydedilir.</p></div>
  <div class="fx-lab-grid">
    <div class="fx-lab-visual">${drawElectroscope(s,uid)}<p class="fx-lab-caption">Gözlem modeli: yalnızca yaprakların açık veya kapalı görünümü gösterilir.</p></div>
    <div class="fx-lab-controls">
      <div class="fx-lab-step"><b>1</b><h3>Örnek seç</h3></div>
      <div class="fx-lab-choice-grid">${SAMPLES.map((o,i)=>optionButton('choose-'+i,o.name,s.sample===i)).join('')}</div>
      <div class="fx-lab-step"><b>2</b><h3>Gözlemi başlat</h3></div>
      ${actionButton('test','Ölçüm sonucunu göster',false,true)}
      <div class="fx-lab-result"><span>Gözlem sonucu</span><strong>${observed}</strong></div>
      <div class="fx-lab-step"><b>3</b><h3>Sınıflandır</h3></div>
      <div class="fx-lab-choice-grid">${optionButton('class-charged','Yüklü',s.classified===true,!s.tested)}${optionButton('class-neutral','Nötr',s.classified===false,!s.tested)}</div>
      ${actionButton('record','Gözlemi kaydet',!s.tested||s.classified!==SAMPLES[s.sample].charged,false)}
      ${statusBox(s.message)}
      ${actionButton('reset-lab','Tümünü sıfırla')}
    </div>
  </div>
  ${recordTable(['Örnek','Gözlenen yaprak durumu','Sınıflandırma'],s.records)}
  ${sourceFooter('7.8')}`;
}
function act78(s,a) {
  if(a.startsWith('choose-')) { s.sample=Number(a.slice(7)); s.tested=false;s.classified=null;s.message='Yeni örnek seçildi. Ölçüm sonucunu göster.'; }
  if(a==='test') { s.tested=true;s.classified=null;s.message='Yaprakların görünümünü gözle. Buna göre örneğin yük durumunu seç.'; }
  if(a.startsWith('class-')&&s.tested) {
    s.classified=a==='class-charged';
    s.message=s.classified===SAMPLES[s.sample].charged?'Doğru! Gözlem verisine uygun sınıflandırdın.':'Yaprakların açık veya kapalı görünümüne yeniden bak.';
  }
  if(a==='record'&&s.tested&&s.classified===SAMPLES[s.sample].charged) {
    const sample=SAMPLES[s.sample]; const row=[sample.name,sample.charged?'Açık':'Kapalı',sample.charged?'Yüklü':'Nötr'];
    if(!s.records.some(r=>r[0]===sample.name))s.records.push(row);
    s.message='Gözlem defterine kaydedildi. Başka bir örnek seçebilirsin.';
  }
}

/* 7.9: Original SVG ecological pyramid, qualitative comparison only */
const CREATURES = [
 {name:'Mısır',role:'Üretici',energy:'En fazla',accum:'En az',color:'#a3e635'},
 {name:'Mısır kurdu',role:'Birincil tüketici',energy:'Üreticiden daha az',accum:'Üreticiden daha fazla',color:'#facc15'},
 {name:'Serçe',role:'İkincil tüketici',energy:'Birincil tüketiciden daha az',accum:'Birincil tüketiciden daha fazla',color:'#fb923c'},
 {name:'Leylek',role:'Üçüncül tüketici',energy:'En az',accum:'En fazla',color:'#f87171'}
];
const CREATURE_ORDER = [2,0,3,1];
const fresh79 = () => ({chain:[],level:0,mode:'energy',records:[],message:'Kartları üreticiden başlayarak doğru sırada piramide yerleştir.'});
function creatureArt(i,x=0,y=0,scale=1) {
  let icon='';
  switch(i){
    case 0: icon=`<path d="M34 64Q28 30 36 5" fill="none" stroke="#92c35d" stroke-width="5" stroke-linecap="round"/><path d="M34 50Q9 45 6 20Q24 28 34 50M34 36Q57 10 68 15Q61 39 34 45" fill="#5ebc62" stroke="#326c3d" stroke-width="1.5"/><path d="M33 11Q38 0 41 6" stroke="#ebc65d" stroke-width="2" fill="none"/><ellipse cx="41" cy="29" rx="11" ry="19" transform="rotate(18 41 29)" fill="#f2bd43"/><path d="M34 17l12 22M31 26l12 19M36 12l12 25" stroke="#b8782c" stroke-width="2" opacity=".65"/><path d="M42 19q15 16 4 31l-10-8" fill="#5ebc62"/>`;break;
    case 1: icon=`<path d="M4 46Q24 58 53 45Q65 37 68 25" fill="none" stroke="#a4d76d" stroke-width="2"/><g stroke="#354d26" stroke-width="1.6" fill="#9fcd56"><circle cx="15" cy="36" r="10"/><circle cx="27" cy="31" r="11"/><circle cx="39" cy="32" r="11"/><circle cx="50" cy="38" r="10"/><circle cx="61" cy="31" r="10" fill="#b9e16f"/></g><path d="M9 43l-3 7m16-9l-3 7m15-5l-2 8m14-3l3 5m6-22l4-8m5 8l6-6" fill="none" stroke="#587939" stroke-width="2" stroke-linecap="round"/><circle cx="64" cy="29" r="2.5" fill="#263024"/>`;break;
    case 2: icon=`<path d="M6 36L24 45 17 52Z" fill="#8d6d52"/><ellipse cx="39" cy="38" rx="24" ry="17" fill="#c9aa80" stroke="#6c5345" stroke-width="2"/><path d="M19 39Q33 23 53 42Q35 51 19 39Z" fill="#9b7955"/><circle cx="58" cy="26" r="12" fill="#aa835a"/><path d="M68 26l12 4-12 3" fill="#e7b55d"/><circle cx="61" cy="24" r="2.5" fill="#1c252a"/><path d="M37 52v10m7-10v10M33 62h8m0 0h8" stroke="#e1aa61" stroke-width="2" stroke-linecap="round"/>`;break;
    case 3: icon=`<path d="M20 54l-4 10m9-9 1 12m-10-3h8m2 3h8" stroke="#ed9472" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="33" cy="41" rx="24" ry="15" fill="#f2f4ec" stroke="#64798a" stroke-width="2"/><path d="M12 40Q28 34 51 43Q39 53 12 49Z" fill="#344154"/><path d="M47 39Q46 19 55 10Q61 5 65 10" fill="none" stroke="#f4f3e9" stroke-width="12" stroke-linecap="round"/><circle cx="62" cy="10" r="7" fill="#f4f3e9"/><path d="M68 8l14 4-14 4" fill="#e18b62"/><circle cx="64" cy="8" r="1.8" fill="#1e2a31"/>`;break;
  }
  return `<g transform="translate(${x} ${y}) scale(${scale})">${icon}</g>`;
}
function decomposerArt(x,y) {
  return `<g transform="translate(${x} ${y})"><path d="M10 29h10v28h-10z" fill="#e8d9b6"/><path d="M0 30Q15 1 30 30Z" fill="#dca46d" stroke="#81583b"/><path d="M37 37h8v22h-8z" fill="#efdbb0"/><path d="M29 37Q41 15 53 37Z" fill="#b97c74"/><ellipse cx="23" cy="62" rx="33" ry="6" fill="#36513d"/></g>`;
}
function drawPyramid(s,uid){
  const complete=s.chain.length===4;
  const levels=[
    {poly:'42,297 390,297 429,363 3,363',y:299,artX:38,scale:.73},
    {poly:'81,224 351,224 390,289 42,289',y:225,artX:80,scale:.70},
    {poly:'120,151 312,151 351,216 81,216',y:152,artX:113,scale:.72},
    {poly:'215,16 308,143 124,143',y:76,artX:183,scale:.62}
  ];
  let pyramid=svgStart(`Ekoloji piramidi, ${s.chain.length} canlı yerleştirilmiş`, '0 0 600 390')+`<defs>
    <linearGradient id="${uid}p" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#183c4b"/><stop offset="1" stop-color="#142c3c"/></linearGradient>
    <linearGradient id="${uid}a" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#c6f289"/><stop offset="1" stop-color="#548136"/></linearGradient>
    <linearGradient id="${uid}b" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f8e59d"/><stop offset="1" stop-color="#af8831"/></linearGradient>
    <linearGradient id="${uid}c" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#ffcf8b"/><stop offset="1" stop-color="#b47030"/></linearGradient>
    <linearGradient id="${uid}d" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f5b3a1"/><stop offset="1" stop-color="#9f4f49"/></linearGradient>
  </defs><rect width="600" height="390" rx="22" fill="url(#${uid}p)"/><path d="M10 367H430" stroke="#57807b" stroke-width="2"/>`;
  levels.forEach((l,i)=>{
    const placed=s.chain.includes(i);
    const selected=complete&&s.level===i;
    const textX=i===3?216:238;
    const textY=i===3?128:l.y+27;
    pyramid+=`<polygon points="${l.poly}" fill="url(#${uid}${'abcd'[i]})" fill-opacity="${placed?'.97':'.38'}" stroke="${selected?'#f7faf5':'#a1b4b2'}" stroke-width="${selected?4:1.3}"/>`;
    if(placed) pyramid+=creatureArt(i,l.artX,l.y-5,l.scale);
    else pyramid+=`<text x="${i===3?215:111+(i*26)}" y="${i===3?103:l.y+40}" font-size="28" font-weight="800" text-anchor="middle" fill="#eef6f4">?</text>`;
    pyramid+=`<text x="${textX}" y="${textY}" text-anchor="middle" fill="${placed?'#162632':'#edf8fa'}" font-weight="800" font-size="16">${CREATURES[i].role}</text>`;
    if(i<3) pyramid+=`<text x="${textX}" y="${textY+21}" text-anchor="middle" fill="${placed?'#223e36':'#d4e5e9'}" font-size="13">${placed?CREATURES[i].name:'Henüz yerleşmedi'}</text>`;
  });
  pyramid+=`<path d="M436 344V104" stroke="#c3ebf0" stroke-width="2.5" stroke-dasharray="5 4"/><path d="M430 114l6-12 6 12" fill="none" stroke="#c3ebf0" stroke-width="2.5"/><text x="446" y="94" fill="#dbf5f8" font-size="12" font-weight="700">Üst basamaklara</text>`;
  pyramid+=`<rect x="461" y="129" width="129" height="216" rx="14" fill="#142b39" stroke="#527578"/>`+decomposerArt(491,147)+`<text x="525" y="232" text-anchor="middle" fill="#e4f3eb" font-size="14" font-weight="800">Ayrıştırıcılar</text><text x="525" y="255" fill="#b5d7d1" text-anchor="middle" font-size="12">Mantarlar ve</text><text x="525" y="273" fill="#b5d7d1" text-anchor="middle" font-size="12">bazı bakteriler</text><text x="525" y="306" fill="#d7ede5" text-anchor="middle" font-size="12">Tüm basamaklarda</text><text x="525" y="322" fill="#d7ede5" text-anchor="middle" font-size="12">görev yapar.</text></svg>`;
  return pyramid;
}
function render79(s,uid) {
  const complete=s.chain.length===4;
  const chosen=CREATURES[s.level];
  const comparison = complete?CREATURES.map((c,i)=>`<button data-action="level-${i}" class="fx-lab-level ${s.level===i?'is-selected':''}" type="button" aria-pressed="${s.level===i}"><span>${html(c.name)}</span><span class="fx-lab-level-meter" aria-hidden="true"><i style="--fill:${s.mode==='energy'?[100,70,42,19][i]:[19,42,70,100][i]}%"></i></span><strong>${s.mode==='energy'?html(c.energy):html(c.accum)}</strong></button>`).join(''):'';
  return `
  <div class="fx-lab-head"><div class="fx-lab-kicker">MODEL · 7.9</div><h2>Besin zinciri ve ekoloji piramidi</h2><p>Kitaptaki mısır ekosistemini kur, sonra üreticiden üst tüketicilere doğru enerji aktarımı ve biyolojik birikimi gözlemle.</p></div>
  <div class="fx-lab-grid">
    <div class="fx-lab-visual">${drawPyramid(s,uid)}
    <p class="fx-lab-caption">Beslenme basamakları, kitaptaki örnekten esinlenen nitel modeldir. Ayrıştırıcılar tüm basamaklarda ölü canlı kalıntılarını ayrıştırır.</p></div>
    <div class="fx-lab-controls">
      <div class="fx-lab-step"><b>1</b><h3>Besin zincirini kur</h3></div>
      <p class="fx-lab-small">${complete?'Dört canlı doğru sırada.':`Şimdi ${CREATURES[s.chain.length].role.toLocaleLowerCase('tr-TR')} basamağını seç.`}</p>
      <div class="fx-lab-creature-grid">${CREATURE_ORDER.map(i=>`<button type="button" class="fx-lab-creature${s.chain.includes(i)?' is-used':''}" data-action="creature-${i}"${s.chain.includes(i)?' disabled':''}>${svgStart(CREATURES[i].name,'0 0 85 72')}${creatureArt(i,0,2,1)}</svg><strong>${CREATURES[i].name}</strong>${s.chain.includes(i)?'<small>Yerleştirildi</small>':''}</button>`).join('')}</div>
      <div class="fx-lab-step"><b>2</b><h3>Basamakları karşılaştır</h3></div>
      <div class="fx-lab-choice-grid">${optionButton('mode-energy','Enerji aktarımı',s.mode==='energy',!complete)}${optionButton('mode-accum','Biyolojik birikim',s.mode==='accum',!complete)}</div>
      ${complete?`<p class="fx-lab-small">${s.mode==='energy'?'Bir üst basamağa aktarılan enerji azalır. Canlı aldığı enerjinin büyük bölümünü yaşamsal faaliyetlerinde kullanır.':'Çevreden alınan zararlı maddelerin bir kısmı canlıda birikebilir. Bu örnekte üst basamaklara çıkıldıkça biriken zararlı madde miktarı artar.'}</p><div class="fx-lab-levels">${comparison}</div><p class="fx-lab-caption">Çubuklar yalnızca artış/azalış yönünü temsil eder; sayısal ölçüm, oran veya doz değildir.</p><div class="fx-lab-result"><span>Seçili basamak: ${chosen.role}</span><strong>${chosen.name} · ${s.mode==='energy'?chosen.energy:chosen.accum}</strong></div>${actionButton('next-level','Bir üst basamağı gözle',s.level===3,true)}${actionButton('record','Gözlemi kaydet')}`:'<p class="fx-lab-small">Karşılaştırma için önce zincirin dört basamağını tamamla.</p>'}
      ${statusBox(s.message)}
      ${actionButton('reset-lab','Tümünü sıfırla')}
    </div>
  </div>
  ${recordTable(['Canlı','İncelenen özellik','Nitel gözlem'],s.records)}
  ${sourceFooter('7.9')}`;
}
function act79(s,a) {
  if(a.startsWith('creature-')) {
    const i=Number(a.slice(9));
    if(s.chain.includes(i)||s.chain.length===4)return;
    if(i===s.chain.length) {
      s.chain.push(i); s.message=s.chain.length===4?'Besin zinciri tamamlandı! Şimdi enerji aktarımını veya biyolojik birikimi incele.':`${CREATURES[i].name} doğru basamağa yerleşti. Sıradaki basamağı seç.`;
    } else s.message='Bu canlı henüz sıradaki beslenme basamağına uygun değil. Üretici ve tüketicilerin beslenme ilişkisini düşün.';
  }
  if(s.chain.length!==4)return;
  if(a==='mode-energy'||a==='mode-accum'){s.mode=a==='mode-energy'?'energy':'accum';s.level=0;s.message='Seçilen özelliği alt basamaktan üst basamağa karşılaştır.';}
  if(a.startsWith('level-')){s.level=Number(a.slice(6));s.message=`${CREATURES[s.level].name} düzeyini gözlemliyorsun.`;}
  if(a==='next-level'&&s.level<3){s.level++;s.message='Bir üst basamağa geçildi. Değişim yönünü önceki basamakla karşılaştır.';}
  if(a==='record'){
    const c=CREATURES[s.level],row=[c.name,s.mode==='energy'?'Enerji aktarımı':'Biyolojik birikim',s.mode==='energy'?c.energy:c.accum];
    if(!s.records.some(r=>r[0]===row[0]&&r[1]===row[1]))s.records.push(row);
    s.message='Nitel gözlemin kaydedildi.';
  }
}

/* 7.10: Representative, unitless comparative scenario data, not real water consumption estimates. */
const CHOICES = [
 {id:'tap',category:'direct',label:'Diş fırçalama',high:'Musluk açık kalıyor',low:'Musluk gerektiğinde açılıyor',values:[8,3],icon:'tap'},
 {id:'wash',category:'direct',label:'Duş',high:'Gereğinden uzun sürüyor',low:'Gereksiz süre azaltılıyor',values:[12,6],icon:'shower'},
 {id:'dishes',category:'direct',label:'Bulaşık',high:'Gereksiz su akıtılıyor',low:'Su ölçülü kullanılıyor',values:[6,3],icon:'dish'},
 {id:'food',category:'indirect',label:'Gıda',high:'Gıda israfı oluyor',low:'İhtiyaç kadar alınıyor',values:[10,5],icon:'food'},
 {id:'clothes',category:'indirect',label:'Kıyafet',high:'Gereksiz alışveriş yapılıyor',low:'Mevcut kıyafet kullanılıyor',values:[12,4],icon:'clothes'},
 {id:'paper',category:'indirect',label:'Defter ve kâğıt',high:'Kullanılabilir sayfalar israf oluyor',low:'Sayfalar verimli kullanılıyor',values:[6,2],icon:'paper'}
];
const fresh710 = () => ({selected:Object.fromEntries(CHOICES.map(c=>[c.id,false])),records:[],message:'Önce doğrudan ve dolaylı su kullanımını incele, sonra seçeneklerini değiştir.'});
const totals = s => CHOICES.reduce((o,c)=>{o[c.category]+=c.values[s.selected[c.id]?1:0];return o;},{direct:0,indirect:0});
function dropArt(x,y,scale,fill,uid) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M30 4C21 20 5 35 5 49a25 25 0 0050 0C55 35 39 20 30 4Z" fill="${fill}" stroke="#b9edf3" stroke-opacity=".7" stroke-width="1.5"/><path d="M15 45Q13 59 23 63" fill="none" stroke="#f4ffff" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>`;
}
function drawWater(s,uid) {
 const t=totals(s), base=totals(fresh710()), total=t.direct+t.indirect, initial=base.direct+base.indirect;
 const h=180;
 const jar=(x,val,max,label,color)=>`<g><rect x="${x}" y="79" width="110" height="186" rx="15" fill="#172e40" stroke="#a5c8da" stroke-width="2"/><clipPath id="${uid}jar${x}"><rect x="${x+4}" y="83" width="102" height="178" rx="12"/></clipPath><rect clip-path="url(#${uid}jar${x})" x="${x+4}" y="${261-h*val/max}" width="102" height="${h*val/max}" fill="${color}" opacity=".85"/><path d="M${x+12} 97V246" stroke="#a7e4f2" stroke-width="3" opacity=".35" stroke-linecap="round"/><text x="${x+55}" y="288" font-size="15" fill="#e4f6fa" font-weight="800" text-anchor="middle">${label}</text><text x="${x+55}" y="311" font-size="17" fill="#c4ecf1" font-weight="700" text-anchor="middle">${val} birim</text></g>`;
 return svgStart(`Su kullanım karşılaştırması. Doğrudan ${t.direct}, dolaylı ${t.indirect}, toplam ${total} temsilî birim`,'0 0 560 390')+`
 <defs><linearGradient id="${uid}w" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#16445a"/><stop offset="1" stop-color="#122a3d"/></linearGradient></defs>
 <rect width="560" height="390" rx="22" fill="url(#${uid}w)"/>
 <text x="280" y="34" font-size="16" fill="#ebfbfd" font-weight="800" text-anchor="middle">Temsilî su kullanımı karşılaştırması</text>
 <text x="280" y="56" font-size="12" fill="#c4deeb" text-anchor="middle">Aynı model ölçeğinde · gerçek litre değildir</text>
 ${jar(39,t.direct,Math.max(base.direct,base.indirect),'Doğrudan','#38bdf8')}
 ${jar(175,t.indirect,Math.max(base.direct,base.indirect),'Dolaylı','#6ee7b7')}
 <rect x="318" y="78" width="208" height="230" rx="22" fill="#122b3b" stroke="#53899c"/>
 ${dropArt(398,93,.8,'#5cc0ed',uid)}
 <text x="422" y="180" text-anchor="middle" fill="#bbdce8" font-size="14">Başlangıç: ${initial} birim</text>
 <text x="422" y="209" text-anchor="middle" fill="#fff" font-size="28" font-weight="800">${total} birim</text>
 <text x="422" y="235" text-anchor="middle" fill="#bbdce8" font-size="14">Seçimlerinden sonra</text>
 <rect x="340" y="255" width="164" height="35" rx="12" fill="#245b59"/>
 <text x="422" y="278" fill="#dcfdf1" font-size="14" font-weight="800" text-anchor="middle">${initial-total} birim azalma</text>
 <path d="M20 337H540" stroke="#416579"/>
 <text x="280" y="360" fill="#e1f3f6" font-size="13" font-weight="700" text-anchor="middle">İki tür kullanım da toplam ayak izini etkileyebilir.</text>
 </svg>`;
}
function heritageArt() {
  // Stylized cultural context only, not hydraulic design.
  return `<svg viewBox="0 0 260 104" role="img" aria-label="Mağlova Kemeri'nin temsili kemerli silüeti"><title>Mağlova Kemeri, temsili silüet</title><rect width="260" height="104" rx="14" fill="#193e50"/><path d="M0 80Q50 70 100 79T260 78V104H0Z" fill="#3d909e"/><path d="M12 30H248V80H12Z" fill="#b8a18b"/><g fill="#193e50" stroke="#ddc8af" stroke-width="2">${[18,62,106,150,194].map(x=>`<path d="M${x} 79V57a18 18 0 0136 0v22Z"/>`).join('')}${[20,58,96,134,172,210].map(x=>`<path d="M${x} 38V25a11 11 0 0122 0v13Z"/>`).join('')}</g><path d="M10 13H250V23H10Z" fill="#e1ceb7"/><path d="M2 90Q40 86 79 92T157 90T258 88" fill="none" stroke="#8fd3d5" stroke-width="2"/></svg>`;
}
function render710(s,uid) {
  const t=totals(s), b=totals(fresh710()), total=t.direct+t.indirect;
  const group=(category,title)=>`<div class="fx-lab-water-group"><h3>${title}</h3>${CHOICES.filter(c=>c.category===category).map(c=>`<div class="fx-lab-water-row"><span class="fx-lab-water-label">${html(c.label)} <strong>${c.values[s.selected[c.id]?1:0]} birim</strong></span><div class="fx-lab-choice-grid">${optionButton('water-'+c.id+'-high',c.high,!s.selected[c.id])}${optionButton('water-'+c.id+'-low',c.low,s.selected[c.id])}</div></div>`).join('')}</div>`;
  return `<div class="fx-lab-head"><div class="fx-lab-kicker">KARŞILAŞTIRMA · 7.10</div><h2>Su ayak izi: günlük seçimler</h2><p>Su ayak izi, doğrudan kullanılan suyu ve tükettiğimiz ürünlerin üretiminde kullanılan dolaylı suyu birlikte ele alır. Su kirliliğiyle de ilişkilidir.</p></div>
  <div class="fx-lab-grid fx-lab-water-grid">
    <div class="fx-lab-visual">${drawWater(s,uid)}
      <div class="fx-lab-note"><strong>Modelin sınırı</strong><p>Sayılar sınıf etkinliği için seçilmiş temsilî karşılaştırma birimleridir; gerçek su tüketimi tahmini, litre, evrensel ürün değeri veya kişisel ayak izi hesabı değildir. Gerçek araştırmada yerel ölçüm ve güvenilir veriler gerekir.</p></div>
      <div class="fx-lab-heritage">${heritageArt()}<div><h3>Kültürel miras: Mağlova Kemeri</h3><p>Mimar Sinan’ın İstanbul’un su sorununa yönelik çalışmalarından Mağlova Kemeri, suyun taşınmasına dair mühendislik ve estetik mirasının önemli örneğidir. Suyu korumak geçmişte olduğu gibi bugün de değerlidir.</p></div></div>
    </div>
    <div class="fx-lab-controls">
      <div class="fx-lab-step"><b>1</b><h3>Günlük seçimleri değiştir</h3></div>
      ${group('direct','Doğrudan su kullanımı')}
      ${group('indirect','Dolaylı su kullanımı')}
      <div class="fx-lab-step"><b>2</b><h3>Sonucu karşılaştır</h3></div>
      <div class="fx-lab-result"><span>Başlangıç ${b.direct+b.indirect} birim → şimdiki model</span><strong>${total} birim</strong></div>
      ${actionButton('record','Seçimlerimi kaydet',false,true)}
      ${statusBox(s.message)}
      ${actionButton('reset-lab','Tümünü sıfırla')}
    </div>
  </div>
  ${recordTable(['Deneme','Doğrudan','Dolaylı','Toplam','Başlangıca göre'],s.records)}
  ${sourceFooter('7.10')}`;
}
function act710(s,a) {
  if(a.startsWith('water-')){
    const match=/^water-([a-z]+)-(high|low)$/.exec(a);
    if(!match||!(match[1] in s.selected))return;
    s.selected[match[1]]=match[2]==='low';
    s.message='Seçim güncellendi. Doğrudan ve dolaylı su kullanımının nasıl değiştiğini karşılaştır.';
  }
  if(a==='record'){
    const t=totals(s),b=totals(fresh710()),total=t.direct+t.indirect,diff=b.direct+b.indirect-total;
    if(!s.records.some(r=>r[1]===`${t.direct} birim`&&r[2]===`${t.indirect} birim`))s.records.push([`Deneme ${s.records.length+1}`,`${t.direct} birim`,`${t.indirect} birim`,`${total} birim`,`${diff} birim azalma`]);
    s.message='Karşılaştırma kaydedildi. Başka seçimler deneyerek model sonuçlarını karşılaştır.';
  }
}
export function mountRevisedLab(host,id,options={}) {
  if(!host||typeof host.replaceChildren!=='function') throw new TypeError('Geçerli bir deney alanı gerekli.');
  if(id==='7.8')return makeController(host,id,render78,fresh78,act78,options);
  if(id==='7.9')return makeController(host,id,render79,fresh79,act79,options);
  if(id==='7.10')return makeController(host,id,render710,fresh710,act710,options);
  throw new RangeError('Bu deney bu modülde tanımlı değil.');
}
