/**
 * FenUp X R40 · Sindirim sistemi, FB.7.3.1
 * TYMM https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430
 * MEB 7. sınıf Fen Bilimleri, 1. Kitap, s. 91–95.
 * Physiology is a classroom representation, not quantitative kinetics.
 */
const SOURCE='https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430';
const ASSETS=new URL('./lab-digest-assets/',import.meta.url);
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(x)=>{x=clamp(x);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;
const MODES=[
 {id:'meal',name:'Karışık öğün',sub:'Üç besin grubu birlikte'},
 {id:'carb',name:'Karbonhidrat',sub:'Ekmek örneği'},
 {id:'protein',name:'Protein',sub:'Yumurta örneği'},
 {id:'fat',name:'Yağ',sub:'Bitkisel yağ örneği'}
];
const NUTRIENTS={
 carb:{name:'Karbonhidrat',color:'#bd791a',fill:'#f5d68b',start:0,label:'Ağız'},
 protein:{name:'Protein',color:'#9f6a40',fill:'#f5e7cf',start:3,label:'Mide'},
 fat:{name:'Yağ',color:'#b17911',fill:'#fcd45c',start:5,label:'İnce bağırsak'}
};
const STAGES=[
 {id:'mouth',title:'Ağız',action:'Çiğneme',caption:'Dişler besini çiğneyip tükürükle karıştırır. Tükürükteki enzimler karbonhidratların kimyasal sindirimini başlatır.',observation:'Ağızda çiğneme fiziksel sindirime, tükürük karbonhidratların kimyasal sindirimine katkı sağlar.',duration:15},
 {id:'pharynx',title:'Yutak',action:'Yutma',caption:'Yutulan besin yemek borusuna yönelir; yutakta sindirim gerçekleşmez.',observation:'Yutak, besinin iletilmesine yardım eder.',duration:9},
 {id:'esophagus',title:'Yemek borusu',action:'Kas hareketiyle iletim',caption:'Yemek borusunun kasları kasılıp gevşeyerek besini mideye taşır. Burada sindirim gerçekleşmez.',observation:'Kas hareketiyle besin mideye taşınır.',duration:12},
 {id:'stomach',title:'Mide',action:'Karıştırma',caption:'Mide kasları lokmayı küçük parçalara ayırıp mide öz suyuyla karıştırır. Proteinlerin kimyasal sindirimi burada başlar.',observation:'Mide kaslarının karıştırması fiziksel sindirime katkı sağlar; proteinlerin kimyasal sindirimi burada başlar.',duration:16},
 {id:'helpers',title:'Sindirim yardımcıları',action:'Salgıların ince bağırsağa gelişi',caption:'Karaciğerde üretilen safra safra kesesinde toplanır ve ince bağırsağa ulaşır. Safra sindirim enzimi içermez ve yalnızca yağların fiziksel sindirimine yardım eder. Pankreas öz suyu besinlerin kimyasal sindirimine yardım eder. Besin bu organlardan geçmez.',observation:'Karaciğer ve pankreas salgıları ayrı yollarla ince bağırsağa iletilir.',duration:23},
 {id:'small',title:'İnce bağırsak',action:'Sindirim ve emilim',caption:'Pankreas öz suyu karbonhidrat, protein ve yağların kimyasal sindirimine yardımcı olur. Sindirim ince bağırsakta tamamlanır; besinler emilir.',observation:'Sindirim ince bağırsakta tamamlanır; emilim gerçekleşir.',duration:18},
 {id:'large',title:'Kalın bağırsak',action:'Kalan suyun emilimi',caption:'Sindirilmeyen artıklar bir süre kalın bağırsakta kalır. Kalan suyun, bazı mineral ve vitaminlerin emilimi burada gerçekleşir; artıklar anüse iletilir.',observation:'Kalın bağırsakta kalan su, bazı mineraller ve vitaminler bağırsak duvarından emilir; sindirilmeyen artık anüse ilerler.',duration:17},
 {id:'exit',title:'Anüs',action:'Sindirim artıklarının uzaklaştırılması',caption:'Sindirilmeyen besin artıkları anüs yoluyla vücuttan uzaklaştırılır.',observation:'Sindirim artıkları anüs yoluyla uzaklaştırılır.',duration:8}
];
const selected=mode=>mode==='meal'?['carb','protein','fat']:[mode];
const hasFat=mode=>selected(mode).includes('fat');
const BILE_ZOOM_START=.62;
const COLON_ZOOM_START=.62;
const colonProgress=t=>t<COLON_ZOOM_START?smooth(t/COLON_ZOOM_START)*.74:.74+smooth((t-COLON_ZOOM_START)/(1-COLON_ZOOM_START))*.26;
const isBileZoom=(mode,index,t)=>index===4&&hasFat(mode)&&t>=BILE_ZOOM_START;
const helperProgress=(mode,t)=>hasFat(mode)?clamp(t/BILE_ZOOM_START):t;
function chemicalStatus(id,stage,t){
 const start=NUTRIENTS[id].start;
 // The enlarged physical demonstration never marks bile as starting chemical digestion.
 if(id==='fat'&&stage===4&&t>=BILE_ZOOM_START)return 'Safra başlatmaz';
 if(id==='fat'&&stage===5&&t<.47)return 'Başladı (tamamlanmadı)';
 if(stage<start||stage===start&&t<(stage===3?.39:.35))return 'Henüz başlamadı';
 if(stage>=5&&(stage>5||t>=.47))return 'Tamamlandı';
 if(stage===start)return 'Başladı';
 return 'Başladı (tamamlanmadı)';
}
function makePath(points){
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 const total=lengths[lengths.length-1];
 return {points,lengths,total,at(t){let d=clamp(t)*total,i=1;while(i<lengths.length-1&&lengths[i]<d)i++;const f=(d-lengths[i-1])/(lengths[i]-lengths[i-1]||1);return [lerp(points[i-1][0],points[i][0],f),lerp(points[i-1][1],points[i][1],f)];}};
}
const P={
 pharynx:makePath([[710,418],[850,422],[960,454],[1050,485],[1110,560],[1120,640],[1140,740],[1155,910]]),
 bileStore:makePath([[587,295],[579,344],[553,402],[538,463],[505,482],[460,465],[416,438],[385,440],[350,473]]),
 liver:makePath([[350,473],[385,440],[416,438],[460,465],[505,482],[538,501],[537,541],[550,631],[553,704],[538,771],[519,805]]),
 pancreas:makePath([[1250,692],[1163,695],[1100,711],[1008,710],[930,727],[856,721],[780,706],[697,742],[648,759],[594,759],[550,781],[525,828]]),
 foodDuodenum:makePath([[1110,408],[945,505],[795,480],[716,500],[615,553],[547,630],[492,703],[481,772],[510,865],[600,912],[700,923],[830,942]]),
 stomach:makePath([[805,155],[811,280],[847,360],[986,405],[1080,486],[1090,620],[1026,745],[876,802],[730,791],[600,761],[535,742]])
};
// Coordinates on the existing labelled whole-body illustration. Food is never
// routed through the liver or pancreas: during stage 5 it remains in the bowel.
const OVERVIEW_PATHS=[
 makePath([[749,146],[762,149],[770,157],[782,172]]),
 makePath([[782,172],[795,180],[803,192],[807,212]]),
 makePath([[807,212],[811,250],[812,298],[814,345],[816,382],[821,420],[830,455],[845,486]]),
 makePath([[845,486],[859,505],[862,531],[846,554],[824,571],[800,577],[774,575],[756,580],[745,598]]),
 makePath([[745,598],[746,611],[745,631],[750,650]]),
 makePath([[750,650],[766,665],[792,669],[815,675],[829,691],[812,711],[784,716],[768,732],[778,750],[803,758],[827,773],[815,791],[789,802],[764,807],[738,795],[726,778],[714,765]]),
 makePath([[714,765],[695,759],[687,737],[685,700],[685,668],[690,635],[706,615],[745,621],[786,624],[827,623],[861,615],[883,611],[890,638],[889,678],[888,719],[880,754],[867,780],[841,799],[814,807],[794,824],[784,842]]),
 makePath([[784,842],[785,857],[786,873],[786,893],[786,911]])
];
function loadImage(name){return new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Görsel yüklenemedi: '+name));i.src=new URL(name+'.webp',ASSETS).href})}
const W=960,H=600;
function ellipse(ctx,x,y,rx,ry,fill,stroke=null,width=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}}
function roundedRect(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else{ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y)}}
function tag(ctx,x,y,text,side='left',anchor=null){
 ctx.save();ctx.font='700 31px Arial,sans-serif';const tw=ctx.measureText(text).width;
 const tx=side==='right'?x-tw-28:x,top=y-29,bottom=y+13;
 if(anchor){ctx.strokeStyle='#345363';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(anchor[0],anchor[1]);ctx.lineTo(side==='right'?tx:tx+tw+28,y-7);ctx.stroke();ellipse(ctx,anchor[0],anchor[1],4,4,'#1a6274','#fff',1.6)}
 roundedRect(ctx,tx,top,tw+28,bottom-top,10);ctx.fillStyle='rgba(255,255,255,.97)';ctx.fill();ctx.strokeStyle='#b2c4ca';ctx.lineWidth=1.4;ctx.stroke();ctx.fillStyle='#16384a';ctx.fillText(text,tx+14,y+4);
 ctx.restore();
}
function frame(ctx,img,box,draw,options={}){
 const [sx,sy,sw,sh]=box, pad=options.pad??22;
 const scale=Math.min((W-pad*2)/sw,(H-pad*2)/sh), dx=(W-sw*scale)/2,dy=(H-sh*scale)/2;
 ctx.save();ctx.translate(dx,dy);ctx.scale(scale,scale);ctx.translate(-sx,-sy);ctx.beginPath();ctx.rect(sx,sy,sw,sh);ctx.clip();
 if(draw)draw(ctx);else ctx.drawImage(img,0,0);
 ctx.restore();return {scale,dx,dy,sx,sy,sw,sh,toCanvas(x,y){return [dx+(x-sx)*scale,dy+(y-sy)*scale]}};
}
function drawSprite(ctx,image,kind,x,y,size,rotation=0,opacity=1){
 const atlas=image?.sprites;
 ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=opacity;
 if(atlas&&atlas.width){
  let q=kind==='carb'?0:kind==='protein'?1:kind==='fat'?2:3, sw=atlas.width/2,sh=atlas.height/2;
  ctx.drawImage(atlas,(q%2)*sw,Math.floor(q/2)*sh,sw,sh,-size/2,-size/2,size,size);
 }else if(image?.bolus){
  const bolus=image.bolus;ctx.beginPath();
  ctx.moveTo(-size*.40,-size*.05);ctx.bezierCurveTo(-size*.45,-size*.45,size*.1,-size*.5,size*.36,-size*.28);ctx.bezierCurveTo(size*.56,-size*.01,size*.25,size*.48,-size*.10,size*.44);ctx.bezierCurveTo(-size*.40,size*.38,-size*.52,size*.12,-size*.40,-size*.05);ctx.clip();
  if(kind==='fat')ctx.filter='sepia(.9) saturate(2.6)';else if(kind==='carb')ctx.filter='sepia(.58) saturate(1.55)';else if(kind==='protein')ctx.filter='saturate(.5) brightness(1.10)';
  ctx.drawImage(bolus,414,648,174,205,-size/2,-size/2,size,size);
 }else ellipse(ctx,0,0,size*.38,size*.32,NUTRIENTS[kind]?.fill||'#e7c693','#966a43',1.2);
 ctx.restore();
}
function foodGroup(ctx,imgs,mode,x,y,sz,breakup=0,phase=0){
 const types=selected(mode);
 types.forEach((kind,j)=>{const count=kind==='fat'?1:1+Math.floor(breakup*4);for(let i=0;i<count;i++){
  const angle=(i*2.39996+j*1.7+phase*.25),r=(count===1?0:Math.sqrt(i)*sz*.17);
  const dx=Math.cos(angle)*r+(j-(types.length-1)/2)*sz*.46,dy=Math.sin(angle)*r;
  drawSprite(ctx,imgs,kind,x+dx,y+dy,sz/Math.sqrt(count)*(types.length===3?.77:1),angle*.27);
 }});
}
// A cohesive wet food cluster retains its constituent colors and textures as it travels.
// This is a symbolic food sample, not a representation of microscopic composition.
function drawBolus(ctx,imgs,mode,x,y,size,angle=0,opacity=1){
 const types=selected(mode);ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=opacity;
 if(mode==='fat'){drawSprite(ctx,imgs,'fat',0,0,size*.91);ctx.restore();return;}
 const base=mode==='meal'?.31:.18;
 drawSprite(ctx,imgs,'bolus',0,0,size,.08,base);
 const positions=mode==='meal'?[[-.19,-.12,'carb'],[.18,-.11,'protein'],[0,.21,'fat'],[-.23,.14,'carb'],[.22,.14,'protein']]:[[-.20,-.13,mode],[.17,-.17,mode],[.02,.04,mode],[-.17,.21,mode],[.18,.18,mode]];
 positions.forEach(([dx,dy,k],i)=>drawSprite(ctx,imgs,k,dx*size,dy*size,size*(k==='fat'?.39:.57),.3*i));
 ctx.restore();
}
function flow(ctx,path,t,col,width,trail=.25){
 // Flowing liquid rather than line of dots: progressively revealed volume with
 // continuous fading bright head, physically constrained to visible duct.
 const end=clamp(t),start=Math.max(0,end-trail);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col;ctx.lineWidth=width;
 if(end>0){ctx.beginPath();let p=path.at(0);ctx.moveTo(...p);for(let a=.01;a<end;a+=.01)ctx.lineTo(...path.at(a));ctx.lineTo(...path.at(end));ctx.globalAlpha=.36;ctx.stroke()}
 if(end>0){ctx.globalAlpha=.91;ctx.beginPath();ctx.moveTo(...path.at(start));for(let a=start+.008;a<end;a+=.008)ctx.lineTo(...path.at(a));ctx.lineTo(...path.at(end));ctx.stroke();const p=path.at(end);ellipse(ctx,p[0],p[1],width*.56,width*.48,col,'rgba(255,255,255,.7)',2)}
 ctx.restore();
}
const nutrientAction=(mode,index,t)=>{
 const out=[];
 for(const k of selected(mode)){
  const state=chemicalStatus(k,index,t);out.push({name:NUTRIENTS[k].name,state});
 }
 return out;
};
// Rendering is driven by source raster textures. Each scene has independent
// animation physics and a source-coordinate transform, not a generic dot path.
const jawCache=new WeakMap();
function drawJaw(ctx,img,close){
 // Cache a smooth inverse raster deformation at each closure level instead
 // of tiled image strips (which would create seams in the lower jaw).
 const level=Math.round(close/9)*9;if(level===0){ctx.drawImage(img,0,0);return;}
 let cache=jawCache.get(img);
 if(!cache){const src=document.createElement('canvas');src.width=896;src.height=Math.round(img.height*896/img.width);
  const c=src.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,src.width,src.height);
  cache={w:src.width,h:src.height,source:c.getImageData(0,0,src.width,src.height).data,frames:new Map()};jawCache.set(img,cache);}
 let frame=cache.frames.get(level);
 if(!frame){
  const {w,h,source}=cache,ratio=img.height/h;
  frame=document.createElement('canvas');frame.width=w;frame.height=h;
  const c=frame.getContext('2d'),out=c.createImageData(w,h),dst=out.data,map=new Float32Array(h);
  for(let x=0;x<w;x++){
   const weight=1-smooth((x*img.width/w-720)/690);
   for(let sy=0;sy<h;sy++){const yy=sy*ratio;map[sy]=(yy-level*weight*smooth((yy-377)/280)*(1-smooth((yy-875)/149)))/ratio;}
   let sy=0;for(let y=0;y<h;y++){
    while(sy<h-2&&map[sy+1]<y)sy++;
    const f=clamp((y-map[sy])/(map[sy+1]-map[sy]||1)),a=(sy*w+x)*4,b=((sy+1)*w+x)*4,k=(y*w+x)*4;
    for(let ch=0;ch<4;ch++)dst[k+ch]=source[a+ch]+(source[b+ch]-source[a+ch])*f;
   }
  }
  c.putImageData(out,0,0);cache.frames.set(level,frame);
 }
 ctx.drawImage(frame,0,0,img.width,img.height);
}
function warpTube(ctx,img,centerY,amount){
 const step=13,w=img.width,h=img.height,center=500;
 for(let y=0;y<h;y+=step){
  const hh=Math.min(step,h-y),g=Math.exp(-Math.pow((y-centerY)/92,2)),s=1-amount*g;
  ctx.drawImage(img,0,y,w,hh,center-center*s,y,w*s,hh+1);
 }
}
function warpStomach(ctx,img,t){
 const w=img.width,h=img.height,cyc=t*Math.PI*8,step=15;
 for(let y=0;y<h;y+=step){
  const hh=Math.min(step,h-y),local=smooth((y-245)/230)*(1-smooth((y-830)/180));
  const s=1-.055*local*(.5+.5*Math.sin(cyc-y*.014));
  ctx.drawImage(img,0,y,w,hh,850-850*s,y,w*s,hh+1);
 }
}

