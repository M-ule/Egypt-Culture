const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
function harness(app){const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{files:[],disabled:false,innerHTML:'',textContent:'',classList:{toggle(){}},setAttribute(k,v){this[k]=v;},querySelector:get,querySelectorAll(){return [];}});return nodes.get(id);};const env={app,window:{},document:{getElementById:get,querySelector:get,createElement:()=>createCanvas(1,1)},resourceOrder:[],productOrder:[],safeText:s=>s,parseAmountInput:s=>/^\d+(\.\d+)?$/.test(s)?Number(s):null};vm.createContext(env);const source=fs.readFileSync(require('node:path').join(__dirname,'../photo-import.js'),'utf8').replace(/\}\)\(\);\s*$/, 'window.testAPI={refineNumbers,render,reviewGroups,matchBuilding,dedupePhotoPages,mergeStockPages,applyResourceBuildings,applyPhotoHome,getRows:()=>findings,setRows:r=>findings=r};})();');vm.runInContext(source,env);return {api:env.window.testAPI,get,env};}
test('numeric crop OCR disagreement retains candidates and review warning',async()=>{const {api}=harness(),canvas=createCanvas(100,40),params=[],texts=['300','30'],rows=[{kind:'stock',value:null,needsReview:true,box:{x:1,y:1,w:60,h:25},numberKind:'dark'}];await api.refineNumbers({setParameters:async p=>params.push(p),recognize:async()=>({data:{text:texts.shift()}})},canvas,rows,'stocks');assert.equal(rows[0].value,null);assert.deepEqual([...rows[0].candidates],[300,30]);assert.equal(rows[0].needsReview,true);assert.equal(params.at(-1).tessedit_char_whitelist,'');});
test('two crop readings recover missing values including zero',async()=>{for(const value of [0,40932]){const {api}=harness(),rows=[{kind:'stock',value:null,needsReview:true,box:{x:1,y:1,w:60,h:25},numberKind:'dark'}];await api.refineNumbers({setParameters:async()=>{},recognize:async()=>({data:{text:String(value)}})},createCanvas(100,40),rows,'stocks');assert.equal(rows[0].value,value);assert.equal(rows[0].needsReview,false);}});
test('one checkbox reviews both building fields and only certain readings are selected',()=>{
 const {api,get}=harness();
 api.setRows([
  {kind:'building',building:'channel',group:'a',field:'lv',value:3},
  {kind:'building',building:'channel',group:'a',field:'count',value:null,needsReview:true,candidates:[3],preview:'data:image/png;base64,AA'},
  {kind:'stock',target:'금',label:'금 보유량',value:0},
 ]);
 api.render();
 const html=get('photoReview').innerHTML;
 assert.equal((html.match(/data-photo-check=/g)||[]).length,2);
 assert.match(html,/data-photo-check="0" disabled aria-label="수로 적용"/);
 assert.match(html,/data-photo-check="2" checked/);
 assert.match(html,/data-photo-value="0" value="3"/);
 assert.match(html,/data-photo-value="1" value=""/);
 assert.match(html,/원본 숫자 확대/);
 get('photoReview').onclick({target:{closest:()=>({dataset:{photoPick:'1',photoNumber:'3'}})}});
 assert.equal(get('[data-photo-value="1"]').value,3);
});

test('actual game resource and irrigation names keep legacy aliases',()=>{
 const {api}=harness();
 for(const [label,id] of [['파피루스 들판','papyrus'],['파피루스 밭','papyrus'],['금광','goldmine'],['물 펌프','pump'],['양수기','pump']])
  assert.equal(api.matchBuilding(label).id,id);
});

test('conflicting inventory photos expose candidates without selecting an amount',()=>{
 const {api,get}=harness();
 api.setRows([100,200,200].map(value=>({kind:'stock',target:'금',label:'금 보유량',value})));
 api.mergeStockPages();api.render();
 assert.equal(api.getRows().length,1);
 assert.deepEqual([...api.getRows()[0].candidates],[100,200]);
 assert.match(get('photoReview').innerHTML,/data-photo-check="0" disabled aria-label/);
});

test('one file input handles overlapping building pages, a stock photo and a failed image',async()=>{
 const {env,get}=harness();
 env.setTimeout=setTimeout;
 let currentFile;
 env.URL={createObjectURL:file=>file.name,revokeObjectURL(){}};
 env.Image=class {
  naturalWidth=1260;
  naturalHeight=709;
  set src(name){currentFile=name;this.onload();}
 };
 env.document.createElement=()=>({
  toDataURL:()=> 'data:image/png;base64,AA',
  getContext:()=>({drawImage(){},fillRect(){},getImageData:()=>({name:currentFile})}),
 });
 env.window.EgyptPhotoVision={recognizeScreen:img=>img.name.startsWith('building')
  ?{kind:'buildings',rows:[{building:'channel',lv:4,count:2,anchor:{x:0,y:50}}]}
  :{kind:'stocks',rows:[{target:'금',value:12345,numberKind:'dark'}]}};
 get('photoFiles').files=[
  ...['building 1','building 2','stocks'].map(name=>({type:'image/png',name,size:100})),
  {type:'text/plain',name:'invalid',size:1},
 ];
 await get('photoScan').onclick();
 assert.match(get('photoStatus').textContent,/인식 항목 2개/);
 assert.match(get('photoStatus').textContent,/사진 4 \/ 4/);
 assert.equal((get('photoReview').innerHTML.match(/data-photo-check=/g)||[]).length,2);
 assert.match(get('photoReview').innerHTML,/12345/);
});

