/* MMB Repair Layer — functional navigation, version selection, texture editing and resource conversion. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const say = (id, message) => { const el = $(id); if (el) el.textContent = message; };
  const safeName = (value) => String(value || "minecraft-project").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "minecraft-project";
  const download = async (name, blob) => {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const jsonDownload = (name, value) => download(name, new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));

  // One delegated tab handler also covers tabs added by optional studio modules.
  document.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (!tab || !document.querySelector(".workbench")) return;
    const pane = $("pane-" + tab.dataset.tab);
    if (!pane) return;
    event.preventDefault();
    document.querySelectorAll(".wb-tabs [data-tab]").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll(".workbench .tool-pane").forEach((item) => item.classList.toggle("active", item === pane));
    try { history.replaceState(null, "", "#pane-" + tab.dataset.tab); } catch {}
  }, true);

  // Restore a selected pane from links and support browser back/forward.
  function activateHash() {
    const match = location.hash.match(/^#pane-([a-z-]+)$/);
    if (!match) return;
    const tab = document.querySelector('.wb-tabs [data-tab="' + match[1] + '"]');
    if (tab) tab.click();
  }
  window.addEventListener("hashchange", activateHash);
  activateHash();

  // Edition-aware version catalogue. Java is read from Mojang; Bedrock/legacy are explicitly labelled catalogues.
  const edition = $("editionSelect"), device = $("deviceSelect"), version = $("versionSelect"), filter = $("releaseFilter");
  if (edition && device && version && filter) {
    const devices = {
      bedrock: [["android","Android"],["ios","iPhone / iPad"],["windows","Windows"],["ps4","PlayStation 4 / 5"],["xbox","Xbox One / Series"],["switch","Nintendo Switch"]],
      legacy: [["ps3","PlayStation 3"],["xbox360","Xbox 360"],["psvita","PlayStation Vita"],["wiiu","Wii U"],["ps4legacy","PlayStation 4 Legacy"],["xboxonelegacy","Xbox One Legacy"]]
    };
    const bedrock = ["26.71","26.70","26.63","26.62","26.60","26.52","26.51","26.50","26.40","26.30","26.20","26.10","26.0","1.21.130","1.21.120","1.21.110","1.21.100","1.21.90","1.21.80","1.21.70","1.21.60","1.21.50","1.21.40","1.21.30","1.21.20","1.21.0","1.20.0","1.19.0","1.18.0","1.17.0","1.16.0","1.14.0","1.13.0","1.12.0","1.11.0","1.10.0","1.9.0","1.8.0","1.7.0","1.6.0","1.5.0","1.4.0","1.2.0","1.1.0","1.0.0"];
    const legacy = {
      ps3:["1.84","1.83","1.82","1.81","1.80","1.76","1.75","1.73","1.72","1.70","1.60","1.50","1.40","1.30","1.20","1.10","1.00"],
      xbox360:["TU75","TU74","TU73","TU72","TU70","TU60","TU50","TU40","TU30","TU20","TU10","Title Update 1"],
      psvita:["1.84","1.83","1.80","1.70","1.60","1.50","1.40","1.30","1.20","1.10","1.00"],
      wiiu:["Patch 1.13","Patch 1.12","Patch 1.11","Patch 1.10","Patch 1.9","Patch 1.8","Patch 1.7","Patch 1.6","Patch 1.5","Patch 1.4","Patch 1.3","Patch 1.2","Patch 1.1","Patch 1.0"],
      ps4legacy:["1.95","1.94","1.93","1.92","1.91","1.90","1.89","1.88","1.87","1.86","1.85","1.84","1.00"],
      xboxonelegacy:["1.95","1.94","1.93","1.92","1.91","1.90","1.89","1.88","1.87","1.86","1.85","1.84","1.00"]
    };
    const javaFallback = ["1.21.11","1.21.10","1.21.9","1.21.8","1.21.7","1.21.6","1.21.5","1.21.4","1.21.3","1.21.1","1.20.6","1.20.4","1.20.1","1.19.4","1.18.2","1.16.5","1.12.2","1.8.9","1.7.10","1.0"];
    let javaManifest = [], lastLoaded = [];
    const vStatus = $("versionStatus"), vMeta = $("versionMeta");
    const setOptions = (items, placeholder = "اختر الإصدار") => {
      version.replaceChildren(new Option(placeholder, ""));
      items.forEach((item) => version.add(new Option(item.label, item.id)));
      version.disabled = items.length === 0;
      lastLoaded = items;
    };
    const setDevices = (kind) => {
      device.replaceChildren(new Option("اختر الجهاز", ""));
      (devices[kind] || []).forEach(([id, label]) => device.add(new Option(label, id)));
      const show = kind !== "java" && Boolean(kind);
      $("deviceLabel").hidden = !show;
      device.disabled = !show;
      device.value = "";
    };
    const filterItems = (items) => {
      const mode = filter.value;
      return items.filter((item) => mode === "all" || (mode === "release" ? item.type === "release" : item.type !== "release"));
    };
    async function loadVersions() {
      const kind = edition.value;
      setOptions([]);
      if (!kind) { say("versionStatus", "اختر Java أو Bedrock أو جهاز كونسول أولاً."); return; }
      if (kind === "java") {
        say("versionStatus", "جارٍ تحميل فهرس إصدارات Java الرسمي...");
        try {
          const response = await fetch("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json", { cache: "no-cache" });
          if (!response.ok) throw new Error("HTTP " + response.status);
          const data = await response.json();
          javaManifest = Array.isArray(data.versions) ? data.versions : [];
          const items = filterItems(javaManifest).map((x) => ({ id: x.id, label: x.id + " · " + x.type, type: x.type }));
          setOptions(items);
          say("versionStatus", "تم تحميل " + items.length + " إصداراً رسمياً من Mojang.");
          say("versionMeta", "المصدر مباشر من فهرس Mojang. اختيار الإصدار لا ينزّل اللعبة أو يثبت Forge/Fabric تلقائياً.");
        } catch (error) {
          const items = javaFallback.map((id) => ({ id, label: id + " · قائمة احتياطية" }));
          setOptions(items);
          say("versionStatus", "تعذر الوصول إلى Mojang؛ أظهرنا قائمة احتياطية قابلة للاختيار. " + error.message);
          say("versionMeta", "هذه القائمة الاحتياطية ليست فهرساً كاملاً. أعد التحميل عندما يتوفر الاتصال.");
        }
        return;
      }
      if (kind === "bedrock") {
        if (!device.value) { say("versionStatus", "اختر جهاز Bedrock من القائمة أولاً."); return; }
        const items = bedrock.map((id) => ({ id, label: id + " · Bedrock" }));
        setOptions(items);
        say("versionStatus", "اختر إصدار Bedrock. تم عرض " + items.length + " إصداراً رئيسياً.");
        say("versionMeta", "القائمة تغطي إصدارات رئيسية معروفة، وليست كل build فرعي لكل جهاز. تحقق من رقم لعبتك قبل بناء الحزمة.");
        return;
      }
      if (!device.value) { say("versionStatus", "اختر جهاز الكونسول أولاً."); return; }
      const items = (legacy[device.value] || []).map((id) => ({ id, label: id + " · Legacy Console" }));
      setOptions(items);
      say("versionStatus", "تم تحميل " + items.length + " مدخلاً تاريخياً لهذا الجهاز.");
      say("versionMeta", "فهارس الكونسول تاريخية ومختلفة بين الأجهزة؛ لا يعني اختيار إصدار أن المودات الحديثة تعمل على هذا الجهاز.");
    }
    document.addEventListener("change", (event) => {
      if (event.target === edition) { event.stopImmediatePropagation(); setDevices(edition.value); loadVersions(); }
      else if (event.target === device) { event.stopImmediatePropagation(); loadVersions(); }
      else if (event.target === filter && edition.value === "java") { event.stopImmediatePropagation(); loadVersions(); }
    }, true);
    $("loadVersions").onclick = null;
    $("loadVersions")?.addEventListener("click", loadVersions);
    $("useVersion").onclick = null;
    $("useVersion")?.addEventListener("click", () => {
      if (!version.value) { say("versionStatus", "اختر إصداراً من القائمة أولاً."); return; }
      const kind = edition.value, selectedDevice = device.value;
      const platform = kind === "java" ? "Java" : kind === "bedrock" ? "Bedrock · " + (device.selectedOptions[0]?.textContent || selectedDevice) : device.selectedOptions[0]?.textContent || "Legacy Console";
      const label = platform + " · " + version.value;
      $("mcVersion").value = label;
      const loader = $("loader");
      if (loader) {
        const options = kind === "java" ? ["Forge","Fabric","NeoForge","Quilt","Vanilla"] : kind === "bedrock" ? ["Bedrock Resource Pack","Bedrock Behavior Pack","Bedrock Add-on"] : ["Legacy archive (no modern mod loader)"];
        loader.replaceChildren(...options.map((name) => new Option(name, name)));
      }
      try { localStorage.setItem("mmb-selected-version", JSON.stringify({ edition: kind, device: selectedDevice || null, version: version.value, label })); } catch {}
      say("versionStatus", "تم ربط " + label + " بمشروع المود.");
      say("modStatus", "الإصدار المستهدف: " + label);
    });
    // Ensure Bedrock/Legacy lists are populated after a device is chosen; don't auto-load with a blank device.
    const saved = (() => { try { return JSON.parse(localStorage.getItem("mmb-selected-version") || "null"); } catch { return null; } })();
    if (saved?.edition) {
      edition.value = saved.edition; setDevices(saved.edition);
      if (saved.device) device.value = saved.device;
      loadVersions().then(() => {
        if (saved.version && Array.from(version.options).some((o) => o.value === saved.version)) version.value = saved.version;
        const loader = $("loader");
        if (loader) {
          const options = saved.edition === "java" ? ["Forge","Fabric","NeoForge","Quilt","Vanilla"] : saved.edition === "bedrock" ? ["Bedrock Resource Pack","Bedrock Behavior Pack","Bedrock Add-on"] : ["Legacy archive (no modern mod loader)"];
          loader.replaceChildren(...options.map((name) => new Option(name, name)));
        }
      });
      if ($("mcVersion")) $("mcVersion").value = saved.label || (saved.edition + " · " + saved.version);
    } else {
      setDevices(edition.value);
      if (edition.value) loadVersions();
    }
  }

  // Texture editor repair: reliable touch/mouse drawing, stroke interpolation, flood-fill, undo/redo and safe resize.
  const canvas = $("textureCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const sizeSelect = $("textureSize"), color = $("textureColor"), brush = $("textureBrush"), tool = $("textureTool");
    // Disable the earlier prototype handlers so only this repaired editor processes each action.
    ["textureUndo","textureClear","textureFill","newTexture","downloadTexture","saveTextureLocal"].forEach((id) => { if ($(id)) $(id).onclick = null; });
    if ($("textureFile")) $("textureFile").onchange = null;
    if (sizeSelect) sizeSelect.onchange = null;
    if ($("textureCategory")) $("textureCategory").onchange = null;
    if ($("textureUndo") && !$("textureRedo")) {
      const redoButton=document.createElement("button");redoButton.id="textureRedo";redoButton.type="button";redoButton.textContent="إعادة";
      $("textureUndo").insertAdjacentElement("afterend",redoButton);
    }
    let drawing = false, last = null, undo = [], redo = [];
    const snapshot = () => {
      undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (undo.length > 40) undo.shift();
      redo = [];
    };
    const restore = (data) => { canvas.width = data.width; canvas.height = data.height; ctx.putImageData(data, 0, 0); };
    const point = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width))),
        y: Math.max(0, Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height)))
      };
    };
    const paintAt = (p) => {
      const width = Math.max(1, Number(brush?.value) || 1);
      ctx.globalCompositeOperation = tool?.value === "eraser" ? "destination-out" : "source-over";
      ctx.fillStyle = color?.value || "#70b85a";
      ctx.fillRect(Math.round(p.x - (width - 1) / 2), Math.round(p.y - (width - 1) / 2), width, width);
      ctx.globalCompositeOperation = "source-over";
    };
    const line = (a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y, steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let i = 1; i <= steps; i++) paintAt({ x: Math.round(a.x + dx * i / steps), y: Math.round(a.y + dy * i / steps) });
    };
    const floodFill = (start, fillColor) => {
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height), data = image.data, w = canvas.width, h = canvas.height;
      const index = (x,y) => (y*w+x)*4, startIndex=index(start.x,start.y);
      const target=[data[startIndex],data[startIndex+1],data[startIndex+2],data[startIndex+3]];
      const hex=fillColor.replace("#",""), replacement=[parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),255];
      if(target.every((v,i)=>v===replacement[i])) return;
      const stack=[[start.x,start.y]], seen=new Uint8Array(w*h);
      const matches=(i)=>data[i]===target[0]&&data[i+1]===target[1]&&data[i+2]===target[2]&&data[i+3]===target[3];
      while(stack.length){const [x,y]=stack.pop();if(x<0||y<0||x>=w||y>=h)continue;const p=y*w+x;if(seen[p])continue;seen[p]=1;const i=index(x,y);if(!matches(i))continue;data[i]=replacement[0];data[i+1]=replacement[1];data[i+2]=replacement[2];data[i+3]=replacement[3];stack.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);}
      ctx.putImageData(image,0,0);
    };
    canvas.onpointerdown = (event) => {
      event.preventDefault(); canvas.setPointerCapture?.(event.pointerId); snapshot();
      const p=point(event); last=p;
      if(tool?.value==="fill"){floodFill(p,color?.value||"#70b85a");say("textureStatus","تم ملء المنطقة المتصلة باللون المحدد.");return;}
      drawing=true; paintAt(p);
    };
    canvas.onpointermove = (event) => { if(!drawing)return; const p=point(event); if(last)line(last,p); else paintAt(p); last=p; };
    const stop = () => { drawing=false; last=null; };
    canvas.onpointerup=stop; canvas.onpointercancel=stop; canvas.onlostpointercapture=stop;
    const setSize = (size, keep=true) => {
      size=Math.max(8,Math.min(512,Number(size)||64));
      const old=document.createElement("canvas");old.width=canvas.width;old.height=canvas.height;old.getContext("2d").drawImage(canvas,0,0);
      snapshot();canvas.width=size;canvas.height=size;ctx.clearRect(0,0,size,size);
      if(keep)ctx.drawImage(old,0,0,size,size);
      undo=[];redo=[];say("textureStatus","تم تغيير حجم اللوحة إلى "+size+"×"+size+" مع الاحتفاظ بالرسم.");
    };
    sizeSelect?.addEventListener("change",()=>setSize(sizeSelect.value,true));
    $("textureCategory")?.addEventListener("change",()=>{ say("textureStatus","تغير نوع التكسترة. لم نمسح الرسم الحالي."); });
    $("textureUndo")?.addEventListener("click",()=>{if(!undo.length){say("textureStatus","لا توجد خطوات للتراجع عنها.");return;}redo.push(ctx.getImageData(0,0,canvas.width,canvas.height));restore(undo.pop());say("textureStatus","تم التراجع عن آخر خطوة.");});
    if ($("textureRedo")) $("textureRedo").addEventListener("click",()=>{if(!redo.length){say("textureStatus","لا توجد خطوات لإعادتها.");return;}undo.push(ctx.getImageData(0,0,canvas.width,canvas.height));restore(redo.pop());say("textureStatus","تمت إعادة الخطوة.");});
    $("textureClear")?.addEventListener("click",()=>{snapshot();ctx.clearRect(0,0,canvas.width,canvas.height);say("textureStatus","تم مسح اللوحة.");});
    $("textureFill")?.addEventListener("click",()=>{snapshot();ctx.fillStyle=color.value;ctx.fillRect(0,0,canvas.width,canvas.height);say("textureStatus","تم ملء اللوحة باللون المحدد.");});
    $("newTexture")?.addEventListener("click",()=>{snapshot();ctx.clearRect(0,0,canvas.width,canvas.height);say("textureStatus","تم إنشاء لوحة فارغة بالحجم المحدد.");});
    $("textureFile")?.addEventListener("change",async(event)=>{const file=event.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){say("textureStatus","اختر ملف صورة PNG أو JPG أو WebP.");return;}try{const bitmap=await createImageBitmap(file);snapshot();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();$("textureName").value=file.name.replace(/\.[^.]+$/,"");say("textureStatus","تم فتح "+file.name+" ويمكنك تعديله الآن.");}catch(error){say("textureStatus","تعذر فتح الصورة: "+error.message);}event.target.value="";});
    $("downloadTexture")?.addEventListener("click",()=>{canvas.toBlob((blob)=>{if(blob)download((safeName($("textureName")?.value)+".png"),blob);else say("textureStatus","تعذر إنشاء PNG.");},"image/png");});
    $("saveTextureLocal")?.addEventListener("click",()=>{try{localStorage.setItem("mmb-texture-project",JSON.stringify({name:$("textureName").value,category:$("textureCategory").value,width:canvas.width,height:canvas.height,png:canvas.toDataURL("image/png")}));say("textureStatus","تم حفظ التكسترة محلياً.");}catch(error){say("textureStatus","تعذر الحفظ: مساحة التخزين قد تكون ممتلئة.");}});
    // Restore saved texture after the legacy initializer has run.
    try { const saved=JSON.parse(localStorage.getItem("mmb-texture-project")||"null");if(saved?.png){$("textureName").value=saved.name||"my-minecraft-texture";$("textureCategory").value=saved.category||"custom";sizeSelect.value=String(saved.width||64);const image=new Image();image.onload=()=>{canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;ctx.drawImage(image,0,0);};image.src=saved.png;} } catch {}
  }

  // Real local converter: inspect supported archive formats and build installable resource-only packs.
  const converterPane = $("pane-converter");
  if (converterPane) {
    converterPane.innerHTML = `
      <h2>مركز تحويل وتحليل الملفات</h2>
      <p>افحص ملفات JAR وZIP وMCPACK وMCADDON وMCWORLD. يكتشف المحلل التكسترات والنماذج والأصوات وملفات البيانات والكود، وينقل الموارد التي يمكن التعامل معها بأمان. لا يوجد تحويل آلي شامل لمنطق كل مود بين Java وBedrock.</p>
      <div class="form-grid">
        <label>ملف المصدر<input id="convertInput" type="file" accept=".jar,.zip,.mcpack,.mcaddon,.mcworld,application/zip"></label>
        <label>المنصة الناتجة<select id="convertTarget"><option value="bedrock">Bedrock · MCPACK (حزمة موارد فقط)</option><option value="java">Java · Resource Pack ZIP (موارد فقط)</option></select></label>
        <label>إصدار Java pack_format<input id="convertPackFormat" type="number" min="1" max="100" value="34"></label>
        <label>أقل إصدار Bedrock<input id="convertBedrockVersion" value="1.20.0" placeholder="1.20.0"></label>
      </div>
      <div class="actions"><button class="primary" id="inspectArchive">فحص الملف</button><button id="buildConvertedPack" disabled>إنشاء الحزمة الناتجة</button></div>
      <div id="convertSummary" class="preview">لم يتم اختيار ملف بعد.</div>
      <p class="status" id="convertStatus" aria-live="polite"></p>
      <p class="muted">التحويل الحالي ينشئ حزمة موارد من الصور التي يتعرف عليها. يحلل بقية الملفات ويضعها في تقرير التوافق؛ ملفات Java bytecode وواجهات Forge/Fabric وسكربتات Bedrock لا تتحول تلقائياً إلى نظام آخر.</p>`;
    let archive=null, sourceName="";
    const input=$("convertInput"), inspect=$("inspectArchive"), build=$("buildConvertedPack");
    inspect.addEventListener("click",async()=>{
      const file=input.files?.[0];if(!file){say("convertStatus","اختر ملف JAR أو ZIP أو MCPACK أو MCADDON أو MCWORLD أولاً.");return;}
      if(!window.JSZip){say("convertStatus","مكتبة ZIP لم تُحمّل. أعد المحاولة بعد الاتصال بالإنترنت.");return;}
      if(file.size>150*1024*1024){say("convertStatus","حجم الملف يتجاوز الحد المحلي 150MB.");return;}
      inspect.disabled=true;say("convertStatus","جارٍ فحص الملفات...");
      try{
        archive=await JSZip.loadAsync(file);sourceName=file.name;
        const names=Object.keys(archive.files).filter((name)=>!archive.files[name].dir);
        const textures=names.filter((name)=>/\.(png|tga|jpg|jpeg|webp)$/i.test(name)&&/(textures?|items?|blocks?|entity|models?)/i.test(name));
        const javaCode=names.filter((name)=>/\.(class|jar)$/i.test(name));
        const metadata=names.filter((name)=>/(fabric\.mod\.json|mods\.toml|pack\.mcmeta|manifest\.json|\.mixins\.json)$/i.test(name));
        $("convertSummary").textContent="الملف: "+file.name+"\nعدد الملفات: "+names.length+"\nصور/تكسترات محتملة: "+textures.length+"\nملفات كود أو بايت كود غير قابلة للتحويل الآلي: "+javaCode.length+"\nملفات تعريف: "+(metadata.join(", ")||"لا يوجد") +"\n\nأمثلة من الملفات:\n"+names.slice(0,80).join("\n");
        build.disabled=textures.length===0;
        build.dataset.textures=JSON.stringify(textures);
        say("convertStatus",textures.length?"اكتمل الفحص. يمكنك إنشاء حزمة موارد من الصور المكتشفة.":"لم يتم العثور على تكسترات معروفة قابلة للنقل.");
      }catch(error){archive=null;build.disabled=true;say("convertStatus","تعذر قراءة الأرشيف: "+error.message);}
      finally{inspect.disabled=false;}
    });
    build.addEventListener("click",async()=>{
      if(!archive)return;say("convertStatus","جارٍ إنشاء حزمة الموارد...");
      try{
        const paths=JSON.parse(build.dataset.textures||"[]"),target=$("convertTarget").value,zip=new JSZip();
        const title=safeName(sourceName.replace(/\.(jar|zip|mcpack|mcaddon)$/i,""))+"-converted-resources";
        let added=0;
        const bedrockTerrain={}, bedrockItems={};
        for(const path of paths){
          const entry=archive.file(path);if(!entry)continue;
          const bytes=await entry.async("uint8array");
          const match=path.match(/(?:^|\/)assets\/([^/]+)\/textures\/(.+)$/i);
          if(target==="java"){
            const output=match?"assets/"+match[1]+"/textures/"+match[2]:"assets/mmb/textures/imported/"+path.split("/").pop();
            zip.file(output,bytes);added++;
          }else{
            const fileName=path.split("/").pop(),key=safeName(fileName.replace(/\.[^.]+$/,""));
            const sub=/(?:blocks?|terrain)/i.test(path)?"blocks":/(?:items?)/i.test(path)?"items":"entity";
            zip.file("textures/"+sub+"/"+fileName,bytes);
            if(sub==="blocks")bedrockTerrain[key]={textures:"textures/blocks/"+fileName.replace(/\.(png|tga|jpg|jpeg|webp)$/i,"")};
            if(sub==="items")bedrockItems[key]={textures:"textures/items/"+fileName.replace(/\.(png|tga|jpg|jpeg|webp)$/i,"")};
            added++;
          }
        }
        if(target==="java"){
          zip.file("pack.mcmeta",JSON.stringify({pack:{pack_format:Math.max(1,Number($("convertPackFormat").value)||34),description:"Converted resource assets · "+sourceName}},null,2));
          zip.file("MMB-CONVERSION-REPORT.txt","Resource-only conversion from "+sourceName+". Code, gameplay logic, dependencies and shaders were not converted. Review namespaces and texture references before use.\\n");
          await download(title+".zip",await zip.generateAsync({type:"blob"}));
        }else{
          const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});
          const version=($("convertBedrockVersion").value||"1.20.0").match(/^\d+\.\d+\.\d+$/)?.[0]||"1.20.0";
          zip.file("manifest.json",JSON.stringify({format_version:2,header:{name:"Converted resources",description:"Resource-only import from "+sourceName,uuid:uuid(),version:[1,0,0],min_engine_version:version.split(".").map(Number)},modules:[{type:"resources",uuid:uuid(),version:[1,0,0]}]},null,2));
          if(Object.keys(bedrockTerrain).length)zip.file("textures/terrain_texture.json",JSON.stringify({resource_pack_name:"MMB Converted Resources",texture_name:"atlas.terrain",padding:8,num_mip_levels:4,texture_data:bedrockTerrain},null,2));
          if(Object.keys(bedrockItems).length)zip.file("textures/item_texture.json",JSON.stringify({resource_pack_name:"MMB Converted Resources",texture_name:"atlas.items",texture_data:bedrockItems},null,2));
          zip.file("MMB-CONVERSION-REPORT.txt","Resource-only conversion. Texture images were copied; atlas definitions, model UVs, item identifiers and gameplay code may require manual mapping.\\n");
          await download(title+".mcpack",await zip.generateAsync({type:"blob"}));
        }
        say("convertStatus","تم إنشاء حزمة موارد من "+added+" صورة. افتحها في Minecraft ثم اختبرها؛ لم يتم تحويل منطق المود.");
      }catch(error){say("convertStatus","فشل إنشاء الحزمة: "+error.message);}
    });
  }

  // Build an honest starter project from the chosen edition/loader; this is source scaffolding, not a compiled mod.
  const modPane=$("pane-mod");
  if(modPane && $("exportMod")){
    const actions=$("exportMod").parentElement;
    if(actions && !$("buildStarterProject")){
      const button=document.createElement("button");button.id="buildStarterProject";button.type="button";button.textContent="إنشاء قالب مشروع قابل للتطوير";
      button.addEventListener("click",async()=>{
        if(!window.JSZip){say("modStatus","مكتبة ZIP غير متاحة حالياً.");return;}
        const name=safeName($("modName").value),target=$("loader").value,version=$("mcVersion").value,idea=$("modIdea").value,zip=new JSZip();
        zip.file("README.md","# "+name+"\n\nTarget: "+target+"\nMinecraft version: "+version+"\n\n"+idea+"\n\nThis is a starter scaffold, not a compiled mod. Add the correct official loader dependencies and run the loader-specific build after reviewing the documentation.\n");
        if(target.includes("Bedrock")){
          const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});
          zip.file("manifest.json",JSON.stringify({format_version:2,header:{name,description:idea||"Created with Mods Maker and Builder",uuid:uuid(),version:[1,0,0],min_engine_version:[1,20,0]},modules:[{type:"data",uuid:uuid(),version:[1,0,0]}]},null,2));
          zip.file("README-MMB.txt","Starter Bedrock behavior pack. Add entity, item, block or script definitions and validate against your exact Bedrock version.\n");
          await download(name+".mcpack",await zip.generateAsync({type:"blob"}));
        }else{
          zip.file("settings.gradle","pluginManagement { repositories { gradlePluginPortal(); maven { url = 'https://maven.fabricmc.net/' }; mavenCentral() } }\nrootProject.name = '"+name+"'\n");
          zip.file("build.gradle","// Starter scaffold only. Configure the official loader plugin and exact mappings for Minecraft "+version+".\nplugins { id 'java' }\nrepositories { mavenCentral() }\njava { toolchain { languageVersion = JavaLanguageVersion.of(21) } }\n");
          zip.file("src/main/resources/README.txt","Add loader metadata (fabric.mod.json or META-INF/mods.toml) and implementation classes for "+target+".\n");
          zip.file("src/main/java/com/example/"+name.toLowerCase()+"/Main.java","package com.example."+name.toLowerCase()+";\n\npublic final class Main {\n    private Main() {}\n    public static void initialize() {\n        // TODO: implement "+idea.replace(/[\r\n]/g," ").slice(0,300)+"\n    }\n}\n");
          await download(name+"-starter-source.zip",await zip.generateAsync({type:"blob"}));
        }
        say("modStatus","تم إنشاء قالب مصدر أولي. ليس ملف مود جاهزاً للتثبيت حتى تضف تنفيذ المنصة وتبنيه.");
      });
      actions.appendChild(button);
    }
  }

  // Report unexpected runtime errors visibly instead of leaving controls silently unresponsive.
  window.addEventListener("error", (event) => {
    const box = $("appRuntimeStatus");
    if (box) box.textContent = "حدث خطأ في إحدى الأدوات: " + (event.message || "خطأ JavaScript");
  });
  const wb = document.querySelector(".workbench");
  if (wb && !$("appRuntimeStatus")) {
    const status = document.createElement("p");status.id="appRuntimeStatus";status.className="status";status.setAttribute("aria-live","polite");
    const head = wb.querySelector(".wb-head");if(head)head.appendChild(status);
  }
})();
