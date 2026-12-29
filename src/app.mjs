import {blank, example, maxBytes, maxRuns, emptyRun, cycles, checks, details, outcomes, currencies, parseDraft, changeUnit, setReading, summary, weight, money, expected} from "./session.mjs";
import {blocks, markdown} from "./report.mjs";

const byId=id=>document.getElementById(id);
const put=(id,value)=>byId(id).textContent=value;
const node=(kind,cls="",text="")=>{
  const el=document.createElement(kind);
  el.className=cls;el.textContent=text;
  return el;
};
const paths={
 open:"M4 18H2V5h7l2 3h10v3 M3 19l3-7h16l-3 7H3Z",
 save:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
 add:"M12 4v16M4 12h16",
 reset:"M4 5v6h6M4 11a8 8 0 1 1 2 7",
 scale:"M3 4h18l-3 5H6L3 4ZM7 12h10l4 8H3l4-8Zm3 4h4",
 setup:"M3 7h4m4 0h10M9 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM3 17h10m4 0h4M15 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
 pulse:"M2 12h5l3-8 4 16 3-8h5",
 report:"M5 3h9l5 5v13H5V3Zm9 0v6h5M9 13h6M9 17h5",
 copy:"M8 8h12v13H8V8ZM4 16H3V3h12v1",
 print:"M6 7V3h12v4M6 17H2V8h20v9h-4M6 14h12v7H6v-7Zm12-3h1",
 erase:"M4 17l10-13 7 5-9 12H9l-5-4Zm5-6 7 5m-5 5h10",
 check:"M4 12l5 5L20 6",
 error:"M12 3 2 21h20L12 3Zm0 7v4m0 3v.2",
 pending:"M12 4a8 8 0 1 0 .1 0M12 8v5l3 2"
};
function icon(name){
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":1.85,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":true})) svg.setAttribute(k,v);
  const path=document.createElementNS(ns,"path");
  path.setAttribute("d",paths[name]);svg.append(path);return svg;
}
for(const b of document.querySelectorAll("[data-icon]")) b.prepend(icon(b.dataset.icon));
function populate(select,options){
  for(const [k,v] of Object.entries(options)) select.add(new Option(v,k));
}
populate(byId("currency"),Object.fromEntries(Object.keys(currencies).map(k=>[k,k==="OTHER"?"Other":k])));
populate(byId("cycle"),cycles);

