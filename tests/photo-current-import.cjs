const {test:nodeTest}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=fs.existsSync(path.join(__dirname,'fixtures','egypt-current-buildings.jpeg'))&&fs.existsSync(path.join(__dirname,'fixtures','egypt-current-stocks.jpeg'))?nodeTest:nodeTest.skip;
const {createCanvas,Image}=require('@napi-rs/canvas');
test('current resource buildings and all inventory flow through review and application',async()=>{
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
 const file=kind=>({type:'image/jpeg',size:1000,path:path.join(__dirname,'fixtures','egypt-current-'+kind+'.jpeg')});get('photoFiles').files=[file('buildings'),file('stocks')];await get('photoScan').onclick();assert.match(get('photoStatus').textContent,/15개/);assert.doesNotMatch(get('photoStatus').textContent,/추가 확인/);get('photoApply').onclick();assert.equal(saves,1);
 assert.equal(app.city.homes.Home_Small.count,30);assert.equal(app.city.homes.Home_Small.lv,4);
 for(const [id,lv,count]of [['Irrigation_Channel',4,8],['Irrigation_WaterPump',2,4],['City_CityHall',2,1],['Workshop_PapyrusPress',4,2],['Workshop_Goldsmith',4,2]]){assert.equal(app.city.manual[id],count);assert.deepEqual(JSON.parse(JSON.stringify(app.city.photoGroups[id])),[{lv,count}]);}
 for(const [name,count]of [['파피루스',4],['금',3]]){assert.equal(app.resources[name].bldgs,count);assert.equal(app.resources[name].lv,4);assert.equal(app.resourceDetails[name].rows[0].count,count);}
 assert.equal(app.city.debenStock,143200);assert.equal(app.resources['파피루스'].stock,209700);assert.equal(app.resources['금'].stock,75613);
 assert.deepEqual(Object.fromEntries(Object.entries(app.products).map(([k,v])=>[k,v.stock])),{'파피루스 두루마리':344,'앙크':178,'예복':0,'황금 가면':0});
});
