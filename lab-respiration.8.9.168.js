/** FenUp X — Sanal Laboratuvar 7.13: respiratory cycle.
 * Sources: TYMM FB.7.3.6 https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/430
 * MEB Fen Bilimleri 7, 1. Kitap, pp.118–122; specifically p.122, Görsel 3.3.3 (bronşçuk uçlarında alveoller). Illustrations original educational assets.
 * No other body-system code is modified. */
const W=1448,H=1086;
const stages=[
 {title:"Soluk alma",tag:"Hava içeri giriyor",detail:"Hava burun, yutak, gırtlak ve soluk borusundan bronşlara, bronşçuklara ve uçlarındaki alveollere ulaşır. Diyafram kasılıp aşağı iner ve düzleşir; akciğerler genişler.",observation:"Diyafram aşağı inip düzleşti; akciğerler genişledi ve hava içeri girdi.",start:0,end:8},
 {title:"Alveollerde gaz alışverişi",tag:"Oksijen kana · karbondioksit alveole",detail:"Bronşçukların uçlarındaki alveoller, kılcal damarlarla çevrilidir. Alveol ile onu saran kılcal damar arasında oksijen alveolden kana, karbondioksit ise kandan alveole geçer.",observation:"Oksijen alveolden kana, karbondioksit kandan alveole geçti.",start:8,end:20},
 {title:"Soluk verme",tag:"Hava dışarı çıkıyor",detail:"Diyafram gevşeyip yükselir ve kubbeleşir; akciğerler küçülür. Karbondioksitçe daha zengin hava alveollerden bronşçuklar, bronşlar, soluk borusu, gırtlak ve yutaktan burun yoluyla dışarı çıkar.",observation:"Diyafram yükselip kubbeleşti; akciğerler küçüldü ve hava dışarı çıktı.",start:20,end:28}
];
const AIR_IN="#58e9ff", AIR_OUT="#ffb06a", OXY="#25d9f2", CO2="#ff9c50";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function img(name){const im=new Image(); im.src=new URL('./lab-respiration-assets/'+name,import.meta.url).href;return im}
const airwayRoute=[
 [340,185],[455,185],[520,170],[585,177],[625,205],[647,251],[665,304],[680,365],[691,427],[697,530],[694,605],[678,634]
];
const branches=[
 [...airwayRoute,[646,665],[608,690],[581,724],[552,766],[519,813],[489,849]],
 [...airwayRoute,[706,637],[750,666],[792,713],[818,752],[853,797],[881,834],[894,856]]
];
function pathAt(points,t){
 const d=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
 let dist=clamp(t,0,1)*d.reduce((a,b)=>a+b,0),i=0;
 while(i<d.length-1&&dist>d[i])dist-=d[i++];
 let z=dist/(d[i]||1);return [points[i][0]+(points[i+1][0]-points[i][0])*z,points[i][1]+(points[i+1][1]-points[i][1])*z];
}
/* A continuous texture deformation, rather than swapping static pictures.
 * The diaphragm's centre moves down farther than its sides as its dome flattens.
 * Lung tissue above the moving diaphragm stretches vertically, airway/head stays anchored.
 * All paths and callouts use the same geometric mapping. */