let sheet=example(), index=1, current="measure", dirty=false, downloadRequested=false, timer, renderNumber=0;
const number=i=>String(i+1).padStart(2,"0");
const practice=()=>sheet.mode==="practice";
function toast(msg){
  clearTimeout(timer);
  put("toast",msg);
  timer=setTimeout(()=>put("toast",""),3700);
}
function notice(text=""){put("message",text);}
function state(){
  put("stateLabel",dirty?"Unsaved changes · Save a draft before closing.":practice()?"Practice only · Fictional data":"Manual observations · Local session");
}
function change(){
  dirty=true;downloadRequested=false;renderNumber++;notice();state();
}
function ask(title,body,choice,callback){
  const dialog=byId("confirm");
  put("confirmTitle",title);put("confirmText",body);put("accept",choice);
  byId("accept").onclick=()=>{dialog.close();callback();};
  byId("cancel").onclick=()=>dialog.close();
  dialog.showModal();
}
function replace(next,label){
  const apply=()=>{
    sheet=next;index=practice()?1:0;dirty=false;downloadRequested=false;renderNumber++;
    window.clearTimeout(timer);put("toast","");
    clearReport();
    draw();go("measure");state();
  };
  if(dirty) ask("Replace this worksheet?",downloadRequested?
    "The current worksheet will be cleared. Make sure the draft download finished before replacing it.":
    "Your unsaved entries will be lost. Cancel and use Save draft to keep a copy first.",label,apply);
  else apply();
}
function go(page){
  current=page;notice();
  for(const b of document.querySelectorAll("[data-page]")){
    const chosen=b.dataset.page===page;
    if(chosen) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
    byId(b.dataset.page).hidden=!chosen;
  }
  if(page==="report") showReport();
  if(page==="recover") recoverySummary();
  if(page==="setup") setupFields.get("short").parentElement.hidden=summary(sheet).tested>=3;
  const here=document.querySelector('[aria-current="page"]');
  here.focus({preventScroll:true});
  if(byId("nav").getBoundingClientRect().top<0) byId("nav").scrollIntoView({block:"start"});
}
for(const b of document.querySelectorAll("[data-page],[data-next]")) b.onclick=()=>go(b.dataset.page||b.dataset.next);
byId("fresh").onclick=()=>replace(blank(),"Start blank test");
byId("sample").onclick=()=>replace(example(),"Load example");
function inputValue(input){
  // Pasted directional formatting and control characters do not belong in a report.
  const t=input.value.replace(/\r?\n/g," ").replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu," ");
  if(t!==input.value){input.value=t; toast("Hidden formatting characters removed.");}
  return t;
}
// A single-line text field can silently join spreadsheet rows on paste.
// Permit a single trailing line ending. A tab or another line break can
// indicate a blank neighbouring cell, even at the edges of the selection.
document.addEventListener("paste",event=>{
  const field=event.target;
  if(field.inputMode!=="decimal")return;
  const raw=event.clipboardData?.getData("text/plain")??"";
  const part=raw.length>128?"":raw.replace(/(?:\r\n|\r|\n)$/,"").replace(/^ +| +$/g,"");
  const length=field.value.length-(field.selectionEnd-field.selectionStart)+part.length;
  if(!part || /[\s\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(part) || length>field.maxLength){
    event.preventDefault();
    toast("Paste one number at a time. This entry was left unchanged.");
  }else if(raw!==part){
    event.preventDefault();
    field.setRangeText(part,field.selectionStart,field.selectionEnd,"end");
    field.dispatchEvent(new Event("input",{bubbles:true}));
  }
});
document.addEventListener("drop",event=>{
  if(event.target.inputMode!=="decimal")return;
  event.preventDefault();
  toast("Type or paste one number into the field.");
});
function textField(id,name,tip,max=320,long=false){
  const input=node(long?"textarea":"input");
  if(long) input.rows=2;
  input.id=id;input.autocomplete="off";input.maxLength=max;input.placeholder=tip;
  input.setAttribute("aria-label",name);
  return input;
}
const setupFields=new Map(),recoveryFields=new Map();
for(const [key,name,tip] of details){
  const input=textField("field-"+key,name,tip,320,["steps","limits","short"].includes(key));
  const wrap=node("label",["settings","precision","steps","limits","short"].includes(key)?"wide":"",name);
  input.oninput=()=>{sheet.setup[key]=inputValue(input);change();};
  wrap.append(input);byId("fields").append(wrap);setupFields.set(key,input);
}
for(const [key,name,tip] of checks){
  const div=node("div","recovery"), info=node("div");
  info.append(node("h3","",name),node("p","",tip));
  const select=node("select");populate(select,outcomes);
  select.id="outcome-"+key;select.setAttribute("aria-label",name+" outcome");
  const note=textField("check-"+key,name+" notes","Observed result or reason for skipping");
  note.className="wide";
  select.onchange=()=>{sheet.checks[key].outcome=select.value;change();recoverySummary();};
  note.oninput=()=>{sheet.checks[key].note=inputValue(note);change();};
  div.append(info,select,note);byId("checks").append(div);recoveryFields.set(key,{select,note});
}
function recoverySummary(){
  const t=summary(sheet);
  put("recoveryCount",t.observed+" of "+checks.length+" checked");
  put("recoveryNote",t.failures?t.failures+" failed or partial. Describe each finding.":"Include timings, warnings or any fallback you used.");
}

const results={blank:"Empty",invalid:"Invalid",issue:"Problem",partial:"Pending",match:"Match"};
const columns=["scale","till","amount"];
const labels=()=>["Scale ("+sheet.scaleUnit+")","Till ("+sheet.tillUnit+")","Charged"];
let views=[];
function draw(){
  put("kind",practice()?"Practice":"Manual test");
  byId("kind").classList.toggle("practice",practice());
  put("lead",practice()?"Fictional readings. Compare the display with the weight and charge on the till.":"Record test transactions only. Save a draft before you close this page.");
  byId("sample").lastChild.textContent=practice()?"Reset example":"Try example";
  byId("practiceBox").hidden=!practice();
  for(const id of ["rate","currency","scaleUnit","tillUnit"]) byId(id).value=sheet[id];
  for(const [key,field] of setupFields) field.value=sheet.setup[key];
  for(const [key,{select,note}] of recoveryFields){
    select.value=sheet.checks[key].outcome;note.value=sheet.checks[key].note;
  }
  rows();state();
}
function rows(){
  byId("runs").replaceChildren();
  const names=labels();
  put("scaleHeader",names[0]);put("tillHeader",names[1]);
  views=sheet.runs.map((r,i)=>{
    const el=node("div","run gridrow");el.setAttribute("role","group");el.setAttribute("aria-label","Attempt "+(i+1));
    const pick=node("button","number",number(i));pick.setAttribute("aria-label","Inspect run "+number(i));
    const status=node("button","status");const error=node("div","runerror");
    error.id="error"+i;
    pick.onclick=()=>selectRun(i);
    status.onclick=()=>{selectRun(i);inspect();};
    el.append(pick);
    const inputs=columns.map((key,j)=>{
      const wrap=node("label");
      const input=textField(key+i,names[j]+" for run "+number(i),"—",18);
      input.inputMode="decimal";input.value=r[key];
      input.onfocus=()=>{if(index!==i) selectRun(i);};
      input.oninput=()=>{
        if(setReading(sheet,r,key,inputValue(input))){
          if(index===i)byId("cycle").value=r.cycle;
          toast("Run "+number(i)+" changed. Check handling again.");
        }
        change();refresh();
      };
      input.onkeydown=e=>{
        if(e.key!=="Enter" || e.isComposing)return;
        e.preventDefault();selectRun(i);byId("cycle").focus();
      };
      input.enterKeyHint="next";
      input.setAttribute("aria-describedby",error.id);
      wrap.append(node("b","",names[j]),input);el.append(wrap);return input;
    });
    el.append(status,error);byId("runs").append(el);
    return {el,pick,status,error,inputs};
  });
  byId("add").disabled=sheet.runs.length>=maxRuns;
  byId("add").lastChild.textContent=byId("add").disabled?"12 attempts maximum":"Add attempt";
  selectRun(index);
}
function selectRun(i){
  index=i;
  const r=sheet.runs[i];
  byId("note").value=r.note;byId("cycle").value=r.cycle;
  put("checkTitle","Run "+number(i)+" · Handling");
  byId("clear").lastChild.textContent=sheet.runs.length>3?"Remove run":"Clear run";
  refresh();
}
function inspect(){
  byId("breakdown").focus({preventScroll:true});byId("breakdown").scrollIntoView({block:"nearest"});
}
byId("inspect").onclick=inspect;
byId("quick").onclick=inspect;
function refresh(){
  const t=summary(sheet);
  const active=t.rows[index];
  put("count",t.matches+" of "+t.tested+" matched");
  byId("rate").setAttribute("aria-invalid",String(!!sheet.rate && active.rate===null));
  byId("rateError").hidden=!sheet.rate||active.rate!==null;
  t.rows.forEach((a,i)=>{
    const v=views[i],r=sheet.runs[i];
    v.el.classList.toggle("focus",index===i);v.pick.setAttribute("aria-pressed",String(index===i));
    const badge=a.faults.length?"issue":a.status;
    v.status.className="status "+badge;
    const glyph=a.status==="match"?"check":a.status==="issue"||a.status==="invalid"?"error":"pending";
    v.status.replaceChildren(icon(glyph),results[badge]);
    v.status.setAttribute("aria-label","Run "+number(i)+", "+results[badge]+". See breakdown");
    const mistakes=[];
    [a.display,a.till,a.amount].forEach((n,j)=>{
      const invalid=!!r[columns[j]]&&n===null;
      v.inputs[j].setAttribute("aria-invalid",String(invalid));
      if(invalid){
        const unit=j===0?sheet.scaleUnit:sheet.tillUnit;
        mistakes.push(j===2?"Charged amount must be zero or more with up to two decimals.":
          (j===0?"Scale weight must be positive":"Till weight must be zero or more")+" with up to "+(unit==="g"?"3":"6")+" decimals.");
      }
    });
    v.error.textContent=mistakes.length?mistakes.join(" ")+" Use a dot, no commas.":"";
    v.error.hidden=!mistakes.length;
  });
  put("notesLabel",["missing","other"].includes(sheet.runs[index].cycle)?"Observation · required":"Observation · optional");
  renderSlip(active);
}
function renderSlip(a){
  const price=n=>money(n,sheet.currency);
  const issue=a.status==="issue"||a.invalid;
  const r=sheet.runs[index];
  const change=a.mass===null?"":weight(a.mass<0n?-a.mass:a.mass,"g")+" g";
  const drift=a.mass===null||!a.mass?"":"The till shows "+change+(a.mass>0n?" more":" less")+" than the scale.";
  const wrongMath=a.till!==null && a.amount!==null && a.rate!==null && expected(a.till,a.rate)!==a.amount;
  let heading, explanation;
  if(a.delta){
    heading=price(a.delta<0n?-a.delta:a.delta)+(a.delta>0n?" over":" under");
    explanation=drift || (a.till===null?"Record the till weight to compare quantities.":"Both weights agree.");
    if(a.till!==null) explanation+=wrongMath?" Check the unit price and rounding.":" The charge fits the till weight.";
  }else if(a.mass){
    heading="Weight differs";explanation=drift+(a.delta===0n?" The rounded charges agree.":"");
  }else if(r.cycle==="missing"){
    heading="No reading";explanation="Log the failure even if the scale sent nothing. Describe what happened below the log.";
  }else if(a.faults.length){
    heading="Check handling";explanation=a.faults.join(" · ")+". Note the first unexpected step.";
  }else if(a.invalid){
    heading="Check inputs";explanation="Use the supported precision and a decimal point.";
  }else if(a.status==="match"){
    heading="Matched";explanation="The quantity and charge agree. All three handling checks were marked passed.";
  }else if(a.rate===null){
    heading="Set a price";explanation="Use a test item priced per kg. Enter the amount before any discounts or tax.";
  }else if(a.delta===0n && a.mass===0n){
    heading="Check handling";explanation="The numbers agree. Record motion, repeated updates and reset below the log.";
  }else{
    heading="Awaiting data";explanation="Add the scale reading, the quantity on the till and the amount charged.";
  }
  if(a.invalid) explanation+=" Correct the highlighted entries.";
  put("active","RUN "+number(index)+" / "+number(sheet.runs.length-1));
  put("paperCurrency",sheet.currency==="OTHER"?"OTHER":sheet.currency);
  byId("breakdown").classList.toggle("warn",issue);
  put("headline",heading);put("explain",explanation);
  put("quickRun","Run "+number(index));put("quickValue",heading);
  byId("quick").classList.toggle("warn",issue);
  byId("quick").setAttribute("aria-label","Run "+number(index)+", "+heading+". Show breakdown");
  const max=a.display===null?a.till:a.till===null?a.display:a.till>a.display?a.till:a.display;
  for(const [id,n] of [["display",a.display],["till",a.till]]){
    put(id+"Value",n===null?"—":weight(n,"g")+" g");
    byId(id+"Bar").style.width=n===null||max===0n?"0%":String(Number(n*10000n/max)/100)+"%";
  }
  put("target",price(a.target));put("billed",price(a.amount));
  put("difference",a.delta===null?"—":(a.delta>0n?"+":"")+price(a.delta));
  put("rule",a.target===null?"Expected amount = scale weight in kg × price per kg":weight(a.display,"kg")+" kg × "+price(a.rate)+" per kg = "+price(a.target));
  if(practice()){
    const enabled=canCorrect();
    byId("correct").hidden=!enabled;
    put("tip",enabled?"Run 02 billed 525 g for a 500 g item. See what the corrected bill looks like.":"Change a reading to see the effect, or reset the example. Choose New test to start an empty worksheet.");
  }
}
function canCorrect(){
  if(!practice()||sheet.runs.length!==3||sheet.currency!=="INR")return false;
  const r=summary(sheet).rows[1];
  return r.rate===20000n && r.display===500000n && r.till===525000n && r.amount===10500n;
}
byId("correct").onclick=()=>{
  if(!canCorrect())return;
  Object.assign(sheet.runs[1],{till:sheet.tillUnit==="kg"?"0.500":"500",amount:"100.00"});
  index=1;change();rows();
  byId("breakdown").focus({preventScroll:true});
  toast("Example run 02 updated to 500 g and ₹100.00.");
};
byId("rate").oninput=e=>{sheet.rate=inputValue(e.target);change();refresh();};
byId("currency").onchange=e=>{
  sheet.currency=e.target.value;change();refresh();toast("Currency label changed. Amounts were not converted.");
};
for(const field of ["scale","till"]){
  const key=field+"Unit";
  byId(key).onchange=e=>{
    if(!changeUnit(sheet,field,e.target.value)){
      e.target.value=sheet[key];notice("Fix invalid "+field+" weights before changing units.");return;
    }
    change();rows();toast("Existing "+field+" weights converted to "+sheet[key]+".");
  };
}
byId("cycle").onchange=e=>{sheet.runs[index].cycle=e.target.value;change();refresh();};
byId("note").oninput=e=>{sheet.runs[index].note=inputValue(e.target);change();refresh();};
byId("add").onclick=()=>{
  if(sheet.runs.length===maxRuns)return;
  index=sheet.runs.length;sheet.runs.push(emptyRun());change();rows();views[index].inputs[0].focus();
};
byId("clear").onclick=()=>{
  const remove=sheet.runs.length>3;
  const clear=()=>{
    if(remove){sheet.runs.splice(index,1);index=Math.min(index,sheet.runs.length-1);}
    else sheet.runs[index]=emptyRun();
    change();rows();views[index].inputs[0].focus();
  };
  ask((remove?"Remove":"Clear")+" run "+number(index)+"?","This will discard its readings and observation."+(remove?" Later attempts will be renumbered.":""),remove?"Remove run":"Clear run",clear);
};

function clearReport(){
  byId("preview").replaceChildren();byId("gaps").replaceChildren();
  byId("copyFallback").hidden=true;byId("plain").value="";
}
function showReport(){
  clearReport();
  const preview=byId("preview");
  for(const b of blocks(sheet)){
    if(b.kind==="item"){
      const row=node("div","item");
      row.append(node("strong","",b.label),node("span","",b.value));
      preview.append(row);
    }else preview.append(node(b.kind,"",b.label));
  }
  const t=summary(sheet);
  put("reportTitle",practice()?"Practice report":t.gaps.length?"Draft report":"Review before sharing");
  put("reportNote",practice()?"This example stays marked fictional in every export. Choose New test for real observations.":
    t.gaps.length?"This export will be marked as a draft.":"Results reflect manual entries. Only share observations you actually made.");
  byId("gaps").replaceChildren(...(practice()?[]:t.gaps.map(note=>node("li","",note))));
}
window.addEventListener("beforeprint",showReport);
byId("print").onclick=()=>window.print();
byId("copy").onclick=async()=>{
  const output=markdown(sheet), rev=renderNumber;
  try{
    await navigator.clipboard.writeText(output);
    if(current==="report" && rev===renderNumber)toast("Report copied as Markdown.");
  }catch{
    if(current!=="report" || rev!==renderNumber)return;
    byId("plain").value=output;byId("copyFallback").hidden=false;byId("plain").select();
    toast("Select the text below and copy it manually.");
  }
};
function download(body,ext,mime){
  const stamp=new Date().toISOString().slice(0,19).replaceAll(":","-");
  const url=URL.createObjectURL(new Blob([body],{type:mime+";charset=utf-8"}));
  const link=node("a");link.href=url;
  link.download="fieldbook-"+sheet.mode+"-"+stamp+"."+ext;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
byId("download").onclick=()=>download(markdown(sheet),"md","text/markdown");
byId("save").onclick=()=>{
  const text=JSON.stringify(sheet,null,2)+"\n";
  try{parseDraft(text);download(text,"json","application/json");}
  catch{notice("Could not save. Check the length and characters in the fields.");return;}
  downloadRequested=true;
  toast("Draft download requested. Check your downloads before closing.");
  // A browser cannot verify a download actually completed. Retain the
  // replacement confirmation until a file is reopened or discarded.
  put("stateLabel","Draft requested · Check that the JSON file was saved.");
};
byId("open").onclick=()=>byId("file").click();
byId("file").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";
  if(!file)return;
  const rev=renderNumber;
  byId("open").disabled=true;
  try{
    if(file.size>maxBytes) throw Error("Choose a Fieldbook JSON draft under 96 KB.");
    const bytes=await file.arrayBuffer();
    if(rev!==renderNumber || byId("confirm").open){
      toast("Worksheet changed while opening. Choose the draft again to replace it.");return;
    }
    let text;
    try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
    catch{throw Error("This file contains invalid UTF-8 text. Choose an intact Fieldbook draft.");}
    const next=parseDraft(text);
    replace(next,"Open draft");
  }catch(err){notice(err instanceof Error?err.message:"Could not open this file."); toast("Could not open draft. Current entries are unchanged.");}
  finally {byId("open").disabled=false;}
};
window.addEventListener("beforeunload",e=>{
  // A download request can be blocked or cancelled by the browser.
  if(!practice() && dirty){
    e.preventDefault();
    e.returnValue=true;
  }
});
draw();
