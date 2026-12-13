import fs from "node:fs"; import { BG } from "./bg.mjs"; import { DEFS } from "./defs.mjs";
fs.mkdirSync("out", { recursive: true });
for (const d of DEFS) { const W = d.w || 1080, H = d.h || 1920; fs.writeFileSync(`out/${d.key}.svg`, BG[d.bgKey || d.key](W, H)); }
fs.writeFileSync("out/defs.json", JSON.stringify(DEFS));
