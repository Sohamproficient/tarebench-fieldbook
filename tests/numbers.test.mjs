import test from "node:test";
import assert from "node:assert/strict";
import {readRate,readWeight,readAmount,expected,changeUnit,weight,money,example,summary} from "../src/session.mjs";
test("kg and g meet at a milligram",()=>{
  assert.equal(readWeight("0.000001","kg"),1n);
  assert.equal(readWeight(".001","g"),1n);
  assert.equal(readWeight("0500","g"),readWeight(".500","kg"));
  assert.equal(readWeight("0.123456","kg"),123456n);
  assert.equal(readWeight("250.200","g"),250200n);
  assert.equal(readWeight("999999.999999","kg"),999999999999n);
  assert.equal(readWeight("999999999.999","g"),999999999999n);
});
test("no implicit unit or separator guesses",()=>{
  for(const v of ["", ".", "0", "-1", "+2", "1.", "1,000", "1,5", "1.2.3", "1e7", "0xAF", "٢", " 1", "5 ", "9\n", "Infinity", "NaN"]){
    for(const u of ["g","kg"])assert.equal(readWeight(v,u),null,v);
    assert.equal(readRate(v),null,v);
  }
  assert.equal(readWeight("1","oz"),null);
  assert.equal(readWeight("1.0001","g"),null);
  assert.equal(readWeight("1.0000001","kg"),null);
  assert.equal(readWeight("1000000","kg"),null);
  assert.equal(readWeight("1000000000","g"),null);
});
test("a zero charge is evidence, a zero price is outside the worksheet",()=>{
  assert.equal(readRate("0.00"),null);
  assert.equal(readRate(".01"),1n);
  assert.equal(readRate("9999999.99"),999999999n);
  assert.equal(readRate("10000000"),null);
  assert.equal(readAmount("0"),0n);
  assert.equal(readAmount("0.00"),0n);
  assert.equal(readAmount("1.234"),null);
  assert.equal(readAmount("-0.01"),null);
  assert.equal(readAmount("123456789012345"),null);
});
test("half cent boundary and tiny weights use half up per line",()=>{
  assert.equal(expected(4999n,100n),0n);
  assert.equal(expected(5000n,100n),1n);
  assert.equal(expected(5001n,100n),1n);
  assert.equal(expected(250000n,202n),51n);
  assert.equal(expected(500000n,201n),101n);
  assert.equal(expected(375000n,20000n),7500n);
  assert.equal(expected(1n,1n),0n);
});
test("largest allowed product keeps its last cent above the safe integer product limit",()=>{
  const v=expected(999999999999n,999999999n);
  assert.equal(v,999999998999000n);
  assert.equal(money(v,"USD"),"$9999999989990.00");
  assert.equal(readAmount("9999999989990.00"),v);
});
test("price and mass formatting preserve zeros and signs",()=>{
  assert.equal(money(-123n,"INR"),"−₹1.23");
  assert.equal(money(null,"GBP"),"—");
  assert.equal(money(0n,"EUR"),"€0.00");
  assert.equal(money(1n,"OTHER"),"0.01");
  for(const [n,g,kg] of [[0n,"0","0"],[1n,"0.001","0.000001"],[100n,"0.1","0.0001"],[1000000n,"1000","1"],[1010000n,"1010","1.01"],[-25000n,"−25","−0.025"]]){
    assert.equal(weight(n,"kg"),kg);
    assert.equal(weight(n,"g"),g);
  }
});
test("deterministic mass and price sweep with an independent quotient oracle",()=>{
  for(let i=1n;i<=10000n;i++){
    const mg=(i*174234713n)%999999999999n+1n;
    const cents=i*89999n%999999999n+1n;
    for(const unit of ["g","kg"]) assert.equal(readWeight(weight(mg,unit),unit),mg);
    const product=mg*cents, integer=product/1000000n;
    assert.equal(expected(mg,cents),integer+(product%1000000n>=500000n?1n:0n));
  }
});
test("unit selection converts instead of re-labelling quantities",()=>{
  const s=example(),before=summary(s);s.runs[0].scale="250.000";
  for(const [column,unit] of [["scale","kg"],["till","g"],["scale","g"],["till","kg"]]){
    assert.ok(changeUnit(s,column,unit));
    assert.deepEqual(summary(s),before);
  }
  assert.equal(s.runs[0].scale,"250");
});
test("unit changes are atomic in a partly edited worksheet",()=>{
  const s=example();
  s.runs[2].scale="12.";
  const before=structuredClone(s);
  assert.ok(!changeUnit(s,"scale","kg"));
  assert.ok(!changeUnit(s,"scale","lb"));
  assert.ok(!changeUnit(s,"rate","g"));
  assert.deepEqual(s,before);
  s.runs[2].scale="";
  assert.ok(changeUnit(s,"scale","kg"));
  assert.equal(s.runs[2].scale,"");
});
test("unit changes preserve an observed till zero and refuse a zero reference",()=>{
  const s=example();
  s.runs[1].till="0.000";
  const before=summary(s);
  assert.ok(changeUnit(s,"till","g"));
  assert.equal(s.runs[1].till,"0");
  assert.deepEqual(summary(s),before);
  assert.ok(changeUnit(s,"till","kg"));
  assert.deepEqual(summary(s),before);
  s.runs[1].scale="0";assert.ok(!changeUnit(s,"scale","kg"));
  assert.equal(s.scaleUnit,"g");
});
