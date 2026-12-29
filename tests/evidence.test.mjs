import test from "node:test";
import assert from "node:assert/strict";
import {blank,example,parseDraft,assess,summary,emptyRun,checks,details,cycles,maxRuns,maxBytes,setReading} from "../src/session.mjs";
import {markdown,blocks} from "../src/report.mjs";

function setup(){
  const s=blank();
  s.rate="200.00";
  s.runs[0]={scale:"375",till:".375",amount:"75.00",cycle:"clean",note:""};
  for(const key of Object.keys(s.setup))s.setup[key]="Test fixture";
  return s;
}
test("the practice mistake has two distinct faults",()=>{
  const s=example(),a=summary(s);
  assert.equal(a.matches,2);assert.equal(a.issues,1);
  assert.equal(a.rows[1].mass,25000n);assert.equal(a.rows[1].delta,500n);
  assert.deepEqual(a.rows[1].faults,["Quantity differs","Charge differs"]);
  assert.match(markdown(s),/Fictional|fictional/);
  assert.match(markdown(s),/\+₹5\.00/);
});
test("a matching calculation never upgrades a practice report",()=>{
  const s=example();
  Object.assign(s.runs[1],{till:"0.5",amount:"100.00"});
  assert.equal(summary(s).matches,3);
  s.setup.model="Device X";
  const reopened=parseDraft(JSON.stringify(s));
  assert.match(markdown(reopened),/^# Practice/);
  assert.match(blocks(reopened).at(-1).label,/fictional/);
});
test("empty rows do not count as successes or attempts",()=>{
  const s=blank(), t=summary(s);
  assert.equal(t.tested,0);assert.equal(t.matches,0);assert.equal(t.issues,0);
  assert.equal(t.rows[0].status,"blank");assert.ok(t.gaps.length);
  assert.match(markdown(s),/^# Draft/);
  assert.doesNotMatch(markdown(s),/Attempt 1/);
});
test("a wrong quantity at the same rounded price still fails",()=>{
  const s=setup();s.rate=".01";
  const r={...s.runs[0],scale:"375",till:".376",amount:"0.00"};
  assert.deepEqual(assess(s,r).faults,["Quantity differs"]);
  assert.equal(assess(s,r).status,"issue");
});
test("matching mass cannot mask a charge error",()=>{
  const s=setup(),r=s.runs[0];r.amount="74.99";
  assert.deepEqual(assess(s,r).faults,["Charge differs"]);
  assert.equal(assess(s,r).delta,-1n);
  assert.match(markdown(s),/−₹0.01/);
  r.amount="0"; assert.equal(assess(s,r).delta,-7500n);
});
test("all handling outcomes matter even with matching numbers",()=>{
  const s=setup();
  for(const cycle of Object.keys(cycles)){
    s.runs[0].cycle=cycle;
    const t=summary(s);
    assert.equal(t.matches,cycle==="clean"?1:0);
    assert.equal(t.issues,["pending","clean"].includes(cycle)?0:1);
    assert.equal(t.unfinished,["pending","other","missing"].includes(cycle)?1:0);
  }
});
test("a lost reading counts in the denominator, with no invented quantity",()=>{
  const s=setup();
  s.runs[1].cycle="missing";
  assert.equal(summary(s).unfinished,1);
  s.runs[1].note="No stable value after waiting";
  const t=summary(s);
  assert.equal(t.tested,2);assert.equal(t.matches,1);assert.equal(t.issues,1);assert.equal(t.unfinished,0);
  assert.equal(t.rows[1].target,null);
  assert.match(markdown(s),/No stable value/);
});
test("incomplete worksheets are explicitly drafts",()=>{
  const s=setup();
  assert.equal(summary(s).gaps.length,0);assert.match(markdown(s),/^# Scale observations/);
  s.setup.short="";assert.ok(summary(s).gaps.length);
  s.runs[1]={...s.runs[0]};s.runs[2]={...s.runs[0]};
  assert.equal(summary(s).gaps.length,0);
  assert.doesNotMatch(markdown(s),/Reason for fewer/);
  s.runs[1].cycle="pending";assert.equal(summary(s).unfinished,1);
  s.runs[2].till="some text";assert.equal(summary(s).rows[2].status,"invalid");
  assert.match(markdown(s),/^# Draft/);
});
test("any malformed numerical field prevents an automatic match",()=>{
  for(const k of ["till","amount","scale","rate"]){
    const s=setup(),obj=k==="rate"?s:s.runs[0];
    obj[k]="3,75"; assert.equal(summary(s).rows[0].status,"invalid");assert.equal(summary(s).matches,0);
    obj[k]="";assert.equal(summary(s).rows[0].status,"partial");
  }
});
test("unobserved recovery checks stay distinct from primary attempts",()=>{
  const s=setup();assert.equal(summary(s).observed,0);
  s.checks.disconnect.outcome="fail";
  s.checks.reconnect.outcome="pass";
  s.checks.invalid.outcome="na";
  s.checks.tare.outcome="partial";
  const t=summary(s);
  assert.equal(t.observed,3);assert.equal(t.failures,2);assert.ok(t.gaps.length);
  assert.equal(t.matches,1);
  for(const c of Object.values(s.checks)) if(["na","fail","partial"].includes(c.outcome))c.note="Fixture";
  assert.equal(summary(s).gaps.length,0);
  const md=markdown(s);
  for(const [,name] of checks)assert.ok(md.includes(name));
  for(const [,name] of details)assert.ok(md.includes(name));
});
test("the report preserves multiline structure even with Markdown in notes",()=>{
  const s=setup();s.runs[0].note="*hello* @name #12 `sample` <img> ```";
  const md=markdown(s);
  assert.ok(md.includes("```` "+s.runs[0].note+" ````"));
  assert.match(md,/375 g → \.375 kg/);
  assert.ok(md.endsWith("\n"));
});
test("partial and maximum-size valid drafts round-trip exactly",()=>{
  const s=setup();
  s.runs[0].scale="1.";s.runs[0].amount="0.1";s.runs[0].cycle="pending";
  assert.deepEqual(parseDraft(JSON.stringify(s)),s);
  while(s.runs.length<maxRuns)s.runs.push(emptyRun());
  for(const r of s.runs)r.note="म".repeat(320);
  for(const c of Object.values(s.checks))c.note="म".repeat(320);
  for(const k in s.setup)s.setup[k]="म".repeat(320);
  const json=JSON.stringify(s,null,2);
  assert.ok(Buffer.byteLength(json)<maxBytes);assert.deepEqual(parseDraft(json),s);
});
test("rejects unrecognised, oversized or ambiguous draft fields",()=>{
  for(const change of [
    s=>delete s.mode,s=>s.mode="real",s=>s.format="2",s=>s.currency="XXX",s=>s.tillUnit="mg",
    s=>s.setup.model=33,s=>s.runs.pop(),s=>s.runs=Array(13).fill(emptyRun()),s=>s.runs[0]=null,
    s=>s.runs[0].amount={},s=>s.runs[0].cycle="perfect",s=>s.runs[0].till="1".repeat(19),
    s=>s.checks.tare.outcome="pass!",s=>s.checks.disconnect.note="\r\n",s=>s.setup.settings="\u202e",
    s=>s.setup.firmware="\ud800",s=>s.setup.steps="a".repeat(321),s=>s.setup.credentials="secret"
  ]){
    const s=setup();change(s);
    assert.throws(()=>parseDraft(JSON.stringify(s)),/unknown or invalid field/);
  }
  for(const value of ["",null,"{}","{","true","[]","null",'{"__proto__":{}}',"µ".repeat(50000)]){
    assert.throws(()=>parseDraft(value));
  }
});
test("one mistyped field cannot hide a confirmed overcharge",()=>{
  const s=setup();
  Object.assign(s.runs[0],{scale:"500",till:"0,525",amount:"105.00"});
  const t=summary(s);
  assert.equal(t.tested,1);
  assert.equal(t.matches,0);
  assert.equal(t.issues,1);
  assert.equal(t.unfinished,1);
  assert.equal(t.rows[0].delta,500n);
  const report=markdown(s);
  assert.match(report,/^# Draft/);
  assert.match(report,/\+₹5\.00/);
  assert.match(report,/Attempts with problems\*\* . 1 /);
  assert.match(report,/Problem \(invalid input\)/);
  assert.match(report,/unfinished attempt 1\./);
});
test("an actual zero on the till is a measurable discrepancy",()=>{
  const s=setup();
  Object.assign(s.runs[0],{till:"0.000",amount:"0"});
  const a=assess(s,s.runs[0]);
  assert.equal(a.invalid,false);
  assert.equal(a.complete,true);
  assert.equal(a.mass,-375000n);
  assert.equal(a.delta,-7500n);
  assert.equal(a.status,"issue");
  assert.equal(summary(s).issues,1);
  assert.match(markdown(s),/−375 g/);
  s.runs[0].till="";
  assert.equal(assess(s,s.runs[0]).mass,null);
  assert.equal(summary(s).unfinished,1);
  s.runs[0].scale="0";s.runs[0].till="0";
  assert.equal(assess(s,s.runs[0]).status,"invalid");
});
test("a duplicate and mismatched quantity in an invalid run count once",()=>{
  const s=setup();
  Object.assign(s.runs[0],{till:"0.4",amount:"?",cycle:"repeat"});
  assert.equal(summary(s).issues,1);
  assert.equal(summary(s).rows[0].faults.length,2);
  s.rate="oops";
  assert.equal(summary(s).issues,1);
  assert.equal(summary(s).tested,1);
  assert.equal(summary(s).unfinished,1);
  assert.equal(summary(s).matches,0);
});
test("a typo alone cannot invent a mismatch",()=>{
  const s=setup();
  s.runs[0].till="0,375";
  assert.equal(summary(s).issues,0);
  assert.equal(summary(s).unfinished,1);
  assert.equal(summary(s).matches,0);
  assert.match(markdown(s),/Invalid input/);
});
test("mixed entry states cannot erase issues or create false matches",()=>{
  const s=setup();
  for(const rate of ["","bad","200"])
  for(const scale of ["","bad","500"])
  for(const till of ["","bad","0","0.500","0.525"])
  for(const amount of ["","bad","0","100","105"])
  for(const cycle of Object.keys(cycles)){
    s.rate=rate;
    Object.assign(s.runs[0],{scale,till,amount,cycle});
    const t=summary(s);
    const quantityFault=scale==="500" && ["0","0.525"].includes(till);
    const chargeFault=scale==="500" && rate==="200" && ["0","105"].includes(amount);
    const handlingFault=cycle!=="pending"&&cycle!=="clean";
    const good=rate==="200"&&scale==="500"&&till==="0.500"&&amount==="100"&&cycle==="clean";
    const started=!!(scale||till||amount||cycle!=="pending");
    assert.equal(t.tested,Number(started));
    assert.equal(t.issues,Number(quantityFault||chargeFault||handlingFault));
    assert.equal(t.matches,Number(good));
    assert.ok(t.matches+t.issues<=t.tested);
  }
});
test("conflicting duplicate keys cannot silently change the recorded charge or mode",()=>{
  const draft=JSON.stringify(setup());
  for(const [key,earlier] of [
    ['"mode":','"mode":"practice",'],
    ['"amount":','"amount":"70.00",'],
    ['"cycle":','"cycl\\u0065" : "repeat",'],
    ['"model":','"model":"other",'],
    ['"outcome":','"outcome":"fail",']
  ]){
    const damaged=draft.replace(key,earlier+key);
    assert.notEqual(damaged,draft);
    assert.throws(()=>parseDraft(damaged),/duplicate/i);
  }
});
test("quoted keys inside a human observation are just text",()=>{
  const s=setup();
  s.runs[1].note='Message {"mode":"x","mode":"y"} \\ } "rate": [12] ₹ ✓';
  s.checks.disconnect.note='{"cycle": "clean", "cycle": "pending"}';
  assert.deepEqual(parseDraft(JSON.stringify(s,null,2)),s);
});
test("a blank report makes no claim that a checkout was tested",()=>{
  const report=markdown(blank());
  assert.match(report,/No attempts recorded/);
  assert.doesNotMatch(report,/Manually recorded on a test checkout/);
});
test("an invalid typed rate remains available to diagnose in the report",()=>{
  const s=setup();
  s.rate="1,200";
  assert.match(markdown(s),/1,200 \(invalid\)/);
  assert.equal(summary(s).matches,0);
});
test("a fresh value cannot inherit a manual pass on any of the three fields",()=>{
  for(const [key,different,equivalent] of [["scale","500","375.00"],["till",".500","0.375000"],["amount","100","75"]]){
    const s=setup(),r=s.runs[0];
    r.note="Keep this observation";
    assert.equal(setReading(s,r,key,equivalent),false);
    assert.equal(r.cycle,"clean");
    for(const value of [different,"","bad"]){
      r.cycle="clean";
      assert.equal(setReading(s,r,key,value),true);
      assert.equal(r.cycle,"pending");
      assert.equal(summary(s).matches,0);
      assert.equal(r.note,"Keep this observation");
    }
  }
});
test("editing readings leaves failures, unrelated attempts and practice data intact",()=>{
  const s=setup();
  s.runs[1]={...s.runs[0]};
  for(const [i,cycle] of Object.keys(cycles).entries()){
    if(cycle==="clean")continue;
    s.runs[0].cycle=cycle;
    assert.equal(setReading(s,s.runs[0],"amount",String(50+i)),false);
    assert.equal(s.runs[0].cycle,cycle);
    assert.equal(s.runs[1].cycle,"clean");
  }
  const p=example();
  assert.equal(setReading(p,p.runs[0],"amount","49"),false);
  assert.equal(p.runs[0].cycle,"clean");
  assert.match(markdown(p),/^# Practice/);
});
