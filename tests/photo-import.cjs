const {test:nodeTest}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=fs.existsSync(path.join(__dirname,'fixtures','egypt-buildings.jpeg'))&&fs.existsSync(path.join(__dirname,'fixtures','egypt-stocks.jpeg'))?nodeTest:nodeTest.skip;
const {createCanvas,Image}=require('@napi-rs/canvas');
test('both uploaded photos flow through review, selection and state application',async()=>{
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{files:[],value:'',disabled:false,innerHTML:'',textContent:'',classList:{toggle(){}},close(){this.closed=true;},showModal(){}});return nodes.get(id);};
 const app={city:{debenStock:0,homes:{Home_Small:{lv:1,count:0,happiness:100}},manual:{},photoGroups:{}},resources:{'파피루스':{stock:0},'금':{stock:0}},products:Object.fromEntries(['파피루스 두루마리','앙크','예복','황금 가면'].map(n=>[n,{stock:0}])),resourceDetails:{}};
 const review=get('photoReview');
 review.querySelectorAll=()=>[...review.innerHTML.matchAll(/data-photo-check="(\d+)" ([^>]*)/g)].map(m=>({checked:m[2].includes('checked'),disabled:m[2].includes('disabled'),index:m[1]}));
 review.querySelector=selector=>{
  const index=selector.match(/"(\d+)"/)[1];
  if(selector.includes('photo-check'))return review.querySelectorAll().find(box=>box.index===index);
  const match=[...review.innerHTML.matchAll(/data-photo-value="(\d+)" value="([^"]*)"/g)].find(m=>m[1]===index);
  return match?{value:match[2]}:null;
 };
 const document={getElementById:get,createElement:tag=>{assert.equal(tag,'canvas','known fixtures need no remote OCR engine');return createCanvas(1,1);}};
 let saves=0;const env={window:{},document,app,Image,URL:{createObjectURL:file=>file.path,revokeObjectURL(){}},setTimeout,resourceOrder:['파피루스','금'],productOrder:['파피루스 두루마리','앙크','예복','황금 가면'],parseAmountInput:s=>/^\d+(\.\d+)?$/.test(s)?Number(s):null,safeText:s=>s,resourceDetailEnabled:()=>false,renderAll(){},saveState(){saves++;},confirm:()=>true};vm.createContext(env);
 for(const file of ['photo-digit-patterns.js','photo-patterns.js','photo-vision.js','photo-import.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),env);
 const file=kind=>({type:'image/jpeg',size:1000,path:path.join(__dirname,'fixtures','egypt-'+kind+'.jpeg')});get('photoFiles').files=[file('buildings'),file('stocks')];await get('photoScan').onclick();assert.match(get('photoStatus').textContent,/14개/);get('photoApply').onclick();assert.equal(saves,1);assert.equal(app.city.homes.Home_Small.count,30);assert.equal(app.city.homes.Home_Small.lv,3);assert.equal(app.city.manual.Irrigation_Channel,5);assert.deepEqual(JSON.parse(JSON.stringify(app.city.photoGroups.Irrigation_Channel)),[{lv:2,count:4},{lv:3,count:1}]);assert.equal(app.city.photoGroups.Workshop_PapyrusPress[0].lv,3);assert.equal(app.city.photoGroups.City_CityHall[0].lv,2);assert.equal(app.city.debenStock,15180);assert.equal(app.resources['파피루스'].stock,94124);assert.equal(app.resources['금'].stock,40932);assert.equal(app.products['파피루스 두루마리'].stock,405);assert.equal(app.products['앙크'].stock,322);assert.equal(app.products['예복'].stock,0);assert.equal(app.products['황금 가면'].stock,0);
 // A partial visual result must still invoke OCR and fill the same card group.
 env.window.EgyptPhotoVision.recognizeScreen=()=>({kind:'buildings',rows:[{building:'well',lv:null,count:3,anchor:{x:94,y:134},lvReading:{needsReview:true},countReading:{needsReview:false}}]});let ocrCalls=0;
 env.window.Tesseract=env.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>{ocrCalls++;return {data:{lines:[{text:'소형 우물',bbox:{x0:94,y0:134,x1:166,y1:153}},{text:'레벨 2',bbox:{x0:94,y0:164,x1:140,y1:179}}]}};}})};
 get('photoFiles').files=[file('buildings')];await get('photoScan').onclick();assert.equal(ocrCalls,1);assert.match(get('photoReview').innerHTML,/value="2"/);assert.doesNotMatch(get('photoReview').innerHTML,/value="null"/);get('photoApply').onclick();assert.equal(app.city.photoGroups.Irrigation_SmallWell[0].lv,2);

});
