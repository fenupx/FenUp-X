/**
 * FenUp X · 7th-grade Unit 3 observation models
 * Original, simplified SVG artwork. Source: TYMM FB.7.3.1/.3/.6/.8,
 * https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430
 * MEB 7 Fen Bilimleri, book 1, pp.91–95, 103–109, 118–122, 130–133.
 * No layout or publication side effects outside the supplied host.
 */
let bodySystemsInstance = 0;
const SOURCE = 'https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430';
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const step = (title, detail, observation, target, path='', color='#f4a62a', extra={}) =>
  ({title,detail,observation,target,path,color,...extra});
const nutrientTypes = [
  {id:'meal', label:'Karışık öğün', desc:'Karbonhidrat, protein ve yağın yolculuğunu birlikte izle.'},
  {id:'carb', label:'Karbonhidrat', desc:'Kimyasal sindirim ağızda başlar; ince bağırsakta tamamlanır.'},
  {id:'protein', label:'Protein', desc:'Kimyasal sindirim midede başlar; ince bağırsakta tamamlanır.'},
  {id:'fat', label:'Yağ', desc:'Safra fiziksel sindirime yardım eder; kimyasal sindirim ince bağırsakta gerçekleşir.'}
];
const DIGESTION_PATH = {
  mouth:'M270 64 Q281 74 282 88',
  throat:'M282 88 Q291 104 290 122',
  esophagus:'M290 122 L290 183 Q290 206 305 220',
  stomach:'M305 220 C346 213 375 235 353 273 Q343 287 313 289 Q283 292 276 310',
  small:'M276 310 Q304 315 329 317 Q353 323 337 337 Q300 346 263 345 Q232 344 248 361 Q272 376 330 372 Q356 376 340 389 Q310 400 262 396 Q240 405 263 419 Q271 428 282 438',
  large:'M282 438 Q247 439 224 428 L216 319 Q216 303 232 303 L360 303 Q377 304 377 320 L377 416 Q377 444 337 449 Q315 456 310 469',
  exit:'M310 469 L310 497'
};
const digestiveSteps = mode => [
  step('Ağız', mode==='protein'||mode==='fat' ? 'Besin dişlerle çiğnenir ve küçük parçalara ayrılır. Seçtiğin besin için kimyasal sindirim burada başlamaz.' : 'Çiğneme fiziksel sindirimi başlatır. Tükürükteki enzimler karbonhidratların kimyasal sindirimini başlatır.', 'Çiğneme besinleri parçalar; fiziksel sindirim yüzey alanını artırır.', 'mouth', DIGESTION_PATH.mouth),
  step('Yutak', 'Yutulan besin ağızdan yemek borusuna geçer. Yutakta sindirim gerçekleşmez.', 'Yutak besinin iletilmesine yardım eder.', 'throat', DIGESTION_PATH.throat),
  step('Yemek borusu', 'Kasların hareketiyle besin mideye iletilir. Yemek borusunda sindirim gerçekleşmez.', 'Yemek borusu besini mideye taşır.', 'esophagus', DIGESTION_PATH.esophagus),
  step('Mide', mode==='carb'||mode==='fat' ? 'Mide kasları besini karıştırarak fiziksel sindirime katkı sağlar. Proteinlerin kimyasal sindirimi midede başlar.' : 'Mide kasları besini karıştırır; enzimlerle proteinlerin kimyasal sindirimi başlar.', 'Mide fiziksel sindirime katkı sağlar; proteinlerin kimyasal sindirimi başlar.', 'stomach', DIGESTION_PATH.stomach),
  step('Sindirim yardımcıları', 'Karaciğerin ürettiği safra, ince bağırsağa gönderilerek yağların fiziksel sindirimine yardım eder. Pankreas öz suyu da ince bağırsakta kimyasal sindirime yardım eder. Besin bu organlardan geçmez.', 'Karaciğer ve pankreas sindirim kanalının dışında görev yapar.', 'helpers', '', '#6ee7b7'),
  step('İnce bağırsak', 'Fiziksel ve kimyasal sindirim burada tamamlanır. Sindirimi tamamlanan besinler emilerek kana geçer.', 'Besinlerin sindirimi tamamlanır ve emilim gerçekleşir.', 'small', DIGESTION_PATH.small),
  step('Kalın bağırsak', 'Sindirilmeyen besin artıkları kalın bağırsağa ulaşır. Geriye kalan suyun ve bazı mineral ve vitaminlerin emilimi gerçekleşir.', 'Kalın bağırsakta kalan su ve bazı maddeler emilir.', 'large', DIGESTION_PATH.large),
  step('Anüs', 'Sindirilmeyen besin artıkları vücuttan uzaklaştırılır. Bu yolculuk, sindirim kanalının son aşamasını gösterir.', 'Sindirim artıkları anüs yoluyla uzaklaştırılır.', 'exit', DIGESTION_PATH.exit)
];
const circulationSteps = mode => mode==='small' ? [
  step('Kalpten çıkış', 'Oksijen oranı düşük olan kan kalpten akciğerlere gönderilir. Kalpten çıkan damar atardamardır.', 'Küçük dolaşımda kalpten akciğere giden kanın oksijen oranı düşüktür.', 'small-out','M244 270 C162 256 136 200 174 137 Q191 111 215 99','#60a5fa', {oxygen:'Daha düşük',co2:'Daha yüksek'}),
  step('Akciğerlerde değişim', 'Akciğerlerde havadaki oksijen kana geçer; kandaki karbon dioksit uzaklaştırılır. Kanın oksijen oranı artar.', 'Akciğerlerde kanın oksijen oranı artar, karbon dioksit oranı azalır.', 'lung','M215 99 C245 76 275 76 305 96','#c084fc', {oxygen:'Artıyor',co2:'Azalıyor',exchange:'small'}),
  step('Kalbe dönüş', 'Oksijen oranı artmış kan akciğerlerden toplardamarlarla kalbe döner. Küçük dolaşım tamamlanır.', 'Akciğerden kalbe dönen toplardamarda oksijen oranı yüksektir.', 'small-in','M305 96 C380 131 387 211 315 265','#fb7185', {oxygen:'Daha yüksek',co2:'Daha düşük'})
] : [
  step('Kalpten çıkış', 'Oksijen oranı yüksek kan kalpten atardamarlarla vücuda gönderilir.', 'Büyük dolaşımda kalpten vücuda giden kanın oksijen oranı yüksektir.', 'large-out','M317 289 C392 312 400 385 333 416','#fb7185',{oxygen:'Daha yüksek',co2:'Daha düşük'}),
  step('Vücut hücreleri', 'Kılcal damarlarda kan ile hücreler arasında madde alışverişi gerçekleşir. Oksijen ve besinler hücrelere taşınır; karbon dioksit ve atık maddeler kana geçer.', 'Vücut hücrelerinde kanın oksijen oranı azalır, karbon dioksit oranı artar.', 'body','M333 416 Q280 455 220 416','#c084fc',{oxygen:'Azalıyor',co2:'Artıyor',exchange:'large'}),
  step('Kalbe dönüş', 'Oksijen oranı azalmış kan toplardamarlarla kalbe döner. Büyük dolaşım tamamlanır; dolaşım devam eder.', 'Vücuttan kalbe dönen kanın oksijen oranı düşüktür.', 'large-in','M220 416 C148 390 155 310 244 289','#60a5fa',{oxygen:'Daha düşük',co2:'Daha yüksek'})
];
const breathingSteps = () => [
  step('Soluk alma · Burun', 'Diyafram kasılır ve düzleşir; göğüs boşluğu genişler, akciğerlerin hacmi artar. Burun alınan havayı ısıtır, nemlendirir ve temizlemeye yardımcı olur.', 'Soluk alırken diyafram düzleşir, akciğerler genişler.', 'nose','M207 52 Q244 51 259 73 L271 92','#22d3ee',{breath:'in'}),
  step('Yutak ve gırtlak', 'Hava burundan yutağa, sonra gırtlağa geçer. Gırtlak, soluk borusuna bağlanır.', 'Hava yutak ve gırtlaktan soluk borusuna yönelir.', 'throat','M271 92 Q282 112 279 132 L279 156','#22d3ee',{breath:'in'}),
  step('Soluk borusu ve bronşlar', 'Hava soluk borusundan iki bronşa, dallanan hava kanallarıyla akciğerlere ulaşır.', 'Soluk borusu ve bronşlar havayı akciğerlere iletir.', 'airway','M279 156 L279 218 Q274 228 246 241 Q216 255 203 282','#22d3ee',{breath:'in',pairedPath:'M279 156 L279 218 Q302 233 315 241 Q345 255 358 282'}),
  step('Alveollerde değişim', 'Akciğerlerdeki alveollerde havadaki oksijen kana geçer; kandaki karbon dioksit havaya geçer.', 'Oksijen alveolden kana, karbon dioksit kandan alveole geçer.', 'alveoli','', '#22d3ee',{breath:'in',exchange:'gas'}),
  step('Soluk verme', 'Diyafram gevşeyerek kubbeleşir. Göğüs boşluğu ve akciğerlerin hacmi azalır; hava soluk borusu, gırtlak ve yutaktan buruna doğru ilerleyerek dışarı çıkar.', 'Soluk verirken diyafram kubbeleşir, akciğerler daralır.', 'diaphragm','M203 282 Q216 255 246 241 Q274 228 279 218 L279 132 Q282 112 271 92 Q251 59 207 52','#fb923c',{breath:'out',pairedPath:'M358 282 Q345 255 315 241 Q302 233 279 218 L279 132 Q282 112 271 92 Q251 59 207 52'})
];
const urinarySteps = () => [
  step('Böbreklere kan gelişi', 'Kan böbreklere gelir. Böbrekler kanı süzerek atıkların ve fazla suyun uzaklaştırılmasına yardımcı olur.', 'Böbreklere kan gelir; burada süzülür.', 'kidneys','M280 78 L280 127 Q242 128 208 149','#fb7185',{pairedPath:'M280 78 L280 127 Q320 128 352 149'}),
  step('İdrarın oluşması', 'Böbrekler, yararlı maddelerin tekrar kana geçmesini sağlarken atık maddelerden ve fazla sudan idrar oluşmasını sağlar.', 'Böbreklerde oluşan idrar ile kanda kalan maddeler farklı yollardan ilerler.', 'kidneys','M208 155 Q212 190 208 217','#facc15',{filter:true}),
  step('Üreterler · İdrar boruları', 'Her iki böbrekten çıkan idrar, üreterler (idrar boruları) aracılığıyla mesaneye taşınır.', 'Üreterler idrarı böbreklerden mesaneye taşır.', 'ureters','M208 217 Q207 285 226 323 Q246 367 264 388','#facc15',{pairedPath:'M352 217 Q353 285 334 323 Q314 367 296 388'}),
  step('Mesane · İdrar kesesi', 'İdrar vücut dışına atılıncaya kadar mesanede birikir. Mesane geçici depolama görevi görür.', 'Mesane idrarı geçici olarak depolar.', 'bladder','M264 388 Q280 419 296 388','#facc15',{fill:true}),
  step('Üretra · İdrar kanalı', 'Mesanede toplanan idrar üretra (idrar kanalı) yoluyla vücut dışına atılır.', 'Üretra idrarın vücut dışına çıkarılmasını sağlar.', 'urethra','M280 443 L280 493','#facc15',{empty:true})
];
const CONFIG = {
  '7.11': {title:'Sindirim sistemi', code:'FB.7.3.1', page:'MEB 7. sınıf, 1. Kitap, s. 91–95', intro:'Besinlerin izlediği yolu ve her yapının görevini gözlemle.', prompt:'Besin bu organda neye uğradı?', steps:digestiveSteps, modes:nutrientTypes, limitation:'Şema, gerçek organ boyutları ve sindirim süresini göstermez. Sarı işaret örnek besini, yeşil işaretler yardımcı salgıları temsil eder. Besin, karaciğer ve pankreastan geçmez.'},
  '7.12': {title:'Dolaşım sistemi', code:'FB.7.3.3', page:'MEB 7. sınıf, 1. Kitap, s. 103–109', intro:'Küçük ve büyük dolaşımda kanın izlediği yolu karşılaştır.', prompt:'Kanın yönü ve oksijen oranında ne değişti?', steps:circulationSteps, modes:[{id:'small',label:'Küçük dolaşım',desc:'Kalp → akciğerler → kalp'}, {id:'large',label:'Büyük dolaşım',desc:'Kalp → vücut → kalp'}], limitation:'İki dolaşım birlikte ve sürekli çalışır; model birini sırayla öne çıkarır. Renkler kanın gerçek rengini değil oksijen oranının göreli durumunu simgeler. Organ boyutları ve süreler ölçekli değildir.'},
  '7.13': {title:'Solunum sistemi', code:'FB.7.3.6', page:'MEB 7. sınıf, 1. Kitap, s. 118–122', intro:'Havanın izlediği yolu, diyaframın hareketini ve gaz değişimini gözlemle.', prompt:'Havanın yolu ve diyafram nasıl değişti?', steps:breathingSteps, limitation:'Bu şema örnek bir soluk alıp verme hareketini gösterir. Organlar, gaz tanecikleri ve süreler ölçekli değildir. Gaz alışverişi soluk döngüsü boyunca devam edebilir; burada basamaklarla gösterilir. Oksijen ve karbon dioksit okları yönü temsil eder; bu bir nefes tutma egzersizi değildir.'},
  '7.14': {title:'Boşaltım sistemi', code:'FB.7.3.8', page:'MEB 7. sınıf, 1. Kitap, s. 130–133', intro:'Kan süzülmesinden idrarın vücut dışına atılmasına kadar izlenen yolu gözlemle.', prompt:'İdrar hangi yapıdan nereye ilerledi?', steps:urinarySteps, limitation:'Model böbreklerin iç yapısını göstermez; idrar, sarı işaretlerle temsili olarak gösterilir. Mesanenin dolması ve boşalması gerçek miktarı veya süreyi ifade etmez.'}
};
function defs(p){
  return `<defs>
  <linearGradient id="${p}body" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#31445a"/><stop offset="1" stop-color="#162238"/></linearGradient>
  <linearGradient id="${p}pink" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fca5a5"/><stop offset=".5" stop-color="#e87995"/><stop offset="1" stop-color="#9f3562"/></linearGradient>
  <linearGradient id="${p}red" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9f86"/><stop offset=".52" stop-color="#dc5260"/><stop offset="1" stop-color="#8c244b"/></linearGradient>
  <linearGradient id="${p}liver" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#db8a65"/><stop offset="1" stop-color="#93424a"/></linearGradient>
  <linearGradient id="${p}gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffeab0"/><stop offset="1" stop-color="#d49745"/></linearGradient>
  <linearGradient id="${p}lung" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fdb5bf"/><stop offset=".55" stop-color="#e3809e"/><stop offset="1" stop-color="#af4f77"/></linearGradient>
  <radialGradient id="${p}halo"><stop stop-color="#307d96" stop-opacity=".5"/><stop offset="1" stop-color="#0f2035" stop-opacity="0"/></radialGradient>
  <marker id="${p}bluearrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 5 L0 10Z" fill="#60a5fa"/></marker>
  <marker id="${p}redarrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 5 L0 10Z" fill="#fb7185"/></marker>
  <marker id="${p}cyanarrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 5 L0 10Z" fill="#22d3ee"/></marker>
  <marker id="${p}goldarrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 5 L0 10Z" fill="#facc15"/></marker>
  <filter id="${p}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
}
const ribbon = (d,color,width=12, cls='') => `<path class="${cls}" d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
function callout(label,x,y,tx,ty,anchor='start'){
return `<g class="bs-callout" pointer-events="none"><path d="M${x} ${y} H${anchor==='start'?tx-8:tx+8} V${ty-6}" stroke="#91aabe" stroke-width="1.5" fill="none"/><circle cx="${x}" cy="${y}" r="3.3" fill="#b6d4e2"/><text x="${tx}" y="${ty}" text-anchor="${anchor}" class="bs-svg-label">${esc(label)}</text></g>`;
}
function torso(p){
return `<path d="M243 19C216 22 209 44 211 67L224 104Q219 130 188 143Q144 158 131 209L107 367Q103 399 130 424L170 492Q280 524 390 492L430 424Q457 399 453 367L429 209Q416 158 372 143Q341 130 336 104L349 67C350 44 341 22 315 19Z" fill="url(#${p}body)" stroke="#58718a" stroke-width="2" opacity=".74"/>`;
}
function stomach(p){return `<path d="M292 200 Q303 220 317 208 C344 187 382 219 370 251Q359 277 338 285Q315 298 287 283Q272 274 273 258Q285 238 292 200Z" fill="url(#${p}pink)" stroke="#ffd0d5" stroke-width="2.2"/><path d="M306 223 Q330 208 346 229 Q355 245 341 264" fill="none" stroke="#ffd6e0" stroke-width="3.5" opacity=".7"/>`;}
function digestionSvg(p){
 const small=DIGESTION_PATH.small;
 const large='M282 438 Q247 439 224 428 L216 319 Q216 303 232 303 L360 303 Q377 304 377 320 L377 416 Q377 444 337 449 Q315 456 310 469';
 return `<svg viewBox="0 0 560 520" role="img" aria-label="Sindirim sistemi organlarının özgün şeması" class="bs-svg">${defs(p)}<circle cx="280" cy="260" r="265" fill="url(#${p}halo)"/>${torso(p)}
 <g data-part="mouth"><path d="M248 57 Q270 39 298 58 L290 79 Q274 94 252 76Z" fill="url(#${p}pink)" stroke="#f5b1ba" stroke-width="2"/><path d="M251 61 Q271 69 292 60" fill="none" stroke="#f7f2d7" stroke-width="5"/><path d="M255 73 Q271 89 289 72" fill="#d75f77"/></g>
 <g data-part="throat"><path d="M281 87 Q298 99 290 123" stroke="#bf7694" stroke-width="23" fill="none" stroke-linecap="round"/><path d="M281 87 Q298 99 290 123" stroke="#f0a3ae" stroke-width="12" fill="none" stroke-linecap="round"/></g>
 <g data-part="esophagus">${ribbon(DIGESTION_PATH.esophagus,'#ab6381',24)}${ribbon(DIGESTION_PATH.esophagus,'#eda7aa',14)}</g>
 <g data-part="helpers"><path d="M174 205 Q213 173 287 193 Q304 198 299 223Q291 253 244 257Q194 265 174 247Z" fill="url(#${p}liver)" stroke="#e0ab8a" stroke-width="2"/><path d="M208 213 Q249 199 285 210" stroke="#ecaa8e" stroke-width="4" fill="none" opacity=".55"/><path d="M240 273 Q264 259 300 268 Q346 275 352 290 Q330 308 276 296 Q248 294 240 273Z" fill="url(#${p}gold)" stroke="#ffe2a3" stroke-width="2"/><path d="M236 244 Q237 267 260 282 L276 310 M299 286 Q285 296 276 310" stroke="#6ee7b7" stroke-width="3.5" fill="none" stroke-dasharray="6 5"/></g>
 <g data-part="stomach">${stomach(p)}</g>
 <g data-part="large">${ribbon(large,'#8f3f6a',35)}${ribbon(large,'#db8eaa',26)}${ribbon(large,'#f0b5c4',6)}</g>
 <g data-part="small">${ribbon(small,'#b35b76',22)}${ribbon(small,'#f4ada7',16)}${ribbon(small,'#ffd1be',4)}</g>
 <g data-part="exit">${ribbon(DIGESTION_PATH.exit,'#b45b81',20)}${ribbon(DIGESTION_PATH.exit,'#e9a2aa',11)}</g>
 <g class="bs-helper-legend"><text x="145" y="194" class="bs-svg-mini">Safra ↓</text><text x="384" y="290" class="bs-svg-mini">Öz su ↓</text></g>
 ${callout('Ağız',252,62,12,45)}${callout('Yutak',298,102,545,98,'end')}${callout('Yemek borusu',287,160,12,142)}${callout('Karaciğer',177,229,12,218)}${callout('Mide',368,240,545,238,'end')}${callout('Pankreas',348,282,545,282,'end')}${callout('İnce bağırsak',260,368,12,358)}${callout('Kalın bağırsak',377,382,548,383,'end')}${callout('Anüs',310,493,545,486,'end')}
 <g data-token-group><path data-flow-path d="" fill="none" stroke="none"/><path data-flow-path2 d="" fill="none" stroke="none"/><circle data-token r="9" fill="#f4a62a" stroke="#fff4ca" stroke-width="2.8" visibility="hidden"/><circle data-token2 r="8" fill="#f4a62a" stroke="#fff4ca" stroke-width="2" visibility="hidden"/></g></svg>`;
}
function lungIcon(p, transform='translate(0 0)') {
return `<g transform="${transform}"><path d="M-14 -57Q-30 -69 -49 -47Q-69 -25 -69 22Q-68 48 -41 51Q-17 51 -10 30L-8 -42Z" fill="url(#${p}lung)" stroke="#ffc3d0" stroke-width="2"/><path d="M14 -57Q30 -69 50 -47Q69 -25 68 22Q67 45 41 50Q20 49 13 31L10 -42Z" fill="url(#${p}lung)" stroke="#ffc3d0" stroke-width="2"/><path d="M0 -78V-29 M0 -29Q-22 -23 -42 2 M0 -29Q24 -24 43 0 M-42 2L-53 22 M43 0L55 20" fill="none" stroke="#ffe3d9" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function heartIcon(p){return `<path d="M280 324 C259 309 216 285 219 251 C222 220 253 220 270 241 Q280 252 287 237 C304 216 340 223 341 251 C346 282 310 305 280 324Z" fill="url(#${p}red)" stroke="#fac0c2" stroke-width="2.3"/><path d="M231 251Q242 232 258 245" stroke="#ffb3a9" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M243 273H260L267 260L276 289L283 270H316" fill="none" stroke="#fff0e7" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;}
function circulationSvg(p) {
 const b='M244 270 C162 256 136 200 174 137 Q191 111 215 99', r='M305 96 C380 131 387 211 315 265', a='M317 289 C392 312 400 385 333 416', v='M220 416 C148 390 155 310 244 289';
 const vessel=(d,color,marker)=>`<path d="${d}" stroke="#14283e" stroke-width="19" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round" marker-end="url(#${p}${marker})"/>`;
return `<svg viewBox="0 0 560 520" role="img" aria-label="Küçük ve büyük kan dolaşımının yönlü modeli" class="bs-svg"><g>${defs(p)}<circle cx="280" cy="255" r="255" fill="url(#${p}halo)"/>
<g data-loop="small"><g data-part="small-out">${vessel(b,'#60a5fa','bluearrow')}</g><g data-part="small-in">${vessel(r,'#fb7185','redarrow')}</g>
<g data-part="lung"><path d="M215 99 C245 76 275 76 305 96" stroke="#c084fc" stroke-width="12" fill="none" stroke-linecap="round"/>${lungIcon(p,'translate(260 84) scale(.78)')}<rect x="211" y="145" width="98" height="26" rx="13" fill="#192f43" stroke="#809bb0"/><text x="260" y="164" text-anchor="middle" class="bs-svg-mini">Akciğerler</text></g></g>
<g data-loop="large"><g data-part="large-out">${vessel(a,'#fb7185','redarrow')}</g><g data-part="large-in">${vessel(v,'#60a5fa','bluearrow')}</g>
<g data-part="body"><path d="M333 416 Q280 455 220 416" stroke="#c084fc" stroke-width="12" fill="none" stroke-linecap="round"/><g fill="#93c5a4" stroke="#ccf2d6" stroke-width="2">${[0,1,2,3,4].map(i=>`<circle cx="${235+i*22}" cy="${408+(i%2)*12}" r="12"/><circle cx="${235+i*22}" cy="${408+(i%2)*12}" r="4" fill="#4c8c76"/>`).join('')}</g><rect x="203" y="462" width="154" height="27" rx="13" fill="#192f43" stroke="#809bb0"/><text x="280" y="481" text-anchor="middle" class="bs-svg-mini">Vücut hücreleri</text></g></g>
<g data-part="heart">${heartIcon(p)}<text x="280" y="349" text-anchor="middle" class="bs-svg-label">Kalp</text></g>
<g class="bs-direction-arrows" fill="none" stroke="#eff8ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path data-loop="small" d="M149 186 L158 176 L165 187 M353 179 L360 191 L369 180"/><path data-loop="large" d="M368 347 L375 359 L382 347 M170 359 L174 347 L182 356"/></g><g class="bs-loop-labels"><text x="18" y="77" class="bs-svg-label">Küçük</text><text x="18" y="98" class="bs-svg-mini">dolaşım</text><text x="18" y="376" class="bs-svg-label">Büyük</text><text x="18" y="397" class="bs-svg-mini">dolaşım</text>
<text x="80" y="166" class="bs-svg-mini">Atardamar</text><text x="474" y="166" class="bs-svg-mini" text-anchor="end">Toplardamar</text><text x="90" y="443" class="bs-svg-mini">Toplardamar</text><text x="480" y="443" class="bs-svg-mini" text-anchor="end">Atardamar</text></g>
<g data-token-group><path data-flow-path d="" fill="none" stroke="none"/><path data-flow-path2 d="" fill="none" stroke="none"/><circle data-token r="10" fill="#60a5fa" stroke="#e5f4ff" stroke-width="3" visibility="hidden"/><circle data-token2 r="8" fill="#fb7185" stroke="#fce8e4" stroke-width="2" visibility="hidden"/></g></g></svg>`;
}
function breathingSvg(p) {
return `<svg viewBox="0 0 560 520" role="img" aria-label="Solunum organları, diyafram ve gaz alışverişi modeli" class="bs-svg">${defs(p)}<circle cx="280" cy="260" r="255" fill="url(#${p}halo)"/>${torso(p)}
<g data-part="nose"><path d="M233 29Q210 32 206 47L191 59Q185 66 204 69L209 86Q229 103 258 86L270 61Q265 38 233 29Z" fill="url(#${p}pink)" stroke="#ffbdc9" stroke-width="2"/><path d="M203 55 Q239 49 259 73L271 92" stroke="#8be7ed" stroke-width="10" fill="none" stroke-linecap="round"/></g>
<g data-part="throat">${ribbon('M271 92 Q282 112 279 132 L279 156','#c489a5',21)}${ribbon('M271 92 Q282 112 279 132 L279 156','#b6e4f0',10)}</g>
<g data-part="airway">
<g data-lung-part>
<path d="M262 186 Q229 160 196 191Q155 226 145 305Q133 372 183 380Q224 388 247 356Q261 337 265 291Z" fill="url(#${p}lung)" stroke="#ffc4d7" stroke-width="2.5"/>
<path d="M296 186 Q329 160 367 195Q401 231 408 301Q417 360 378 376Q338 387 316 351Q299 328 296 289Z" fill="url(#${p}lung)" stroke="#ffc4d7" stroke-width="2.5"/>
<path d="M152 310 Q176 340 225 334 M409 301 Q378 340 331 333" fill="none" stroke="#c76286" stroke-width="3.5"/>
<path d="M279 153 L279 218 M279 218Q258 236 246 241Q216 255 203 282 M279 218 Q302 233 315 241 Q345 255 358 282 M203 282L180 307 M203 282L225 312 M358 282L380 306 M358 282L337 313 M180 307L168 327 M225 312L237 333 M380 306L391 325 M337 313L323 335" stroke="#ffd4be" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M279 153 L279 218 M279 218Q258 236 246 241Q216 255 203 282 M279 218 Q302 233 315 241 Q345 255 358 282" stroke="#8ecddd" stroke-width="6" fill="none" stroke-linecap="round"/>
<g stroke="#f1cdce" stroke-width="3" opacity=".85">${[160,172,184,196,208].map(y=>`<path d="M266 ${y} Q279 ${y+6} 292 ${y}" fill="none"/>`).join('')}</g></g></g>
<g data-part="diaphragm"><path data-diaphragm d="M154 411 Q280 352 407 411" stroke="#feaa88" stroke-width="17" fill="none" stroke-linecap="round"/><path data-diaphragm-highlight d="M154 411 Q280 352 407 411" stroke="#ffdbb4" stroke-width="3" fill="none" stroke-linecap="round"/></g>
<g data-part="alveoli" class="bs-alveoli-inset">
<rect x="355" y="14" width="192" height="162" rx="20" fill="#152b41" stroke="#83aabc" stroke-width="2"/>
<text x="451" y="37" class="bs-svg-label" text-anchor="middle">Alveol</text>
<g transform="translate(419 76)" fill="url(#${p}lung)" stroke="#ffd0dc" stroke-width="2"><circle cx="0" cy="-8" r="16"/><circle cx="-18" cy="8" r="16"/><circle cx="18" cy="8" r="16"/><circle cx="0" cy="23" r="18"/></g>
<path d="M467 49 C493 45 509 67 506 111" fill="none" stroke="#60a5fa" stroke-width="13" stroke-linecap="round"/>
<path d="M506 111Q501 145 477 148" stroke="#fb7185" stroke-width="13" fill="none" stroke-linecap="round"/>
<path d="M442 72 L481 72" stroke="#22d3ee" stroke-width="3" marker-end="url(#${p}cyanarrow)" class="bs-gas-arrow" />
<path d="M480 111L445 111" stroke="#fb7185" stroke-width="3" marker-end="url(#${p}redarrow)" class="bs-gas-arrow"/>
<text x="462" y="60" text-anchor="middle" fill="#b3f1f6" font-size="14" font-weight="800">O₂</text><text x="462" y="130" text-anchor="middle" fill="#ffccd0" font-size="14" font-weight="800">CO₂</text>
<text x="451" y="164" class="bs-svg-mini" text-anchor="middle">Kılcal damar</text>
<path d="M355 148 Q334 166 343 192" stroke="#6f92b0" stroke-width="1.8" stroke-dasharray="5 5" fill="none"/></g>
${callout('Burun',205,58,10,48)}${callout('Yutak',268,96,10,102)}${callout('Gırtlak',278,143,10,156)}${callout('Soluk borusu',280,184,10,206)}${callout('Bronşlar',319,240,545,230,'end')}${callout('Akciğerler',391,308,545,315,'end')}${callout('Diyafram',401,410,545,442,'end')}
<g data-token-group><path data-flow-path d="" fill="none" stroke="none"/><path data-flow-path2 d="" fill="none" stroke="none"/><circle data-token r="8.8" fill="#22d3ee" stroke="#d8fafb" stroke-width="2" visibility="hidden"/><circle data-token2 r="7" fill="#fb7185" stroke="#fff3f0" stroke-width="2" visibility="hidden"/></g>
</svg>`;
}
function kidney(p, x,mirror=false){
return `<g transform="translate(${x} 156) scale(${mirror?-1:1} 1)"><path d="M30 -69C-18 -91 -60 -59 -62 -12C-65 39 -31 66 2 52Q22 42 17 23Q9 4 31 -12Q53 -38 30 -69Z" fill="url(#${p}red)" stroke="#ffb6bb" stroke-width="2.3"/><path d="M-35 -52 Q-53 -24 -47 9" stroke="#fbb1a4" stroke-width="5" stroke-linecap="round" opacity=".6" fill="none"/></g>`;
}
function urinarySvg(p){
return `<svg viewBox="0 0 560 520" role="img" aria-label="Böbrekler, üreterler, mesane ve üretra modeli" class="bs-svg">${defs(p)}<circle cx="280" cy="260" r="255" fill="url(#${p}halo)"/>${torso(p)}
<g class="bs-urinary-blood"><path d="M280 65L280 184 M280 127 Q242 128 224 149 M280 127Q320 128 336 149" stroke="#fb7185" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M300 65L300 187 M300 172 Q252 171 224 164 M300 172Q317 171 336 164" stroke="#60a5fa" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M280 84V116" stroke="#ffe1e2" stroke-width="2" marker-end="url(#${p}redarrow)"/></g>
<g data-part="kidneys">${kidney(p,190)}${kidney(p,370,true)}</g>
<g data-part="ureters">${ribbon('M208 199 L208 217 Q207 285 226 323 Q246 367 264 388','#b68d40',16)}${ribbon('M208 199 L208 217 Q207 285 226 323 Q246 367 264 388','#fde0a1',9)}${ribbon('M352 199 L352 217 Q353 285 334 323 Q314 367 296 388','#b68d40',16)}${ribbon('M352 199 L352 217 Q353 285 334 323 Q314 367 296 388','#fde0a1',9)}</g>
<g data-part="bladder"><path d="M280 369Q246 363 234 389Q218 424 248 443Q280 461 312 443Q342 423 326 389Q314 363 280 369Z" fill="url(#${p}pink)" stroke="#ffd5d0" stroke-width="2.8"/><path data-bladder-fill d="M239 413Q280 420 321 413Q317 441 297 447Q280 451 263 447Q243 441 239 413Z" fill="#f4c75e" opacity=".15"/></g>
<g data-part="urethra">${ribbon('M280 443 L280 493','#b68d40',20)}${ribbon('M280 443 L280 493','#fde0a1',10)}</g>
<g data-filter-illustration opacity=".17"><circle cx="207" cy="210" r="5" fill="#facc15"/><circle cx="215" cy="218" r="4" fill="#facc15"/><circle cx="352" cy="210" r="5" fill="#facc15"/><circle cx="343" cy="220" r="4" fill="#facc15"/></g>
${callout('Kan damarları',280,84,12,58)}${callout('Böbrekler',135,142,12,144)}${callout('Üreterler',351,278,545,270,'end')}${callout('İdrar boruları',212,292,10,310)}${callout('Mesane',326,414,545,413,'end')}${callout('Üretra',280,483,545,478,'end')}
<g data-token-group><path data-flow-path d="" fill="none" stroke="none"/><path data-flow-path2 d="" fill="none" stroke="none"/><circle data-token r="9" fill="#facc15" stroke="#fff3cb" stroke-width="2.5" visibility="hidden"/><circle data-token2 r="8" fill="#facc15" stroke="#fff3cb" stroke-width="2.5" visibility="hidden"/></g></svg>`;
}
const artwork={'7.11':digestionSvg,'7.12':circulationSvg,'7.13':breathingSvg,'7.14':urinarySvg};
const legend={
'7.11':'<span><i style="--dot:#f4a62a"></i> Örnek besin</span><span><i style="--dot:#6ee7b7"></i> Yardımcı salgılar</span>',
'7.12':'<span><i style="--dot:#fb7185"></i> Oksijen oranı daha yüksek</span><span><i style="--dot:#60a5fa"></i> Oksijen oranı daha düşük</span><span><i style="--dot:#c084fc"></i> Madde alışverişi</span>',
'7.13':'<span><i style="--dot:#22d3ee"></i> Soluk alma / oksijen</span><span><i style="--dot:#fb923c"></i> Soluk verme</span><span><i style="--dot:#fb7185"></i> Karbon dioksit</span>',
'7.14':'<span><i style="--dot:#fb7185"></i> Böbreğe gelen kan</span><span><i style="--dot:#60a5fa"></i> Böbrekten dönen kan</span><span><i style="--dot:#facc15"></i> İdrarın yolu</span>'
};
const related = {
'7.11': [{title:'Fiziksel sindirim',text:'Besin parçalarının küçülmesiyle yüzey alanı artar.'},{title:'Kimyasal sindirim',text:'Enzimlerin yardımıyla besinler kana geçebilecek kadar küçük yapı taşlarına ayrılır.'}],
'7.12': [{title:'Atardamar / toplardamar',text:'Atardamar kanı kalpten uzaklaştırır; toplardamar kalbe taşır. Renk değil, yön damar türünü belirler.'},{title:'Kılcal damar',text:'Kan ile hücreler arasındaki madde alışverişi kılcal damarlarda gerçekleşir.'}],
'7.13': [{title:'Diyafram',text:'Soluk almada kasılıp düzleşir; soluk vermede gevşeyip kubbeleşir.'},{title:'Alveoller',text:'Oksijen ve karbon dioksit, akciğerlerdeki alveoller ile kılcal damarlar arasında değişir.'}],
'7.14': [{title:'Karaciğer',text:'Bazı zararlı maddelerin daha az zararlı maddelere dönüşmesini sağlayarak boşaltıma yardım eder.'},{title:'Diğer organlar',text:'Deri terle su ve tuzun, akciğerler karbon dioksit ve su buharının uzaklaştırılmasına katkı sağlar. Kalın bağırsak sindirilmeyen besin artıklarının atılmasına katkıda bulunur.'}]
};
/** Mount a single independent model instance at a supplied HTMLElement. */
export function mountBodySystems(host, id, options={}) {
  id = String(id);
  if (!host || typeof host.appendChild !== 'function') throw new TypeError('Laboratuvar kapsayıcısı bulunamadı.');
  if (!CONFIG[id]) throw new RangeError('Bu sistem laboratuvarı tanımlı değil: '+id);
  const cfg=CONFIG[id], prefix='bs'+(++bodySystemsInstance)+'-';
  const wrap=document.createElement('section');
  wrap.className='bs-lab';
  wrap.dataset.labBodySystems=id;
  wrap.setAttribute('aria-label',cfg.title+' sanal laboratuvarı');
  const modes=cfg.modes||[];
  const initialMode=modes.some(m=>m.id===options.initialMode)?options.initialMode:modes[0]?.id;
  let mode=initialMode, steps=cfg.steps(mode), index=0, running=false, raf=0, disposed=false, start=null, progress=.52, records=[];
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=Number.isFinite(options.stepMs)?Math.max(800, options.stepMs):3000;
  const modeBlock=modes.length? `<div class="bs-modebar" role="group" aria-label="Model seçimi"><span class="bs-section-label">Model seç</span><div class="bs-modes">${modes.map(m=>`<button type="button" class="bs-mode" data-mode="${m.id}" aria-pressed="false">${esc(m.label)}</button>`).join('')}</div><p data-mode-desc class="bs-mode-desc"></p></div>`:'';
  wrap.innerHTML=`
    <header class="bs-header"><div><div class="bs-eyebrow">SANAL LABORATUVAR <span>•</span> 7. SINIF</div><h2>${esc(cfg.title)}</h2><p>${esc(cfg.intro)}</p></div><div class="bs-outcome">${cfg.code}</div></header>
    ${modeBlock}
    <div class="bs-main">
      <div class="bs-visual"><div class="bs-visual-top"><span class="bs-dot"></span><span>Gözlem modeli</span><span class="bs-visual-chip" data-stage-count></span></div>
        <div class="bs-artwork">${artwork[id](prefix)}</div>
        <div class="bs-legend">${legend[id]}</div>
        <p class="bs-model-footnote">Temsilî model · Organ boyutları ve süreler ölçekli değildir.</p>
      </div>
      <div class="bs-panel">
        <div class="bs-step-head"><span class="bs-section-label">İnceleme basamağı</span><span class="bs-progress-label" data-step-no></span></div>
        <div class="bs-progress"><div data-progress-bar></div></div>
        <div class="bs-stage" aria-live="polite"><h3 data-step-title></h3><p data-step-detail></p><div data-trends class="bs-trends"></div></div>
        <div class="bs-controls" role="group" aria-label="Simülasyon denetimleri">
          <button type="button" data-action="prev" aria-label="Önceki basamak">‹ Önceki</button><button type="button" data-action="play" class="bs-primary" aria-pressed="false">▶ Oynat</button><button type="button" data-action="next" aria-label="Sonraki basamak">Sonraki ›</button>
          <button type="button" data-action="reset" class="bs-reset">↻ Sıfırla</button>
        </div>
        <div class="bs-steps" role="group" aria-label="Gözlem basamakları" data-steps></div>
        <div class="bs-record"><label for="${prefix}note">Gözlem notun</label><p>${esc(cfg.prompt)}</p><textarea id="${prefix}note" rows="2" placeholder="Gözlediğin değişimi kendi sözlerinle yaz…" maxlength="350"></textarea>
          <button type="button" data-action="record" class="bs-record-btn">✓ Bu gözlemi kaydet</button><div role="status" class="bs-record-status" data-record-status></div></div>
      </div>
    </div>
    <section class="bs-notes-section"><div class="bs-notes-heading"><h3>Gözlem defteri</h3><span data-record-count class="bs-count">0 kayıt</span></div><p data-required-progress class="bs-required-progress"></p><div data-journal class="bs-journal"></div></section>
    <section class="bs-related" aria-label="Bilimsel model açıklamaları">${related[id].map(r=>`<div><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></div>`).join('')}</section>
    <details class="bs-method"><summary>Kaynak ve modelin sınırları</summary><p>${esc(cfg.limitation)}</p><p><strong>${esc(cfg.page)}</strong> · <a href="${SOURCE}" target="_blank" rel="noopener noreferrer">TYMM ${esc(cfg.code)} öğrenme çıktısı</a>.</p></details>
  `;
  host.appendChild(wrap);
  const $=q=>wrap.querySelector(q), $$=q=>Array.from(wrap.querySelectorAll(q));
  const svg=$('.bs-svg'), flow=$('[data-flow-path]'), flow2=$('[data-flow-path2]'), token=$('[data-token]'), token2=$('[data-token2]');
  const note=$('textarea'), status=$('[data-record-status]');
  function stop(){
    running=false; if(raf){cancelAnimationFrame(raf);raf=0;} start=null;
    const b=$('[data-action="play"]');
    b.textContent='▶ Oynat'; b.setAttribute('aria-pressed','false');
  }
  function place(tok,path,d,t,color) {
    if(!d || !tok || !path){if(tok)tok.setAttribute('visibility','hidden'); return;}
    const point=path.getPointAtLength(Math.max(0,Math.min(1,t))*path.getTotalLength());
    tok.setAttribute('cx',point.x);tok.setAttribute('cy',point.y);tok.setAttribute('fill',color);tok.setAttribute('visibility','visible');
  }
  function drawToken(t) {
    const s=steps[index];
    let path=s.path, second=s.pairedPath||'', col2=s.color;
    if(s.exchange==='gas'){
      path='M444 72 L481 72'; second='M481 111 L445 111';col2='#fb7185';
    }
    if(id==='7.11'&&s.target==='helpers'){
      path='M236 244 Q237 267 260 282 L276 310';
      second='M299 286 Q285 296 276 310';
    }
    if(id==='7.14'&&s.filter){second='M352 155 Q348 190 352 217';}
    flow.setAttribute('d',path||'M0 0');flow2.setAttribute('d',second||'M0 0');
    place(token,flow,path,t,s.color);place(token2,flow2,second,t,col2);
  }
  function setPartStates(s){
    $$('[data-part]').forEach(n=>n.classList.toggle('bs-is-active', n.dataset.part===s.target));
    if(id==='7.12'){
      $$('[data-loop]').forEach(n=>n.classList.toggle('bs-loop-inactive',n.dataset.loop!==mode));
      const x=$('[data-part="heart"]');if(x)x.classList.toggle('bs-is-active',s.target.includes('-out')||s.target.includes('-in'));
    }
    if(id==='7.13'){
      svg.classList.toggle('bs-breath-in',s.breath==='in');
      svg.classList.toggle('bs-breath-out',s.breath==='out');
      svg.classList.toggle('bs-gas-active',s.exchange==='gas');
      const d=s.breath==='in'?'M154 411 Q280 430 407 411':'M154 411 Q280 352 407 411';
      $('[data-diaphragm]').setAttribute('d',d);$('[data-diaphragm-highlight]').setAttribute('d',d);
    }
    if(id==='7.14'){
      $('[data-bladder-fill]').setAttribute('opacity',s.fill?'.88':s.empty?'.18':index>=2?'.4':'.08');
      $('[data-filter-illustration]').setAttribute('opacity',s.filter?'1':'.17');
    }
  }
  function renderSteps(){
    $('[data-steps]').innerHTML=steps.map((s,i)=>`<button type="button" class="bs-step-chip" data-index="${i}" aria-current="${i===index?'step':'false'}"><span>${i+1}</span><span>${esc(s.title)}</span></button>`).join('');
  }
  // A nutrient variant does not count twice toward the same digestive stage.
  // The two circulation modes are distinct, each requiring all three observations.
  function getProgress(){
    const keys=new Set(records.map(r=>id==='7.12'?r.mode+':'+r.index:String(r.index)));
    const total=id==='7.12'?modes.reduce((n,m)=>n+cfg.steps(m.id).length,0):cfg.steps(initialMode).length;
    return {count:keys.size,completed:keys.size>=total};
  }
  function reportProgress(){
    if(typeof options.onProgress==='function') options.onProgress(getProgress());
  }
  function renderJournal(){
    $('[data-record-count]').textContent=records.length+' kayıt';
    const required=id==='7.12'?6:cfg.steps(initialMode).length, current=getProgress();
    $('[data-required-progress]').textContent=current.completed?'✓ Tüm gerekli gözlemler tamamlandı.':current.count+' / '+required+' gerekli gözlem'+(id==='7.12'?' · Küçük ve büyük dolaşım birlikte kayıt edilmeli.':'')+'.';
    $('[data-journal]').innerHTML=records.length?records.map(r=>`<article class="bs-journal-card"><div><span>${esc(r.modeLabel||cfg.title)}</span><strong>${esc(r.stage)}</strong></div><p>${esc(r.observation)}</p>${r.note?`<p class="bs-student-note"><strong>Notum:</strong> ${esc(r.note)}</p>`:''}</article>`).join(''):`<p class="bs-empty">Henüz bir gözlem yok. Basamakları inceleyip “Bu gözlemi kaydet” düğmesiyle defterini oluştur.</p>`;
    const b=$('[data-action="record"]');b.textContent=records.some(r=>r.mode===mode&&r.index===index)?'✓ Gözlemi güncelle':'✓ Bu gözlemi kaydet';
  }
  function renderStage(shouldRenderChips=false){
    const s=steps[index];
    $$('.bs-mode').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    if(modes.length)$('[data-mode-desc]').textContent=modes.find(m=>m.id===mode)?.desc||'';
    $('[data-stage-count]').textContent=(index+1)+' / '+steps.length;
    $('[data-step-no]').textContent=(index+1)+' / '+steps.length;
    $('[data-progress-bar]').style.width=((index+1)/steps.length*100)+'%';
    $('[data-step-title]').textContent=s.title;
    $('[data-step-detail]').textContent=s.detail;
    $('[data-trends]').innerHTML=s.oxygen?`<div><span>Oksijen oranı</span><strong>${esc(s.oxygen)}</strong></div><div><span>Karbon dioksit oranı</span><strong>${esc(s.co2)}</strong></div>`:s.breath?`<div><span>Diyafram</span><strong>${s.breath==='in'?'Kasılır, düzleşir':'Gevşer, kubbeleşir'}</strong></div><div><span>Akciğerlerin hacmi</span><strong>${s.breath==='in'?'Artmış':'Azalıyor'}</strong></div>`:'';
    $('[data-trends]').hidden=!s.oxygen&&!s.breath;
    $('[data-action="prev"]').disabled=index===0;
    $('[data-action="next"]').disabled=index===steps.length-1;
    if(shouldRenderChips) renderSteps();
    else $$('[data-index]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.index)===index?'step':'false'));
    setPartStates(s);
    drawToken(reduced?.6:progress);
    const existing=records.find(r=>r.mode===mode&&r.index===index);
    note.value=existing?.note||'';
    status.textContent='';
    renderJournal();
  }
  function tick(now){
    if(!running||disposed)return;
    if(start===null)start=now-progress*duration;
    progress=Math.min(1,(now-start)/duration);
    drawToken(reduced?.6:progress);
    if(progress>=1){
      if(index>=steps.length-1){stop();status.textContent='Modelin son basamağı tamamlandı.';return;}
      index++;progress=0;start=now; renderStage();
    }
    raf=requestAnimationFrame(tick);
  }
  function play(){
    if(running){stop();return;}
    if(index===steps.length-1 && progress>=.99){index=0;progress=0;renderStage();}
    running=true;start=null;
    const b=$('[data-action="play"]');b.textContent='❚❚ Duraklat';b.setAttribute('aria-pressed','true');
    raf=requestAnimationFrame(tick);
  }
  function jump(i){
    stop();index=Math.max(0,Math.min(steps.length-1,Number(i)));progress=.72;renderStage();
  }
  function reset(){
    if(disposed)return;stop();mode=initialMode;steps=cfg.steps(mode);index=0;progress=.52;records=[];renderStage(true);
    status.textContent='Model ve gözlem defteri sıfırlandı.'; reportProgress();
  }
  function record(){
    if(disposed)return;
    stop();
    const s=steps[index], r={id,mode,index,stage:s.title,modeLabel:modes.find(m=>m.id===mode)?.label||'',observation:s.observation,note:note.value.trim()};
    const old=records.findIndex(x=>x.mode===mode&&x.index===index);
    if(old>=0)records[old]=r;else records.push(r);
    renderJournal();status.textContent='Gözlem defterine kaydedildi.';
    if(typeof options.onObservation==='function') options.onObservation({...r});
    reportProgress();
  }
  function onClick(event){
    const b=event.target.closest('button');
    if(!b||!wrap.contains(b)||b.disabled)return;
    if(b.dataset.mode){
      if(b.dataset.mode===mode)return;
      stop();mode=b.dataset.mode;steps=cfg.steps(mode);index=0;progress=.52;renderStage(true);return;
    }
    if(b.dataset.index!==undefined){jump(b.dataset.index);return;}
    switch(b.dataset.action){
      case 'prev':jump(index-1);break;
      case 'next':jump(index+1);break;
      case 'play':play();break;
      case 'reset':reset();break;
      case 'record':record();break;
    }
  }
  function onHidden(){if(document.hidden)stop();}
  wrap.addEventListener('click',onClick);
  document.addEventListener('visibilitychange',onHidden);
  function dispose(){
    if(disposed)return;stop();disposed=true;wrap.removeEventListener('click',onClick);document.removeEventListener('visibilitychange',onHidden);wrap.remove();
  }
  renderStage(true);
  return {reset,dispose,record,getProgress};
}