test('two building pages count overlapping cards once and retain different levels',()=>{
 const {api}=harness();const card=(source,group,lv,count)=>[{kind:'building',building:'channel',source,group,field:'lv',value:lv},{kind:'building',building:'channel',source,group,field:'count',value:count}];
 api.setRows([...card('buildings_0','a',6,8),...card('buildings_1','b',6,8),...card('buildings_1','c',5,1)]);api.dedupePhotoPages();assert.equal(api.getRows().length,4);
 api.setRows([...card('buildings_0','a',6,8),...card('buildings_1','b',6,3)]);api.dedupePhotoPages();const count=api.getRows().find(r=>r.field==='count');assert.equal(count.value,null);assert.equal(count.needsReview,true);assert.deepEqual([...count.candidates],[8,3]);
});

test('resource photo updates building counts while preserving the manual rate and matching schedules',()=>{
 const name='금';
 const app={resources:{[name]:{lv:5,bldgs:3,hourlyRate:2000,hours:6}},resourceDetails:{[name]:{enabled:false,rows:[
  {lv:5,count:1,irrigation:50,hours:2},
  {lv:5,count:2,irrigation:100,hours:4},
 ]}}};
 const {api}=harness(app);
 api.applyResourceBuildings(name,[{lv:5,count:6}]);
 assert.equal(app.resourceDetails[name].enabled,false);
 assert.equal(app.resources[name].hourlyRate,2000);
 assert.equal(app.resources[name].hours,6);
 assert.deepEqual(JSON.parse(JSON.stringify(app.resourceDetails[name].rows)),[
  {lv:5,count:2,irrigation:50,hours:2},
  {lv:5,count:4,irrigation:100,hours:4},
 ]);
 app.resources[name].hourlyRate='';
 api.applyResourceBuildings(name,[{lv:5,count:3}]);
 assert.equal(app.resourceDetails[name].enabled,true);
 assert.equal(app.resources[name].bldgs,3);
});

test('home photo retains separate levels, combines matching levels and preserves happiness',()=>{
 const id='Home_Small',home={lv:1,count:2,happiness:71};
 const app={city:{homes:{[id]:home},photoGroups:{}}};
 const {api}=harness(app);
 api.applyPhotoHome(id,[{lv:4,count:2},{lv:3,count:4},{lv:4,count:1}]);
 assert.deepEqual(home,{lv:4,count:7,happiness:71});
 assert.deepEqual(JSON.parse(JSON.stringify(app.city.photoGroups[id])),[{lv:4,count:3},{lv:3,count:4}]);
 api.applyPhotoHome(id,[{lv:5,count:2}]);
 assert.equal(home.lv,5);
 assert.equal(app.city.photoGroups[id],undefined);
 assert.equal(api.matchBuilding('호화 금광').id,'premiumGold');
});


test('check all skips incomplete rows and applies only selected levels and inventory',()=>{
 const id='Irrigation_Channel';
 const app={city:{manual:{[id]:4},photoGroups:{[id]:[{lv:3,count:4}]}},resources:{금:{stock:9}},products:{앙크:{stock:20}}};
 const {api,get,env}=harness(app);
 const card=(group,lv,count)=>[{kind:'building',building:'channel',group,field:'lv',value:lv},{kind:'building',building:'channel',group,field:'count',value:count}];
 api.setRows([...card('a',4,7),...card('b',3,null),{kind:'stock',target:'금',value:66843},{kind:'stock',target:'앙크',value:2812}]);
 api.render();
 const boxes=[{checked:false,disabled:false},{checked:false,disabled:true},{checked:false,disabled:false},{checked:false,disabled:false}];
 const ids=new Map([0,2,4,5].map((id,i)=>[id,boxes[i]]));
 const fields=['4','7','3','','66843','2812'];
 const review=get('photoReview');
 review.querySelectorAll=selector=>selector.includes(':not')?boxes.filter(box=>!box.disabled):boxes;
 review.querySelector=selector=>{
  const index=Number(selector.match(/"(\d+)"/)[1]);
  return selector.includes('photo-check')?ids.get(index):{value:fields[index]};
 };
 env.resourceOrder=['금'];
 env.cityData=()=>({buildings:[{id}]});
 env.cityGroups=()=>[{lv:3,n:4}];
 env.renderAll=()=>{};
 let saves=0;env.saveState=()=>{saves++;};
 get('photoImportDialog').close=()=>{};
 get('photoCheckAll').onclick();
 assert.deepEqual(boxes.map(box=>box.checked),[true,false,true,true]);
 boxes[3].checked=false;
 review.onchange();
 get('photoApply').onclick();
 assert.equal(saves,1);
 assert.deepEqual(JSON.parse(JSON.stringify(app.city.photoGroups[id])),[{lv:4,count:7},{lv:3,count:4}]);
 assert.equal(app.city.manual[id],11);
 assert.equal(app.resources.금.stock,66843);
 assert.equal(app.products.앙크.stock,20);
 assert.match(get('resetStatus').textContent,/선택한 2개 항목/);
});