function warpModel(x,y,q){
 const rel=(x-687)/302,outer=Math.abs(rel);
 if(outer>=1.18||y<=465)return y;
 const weight=1-smooth((outer-.78)/.40);
 const diaphragm=898+Math.min(1,rel*rel)*101;
 const movement=q*weight*(15+72*Math.exp(-rel*rel*2.7));
 if(y<=diaphragm)return y+(y-465)/(diaphragm-465)*movement;
 if(y>=H)return y;
 return y+(H-y)/(H-diaphragm)*movement;
}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function callout(ctx,text,x,y,targetX,targetY,align="left",tone="#d9edf2"){
 ctx.save();ctx.font="600 42px system-ui,sans-serif"; const width=ctx.measureText(text).width+30, left=align==="right"?x-width:x;
 const tipX=align==="right"?left:left+width;
 ctx.strokeStyle=tone;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(tipX,y);ctx.lineTo(targetX,targetY);ctx.stroke();
 ctx.fillStyle=tone;ctx.beginPath();ctx.arc(targetX,targetY,5,0,Math.PI*2);ctx.fill();
 rounded(ctx,left,y-26,width,51,13);ctx.fillStyle="rgba(4,24,40,.90)";ctx.fill();ctx.strokeStyle="rgba(170,205,220,.38)";ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle="#f5fbff";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(text,left+15,y);ctx.restore();
}
function arrow(ctx,a,b,color,w=8){
 const dx=b[0]-a[0],dy=b[1]-a[1],ang=Math.atan2(dy,dx);
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-24*Math.cos(ang-.42),b[1]-24*Math.sin(ang-.42));ctx.lineTo(b[0]-24*Math.cos(ang+.42),b[1]-24*Math.sin(ang+.42));ctx.closePath();ctx.fill();ctx.restore();
}
function tube(ctx,pts,warp,color){
 ctx.save();ctx.beginPath();pts.forEach((p,i)=>{const [x,y]=warp(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
 ctx.strokeStyle=color;ctx.globalAlpha=.50;ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([15,17]);ctx.stroke();ctx.restore();
}
function particle(ctx,x,y,r,color,label=''){
 ctx.save();ctx.shadowColor=color;ctx.shadowBlur=16;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 ctx.shadowBlur=0;ctx.strokeStyle="#092b3c";ctx.lineWidth=2.5;ctx.stroke();
 if(label){ctx.font="800 34px system-ui,sans-serif";ctx.fillStyle="#062331";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,x,y+1)}
 ctx.restore();
}
/* Enlarged schematic cutaway at the terminal bronchiole. The respiratory
 * photograph's fine branches remain in place; a leader identifies where the
 * microscope-scale cluster belongs. Irregular shaded sacs are joined to the
 * shared fine airway, not floating bubbles or whole-lung structures. */
function alveolCluster(ctx,x,y,w,h){
 ctx.save();ctx.translate(x,y);ctx.scale(w/440,h/280);
 rounded(ctx,1,1,438,278,17);ctx.fillStyle='#0a293b';ctx.fill();ctx.strokeStyle='#6eacc4';ctx.lineWidth=3;ctx.stroke();
 ctx.fillStyle='#e5f5fa';ctx.font='700 32px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('Büyütülmüş görünüm',18,24);
 const drawTube=(pts,width)=>{
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));
  ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#9c5646';ctx.lineWidth=width+5;ctx.stroke();
  const g=ctx.createLinearGradient(0,90,0,190);g.addColorStop(0,'#ffe0b3');g.addColorStop(.55,'#eab58e');g.addColorStop(1,'#bb735f');
  ctx.strokeStyle=g;ctx.lineWidth=width;ctx.stroke();
  ctx.strokeStyle='rgba(255,235,200,.65)';ctx.lineWidth=2.7;ctx.stroke();
 };
 drawTube([[26,145],[104,145],[150,135]],24);
 drawTube([[149,135],[182,103],[215,99],[235,109]],14);
 drawTube([[150,135],[188,168],[222,172],[240,158]],14);
 const sacs=[
  [237,85,25,28,-.18],[265,77,28,24,.35],[293,95,24,30,-.4],[279,123,29,27,.1],[245,120,26,23,-.25],
  [238,155,26,26,.15],[268,153,27,24,-.25],[289,177,28,26,.24],[257,194,26,27,-.1],[230,187,24,23,.1]
 ];
 // Anatomical cutaway: irregular expanded air sacs arranged like a small bunch.
 for(const [cx,cy,rx,ry,rotation] of sacs){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(rotation);
  const g=ctx.createRadialGradient(-rx*.36,-ry*.40,2,0,0,Math.max(rx,ry)*1.12);
  g.addColorStop(0,'#ffe0d1');g.addColorStop(.48,'#efa69d');g.addColorStop(.78,'#cf7e7d');g.addColorStop(1,'#91494e');
  ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,2*Math.PI);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#a96366';ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
 }
 ctx.font='700 29px system-ui,sans-serif';ctx.fillStyle='#f5fbff';ctx.textBaseline='middle';ctx.textAlign='left';
 ctx.fillText('Bronşçuk',18,69);ctx.strokeStyle='#cde4ec';ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(119,75);ctx.lineTo(124,132);ctx.stroke();
 ctx.fillText('Alveol kümesi',205,247);ctx.beginPath();ctx.moveTo(280,234);ctx.lineTo(260,207);ctx.stroke();
 ctx.restore();
}
function drawChest(ctx,im,time,phase){
 const p=phase===0?clamp(time/8,0,1):clamp((time-20)/8,0,1);
 const q=phase===0?smooth(p):1-smooth(p);
 const warped=([x,y])=>[x,warpModel(x,y,q)];
 ctx.clearRect(0,0,W,H);
 // Tile only on x, preserve the detailed tissue texture, no geometric substitute.
 for(let x=0;x<W;x+=21){
   const sw=Math.min(21,W-x),mid=x+sw/2;
   const rel=(mid-687)/302,diaphragm=898+Math.min(1,rel*rel)*101;
   const ys=[0,465,diaphragm,H];
   for(let j=0;j<3;j++){
     const y=ys[j],h=ys[j+1]-y,dY=warpModel(mid,y,q),dH=warpModel(mid,ys[j+1],q)-dY;
     ctx.drawImage(im,x,y,sw,h,x,dY,sw+.4,dH+.35);
   }
 }
 const color=phase===0?AIR_IN:AIR_OUT;
 branches.forEach((route,bi)=>{
  tube(ctx,route,warped,color);
  const n=6;
  for(let k=0;k<n;k++){
   const travel=p*1.45-k*.12;
   if(travel<0||travel>1)continue;
   const t=phase===0?travel:1-travel;
   if(bi===1&&t<.69)continue;
   const [px,py]=warped(pathAt(route,t));
   particle(ctx,px,py,11+(k%2)*2,color);
  }
  // Direction arrows are static cues, particles move on the same path.
  const ta=phase===0?(bi===0?.47:.76):(bi===0?.47:.82);
  const tb=ta+(phase===0?.055:-.055);
  arrow(ctx,warped(pathAt(route,ta)),warped(pathAt(route,tb)),color,6);
 });
 callout(ctx,"Burun",135,162,475,185);
 callout(ctx,"Yutak",1095,257,...warped([635,270]),"right");
 callout(ctx,"Gırtlak",1095,335,...warped([672,350]),"right");
 callout(ctx,"Soluk borusu",1110,465,...warped([697,490]),"right");
 callout(ctx,"Bronşlar",1295,670,...warped([757,670]),"right");
 callout(ctx,"Bronşçuklar",1389,751,...warped([897,724]),"right");
 // Distal tiny bronchial tip is shown in the separate magnified cluster.
 const [tx,ty]=warped([894,856]);ctx.save();
 ctx.beginPath();ctx.arc(tx,ty,18,0,2*Math.PI);ctx.strokeStyle='#9de9fa';ctx.lineWidth=3;ctx.stroke();
 ctx.setLineDash([9,7]);ctx.beginPath();ctx.moveTo(tx+17,ty);ctx.lineTo(1032,855);ctx.stroke();ctx.restore();
 alveolCluster(ctx,1032,805,402,257);
 callout(ctx,"Akciğerler",95,738,...warped([454,760]));
 callout(ctx,"Diyafram",120,974,...warped([560,939]),"left","#ffd39c");
 // Visible direction of the muscle movement, without overlaying airway contours.
 const dy=warpModel(687,910,q);
 const arrowStart=phase===0?dy-43:dy+43;
 arrow(ctx,[690,arrowStart],[690,dy],color,9);
 return {expansion:q,diaphragmY:warpModel(687,898,q),particleProgress:p};
}
function drawGas(ctx,im,time){
 const p=clamp((time-8)/12,0,1);
 ctx.drawImage(im,0,0,W,H);
 // O2: alveolar lumen to vessel. CO2: capillary to alveolar lumen.
 const oRoute=[[825,620],[819,755],[807,882],[800,925],[810,984]];
 const cRoute=[[556,981],[558,938],[558,899],[551,761],[545,630]];
 tube(ctx,oRoute,x=>x,OXY);tube(ctx,cRoute,x=>x,CO2);
 arrow(ctx,[900,756],[900,958],OXY,11);arrow(ctx,[475,938],[475,743],CO2,11);
 for(let k=0;k<3;k++){
   let u=(p*2.25+k*.33)%1;let a=pathAt(oRoute,u),b=pathAt(cRoute,(u+.12)%1);
   particle(ctx,a[0],a[1],31,OXY,"O₂");particle(ctx,b[0],b[1],33,CO2,"CO₂");
 }
 alveolCluster(ctx,1007,12,430,274);
 callout(ctx,"Alveol (hava kesesi)",1065,400,1040,458,"right");
 callout(ctx,"Kılcal damar",1350,1002,1120,875,"right");
 return {gasProgress:p,oxygenY:pathAt(oRoute,(p*2.25)%1)[1],co2Y:pathAt(cRoute,(p*2.25+.12)%1)[1]};
}
export function mountRespirationLab(host,id,options={}){
 if(String(id)!=="7.13")throw new Error("Solunum modeli 7.13 içindir.");
 const wrap=document.createElement('section');wrap.className='r37r';wrap.dataset.labBodySystems='7.13';wrap.setAttribute('aria-label','Solunum sistemi hareketli gözlem modeli');
 wrap.innerHTML=`
 <header class="r37r-head"><div><span class="r37r-kicker">7. SINIF · FB.7.3.6</span><h2>Solunum sistemi</h2></div><span class="r37r-badge">Canlı animasyon modeli</span></header>
 <nav class="r37r-stages" aria-label="Solunum basamakları">${stages.map((s,i)=>`<button type="button" data-stage="${i}" aria-current="${i===0?'step':'false'}"><span>${i+1}</span>${s.title}</button>`).join('')}</nav>
 <section class="r37r-visual" aria-label="Hava yolları ve gaz alışverişi">
 <div class="r37r-visualhead"><strong data-stage-tag></strong><strong class="r39r-board-title" data-board-title></strong><span class="r39r-board-caption" data-board-caption></span><span data-clock>00:00 / 00:28</span></div>
 <canvas width="${W}" height="${H}" aria-label="Hava yolları, bronşlar, bronşçuklar, alveol kümeleri, akciğer, diyafram ve gaz alışverişi modeli"></canvas>
 <div class="r37r-loading" role="status">İllüstrasyonlar yükleniyor…</div>
 <div class="r37r-legend" data-legend></div>
 </section>
 <div class="r37r-caption" aria-live="polite"><strong data-stage-title></strong><span data-stage-detail></span></div>
 <div class="r37r-controls" role="group" aria-label="Animasyon denetimleri">
 <button type="button" data-action="prev" aria-label="Önceki basamak">‹ Önceki</button>
 <button type="button" data-action="play" class="r37r-main" aria-pressed="false">▶ Bu aşamayı oynat</button>
 <button type="button" data-action="whole" aria-pressed="false">▶ Tümünü oynat</button>
 <button type="button" data-action="next" aria-label="Sonraki basamak">Sonraki ›</button>
 <button type="button" data-action="replay" aria-label="Bu aşamayı baştan oynat" title="Bu aşamayı baştan oynat">↻ <span class="r39r-replay-label">Aşamayı baştan</span></button>
 <button type="button" data-action="reset">Sıfırla</button>
 </div>
 <label class="r37r-timeline"><span>Animasyon zamanı</span><input type="range" min="0" max="28" step="0.1" value="0" aria-label="Animasyon zamanı"></label>
 <details class="r37r-note"><summary>Gözlem defteri <span data-count>0 / 3</span></summary><div class="r37r-noteinner"><label>Gözlem notun (isteğe bağlı)<textarea rows="2" placeholder="Gözlediğin değişimi yaz"></textarea></label><button type="button" data-action="record">Gözlemi kaydet</button><div data-records></div></div></details>
 <div class="r37r-feedback" role="status" aria-live="polite"></div>
 <p class="r37r-foot">Temsilî model; organlar, gaz tanecikleri ve süre ölçekli değildir. Gaz alışverişi soluk alıp verme boyunca sürer; anlaşılması için bir bölümde büyütülmüştür. Damar renkleri temsilidir; kan gerçekte kırmızıdır.</p>`;
 host.replaceChildren(wrap);
 const $=s=>wrap.querySelector(s), canvas=$('canvas'),ctx=canvas.getContext('2d'),air=img('resp-airway.webp'),gas=img('resp-alveolus.webp'),slider=$('input[type=range]');
 let time=0,phase=-1,running=false,raf=0,last=null,lastFrame=0,disposed=false,loaded=false,records=new Map(),autoRun=false,completed=new Set();
 const legendHtml=i=>(i===1?`<span><i style="background:${OXY}"></i> Oksijen: alveol → kan</span><span><i style="background:${CO2}"></i> Karbondioksit: kan → alveol</span>`:`<span><i style="background:${i===0?AIR_IN:AIR_OUT}"></i> ${i===0?'İçeri giren hava':'Dışarı çıkan hava'}</span><span>Diyafram ve akciğerlerin hareketini izle.</span>`)+'<span class="r40r-mobile-key">Büyütülmüş görünüm: Bronşçuk ucu → alveol kümesi</span>';
 function setPhase(i){
  if(phase===i)return;phase=i;
  const s=stages[i];$('[data-stage-tag]').textContent=s.tag;$('[data-board-title]').textContent=s.title;$('[data-board-caption]').textContent=["Diyafram düzleşir; hava bronşçuklardan alveollere ulaşır.","Alveollerde oksijen kana, karbondioksit alveole geçer.","Diyafram kubbeleşir; hava alveollerden dışarı çıkar."][i];$('[data-stage-title]').textContent=s.title;$('[data-stage-detail]').textContent=s.detail;$('[data-legend]').innerHTML=legendHtml(i);
  wrap.querySelectorAll('[data-stage]').forEach(b=>{b.setAttribute('aria-current',Number(b.dataset.stage)===i?'step':'false');b.classList.toggle('is-done',completed.has(Number(b.dataset.stage)))});
  $('[data-action=prev]').disabled=i===0;$('[data-action=next]').disabled=i===2;
  $('textarea').value=records.get(i)?.note||'';
 }
 function render(){
  const i=time<8?0:time<20?1:2;setPhase(i);
  slider.value=String(time);$('[data-clock]').textContent='00:'+String(Math.floor(time)).padStart(2,'0')+' / 00:28';
  if(!loaded)return;
  const metrics=i===1?drawGas(ctx,gas,time):drawChest(ctx,air,time,i);
  canvas.dataset.phase=String(i);canvas.dataset.time=time.toFixed(2);
  // Expose current rendered geometry as observation evidence, not mutable state.
  for(const [k,v] of Object.entries(metrics))canvas.dataset[k]=Number(v).toFixed(3);
 }
 function syncTransport(){const one=$('[data-action=play]'),whole=$('[data-action=whole]');one.textContent=running&&!autoRun?'❚❚ Duraklat':'▶ Bu aşamayı oynat';one.setAttribute('aria-pressed',String(running&&!autoRun));whole.textContent=running&&autoRun?'❚❚ Duraklat':autoRun?'▶ Tümüne devam et':'▶ Tümünü oynat';whole.setAttribute('aria-pressed',String(running&&autoRun));}
 function stop(){running=false;last=null;if(raf)cancelAnimationFrame(raf);raf=0;syncTransport()}
 function frame(now){
  if(!running||disposed)return;
  if(last===null)last=now;
  const delta=Math.min(100,now-last);last=now;const limit=autoRun?28:stages[phase].end-.001; const previous=phase;time=Math.min(limit,time+delta/1000); if(time>=stages[previous].end-.001)completed.add(previous);
  if(now-lastFrame>=30||time===28){render();lastFrame=now;}
  if(time>=limit){const all=autoRun;autoRun=false;stop();wrap.querySelectorAll('[data-stage]').forEach(b=>b.classList.toggle('is-done',completed.has(Number(b.dataset.stage))));$('.r37r-feedback').textContent=all?'Solunum döngüsü tamamlandı.':'Aşama tamamlandı.';return}
  raf=requestAnimationFrame(frame);
 }
 function play(){
  if(!loaded){$('.r37r-feedback').textContent='Görsellerin yüklenmesini bekle.';return}
  if(running){stop();return}
  if(time>=stages[phase].end-.002&&!autoRun)time=stages[phase].start;else if(time>=28)time=0;running=true;last=null;syncTransport();raf=requestAnimationFrame(frame);
 }
 function jump(i){autoRun=false;stop();time=stages[clamp(i,0,2)].start;render()}
 function notify(){const p=getProgress();$('[data-count]').textContent=p.count+' / 3';$('[data-records]').replaceChildren(...Array.from(records.entries()).map(([i,r])=>{const d=document.createElement('p'),b=document.createElement('strong');b.textContent=stages[i].title+': ';d.append(b,document.createTextNode(r.observation+(r.note?' · '+r.note:'')));return d}));options.onProgress?.(p)}
 function getProgress(){return {count:records.size,completed:records.size===3}}
 function record(){stop();if(!loaded)return;records.set(phase,{observation:stages[phase].observation,note:$('textarea').value.trim()});notify();$('.r37r-feedback').textContent='Gözlem kaydedildi.'}
 function reset(){autoRun=false;stop();completed.clear();records.clear();time=0;phase=-1;render();notify();$('.r37r-feedback').textContent='Model sıfırlandı.'}
 function click(e){const b=e.target.closest('button');if(!b||!wrap.contains(b))return;if(b.dataset.stage!==undefined){jump(Number(b.dataset.stage));return}switch(b.dataset.action){case 'prev':jump(phase-1);break;case 'next':jump(phase+1);break;case 'play':if(autoRun){autoRun=false;stop()}play();break;case 'whole':if(autoRun){play();break}stop();completed.clear();time=0;phase=-1;autoRun=true;render();play();break;case 'replay':autoRun=false;stop();time=stages[phase].start;render();play();break;case 'reset':reset();break;case 'record':record();break}}
 function seek(){autoRun=false;stop();time=Number(slider.value);render()}
 function visibility(){if(document.hidden)stop()}
 wrap.addEventListener('click',click);slider.addEventListener('input',seek);document.addEventListener('visibilitychange',visibility);
 Promise.all([air.decode(),gas.decode()]).then(()=>{if(disposed)return;loaded=true;$('.r37r-loading').hidden=true;render()}).catch(()=>{if(disposed)return;$('.r37r-loading').textContent='İllüstrasyonlar yüklenemedi. Deneyi yeniden açmayı dene.';$('.r37r-feedback').textContent='Model görselleri açılamadı.'});
 render();notify();
 return {record,reset,getProgress,dispose(){if(disposed)return;stop();disposed=true;wrap.removeEventListener('click',click);slider.removeEventListener('input',seek);document.removeEventListener('visibilitychange',visibility);wrap.remove()}};
}