// Fluid colors are illustrative, not the actual colors of digestive secretions.
function liquidDrop(c,x,y,r,color,opacity=1){
 c.save();c.globalAlpha=opacity;const g=c.createRadialGradient(x-r*.32,y-r*.4,r*.08,x,y,r);
 g.addColorStop(0,'#fff');g.addColorStop(.26,color);g.addColorStop(1,'rgba(130,190,215,.08)');
 ellipse(c,x,y,r*.67,r,g,'rgba(255,255,255,.55)',1.3);c.restore();
}
function shapedFood(c,imgs,kind,x,y,size,squash,angle=0,opacity=1){
 c.save();c.translate(x,y);c.scale(1+.12*(1-squash),squash);drawSprite(c,imgs,kind,0,0,size,angle,opacity);c.restore();
}
function gland(c,x,y){
 // Schematic highlighted salivary gland below the tongue; the underlying
 // sagittal atlas is not a detailed gland dissection.
 c.save();for(let i=0;i<17;i++){let a=i*2.39996,r=14+Math.sqrt(i)*14,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.48;
 const g=c.createRadialGradient(xx-6,yy-6,2,xx,yy,21);g.addColorStop(0,'#ffe9c6');g.addColorStop(.55,'#d9a276');g.addColorStop(1,'#925641');ellipse(c,xx,yy,21,15,g,'#a56c50',1.4)}c.restore();
}
// A miniature symbolic reaction strip separates chemical breakdown from
// large visible food fragments. These are not molecular structures.
function breakdownStrip(c,x,y,kind,t,w=285){
 c.save();c.font='700 25px Arial';c.textAlign='center';
 const col={carb:'#ce8f23',protein:'#9e705b',fat:'#d8ad25'}[kind];
 for(let j=0;j<5;j++){let xx=x+(j-2)*(18+38*smooth(t)), yy=y+Math.sin(j*2.1)*7*smooth(t);
 if(j<4 && t<.72){c.strokeStyle=col;c.globalAlpha=1-smooth(t/.72);c.lineWidth=4;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+18+38*smooth(t),y+Math.sin((j+1)*2.1)*7*smooth(t));c.stroke();c.globalAlpha=1}
 ellipse(c,xx,yy,9,9,col,'#fff',2)}
 c.restore();
}
function mouthScene(ctx,imgs,mode,t,debug){
 const movement=clamp(t/.86),cycles=5,phase=movement*cycles,beat=.5-.5*Math.cos(phase*Math.PI*2);
 const close=178*beat*(1-smooth((t-.83)/.10)),bite=Math.min(5,Math.floor(phase+.48)),breakLevel=bite/5;
 const img=imgs['new-mouth'],types=selected(mode),bolusT=smooth((t-.81)/.19);
 const x=lerp(465,745,bolusT),y=lerp(514-close*.50,510,bolusT);
 const f=frame(ctx,img,[0,90,1480,840],c=>{
  drawJaw(c,img,close);
  const glandY=785-close*.70,duct=makePath([[975,glandY],[904,glandY-8],[850,glandY-37],[770,655-close*.55],[710,590-close*.46],[625,550-close*.46],[x,y]]);
  gland(c,975,glandY);
  const wet=smooth((t-.08)/.23);
  // Transparent blue liquid follows a schematic duct to the mouth floor,
  // then wets food. Actual glands are not colored blue.
  if(wet>0){flow(c,duct,wet,'rgba(122,222,244,.9)',11,.25);
   for(let k=0;k<5;k++){const q=clamp(wet-k*.13),[xx,yy]=duct.at(q);liquidDrop(c,xx,yy,11,'#b5e7f2',.90)}}
  if(bolusT<.98){
   types.forEach((kind,j)=>{
    const n=kind==='fat'?1:1+bite,spread=bite*(11+9*(1-beat)),offset=(j-(types.length-1)/2)*100;
    for(let i=0;i<n;i++){const a=i*2.39996+j*2,xx=x+offset+Math.cos(a)*spread*Math.sqrt(i/n)*(1-bolusT),yy=y+Math.sin(a)*spread*.44;
     const size=(kind==='fat'?150:250)/Math.sqrt(n)*(types.length===3?.68:1);
     shapedFood(c,imgs,kind,xx,yy,size,Math.max(.28,1-close/240),a*.12,1-bolusT);}
   });
  }
  if(bolusT>0)drawBolus(c,imgs,mode,x,y,155,0,bolusT);
  if(wet>.72){for(let k=0;k<5;k++){const a=k*1.26+t*12;liquidDrop(c,x+Math.cos(a)*49,y+Math.sin(a)*25,7,'#bbf2ff',.95*(1-bolusT));}}
 },{pad:12});
 tag(ctx,22,35,'Dişler','left',f.toCanvas(420,355));
 if(t>.08)tag(ctx,W-20,H-30,'Tükürük bezi','right',f.toCanvas(975,785-close*.70));
 debug.jaw=close.toFixed(2);debug.fragments=String(types.reduce((n,k)=>n+(k==='fat'?1:1+bite),0));debug.chewingCycles=bite;debug.saliva=String(t>.08);debug.salivaContact=String(t>.31);debug.bolus=bolusT.toFixed(3);debug.carbohydrateChemical=String(types.includes('carb')&&t>.35);
}

