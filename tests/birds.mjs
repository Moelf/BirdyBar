import test from "node:test";
import assert from "node:assert/strict";
import {area, addReports, endpoint} from "../src/birds.ts";

const a = area("0, 0", 10, 7);
const bird = (comName, lat = 0.01) => ({comName, lat, lng:a.lng, locName:'Lake "North" }', obsDt:"2025-01-15 09:15"});
function feed(rows, rare, keyword="Owl", list=[]) {
  addReports(list,JSON.stringify(rows),a,keyword,rare);
  return list;
}
test("round up API distance, enforce exact miles and sort nearest first", () => {
  assert.match(endpoint(a,false), /dist=17&back=7/);
  assert.match(endpoint(a,true), /recent\/notable\?detail=simple/);
  const rows = [bird("Outside",0.15),bird("Owl",0.05),bird("Heron"),bird("Owl",0.03)];
  const result = feed(rows,true);
  assert.deepEqual(result.map(b=>b.name), ["Heron","Owl"]);
  assert.equal(result[0].place, rows[0].locName);
  assert.ok(result[1].distance < 2.1);
});
test("ordinary reports match word prefixes and phrases case-insensitively", () => {
  const rows = ["Eastern Screech-Owl","Snowy Owl","Helmeted Guineafowl","House Finch"].map(n=>bird(n));
  assert.deepEqual(feed(rows,false," oWL ").map(b=>b.name), ["Eastern Screech-Owl","Snowy Owl"]);
  assert.deepEqual(feed(rows,false,"house fin").map(b=>b.name), ["House Finch"]);
  assert.deepEqual(feed(rows,false,""), []);
});
test("notable alerts are independent of keyword, dual matches appear once", () => {
  const result = feed([bird("Merlin"),bird("Snowy Owl",0.03)],true);
  feed([bird("Snowy Owl"),bird("Barred Owl"),bird("Robin")],false,"Owl",result);
  assert.deepEqual(result.map(b=>[b.name,b.rare,b.matched]),[
    ["Merlin",true,false],["Barred Owl",false,true],["Snowy Owl",true,true]]);
  assert.equal(feed([bird("Merlin")],true,"").length,1);
});
test("bounded list, private sites, bad settings and malformed feed", () => {
  const rows = Array.from({length:500},(_,i)=>({...bird("Bird"+i),locationPrivate:true}));
  const result = feed(rows,true);
  assert.equal(result.length,50);
  assert.equal(result[0].place,"Private site");
  assert.throws(()=>area("91,0",5,7));
  assert.throws(()=>addReports([],"[{",a,"Owl",true));
});
