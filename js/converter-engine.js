/* MMB Converter Engine v2 — archive inspection, resource mapping and transparent compatibility reports. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const say=(id,msg)=>{const e=$(id);if(e)e.textContent=msg};
const safe=s=>String(s||"minecraft-pack").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48)||"minecraft-pack";
const download=async(name,blob)=>{const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});
const ext=p=>(p.split(".").pop()||"").toLowerCase();
const classify=p=>{
 const x=p.toLowerCase();
 if(/\.(png|tga|jpg|jpeg|webp)$/i.test(x)&&/textures?\//.test(x))return"textures";
 if(/\.(ogg|wav|mp3)$/i.test(x)||/sounds?\//.test(x))return"sounds";
 if(/(models?|geometry|blockstates|render_controllers|animation_controllers)\//.test(x)||/\.geo\.json$/.test(x))return"models";
 if(/(recipes?|loot_tables?|functions?|tags?)\//.test(x))return"gameplay-data";
 if(/\.(class|jar|dll|so)$/i.test(x)||/\.java$/.test(x))return"code";
 if(/(fabric\.mod\.json|mods\.toml|pack\.mcmeta|manifest\.json|\.mixins\.json)$/i.test(x))return"metadata";
 if(/\.json$/i.test(x))return"json";
 return"other";
};
const imageAsPng=async(blob,name)=>{
 const bitmap=await createImageBitmap(blob),canvas=document.createElement("canvas");
 canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext("2d").drawImage(bitmap,0,0);bitmap.close?.();
 const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG conversion failed")),"image/png"));
 return png;
};
function inspectNames(names){
 const report={textures:[],sounds:[],models:[],gameplay:[],code:[],metadata:[],other:[]};
 for(const p of names){const kind=classify(p);if(kind==="textures")report.textures.push(p);else if(kind==="sounds")report.sounds.push(p);else if(kind==="models")report.models.push(p);else if(kind==="gameplay-data")report.gameplay.push(p);else if(kind==="code")report.code.push(p);else if(kind==="metadata")report.metadata.push(p);else report.other.push(p)}
 return report;
}
function readMeta(archive,paths){
 const out={};
 for(const p of paths){if(/(fabric\.mod\.json|pack\.mcmeta|manifest\.json)$/i.test(p)){out[p]="metadata file present";}}
 return out;
}
function reportText(source,target,counts,converted,review,notes){
 return ["MODS MAKER AND BUILDER — CONVERSION REPORT","Source: "+source,"Target: "+target,"Date: "+new Date().toISOString(),"","ARCHIVE INVENTORY",...Object.entries(counts).map(([k,v])=>k+": "+v),"","EXPORTED RESOURCE FILES: "+converted,"FILES REQUIRING MANUAL PORTING: "+review,"","LIMITATIONS",...notes.map(n=>"- "+n),"","This report does not certify that gameplay code or a complete mod was converted."].join("\n");
}
function renderReport(summary,counts){
 const el=$("convertSummary");if(!el)return;
 el.replaceChildren();
 const h=document.createElement("strong");h.textContent="نتيجة فحص الأرشيف";el.appendChild(h);
 const grid=document.createElement("div");grid.className="info-grid";
 Object.entries(counts).forEach(([k,v])=>{const card=document.createElement("article"),b=document.createElement("strong"),p=document.createElement("p");b.textContent=k;p.textContent=String(v);card.append(b,p);grid.appendChild(card)});
 el.appendChild(grid);
 const pre=document.createElement("pre");pre.textContent=summary;el.appendChild(pre);
}
const pane=$("pane-converter");
if(!pane)return;
pane.innerHTML=`
<h2>محرك تحويل وتحليل المودات</h2>
<p>يفحص أرشيفات Java وBedrock، يصنف الموارد والكود والبيانات، ثم ينقل الموارد المدعومة إلى حزمة قابلة للتجربة. الملفات التي تحتاج إعادة برمجة تظهر في تقرير واضح ولا يتم الادعاء بتحويلها.</p>
<div class="form-grid">
<label>ملف المصدر<input id="convertInput" type="file" accept=".jar,.zip,.mcpack,.mcaddon,.mcworld,application/zip"></label>
<label>نوع العملية<select id="convertMode"><option value="java-bedrock">Java → Bedrock Resource Pack (.mcpack)</option><option value="bedrock-java">Bedrock → Java Resource Pack (.zip)</option><option value="audit">فحص التوافق فقط (ZIP report)</option></select></label>
<label>Java pack_format<input id="convertPackFormat" type="number" min="1" max="100" value="34"></label>
<label>Bedrock minimum engine version<input id="convertBedrockVersion" value="1.20.0" placeholder="1.20.0"></label>
</div>
<div class="actions"><button class="primary" id="inspectArchive">تحليل المود</button><button id="buildConvertedPack" disabled>إنشاء الناتج</button><button id="downloadConvertReport" disabled>تنزيل تقرير الفحص</button></div>
<div id="convertSummary" class="preview">اختر ملفاً ثم اضغط تحليل المود.</div>
<p class="status" id="convertStatus" aria-live="polite"></p>
<p class="muted">مهم: لا يمكن ترجمة Java bytecode أو واجهات Forge/Fabric تلقائياً إلى Bedrock Script API. محرك التحويل ينقل الصور والأصوات المتوافقة، ويضع النماذج والبيانات والكود غير المتوافق في تقرير وملفات مراجعة منفصلة.</p>`;
let archive=null,sourceFile=null,inventory=null,analysis=null;
const input=$("convertInput"),inspect=$("inspectArchive"),build=$("buildConvertedPack"),reportBtn=$("downloadConvertReport");
const mode=()=>$("convertMode").value;
inspect.addEventListener("click",async()=>{
 const file=input.files?.[0];if(!file){say("convertStatus","اختر ملف JAR أو ZIP أو MCPACK أو MCADDON أو MCWORLD.");return}
 if(!window.JSZip){say("convertStatus","تعذر تحميل محرك ZIP. تحقق من الاتصال ثم أعد المحاولة.");return}
 if(file.size>150*1024*1024){say("convertStatus","الحد الأقصى للملف 150MB.");return}
 inspect.disabled=true;build.disabled=true;reportBtn.disabled=true;say("convertStatus","جارٍ تحليل الأرشيف وفحص الملفات...");
 try{
  archive=await JSZip.loadAsync(file,{checkCRC32:false});sourceFile=file;
  const paths=Object.keys(archive.files).filter(p=>!archive.files[p].dir);
  if(paths.length>30000)throw new Error("الأرشيف يحتوي على عدد ملفات أكبر من الحد المسموح (30000).");
  const expanded=paths.reduce((sum,p)=>sum+(Number(archive.files[p]._data?.uncompressedSize)||0),0);
  if(expanded>500*1024*1024)throw new Error("الحجم بعد فك الضغط يتجاوز 500MB؛ تم إيقاف التحليل لحماية المتصفح.");
  inventory=inspectNames(paths);
  const counts={total:paths.length,textures:inventory.textures.length,sounds:inventory.sounds.length,models:inventory.models.length,gameplayData:inventory.gameplay.length,code:inventory.code.length,metadata:inventory.metadata.length,other:inventory.other.length};
  const notes=[];
  if(inventory.code.length)notes.push(inventory.code.length+" ملف كود/bytecode لا يمكن تحويله تلقائياً.");
  if(inventory.models.length)notes.push(inventory.models.length+" ملف نموذج أو animation يحتاج إعادة ربط يدوية بين نظامي Java وBedrock.");
  if(inventory.gameplay.length)notes.push(inventory.gameplay.length+" ملف وصفة/وظيفة/loot يحتاج تحويل منطق يدوياً.");
  if(inventory.sounds.length)notes.push("ملفات الصوت تُنقل عند توافق الصيغة، لكن sound_definitions.json أو sounds.json وربط أحداث الصوت يحتاجان مراجعة يدوية.");
  if(!inventory.textures.length)notes.push("لم يتم العثور على صور ضمن مسارات textures المعروفة.");
  analysis={counts,notes,paths};
  const summary="المصدر: "+file.name+"\nالحجم: "+(file.size/1024/1024).toFixed(2)+" MB\n\n"+Object.entries(counts).map(([k,v])=>k+": "+v).join("\n")+"\n\nملاحظات التوافق:\n"+(notes.map(n=>"- "+n).join("\n")||"لا توجد ملاحظات إضافية.")+"\n\nأمثلة ملفات تحتاج مراجعة:\n"+[...inventory.models,...inventory.gameplay,...inventory.code].slice(0,30).join("\n");
  renderReport(summary,counts);build.disabled=false;reportBtn.disabled=false;say("convertStatus","اكتمل التحليل. اختر نوع الناتج واضغط إنشاء الناتج.");
 }catch(e){archive=null;analysis=null;say("convertStatus","فشل التحليل: "+e.message)}
 finally{inspect.disabled=false}
});
reportBtn.addEventListener("click",async()=>{
 if(!analysis)return;
 const text=reportText(sourceFile.name,mode(),analysis.counts,0,analysis.counts.models+analysis.counts.gameplayData+analysis.counts.code,analysis.notes);
 await download(safe(sourceFile.name)+ "-conversion-report.txt",new Blob([text],{type:"text/plain;charset=utf-8"}));
});
build.addEventListener("click",async()=>{
 if(!archive||!analysis)return;
 build.disabled=true;say("convertStatus","جارٍ تجهيز الموارد...");
 try{
  const target=mode(),out=new JSZip(),review=out.folder("MMB-Conversion-Review");
  const sourceBase=safe(sourceFile.name.replace(/\.(jar|zip|mcpack|mcaddon|mcworld)$/i,""));
  let copied=0,skipped=0,bedrockTerrain={},bedrockItems={},convertedNames=new Set();
  const putUnique=(path,data)=>{let candidate=path,n=2;while(convertedNames.has(candidate))candidate=path.replace(/(\.[^.]+)?$/,"-"+n+++"$1");convertedNames.add(candidate);out.file(candidate,data);};
  const getBytes=async p=>archive.file(p).async("uint8array");
  if(target==="audit"){
   for(const p of analysis.paths.slice(0,5000)){if(classify(p)!=="code"&&classify(p)!=="textures")continue;review.file("source/"+p,await getBytes(p));}
   review.file("README.txt","Compatibility review bundle. Files copied here are source references only and are not converted into working game logic. See conversion-report.txt.");
   out.file("MMB-CONVERSION-REPORT.txt",reportText(sourceFile.name,"Compatibility audit only",analysis.counts,0,analysis.counts.models+analysis.counts.gameplayData+analysis.counts.code,analysis.notes));
   await download(sourceBase+"-compatibility-review.zip",await out.generateAsync({type:"blob"}));
  }else if(target==="java-bedrock"){
   for(const p of inventory.textures){
    const ns=p.match(/assets\/([^/]+)\/textures\/(.+)$/i),base=p.split("/").pop();
    const inner=ns?ns[2]:base,parts=inner.split("/"),group=(parts[0]==="block"||parts[0]==="blocks"||parts[0]==="terrain")?"blocks":(parts[0]==="item"||parts[0]==="items")?"items":parts[0]==="particle"?"particle":"entity";
    const key=safe(inner.replace(/\.(png|tga|jpg|jpeg|webp)$/i,"").replace(/\//g,"_"));
    const original=await archive.file(p).async("blob");
    let png;try{png=ext(p)==="png"?original:await imageAsPng(original,p)}catch(error){review.file("unsupported-images/"+p,await getBytes(p));skipped++;continue}
    const output="textures/"+group+"/"+key+".png";putUnique(output,png);copied++;
    const output="textures/"+group+"/"+key+".png";putUnique(output,png);copied++;
    if(group==="blocks")bedrockTerrain[key]={textures:"textures/blocks/"+key};
    if(group==="items")bedrockItems[key]={textures:"textures/items/"+key};
   }
   for(const p of inventory.sounds){if(ext(p)==="ogg"){const m=p.match(/sounds?\/(.+)$/i),inner=m?m[1]:p.split("/").pop();out.file("sounds/"+inner,await getBytes(p));copied++}else{review.file("sounds-review/"+p,await getBytes(p));skipped++}}
   const version=($("convertBedrockVersion").value||"1.20.0").match(/^\d+\.\d+\.\d+$/)?.[0]||"1.20.0";
   out.file("manifest.json",JSON.stringify({format_version:2,header:{name:sourceBase+" Resources",description:"Resource assets extracted by Mods Maker and Builder. Review atlas mappings.",uuid:uuid(),version:[1,0,0],min_engine_version:version.split(".").map(Number)},modules:[{type:"resources",uuid:uuid(),version:[1,0,0]}]},null,2));
   if(Object.keys(bedrockTerrain).length)out.file("textures/terrain_texture.json",JSON.stringify({resource_pack_name:sourceBase,texture_name:"atlas.terrain",padding:8,num_mip_levels:4,texture_data:bedrockTerrain},null,2));
   if(Object.keys(bedrockItems).length)out.file("textures/item_texture.json",JSON.stringify({resource_pack_name:sourceBase,texture_name:"atlas.items",texture_data:bedrockItems},null,2));
   if(inventory.models.length)for(const p of inventory.models.slice(0,3000))review.file("models-review/"+p,await getBytes(p));
   if(inventory.gameplay.length)for(const p of inventory.gameplay.slice(0,3000))review.file("gameplay-review/"+p,await getBytes(p));
   out.file("MMB-CONVERSION-REPORT.txt",reportText(sourceFile.name,"Bedrock resource pack",analysis.counts,copied,inventory.models.length+inventory.gameplay.length+inventory.code.length,analysis.notes));
   await download(sourceBase+"-bedrock-resources.mcpack",await out.generateAsync({type:"blob"}));
  }else{
   for(const p of inventory.textures){
    const match=p.match(/textures\/(.+)$/i),inner=match?match[1]:p.split("/").pop();let png;try{png=ext(p)==="png"?await archive.file(p).async("uint8array"):await imageAsPng(await archive.file(p).async("blob"),p)}catch(error){review.file("unsupported-images/"+p,await getBytes(p));skipped++;continue}
    putUnique("assets/mmb/textures/"+inner.replace(/\.(tga|jpg|jpeg|webp)$/i,".png"),png);copied++;
    putUnique("assets/mmb/textures/"+inner.replace(/\.(tga|jpg|jpeg|webp)$/i,".png"),png);copied++;
   }
   for(const p of inventory.sounds){const m=p.match(/sounds?\/(.+)$/i),inner=m?m[1]:p.split("/").pop();putUnique("assets/mmb/sounds/"+inner,await getBytes(p));copied++}
   out.file("pack.mcmeta",JSON.stringify({pack:{pack_format:Math.max(1,Math.min(100,Number($("convertPackFormat").value)||34)),description:"Resource assets extracted from "+sourceFile.name+" — review namespaces and references."}},null,2));
   if(inventory.models.length)for(const p of inventory.models.slice(0,3000))review.file("models-review/"+p,await getBytes(p));
   if(inventory.gameplay.length)for(const p of inventory.gameplay.slice(0,3000))review.file("gameplay-review/"+p,await getBytes(p));
   out.file("MMB-CONVERSION-REPORT.txt",reportText(sourceFile.name,"Java resource pack",analysis.counts,copied,inventory.models.length+inventory.gameplay.length+inventory.code.length,analysis.notes));
   await download(sourceBase+"-java-resources.zip",await out.generateAsync({type:"blob"}));
  }
  say("convertStatus","تم إنشاء الناتج. موارد منقولة: "+copied+"؛ ملفات محفوظة للمراجعة: "+skipped+". اختبر الحزمة داخل نسخة تجريبية قبل استخدامها في عالمك.");
 }catch(e){say("convertStatus","تعذر إنشاء الحزمة: "+e.message)}
 finally{build.disabled=false}
});
})();
