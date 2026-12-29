// Fieldbook stores typed decimals as strings. All comparisons are integer
// operations in milligrams and hundredths of a currency unit.
export const format = "tarebench-fieldbook/1";
export const maxBytes = 96 * 1024;
export const maxRuns = 12;
export const currencies = Object.freeze({INR:"₹", USD:"$", EUR:"€", GBP:"£", CAD:"CA$", AUD:"A$", ZAR:"R ", OTHER:""});
export const cycles = Object.freeze({
  pending:"Not checked", clean:"All three checks passed", motion:"Moving weight accepted",
  repeat:"Repeated item or quantity", zero:"Previous load still usable",
  missing:"No usable reading", other:"Other problem"
});
export const outcomes = Object.freeze({skip:"Untested", pass:"Passed", fail:"Failed", partial:"Partial", na:"Not applicable"});
export const details = [
  ["software","Checkout software and version","App, release or build, package filename"],
  ["system","Operating system","Name and build number"],
  ["model","Scale make and model","Exact model, no serial number"],
  ["firmware","Revision and firmware","Record unknown if unavailable"],
  ["link","Connection","Cable, adapter or hub and interface"],
  ["driver","Driver and version","Name and version, if known"],
  ["settings","Device settings","Output mode, baud rate, framing, checkout settings"],
  ["precision","Display and precision","Net or gross, decimal places, quantity rules"],
  ["steps","Steps to reproduce","From opening the test till to accepting one load"],
  ["limits","Limitations or workarounds","What could you not verify? Explain any skipped steps."],
  ["short","Reason for fewer than three attempts","Complete only if you stopped early"]
];
export const checks = [
  ["tare","Tray and tare","Tare an empty tray if supported. Add an item, compare net weight and clear tare after removal."],
  ["disconnect","Disconnect","If safe, interrupt the test data link after a stable load. Record any warning and the time until the old weight expires."],
  ["reconnect","Reconnect","Change the load while disconnected. Check for a new stable value before another item can be accepted."],
  ["timeout","Silent stream","If supported, pause output with the port open. Record the configured timeout and observed time to expiry."],
  ["invalid","Malformed input","If an invalid frame occurs, check for false or reused weights. Leave untested if none occurred. Keep injected signals in software tests."],
  ["manual","Manual quantity","With the device unavailable, try manual entry. Compare the units and amount. Check for duplication when the signal returns."],
  ["restart","App restart","Restart with the platform empty. Check that the device choice persists and that the old reading stays cleared."]
];
export function emptyRun(){
  return {scale:"", till:"", amount:"", cycle:"pending", note:""};
}
export function blank(){
  return {
    format, mode:"observation", currency:"INR", rate:"", scaleUnit:"g", tillUnit:"kg",
    setup:Object.fromEntries(details.map(([key])=>[key,""])),
    runs:Array.from({length:3},emptyRun),
    checks:Object.fromEntries(checks.map(([key])=>[key,{outcome:"skip",note:""}]))
  };
}
export function example(){
  const x=blank();
  x.mode="practice";
  x.rate="200.00";
  x.runs=[["250","0.250","50.00"],["500","0.525","105.00"],["375","0.375","75.00"]]
    .map(([scale,till,amount])=>({scale,till,amount,cycle:"clean",note:""}));
  Object.assign(x.setup,{software:"Example till 1.0 (fictional)",model:"Example scale (fictional)",
    settings:"Continuous output, simulated",precision:"Net, 1 g divisions, till precision 0.001 kg",
    steps:"Load once, wait for stability, accept once, wait for repeated readings, remove the item.",
    limits:"Training example only. No device was connected."});
  return x;
}

