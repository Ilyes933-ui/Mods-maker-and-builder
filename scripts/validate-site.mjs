import fs from "node:fs";
import path from "node:path";
const root=process.cwd();
const htmlFiles=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name==="node_modules"||entry.name===".git")continue;const full=path.join(dir,entry.name);if(entry.isDirectory())walk(full);else if(entry.isFile()&&entry.name.endsWith(".html"))htmlFiles.push(full);}}
walk(root);
const errors=[];
for(const file of htmlFiles){
 const source=fs.readFileSync(file,"utf8");
 const ids=new Set([...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(m=>m[1]));
 const refs=[...source.matchAll(/\b(?:href|src)\s*=\s*["']([^"'#]+)(#[^"']*)?["']/g)];
 for(const match of refs){
  const raw=match[1],hash=match[2]||"";
  if(/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(raw))continue;
  const target=path.resolve(path.dirname(file),decodeURIComponent(raw.split("?")[0]));
  if(!fs.existsSync(target)){errors.push(path.relative(root,file)+": missing "+raw);continue;}
  if(hash&&target.endsWith(".html")){const targetText=fs.readFileSync(target,"utf8");const targetIds=new Set([...targetText.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(m=>m[1]));const anchor=decodeURIComponent(hash.slice(1));if(anchor&&!targetIds.has(anchor))errors.push(path.relative(root,file)+": missing anchor "+raw+hash);}
 }
}
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Validated "+htmlFiles.length+" HTML files: local files and anchors resolve.");
