(()=>{'use strict';
const $=id=>document.getElementById(id);
const canvas=$('assetCanvas'),host=$('assetViewport'),board=$('textureBoard'),bctx=board.getContext('2d',{willReadFrequently:true});
let scene,camera,renderer,root,grid,parts=[],selected=null,kind='skin',drag=false,lastX=0,lastY=0,pointerStart=null,paintTool='pen',painting=false,texture=null;
const labels={skin:['مصمم السكنات 3D','معاينة الشخصية ومحرر السكنات','شخصية Minecraft'],cape:['مصمم العباءات 3D','معاينة العباءة على حامل ثلاثي الأبعاد','عباءة Minecraft'],texture:['استوديو التكسترات 3D','ارسم خامة وطبّقها على المجسم','خامة ثلاثية الأبعاد'],item:['صانع الأيتمات 3D','أنشئ أداة أو غرضاً من أجزاء مكعبة','عنصر Minecraft'],block:['صانع البلوكات 3D','أنشئ بلوكات ومجسمات قابلة للتعديل','بلوك Minecraft']};
function mat(color){return new THREE.MeshStandardMaterial({color,roughness:.82,metalness:.02})}
function addPart(name,size,pos,color){const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),mat(color));mesh.name=name;mesh.position.set(...pos);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);parts.push(mesh);refreshParts();selectPart(mesh);return mesh}
function clearModel(){if(root){scene.remove(root);root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})}root=new THREE.Group();scene.add(root);parts=[];selected=null}
function makeModel(){
 clearModel();
 if(kind==='skin'){
  addPart('الرأس',[.72,.72,.72],[0,2.25,0],'#c99770');addPart('الجسم',[.82,1.05,.42],[0,1.35,0],'#496bd8');
  addPart('الذراع الأيسر',[.28,1,.34],[-.58,1.35,0],'#c99770');addPart('الذراع الأيمن',[.28,1,.34],[.58,1.35,0],'#c99770');
  addPart('الساق اليسرى',[.36,.9,.38],[-.22,.38,0],'#293b62');addPart('الساق اليمنى',[.36,.9,.38],[.22,.38,0],'#293b62');
 }else if(kind==='cape'){
  addPart('لوح العباءة',[1.15,1.65,.08],[0,1.1,-.12],'#a33d62');
  addPart('حافة علوية',[1.2,.12,.12],[0,1.92,-.12],'#e2b85b');
 }else if(kind==='item'){
  addPart('مقبض الأداة',[.22,.9,.22],[0,0,0],'#8b6848');addPart('رأس الأداة',[.95,.28,.25],[.35,.5,0],'#b9c4d5');
 }else{
  addPart(kind==='block'?'البلوك الأساسي':'سطح الخامة',[1,1,1],[0,0,0],kind==='block'?'#70b85a':'#7b9cce');
 }
 root.rotation.y=-.35;updateInfo();render();
}
function refreshParts(){const s=$('partSelect');s.innerHTML='';parts.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.name;s.append(o)})}
function selectPart(p){selected=p;const i=parts.indexOf(p);$('partSelect').value=String(i);$('partWidth').value=p.scale.x;$('partHeight').value=p.scale.y;$('partDepth').value=p.scale.z;$('partX').value=p.position.x;$('partY').value=p.position.y;$('partZ').value=p.position.z;$('partColor').value='#'+p.material.color.getHexString();render()}
function applyPart(){if(!selected)return;selected.scale.set(Math.max(.1,+$('partWidth').value||1),Math.max(.1,+$('partHeight').value||1),Math.max(.1,+$('partDepth').value||1));selected.position.set(+$('partX').value||0,+$('partY').value||0,+$('partZ').value||0);selected.material.color.set($('partColor').value);render()}
function refreshSelection(){const p=parts[+$('partSelect').value];if(p)selectPart(p)}
function updateInfo(){$('assetTitle').textContent=labels[kind][0];$('assetSubtitle').textContent=labels[kind][1];$('modelInfo').textContent='المشهد: '+labels[kind][2];$('renderStatus').textContent='عدد الأجزاء: '+parts.length}
function render(){if(renderer&&scene&&camera)renderer.render(scene,camera)}
function init(){if(!window.THREE){$('renderStatus').textContent='تعذر تحميل محرك 3D. تحقق من الاتصال.';return}
 scene=new THREE.Scene();scene.background=new THREE.Color(0x17243a);camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(4,3.4,6);camera.lookAt(0,1,0);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene.add(new THREE.HemisphereLight(0xffffff,0x52617c,2));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(4,8,6);light.castShadow=true;scene.add(light);
 grid=new THREE.GridHelper(12,24,0x6a7892,0x34445b);grid.position.y=-.12;scene.add(grid);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshStandardMaterial({color:0x17243a,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.13;floor.receiveShadow=true;scene.add(floor);
 function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render()}
 new ResizeObserver(resize).observe(host);resize();makeModel();
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();\n canvas.addEventListener('pointerdown',e=>{drag=true;pointerStart={x:e.clientX,y:e.clientY};lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;root.rotation.y+=(e.clientX-lastX)*.009;root.rotation.x=Math.max(-.6,Math.min(.6,root.rotation.x+(e.clientY-lastY)*.005));lastX=e.clientX;lastY=e.clientY;render()});
 canvas.addEventListener('pointerup',e=>{if(drag&&pointerStart&&Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)<5){const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(parts,false);if(hits.length)selectPart(hits[0].object)}drag=false;pointerStart=null});canvas.addEventListener('pointercancel',()=>{drag=false;pointerStart=null});
 canvas.addEventListener('wheel',e=>{e.preventDefault();camera.position.multiplyScalar(e.deltaY>0?1.08:.92);camera.position.clampLength(2.5,15);render()},{passive:false});
}
function setKind(next){kind=next;document.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('active',b.dataset.kind===kind));makeModel();if(kind==='skin'||kind==='cape')$('exportStatus').textContent='لتحرير قالب PNG القياسي للسكنات والعباءات افتح محرر السكنات والعباءات أدناه.'}
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>setKind(b.dataset.kind)));
$('partSelect').addEventListener('change',refreshSelection);$('applyPart').onclick=applyPart;
$('addPart').onclick=()=>{const p=addPart('جزء '+(parts.length+1),[.5,.5,.5],[0,0,0],$('partColor').value);selectPart(p);updateInfo()};
$('duplicatePart').onclick=()=>{if(!selected)return;const p=addPart(selected.name+' نسخة',[selected.geometry.parameters.width*selected.scale.x,selected.geometry.parameters.height*selected.scale.y,selected.geometry.parameters.depth*selected.scale.z],[selected.position.x+.25,selected.position.y+.25,selected.position.z+.25],'#'+selected.material.color.getHexString());selectPart(p)};
$('removePart').onclick=()=>{if(!selected||parts.length<=1){$('exportStatus').textContent='يجب أن يحتوي النموذج على جزء واحد على الأقل.';return}root.remove(selected);selected.geometry.dispose();selected.material.dispose();parts=parts.filter(p=>p!==selected);selected=parts[0];refreshParts();selectPart(selected);updateInfo()};
$('resetCamera').onclick=()=>{root.rotation.set(0,-.35,0);camera.position.set(4,3.4,6);camera.lookAt(0,1,0);render()};
$('gridToggle').onclick=()=>{grid.visible=!grid.visible;$('gridToggle').setAttribute('aria-pressed',String(grid.visible));render()};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{paintTool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b))});
function paint(e){const r=board.getBoundingClientRect(),x=Math.max(0,Math.min(63,Math.floor((e.clientX-r.left)/r.width*64))),y=Math.max(0,Math.min(63,Math.floor((e.clientY-r.top)/r.height*64)));if(paintTool==='fill'){bctx.fillStyle=$('paintColor').value;bctx.fillRect(0,0,64,64)}else if(paintTool==='eraser'){bctx.clearRect(x,y,1,1)}else{bctx.fillStyle=$('paintColor').value;bctx.fillRect(x,y,1,1)}}
board.addEventListener('pointerdown',e=>{painting=true;board.setPointerCapture(e.pointerId);paint(e)});board.addEventListener('pointermove',e=>{if(painting)paint(e)});['pointerup','pointercancel'].forEach(ev=>board.addEventListener(ev,()=>painting=false));
$('clearTexture').onclick=()=>{bctx.clearRect(0,0,64,64);texture=null};
$('textureUpload').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{bctx.clearRect(0,0,64,64);bctx.drawImage(img,0,0,64,64);texture=new THREE.CanvasTexture(board);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;applyTexture()};img.src=URL.createObjectURL(f)};
function applyTexture(){texture=new THREE.CanvasTexture(board);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;if('colorSpace' in texture&&THREE.SRGBColorSpace)texture.colorSpace=THREE.SRGBColorSpace;parts.forEach(p=>{p.material.map=texture;p.material.color.set(0xffffff);p.material.needsUpdate=true});render();$('renderStatus').textContent='تم تطبيق الخامة على '+parts.length+' جزء.'}
$('applyTexture').onclick=applyTexture;
$('downloadTexture').onclick=()=>download('mmb-texture.png',board.toDataURL('image/png'));
function download(name,data){const a=document.createElement('a');a.href=data;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();if(String(data).startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(data),1000)}
function modelData(){return {format:'mmb-3d-project-v1',kind,rotation:root.rotation.toArray(),name:$('assetName').value.trim()||'my_asset',parts:parts.map(p=>({name:p.name,position:p.position.toArray(),scale:p.scale.toArray(),size:[p.geometry.parameters.width,p.geometry.parameters.height,p.geometry.parameters.depth],color:'#'+p.material.color.getHexString()})),texture:board.toDataURL('image/png'),createdAt:new Date().toISOString()}}
$('saveProject').onclick=()=>{localStorage.setItem('mmb-3d-asset-project',JSON.stringify(modelData()));$('exportStatus').textContent='تم حفظ المشروع محلياً في هذا المتصفح.'};
$('loadProject').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('mmb-3d-asset-project')||'null');if(!d||!Array.isArray(d.parts))throw new Error('لا يوجد مشروع محفوظ.');kind=d.kind||'block';document.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('active',b.dataset.kind===kind));$('assetName').value=d.name||'my_asset';clearModel();d.parts.forEach(p=>{const m=addPart(p.name,p.size||p.scale,p.position,p.color);m.scale.fromArray(p.scale||[1,1,1])});if(Array.isArray(d.rotation))root.rotation.fromArray(d.rotation);if(d.texture){const img=new Image();img.onload=()=>{bctx.clearRect(0,0,64,64);bctx.drawImage(img,0,0,64,64);applyTexture()};img.src=d.texture}updateInfo();$('exportStatus').textContent='تم تحميل المشروع.'}catch(e){$('exportStatus').textContent=e.message}};
$('exportModel').onclick=()=>{const d=modelData(),edition=$('targetEdition').value,name=(d.name.replace(/[^a-z0-9_-]/gi,'_')||'asset');if(edition==='generic'){let v=[],f=[],offset=1;d.parts.forEach(p=>{const [x,y,z]=p.position,[w,h,dep]=p.size.map((n,i)=>n*p.scale[i]),x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-dep/2,z1=z+dep/2;v.push([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);[[1,2,3,4],[5,8,7,6],[1,5,6,2],[2,6,7,3],[3,7,8,4],[5,1,4,8]].forEach(a=>f.push(a.map(n=>n+offset-1)));offset+=8});download(name+'.obj',URL.createObjectURL(new Blob(['# MMB OBJ export\n',...v.map(a=>'v '+a.join(' ')),...f.map(a=>'f '+a.join(' '))].join('\n'),{type:'text/plain'})));$('exportStatus').textContent='تم تصدير شبكة OBJ. الخامات غير مضمّنة في OBJ هذا.';return}
if(edition==='bedrock'){const cubes=d.parts.map(p=>({origin:[p.position[0]-p.size[0]*p.scale[0]/2,p.position[1]-p.size[1]*p.scale[1]/2,p.position[2]-p.size[2]*p.scale[2]/2],size:p.size.map((n,i)=>n*p.scale[i]),uv:[0,0]}));const out={format_version:'1.12.0','minecraft:geometry':[{description:{identifier:'geometry.'+name,texture_width:64,texture_height:64,visible_bounds_width:4,visible_bounds_height:4,visible_bounds_offset:[0,1,0]},bones:[{name:'root',pivot:[0,0,0],cubes}]}]};download(name+'.geometry.json',URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'})));download(name+'.png',board.toDataURL('image/png'));$('exportStatus').textContent='تم إنشاء ملف Geometry JSON وصورة PNG. راجع UV واربط الملف داخل Add-on قبل الاستخدام.';return}
const out={format:'mmb-java-model-v1',notice:'Project descriptor, not a ready-to-install Java mod model.',...d};download(name+'.java-model.json',URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'})));download(name+'.png',board.toDataURL('image/png'));$('exportStatus').textContent='تم تصدير وصف مشروع Java وPNG؛ يلزم ربطه بنظام مود مناسب مثل Fabric أو Forge.'};
init();
})();