// A numeric input has one unambiguous decimal separator and no grouping.
// A till can record zero for a non-zero load. Keep that evidence separate
// from an absent reading and never treat an empty scale as a sale.
function decimal(text, places, integers, zero=false) {
  const m=/^([0-9]*)(?:\.([0-9]+))?$/.exec(text);
  const fraction=m?.[2] || "";
  if(!m || text==="" || m[1].length>integers || fraction.length>places) return null;
  const n=BigInt((m[1]||"0")+fraction.padEnd(places,"0"));
  return n>0n || zero ? n : null;
}
export const readRate = text=>decimal(text,2,7);
export const readAmount = text=>decimal(text,2,14,true);
export function readWeight(text,unit,allowZero=false) {
  if(unit==="kg") return decimal(text,6,6,allowZero);
  if(unit==="g") return decimal(text,3,9,allowZero);
  return null;
}
export function expected(weight,rate){
  return (weight*rate+500000n)/1000000n;
}
function fixed(n,places){
  const digits=(n<0n?-n:n).toString().padStart(places+1,"0");
  return (n<0n?"−":"")+digits.slice(0,-places)+"."+digits.slice(-places);
}
export function money(n,currency){
  if(n===null) return "—";
  return (n<0n?"−":"")+currencies[currency]+fixed(n<0n?-n:n,2);
}
export function weight(n,unit){
  return fixed(n,unit==="g"?3:6).replace(/\.?0+$/,"");
}
// A pass applies to one set of manual readings. Keep reported failures,
// notes and equivalent formatting intact. Unit conversion is lossless and
// uses its own path below, so it never changes a handling decision.
export function setReading(s,row,column,value){
  if(!["scale","till","amount"].includes(column))throw Error("Unknown reading");
  const previous=row[column];
  row[column]=value;
  if(s.mode!=="observation" || row.cycle!=="clean" || previous===value)return false;
  const parse=text=>column==="amount"?readAmount(text):readWeight(text,s[column+"Unit"],column==="till");
  const before=parse(previous);
  if(before!==null && before===parse(value))return false;
  row.cycle="pending";
  return true;
}
// A unit switch converts existing mass values, including partial data sets.
// Refuse the whole edit if any input cannot be converted without a guess.
export function changeUnit(s,column,to){
  if(!["scale","till"].includes(column) || !["g","kg"].includes(to)) return false;
  const key=column+"Unit";
  if(s[key]===to) return true;
  const next=[];
  for(const row of s.runs){
    if(row[column]===""){next.push(""); continue;}
    const n=readWeight(row[column],s[key],column==="till");
    if(n===null) return false;
    next.push(weight(n,to));
  }
  s.runs.forEach((row,i)=>row[column]=next[i]);
  s[key]=to;
  return true;
}

export function assess(s,r){
  const rate=readRate(s.rate);
  const display=readWeight(r.scale,s.scaleUnit), till=readWeight(r.till,s.tillUnit,true), amount=readAmount(r.amount);
  const target=display!==null && rate!==null ? expected(display,rate) : null;
  const delta=target!==null && amount!==null ? amount-target : null;
  const mass=till!==null && display!==null ? till-display : null;
  const started=!!(r.scale || r.till || r.amount || r.cycle!=="pending" || r.note.trim());
  const invalid=!!((r.scale&&display===null)||(r.till&&till===null)||(r.amount&&amount===null)||(s.rate&&rate===null));
  const faults=[];
  if(mass!==null && mass!==0n) faults.push("Quantity differs");
  if(delta!==null && delta!==0n) faults.push("Charge differs");
  if(!["clean","pending"].includes(r.cycle)) faults.push(cycles[r.cycle]);
  const missing=r.cycle==="missing";
  const complete=!invalid && rate!==null && (missing?!!r.note.trim():
    (mass!==null && delta!==null && r.cycle!=="pending" && (r.cycle!=="other"||!!r.note.trim())));
  const status=!started?"blank":invalid?"invalid":faults.length?"issue":!complete?"partial":"match";
  return {rate,display,till,amount,target,delta,mass,started,invalid,faults,complete,status};
}
export function summary(s){
  const rows=s.runs.map(r=>assess(s,r));
  const count=status=>rows.filter(r=>r.status===status).length;
  const tested=rows.filter(r=>r.started).length;
  const matches=count("match");
  // One bad input must not erase a confirmed discrepancy in a different
  // comparison. Multiple findings in one attempt still count only once.
  const issues=rows.filter(r=>r.faults.length>0).length;
  const unfinished=rows.filter(r=>r.started && !r.complete).length;
  const missing=details.filter(([key])=>!(key==="short"&&tested>=3) && !s.setup[key].trim()).map(([,name])=>name);
  const gaps=[];
  if(readRate(s.rate)===null) gaps.push("Enter a valid price per kg.");
  if(!tested) gaps.push("Record at least one attempt.");
  if(unfinished){
    const pending=rows.flatMap((r,i)=>r.started&&!r.complete?[i+1]:[]);
    gaps.push("Review unfinished "+(pending.length===1?"attempt ":"attempts ")+pending.join(", ")+".");
  }
  if(missing.length) gaps.push("Complete setup — "+missing.join(", ")+".");
  const recovery=Object.values(s.checks);
  const observed=recovery.filter(r=>!["skip","na"].includes(r.outcome)).length;
  const failures=recovery.filter(r=>["fail","partial"].includes(r.outcome)).length;
  if(recovery.some(c=>c.outcome!=="pass" && c.outcome!=="skip" && !c.note.trim()))
    gaps.push("Explain failed, partial and inapplicable recovery checks.");
  return {rows,tested,matches,issues,unfinished,missing,gaps,observed,failures};
}

