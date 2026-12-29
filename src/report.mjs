import { cycles, checks, details, outcomes, summary, money, weight } from "./session.mjs";

// Keep the printed version and GitHub Markdown in lockstep. Titles and field
// labels are fixed strings. User text is rendered via textContent or code spans.
export function blocks(s){
  const t=summary(s);
  const practice=s.mode==="practice";
  const currency=s.currency==="OTHER"?"unspecified currency":s.currency;
  const price=n=>money(n,s.currency);
  const output=[];
  function add(kind,label,value=""){output.push({kind,label,value:String(value)});}
  function item(label,value){add("item",label,value);}
  function h(label){add("h2",label);}
  function p(label){add("p",label);}
  add("h1",practice?"Practice · fictional weigh-ins":t.gaps.length?"Draft · scale observations":"Scale observations");
  p(practice?"Simulated exercise only. No physical test is represented here.":
    "Manual worksheet. Fieldbook cannot verify the source of the entries or certify a device.");
  item("Successful / attempted",t.matches+" / "+t.tested);
  item("Attempts with problems",t.issues);
  item("Unfinished attempts",t.unfinished);
  if(t.rows.some(a=>a.faults.length&&!a.complete))
    p("An unfinished attempt with a known problem appears in both counts. Each attempt enters the total only once.");
  item("Recovery checks performed",t.observed+" / "+checks.length+" · "+t.failures+" failed or partial");
  item("Price per kg",t.rows[0].rate===null?(s.rate?s.rate+" (invalid)":"Missing"):currency+" "+price(t.rows[0].rate));
  p("Reference amount = scale display in kg × price per kg, rounded half up to 0.01 per line. Excludes tax, discounts and cash rounding. A match also requires all three handling checks.");
  if(!practice&&t.gaps.length){
    h("Before sharing");
    for(const note of t.gaps) p(note);
  }
  h("Test setup");
  for(const [key,name] of details){
    if(key==="short" && t.tested>=3) continue;
    item(name,s.setup[key].trim()||"Unrecorded");
  }
  h("Weigh-ins");
  if(!t.tested) p("No attempts recorded.");
  const mass=(typed,unit,v)=>typed?typed+" "+unit+(v===null?" (invalid)":""):"—";
  t.rows.forEach((a,i)=>{
    if(!a.started) return;
    const r=s.runs[i];
    const result={match:"Match",invalid:a.faults.length?"Problem (invalid input)":"Invalid input",issue:"Problem",partial:"Incomplete"}[a.status];
    add("h3","Attempt "+(i+1)+" · "+result+(!a.complete&&a.status==="issue"?" (incomplete)":""));
    item("Display → till",mass(r.scale,s.scaleUnit,a.display)+" → "+mass(r.till,s.tillUnit,a.till));
    if(a.mass!==null) item("Weight difference",(a.mass>0n?"+":"")+weight(a.mass,"g")+" g");
    item("Expected → charged",price(a.target)+" → "+(a.amount===null && r.amount?r.amount+" (invalid)":price(a.amount)));
    if(a.delta!==null) item("Charged minus expected",(a.delta>0n?"+":"")+price(a.delta));
    item("Motion, repeats, reset",cycles[r.cycle]);
    if(a.faults.length) item("Findings",a.faults.join(" · "));
    if(r.note.trim()) item("Observation",r.note.trim());
  });
  h("Recovery and fallback");
  for(const [key,label] of checks){
    const c=s.checks[key];
    item(label,outcomes[c.outcome]+(c.note.trim()?" — "+c.note.trim():""));
  }
  p(practice?"End of fictional example · TareBench Fieldbook":"Scope limited to this setup · TareBench Fieldbook");
  return output;
}
function literal(text){
  // GitHub ignores mentions, issue numbers, HTML and links inside code.
  const fence="`".repeat(1+Math.max(0,...(text.match(/`+/g)||[]).map(x=>x.length)));
  return fence+" "+text+" "+fence;
}
export function markdown(s){
  const lines=[];
  for(const b of blocks(s)){
    if(b.kind==="item") lines.push("- **"+b.label+"** "+literal(b.value));
    else{
      if(lines.length && lines.at(-1)!=="") lines.push("");
      const prefix={h1:"# ",h2:"## ",h3:"### ",p:""}[b.kind];
      lines.push(prefix+b.label,"");
    }
  }
  return lines.join("\n").trimEnd()+"\n";
}
