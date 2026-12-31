/* Advanced local tools for Mods Maker & Builder.
   These tools run in the browser; no secret keys are stored here. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const save = (key, value) => localStorage.setItem("mmb-" + key, JSON.stringify(value));
  const download = (name, blob) => {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const textFile = (name, value, type = "application/json") =>
    download(name, new Blob([value], { type }));
  const safeName = (value) => (value || "my_asset").toLowerCase().replace(/[^a-z0-9_ -]/g, "").trim().replace(/[ -]+/g, "_").slice(0, 48) || "my_asset";

  // PWA: cache only same-origin application files. The app remains usable offline after first visit.
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    const script = document.currentScript;
    const swUrl = new URL("../sw.js", script.src);
    window.addEventListener("load", () => navigator.serviceWorker.register(swUrl.href).catch(() => {}));
  }

  // Complete local project backup/restore.
  const wb = document.querySelector(".workbench");
  if (wb) {
    const backup = document.createElement("section");
    backup.className = "tool-pane";
    backup.id = "pane-backup";
    backup.innerHTML = '<h2>نسخ احتياطي للمشاريع</h2><p>صدّر إعدادات ومشاريع هذا المتصفح في ملف واحد، أو استعد نسخة سابقة. لا يتضمن النسخ مفاتيح خادم أو بيانات حسابات.</p><div class="actions"><button class="primary" id="exportWorkspaceBackup">تصدير نسخة احتياطية كاملة</button><label class="file-button">استيراد نسخة احتياطية <input id="importWorkspaceBackup" type="file" accept=".mmb.json,.json" hidden></label></div><p class="status" id="backupStatus" aria-live="polite"></p>';
    const nav = document.querySelector(".wb-tabs");
    if (nav) {
      const tab = document.createElement("button");
      tab.type = "button"; tab.dataset.tab = "backup"; tab.textContent = "النسخ الاحتياطي";
      nav.appendChild(tab);
      wb.appendChild(backup);
      tab.addEventListener("click", () => {
        nav.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b === tab));
        wb.querySelectorAll(".tool-pane").forEach((p) => p.classList.toggle("active", p.id === "pane-backup"));
        history.replaceState(null, "", "#pane-backup");
      });
    }
    $("exportWorkspaceBackup").addEventListener("click", () => {
      const data = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("mmb-") && !/token|secret|api-key/i.test(key)) data[key] = localStorage.getItem(key);
      }
      textFile("mods-maker-builder-backup.mmb.json", JSON.stringify({
        format: "mmb-workspace-backup-v1", createdAt: new Date().toISOString(), data
      }, null, 2));
      $("backupStatus").textContent = "تم إنشاء النسخة الاحتياطية. احتفظ بالملف في مكان آمن.";
    });
    $("importWorkspaceBackup").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0]; if (!file) return;
      try {
        if (file.size > 15 * 1024 * 1024) throw new Error("حجم الملف أكبر من 15 ميغابايت.");
        const pack = JSON.parse(await file.text());
        if (pack.format !== "mmb-workspace-backup-v1" || !pack.data || typeof pack.data !== "object") throw new Error("هذا ليس ملف نسخة احتياطية صالحاً.");
        Object.entries(pack.data).forEach(([key, value]) => {
          if (key.startsWith("mmb-") && typeof value === "string" && !/token|secret|api-key/i.test(key)) localStorage.setItem(key, value);
        });
        $("backupStatus").textContent = "تم استيراد النسخة. أعد تحميل الصفحة لعرض كل المشاريع المستعادة.";
      } catch (error) { $("backupStatus").textContent = "تعذر الاستيراد: " + error.message; }
      event.target.value = "";
    });
  }

  // Resource-pack builder: generates real Java resource-pack ZIP or Bedrock .mcpack.
  if (wb) {
    const nav = document.querySelector(".wb-tabs");
    const panel = document.createElement("section");
    panel.className = "tool-pane"; panel.id = "pane-packs";
    panel.innerHTML = `
      <h2>منشئ حزم الموارد</h2>
      <p>أنشئ حزمة موارد أولية قابلة للاستيراد في Java أو Bedrock باستخدام تكسترة PNG. هذا لا يحوّل مودات أو شادرات بين المنصتين.</p>
      <div class="form-grid">
        <label>اسم الحزمة<input id="packName" value="My Minecraft Pack" maxlength="48"></label>
        <label>المنصة<select id="packTarget"><option value="java">Java Edition · ZIP</option><option value="bedrock">Bedrock Edition · MCPACK</option></select></label>
        <label id="javaFormatWrap">رقم pack_format في Java<input id="javaPackFormat" type="number" min="1" max="100" value="34"></label>\n        <label id="bedrockVersionWrap" hidden>أقل إصدار Bedrock مطلوب<input id="bedrockMinVersion" value="1.20.0" inputmode="numeric" maxlength="16"></label>
        <label>اسم التكسترة<input id="packTextureName" value="my_block" maxlength="48"></label>
        <label>نوع التكسترة<select id="packTextureType"><option value="block">بلوك</option><option value="item">آيتم</option></select></label>
        <label>ملف PNG (اختياري)<input id="packTextureFile" type="file" accept="image/png"></label>
      </div>
      <label>وصف الحزمة<textarea id="packDescription" rows="2" maxlength="200">Custom content created with Mods Maker & Builder.</textarea></label>
      <div class="actions"><button class="primary" id="buildResourcePack">إنشاء وتنزيل الحزمة</button><button id="useCurrentTexture">استخدام التكسترة المفتوحة في الاستوديو</button></div>
      <p class="status" id="packStatus" aria-live="polite">اختر المنصة والتكسترة ثم أنشئ الحزمة.</p>
      <p class="muted">Java: يضيف الصورة إلى assets/minecraft/textures/block أو item. Bedrock: ينشئ manifest.json وterrain_texture.json وحزمة .mcpack. قد تحتاج إلى تعديل pack_format أو اختبار الحزمة مع إصدارك.</p>`;
    if (nav) {
      const tab = document.createElement("button"); tab.type = "button"; tab.dataset.tab = "packs"; tab.textContent = "حزم الموارد";
      nav.appendChild(tab); wb.appendChild(panel);
      tab.addEventListener("click", () => {
        nav.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b === tab));
        wb.querySelectorAll(".tool-pane").forEach((p) => p.classList.toggle("active", p.id === "pane-packs"));
        history.replaceState(null, "", "#pane-packs");
      });
    }
    let selectedTexture = null;
    $("packTarget").addEventListener("change", () => { $("javaFormatWrap").hidden = $("packTarget").value !== "java"; $("bedrockVersionWrap").hidden = $("packTarget").value !== "bedrock"; });
    $("packTextureFile").addEventListener("change", async (e) => { selectedTexture = e.target.files[0] || null; });
    $("useCurrentTexture").addEventListener("click", async () => {
      const canvas = $("textureCanvas");
      if (!canvas) { $("packStatus").textContent = "لوحة التكسترات غير متاحة في هذه الصفحة."; return; }
      selectedTexture = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      $("packStatus").textContent = selectedTexture ? "تم اختيار التكسترة الحالية من الاستوديو." : "اللوحة فارغة أو تعذر تصديرها.";
    });
    $("buildResourcePack").addEventListener("click", async () => {
      const button = $("buildResourcePack");
      try {
        button.disabled = true; $("packStatus").textContent = "جارٍ تجهيز ملفات الحزمة...";
        if (!window.JSZip) throw new Error("مكتبة ضغط الملفات لم تُحمّل. تحقق من الإنترنت ثم أعد تحميل الصفحة.");
        let imageBlob = selectedTexture;
        if (!imageBlob) {
          const canvas = $("textureCanvas");
          if (canvas) imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        }
        if (!imageBlob) throw new Error("ارسم تكسترة أو اختر ملف PNG أولاً.");
        const zip = new JSZip(), target = $("packTarget").value;
        const name = safeName($("packTextureName").value), title = $("packName").value.trim() || "My Minecraft Pack";
        const description = $("packDescription").value.trim() || title;
        const type = $("packTextureType").value;
        const bytes = await imageBlob.arrayBuffer();
        if (target === "java") {
          const path = type === "block" ? "assets/minecraft/textures/block/" : "assets/minecraft/textures/item/";
          zip.file(path + name + ".png", bytes);
          zip.file("pack.mcmeta", JSON.stringify({pack:{pack_format:Math.max(1, Number($("javaPackFormat").value)||34), description}}, null, 2));
          zip.file("README-MMB.txt", "Created with Mods Maker & Builder. Check pack_format against your Minecraft Java version.\n");
          const blob = await zip.generateAsync({type:"blob"});
          download(safeName(title) + "-resource-pack.zip", blob);
        } else {
          const headerId = crypto.randomUUID(), moduleId = crypto.randomUUID();
          zip.file("manifest.json", JSON.stringify({format_version:2,header:{name:title,description,uuid:headerId,version:[1,0,0],min_engine_version:(($("bedrockMinVersion").value || "1.20.0").match(/\d+/g) || ["1","20","0"]).slice(0,3).concat([0,0,0]).slice(0,3).map(Number)},modules:[{type:"resources",uuid:moduleId,version:[1,0,0]}]}, null, 2));
          if (type === "block") {
            zip.file("textures/blocks/" + name + ".png", bytes);
            zip.file("textures/terrain_texture.json", JSON.stringify({
              resource_pack_name: title, texture_name: "atlas.terrain", padding: 8, num_mip_levels: 4,
              texture_data: { [name]: { textures: "textures/blocks/" + name } }
            }, null, 2));
          } else {
            zip.file("textures/items/" + name + ".png", bytes);
            zip.file("textures/item_texture.json", JSON.stringify({
              resource_pack_name: title, texture_name: "atlas.items", texture_data: {
                [name]: { textures: "textures/items/" + name }
              }
            }, null, 2));
          }
          zip.file("texts/languages.json", JSON.stringify(["en_US"]));
          zip.file("texts/en_US.lang", "pack.name="+title+"\npack.description="+description+"\n");
          const blob = await zip.generateAsync({type:"blob"});
          download(safeName(title) + ".mcpack", blob);
        }
        $("packStatus").textContent = "تم إنشاء ملف الحزمة. اختبره داخل إصدار Minecraft المستهدف.";
      } catch (error) { $("packStatus").textContent = "تعذر إنشاء الحزمة: " + error.message; }
      finally { button.disabled = false; }
    });
  }

  // Export the current cube model as a basic OBJ mesh for use in common 3D tools.
  const modelExport = document.querySelector(".model-export .actions");
  if (modelExport && $("modelName")) {
    const objButton = document.createElement("button");
    objButton.textContent = "تصدير النموذج OBJ";
    objButton.addEventListener("click", () => {
      const saveButton = $("saveModelProject"); if (saveButton) saveButton.click();
      const saved = (() => { try { return JSON.parse(localStorage.getItem("mmb-model-studio") || "null"); } catch { return null; } })();
      const parts = saved && Array.isArray(saved.parts) ? saved.parts : null;
      if (!parts || !parts.length) { $("modelStatus").textContent = "احفظ النموذج محلياً أولاً ثم صدّره بصيغة OBJ."; return; }
      let vertices = [], faces = [], offset = 1;
      parts.forEach((part) => {
        const [x,y,z] = part.position, [w,h,d] = part.size, x0=x-w/2, x1=x+w/2, y0=y-h/2, y1=y+h/2, z0=z-d/2, z1=z+d/2;
        vertices.push([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
        [[1,2,3,4],[5,8,7,6],[1,5,6,2],[2,6,7,3],[3,7,8,4],[5,1,4,8]].forEach(face => faces.push(face.map(n=>n+offset-1)));
        offset += 8;
      });
      const obj = ["# MMB model export", ...vertices.map(v=>"v "+v.join(" ")), ...faces.map(f=>"f "+f.join(" "))].join("\n");
      textFile(safeName($("modelName").value)+".obj", obj, "text/plain");
      $("modelStatus").textContent = "تم تصدير النموذج كشبكة OBJ أساسية. الخامات والهيكل العظمي غير مضمنة.";
    });
    modelExport.appendChild(objButton);
  }

  // Save a portable project specification from all active editors.
  const modExport = $("exportMod");
  if (modExport) {
    const old = modExport.onclick;
    modExport.addEventListener("contextmenu", (e) => e.preventDefault());
    // Keep the existing JSON export untouched; the workspace backup above covers all local tools.
  }
})();
