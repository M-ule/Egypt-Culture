const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
function harness(app){const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{files:[],disabled:false,innerHTML:'',textContent:'',classList:{toggle(){}},setAttribute(k,v){this[k]=v;},querySelectorAll(){return [];}});return nodes.get(id);};const env={app,window:{},document:{getElementById:get,querySelector:get,createElement:()=>createCanvas(1,1)},resourceOrder:[],productOrder:[],safeText:s=>s,parseAmountInput:s=>/^\d+(\.\d+)?$/.test(s)?Number(s):null};vm.createContext(env);const source=fs.readFileSync(require('node:path').join(__dirname,'../photo-import.js'),'utf8').replace(/\}\)\(\);\s*$/, 'window.testAPI={refineNumbers,render,reviewLabel,matchBuilding,dedupePhotoPages,applyResourceBuildings,getRows:()=>findings,setRows:r=>findings=r};})();');vm.runInContext(source,env);return {api:env.window.testAPI,get};}
test('numeric crop OCR disagreement retains candidates and review warning',async()=>{const {api}=harness(),canvas=createCanvas(100,40),params=[],texts=['300','30'],rows=[{kind:'stock',value:null,needsReview:true,box:{x:1,y:1,w:60,h:25},numberKind:'dark'}];await api.refineNumbers({setParameters:async p=>params.push(p),recognize:async()=>({data:{text:texts.shift()}})},canvas,rows,'stocks');assert.equal(rows[0].value,null);assert.deepEqual([...rows[0].candidates],[300,30]);assert.equal(rows[0].needsReview,true);assert.equal(params.at(-1).tessedit_char_whitelist,'');});
test('two crop readings recover missing values including zero',async()=>{for(const value of [0,40932]){const {api}=harness(),rows=[{kind:'stock',value:null,needsReview:true,box:{x:1,y:1,w:60,h:25},numberKind:'dark'}];await api.refineNumbers({setParameters:async()=>{},recognize:async()=>({data:{text:String(value)}})},createCanvas(100,40),rows,'stocks');assert.equal(rows[0].value,value);assert.equal(rows[0].needsReview,false);}});
test('review pairs building selection and exposes uncertain candidates and source crop',()=>{const {api,get}=harness();api.setRows([{group:'a',label:'레벨',value:3},{group:'a',label:'수량',value:null,needsReview:true,candidates:[3],preview:'data:image/png;base64,AA'},{label:'보유량',value:0}]);api.render();const html=get('photoReview').innerHTML;assert.match(html,/data-photo-check="0" aria-label/);assert.match(html,/data-photo-check="2" checked/);assert.match(html,/photoSkipUncertain/);assert.match(html,/원본 숫자 확대/);assert.match(html,/aria-pressed="false"/);});

test('actual game resource and irrigation names keep legacy aliases',()=>{const {api}=harness();for(const [label,id]of [['파피루스 들판','papyrus'],['파피루스 밭','papyrus'],['금광','goldmine'],['물 펌프','pump'],['양수기','pump']])assert.equal(api.matchBuilding(label).id,id);});

test('OCR recovery updates both labels in the correct level group',async()=>{const {api,get}=harness(),rows=[{kind:'building',building:'channel',group:'a',field:'lv',label:'수로 (Lv.3) 레벨',value:3,needsReview:true,box:{x:1,y:1,w:14,h:20},numberKind:'light'},{kind:'building',building:'channel',group:'a',field:'count',label:'수로 (Lv.3) 수량',value:6},{kind:'building',building:'channel',group:'b',field:'lv',value:4}];api.setRows(rows);rows[0].value=null;await api.refineNumbers({setParameters:async()=>{},recognize:async()=>({data:{text:'5'}})},createCanvas(40,40),rows,'buildings');assert.equal(api.reviewLabel(rows[0]),'수로 (Lv.5) 레벨');assert.equal(api.reviewLabel(rows[1]),'수로 (Lv.5) 수량');assert.equal(api.reviewLabel(rows[2]),'수로 (Lv.4) 레벨');api.render();assert.doesNotMatch(get('photoReview').innerHTML,/Lv.3/);});

test('manual input and candidate selection immediately refresh both group labels',()=>{const {api,get}=harness(),rows=[{kind:'building',building:'papyrus',group:'a',field:'lv',label:'파피루스 들판 (Lv.3) 레벨',value:3},{kind:'building',building:'papyrus',group:'a',field:'count',label:'파피루스 들판 (Lv.3) 수량',value:5}];api.setRows(rows);get('photoReview').oninput({target:{dataset:{photoValue:'0'},value:'5'}});assert.equal(get('[data-photo-label="0"]').textContent,'파피루스 들판 (Lv.5) 레벨');assert.equal(get('[data-photo-label="1"]').textContent,'파피루스 들판 (Lv.5) 수량');get('photoReview').onclick({target:{closest:()=>({dataset:{photoPick:'0',photoNumber:'4'}})}});assert.equal(get('[data-photo-label="1"]').textContent,'파피루스 들판 (Lv.4) 수량');assert.equal(get('[data-photo-value="0"]').value,4);});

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
