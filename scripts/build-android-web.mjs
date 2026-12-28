import { cp, mkdir, rm, access } from "node:fs/promises";
import { constants } from "node:fs";

const root = process.cwd();
const output = new URL("../www/", import.meta.url);
const files = ["index.html", "app.webmanifest", "icon.svg"];
const folders = ["css", "js", "pages", "assets"];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const file of files) {
  try {
    await access(new URL("../" + file, import.meta.url), constants.R_OK);
    await cp(new URL("../" + file, import.meta.url), new URL("../www/" + file, import.meta.url));
  } catch {
    if (file === "index.html") throw new Error("Required website entry point index.html is missing.");
  }
}

for (const folder of folders) {
  try {
    await access(new URL("../" + folder, import.meta.url), constants.R_OK);
    await cp(new URL("../" + folder, import.meta.url), new URL("../www/" + folder, import.meta.url), { recursive: true });
  } catch {
    if (["css", "js", "pages"].includes(folder)) throw new Error("Required website folder " + folder + " is missing.");
  }
}

console.log("Android web bundle created in www/.");
