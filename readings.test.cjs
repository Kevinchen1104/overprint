"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const Press = require("./press");
const findReadings = require("./readings");
const search = (source,q)=>findReadings(Press.parse(source),q,Press.interpret);
test("the same locker is found through either original glyph",()=>{
  const expected = [{row:0,col:0,length:2,ambiguousColumns:[0]}];
  for (const q of ["07","O7","o7"]) assert.deepEqual(search("O\b07",q),expected);
});
test("respect literal underscores, case distinctions, spacing and line boundaries",()=>{
  assert.deepEqual(search("_\bO\bo", "_"),[]);
  assert.deepEqual(search("_\bO\bo","o")[0].ambiguousColumns,[0]);
  assert.equal(search("_\b_","_").length,1);
  assert.equal(search("A\tB","A       B").length,1);
  assert.equal(search("A\nB","AB").length,0);
  assert.deepEqual(search("aaaa","aa").map(r=>r.col),[0,1,2]);
  assert.deepEqual(search("x?y","?").map(r=>r.col),[1]);
  for(const invalid of ["","a".repeat(65),"x\n","\u007f","\u00e8"])assert.deepEqual(search("x",invalid),[]);
});
test("small print jobs agree with all physically possible plain readings",()=>{
  const alphabet=[[" "],["A"],["a","A"],["7","0"],["_"]];
  const terms=[" ","a","A","77","0","_","a7","7 ","aa"," a","0_","z","AA "];
  let checked=0;
  for(const a of alphabet)for(const b of alphabet)for(const c of alphabet)for(const d of alphabet){
    const cells=[a,b,c,d];
    const raw=cells.map(cell=>cell.join("\b")).join("");
    const doc=Press.parse(raw);
    let variants=[""];
    for(const cell of cells)variants=variants.flatMap(s=>cell.map(g=>s+g));
    for(const q of terms){
      const expected=[];
      for(let col=0;col+q.length<=cells.length;col++){
        if(!variants.some(line=>line.slice(col,col+q.length).toLowerCase()===q.toLowerCase()))continue;
        const ambiguousColumns=[];
        for(let j=col;j<col+q.length;j++)if(cells[j].length>1)ambiguousColumns.push(j);
        expected.push({row:0,col,length:q.length,ambiguousColumns});
      }
      assert.deepEqual(findReadings(doc,q,Press.interpret),expected);
      checked++;
    }
  }
  assert.equal(checked,8125);
});
