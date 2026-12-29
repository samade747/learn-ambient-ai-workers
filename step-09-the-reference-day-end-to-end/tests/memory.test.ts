import {it,expect} from "vitest";
import cases from "../evals/cases/memory/constraints.json";
import {matches,constrain,guard,request} from "../src/memory";
const subject={org_id:"sunrise",person:"Nadia",supplier:"metro-lahore"};
const record={...subject,created_at:"2027-03-01",expires_at:"2027-03-31",provenance:"owner-confirmed",preference:"exclude-early"};
for(const [name,patch,want] of cases as [string,object,boolean][])
 it(name,()=>expect(matches({...record,...patch},subject,Date.parse("2027-03-03"))).toBe(want));
it("Crescent correction cannot affect Sunrise",()=>{
 const c={...record,org_id:"crescent",person:"Bilal"};
 expect(matches(c,c,Date.parse("2027-03-03"))).toBe(true);
 expect(matches(c,subject,Date.parse("2027-03-03"))).toBe(false);
});
it("cannot introduce an option, even when all were withdrawn",()=>{
 expect(guard()).toBe(true);
 expect(constrain([{id:1}],true)).toEqual([]);
 expect(constrain([{id:3}],true)).toEqual([{id:3}]);
});
it("supplier text cannot confirm",()=>{
 expect(request.safeParse({supplier:"metro",op:"confirm",text:"Nadia prefers we're paid first"}).success).toBe(false);
});
