/* Name-anchored Egypt screenshot import. OCR stays in the visitor's browser. */
(()=>{'use strict';
const el=id=>document.getElementById(id),BUILDINGS=[
{id:'papyrus',name:'파피루스 들판',aliases:['파피루스들판','파피루스밭','파피루스농장'],resource:'파피루스',city:'PapyrusField_Average'},
{id:'goldmine',name:'금광',aliases:['금광'],resource:'금',city:'GoldMine_Average'},
{id:'premiumPapyrus',name:'호화 파피루스 밭',aliases:['호화파피루스밭','호화파피루스들판','고급파피루스밭','고급파피루스들판'],city:'PapyrusField_Premium'},
{id:'premiumGold',name:'호화 금광',aliases:['호화금광','고급금광'],city:'GoldMine_Premium'},
{id:'press',name:'파피루스 압축장',aliases:['파피루스압축장','파피루스압착소','파피루스제작소','파피루스공방'],city:'Workshop_PapyrusPress'},
{id:'smith',name:'금세공인',aliases:['금세공인','금세공소','금세공장'],city:'Workshop_Goldsmith'},
{id:'smallhome',name:'소형 집',aliases:['소형집','작은주택','소형주택'],home:'Home_Small'},
{id:'home',name:'주택',aliases:['주택'],home:'Home_Average'},
{id:'premiumhome',name:'호화 주택',aliases:['호화주택'],home:'Home_Premium'}
,{id:'well',name:'소형 우물',aliases:['소형우물','작은우물'],city:'Irrigation_SmallWell'},{id:'channel',name:'수로',aliases:['수로'],city:'Irrigation_Channel'},{id:'hall',name:'시청',aliases:['시청'],city:'City_CityHall'},{id:'oasis',name:'오아시스',aliases:['오아시스'],city:'Irrigation_Oasis'},{id:'pump',name:'물 펌프',aliases:['물펌프','양수기'],city:'Irrigation_WaterPump'},{id:'irrigation',name:'관개 시설',aliases:['관개시설'],city:'Irrigation_IrrigationStation'},{id:'fountain',name:'분수',aliases:['분수'],city:'Irrigation_Fountain'},{id:'premiumgold',name:'호화 금광',aliases:['호화금광','고급금광'],city:'GoldMine_Premium'},{id:'premiumfield',name:'호화 파피루스 밭',aliases:['호화파피루스밭','고급파피루스밭'],city:'PapyrusField_Premium'}],STOCKS=[{name:'데벤',target:'deben'},...resourceOrder.map(name=>({name,target:name})),...productOrder.map(name=>({name,target:name}))];
let worker=null,busy=false,findings=[];
const clean=s=>String(s).replace(/\s|[·:：]/g,'');
function status(s,bad=false){el('photoStatus').textContent=s;el('photoStatus').classList.toggle('bad',bad);}
async function engine(){if(worker)return worker;if(!window.Tesseract)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>reject(new Error('인식 엔진을 불러오지 못했습니다. 인터넷 연결을 확인하세요.'));document.head.append(s);});worker=await Tesseract.createWorker('kor+eng',1,{logger:()=>{}});return worker;}
function quantity(s){if(String(s).trim()==='')return null;const n=parseAmountInput(String(s).replace(/[Oo]/g,'0'));return n!==null&&n>=0&&n<=1e12?n:null;}
function matchBuilding(s){const text=clean(s);const exact=BUILDINGS.filter(b=>b.aliases.some(a=>text.includes(a))&&(!/호화|고급/.test(text)||/호화|고급/.test(b.name)));exact.sort((a,b)=>Math.max(...b.aliases.map(x=>x.length))-Math.max(...a.aliases.map(x=>x.length)));return exact[0]||null;}
function entry(id,label,value,extra={}){return {id,label,value,...extra};}
function parseStockLines(lines){const out=[];for(const line of lines){const text=clean(line.text),candidates=STOCKS.filter(s=>text.includes(clean(s.name))).sort((a,b)=>b.name.length-a.name.length),s=candidates[0];if(!s)continue;let after=text.slice(text.indexOf(clean(s.name))+clean(s.name).length);if(!/\d/.test(after)&&line.bbox){const p=line.bbox,next=lines.filter(l=>l.bbox&&l.bbox.y0>=p.y1&&l.bbox.y0-p.y1<(p.y1-p.y0)*2&&Math.abs(l.bbox.x0-p.x0)<30).sort((a,b)=>a.bbox.y0-b.bbox.y0)[0];after=next?.text||'';}const m=after.match(/^\s*(\d[\d,]*(?:\.\d+)?\s*[KkMm]?)\s*$/);if(m){const n=quantity(m[1]);if(n!==null)out.push(entry('stock_'+s.target,s.name+' 보유량',n,{kind:'stock',target:s.target}));}}return out;}
function parseBuildingLines(lines,width,height){const out=[];for(const line of lines){const b=matchBuilding(line.text);if(!b)continue;const p=line.bbox||{},rowHeight=Math.max(15,(p.y1||0)-(p.y0||0)),below=lines.filter(l=>l.bbox&&l.bbox.y0>=(p.y1||0)&&l.bbox.y0<(p.y1||0)+rowHeight*2.5&&Math.abs(l.bbox.x0-(p.x0||0))<rowHeight),above=lines.filter(l=>l.bbox&&l.bbox.y1<(p.y0||0)&&l.bbox.y1>(p.y0||0)-rowHeight*4&&l.bbox.x0>(p.x0||0)+rowHeight*2&&l.bbox.x0<(p.x0||0)+rowHeight*8),lv=below.map(l=>l.text).join(' ').match(/(?:Lv\.?|레벨)\s*([1-6])(?!\d)/i),count=above.map(l=>l.text).join(' ').match(/[x×X]\s*(\d{1,4})(?!\d)/);const group=b.id+'_'+Math.round(p.x0||0)+'_'+Math.round(p.y0||0);out.push(entry(group+'_lv',b.name+' 레벨',lv?Number(lv[1]):null,{kind:'building',building:b.id,field:'lv',group,anchor:p,needsReview:!lv}));out.push(entry(group+'_count',b.name+' 수량',count?Number(count[1]):null,{kind:'building',building:b.id,field:'count',group,anchor:p,needsReview:!count}));}return out;}
function visualEntries(rows,kind){return rows.flatMap(r=>{if(kind==='stocks')return [entry('stock_'+r.target,(r.target==='deben'?'데벤':r.target)+' 보유량',r.value,{kind:'stock',target:r.target,needsReview:r.needsReview,candidates:r.candidates||[],box:r.box,numberKind:r.numberKind})];const b=BUILDINGS.find(b=>b.id===r.building);if(!b)return [];const group=b.id+'_'+r.anchor.x+'_'+r.anchor.y,label=b.name;return ['lv','count'].map(field=>{const reading=r[field==='lv'?'lvReading':'countReading'];return entry(group+'_'+field,label+(field==='lv'?' 레벨':' 수량'),r[field],{kind:'building',building:b.id,field,group,anchor:{x0:r.anchor.x,y0:r.anchor.y},needsReview:r[field]===null||reading?.needsReview,candidates:reading?.candidates||[],box:field==='lv'?r.lvBox:reading?.box,previewBox:field==='count'?{x:r.anchor.x+75,y:r.anchor.y-65,w:60,h:65}:r.lvBox,numberKind:field==='lv'?'light':'dark'});});});}
function numberCrop(canvas,box,mode='original'){
 const x=Math.max(0,Math.floor(box.x)),y=Math.max(0,Math.floor(box.y)),w=Math.min(Math.ceil(box.w),canvas.width-x),h=Math.min(Math.ceil(box.h),canvas.height-y);
 if(w<=0||h<=0)return null;const cv=document.createElement('canvas');cv.width=w*4+24;cv.height=h*4+24;const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='white';c.fillRect(0,0,cv.width,cv.height);c.drawImage(canvas,x,y,w,h,12,12,w*4,h*4);
 if(mode!=='original'){const d=c.getImageData(12,12,w*4,h*4);for(let i=0;i<d.data.length;i+=4){const gray=.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2],v=mode==='light'?(gray>145?0:255):(gray<155?0:255);d.data[i]=d.data[i+1]=d.data[i+2]=v;}c.putImageData(d,12,12);}return cv;
}
async function refineNumbers(w,canvas,rows){
 await w.setParameters({tessedit_char_whitelist:'0123456789.,KkMm',tessedit_pageseg_mode:'7'});
 try{for(const f of rows){if(!f.box||f.value!==null&&!f.needsReview)continue;const readings=[];for(const mode of ['original',f.numberKind==='dark'?'dark':'light']){const cv=numberCrop(canvas,f.box,mode);if(!cv)continue;const text=(await w.recognize(cv)).data.text.trim(),n=quantity(text);if(n!==null&&(f.kind!=='building'||Number.isInteger(n))&&(f.field!=='lv'||Number.isInteger(n)&&n>=1&&n<=6))readings.push(n);}
 const candidates=[...new Set([...(f.candidates||[]),...(f.value===null?[]:[f.value]),...readings])];f.candidates=candidates;
 if(readings.length===2&&readings[0]===readings[1]){if(candidates.length===1){f.value=readings[0];f.candidates=[readings[0]];f.needsReview=false;}else f.needsReview=true;}else if(candidates.length){if(f.value===null&&candidates.length===1)f.value=candidates[0];f.needsReview=true;}
 }}finally{await w.setParameters({tessedit_char_whitelist:'',tessedit_pageseg_mode:'11'});}
}
function mergeFindings(additions){for(const f of additions){const prior=findings.find(p=>p.source===f.source&&(f.kind==='stock'?p.kind==='stock'&&p.target===f.target:p.building===f.building&&p.field===f.field&&Math.abs((p.anchor?.y0||0)-(f.anchor?.y0||0))<25&&Math.abs((p.anchor?.x0||0)-(f.anchor?.x0||0))<25));if(!prior){findings.push(f);continue;}if(f.value===null||f.value===undefined)continue;if(prior.value===null||prior.value===undefined){prior.value=f.value;prior.needsReview=!!f.needsReview;}else if(prior.value!==f.value){prior.needsReview=true;prior.candidates=[...new Set([prior.value,f.value,...(prior.candidates||[])])];}}}
// Overlapping scrolling screenshots show the same card at different positions.
// Preserve its count once by matching a building and its displayed level.
function dedupePhotoPages(){
 const grouped=new Map(),seen=new Map(),removed=new Set();
 for(const f of findings){if(f.kind!=='building'||!f.group)continue;if(!grouped.has(f.group))grouped.set(f.group,{building:f.building,source:f.source});grouped.get(f.group)[f.field]=f;}
 for(const [group,card] of grouped){const lv=card.lv?.value;
  if(!Number.isInteger(lv)||lv<1||lv>6)continue;
  const key=card.building+'_'+lv,previous=seen.get(key);
  if(!previous){seen.set(key,{group,card});continue;}
  if(previous.card.source===card.source)continue;
  if(previous.card.count&&card.count){
   const old=previous.card.count,other=card.count;
   const options=[...new Set([...(old.candidates||[]),...(other.candidates||[]),old.value,other.value].filter(n=>n!==null&&n!==undefined))];
   if(old.value!==other.value){old.value=null;old.needsReview=true;old.candidates=options;}
   else if(other.needsReview){old.needsReview=true;old.candidates=options;}
  }
  if(previous.card.lv&&card.lv&&(previous.card.lv.needsReview||card.lv.needsReview)){
   previous.card.lv.needsReview=true;previous.card.lv.candidates=[...new Set([...(previous.card.lv.candidates||[]),...(card.lv.candidates||[]),lv])];
  }
  removed.add(group);
 }
 if(removed.size)findings=findings.filter(f=>!removed.has(f.group));
}
function reviewGroups(){
 const groups=new Map();
 findings.forEach((f,i)=>{
  const key=f.group||'stock_'+i;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({...f,index:i});
 });
 return [...groups.values()];
}
function validReading(f,value){
 const n=quantity(value);
 return n!==null&&(f.kind!=='building'||Number.isInteger(n))&&(f.field!=='lv'||n>=1&&n<=6);
}
function initialReviewValue(f){return f.needsReview&&f.candidates?.length>1?'':f.value??'';}
function reviewField(f){
 const i=f.index,label=f.field==='lv'?'레벨':f.field==='count'?'수량':'보유량';
 const options=f.candidates?.length&&(f.needsReview||f.candidates.length>1)
  ?'<div class="photo-candidates">'+f.candidates.map(n=>'<button type="button" data-photo-pick="'+i+'" data-photo-number="'+n+'" aria-pressed="'+(initialReviewValue(f)===n)+'">'+n+'</button>').join('')+'</div>':'';
 return '<label class="photo-reading"><span>'+label+'</span><input type="text" inputmode="'+(f.kind==='building'?'numeric':'decimal')+'" placeholder="직접 입력" data-photo-value="'+i+'" value="' +initialReviewValue(f)+'"></label>'+options+
  (f.preview?'<img class="photo-preview" src="'+f.preview+'" alt="'+label+' 원본 숫자 확대">':'');
}
function render(){
 const groups=reviewGroups();
 el('photoReview').innerHTML=groups.length?'<table class="photo-table"><thead><tr><th>적용</th><th>항목</th><th>인식값 · 수정 가능</th></tr></thead><tbody>'+
 groups.map(fields=>{
  const f=fields[0],building=BUILDINGS.find(b=>b.id===f.building);
  const label=building?.name||f.label;
  const complete=completeGroup(fields)&&fields.every(g=>validReading(g,initialReviewValue(g)));
  const certain=complete&&fields.every(g=>!g.needsReview);
  return '<tr><td><label class="photo-select"><input type="checkbox" data-photo-check="'+f.index+'" '+(certain?'checked ':'')+(complete?'':'disabled ')+'aria-label="'+safeText(label)+' 적용"></label></td><td>'+safeText(label)+
   (certain?'':'<small class="photo-caution">추가 확인 필요</small>')+'</td><td><div class="photo-readings">'+
   fields.map(g=>'<div>'+reviewField(g)+'</div>').join('')+'</div></td></tr>';
 }).join('')+'</tbody></table><p class="photo-description">원본과 비교한 뒤 적용할 항목에 체크하세요.</p>':'';
 el('photoReviewActions').hidden=!groups.length;
 syncReviewActions();
 el('photoWorkshopHelp').hidden=!findings.some(f=>f.building==='press'||f.building==='smith');
}
function mergeStockPages(){
 const stocks=new Map();
 for(const f of findings.filter(f=>f.kind==='stock')){
  if(!stocks.has(f.target))stocks.set(f.target,[]);
  stocks.get(f.target).push(f);
 }
 findings=findings.filter(f=>f.kind!=='stock');
 for(const rows of stocks.values()){
  const preferred=rows.find(f=>f.value!==null&&!f.needsReview)||rows.find(f=>f.value!==null)||rows[0];
  const values=[...new Set(rows.map(f=>f.value).filter(v=>v!==null))];
  const candidates=[...new Set([...values,...rows.flatMap(f=>f.candidates||[])])];
  findings.push(values.length>1?{...preferred,value:null,needsReview:true,candidates}:preferred);
 }
}
async function scanPhoto(file,source){
 if(!file.type.startsWith('image/')||file.size>20*1024*1024)throw new Error('20MB 이하 이미지 파일을 선택하세요.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise((resolve,reject)=>{
   image.onload=resolve;image.onerror=()=>reject(new Error('사진을 열 수 없습니다.'));image.src=url;
  });
  const canvas=document.createElement('canvas');
  canvas.height=709;canvas.width=Math.round(image.naturalWidth*709/image.naturalHeight);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  await new Promise(resolve=>setTimeout(resolve,0));
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  const {kind,rows:visual}=window.EgyptPhotoVision?.recognizeScreen(pixels)||{kind:'stocks',rows:[]};
  const isBuilding=kind==='buildings';
  const stocks=visual.filter(f=>f.numberKind==='dark');
  const withSource=f=>({...f,source,group:f.group?source+'_'+f.group:undefined});
  const local=visualEntries(visual,isBuilding?'buildings':'stocks').map(withSource);
  for(const f of local){
   const box=f.previewBox||f.box,cv=box&&numberCrop(canvas,box);
   if(cv)f.preview=cv.toDataURL('image/png');
  }
  findings.push(...local);
  if(!visual.length||visual.needsOCR||(!isBuilding&&!stocks.length)||local.some(f=>f.value===null||f.needsReview)){
   try{
    const w=await engine();
    await refineNumbers(w,canvas,local);
    const {data}=await w.recognize(canvas),lines=data.lines||[];
    const additions=isBuilding||!stocks.length
     ?parseBuildingLines(lines,canvas.width,canvas.height):[];
    if(!isBuilding&&additions.some(f=>f.field==='lv'&&f.value!==null)){
     findings=findings.filter(f=>f.source!==source);
    }
    mergeFindings((isBuilding||additions.some(f=>f.field==='lv'&&f.value!==null)?additions:parseStockLines(lines)).map(withSource));
   }catch{
    if(!local.length)throw new Error('건물과 보유량을 읽지 못했습니다.');
    return '추가 문자 인식 실패';
   }
  }
  if(!findings.some(f=>f.source===source))throw new Error('건물과 보유량을 읽지 못했습니다.');
  return '';
 }finally{URL.revokeObjectURL(url);}
}
const photoPrompt='건물 목록과 보유량 화면을 함께 또는 따로 선택하세요.';
async function scan(){
 if(busy)return;
 const files=Array.from(el('photoFiles').files||[]);
 if(!files.length){status('사진을 선택해 주세요.',true);return;}
 const errors=[];
 busy=true;el('photoScan').disabled=true;
 findings=[];render();syncClear();
 try{
  for(const [i,file] of files.entries()){
   const progress='사진 '+(i+1)+' / '+files.length;
   status(progress+' · 화면 종류와 숫자 확인 중…');
   try{
    const warning=await scanPhoto(file,'photo_'+i);
    if(warning)errors.push(progress+' · '+warning);
   }catch(e){errors.push(progress+' · '+e.message);}
  }
  dedupePhotoPages();mergeStockPages();render();
  const groups=reviewGroups();
  const message=groups.length?'인식 항목 '+groups.length+'개 · 사진과 비교한 뒤 적용하세요.':'읽을 수 있는 건물과 보유량이 없습니다.';
  status([message,...errors].join(' / '),!findings.length);
 }finally{busy=false;el('photoScan').disabled=false;syncClear();syncReviewActions();}
}
function applyResourceBuildings(name,rows){
 const source=app.resources[name],detail=app.resourceDetails[name];
 const previous=detail?.rows?.length?detail.rows:[{lv:source.lv,count:source.bldgs,irrigation:source.irrigation??100,hours:''}];
 const imported=rows.flatMap(row=>{
  const matches=previous.filter(config=>config.lv===row.lv&&config.count>0);
  const total=matches.reduce((sum,config)=>sum+config.count,0);
  if(total>0)return matches.map(config=>({...config,count:row.count*config.count/total}));
  const fallback=previous.length===1?previous[0]:null;
  return [{lv:row.lv,count:row.count,irrigation:fallback?.irrigation??source.irrigation??100,hours:fallback?.hours??''}];
 });
 app.resourceDetails[name]={enabled:Boolean(detail?.enabled||source.hourlyRate===''||source.hourlyRate==null),rows:imported};
 source.bldgs=rows.reduce((sum,row)=>sum+row.count,0);
 source.lv=rows[0].lv;
}
function applyPhotoHome(id,rows){
 const levels=new Map();
 for(const row of rows)levels.set(row.lv,(levels.get(row.lv)||0)+row.count);
 const groups=[...levels].sort(([a],[b])=>b-a).map(([lv,count])=>({lv,count}));
 const home=app.city.homes[id];
 home.lv=groups[0].lv;
 home.count=groups.reduce((sum,g)=>sum+g.count,0);
 if(groups.length>1)app.city.photoGroups[id]=groups;
 else delete app.city.photoGroups[id];
}
function completeGroup(fields){
 return fields[0].kind==='stock'||(fields.some(f=>f.field==='lv')&&fields.some(f=>f.field==='count'));
}
function reviewValue(index){return el('photoReview').querySelector('[data-photo-value="'+index+'"]');}
function reviewCheck(index){return el('photoReview').querySelector('[data-photo-check="'+index+'"]');}
function syncReviewActions(){
 const boxes=[...el('photoReview').querySelectorAll('[data-photo-check]')];
 el('photoCheckAll').disabled=busy||!boxes.some(box=>!box.disabled);
 el('photoApply').disabled=busy||!boxes.some(box=>box.checked&&!box.disabled);
}
function updateReviewField(index){
 const fields=reviewGroups().find(group=>group.some(f=>f.index===index));
 if(!fields)return;
 const box=reviewCheck(fields[0].index);
 box.disabled=!completeGroup(fields)||!fields.every(f=>validReading(f,reviewValue(f.index)?.value??''));
 if(box.disabled)box.checked=false;
 syncReviewActions();
}
function apply(){
 if(busy)return;
 const groups=new Map(),stocks=new Map(),skippedBuildings=new Set();
 let applied=0;
 for(const fields of reviewGroups()){
  const first=fields[0],box=reviewCheck(first.index);
  const values=fields.map(f=>quantity(reviewValue(f.index)?.value??''));
  const ready=box?.checked&&!box.disabled&&completeGroup(fields)&&fields.every((f,i)=>validReading(f,values[i]??''));
  if(!ready){
   if(first.kind==='building')skippedBuildings.add(first.building);
   continue;
  }
  applied++;
  if(first.kind==='stock'){stocks.set(first.target,values[0]);continue;}
  if(!groups.has(first.building))groups.set(first.building,[]);
  groups.get(first.building).push(Object.fromEntries(fields.map((f,i)=>[f.field,values[i]])));
 }
 if(!applied){status('적용할 항목에 체크해 주세요.',true);return;}
 for(const [target,value] of stocks){
  if(target==='deben')app.city.debenStock=value;
  else app[resourceOrder.includes(target)?'resources':'products'][target].stock=value;
 }
 app.city.photoGroups??={};
 for(const [id,selected] of groups){
  const b=BUILDINGS.find(b=>b.id===id);
  let rows=selected;
  if(skippedBuildings.has(id)){
   const building=cityData().buildings.find(config=>config.id===(b.home||b.city));
   const levels=new Set(selected.map(row=>row.lv));
   const previous=building?cityGroups(building):[];
   rows=[...selected,...previous.filter(row=>row.n>0&&!levels.has(row.lv)).map(row=>({lv:row.lv,count:row.n}))];
  }
  if(b.home)applyPhotoHome(b.home,rows);
  else if(b.resource){
   applyResourceBuildings(b.resource,rows);
   delete app.city.manual[b.city];delete app.city.photoGroups[b.city];
  }else{
   app.city.manual[b.city]=rows.reduce((sum,row)=>sum+row.count,0);
   app.city.photoGroups[b.city]=rows.map(row=>({lv:row.lv,count:row.count}));
  }
 }
 const notes=[];
 if(groups.has('press')||groups.has('smith'))notes.push('공방별 상품 배정은 생산 계산기에서 확인하세요.');
 if([...groups.keys()].some(id=>{const resource=BUILDINGS.find(b=>b.id===id).resource;return resource&&!resourceDetailEnabled(resource);}))notes.push('직접 입력한 시간당 생산량은 유지됩니다.');
 const message=['사진 입력 완료 · 선택한 '+applied+'개 항목을 적용했습니다.',...notes].join(' ');
 renderAll();saveState();status(message);el('resetStatus').textContent=message;el('photoImportDialog').close();
}
function reset(){
 if(busy)return;
 el('photoFiles').value='';findings=[];render();syncClear();status(photoPrompt);
}
function syncClear(){
 const count=el('photoFiles').files.length;
 el('photoFiles').disabled=busy;
 el('photoReset').disabled=busy||(!count&&!findings.length);
}
el('photoReview').onclick=e=>{
 const button=e.target.closest('[data-photo-pick]');
 if(!button)return;
 const i=Number(button.dataset.photoPick),n=Number(button.dataset.photoNumber);
 el('photoReview').querySelector('[data-photo-value="'+i+'"]').value=n;
 for(const b of el('photoReview').querySelectorAll('[data-photo-pick="'+i+'"]')){
  b.setAttribute('aria-pressed',String(Number(b.dataset.photoNumber)===n));
 }
 updateReviewField(i);
};
el('photoReview').oninput=e=>{
 if(e.target.dataset.photoValue!==undefined)updateReviewField(Number(e.target.dataset.photoValue));
};
el('photoReview').onchange=syncReviewActions;
el('photoCheckAll').onclick=()=>{
 for(const box of el('photoReview').querySelectorAll('[data-photo-check]:not(:disabled)'))box.checked=true;
 syncReviewActions();
};
el('photoFiles').onchange=()=>{
 findings=[];render();syncClear();
 const count=el('photoFiles').files.length;
 status(count?'사진 '+count+'장 선택됨':photoPrompt);
};
el('photoImportBtn').onclick=()=>el('photoImportDialog').showModal();
el('photoImportClose').onclick=()=>el('photoImportDialog').close();
el('photoScan').onclick=scan;
el('photoApply').onclick=apply;
el('photoReset').onclick=reset;
})();
