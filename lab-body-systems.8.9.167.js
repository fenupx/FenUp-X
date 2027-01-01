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
// Source illustrations are project-owned, previously published content; the SVG is
// an interactive viewport over that artwork, never a low-detail replacement drawing.
const ASSET_BASE='./data/exam/content-v6/assets/g7-1d2y-study/';
const imageAsset=(name)=>new URL(name.startsWith('premium:')?'./lab-body-assets/'+name.slice(8):ASSET_BASE+name,import.meta.url).href;
const PHOTO={
  esophagusPremium:{file:'premium:esophagus.webp',w:1024,h:1536,box:[240,0,550,1536],premium:true},
  mouthPremium:{file:'premium:mouth.webp',w:1536,h:1024,box:[0,0,1536,1024],premium:true},
  stomachPremium:{file:'premium:stomach.webp',w:1536,h:1024,box:[0,0,1536,1024],premium:true},
  digestionDetail:{file:'premium:digest-route.webp',w:1001,h:1245,box:[285,20,315,340]},
  intestineDetail:{file:'premium:intestine-reference.webp',w:1001,h:354,box:[0,17,412,337]},
  digestion:{file:'premium:digest-route.webp',w:1001,h:1245,box:[608,6,393,940]},
  helpers:{file:'premium:helpers.webp',w:1536,h:1024,box:[-65,-90,1666,1204],premium:true},
  circulation:{file:'premium:circulation.webp',w:1086,h:1448,box:[-260,0,1606,1448],premium:true},
  respiratory:{file:'premium:respiration.webp',w:1024,h:1536,box:[-280,0,1584,1536],premium:true},
  gas:{file:'premium:alveolus.webp',w:1536,h:1024,box:[-45,-90,1626,1204],premium:true},
  breath:{file:'736-04.webp',w:1001,h:798,box:[0,8,1001,480]},
  urinary:{file:'premium:urinary.webp',w:1024,h:1536,box:[-280,0,1584,1536],premium:true}
};
const spec=(photo,path,second='',focus=null,extra={})=>({photo,path,second,focus,...extra});
const DIGEST_VIS=[
 spec('digestion','M753 150 Q780 143 802 161','',[630,48,365,285],{motion:'chew'}),
 spec('digestion','M802 161 Q818 177 815 201','',[670,104,320,270]),
 spec('digestion','M815 201 C813 282 808 369 821 432 Q826 480 846 501','',[655,180,345,355],{motion:'squeeze'}),
 spec('digestion','M846 501 C874 516 880 562 850 581 Q820 606 764 593','',[615,388,386,285],{motion:'mix'}),
 spec('helpers','M585 295 Q588 350 552 409 Q528 480 539 564 Q557 656 553 712 Q539 768 519 805','M1245 692 Q1167 695 1110 711 Q1040 710 1004 710 Q930 728 859 721 Q780 700 697 741 Q648 760 594 759 Q550 781 525 828',null,{motion:'secretion'}),
 spec('digestion','M765 594 Q751 619 764 648 Q809 667 809 692 Q802 712 765 719 Q736 733 754 764 Q803 777 805 806 Q771 825 725 802','',[610,585,391,315],{motion:'absorb'}),
 spec('digestion','M725 802 Q685 780 686 729 L690 632 Q701 609 740 626 L872 631 Q892 637 894 687 L893 768 Q866 824 808 833 L788 855','',[610,585,391,341]),
 spec('digestion','M788 855 L785 877','',[640,730,335,217])
];
const CIRC_VIS={
 small:[
  spec('circulation','M681 650 C823 660 866 526 824 333 Q820 295 754 290','',[520,187,470,563]),
  spec('circulation','M754 290 Q711 255 668 278 Q657 315 733 365','',[304,80,474,420],{motion:'exchange'}),
  spec('circulation','M733 365 C948 373 986 526 919 637 Q831 716 702 694','',[530,260,480,490])
 ],
 large:[
  spec('circulation','M530 536 C241 507 174 824 240 1128 Q287 1208 369 1260','',[100,500,725,810]),
  spec('circulation','M369 1260 Q400 1220 478 1208 Q545 1196 600 1245 Q626 1277 650 1280','',[302,1098,485,329],{motion:'exchange'}),
  spec('circulation','M650 1280 C895 1250 1020 914 911 681 Q970 550 865 500 Q650 482 450 493 L450 568','',[401,500,670,810])
 ]
};
const RESP_VIS=[
 spec('respiratory','M202 165 Q342 128 430 175 Q466 203 473 266','',[165,10,375,426],{motion:'inhale'}),
 spec('respiratory','M473 266 Q468 354 469 408 L474 532','',[205,170,342,395]),
 spec('respiratory','M474 532 L477 824 Q449 858 409 892 L338 965','M474 532 L477 824 Q538 865 578 897 L665 956',[35,525,920,690]),
 spec('gas','M808 442 L1150 442','M1125 723 L805 650',null,{motion:'gas'}),
 spec('respiratory','M338 965 L409 892 Q449 858 477 824 L474 532 L469 408 Q468 354 473 266 Q475 180 430 175 Q342 128 202 165','M665 956 L578 897 Q538 865 477 824 L474 532 L469 408 Q468 354 473 266 Q475 180 430 175 Q342 128 202 165',null,{motion:'exhale'})
];
const URINARY_VIS=[
 spec('urinary','M530 80 L530 275 Q529 320 584 339 Q646 356 689 345','M530 80 L530 275 Q527 307 485 322 Q395 356 326 343',[65,85,895,570]),
 spec('urinary','M322 390 Q350 425 366 496','M325 364 Q392 351 469 353 L469 110',[60,82,900,575],{motion:'filter'}),
 spec('urinary','M366 496 Q385 587 324 748 Q288 840 313 931 Q340 1000 350 1134','M655 468 Q607 554 647 682 Q692 783 678 897 Q647 999 627 1134',[220,350,590,870]),
 spec('urinary','M350 1134 Q380 1188 455 1208','M627 1134 Q621 1188 527 1217',[278,1015,418,476],{motion:'fill'}),
 spec('urinary','M488 1218 Q489 1310 489 1380 L488 1490','',[278,1015,418,476],{motion:'empty'})
];
function premiumLabels(photo,target){
 const row=(name,side,x,y,tx,ty)=>{
   const left=side==='left', sx=left?-30:1055, textX=left?sx-15:sx+15;
   const words=name.split(" "), text=words.length>1&&name.length>9?words.map((w,i)=>`<tspan x="${textX}" dy="${i?42:0}">${esc(w)}</tspan>`).join(""):esc(name);
   return `<g class="bs-premium-label"><path d="M${x} ${y} L${sx} ${ty}" fill="none" stroke="#52616b" stroke-width="4"/><circle cx="${x}" cy="${y}" r="7" fill="#435f71" stroke="#fff" stroke-width="3"/><text x="${textX}" y="${ty-(words.length>1&&name.length>9?48:10)}" font-size="43" font-weight="700" text-anchor="${left?'end':'start'}" fill="#18384b">${text}</text></g>`;
 };
 if(photo==='gas'){const h=(name,x,y,tx,ty)=>`<g><path d="M${x} ${y} L${tx} ${ty>1024?ty-53:ty+8}" fill="none" stroke="#52616b" stroke-width="4"/><circle cx="${x}" cy="${y}" r="7" fill="#435f71" stroke="white" stroke-width="3"/><text x="${tx}" y="${ty-9}" text-anchor="middle" fill="#18384b" font-weight="700" font-size="47">${esc(name)}</text></g>`;return h('Alveol',472,182,320,-20)+h('Kılcal damar',1160,365,1310,-20);}
 if(photo==='helpers'){const h=(name,x,y,tx,ty)=>`<g><path d="M${x} ${y} L${tx} ${ty>1024?ty-53:ty+8}" fill="none" stroke="#52616b" stroke-width="4"/><circle cx="${x}" cy="${y}" r="7" fill="#435f71" stroke="white" stroke-width="3"/><text x="${tx}" y="${ty-9}" text-anchor="middle" fill="#18384b" font-weight="700" font-size="47">${esc(name)}</text></g>`;return h('Karaciğer',410,180,370,-24)+h('Mide',1320,300,1320,-24)+h('Pankreas',1170,754,1310,1100)+h('İnce bağırsak',447,849,262,1100);}
 if(photo==='circulation')return row('Akciğerler','left',340,252,0,252)+row('Kalp','left',405,810,0,810)+row('Vücut hücreleri','left',355,1245,0,1245);
 if(photo==='respiratory')return row('Burun','left',234,163,0,170)+row('Yutak','right',474,268,0,268)+row('Gırtlak','left',454,452,0,452)+row('Soluk borusu','right',476,683,0,683)+row('Bronşlar','right',564,892,0,892)+row('Akciğerler','left',181,1040,0,1040)+row('Diyafram','right',805,1410,0,1410);
 if(photo==='urinary')return row('Böbrek','left',155,331,0,330)+row('Kan damarları','right',526,163,0,170)+row('Böbrek','right',868,340,0,340)+row('Üreter','left',311,786,0,786)+row('Mesane','right',643,1214,0,1214)+row('Üretra','right',489,1450,0,1450);
 return '';
}
function visualSpec(id,mode,index){return id==='7.11'?DIGEST_VIS[index]:id==='7.12'?CIRC_VIS[mode][index]:id==='7.13'?RESP_VIS[index]:URINARY_VIS[index]}
const DIGEST_DETAIL=[
 {photo:'mouthPremium',box:[100,155,1240,700],path:'M585 400 Q648 398 725 405 Q764 409 804 433',motion:'chew'},
 {photo:'mouthPremium',box:[650,125,720,899],path:'M750 420 Q884 415 1000 440 Q1090 491 1105 620 Q1115 775 1150 943'},
 {photo:'esophagusPremium',box:[285,0,455,1536],path:'M496 560 L496 1190',motion:'squeeze'},
 {photo:'stomachPremium',box:[235,0,1110,1024],path:'M806 150 Q793 307 854 382 Q1070 422 1100 583 Q1120 701 992 783 Q868 837 712 794 Q597 760 540 736',motion:'mix'},
 null,
 {photo:'intestineDetail',box:[0,17,412,337],path:'M350 105 Q321 145 281 155 Q229 169 202 217'},
 {photo:'intestineDetail',box:[0,17,412,337],path:'M202 217 Q158 238 102 211 Q66 145 91 68'},
 null
];
function photoSvg(p){
 return `<svg viewBox="0 0 750 1000" role="img" aria-label="Etkileşimli organ ilustrasyonu" class="bs-svg bs-photo-svg"><defs><marker id="${p}flow-arrow" markerWidth="3.6" markerHeight="3.6" refX="3" refY="1.8" orient="auto" markerUnits="strokeWidth"><path data-flow-arrow d="M0 0L3.4 1.8L0 3.6Z" fill="#f4a62a"/></marker><marker id="${p}flow-arrow2" markerWidth="3.6" markerHeight="3.6" refX="3" refY="1.8" orient="auto" markerUnits="strokeWidth"><path data-flow-arrow2 d="M0 0L3.4 1.8L0 3.6Z" fill="#f4a62a"/></marker><filter id="${p}particle"><feDropShadow dx="0" dy="1" stdDeviation="2" flood-color="#162334" flood-opacity=".55"/></filter><clipPath id="${p}clip"><rect data-art-clip x="0" y="0" width="1000" height="1000" rx="4"/></clipPath><clipPath id="${p}resp-top"><path d="M0 0H1024V645H580L562 938H383L392 645H0Z"/></clipPath><clipPath id="${p}resp-left"><path d="M365 642C275 654 135 780 75 1060 Q20 1260 70 1390 Q112 1437 196 1365 Q290 1300 428 1243 Q445 1120 435 993 Q402 916 402 840 Q430 715 365 642Z"/></clipPath><clipPath id="${p}resp-right"><path d="M618 641 Q744 651 847 826 Q948 1011 942 1220 Q952 1358 885 1412 Q826 1419 784 1362 Q672 1290 557 1245 Q530 1153 531 1010 Q551 940 579 872 Q520 725 618 641Z"/></clipPath><clipPath id="${p}resp-dia"><path d="M89 1517 Q67 1377 247 1275 Q390 1209 512 1242 Q650 1232 768 1295 Q890 1385 876 1517 L825 1471 Q674 1365 515 1455 Q465 1480 391 1430 Q258 1371 132 1483Z"/></clipPath><clipPath id="${p}bladder"><path data-bladder-clip d="M579 571 Q675 546 772 571 Q785 611 742 651 Q705 677 683 699 Q647 674 608 643 Q577 614 579 571Z"/></clipPath></defs>
 <g clip-path="url(#${p}clip)"><image data-art-image x="0" y="0" width="1000" height="1000" preserveAspectRatio="none"/><g data-resp-image visibility="hidden"><g opacity="0" clip-path="url(#${p}resp-top)"><image data-resp-top x="0" y="0" width="1024" height="1536"/></g><g data-resp-left opacity=".87"><g clip-path="url(#${p}resp-left)"><image data-resp-part x="0" y="0" width="1024" height="1536"/></g></g><g data-resp-right opacity=".87"><g clip-path="url(#${p}resp-right)"><image data-resp-part x="0" y="0" width="1024" height="1536"/></g></g><g data-resp-diaphragm opacity="0"><g clip-path="url(#${p}resp-dia)"><image data-resp-part x="0" y="0" width="1024" height="1536"/></g></g></g><g data-circulation-loop visibility="hidden"><path data-circ-a fill="none" stroke-width="14" stroke-linecap="round"/><path data-circ-b fill="none" stroke-width="14" stroke-linecap="round"/></g><g data-helper-mask visibility="hidden" fill="#f7fafb"><rect x="474" y="23" width="113" height="51"/><rect x="474" y="74" width="51" height="141"/><rect x="474" y="285" width="48" height="130"/></g><g data-bladder-motion visibility="hidden" clip-path="url(#${p}bladder)"><rect data-bladder-shade x="565" y="541" width="220" height="166" fill="#7b3435" opacity=".42"/><rect data-liquid x="565" y="700" width="220" height="0" fill="#f9c84a" opacity=".78"/><path data-liquid-surface d="M565 700Q675 693 785 700" stroke="#fff1a5" stroke-width="3" fill="none"/></g><g data-breath-motion visibility="hidden" fill="none" stroke="#199eae" stroke-width="12" stroke-linecap="round"><path data-dynamic-diaphragm d="M132 1468 Q512 1255 862 1468" stroke-dasharray="18 14"/><path data-motion-left d="M90 1080L45 1080M45 1080L77 1057M45 1080L77 1103"/><path data-motion-right d="M930 1080L978 1080M978 1080L946 1057M978 1080L946 1103"/></g><path data-flow-path fill="none" stroke="white" stroke-width="8" stroke-linecap="round" stroke-dasharray="9 11" opacity=".75"/><path data-flow-path2 fill="none" stroke="white" stroke-width="8" stroke-linecap="round" stroke-dasharray="9 11" opacity=".75"/>
 <g data-particles filter="url(#${p}particle)">${Array.from({length:5},(_,i)=>`<circle data-particle="${i}" r="6.5" stroke="#fff" stroke-width="2" visibility="hidden"/>`).join('')}${Array.from({length:5},(_,i)=>`<circle data-particle2="${i}" r="6" stroke="#fff" stroke-width="2" visibility="hidden"/>`).join('')}</g>
 <circle data-token r="9" stroke="#fff" stroke-width="2.6" filter="url(#${p}particle)" visibility="hidden"/><circle data-token2 r="9" stroke="#fff" stroke-width="2.6" filter="url(#${p}particle)" visibility="hidden"/></g><g data-premium-labels pointer-events="none"></g></svg>`;
}
const artwork={'7.11':photoSvg,'7.12':photoSvg,'7.13':photoSvg,'7.14':photoSvg};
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
  let mode=initialMode, steps=cfg.steps(mode), index=0, running=false, raf=0, disposed=false, start=null, progress=id==='7.14'?0:.52, records=[],autoRun=false,completed=new Set();
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=Number.isFinite(options.stepMs)?Math.max(800, options.stepMs):(id==='7.14'?6800:4000);
  const modeBlock=modes.length? `<div class="bs-modebar" role="group" aria-label="Model seçimi"><span class="bs-section-label">Model seç</span><div class="bs-modes">${modes.map(m=>`<button type="button" class="bs-mode" data-mode="${m.id}" aria-pressed="false">${esc(m.label)}</button>`).join('')}</div><p data-mode-desc class="bs-mode-desc"></p></div>`:'';
  wrap.innerHTML=`
    <header class="bs-header"><div><div class="bs-eyebrow">SANAL LABORATUVAR <span>•</span> 7. SINIF</div><h2>${esc(cfg.title)}</h2><p>${esc(cfg.intro)}</p></div><div class="bs-outcome">${cfg.code}</div></header>
    <nav class="bs-tabs" aria-label="Laboratuvar bölümleri"><button type="button" data-view="experiment" aria-pressed="true">Deney</button><button type="button" data-view="observations" aria-pressed="false">Gözlem defteri</button><button type="button" data-view="guide" aria-pressed="false">Bilgi ve kaynak</button></nav>
    <div class="bs-main" data-view-panel="experiment">
      <div class="bs-visual"><div class="bs-visual-top"><span class="bs-dot"></span><span data-model-title>Gözlem modeli</span><button type="button" class="bs-zoom" data-action="zoom" aria-pressed="false">Yakın görünüm</button><span class="bs-visual-chip" data-stage-count></span>${id==='7.14'?'<span class="bs-classroom-caption" data-classroom-caption aria-live="polite"></span>':''}</div>
        <div class="bs-artwork">${artwork[id](prefix)}${id==='7.11'?'<div class="bs-detail-art" hidden><div class="bs-detail-tag">Yakın inceleme</div><svg class="bs-detail-svg" viewBox="0 0 300 340" role="img" aria-label="Organın yakın görünümü"><defs><clipPath id="'+prefix+'detail-clip"><rect data-detail-clip x="0" y="0" width="300" height="340"/></clipPath></defs><g clip-path="url(#'+prefix+'detail-clip)"><g data-detail-pulse><image data-detail-image x="0" y="0" width="1000" height="1000" preserveAspectRatio="none"/></g><g data-esophagus-motion visibility="hidden"><defs><clipPath id="'+prefix+'food-clip"><path d="M418 743 Q420 669 489 661 Q555 662 576 727 Q595 800 535 834 Q464 857 427 795Z"/></clipPath><clipPath id="'+prefix+'food-cover"><path d="M412 650H586V855H412Z"/></clipPath><filter id="'+prefix+'food-feather"><feGaussianBlur stdDeviation="10"/></filter><mask id="'+prefix+'food-mask" maskUnits="userSpaceOnUse" x="390" y="620" width="220" height="265"><rect x="390" y="620" width="220" height="265" fill="black"/><rect x="411" y="644" width="176" height="223" rx="13" fill="white" filter="url(#'+prefix+'food-feather)"/></mask></defs><g mask="url(#'+prefix+'food-mask)"><image data-esophagus-cover x="0" y="-220" width="1024" height="1536"/></g><g data-esophagus-food><g clip-path="url(#'+prefix+'food-clip)"><image data-esophagus-bolus x="0" y="0" width="1024" height="1536"/></g></g></g><g data-jaw-motion visibility="hidden"><clipPath id="'+prefix+'jaw-clip"><path d="M115 429 L815 423 Q940 481 1004 585 Q1015 711 920 824 Q750 886 480 857 Q233 842 152 712 Q93 590 115 429Z"/></clipPath><g data-jaw-part clip-path="url(#'+prefix+'jaw-clip)"><image data-jaw-image x="0" y="0" width="1536" height="1024"/></g></g><path data-detail-flow fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 8" opacity=".85"/><g data-detail-crumbs>'+Array.from({length:7},(_,i)=>'<circle data-detail-particle="'+i+'" r="5" fill="#eea524" stroke="#fff" stroke-width="1.7"/>').join('')+'</g><ellipse data-contraction rx="14" ry="6" stroke="#50d9e3" stroke-width="3" fill="none" opacity="0"/></g></svg></div>':''}</div>
        <div class="bs-legend" data-legend>${legend[id]}</div>
        <p class="bs-model-footnote">Temsilî model · Organ boyutları ve süreler ölçekli değildir.</p>
      </div>
      <div class="bs-panel">
        ${modeBlock}
        <div class="bs-step-head"><span class="bs-section-label">İnceleme basamağı</span><span class="bs-progress-label" data-step-no></span></div>
        <div class="bs-progress"><div data-progress-bar></div></div>
        <div class="bs-controls" role="group" aria-label="Simülasyon denetimleri">
          <button type="button" data-action="prev" aria-label="Önceki basamak">‹ Önceki</button><button type="button" data-action="play" class="bs-primary" aria-pressed="false">▶ Aşamayı oynat</button><button type="button" data-action="next" aria-label="Sonraki basamak">Sonraki ›</button>
          <button type="button" data-action="whole">▶ Tümünü oynat</button><button type="button" data-action="reset" class="bs-reset">↻ Sıfırla</button>
        </div>
        <div class="bs-stage" aria-live="polite"><h3 data-step-title></h3><p data-step-detail></p><div data-trends class="bs-trends"></div></div>
        <div class="bs-steps" role="group" aria-label="Gözlem basamakları" data-steps></div>
        <button type="button" data-action="record" class="bs-record-btn bs-quick-record">✓ Bu gözlemi kaydet</button><div role="status" class="bs-record-status" data-quick-status></div>
      </div>
    </div>
    <section class="bs-notes-wrap" data-view-panel="observations" hidden><div class="bs-record"><label for="${prefix}note">Gözlem notun</label><p>${esc(cfg.prompt)}</p><textarea id="${prefix}note" rows="2" placeholder="Gözlediğin değişimi kendi sözlerinle yaz…" maxlength="350"></textarea>
          <button type="button" data-action="record" class="bs-record-btn" data-note-record>✓ Bu gözlemi kaydet</button><div role="status" class="bs-record-status" data-record-status></div></div>
    <section class="bs-notes-section"><div class="bs-notes-heading"><h3>Gözlem defteri</h3><span data-record-count class="bs-count">0 kayıt</span></div><p data-required-progress class="bs-required-progress"></p><div data-journal class="bs-journal"></div></section></section>
    <section data-view-panel="guide" hidden><section class="bs-related" aria-label="Bilimsel model açıklamaları">${related[id].map(r=>`<div><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></div>`).join('')}</section>
    <details class="bs-method"><summary>Kaynak ve modelin sınırları</summary><p>${esc(cfg.limitation)}</p><p><strong>${esc(cfg.page)}</strong> · <a href="${SOURCE}" target="_blank" rel="noopener noreferrer">TYMM ${esc(cfg.code)} öğrenme çıktısı</a>.</p></details></section>
  `;
  host.appendChild(wrap);
  const $=q=>wrap.querySelector(q), $$=q=>Array.from(wrap.querySelectorAll(q));
  const svg=$('.bs-svg'), flow=$('[data-flow-path]'), flow2=$('[data-flow-path2]'), token=$('[data-token]'), token2=$('[data-token2]');
  const note=$('textarea'), status=$('[data-record-status]');
  // The wide classroom view has a persistent full-body map and a second
  // viewport of the SAME live SVG scene; no duplicated animation state.
  let urinaryFocus=null, classroomObserver=null;
  const isWideClassroom=()=>id==='7.14'&&!!wrap.closest('#lab-view.is-lab-fullscreen')&&matchMedia('(min-width:1200px) and (min-height:680px)').matches;
  if(id==='7.14'){
    const ns='http://www.w3.org/2000/svg',group=document.createElementNS(ns,'g');
    group.id=prefix+'urinary-shared-scene';
    const overviewLabels=svg.querySelector('[data-premium-labels]');
    for(const el of Array.from(svg.children))if(el.tagName.toLowerCase()!=='defs'&&el!==overviewLabels)group.appendChild(el);
    svg.insertBefore(group,overviewLabels);
    const area=$('.bs-artwork'),map=document.createElement('div');map.className='bs-urinary-overview';
    const title=document.createElement('div');title.className='bs-urinary-pane-title';title.textContent='Boşaltım yolu';
    map.append(title,svg);
    const pane=document.createElement('div');pane.className='bs-urinary-focus';
    const label=document.createElement('div');label.className='bs-urinary-pane-title';label.setAttribute('data-urinary-focus-title','');label.textContent='Yakın görünüm';
    urinaryFocus=document.createElementNS(ns,'svg');urinaryFocus.setAttribute('role','img');urinaryFocus.setAttribute('aria-label','Aktif organın yakın görünümü');urinaryFocus.classList.add('bs-urinary-focus-svg');
    const use=document.createElementNS(ns,'use');use.setAttribute('href','#'+group.id);urinaryFocus.append(use);pane.append(label,urinaryFocus);
    area.replaceChildren(map,pane);
  }
  let zoom=false;
  function stop(){
    running=false; if(raf){cancelAnimationFrame(raf);raf=0;} start=null;
    const b=$('[data-action="play"]');
    b.textContent=autoRun?'▶ Devam et':'▶ Aşamayı oynat'; b.setAttribute('aria-pressed','false');
  }
  function place(tok,path,d,t,color) {
    if(!d || !tok || !path){if(tok)tok.setAttribute('visibility','hidden'); return;}
    const point=path.getPointAtLength(Math.max(0,Math.min(1,t))*path.getTotalLength());
    tok.setAttribute('cx',point.x);tok.setAttribute('cy',point.y);tok.setAttribute('fill',color);tok.setAttribute('visibility','visible');
  }
  function drawToken(t) {
    const s=steps[index], v=visualSpec(id,mode,index);
    const path=v.path||'', second=v.second||'';
    const nutrientColor=mode==='protein'?'#e8755d':mode==='fat'?'#d8a627':'#f4a62a';
    const col1=v.motion==='gas'?'#dc3a35':v.motion==='secretion'?'#1a9e48':id==='7.11'?nutrientColor:s.color;
    const col2=v.motion==='gas'?'#236bc0':v.motion==='secretion'?'#e99a19':v.motion==='filter'?'#2466ad':s.color;
    flow.setAttribute('d',path||'M0 0');flow2.setAttribute('d',second||'M0 0');
    flow.setAttribute('opacity',path?'.72':'0');flow2.setAttribute('opacity',second?'.72':'0');flow.setAttribute('stroke',PHOTO[v.photo].premium?col1:'white');flow2.setAttribute('stroke',PHOTO[v.photo].premium?col2:'white');$('[data-flow-arrow]').setAttribute('fill',col1);$('[data-flow-arrow2]').setAttribute('fill',col2);if(PHOTO[v.photo].premium){flow.setAttribute('marker-end','url(#'+prefix+'flow-arrow)');flow2.setAttribute('marker-end','url(#'+prefix+'flow-arrow2)');}else{flow.removeAttribute('marker-end');flow2.removeAttribute('marker-end');}
    place(token,flow,path,t,col1);place(token2,flow2,second,t,col2);
    $$('[data-particle]').forEach((n,i)=>place(n,flow,path,Math.max(0,t-(i+1)*.096),col1));
    $$('[data-particle2]').forEach((n,i)=>place(n,flow2,second,Math.max(0,t-(i+1)*.096),col2));
    if(id==='7.14'){const y=index===3?1358-240*t:index===4?1118+240*t:1358;const liquid=$('[data-liquid]');liquid.setAttribute('y',y);liquid.setAttribute('height',Math.max(0,1390-y));$('[data-liquid-surface]').setAttribute('d',`M315 ${y} Q488 ${y-17} 665 ${y}`);}
    if(id==='7.13'&&v.photo==='respiratory'&&(index===0||index===4)){const f=index===0?t:1-t;const sx=1+.028*f,sy=1+.035*f,sd=1-.33*f;$('[data-resp-left]').setAttribute('transform',`translate(423 646) scale(${sx} ${sy}) translate(-423 -646)`);$('[data-resp-right]').setAttribute('transform',`translate(553 646) scale(${sx} ${sy}) translate(-553 -646)`);$('[data-resp-diaphragm]').setAttribute('transform',`translate(0 1470) scale(1 ${sd}) translate(0 -1470)`);const curve=1285+175*f;$('[data-dynamic-diaphragm]').setAttribute('d',`M132 1468 Q512 ${curve} 862 1468`);$('[data-motion-left]').setAttribute('d',index===0?'M90 1080L45 1080M45 1080L77 1057M45 1080L77 1103':'M45 1080L90 1080M90 1080L58 1057M90 1080L58 1103');$('[data-motion-right]').setAttribute('d',index===0?'M930 1080L978 1080M978 1080L946 1057M978 1080L946 1103':'M978 1080L930 1080M930 1080L962 1057M930 1080L962 1103');}
    if(id==='7.11'&&DIGEST_DETAIL[index]){
      const d=DIGEST_DETAIL[index], fp=$('[data-detail-flow]');fp.setAttribute('d',d.path);
      $$('[data-detail-particle]').forEach((n,i)=>{let q=Math.max(0,t-i*.055);place(n,fp,d.path,q,nutrientColor);n.setAttribute('r',String(d.motion==='chew'||d.motion==='mix'?Math.max(2,8-t*(3+i*.25)):5));});
      const dp=PHOTO[d.photo];const eso=$('[data-esophagus-motion]');eso.setAttribute('visibility',d.motion==='squeeze'&&dp.premium?'visible':'hidden');if(d.motion==='squeeze'&&dp.premium){$('[data-esophagus-cover]').setAttribute('visibility','hidden');$('[data-esophagus-bolus]').setAttribute('href',imageAsset('premium:bolus.webp'));$('[data-esophagus-food]').setAttribute('transform',`translate(0 ${-184+t*630})`);$$('[data-detail-particle]').forEach(n=>n.setAttribute('visibility','hidden'));fp.setAttribute('opacity','0');}else fp.setAttribute('opacity','.85');const magnification=dp.premium?2.5:1;$$('[data-detail-particle]').forEach(n=>{n.setAttribute('r',String(Number(n.getAttribute('r'))*magnification));n.setAttribute('stroke-width',dp.premium?'3':'1.7')});fp.setAttribute('stroke-width',dp.premium?'8':'4');
      const pulse=$('[data-detail-pulse]');const jaw=$('[data-jaw-motion]');jaw.setAttribute('visibility',d.motion==='chew'&&dp.premium?'visible':'hidden');if(d.motion==='chew'&&dp.premium){$('[data-jaw-image]').setAttribute('href',imageAsset(dp.file));$('[data-jaw-part]').setAttribute('transform',`translate(0 ${10*Math.sin(t*6*Math.PI)-5})`);}
      if(d.motion==='mix'&&dp.premium){const f=1-.018*Math.sin(t*6*Math.PI);pulse.setAttribute('transform',`translate(850 560) scale(${f} ${1/f}) translate(-850 -560)`);}else pulse.removeAttribute('transform');
      const ring=$('[data-contraction]'); const point=fp.getPointAtLength(Math.max(0,t)*fp.getTotalLength());ring.setAttribute('cx',point.x);ring.setAttribute('cy',point.y-(dp.premium?148:12));ring.setAttribute('opacity',d.motion==='squeeze'?'.9':'0');ring.setAttribute('rx',String(dp.premium?94-24*Math.sin(t*Math.PI):13-5*Math.sin(t*Math.PI)));ring.setAttribute('ry',dp.premium?'20':'6');ring.setAttribute('stroke-width',dp.premium?'10':'3');
    }
    if(PHOTO[v.photo].premium){
      [token,token2,...$$('[data-particle]'),...$$('[data-particle2]')].forEach((n,i)=>{n.setAttribute('r',i<2?'15':'10');n.setAttribute('stroke-width','3.5')});flow.setAttribute('stroke-width','11');flow2.setAttribute('stroke-width','11');}
    if(v.motion==='chew'||v.motion==='mix'){
      // Visible progressive fragmentation, with particles following the illustrated path.
      $$('[data-particle]').forEach((n,i)=>{n.setAttribute('r',String(Math.max(3,7-t*(3+i*.3))));});
      token.setAttribute('r',String(11-t*4));
    } else if(!PHOTO[v.photo].premium) {$$('[data-particle]').forEach(n=>n.setAttribute('r','6.5'));token.setAttribute('r','9');}
  }
  function setPartStates(s){
    const v=visualSpec(id,mode,index), p=PHOTO[v.photo], detail=id==='7.11'?DIGEST_DETAIL[index]:null, narrow=matchMedia('(max-width:760px)').matches;
    const pic=$('[data-art-image]'), base=p.box, dual=isWideClassroom(), box=zoom&&!detail&&v.focus&&!dual?v.focus:base;
    if(pic.dataset.file!==p.file){pic.setAttribute('href',imageAsset(p.file));pic.dataset.file=p.file;}
    pic.setAttribute('width',p.w);pic.setAttribute('height',p.h);
    svg.setAttribute('viewBox',box.join(' '));svg.style.setProperty('--model-ratio',String(box[2]/box[3]));svg.classList.toggle('bs-premium-art',!!p.premium);
    const clip=$('[data-art-clip]');['x','y','width','height'].forEach((k,i)=>clip.setAttribute(k,base[i]));
    const labels=$('[data-premium-labels]');labels.innerHTML=p.premium&&(!zoom||dual)?premiumLabels(v.photo,s.target):'';
    if(urinaryFocus){const focus=v.focus||base;urinaryFocus.setAttribute('viewBox',focus.join(' '));urinaryFocus.style.setProperty('--focus-ratio',String(focus[2]/focus[3]));urinaryFocus.setAttribute('aria-label',s.title+' yakın görünümü');$('[data-urinary-focus-title]').textContent=['Böbrekler','Böbreklerde idrar oluşumu','İdrar boruları','İdrar kesesi','İdrar kanalı'][index]+' · Yakın görünüm';$('.bs-artwork').classList.toggle('bs-urinary-focus-only',dual&&zoom);$('.bs-artwork').classList.toggle('bs-urinary-dual',dual);}
    if(id==='7.14'){const r=$('[data-bladder-shade]');r.setAttribute('x','308');r.setAttribute('y','1078');r.setAttribute('width','360');r.setAttribute('height','315');const l=$('[data-liquid]');l.setAttribute('x','308');l.setAttribute('width','360');$('[data-bladder-clip]').setAttribute('d','M322 1180 C338 1112 411 1091 488 1093 C566 1093 638 1112 654 1180 C676 1252 600 1337 530 1366 Q488 1385 450 1366 C374 1333 300 1251 322 1180Z');}
    svg.setAttribute('aria-label',cfg.title+' — '+s.title);
    $('[data-helper-mask]').setAttribute('visibility',v.photo==='helpers'&&!p.premium?'visible':'hidden');
    $('[data-legend]').innerHTML=v.motion==='secretion'?'<span><i style="--dot:#1a9e48"></i> Safra</span><span><i style="--dot:#e99a19"></i> Pankreas öz suyu</span>':v.motion==='gas'?'<span><i style="--dot:#dc3a35"></i> Oksijen: havadan kana</span><span><i style="--dot:#236bc0"></i> Karbon dioksit: kandan havaya</span>':v.motion==='filter'?'<span><i style="--dot:#facc15"></i> İdrarın yolu</span><span><i style="--dot:#2466ad"></i> Böbrekten dönen kan</span>':id==='7.13'&&(index===0||index===4)?'<span><i style="--dot:#199eae"></i> Diyaframın temsilî hareketi</span><span><i style="--dot:'+(index===0?'#22d3ee':'#fb923c')+'"></i> Havanın yönü</span>':id==='7.11'?'<span><i style="--dot:'+(mode==='protein'?'#e8755d':mode==='fat'?'#d8a627':'#f4a62a')+'"></i> '+esc(modes.find(m=>m.id===mode)?.label||'Örnek besin')+'</span>':legend[id];
    $('[data-bladder-motion]').setAttribute('visibility',id==='7.14'&&(index===3||index===4)?'visible':'hidden');
    $('[data-breath-motion]').setAttribute('visibility',id==='7.13'&&(index===0||index===4)?'visible':'hidden');
    const breathing=id==='7.13'&&v.photo==='respiratory'&&(index===0||index===4);$('[data-resp-image]').setAttribute('visibility',breathing?'visible':'hidden');if(breathing){const uri=imageAsset(p.file);$('[data-resp-top]').setAttribute('href',uri);$$('[data-resp-part]').forEach(n=>n.setAttribute('href',uri));}
    const loop=$('[data-circulation-loop]');loop.setAttribute('visibility',id==='7.12'?'visible':'hidden');if(id==='7.12'){const flowA=CIRC_VIS[mode][0].path,flowB=CIRC_VIS[mode][2].path;const a=$('[data-circ-a]'),b=$('[data-circ-b]');a.setAttribute('d',flowA);b.setAttribute('d',flowB);a.setAttribute('stroke',mode==='small'?'#448dd9':'#ee6b77');b.setAttribute('stroke',mode==='small'?'#ee6b77':'#448dd9');a.setAttribute('opacity',index===0?'.85':'.35');b.setAttribute('opacity',index===2?'.85':'.35');}
    if(id==='7.11'){const d=DIGEST_DETAIL[index], holder=$('.bs-detail-art'), area=$('.bs-artwork');holder.hidden=!d;area.classList.toggle('bs-has-detail',!!d);area.classList.toggle('bs-detail-only',!!d&&zoom&&!narrow);area.classList.toggle('bs-map-only',!!d&&zoom&&narrow);if(d){const dp=PHOTO[d.photo],pic=$('[data-detail-image]');pic.setAttribute('href',imageAsset(dp.file));pic.setAttribute('width',dp.w);pic.setAttribute('height',dp.h);$('.bs-detail-svg').setAttribute('viewBox',d.box.join(' '));const dc=$('[data-detail-clip]');['x','y','width','height'].forEach((k,i)=>dc.setAttribute(k,d.box[i]));}}
    svg.classList.toggle('bs-zoomed',zoom&&!detail&&!!v.focus);
    const z=$('[data-action="zoom"]');z.disabled=!detail&&!v.focus;z.setAttribute('aria-pressed',String(zoom&&(!!detail||!!v.focus)));z.textContent=dual?(zoom?'İki görünüm':'Detayı büyüt'):detail?(narrow?(zoom?'Detaya dön':'Genel konum'):(zoom?'Haritayı aç':'Detayı büyüt')):(zoom&&v.focus?'Genel görünüm':'Yakın görünüm');
    $('[data-model-title]').textContent=id==='7.14'&&(index===3||index===4)?s.title+' · Temsilî doluluk':s.title;
  }
  function renderSteps(){
    $('[data-steps]').innerHTML=steps.map((s,i)=>`<button type="button" class="bs-step-chip ${completed.has(i)?'is-done':''}" data-index="${i}" aria-label="${esc(s.title)}" aria-current="${i===index?'step':'false'}"><span>${i+1}</span><span class="bs-step-full">${esc(s.title)}</span>${id==='7.14'?'<span class="bs-step-short" aria-hidden="true">'+esc(['Böbreklere kan','İdrar oluşumu','İdrar boruları','İdrar kesesi','İdrar kanalı'][i])+'</span>':''}</button>`).join('');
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
    $$('[data-action="record"]').forEach(b=>b.textContent=records.some(r=>r.mode===mode&&r.index===index)?'✓ Gözlemi güncelle':'✓ Bu gözlemi kaydet');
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
    if(id==='7.14')$('[data-classroom-caption]').textContent=s.observation;
    $('[data-trends]').innerHTML=s.oxygen?`<div><span>Oksijen oranı</span><strong>${esc(s.oxygen)}</strong></div><div><span>Karbon dioksit oranı</span><strong>${esc(s.co2)}</strong></div>`:s.breath?`<div><span>Diyafram</span><strong>${s.breath==='in'?'Kasılır, düzleşir':'Gevşer, kubbeleşir'}</strong></div><div><span>Akciğerlerin hacmi</span><strong>${s.breath==='in'?'Artmış':'Azalıyor'}</strong></div>`:'';
    $('[data-trends]').hidden=!s.oxygen&&!s.breath;
    $('[data-action="prev"]').disabled=index===0;
    $('[data-action="next"]').disabled=index===steps.length-1;
    if(shouldRenderChips) renderSteps();
    else $$('[data-index]').forEach(b=>{b.setAttribute('aria-current',Number(b.dataset.index)===index?'step':'false');b.classList.toggle('is-done',completed.has(Number(b.dataset.index)))});
    setPartStates(s);
    drawToken(reduced?.6:progress);
    const existing=records.find(r=>r.mode===mode&&r.index===index);
    note.value=existing?.note||'';
    status.textContent='';$('[data-quick-status]').textContent='';
    renderJournal();
  }
  function tick(now){
    if(!running||disposed)return;
    if(start===null)start=now-progress*duration;
    progress=Math.min(1,(now-start)/duration);
    drawToken(reduced?.6:progress);
    if(progress>=1){
      completed.add(index);renderSteps();
      if(!autoRun||index>=steps.length-1){autoRun=false;stop();$('[data-quick-status]').textContent=index>=steps.length-1?'Model tamamlandı.':'Aşama tamamlandı.';return;}
      index++;zoom=false;progress=0;start=now; renderStage();
    }
    raf=requestAnimationFrame(tick);
  }
  function play(){
    if(running){stop();return;}
    if(progress>=.99){progress=0;renderStage();}
    running=true;start=null;
    const b=$('[data-action="play"]');b.textContent='❚❚ Duraklat';b.setAttribute('aria-pressed','true');
    raf=requestAnimationFrame(tick);
  }
  function jump(i){
    autoRun=false;stop();zoom=false;index=Math.max(0,Math.min(steps.length-1,Number(i)));progress=id==='7.14'?0:.72;renderStage();
  }
  function reset(){
    if(disposed)return;autoRun=false;stop();completed.clear();zoom=false;mode=initialMode;steps=cfg.steps(mode);index=0;progress=id==='7.14'?0:.52;records=[];renderStage(true);
    status.textContent='Model ve gözlem defteri sıfırlandı.'; reportProgress();
  }
  function record(){
    if(disposed)return;
    stop();
    const s=steps[index], r={id,mode,index,stage:s.title,modeLabel:modes.find(m=>m.id===mode)?.label||'',observation:s.observation,note:note.value.trim()};
    const old=records.findIndex(x=>x.mode===mode&&x.index===index);
    if(old>=0)records[old]=r;else records.push(r);
    renderJournal();status.textContent='Gözlem defterine kaydedildi.';$('[data-quick-status]').textContent='Gözlem kaydedildi.';
    if(typeof options.onObservation==='function') options.onObservation({...r});
    reportProgress();
  }
  function onClick(event){
    const b=event.target.closest('button');
    if(!b||!wrap.contains(b)||b.disabled)return;
    if(b.dataset.view){
      stop();$$('[data-view]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
      $$('[data-view-panel]').forEach(v=>v.hidden=v.dataset.viewPanel!==b.dataset.view);return;
    }
    if(b.dataset.mode){
      if(b.dataset.mode===mode)return;
      stop();zoom=false;mode=b.dataset.mode;steps=cfg.steps(mode);index=0;progress=.52;renderStage(true);return;
    }
    if(b.dataset.index!==undefined){jump(b.dataset.index);return;}
    switch(b.dataset.action){
      case 'prev':jump(index-1);break;
      case 'next':jump(index+1);break;
      case 'play':play();break;
      case 'whole':autoRun=false;stop();completed.clear();index=0;progress=0;zoom=false;autoRun=true;renderStage();play();break;
      case 'reset':reset();break;
      case 'record':record();break;
      case 'zoom':zoom=!zoom;setPartStates(steps[index]);drawToken(progress);break;
    }
  }
  function onHidden(){if(document.hidden)stop();}
  function onResize(){if(!disposed){setPartStates(steps[index]);drawToken(progress);}}
  wrap.addEventListener('click',onClick);
  document.addEventListener('visibilitychange',onHidden);window.addEventListener('resize',onResize);
  if(id==='7.14'){const lv=wrap.closest('#lab-view');if(lv){classroomObserver=new MutationObserver(()=>{if(!disposed){zoom=false;setPartStates(steps[index]);drawToken(progress);}});classroomObserver.observe(lv,{attributes:true,attributeFilter:['class']});}}
  function dispose(){
    if(disposed)return;stop();disposed=true;wrap.removeEventListener('click',onClick);document.removeEventListener('visibilitychange',onHidden);window.removeEventListener('resize',onResize);classroomObserver?.disconnect();wrap.remove();
  }
  renderStage(true);
  return {reset,dispose,record,getProgress};
}