function pharynxScene(ctx,imgs,mode,t,debug){
 const img=imgs['new-mouth'],path=makePath([[680,510],[830,489],[1030,492],[1170,520],[1240,605],[1278,750],[1284,850]]);
 const [x,y]=path.at(smooth(t));const f=frame(ctx,img,[575,185,955,839],c=>{
  c.drawImage(img,0,0);drawBolus(c,imgs,mode,x,y,113,-t*.14);
 },{pad:16});const a=f.toCanvas(1290,640);tag(ctx,W-25,40,'Yutak','right',a);debug.bolusY=y.toFixed(2);
}
function esophagusScene(ctx,imgs,mode,t,debug){
 const img=imgs.esophagus,y=lerp(415,1185,smooth(t)),waveY=y-120,amount=.16+.08*(.5+.5*Math.sin(t*Math.PI*6));
 const f=frame(ctx,img,[220,300,575,970],c=>{
  warpTube(c,img,waveY,amount);
  drawBolus(c,imgs,mode,500,y,142*(.94+.06*Math.cos(t*7)),t*.12);
 },{pad:10});
 const p=f.toCanvas(500+(620-500)*(1-amount),waveY),p2=f.toCanvas(500,y);
 tag(ctx,24,64,'Kasların hareketi','left',p);
 tag(ctx,W-20,H-52,'Besin lokması','right',p2);
 debug.bolusY=y.toFixed(2);debug.waveY=waveY.toFixed(2);debug.contraction=amount.toFixed(3);
}

function stomachScene(ctx,imgs,mode,t,debug){
 const img=imgs.stomach,entry=smooth(t/.24),[ex,ey]=P.stomach.at(entry*.65),mix=smooth((t-.24)/.60),theta=t*Math.PI*7,types=selected(mode);
 const juice=smooth((t-.26)/.27),exit=smooth((t-.82)/.18);
 const f=frame(ctx,img,[235,0,1120,1024],c=>{
  warpStomach(c,img,t);
  // Secreted juice travels from the inner stomach wall to the food pool.
  const paths=[makePath([[879,390],[906,475],[925,554],[935,653],[930,751]]),makePath([[1120,444],[1110,555],[1075,638],[1020,713],[980,755]]),makePath([[797,574],[825,650],[872,737]])];
  if(juice>0){paths.forEach((p,j)=>{flow(c,p,juice,'rgba(177,145,237,.86)',12,.22);for(let k=0;k<3;k++){const [xx,yy]=p.at(clamp(juice-(k+j)*.12));liquidDrop(c,xx,yy,14,'#d8baf9',.92)}});}
  if(t<.24){drawBolus(c,imgs,mode,ex,ey,155,theta*.1)}
  else{
   const n=4+Math.floor(mix*9);
   for(let j=0;j<types.length;j++)for(let i=0;i<(types[j]==='fat'?1:n);i++){
    const a=theta*.75+i*2.39996+j*1.8,r=92+27*Math.sin(i*3.21),sp=types.length===3?.8:1;
    let x=870+Math.cos(a)*r+Math.sin(a*1.6)*28,y=755+Math.sin(a)*44+(j-(types.length-1)/2)*15;
    if(exit>0){const path=makePath([[x,y],[730,778],[600,765],[478,748],[405,764],[370,846],[351,950]]);[x,y]=path.at(clamp(exit-(i+j)*.018));}
    const sz=(types[j]==='fat'?92:190/Math.sqrt(n)*(types[j]==='protein'?1-.28*mix:1-.12*mix))*sp;
    drawSprite(c,imgs,types[j],x,y,Math.max(18,sz),a*.30);
   }
   if(juice>.60){for(let k=0;k<5;k++){const a=k*1.25+theta*.45;liquidDrop(c,870+Math.cos(a)*74,753+Math.sin(a)*32,11,'#d8baf9',.85*(1-exit));}}
  }
 },{pad:12});
 tag(ctx,W-24,52,'Mide','right',f.toCanvas(1130,540));
 if(juice>0)tag(ctx,24,115,'Mide öz suyu','left',f.toCanvas(910,530));
 
 debug.wallPhase=theta.toFixed(2);debug.mixing=mix.toFixed(3);debug.gastricJuice=juice.toFixed(3);debug.gastricContact=String(juice>.60);debug.proteinChemical=String(types.includes('protein')&&t>.39);debug.fragments=String(4+Math.floor(mix*9));debug.exitFragments=exit.toFixed(3);
}

