// Build the downloadable worksheet without a dependency installer.
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
const root=new URL("../",import.meta.url);
// Editors can rewrite tracked text with Windows line endings. Keep the
// generated page reproducible and leave encoded binary font data alone.
function read(name,enc="utf8"){
  const value=readFileSync(new URL(name,root),enc);
  return enc==="utf8"?value.replace(/\r\n?/g,"\n"):value;
}
export function build(){
  const notices=[read("LICENSE"),read("fonts/OFL.txt")].join("\n");
  const fonts=[400,700].map(w=>
    "@font-face{font-family:Inter;font-weight:"+w+";font-display:swap;src:url(data:font/woff;base64,"+
    read("fonts/Inter-"+w+".woff","base64")+") format('woff')}"
  ).join("\n");
  const css="/*\n"+notices+"*/\n"+fonts+"\n"+read("src/fieldbook.css");
  // These files use named imports only. Keep them in dependency order.
  const js='"use strict";\n(()=>{\n'+["session","report","app"].map(name=>
    read("src/"+name+".mjs").replace(/^import \{[^\n]+\} from "\.\/(session|report)\.mjs";\n/gm,"").replace(/^export (?=(function|const) )/gm,"")
  ).join("\n")+"\n})();";
  if(/^(import|export) /m.test(js)||/<\/script/i.test(js)||/<\/style/i.test(css))throw Error("Unsupported inline source");
  return read("src/shell.html").replace("/*STYLES*/",()=>css).replace("/*APPLICATION*/",()=>js);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  writeFileSync(new URL("docs/index.html",root),build());
  console.log("Built docs/index.html");
}
