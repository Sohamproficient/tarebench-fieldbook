import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";
import {build} from "../tools/build.mjs";
const page=readFileSync(new URL("../docs/index.html",import.meta.url),"utf8");
test("the shipped page reproduces byte for byte",()=>{
  assert.equal(page,build());
  assert.match(page,/SIL OPEN FONT LICENSE/);
  assert.match(page,/MIT License/);
  const scripts=[...page.matchAll(/<script>([\s\S]+?)<\/script>/g)];
  assert.equal(scripts.length,1);new Script(scripts[0][1]);
});
test("offline file is self-contained with no storage or transmission APIs",()=>{
  assert.match(page,/connect-src 'none'/);
  assert.doesNotMatch(page,/<script src|<iframe|<form\b|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|@import|navigator\.serial/);
  const sources=[...page.matchAll(/\b(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)];
  assert.ok(sources.length>=4);
  for(const result of sources)assert.match(result[1]||result[2],/^(data:|#)/);
});
test("markup IDs, controls and navigation destinations resolve",()=>{
  const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,id] of page.matchAll(/(?:data-page=|data-next=|for=|aria-labelledby=|aria-describedby=|byId\(|put\()"([\w-]+)"(?!\+)/g)){
    assert.ok(ids.includes(id),id);
  }
});
test("README links and example output are current",async()=>{
  const {example}=await import("../src/session.mjs");
  const {markdown}=await import("../src/report.mjs");
  const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
  assert.equal(read("examples/practice.md"),markdown(example()));
  for(const [,link] of read("README.md").matchAll(/\]\(([^)]+)\)/g)){
    if(!link.startsWith("https:")) assert.ok(read(link).length>0,link);
  }
});
test("CRLF source files build the same offline page in a path with spaces",async t=>{
  const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import("node:fs");
  const {tmpdir}=await import("node:os");
  const {join}=await import("node:path");
  const {execFileSync}=await import("node:child_process");
  const root=mkdtempSync(join(tmpdir(),"Fieldbook test "));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const dir of ["tools","src","fonts","docs"])mkdirSync(join(root,dir));
  for(const file of ["LICENSE","fonts/OFL.txt","tools/build.mjs","src/shell.html","src/fieldbook.css",
                     "src/session.mjs","src/report.mjs","src/app.mjs","fonts/Inter-400.woff","fonts/Inter-700.woff"]){
    const data=readFileSync(new URL("../"+file,import.meta.url));
    writeFileSync(join(root,file),file.endsWith(".woff")?data:data.toString().replace(/\r?\n/g,"\r\n"));
  }
  execFileSync(process.execPath,["tools/build.mjs"],{cwd:root,stdio:"pipe"});
  assert.ok(readFileSync(join(root,"docs/index.html"),"utf8")===page);
});