// Open only bounded, known fields. Incomplete drafts can retain invalid
// numbers for correction. They never become successful readings.
function requireValue(ok) {if(!ok) throw Error("This draft has an unknown or invalid field. Open an unmodified Fieldbook v1 draft.");}
function keys(obj,list){
  requireValue(obj!==null && typeof obj==="object" && !Array.isArray(obj) &&
    Object.keys(obj).length===list.length && list.every(k=>Object.hasOwn(obj,k)));
}
function plain(value,max=320){
  requireValue(typeof value==="string" && value.length<=max &&
    !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value));
}
function option(value,values){
  requireValue(typeof value==="string" && values.includes(value));
}
// JSON.parse keeps the last copy of a repeated key. Once syntax has been
// checked, scan complete strings so braces inside notes do not affect scope.
// Decode each property name to compare escaped and literal spellings alike.
function checkUniqueKeys(text){
  const stack=[];
  for(const [token,quoted] of text.matchAll(/("(?:[^"\\]|\\.)*")\s*:?|[{}]/g)){
    if(token==="{")stack.push(new Set());
    else if(token==="}")stack.pop();
    else if(token.endsWith(":")){
      const key=JSON.parse(quoted), keys=stack.at(-1);
      if(keys.has(key))throw Error("Duplicate field in this draft. Choose a file with one value per field.");
      keys.add(key);
    }
  }
}
export function parseDraft(text){
  if(typeof text!=="string" || new TextEncoder().encode(text).length>maxBytes) throw Error("Choose a Fieldbook JSON draft under 96 KB.");
  let x;
  try {x=JSON.parse(text);}catch{throw Error("Could not read this file. Choose a saved Fieldbook JSON draft.");}
  checkUniqueKeys(text);
  keys(x,Object.keys(blank()));
  requireValue(x.format===format);
  option(x.mode,["practice","observation"]);
  option(x.currency,Object.keys(currencies));
  option(x.tillUnit,["kg","g"]); option(x.scaleUnit,["kg","g"]);
  plain(x.rate,18);
  keys(x.setup,details.map(([k])=>k));
  Object.values(x.setup).forEach(v=>plain(v));
  requireValue(Array.isArray(x.runs) && x.runs.length>=3 && x.runs.length<=maxRuns);
  for(const r of x.runs){
    keys(r,Object.keys(emptyRun()));
    option(r.cycle,Object.keys(cycles));
    for(const k of ["scale","till","amount"]) plain(r[k],18);
    plain(r.note);
  }
  keys(x.checks,checks.map(([k])=>k));
  for(const c of Object.values(x.checks)){
    keys(c,["outcome","note"]); option(c.outcome,Object.keys(outcomes)); plain(c.note);
  }
  return x;
}
