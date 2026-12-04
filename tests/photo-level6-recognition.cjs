const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fixture=path.join(__dirname,'fixtures/egypt-level6-stocks.jpeg');
test('November 2 stock photo preserves 3077 and 360 instead of silently changing zero to six',{skip:!fs.existsSync(fixture)},async()=>{
 const env={window:{}};vm.createContext(env);for(const file of ['photo-digit-patterns.js','photo-patterns.js','photo-vision.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),env);
 const im=await loadImage(fixture),c=createCanvas(1536,709);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 const rows=env.window.EgyptPhotoVision.recognize(c.getContext('2d').getImageData(0,0,c.width,c.height),'stocks');
 assert.deepEqual(Object.fromEntries(rows.map(r=>[r.target,r.value])),{'파피루스 두루마리':439,'앙크':495,'예복':360,'황금 가면':3077,deben:786700,'파피루스':270500,'금':521600});
 assert.equal(rows.find(r=>r.target==='황금 가면').needsReview,false);
});

const stockSample=process.env.EGYPT_STOCK_SAMPLE;
const buildingSample=process.env.EGYPT_BUILDING_SAMPLE;
test('detects both December samples and recovers complete five-digit stock beside the next icon',
 {skip:!stockSample||!buildingSample},async()=>{
 const env={window:{}};vm.createContext(env);
 for(const file of ['photo-digit-patterns.js','photo-patterns.js','photo-vision.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),env);
 }
 const canvas=async file=>{
  const image=await loadImage(file),c=createCanvas(image.width,image.height),ctx=c.getContext('2d');
  ctx.drawImage(image,0,0);
  return {c,ctx};
 };
 const read=({c,ctx})=>env.window.EgyptPhotoVision.recognizeScreen(ctx.getImageData(0,0,c.width,c.height));
 const stocks=await canvas(stockSample),result=read(stocks);
 assert.equal(result.kind,'stocks');
 assert.deepEqual(Object.fromEntries(result.rows.map(r=>[r.target,r.value])),{
  '파피루스 두루마리':91,'앙크':38,'예복':0,'황금 가면':0,deben:49984,'파피루스':52510,'금':21407,
 });
 assert(result.rows.every(r=>!r.needsReview));
 // Replace one glyph in the source to check that the fallback reads the new value.
 const changed=stocks.ctx.getImageData(558,18,9,19);
 stocks.ctx.putImageData(changed,602,18);
 const edited=stocks.ctx.getImageData(0,0,stocks.c.width,stocks.c.height);
 const crop=result.rows.find(r=>r.target==='파피루스').box;
 assert.equal(env.window.EgyptPhotoVision.readNumber(edited,crop,'top').value,52515);
 const buildings=read(await canvas(buildingSample));
 assert.equal(buildings.kind,'buildings');
 const expected=[['channel',2,3],['channel',3,2],['goldmine',3,2],['hall',2,1],['papyrus',3,2],['press',3,2],['smith',3,2],['well',2,3]];
 assert.deepEqual(JSON.parse(JSON.stringify(buildings.rows.map(r=>[r.building,r.lv,r.count]).sort())),expected);
});