// A dedicated enlarged, qualitative view of oil droplets in the small intestine.
// It is intentionally not an organ cross-section or a molecular/enzymatic diagram.
function bileZoom(ctx,imgs,u,debug){
 u=clamp(u);const q=smooth((u-.23)/.50),stream=smooth((u-.03)/.20);
 const fillCard=(x,y,w,h)=>{ctx.save();roundedRect(ctx,x,y,w,h,27);const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#f3faf9');g.addColorStop(1,'#d7eeeb');ctx.fillStyle=g;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#93c2b6';ctx.stroke();ctx.restore()};
 const label=(x,y,str,size=30,weight=750,col='#163e45')=>{ctx.save();ctx.textAlign='center';ctx.font=weight+' '+size+'px Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(str,x,y);ctx.restore()};
 const oil=(x,y,size,alpha=1)=>{if(size<5)return;ctx.save();ctx.shadowColor='rgba(106,74,16,.22)';ctx.shadowBlur=12;ctx.shadowOffsetY=5;drawSprite(ctx,imgs,'fat',x,y,size,0,alpha);ctx.restore()};
 ctx.fillStyle='#fcfaf6';ctx.fillRect(0,0,W,H);
 label(W/2,46,'İnce bağırsakta safranın etkisi',34,800);
 label(W/2,79,'Büyütülmüş temsili model',23,650,'#506a69');
 fillCard(22,108,394,390);fillCard(544,108,394,390);
 label(219,158,'Önce',32,800);
 label(741,158,'Safra ile',32,800);
 // Identical oil texture. The left reference is deliberately kept visible;
 // the right globule gradually separates into nine equal smaller droplets.
 oil(219,303,244);
 label(219,463,'Büyük yağ damlası',29);
 // One green arrow is a symbolic representation of bile reaching the fat.
 // Avoid any arrow resembling a bond or molecular reaction.
 const path=makePath([[431,303],[467,303],[510,303],[540,303]]);
 ctx.save();ctx.lineWidth=20;ctx.lineCap='round';ctx.strokeStyle='#a2d6be';ctx.beginPath();ctx.moveTo(433,303);ctx.lineTo(519,303);ctx.stroke();ctx.fillStyle='#a2d6be';ctx.beginPath();ctx.moveTo(518,278);ctx.lineTo(541,303);ctx.lineTo(518,328);ctx.closePath();ctx.fill();
 const tip=lerp(431,519,stream);if(stream>0){ctx.strokeStyle='#269b62';ctx.beginPath();ctx.moveTo(431,303);ctx.lineTo(tip,303);ctx.stroke();if(stream>.93){ctx.fillStyle='#269b62';ctx.beginPath();ctx.moveTo(518,278);ctx.lineTo(541,303);ctx.lineTo(518,328);ctx.closePath();ctx.fill();}}
 ctx.restore();label(480,267,'Safra',27,800,'#19774f');
 const big=244*Math.sqrt(1-q),small=244/3*Math.sqrt(q),spread=smooth(q);
 // Fluid reaching the oil is represented by a soft green wash, not a
 // biological stain or ingredient of the droplet.
 if(stream>0){ctx.save();ctx.globalAlpha=.10+.09*stream;const halo=ctx.createRadialGradient(741,303,15,741,303,190);halo.addColorStop(0,'#60ad88');halo.addColorStop(1,'rgba(65,175,124,0)');ellipse(ctx,741,303,188,179,halo);ctx.restore()}
 if(big>5)oil(741,303,big,1);
 const cells=[[0,0],[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
 for(let j=0;j<cells.length;j++){const [dx,dy]=cells[j],x=741+dx*104*spread,y=303+dy*91*spread;
  // The pieces expand smoothly while moving away from the shrinking drop.
  if(small>5)oil(x,y,small,Math.min(1,q*3+.18));
 }
 label(741,463,q<.08?'Yağ damlası':q<.98?'Damlacıklar ayrılıyor':'Küçük yağ damlacıkları',q<.98?28:28);
 ctx.save();roundedRect(ctx,57,526,W-114,53,18);ctx.fillStyle='#dcefe4';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#74ac89';ctx.stroke();ctx.restore();
 label(W/2,561,'Fiziksel sindirim • Yağın yapısı değişmez.',30,800,'#20533b');
 debug.zoom='bile-physical';debug.bilePhysical='true';debug.bileContact=String(stream>.93);debug.largeDiameter=big.toFixed(2);debug.smallDiameter=small.toFixed(2);debug.smallDroplets=small>5?9:0;debug.breakup=q.toFixed(3);debug.chemicalByBile='false';
}
function helpersScene(ctx,imgs,mode,t,debug){
 if(hasFat(mode)&&t>=BILE_ZOOM_START){bileZoom(ctx,imgs,(t-BILE_ZOOM_START)/(1-BILE_ZOOM_START),debug);return;}
 t=helperProgress(mode,t);debug.zoom='anatomy';debug.bilePhysical='false';
 const img=imgs.helpers,storage=smooth((t-.02)/.25),liquid=clamp((t-.28)/.50),pan=clamp((t-.19)/.65),contact=smooth((t-.82)/.18),foodT=smooth((t-.15)/.68);
 const foodPath=makePath([[507,652],[478,705],[486,758],[503,819],[533,869],[600,916]]);
 const [fx,fy]=foodPath.at(foodT);
 const f=frame(ctx,img,[0,0,1536,1024],c=>{
  c.drawImage(img,0,0);
  if(t>.12){const fade=smooth((t-.12)/.12);c.save();c.globalAlpha=fade;
   if(contact>.08&&selected(mode).includes('fat')){const n=1+Math.floor(contact*6);for(let i=0;i<n;i++){const a=i*2.39996;drawSprite(c,imgs,'fat',fx+Math.cos(a)*34*Math.sqrt(i/n),fy+Math.sin(a)*40*Math.sqrt(i/n),70/Math.sqrt(n),0)}
    const others=selected(mode).filter(k=>k!=='fat');for(let j=0;j<others.length;j++)drawSprite(c,imgs,others[j],fx+37+j*24,fy+23,42,j*.4);
   } else foodGroup(c,imgs,mode,fx,fy,96,.83,foodT*7);
   c.restore()}
  if(t<.32)flow(c,P.bileStore,storage,'#2ea650',12,.21);
  if(storage>.93&&t<.47)ellipse(c,350,473,17,13,'rgba(53,190,78,.73)');
  flow(c,P.liver,liquid,'#2ea650',12,.21);
  flow(c,P.pancreas,pan,'#ffdc5b',13,.23);
  if(t>.78){const mix1=makePath([[519,805],[511,857],[535,893],[fx,fy]]),mix2=makePath([[525,828],[536,879],[568,907],[fx,fy]]);flow(c,mix1,smooth((t-.78)/.22),'rgba(55,160,75,.70)',10,.48);flow(c,mix2,smooth((t-.84)/.16),'rgba(255,220,91,.78)',10,.48);}
  // At each outlet secretions reach the lumen; they do not carry food backwards.
  if(liquid>.97){const [x,y]=P.liver.at(1);const q=smooth((liquid-.97)/.03);ellipse(c,x-6*q,y+13*q,9,12,'rgba(43,157,69,.82)')}
  if(pan>.97){const [x,y]=P.pancreas.at(1);const q=smooth((pan-.97)/.03);ellipse(c,x-7*q,y+13*q,8,10,'rgba(255,227,147,.92)')}
 },{pad:58});
 tag(ctx,24,33,'Karaciğer','left',f.toCanvas(380,140));
 tag(ctx,W-24,33,'Mide','right',f.toCanvas(1240,240));
 tag(ctx,W-24,H-30,pan>.15?'Pankreas öz suyu':'Pankreas','right',f.toCanvas(1060,710));
 tag(ctx,24,H-30,'İnce bağırsak','left',f.toCanvas(448,847));
 // Safra/pankreas yolları canvasın dışındaki renk anahtarında açıklanır.
 // Pankreas etiketi midenin üstünde değil, alttaki boş açıklama şeridindedir.
 debug.bileStored=storage.toFixed(3);debug.bile=liquid.toFixed(3);debug.pancreatic=pan.toFixed(3);debug.contact=String(contact>.08);debug.bileFatOnly=String(contact>.08&&selected(mode).includes('fat'));
}
const SMALL_ROUTE=makePath([[883,309],[831,332],[747,338],[668,341],[625,374],[642,433],[704,469],[776,505],[807,551]]);
const COLON_ROUTE=makePath([[371,671],[344,613],[329,531],[326,435],[328,336],[341,235],[373,149],[423,112],[548,127],[665,154],[761,161],[865,151],[978,125],[1076,79],[1161,124],[1187,243],[1189,358],[1190,478],[1181,586],[1153,662],[1095,735],[1005,783],[918,797],[837,777],[795,794],[759,829]]);

function intestineRoute(ctx,imgs,mode,t,debug){
 const img=imgs.absorb,types=selected(mode),fragment=smooth((t-.25)/.65),x=lerp(245,1220,smooth(t)),liquid=smooth((t-.08)/.28);
 const f=frame(ctx,img,[0,70,1536,954],c=>{
  c.drawImage(img,0,0);
  // Both pancreatic secretion arriving with the food and intestinal juice
  // secreted at the interior surface contact the food during digestion.
  for(let j=0;j<5;j++){
   const surface=[[185,444],[460,373],[780,310],[1140,373],[1460,478]];const [sx,sy]=surface[j];
   const distance=Math.abs(sx-x),q=clamp(liquid-distance/1500);if(distance>320)continue;const p=makePath([[sx,sy],[sx+12,sy-35],[x+(j-2)*31,195]]);
   if(q>0){flow(c,p,q,'rgba(116,207,196,.85)',12,.30);const [xx,yy]=p.at(q);liquidDrop(c,xx,yy,12,'#a5f3de',.93);}
  }
  const p=makePath([[x-165,138],[x-90,158],[x,198]]);flow(c,p,liquid,'rgba(255,211,95,.89)',12,.40);
  if(liquid>.55)for(let k=0;k<5;k++){const a=k*1.27+t*10;liquidDrop(c,x+Math.cos(a)*78,190+Math.sin(a)*35,8,k%2?'#a5f3de':'#ffe0a0',.9)}
  for(let j=0;j<types.length;j++){const count=4+Math.floor(fragment*9);
   for(let i=0;i<count;i++){
    const phase=i*2.39996+j*2.1,xx=x+(j-(types.length-1)/2)*88+Math.cos(phase)*58*Math.sqrt(i/count),yy=190+Math.sin(phase)*29;
    drawSprite(c,imgs,types[j],xx,yy,Math.max(17,145/Math.sqrt(count)*(1-.40*fragment))*(types.length===3?.78:1),phase*.2+t*.2);
   }
  }
 },{pad:17});
 tag(ctx,22,38,'Pankreas öz suyu','left',f.toCanvas(Math.max(0,x-125),152));
 const closest=[[185,444],[460,373],[780,310],[1140,373],[1460,478]].sort((a,b)=>Math.abs(a[0]-x)-Math.abs(b[0]-x))[0];tag(ctx,W-20,160,'İnce bağırsak iç yüzeyi','right',f.toCanvas(...closest));

 debug.foodX=x.toFixed(2);debug.fragmentation=fragment.toFixed(2);debug.intestinalFluid=liquid.toFixed(3);debug.pancreaticContact=String(liquid>.55);debug.intestinalContact=String(liquid>.55);
}

function absorptionScene(ctx,imgs,mode,t,debug){
 const img=imgs.absorb;
 const f=frame(ctx,img,[0,100,1536,924],c=>{
  c.drawImage(img,0,0);
  const kinds=selected(mode);let passed=0;
  for(let j=0;j<kinds.length;j++)for(let i=0;i<7;i++){
   // Tiny textured pieces represent digested nutrients, not molecular structures.
   const base=[470,775,1135][(i+j)%3]+((i%3)-1)*24,local=clamp((t-(i*.055+j*.025))/.68);
   const startY=190+(i%2)*40,wallY=400+Math.abs(base-775)*.12;
   const endY=840-((base-775)**2)/5500, q=smooth(local);
   const fat=kinds[j]==='fat';
   let xx=base+Math.sin(local*Math.PI*2)*8,yy=fat?lerp(startY,wallY,smooth(local/.65)):local<.42?lerp(startY,wallY,smooth(local/.42)):lerp(wallY,endY,smooth((local-.42)/.58));
   if(!fat&&local>=.95){xx+=70*smooth((local-.95)/.05);passed++}
   const opacity=fat?1-smooth((local-.65)/.35):.97;
   const color=kinds[j]==='carb'?'#e7ad39':kinds[j]==='protein'?'#f8ecd4':'#efc85a';c.save();c.globalAlpha=opacity;const radius=Math.max(4,10-5*local);const grad=c.createRadialGradient(xx-2,yy-2,1,xx,yy,radius);grad.addColorStop(0,'#fff9e7');grad.addColorStop(.6,color);grad.addColorStop(1,NUTRIENTS[kinds[j]].color);ellipse(c,xx,yy,radius,radius*.82,grad,'rgba(255,255,255,.6)',1.2);c.restore();
  }
  debug.absorbed=String(passed);
 },{pad:17});
 tag(ctx,22,38,'Villuslar (emilim yüzeyi)','left',f.toCanvas(775,350));if(mode!=='fat')tag(ctx,W-24,H-28,'Kılcal damar','right',f.toCanvas(1320,868));debug.absorption=t.toFixed(3);debug.fatRoute=mode==='fat'?'surface-only':'general-nutrient-transfer';
}
// Simple water and nutrient symbols are illustrative, not molecular diagrams.
function colonWater(c,x,y,r,alpha=1){
 c.save();c.globalAlpha*=alpha;const g=c.createRadialGradient(x-r*.28,y-r*.15,r*.10,x,y,r*1.22);g.addColorStop(0,'#e2fbff');g.addColorStop(.43,'#76ccef');g.addColorStop(1,'#1877b3');c.beginPath();c.moveTo(x,y-r*1.2);c.bezierCurveTo(x+r*.40,y-r*.55,x+r*.90,y-r*.10,x+r*.74,y+r*.40);c.bezierCurveTo(x+r*.52,y+r*1.02,x-r*.52,y+r*1.02,x-r*.74,y+r*.40);c.bezierCurveTo(x-r*.90,y-r*.10,x-r*.40,y-r*.55,x,y-r*1.2);c.closePath();c.fillStyle=g;c.fill();c.lineWidth=Math.max(1,r*.10);c.strokeStyle='#1d72a5';c.stroke();c.restore();
}
function colonNutrient(c,x,y,r,alpha=1){
 c.save();c.globalAlpha*=alpha;const g=c.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);g.addColorStop(0,'#f5eaff');g.addColorStop(.45,'#c8a8ea');g.addColorStop(1,'#7954a1');ellipse(c,x,y,r,r,g,'#6b4c8d',Math.max(1,r*.10));c.restore();
}
function colonArrow(c,x1,y1,x2,y2,color,width=5,head=14){
 const angle=Math.atan2(y2-y1,x2-x1);c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-head*Math.cos(angle-.55),y2-head*Math.sin(angle-.55));c.lineTo(x2-head*Math.cos(angle+.55),y2-head*Math.sin(angle+.55));c.closePath();c.fill();c.restore();
}
function colonZoom(ctx,imgs,u,debug){
 const p=clamp(u),q=smooth(p),label=(x,y,str,sz=27,weight=750,col='#234252',align='center')=>{ctx.save();ctx.textAlign=align;ctx.font=weight+' '+sz+'px Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(str,x,y);ctx.restore()};
 label(480,43,'Kalın bağırsakta emilim',34,800);
 label(480,75,'Büyütülmüş temsili model',23,650,'#546b71');
 ctx.save();roundedRect(ctx,26,100,908,435,28);ctx.fillStyle='#f6f2e8';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#b9a897';ctx.stroke();ctx.clip();
 const inside=ctx.createLinearGradient(0,105,0,305);inside.addColorStop(0,'#fff8e9');inside.addColorStop(1,'#f1e4cc');ctx.fillStyle=inside;ctx.fillRect(26,100,908,210);
 const outside=ctx.createLinearGradient(0,380,0,535);outside.addColorStop(0,'#edf6f9');outside.addColorStop(1,'#f2fafc');ctx.fillStyle=outside;ctx.fillRect(26,375,908,160);
 // Smooth schematic section of the bowel wall (no villi or cellular detail).
 const wall=ctx.createLinearGradient(0,280,0,380);wall.addColorStop(0,'#dfb18d');wall.addColorStop(.45,'#c99072');wall.addColorStop(1,'#e7c3a0');ctx.beginPath();ctx.moveTo(26,293);ctx.bezierCurveTo(150,273,246,314,360,291);ctx.bezierCurveTo(490,268,635,312,760,291);ctx.bezierCurveTo(836,279,885,294,934,284);ctx.lineTo(934,385);ctx.bezierCurveTo(800,389,744,370,625,390);ctx.bezierCurveTo(500,406,375,373,250,393);ctx.bezierCurveTo(146,405,75,389,26,395);ctx.closePath();ctx.fillStyle=wall;ctx.fill();ctx.strokeStyle='#a57658';ctx.lineWidth=2;ctx.stroke();
 label(53,138,'Bağırsak içi',25,800,'#4d4134','left');
 label(53,342,'Bağırsak duvarı',23,800,'#523823','left');
 label(53,442,'Vücuda emilir',25,800,'#22566e','left');
 // Residual food stays in the lumen as water/mineral/vitamin symbols move away.
 ctx.save();ctx.filter='sepia(.55) brightness(.80)';drawSprite(ctx,imgs,'bolus',577,175,130-25*q,0);ctx.restore();
 label(577,119,'Sindirilmeyen artık',22,700,'#674829');
 // Two arrows cross the wall from the lumen toward the body. Nutrients and
 // water remain separately identifiable as they move; no specific vessels.
 colonArrow(ctx,445,246,445,431,'rgba(32,121,179,.68)',9,23);
 colonArrow(ctx,700,246,700,431,'rgba(121,80,165,.68)',9,23);
 let water=0,other=0;
 for(let i=0;i<4;i++){
  const local=clamp((p-(.04+i*.10))/.63),v=smooth(local),x=445+(i%2?20:-20)+Math.sin(v*Math.PI*2+i)*5,y=215+v*259+i%2*8;
  colonWater(ctx,x,y,15,v>.93?1-smooth((v-.93)/.07)*.35:1);if(v>.80)water++;
 }
 for(let i=0;i<4;i++){
  const local=clamp((p-(.10+i*.10))/.61),v=smooth(local),x=700+(i%2?20:-20)+Math.cos(v*Math.PI*2+i)*5,y=224+v*250+i%2*8;
  colonNutrient(ctx,x,y,12,v>.93?1-smooth((v-.93)/.07)*.35:1);if(v>.80)other++;
 }
 // At the end, spread the absorbed symbols slightly to remain distinct.
 if(p>.88){const t=smooth((p-.88)/.12);for(let i=0;i<3;i++){colonWater(ctx,405+i*43,464+(i%2)*14,14,t);colonNutrient(ctx,659+i*42,464+(i%2)*14,11,t)}}
 ctx.restore();
 ctx.save();roundedRect(ctx,39,552,882,38,10);ctx.fillStyle='#e4f2f7';ctx.fill();ctx.strokeStyle='#85b7c9';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 colonWater(ctx,89,570,11);label(124,579,'Su',24,800,'#175c82','left');
 colonNutrient(ctx,250,570,10);label(272,579,'Bazı mineraller ve vitaminler',24,800,'#63448c','left');
 label(885,579,'Emilim',24,800,'#1b6079','right');
 debug.zoom='colon-absorption';debug.waterAbsorbed=water;debug.mineralVitaminAbsorbed=other;debug.absorption=p.toFixed(3);
}
function largeScene(ctx,imgs,mode,t,debug){
 const k=colonProgress(t),img=imgs.gut,[x,y]=COLON_ROUTE.at(k);
 debug.residueX=x.toFixed(2);debug.residueY=y.toFixed(2);debug.colonRoute=k.toFixed(3);
 if(t>=COLON_ZOOM_START){colonZoom(ctx,imgs,(t-COLON_ZOOM_START)/(1-COLON_ZOOM_START),debug);return;}
 debug.zoom='colon-anatomy';
 const f=frame(ctx,img,[150,0,1240,1024],c=>{
  c.drawImage(img,0,0);ctx.save();ctx.filter='sepia(.55) brightness(.80)';drawSprite(c,imgs,'bolus',x,y,Math.max(72,108-32*k),k*.3);ctx.restore();
  // A short outward trajectory terminates in the colon wall, not outside the body.
  const len=Math.hypot(x-760,y-460)||1,nx=(x-760)/len,ny=(y-460)/len,tx=-ny,ty=nx;
  const wall=(offset)=>[clamp(x+nx*57+tx*offset,267,1237),clamp(y+ny*57+ty*offset,45,858)];
  for(let j=0;j<2;j++){const off=(j?28:-28),sx=x+nx*10+tx*off,sy=y+ny*10+ty*off,[ex,ey]=wall(off);
   colonArrow(c,sx,sy,ex,ey,j?'rgba(105,70,147,.8)':'rgba(32,121,179,.85)',7,18);
   for(let i=0;i<2;i++){const ph=smooth((t*6+j*.18+i*.43)%1),xx=lerp(sx,ex,ph),yy=lerp(sy,ey,ph);if(j)colonNutrient(c,xx,yy,14,1-.35*ph);else colonWater(c,xx,yy,18,1-.30*ph);}
  }
 },{pad:54});
 tag(ctx,24,34,'Kalın bağırsak','left',f.toCanvas(330,340));
 tag(ctx,W-24,H-29,'Su, bazı mineraller ve vitaminler emilir','right');
}
function exitScene(ctx,imgs,mode,t,debug){
 const img=imgs.gut,path=makePath([[785,790],[760,833],[760,900],[764,995],[764,1070]]),[x,y]=path.at(smooth(t));
 const f=frame(ctx,img,[580,627,500,397],c=>{c.drawImage(img,0,0);ctx.save();ctx.filter='sepia(.6) brightness(.74)';drawSprite(c,imgs,'bolus',x,y,64,t*.2,1-smooth((t-.80)/.20));ctx.restore();},{pad:30});
 tag(ctx,W-25,H-33,'Anüs','right',f.toCanvas(762,994));debug.residueY=y.toFixed(2);
}
const RENDER=[mouthScene,pharynxScene,esophagusScene,stomachScene,helpersScene,null,largeScene,exitScene];
function drawScene(ctx,imgs,mode,index,t,canvas){
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#fcfaf6';ctx.fillRect(0,0,W,H);
 const dbg={stage:STAGES[index].id,progress:t.toFixed(3),mode,foodTypes:selected(mode).join(',')};
 if(index===5){
  if(t<.47)intestineRoute(ctx,imgs,mode,t/.47,dbg);
  else absorptionScene(ctx,imgs,mode,(t-.47)/.53,dbg);
 }else RENDER[index](ctx,imgs,mode,t,dbg);
 canvas.dataset.animation=JSON.stringify(dbg);canvas.dataset.stage=STAGES[index].id;
}
function caption(mode,index,t){
 const stage=STAGES[index], types=selected(mode);
 if(index===0&&mode==='fat')return 'Sıvı yağ örneği tükürükle karışır ve yutulur. Yağların kimyasal sindirimi ağızda başlamaz.';
 if(index===0&&mode!=='meal'&&mode!=='carb')return 'Çiğneme ve tükürük besini yutulabilir hâle getirir. Seçilen besinin kimyasal sindirimi ağızda başlamaz.';
 if(index===3&&mode==='carb')return 'Mide kasları besini karıştırır. Karbonhidratın kimyasal sindirimi ağızda başlamıştır; ince bağırsakta tamamlanacaktır.';
 if(index===3&&mode==='fat')return 'Mide kasları içeriği karıştırır. Yağların kimyasal sindirimi burada başlamaz.';
 if(index===4&&!types.includes('fat'))return 'Pankreas öz suyu ince bağırsakta kimyasal sindirime yardım eder. Karaciğerde üretilip safra kesesinde toplanan safra da ince bağırsağa gelir, ancak yağların fiziksel sindirimine yardım eder. Besin bu organlardan geçmez.';
 if(index===5&&t>=.47)return mode==='fat'?'Sindirimi tamamlanan yağlar bağırsak yüzeyinden emilir ve vücuda taşınır. Villuslar emilim yüzeyini genişleterek emilimi hızlandırır. Farklı taşıma yollarının ayrıntısı bu modelin kapsamı dışındadır.':mode==='meal'?'Sindirimi tamamlanan besinler emilir. Karbonhidrat ve protein öğelerinin kana geçişi, yağların ise emilim yüzeyine ulaşması temsili olarak gösterilir. Villuslar emilim yüzeyini genişleterek emilimi hızlandırır. Taşıma yollarının ayrıntısı kapsam dışıdır.':'Sindirimi tamamlanan besin öğeleri bağırsak yüzeyinden emilerek kana geçer. Villuslar emilim yüzeyini genişleterek emilimi hızlandırır. Küçük parçalar temsili olarak gösterilir.';
 return stage.caption;
}
function classroomCaption(mode,index,t){
 const types=selected(mode);
 if(index===0)return t<.26?(mode==='fat'?'Yağ tükürükle karışıyor.':'Dişler besini küçük parçalara ayırıyor.'):types.includes('carb')?'Tükürük: karbonhidratın kimyasal sindirimi başlar.':'Bu besinin kimyasal sindirimi henüz başlamaz.';
 if(index===1)return 'Besin yemek borusuna iletilir; sindirim gerçekleşmez.';
 if(index===2)return 'Kaslar kasılıp gevşer; besin mideye taşınır.';
 if(index===3)return t<.26?'Besin mideye ulaşır.':types.includes('protein')?'Mide öz suyu: proteinlerin kimyasal sindirimi başlar.':'Mide kasları besini karıştırır; yeni kimyasal sindirim başlamaz.';
 if(index===4){if(isBileZoom(mode,index,t))return 'Safra sindirim enzimi içermez; bu etki kimyasal sindirim değildir.';const u=helperProgress(mode,t);return u<.28?'Safra, karaciğerde üretilip safra kesesinde toplanır.':u<.82?'Salgılar ayrı kanallardan ince bağırsağa ilerler.':hasFat(mode)?'Safra yağ ile buluşur.':'Safra bu besine etki etmez; pankreas öz suyu kimyasal sindirime yardım eder.';}
 if(index===5)return t<.47?'Pankreas öz suyu kimyasal sindirime yardım eder; sindirim tamamlanır.':'Villuslar emilim yüzeyini artırır; sindirilen besinler emilir.';
 if(index===6)return 'Kalan su, bazı mineraller ve vitaminler emilir.';
 return 'Sindirilmeyen artıklar vücuttan uzaklaştırılır.';
}
function phaseName(index,t,mode='meal'){
 if(index===0)return t<.22?'Besin dişler arasında':t<.82?'Çiğneme ve tükürükle karışma':'Lokma hazırlanıyor';
 if(index===1)return 'Yutma';
 if(index===2)return 'Kas hareketi · Lokma ilerliyor';
 if(index===3)return t<.24?'Besin mideye geliyor':t<.82?'Mide öz suyuyla karışma':'Küçük parçalar bağırsağa geçiyor';
 if(index===4){if(isBileZoom(mode,index,t))return 'Safranın fiziksel etkisi';const u=helperProgress(mode,t);return u<.28?'Safra kesesinde toplanma':u<.60?'Salgılar ilerliyor':u<.82?'Salgılar ince bağırsağa ulaşıyor':'Salgılar besinle buluşuyor';}
 if(index===5)return t<.47?'Sindirim tamamlanıyor':'Emilim';
 if(index===6)return t<COLON_ZOOM_START?'Kalan su ve bazı maddelerin emilimi':'Bağırsak duvarından emilim';
 return 'Artıklar uzaklaştırılıyor';
}
let instance=0;
/** Independent, disposable R40 digestion model; API mirrors previous body labs. */
export function mountDigestiveLab(host,id='7.11',options={}){
 if(!host||typeof host.appendChild!=='function')throw TypeError('Deney alanı bulunamadı.');
 const prefix='dg'+(++instance)+'-';
 const root=document.createElement('section');root.className='dg-lab';root.dataset.labDigest='7.11';root.setAttribute('aria-label','Sindirim sistemi sanal laboratuvarı');
 root.innerHTML=`
  <nav class="dg-tabs" aria-label="Deney bölümleri">
   <button type="button" data-view="experiment" aria-pressed="true">Deney</button>
   <button type="button" data-view="journal" aria-pressed="false">Gözlem defteri <span data-record-count>0</span></button>
   <button type="button" data-view="guide" aria-pressed="false">Bilgi ve kaynak</button>
  </nav>
  <section class="dg-main" data-pane="experiment">
   <section class="dg-visual" aria-label="Sindirim sistemi ve aktif organ modeli">
    <header class="dg-visual-head"><div><span class="dg-live-dot"></span><strong data-title>Ağız</strong><span class="dg-phase" data-phase>Çiğneme</span></div><span class="dg-counter" data-stage-counter>1 / 8</span></header>
    <div class="dg-scene-grid">
     <aside class="dg-overview"><span class="dg-scene-label">Sindirim yolu</span><svg viewBox="608 6 393 940" role="img" aria-label="Sindirim sistemi genel konum haritası"><defs><clipPath id="${prefix}mapclip"><rect x="608" y="6" width="393" height="940"/></clipPath><radialGradient id="${prefix}mapfood"><stop offset="0" stop-color="#fff0a9"/><stop offset="0.55" stop-color="#f2bc48"/><stop offset="1" stop-color="#b87922"/></radialGradient><radialGradient id="${prefix}mapresidue"><stop offset="0" stop-color="#e6b47f"/><stop offset="1" stop-color="#8b4d26"/></radialGradient></defs><g clip-path="url(#${prefix}mapclip)"><image href="${new URL('digest-route.webp',ASSETS).href}" width="1001" height="1245"/><path data-overview-trail d="" fill="none" stroke="#066f9a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/><ellipse data-overview-ring cx="749" cy="146" rx="22" ry="22" fill="#52c9ea" fill-opacity=".13" stroke="#096f9b" stroke-width="5" stroke-dasharray="9 6"/><circle data-overview-loc cx="749" cy="146" r="13" fill="url(#${prefix}mapfood)" stroke="#fff" stroke-width="4"/></g></svg><span class="dg-overview-active" data-overview-title>Ağız</span></aside>
     <section class="dg-focus"><span class="dg-scene-label">Yakın görünüm</span><div class="dg-stage-art">
      <canvas width="1920" height="1200" role="img" aria-label="Ağız: besinin çiğnenmesi"></canvas>
      <div class="dg-loading" data-loading>Organ modeli yükleniyor…</div>
     </div></section>
    </div>
    <div class="dg-caption"><strong data-class-caption></strong><div class="dg-liquid-key" data-liquid-key hidden><span><i class="dg-bile"></i>Safra · fiziksel</span><span><i class="dg-pancreas"></i>Pankreas öz suyu · kimyasal</span></div></div>
    <div class="dg-visual-footer"><span data-visual-note>Temsilî model • Süreler ve organ boyutları ölçekli değildir.</span></div>
   </section>
   <aside class="dg-controls">
    <section class="dg-selection"><label class="dg-mode-picker-label" for="${prefix}mode-picker">Besin seç</label><select class="dg-mode-picker" id="${prefix}mode-picker" data-mode-select aria-label="Besin grubu seçimi">${MODES.map(m=>`<option value="${m.id}">${escape(m.name)}</option>`).join('')}</select><span class="dg-overline dg-mode-legacy-label">Besin seç</span><div class="dg-modes" role="group" aria-label="Besin grubu seçimi">${MODES.map(m=>`<button type="button" data-mode="${m.id}" aria-pressed="false" aria-label="${escape(m.name)}"><span class="dg-mode-icon dg-icon-${m.id}" aria-hidden="true"></span><span>${escape(m.name)}</span></button>`).join('')}</div><span class="dg-chem-short">Kimyasal sindirim</span><div class="dg-nutrients" data-nutrients aria-label="Kimyasal sindirim durumu"></div></section>
    <section class="dg-play-panel" aria-label="Oynatma kontrolleri">
     <div class="dg-progress-head"><span>Basamak <b data-step-number>1</b> / 8</span><span data-clock>0 sn</span></div>
     <div class="dg-progress" role="progressbar" aria-label="Basamak ilerlemesi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div data-bar></div></div>
     <div class="dg-transport"><button type="button" data-action="prev" aria-label="Önceki basamak">‹</button><button type="button" class="dg-play dg-one" data-action="play" aria-pressed="false">Bu aşamayı oynat</button><button type="button" data-action="next" aria-label="Sonraki basamak">›</button><button type="button" data-action="replay" aria-label="Bu basamağı baştan oynat">↻</button></div>
     <button type="button" class="dg-play dg-all" data-action="play-all" aria-pressed="false">Tümünü oynat</button>
     <div class="dg-pace"><label for="${prefix}pace">Hız</label><select id="${prefix}pace" data-pace><option value=".65">Çok yavaş</option><option value=".8" selected>Yavaş</option><option value="1">Normal</option><option value="1.25">Biraz hızlı</option></select><span class="dg-playhint">Dilersen aşamayı seç.</span></div>
    </section>
    <section class="dg-stages"><span class="dg-overline">Aşamalar</span><label class="dg-compact-stage">Basamak seç <select data-stage-select aria-label="Sindirim basamağını seç"></select></label><section class="dg-step-grid" role="group" aria-label="Sindirim basamakları" data-steps></section></section>
    <section class="dg-interpretation" aria-live="polite"><h3 data-action-title>Çiğneme</h3><p data-description></p></section>
    <button type="button" class="dg-record" data-action="record">✓ Bu gözlemi kaydet</button><div class="dg-status" data-status role="status"></div>
   </aside>
  </section>
  <section class="dg-journal-pane" data-pane="journal" hidden>
    <div class="dg-card"><h3>Gözlem notun</h3><p data-journal-stage></p><label class="dg-note-label" for="${prefix}note">Gözlemlediğin değişimi kendi cümlenle yaz.</label><textarea id="${prefix}note" data-note rows="3" maxlength="350" placeholder="Besine ne oldu?"></textarea><button type="button" class="dg-record" data-action="record">✓ Gözlemi kaydet</button><p data-journal-progress></p></div>
    <div class="dg-card"><h3>Kaydedilen gözlemler</h3><div data-journal></div><button type="button" class="dg-reset" data-action="reset">Gözlem defterini ve modeli sıfırla</button></div>
  </section>
  <section class="dg-guide" data-pane="guide" hidden>
    <div class="dg-card"><h3>Fiziksel ve kimyasal sindirim</h3><p>Fiziksel sindirim besinleri daha küçük parçalara ayırır ve yüzey alanını artırır. Kimyasal sindirim enzimlerin yardımıyla besinlerin emilebilecek kadar küçük yapılara ayrılmasını sağlar.</p>
     <table><thead><tr><th>Besin</th><th>Kimyasal sindirimin başladığı yer</th><th>Tamamlandığı yer</th></tr></thead><tbody><tr><td>Karbonhidrat</td><td>Ağız</td><td>İnce bağırsak</td></tr><tr><td>Protein</td><td>Mide</td><td>İnce bağırsak</td></tr><tr><td>Yağ</td><td>İnce bağırsak</td><td>İnce bağırsak</td></tr></tbody></table></div>
    <div class="dg-card"><h3>Modelin sınırları</h3><p>Bu model bir öğretim canlandırmasıdır. Organ boyutları, süreler, besin parçası boyutları ve hareket hızları gerçek ölçüler değildir. Besin örneklerinin rengi ve şekli, tükürük bezinin ve salgı yollarının gösterimi temsilidir. Safra sindirim enzimi içermez ve yağların fiziksel sindirimine yardım eder; pankreas öz suyu kimyasal sindirime yardım eder. Besin karaciğer veya pankreastan geçmez. Emilim yüzeyindeki küçük parçalar gerçek moleküllerin büyüklüğünü veya özel taşıma yollarını göstermez.</p><p><strong>MEB 7. sınıf, 1. Kitap, s. 91–95.</strong> <a href="${SOURCE}" target="_blank" rel="noopener noreferrer">TYMM FB.7.3.1</a></p></div>
  </section>`;
 host.appendChild(root);
 const $=q=>root.querySelector(q),$$=q=>Array.from(root.querySelectorAll(q)),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});ctx.scale(2,2);
 let mode=MODES.some(m=>m.id===options.initialMode)?options.initialMode:'meal',index=0,t=0,pace=.8,running=false,disposed=false,ready=false,raf=0,last=null,lastDraw=0,records=[],imgs={},uiKey='',playKind='one',hold=0,finished=new Map();
 const done=()=>{if(!finished.has(mode))finished.set(mode,new Set());return finished.get(mode)};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=()=>Math.max(1000,(options.stageMs||(index===4&&!hasFat(mode)?14:STAGES[index].duration)*1000)/pace);
 function paintTransport(){
  const one=$('[data-action=play]'),all=$('[data-action=play-all]');
  one.setAttribute('aria-pressed',String(running&&playKind==='one'));
  all.setAttribute('aria-pressed',String(running&&playKind==='all'));
  one.textContent=running&&playKind==='one'?'Duraklat':t>0&&t<1&&playKind==='one'?'Aşamayı sürdür':t>=1?'Aşamayı yeniden oynat':'Bu aşamayı oynat';
  all.textContent=running&&playKind==='all'?'Tümünü duraklat':playKind==='all'&&!(index===STAGES.length-1&&t>=1)?'Tümünü sürdür':'Tümünü oynat';
 }
 const stop=()=>{running=false;if(raf)cancelAnimationFrame(raf);raf=0;last=null;paintTransport()};
 function updateOverview(){
  const route=OVERVIEW_PATHS[index];let u=index===0?smooth((t-.60)/.40):index===4?smooth(helperProgress(mode,t)):index===6?colonProgress(t):smooth(t);
  if(index===4&&isBileZoom(mode,index,t))u=1;
  const [x,y]=route.at(clamp(u)),mark=$('[data-overview-loc]'),ring=$('[data-overview-ring]'),trail=$('[data-overview-trail]');
  [mark,ring].forEach(e=>{e.setAttribute('cx',x.toFixed(1));e.setAttribute('cy',y.toFixed(1))});
  mark.setAttribute('fill','url(#'+prefix+(index>=6?'mapresidue':'mapfood')+')');
  const from=Math.max(0,u-.27),pts=[];for(let j=0;j<=7;j++)pts.push(route.at(lerp(from,u,j/7)));
  trail.setAttribute('d',u>.003?'M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L'):'');
  root.dataset.mapStage=String(index);root.dataset.mapX=x.toFixed(1);root.dataset.mapY=y.toFixed(1);root.dataset.mapProgress=u.toFixed(3);
 }
 function updateCanvas(){updateOverview();if(!ready||disposed)return;drawScene(ctx,imgs,mode,index,t,canvas);canvas.setAttribute('aria-label',STAGES[index].title+' — '+phaseName(index,t,mode));}

 const transientDrafts=new Map();
 const draftKey=()=>mode+':'+index;
 function onDraftInput(e){if(e.target.matches('[data-note]'))transientDrafts.set(draftKey(),e.target.value);}
 function stageNotes(){
  const rec=records.find(r=>r.mode===mode&&r.index===index),key=draftKey();
  $('[data-note]').value=transientDrafts.has(key)?transientDrafts.get(key):(rec?.note||'');
  $('[data-journal-stage]').textContent='Basamak: '+STAGES[index].title;
 }
 function clearTransientDrafts(){transientDrafts.clear();if(!disposed)stageNotes();}

 function progress(){const n=new Set(records.map(r=>r.index)).size;return {count:n,completed:n===STAGES.length}}
 function report(){if(typeof options.onProgress==='function')options.onProgress(progress())}
 function renderJournal(){
  const p=progress();$('[data-record-count]').textContent=String(records.length);$('[data-journal-progress]').textContent=p.completed?'✓ Sekiz basamağın gözlemi tamamlandı.':p.count+' / 8 farklı basamak kaydedildi.';
  $('[data-journal]').innerHTML=records.length?records.map(r=>`<article class="dg-entry"><strong>${escape(r.stage)}</strong><span>${escape(MODES.find(m=>m.id===r.mode)?.name||'')}</span><p>${escape(r.observation)}</p>${r.note?'<p class="dg-personal-note">'+escape(r.note)+'</p>':''}</article>`).join(''):'<p>Henüz kayıt yok.</p>';
  const exists=records.some(r=>r.mode===mode&&r.index===index);
  $$('[data-action=record]').forEach(b=>b.textContent=exists?'✓ Gözlemi güncelle':'✓ Bu gözlemi kaydet');
 }
 function renderUI(force=false){
  const zoom=isBileZoom(mode,index,t);const phase=phaseName(index,t,mode),desc=caption(mode,index,t),statuses=nutrientAction(mode,index,t);const k=[index,mode,phase,desc,classroomCaption(mode,index,t),statuses.map(x=>x.state).join('|'),Array.from(done()).join(',')].join('::');
  $('[data-bar]').style.width=(t*100).toFixed(1)+'%';$('.dg-progress').setAttribute('aria-valuenow',Math.round(t*100));
  $('[data-clock]').textContent=Math.round(duration()/1000*t)+' / '+Math.round(duration()/1000)+' sn';
  if(!force&&uiKey===k)return;uiKey=k;
  $('[data-title]').textContent=STAGES[index].title;$('[data-phase]').textContent=phase;$('[data-action-title]').textContent=STAGES[index].action;$('[data-description]').textContent=desc;
  $('[data-class-caption]').textContent=classroomCaption(mode,index,t);
  $('[data-liquid-key]').hidden=index!==4||zoom;
  root.dataset.bileZoom=String(zoom);const colon=index===6&&t>=COLON_ZOOM_START;root.dataset.colonZoom=String(colon);$('.dg-focus .dg-scene-label').textContent=zoom?'Safranın etkisi • yakın görünüm':colon?'Emilim • yakın görünüm':'Yakın görünüm';
  $('[data-overview-title]').textContent=zoom?'İnce bağırsak':STAGES[index].title;
  updateOverview();const ring=$('[data-overview-ring]');
  ring.classList.toggle('is-done',done().has(index));
  $('[data-step-number]').textContent=index+1;$('[data-stage-select]').value=String(index);Array.from($('[data-stage-select]').options).forEach((o,i)=>o.textContent=(done().has(i)?'✓ ':(i+1)+'. ')+STAGES[i].title);$('[data-stage-counter]').textContent=(index+1)+' / 8';
  $('[data-nutrients]').innerHTML=statuses.map(x=>`<div class="dg-nutrient-state ${x.state==='Tamamlandı'?'dg-complete':(x.state.includes('başlamadı')||x.state==='Safra başlatmaz')?'dg-wait':'dg-active'}"><span>${escape(x.name)}</span><strong>${escape(x.state.includes('(tamamlanmadı)')?'Sürüyor':x.state==='İnce bağırsakta başladı'?'Başladı':x.state)}</strong></div>`).join('');
  const visual=zoom?'Safranın fiziksel etkisinin büyütülmüş temsili gösterimi; damlacık sayısı ve boyutu ölçekli değildir.':index===4?'Yeşil: safra · Açık sarı: pankreas öz suyu • Temsilî salgı yolları':index===5&&t>=.47?'Emilen besin öğeleri temsili olarak gösterilir.':'Temsilî model • Süreler ve organ boyutları ölçekli değildir.';
  $('[data-visual-note]').textContent=visual;
  $$('[data-index]').forEach(b=>{const i=Number(b.dataset.index),complete=done().has(i);b.setAttribute('aria-current',i===index?'step':'false');b.classList.toggle('is-done',complete);b.querySelector('span').textContent=complete?'✓':String(i+1);b.setAttribute('aria-label',STAGES[i].title+(complete?' — tamamlandı':''));b.title=STAGES[i].title+(complete?' — tamamlandı':'')});
  $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$('[data-mode-select]').value=mode;
  $('[data-action=prev]').disabled=index===0;$('[data-action=next]').disabled=index===STAGES.length-1;
 }
 function renderSteps(){
  $('[data-stage-select]').innerHTML=STAGES.map((s,i)=>'<option value="'+i+'">'+(i+1)+'. '+escape(s.title)+'</option>').join('');
  $('[data-steps]').innerHTML=STAGES.map((s,i)=>`<button type="button" data-index="${i}" aria-current="${i===index?'step':'false'}"><span>${i+1}</span>${escape(s.title)}</button>`).join('');
 }
 function jump(i,playNow=false,kind='one'){
  stop();index=clamp(Number(i),0,STAGES.length-1);t=0;hold=0;playKind=kind;uiKey='';
  renderUI(true);stageNotes();renderJournal();updateCanvas();$('[data-status]').textContent='';paintTransport();
  if(playNow)startPlay(kind);
 }
 function tick(now){
  if(!running||disposed)return;
  if(last===null)last=now;const dt=Math.min(100,Math.max(0,now-last));last=now;
  if(t<1){
   t=clamp(t+dt/duration());
   if(now-lastDraw>32||t>=1){lastDraw=now;updateCanvas();renderUI()}
   if(t>=1){done().add(index);renderUI(true);hold=0;}
  }
  if(t>=1){
   if(playKind==='all'&&index<STAGES.length-1){hold+=dt;if(hold>=1100){jump(index+1,true,'all');return}}
   else{stop();$('[data-status]').textContent=index===STAGES.length-1&&playKind==='all'?'✓ Tüm sindirim yolculuğu tamamlandı.':'✓ Bu aşama tamamlandı.';return}
  }
  raf=requestAnimationFrame(tick);
 }
 function startPlay(kind){
  if(!ready||disposed)return;
  playKind=kind;running=true;last=null;paintTransport();$('[data-status]').textContent='';raf=requestAnimationFrame(tick);
 }
 function play(kind='one'){
  if(!ready||disposed)return;
  if(running&&playKind===kind){stop();return}
  const prev=playKind;
  if(running)stop();
  if(kind==='all'&&(prev!=='all'||index===STAGES.length-1&&t>=1)){
   done().clear();jump(0,true,'all');return;
  }
  if(t>=1&&kind==='one'){jump(index,true,'one');return;}
  startPlay(kind);
 }
 function record(){
  if(disposed||!ready)return;stop();
  const s=STAGES[index],r={id:'7.11',mode,index,stage:s.title,modeLabel:MODES.find(m=>m.id===mode)?.name,observation:s.observation+(index===4&&t>=.92?(hasFat(mode)?' Safra büyük yağ damlasını yapısı değişmeden küçük damlacıklara ayırdı.':' Seçilen örnekte yağ bulunmadığından safra besini küçük yağ damlacıklarına ayırmadı.'):'') ,note:$('[data-note]').value.trim()};
  const old=records.findIndex(x=>x.mode===mode&&x.index===index);if(old>=0)records[old]=r;else records.push(r);
  transientDrafts.delete(draftKey());
  renderJournal();$('[data-status]').textContent='Gözlem defterine kaydedildi.';if(typeof options.onObservation==='function')options.onObservation({...r});report();
 }
 function reset(){
  if(disposed)return;records=[];transientDrafts.clear();finished.clear();mode='meal';pace=.8;$('[data-pace]').value='.8';jump(0);report();
 }
 function onClick(e){
  const b=e.target.closest('button');if(!b||!root.contains(b)||b.disabled)return;
  if(b.dataset.view){stop();$$('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$$('[data-pane]').forEach(x=>x.hidden=x.dataset.pane!==b.dataset.view);if(b.dataset.view==='journal'){stageNotes();renderJournal()}return}
  if(!ready)return;
  if(b.dataset.mode){if(mode===b.dataset.mode)return;mode=b.dataset.mode;jump(0);return}
  if(b.dataset.index!==undefined){jump(Number(b.dataset.index));return}
  switch(b.dataset.action){
   case 'play':play('one');break;case 'play-all':play('all');break;case 'prev':jump(index-1);break;case 'next':jump(index+1);break;case 'replay':jump(index,true,'one');break;
   case 'record':record();break;case 'reset':reset();break;
  }
 }
 function onChange(e){if(e.target.matches('[data-mode-select]')){if(mode!==e.target.value){mode=e.target.value;jump(0);}return;}if(e.target.matches('[data-stage-select]')){jump(Number(e.target.value));return}if(e.target.matches('[data-pace]')){pace=Number(e.target.value)||1;last=null;renderUI(true)}}
 function onHidden(){if(document.hidden)stop()}
 function dispose(){if(disposed)return;stop();disposed=true;root.removeEventListener('click',onClick);root.removeEventListener('change',onChange);root.removeEventListener('input',onDraftInput);transientDrafts.clear();document.removeEventListener('visibilitychange',onHidden);root.remove()}
 root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('input',onDraftInput);document.addEventListener('visibilitychange',onHidden);
 renderSteps();renderUI(true);paintTransport();stageNotes();renderJournal();
 const assetNames=['new-mouth','esophagus','stomach','helpers','gut','absorb','sprites','bolus'];
 Promise.all(assetNames.map(async n=>[n,await loadImage(n)])).then(entries=>{
  if(disposed)return;imgs=Object.fromEntries(entries);ready=true;$('[data-loading]').hidden=true;root.dataset.ready='true';updateCanvas();renderUI(true);
 }).catch(err=>{if(disposed)return;$('[data-loading]').textContent='Deney görseli yüklenemedi. Sayfayı yeniden açıp tekrar deneyin.';root.dataset.ready='error';console.error(err)});
 return {reset,dispose,record,clearTransientDrafts,getProgress:progress,getState:()=>({index,mode,progress:t,running,pace,ready,records:records.length,playKind,completed:[...done()]})};
}
