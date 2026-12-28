(()=>{'use strict';
const $=id=>document.getElementById(id), canvas=$('skinCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
const STORE='mmb-skin-library-v1',OUTFITS='mmb-skin-outfits-v1';
let undo=[],redo=[],drawing=false,last=null,showCape=true,showHat=true,scene,camera,renderer,character,shirt,pants,shoes,cape,hat,drag=false,lastX=0,rotation=.45;
function snapshot(){undo.push(ctx.getImageData(0,0,64,64));if(undo.length>40)undo.shift();redo=[]}
function blank(){ctx.clearRect(0,0,64,64)}
function pixel(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(63,Math.floor((e.clientX-r.left)/r.width*64))),y:Math.max(0,Math.min(63,Math.floor((e.clientY-r.top)/r.height*64)))}}
function paint(e){const p=pixel(e),size=+$('brushSize').value,col=$('tool').value==='eraser'?'rgba(0,0,0,0)':$('brushColor').value;if($('tool').value==='picker'){const d=ctx.getImageData(p.x,p.y,1,1).data;$('brushColor').value='#'+[...d.slice(0,3)].map(v=>v.toString(16).padStart(2,'0')).join('');return}
if($('tool').value==='fill'){ctx.fillStyle=col;ctx.fillRect(0,0,64,64);return}
ctx.fillStyle=col;ctx.fillRect(p.x-Math.floor(size/2),p.y-Math.floor(size/2),size,size)}
function begin(e){e.preventDefault();snapshot();drawing=true;canvas.setPointerCapture(e.pointerId);paint(e);last=pixel(e)}
function move(e){if(!drawing)return;const p=pixel(e);if(last&&Math.abs(p.x-last.x)+Math.abs(p.y-last.y)>1){const dx=p.x-last.x,dy=p.y-last.y,n=Math.max(Math.abs(dx),Math.abs(dy));for(let i=1;i<=n;i++)paint({clientX:canvas.getBoundingClientRect().left+(last.x+dx*i/n+.5)*canvas.getBoundingClientRect().width/64,clientY:canvas.getBoundingClientRect().top+(last.y+dy*i/n+.5)*canvas.getBoundingClientRect().height/64})}else paint(e);last=p;render3d()}
function end(){drawing=false;last=null;render3d()}
canvas.addEventListener('pointerdown',begin);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
$('undoBtn').onclick=()=>{if(undo.length){redo.push(ctx.getImageData(0,0,64,64));ctx.putImageData(undo.pop(),0,0);render3d()}};$('redoBtn').onclick=()=>{if(redo.length){undo.push(ctx.getImageData(0,0,64,64));ctx.putImageData(redo.pop(),0,0);render3d()}};
$('clearBtn').onclick=()=>{snapshot();blank();render3d();$('editorStatus').textContent='تم مسح اللوحة.'};
$('importSkin').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{if(im.width!==64||im.height!==64){$('editorStatus').textContent='يجب أن تكون الصورة 64×64 بكسل.';return}snapshot();blank();ctx.drawImage(im,0,0);render3d();$('editorStatus').textContent='تم استيراد السكن.'};im.src=URL.createObjectURL(f)};
function download(){const a=document.createElement('a');a.download='mmb-skin.png';a.href=canvas.toDataURL('image/png');a.click()}
$('downloadSkin').onclick=download;
function getLib(){try{return JSON.parse(localStorage.getItem(STORE)||'[]')}catch{return []}}
function save(){const name=prompt('اسم السكن:','My Skin');if(!name)return;const lib=getLib();lib.unshift({id:Date.now(),name, png:canvas.toDataURL('image/png'),date:new Date().toISOString()});localStorage.setItem(STORE,JSON.stringify(lib.slice(0,40)));$('editorStatus').textContent='تم حفظ السكن في مكتبتك المحلية.';renderLibrary()}
$('saveSkin').onclick=save;
function init3d(){const host=$('characterViewport');if(!window.THREE){host.insertAdjacentHTML('beforeend','<p class="hint">تعذر تحميل مكتبة العرض ثلاثي الأبعاد. يمكنك استخدام محرر PNG.</p>');return}
scene=new THREE.Scene();scene.background=new THREE.Color(0x17243a);camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(4,3.1,7);renderer=new THREE.WebGLRenderer({canvas:$('characterCanvas'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));scene.add(new THREE.HemisphereLight(0xffffff,0x53617c,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,7,5);scene.add(light);character=new THREE.Group();scene.add(character);
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8});function box(w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);character.add(m);return m}
box(.65,.65,.65,0xc98f68,0,2.35,0);hat=box(.68,.18,.68,0x47352e,0,2.77,0);box(.65,.18,.66,0x47352e,0,2.68,0);
shirt=box(.9,1.05,.46,0x496bd8,0,1.48,0);box(.3,1,.38,0xc98f68,-.63,1.48,0);box(.3,1,.38,0xc98f68,.63,1.48,0);
pants=box(.86,.85,.44,0x293b62,0,.52,0);box(.39,.8,.4,0x293b62,-.23,-.28,0);box(.39,.8,.4,0x293b62,.23,-.28,0);
shoes=box(.88,.2,.48,0x242832,0,-.72,.03);cape=box(.82,1.15,.12,0xa33d62,0,1.45,-.34);cape.visible=showCape;
const eyeMat=mat(0x17202c);box(.07,.07,.03,0x17202c,-.14,2.4,.34);box(.07,.07,.03,0x17202c,.14,2.4,.34);
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)}window.addEventListener('resize',resize);resize();renderer.render(scene,camera);
$('characterCanvas').addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)});$('characterCanvas').addEventListener('pointermove',e=>{if(drag){rotation+=(e.clientX-lastX)*.012;lastX=e.clientX;character.rotation.y=rotation;renderer.render(scene,camera)}});['pointerup','pointercancel'].forEach(ev=>$('characterCanvas').addEventListener(ev,()=>drag=false));
$('zoom').oninput=e=>{camera.position.set(4*100/e.target.value,3.1*100/e.target.value,7*100/e.target.value);renderer.render(scene,camera)};
$('modelType').onchange=e=>{const slim=e.target.value==='slim';character.children.filter(x=>x.geometry?.type==='BoxGeometry').forEach(x=>{if(x===shirt)x.scale.x=slim?.86:1;if(x===pants)x.scale.x=slim?.9:1});renderer.render(scene,camera)};
}
function render3d(){if(!renderer)return;const data=ctx.getImageData(0,0,64,64).data;let total=[0,0,0],n=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>0){total[0]+=data[i];total[1]+=data[i+1];total[2]+=data[i+2];n++}if(n){shirt.material.color.setRGB(total[0]/n/255,total[1]/n/255,total[2]/n/255)}renderer.render(scene,camera)}
$('resetView').onclick=()=>{rotation=.45;if(character){character.rotation.y=rotation;camera.position.set(4,3.1,7);camera.lookAt(0,1,0);renderer.render(scene,camera)}};
$('toggleCape').onclick=()=>{showCape=!showCape;if(cape){cape.visible=showCape;renderer.render(scene,camera)}$('capeEnabled').checked=showCape};
$('toggleHat').onclick=()=>{showHat=!showHat;if(hat){hat.visible=showHat;renderer.render(scene,camera)}$('hatEnabled').checked=showHat};
$('capeEnabled').onchange=e=>{showCape=e.target.checked;if(cape){cape.visible=showCape;renderer.render(scene,camera)}};
$('hatEnabled').onchange=e=>{showHat=e.target.checked;if(hat){hat.visible=showHat;renderer.render(scene,camera)}};
function applyOutfit(){if(!shirt)return;shirt.material.color.set($('shirtColor').value);pants.material.color.set($('pantsColor').value);shoes.material.color.set($('shoeColor').value);cape.material.color.set($('capeColor').value);cape.visible=$('capeEnabled').checked;hat.visible=$('hatEnabled').checked;renderer.render(scene,camera)}
$('applyOutfit').onclick=applyOutfit;$('resetOutfit').onclick=()=>{[['shirtColor','#496bd8'],['pantsColor','#293b62'],['shoeColor','#242832'],['capeColor','#a33d62']].forEach(([id,v])=>$(id).value=v);applyOutfit()};
function outfits(){try{return JSON.parse(localStorage.getItem(OUTFITS)||'[]')}catch{return []}}
function renderOutfits(){const el=$('outfitList');el.innerHTML='';outfits().forEach(o=>{const d=document.createElement('div');d.className='saved-item';const b=document.createElement('button');b.textContent='تطبيق';b.onclick=()=>{Object.entries(o.colors).forEach(([id,v])=>$(id).value=v);applyOutfit()};const title=document.createElement('strong');title.textContent=o.name;d.append(title,b);el.append(d)})}
$('saveOutfit').onclick=()=>{const name=prompt('اسم الطقم:','My Outfit');if(!name)return;const list=outfits();list.unshift({name,colors:{shirtColor:$('shirtColor').value,pantsColor:$('pantsColor').value,shoeColor:$('shoeColor').value,capeColor:$('capeColor').value}});localStorage.setItem(OUTFITS,JSON.stringify(list.slice(0,30)));renderOutfits()};
function renderLibrary(){const el=$('skinLibrary');if(!el)return;el.innerHTML='';const list=getLib();if(!list.length){el.textContent='لا توجد سكنات محفوظة بعد.';return}list.forEach(item=>{const d=document.createElement('article');d.className='saved-item';const im=document.createElement('img');im.src=item.png;im.alt=item.name;im.style='width:100%;max-width:150px;image-rendering:pixelated;display:block;margin:auto';const title=document.createElement('strong');title.textContent=item.name;const date=document.createElement('small');date.textContent=new Date(item.date).toLocaleString();const load=document.createElement('button');load.textContent='فتح في المحرر';load.onclick=()=>{const image=new Image();image.onload=()=>{ctx.clearRect(0,0,64,64);ctx.drawImage(image,0,0);render3d();show('editor')};image.src=item.png};const dl=document.createElement('button');dl.textContent='تنزيل';dl.onclick=()=>{const a=document.createElement('a');a.href=item.png;a.download=item.name.replace(/[^\p{L}\p{N}_-]/gu,'_')+'.png';a.click()};const del=document.createElement('button');del.textContent='حذف';del.onclick=()=>{if(confirm('حذف السكن من المكتبة المحلية؟')){localStorage.setItem(STORE,JSON.stringify(getLib().filter(x=>x.id!==item.id)));renderLibrary()}};d.append(im,title,date,load,dl,del);el.append(d)})}
function show(name){document.querySelectorAll('.skin-view').forEach(v=>v.classList.toggle('active',v.id==='view-'+name));document.querySelectorAll('.skin-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(name==='library')renderLibrary()}
document.querySelectorAll('.skin-nav button').forEach(b=>b.onclick=()=>show(b.dataset.view));$('refreshLibrary').onclick=renderLibrary;
init3d();renderOutfits();renderLibrary();applyOutfit();
})();